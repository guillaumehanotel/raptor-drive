// The synthesis of FIRING ORDER: cylinders, valves and the pressure waves in the pipes, 96 000 times a second.
// SPDX-License-Identifier: MIT
//
// Adapted from https://github.com/Meenic/firing-order, file firing-order.cpp at commit 98f1c42e09.
// Copyright (c) 2026 Meenic. License in LICENSE, next to this file.
//
// What Raptor Drive changed: the game gives the speed of the engine, so the starter, the clutch, the gearbox, the car, the tires and the
// propeller are gone, and so are the engines no vehicle has (rotary, two-stroke); memory is fixed; the levels are measured beforehand;
// what moves slowly is worked out 12 000 times a second, and sines are polynomials. The boost of the game, see Frenzy, is an addition.
// Built with -DPARITY, none of these shortcuts is taken and it gives the samples of the original: node tools/build-engine.mjs --reference.
#pragma once

#include <algorithm>
#include <array>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <cstring>
#include <initializer_list>

namespace firing {

// ---- constants and small helpers ------------------------------------------------------

constexpr double PI   = 3.14159265358979323846;
constexpr int    RATE = 48000;            // output sample rate
constexpr double SR   = RATE * 2.0;       // simulation rate (2x oversampled)
constexpr double DT   = 1.0 / SR;

constexpr double PATM = 101325.0;         // Pa
constexpr double RGAS = 287.0;            // J/(kg K)
constexpr double GAM  = 1.33;             // heat capacity ratio (hot-gas average)

#ifdef PARITY
constexpr bool SAME = true;               // draws the random numbers of what is gone, too
using Cell = double;                      // else, one rounding in a billion falls the other way and the two drift apart
#else
constexpr bool SAME = false;
using Cell = float;
#endif
constexpr int    SLOW = SAME ? 1 : 8;     // steps between two looks at the pedal, the turbo and the heat
constexpr double SLOW_DT = SLOW * DT;

inline double clampd(double x, double lo, double hi) { return x < lo ? lo : (x > hi ? hi : x); }
inline double smooth01(double x) { x = clampd(x, 0, 1); return x * x * (3 - 2 * x); }
inline double lpCoef(double fc, double sr = SR) { return 1.0 - std::exp(-2 * PI * fc / sr); }

/** Sine of half a turn: u from 0 to 1. Off by less than a millionth. */
inline double arch(double u) {
    if (SAME) return std::sin(PI * u);
    const double y = (u - 0.5) * (u - 0.5);
    return 1 + y * (-4.934802200544679 + y * (4.058712126416768 + y * (-1.3352627688545893 + y * (0.23533063035889312 + y * -0.02580689139001406))));
}
/** Sine of that many turns. */
inline double wave(double turns) {
    turns -= std::floor(turns);
    return turns < 0.5 ? arch(2 * turns) : -arch(2 * turns - 1);
}

typedef double Two __attribute__((vector_size(16), may_alias));     // two at once
typedef float  Four __attribute__((vector_size(16)));
inline double root(double x) { return std::sqrt(x); }
inline double floored(double x, double least) { return std::max(x, least); }
inline Two floored(Two x, double least) { const Two floor = {least, least}; return x > floor ? x : floor; }
#ifdef __clang__
inline Two root(Two x) { return __builtin_elementwise_sqrt(x); }
#else
inline Two root(Two x) { return Two{std::sqrt(x[0]), std::sqrt(x[1])}; }
#endif

/** Four cells in a row, as two pairs. */
inline void pairs(const double* at, Two& first, Two& second) { first = Two{at[0], at[1]}; second = Two{at[2], at[3]}; }
inline void pairs(const float* at, Two& first, Two& second) {
    Four four;
    std::memcpy(&four, at, sizeof four);
    first = __builtin_convertvector(__builtin_shufflevector(four, four, 0, 1), Two);
    second = __builtin_convertvector(__builtin_shufflevector(four, four, 2, 3), Two);
}

struct Rng {
    uint32_t s = 0x9E3779B9u;
    uint32_t next() { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return s; }
    double uni()   { return next() * (1.0 / 4294967296.0); }       // 0..1
    double bi()    { return uni() * 2.0 - 1.0; }                    // -1..1
    double gauss() { const double a = uni(), b = uni(), c = uni(), d = uni(); return (a + b + c + d - 2.0) * 1.732; }
};

struct OnePole {                                                    // 6 dB/oct low-pass
    double a = 1, z = 0;
    void   set(double fc, double sr = SR) { a = lpCoef(fc, sr); }
    double lp(double x) { z += a * (x - z); return z; }
    double hp(double x) { z += a * (x - z); return x - z; }
};

struct Biquad {                                                     // band-pass
    double b0 = 1, a1 = 0, a2 = 0, z1 = 0, z2 = 0;
    void bandpass(double f, double q, double sr) {
        double w = 2 * PI * f / sr, al = std::sin(w) / (2 * q), a0 = 1 + al;
        b0 = al / a0; a1 = -2 * std::cos(w) / a0; a2 = (1 - al) / a0;
    }
    double run(double x) {
        const double in = b0 * x, y = in + z1;
        z1 = z2 - a1 * y;
        z2 = -in - a2 * y;
        return y;
    }
};

/** All the pipes of an engine live here: nothing is allocated once the sound runs. */
struct Tank {
    static constexpr size_t SIZE = 1 << 15;
    Cell cells[SIZE];
    size_t used = 0, asked = 0;
    void clear() { used = asked = 0; }
    Cell* take(size_t n) {
        asked += n;
        if (used + n > SIZE) used = 0;                              // tools/build-engine.mjs refuses such an engine
        Cell* from = cells + used;
        used += n;
        std::fill(from, from + n, Cell(0));
        return from;
    }
};

// ---- pipes: one-dimensional pressure waves running in both directions -------------------

struct Pipe {
    Cell* cells = nullptr;          // two by two: the wave that runs away from the engine, and the one that runs back. The last two are also before the first
    uint32_t mask = 0, w = 0;
    int whole = 1;                  // travel time in samples, with the gas as hot as now
    double part = 0, travel = 10;
    double D = 10;                  // the same when cold
    double S = 1e-3, Z = 1, Y = 1;  // area, impedance, admittance
    double g = 1, a = 1;            // broadband loss, and wall friction that eats the high frequencies
    Two z{};                        // of both waves
    double steep = 0, shF = 0;      // wave steepening (loud peaks travel faster)
    double outF = 0, outB = 0;      // what arrives at the far end / the engine end

    void init(double len, double area, double c, double rho, double lossHz, double gain, double steepness, Tank& tank) {
        S = area; Z = rho * c / S; Y = 1 / Z;
        D = std::max(3.0, len / c * SR);
        uint32_t n = 16;
        while (n < static_cast<uint32_t>(D * 1.5 + 8) + 8) n <<= 1;
        cells = tank.take(2 * n + 2) + 2; mask = n - 1;
        a = lpCoef(lossHz); g = gain; steep = steepness * 8.9e-6;
        heat(1);
    }
    void heat(double speed) {       // speed: relative speed of sound (hot gas is faster)
        travel = D / speed;
        const double d = std::max(1.0, travel);
        whole = static_cast<int>(d); part = d - whole;
    }
    /** Both waves as they were that many steps ago, and one more. */
    const Cell* ago(int steps) const { return cells + 2 * ((w - static_cast<uint32_t>(steps)) & mask) - 2; }
    void pass(Two near, Two far, Two late) {
        z += a * (near + late * (far - near) - z);
        const Two out = z * g;
        outF = out[0]; outB = out[1];
    }
    /** The gentle waves of the intake. */
    void arrive() {
        Two far, near;
        pairs(ago(whole), far, near);
        pass(near, far, Two{part, part});
    }
    /** Finite-amplitude waves: crests catch up with troughs and form shock fronts. */
    void arriveSteep() {
        shF += 0.25 * (clampd(outF * steep, -0.14, 0.14) - shF);
        const double d = std::max(1.0, travel * (1 - shF));
        const int i = static_cast<int>(d);
        Two far, near, farther, nearer;
        pairs(ago(whole), far, near); pairs(ago(i), farther, nearer);
        pass(Two{nearer[0], near[1]}, Two{farther[0], far[1]}, Two{d - i, part});
    }
    void send(double inF, double inB) {
        const uint32_t slot = w++ & mask;
        Cell* at = cells + 2 * slot;
        at[0] = static_cast<Cell>(inF); at[1] = static_cast<Cell>(inB);
        if (slot == mask) { cells[-2] = at[0]; cells[-1] = at[1]; }
    }
};

/** The gas on the other side of a valve: its temperature times RGAS, and one over that. */
struct Air { double warm, cool; constexpr explicit Air(double kelvin) : warm(RGAS * kelvin), cool(1 / (RGAS * kelvin)) {} };

// Gas flow through a valve between a volume (cylinder) and the end of a pipe.
// Solved implicitly, so it stays stable no matter how far the valve is open.
// Returns mass flow out of the volume in kg/s; Upipe is the flow entering the pipe.
// warmth: RGAS times the temperature of the volume; stiff: GAM * DT over its size. One division instead of six: this is where the time goes.
inline double valveFlow(double Pc, double warmth, double stiff, double Pp, const Air& pipe, double Z, double A, double& Upipe) {
    Pp = std::max(Pp, 0.1 * PATM);
    const double d = Pc - Pp, comp = stiff * Pc, squared = A * A;
    if (d >= 0) {
        // Volume change on the way through: the gas expands, and takes on the pipe's temperature.
        const double both = Pp * Pc, whole = 1 / (both * warmth), perWarmth = both * whole, perPc = Pp * warmth * whole, perPp = Pc * warmth * whole;
        const double rat = std::min(6.0, Pc * perPp) * pipe.warm * perWarmth;
        const double k = 2 * squared * warmth * perPc, kZ = k * (Z * rat + comp), choke = 0.67 * 0.67 * squared * warmth;      // sonic speed is the most there is
        double U = 0.5 * (std::sqrt(kZ * kZ + 4 * k * d) - kZ);
        if (U * U > choke) U = std::sqrt(choke);
        Upipe = U * rat;
        return U * Pc * perWarmth;
    }
    const double whole = 1 / (Pp * Pc), rat = std::min(6.0, Pp * Pp * whole);
    const double k = 2 * squared * pipe.warm * Pc * whole, kZ = k * (Z + comp * rat), choke = 0.67 * 0.67 * squared * pipe.warm;
    double U = 0.5 * (std::sqrt(kZ * kZ - 4 * k * d) - kZ);
    if (U * U > choke) U = std::sqrt(choke);
    Upipe = -U;
    return -U * std::max(0.1 * PATM, Pp - Z * U) * pipe.cool;       // density at the actual port pressure
}

// ---- engine description ---------------------------------------------------------------

enum class Blown { None, Turbo, Roots };
enum class Valve { None, BlowOff, Flutter };

constexpr int MOST_CYLINDERS = 8, MOST_BANKS = 2, MOST_PIPES = 6;

/** A vector that never asks for memory. */
template <class T, int MOST> struct List {
    T items[MOST]{};
    int count = 0;
    List() = default;
    List(std::initializer_list<T> from) { for (const T& x : from) items[count++] = x; }
    int size() const { return count; }
    void resize(int n) { count = n; }
    void push_back(const T& x) { items[count++] = x; }
    T& operator[](int i) { return items[i]; }
    const T& operator[](int i) const { return items[i]; }
    T* begin() { return items; }
    T* end() { return items + count; }
    const T* begin() const { return items; }
    const T* end() const { return items + count; }
};

struct CylSpec  { double fireDeg; int bank; double headerLen; int header; }; // header -1 = its own
struct PipeSpec { double len, dia, lossHz, gain; };                          // metres, metres, Hz, 0..1

struct EngineSpec {
    bool   diesel = false;
    bool   pumpInjector = false;                 // the camshaft drives the injectors, so they knock
    List<CylSpec, MOST_CYLINDERS> cyl;

    double litres = 2, boreStroke = 1.0, compression = 10.5, rodRatio = 1.7;
    double idle = 850, redline = 6500, inertia = 0.12;
    double breath = 1.0;                         // valve area multiplier
    double evo = 128, evc = 374, ivo = 346, ivc = 588;   // valve timing, deg after firing TDC
    double friction = 1.0;
    double burnVar = 0.03;                       // how much each combustion differs
    double burnDur = 52;

    double headerDia = 0.042;
    List<PipeSpec, MOST_PIPES> exhaust;          // per bank, collector to tip
    int    crossAfter = -1;                      // X-pipe after this exhaust section
    double crossMix = 0;
    double steep = 1.0;                          // exhaust rasp
    double exNoise = 1.0;                        // turbulence hiss
    double intakeHiss = 1.0, turboHiss = 1.0;    // the same at the air inlet and in the compressor
    double airHz = 11000;                        // distance to the listener dulls the exhaust

    double runnerLen = 0.32, plenum = 3.0;       // metres, litres
    double ductLen = 0.45;

    Blown  blown = Blown::None;
    double boostBar = 0, spool = 1.0, whistle = 1.0;
    Valve  bov = Valve::None;

    bool   plain = false;                        // the plain mix: steady hiss and wind, no extra knock or variation
    double bare = 0;                             // 1 = open headers: full gas lets all the hiss through
    double crackle = 0.0;                        // pops on the overrun, 0..1
    double catalyst = 0.0;                       // catalytic converters burn up stray fuel before it can pop, 0..1
    double exLevel = 1, inLevel = 0.35, mechLevel = 0.18;
    std::array<double, 3> block{{850, 1900, 3600}};      // structure resonances, Hz
    double quickPlate = 11;                      // Hz, how fast the throttle closes
};

/** Set by a virtual dyno, so that exLevel, inLevel and mechLevel mean the same for every engine; and the air it needs to idle. */
struct Tuned { double exhaust = 1, intake = 1, mechanical = 1, idleTrim = 0.02; };

/** What the boost of the game does to an engine, on top of full gas. */
struct Frenzy {
    double pressure = 0;                         // bar more from the turbos or the blower, which come up at once
    double whistle = 0;                          // how much louder they sing
    double cutout = 0;                           // 0..1, the pipes open before the silencer
    double gulp = 0;                             // how much louder it breathes in,
    double clatter = 0;                          // knocks,
    double roar = 0;                             // and blows its hot gas out
    double misfire = 0;                          // share of the charges that burn in the pipe instead of the cylinder
};

// ---- the simulation -------------------------------------------------------------------

class Engine {
public:
    EngineSpec spec;
    Frenzy frenzy;
    bool inCabin = false;                        // inside a car the hiss stays steady at any load
    bool governed = true;                        // the pump of a diesel starves it beyond the red line

    Engine() = default;

    // Engines with another seed differ a little, like two cars of the same model.
    void start(const EngineSpec& s, const Tuned& tuned, Tank& tank, uint32_t seed = 0) {
        *this = Engine();
        spec = s;
        rng.s *= 2 * seed + 1; camNoise.s *= 2 * seed + 1;                 // odd, so never 0
        plain = spec.plain; loose = plain ? 1 : 0; inside = 1 - loose;
        build(tank);
        gEx = tuned.exhaust; gIn = tuned.intake; gMech = tuned.mechanical; idleTrim = tuned.idleTrim;
        omega = spec.idle * 2 * PI / 60;
    }

    /**
     * Speed, gas and spark stay as set until the next call. `speed` is that of the vehicle, in m/s: a diesel rolling along with little gas hardly
     * knocks. `boost`: 0..1, how much of the frenzy.
     */
    void hold(double rpm, double gas, bool cut = false, double speed = 0, double boost = 0) {
        held = true; limiting = cut; vel = speed; fury = boost;
        omega = std::max(0.0, rpm) * 2 * PI / 60;
        pedal = clampd(gas, 0, 1);
    }
    /** Finds its own speed, as an engine at rest does. */
    void release() { held = false; limiting = false; pedal = 0; }
    double rpm() const { return omega * 60 / (2 * PI); }
    /** The gas after its governor. For a diesel, the share of the fuel it could burn. */
    double throttle() const { return thr; }

    // One simulation step. Fills the exhaust (stereo), intake and mechanical signals.
    void step(double& exL, double& exR, double& in, double& mech) {
        if (--wait <= 0) { wait = SLOW; controls(); }
        open += opening; boost += boosting;
        const double dTheta = omega * DT;                               // crank radians this step
        thetaDeg += dTheta * (180 / PI);
        if (thetaDeg >= 720) thetaDeg -= 720;
        if (wait == SLOW) {
            crankSin = std::sin(thetaDeg * PI / 180); crankCos = std::cos(thetaDeg * PI / 180);
        } else {                                                        // a small turn from the last step
            const double d = dTheta * dTheta, s = dTheta * (1 - d / 6), c = 1 - d * (0.5 - d / 24), was = crankSin;
            crankSin = was * c + crankCos * s; crankCos = crankCos * c - was * s;
        }

        for (auto& h : headers) { h.pipe.arriveSteep(); h.U = 0; }
        for (auto& b : banks) for (auto& p : b.pipes) p.arriveSteep();

        double torque = 0, knock = 0, runnerFlow = 0;
        const int n = cyls.size();
        walls = 1500 * pistonA * (0.4 + omega * 2.2e-3) * DT * 2.2;
        if (SAME) for (int i = 0; i < n; ++i) { turn(i); compress<double>(i); breathe(i, runnerFlow); }     // draws the random numbers in the same order
        else {
            for (int i = 0; i < n; ++i) turn(i);
            for (int i = 0; i < n; i += 2) compress<Two>(i);
            for (int i = 0; i < n; ++i) breathe(i, runnerFlow);
        }
        for (int i = 0; i < n; ++i) knock += gas.rise[i];
        if (!held && dTheta > 1e-7) for (int i = 0; i < n; ++i) torque += gas.work[i] / dTheta;

        if (spec.pumpInjector) running += (1.0 - running) * DT * 24;
        stepIntake(runnerFlow, in);
        stepExhaust(exL, exR);
        if (!held) stepCrank(torque);
        stepMechanical(knock, mech);
        if (SAME && !muteExtras) rng.next();                                                  // the tires

        hush += ((overrun && !plain ? 0.3 : 1) - hush) * DT * (thrLP > 0.05 ? 30 : 2);       // an engine coasting with the gas shut is quiet
        exL *= hush * gEx * spec.exLevel; exR *= hush * gEx * spec.exLevel;
        in = in * gIn * spec.inLevel * gulp + blowerSound();
        mech *= clatter;
    }

    /** WebAssembly cannot round tiny numbers to zero, and they make processors crawl: once per block, whatever fades away is gone. */
    void settle() {
        for (double* x : {&thrLP, &lastThr, &clunk, &loose, &fuelCut, &seat, &cam, &tick}) if (std::fabs(*x) < 1e-12) *x = 0;
        for (auto& b : banks) if (b.fuel < 1e-15) b.fuel = 0;
    }

    /**
     * Run on a virtual dyno for a moment and set each microphone to the same level, so exLevel / inLevel / mechLevel mean the same thing
     * for every engine. Then let it idle until it has found its air. Takes seconds: never while the sound runs.
     */
    static Tuned measure(const EngineSpec& s, Tank& tank) {
        Tuned tuned;
        static Engine t;
        EngineSpec flat = s;
        flat.exLevel = flat.inLevel = flat.mechLevel = flat.intakeHiss = 1;
        tank.clear();
        t.start(flat, tuned, tank);
        t.held = true; t.pedal = 1; t.heat = 1; t.turbo = 1; t.muteExtras = true; t.inside = 0;
        t.omega = s.redline * 0.7 * 2 * PI / 60;
        double e = 0, i = 0, m = 0; int k = 0;
        OnePole hL, hR, hI; hL.set(35); hR.set(35); hI.set(35);
        const int warm = static_cast<int>(SR * 0.45), total = static_cast<int>(SR * 0.85);
        for (int n = 0; n < total; ++n) {
            double a, b, c, d; t.step(a, b, c, d);
            a = hL.hp(a); b = hR.hp(b); c = hI.hp(c);
            if (n > warm) { e += a * a + b * b; i += c * c; m += d * d; ++k; }
        }
        tuned.exhaust = 1 / std::sqrt(e / k + 1e-12);
        tuned.intake = 1 / std::sqrt(i / k + 1e-12);
        tuned.mechanical = 1 / std::sqrt(m / k + 1e-12);

        tank.clear();
        tuned.idleTrim = s.diesel ? 0.16 : 0.02;
        t.start(s, tuned, tank);
        t.release();
        double trims = 0; k = 0;
        for (int n = 0; n < static_cast<int>(SR * 12); ++n) {
            double a, b, c, d; t.step(a, b, c, d);
            if (n > SR * 7) { trims += t.idleTrim; ++k; }
        }
        tuned.idleTrim = trims / k;
        return tuned;
    }

private:
    struct Cylinder {
        CylSpec s{};
        int header = 0;
        double at = 0, next = 0;                           // degrees since it fired, 0..720, and where something happens again
        double m = 0, mf = 0;                              // mass, fresh mass
        double back = 0;                                   // burnt gas pushed back into the intake
        double Q = 0, xb = 0, burnStart = 0, burnDur = 50; // heat release
        bool   burning = false;
        double Ux = 0;                                     // last exhaust flow
        double trim = 1;                                   // each cylinder is a little different
        Pipe   runner;
    };
    /** The gas in the cylinders, side by side to work out two of them at once. An odd one has a neighbour that nobody hears. */
    struct alignas(16) Gas {
        double sinAt[MOST_CYLINDERS]{}, cosAt[MOST_CYLINDERS]{};                               // of the angle where each fires
        double V[MOST_CYLINDERS]{}, P[MOST_CYLINDERS]{}, warmth[MOST_CYLINDERS]{};              // volume, pressure, temperature times RGAS
        double perVolume[MOST_CYLINDERS]{}, perMass[MOST_CYLINDERS]{};                          // one over them
        double burnt[MOST_CYLINDERS]{}, rise[MOST_CYLINDERS]{}, work[MOST_CYLINDERS]{};         // in this step: heat, pressure, and what the crank gets
    };
    struct Header { Pipe pipe; int bank = 0; double U = 0, Ulast = 0; };
    struct Bank {
        List<Pipe, MOST_PIPES> pipes;
        List<int, MOST_CYLINDERS> heads;
        double share[MOST_PIPES]{};                        // of the pressure each joint passes on
        OnePole tip, n1, n2, air, cut;
        double flow = 0, vent = 0, fuel = 0, popEnv = 0, popTail = 0, popAmp = 0, popRise = 0, popTau = 0.002, panL = 0.7, panR = 0.7;
        double pj = 0, fIn = 0;
    };

    List<Cylinder, MOST_CYLINDERS> cyls;
    Gas gas;
    List<Header, MOST_CYLINDERS> headers;
    List<Bank, MOST_BANKS> banks;
    Pipe duct;
    OnePole ductTip, inNoise;
    Rng rng;
    Rng camNoise{0x94ac3721u};
    double cam = 0, seat = 0;                     // injector knock: cam load, needle closing
    Biquad head, needle;

    double Vd = 0, Vc = 0, crankR = 0, rodL = 0, pistonA = 0;
    double Aex = 0, Ain = 0, Athr = 0, Vpl = 0, walls = 0;
    double perExhaust = 0, perIntake = 0;         // one over the degrees each valve stays open

    int    wait = 0;                              // steps until the next controls()
    double omega = 0, thetaDeg = 0, vel = 0, crankSin = 0, crankCos = 1;
    double fury = 0, lastFury = 0, gulp = 1, clatter = 1, roar = 1, cutout = 0;     // the frenzy, as it is now
    int    vented = -1;                           // the joint before the silencer
    double pedal = 0, thr = 0, thrLP = 0, idleTrim = 0.02, idleAir = 0, idleSpark = 1, rateLP = 0, lastRpm = 0;
    double open = 0, opening = 0, boost = 0, boosting = 0;                     // the throttle plate and the turbo, and how much they move each step
    double pPlenum = PATM, turbo = 0, exFlow = 0, exFlowRef = 1;
    double shaft = 0, blast = 0;                  // turns of the turbo or the blower in one step, and how loud it is
    bool   plain = false;
    double loose = 0;                             // how much of spec.bare is heard now
    double running = 0;                           // pump injectors
    double ease = 1;                              // 0 lets a diesel knock and hiss in full, see hissing()
    double hush = 1, calm = 0.2, rush = 0, rushRef = 1, exDull = 1, exBright = 1, inDull = 1, inBright = 1;     // flow noise, see hissing()
    double bright = 1, heldBack = 0, burble = 1, within = 0, gust = 0, inside = 0;
    double heat = 0.4;
    double coasting = 0, fuelCut = 0;
    bool   limiting = false, overrun = false, held = false, muteExtras = false;
    double bovPhase = 0, bovT = 0, bovAmp = 0, lastThr = 0;
    double phTurbo = 0, phBlower = 0;
    OnePole bovLp, bovHp, whLp;
    double clunk = 0, wob = 0;
    Biquad res[3];
    double tick = 0, ringing = 0;
    OnePole tickLp, knockHp, mechLp, ringLp1, ringLp2;
    double gEx = 1, gIn = 1, gMech = 1;
    bool   spark = false;
    double kOpen = 0, kClose = 0;                 // throttle plate speed

    // ---- construction --------------------------------------------------------
    void build(Tank& tank) {
        const int n = spec.cyl.size();
        Vd = spec.litres * 1e-3 / n;
        Vc = Vd / (spec.compression - 1);
        const double bore = std::cbrt(4 * Vd * spec.boreStroke / PI);
        pistonA = PI * bore * bore / 4;
        crankR = Vd / pistonA / 2;
        rodL = crankR * 2 * spec.rodRatio;
        Aex = 0.120 * pistonA * spec.breath;
        Ain = 0.155 * pistonA * spec.breath;
        // Few cylinders share a throttle poorly (their intake strokes do not overlap), so it must be larger.
        Athr = 0.085 * pistonA * n * spec.breath * std::pow(std::max(1.0, 4.0 / n), 0.7);
        Vpl = spec.plenum * 1e-3;

        const double cEx = 575, rhoEx = 0.40, cIn = 345, rhoIn = 1.19;

        int nb = 0;
        for (auto& c : spec.cyl) nb = std::max(nb, c.bank + 1);
        banks.resize(nb);
        const double Sh = PI * spec.headerDia * spec.headerDia / 4;

        cyls.resize(n);
        for (int i = 0; i < n; ++i) {
            Cylinder& c = cyls[i];
            c.s = spec.cyl[i];
            c.trim = 1 + 0.012 * rng.bi();
            const double Sr = 0.28 * pistonA * spec.breath;
            c.runner.init(spec.runnerLen * (1 + 0.008 * rng.bi()), Sr, cIn, rhoIn, 6500, 1.0, 0, tank);   // no broadband loss: it would act as an air leak
            int h = c.s.header;
            if (h < 0) h = headers.size();
            if (h >= headers.size()) {
                headers.resize(h + 1);
                headers[h].bank = c.s.bank;
                headers[h].pipe.init(c.s.headerLen * (1 + 0.004 * rng.bi()), Sh, cEx * 1.06, rhoEx, 14000, 0.985, spec.steep, tank);
                banks[c.s.bank].heads.push_back(h);
            }
            c.header = h;
        }
        for (int i = 0; i < MOST_CYLINDERS; ++i) {
            const double at = spec.cyl[i < n ? i : 0].fireDeg * PI / 180, V = volume(-std::sin(at), std::cos(at)), m = PATM * V / (RGAS * 400);     // where the first step finds it
            gas.sinAt[i] = std::sin(at); gas.cosAt[i] = std::cos(at);
            gas.V[i] = V; gas.perVolume[i] = 1 / V; gas.P[i] = PATM; gas.perMass[i] = 1 / m; gas.warmth[i] = RGAS * 400;
            if (i < n) cyls[i].m = m;
        }
        perExhaust = 1 / (spec.evc - spec.evo); perIntake = 1 / (spec.ivc - spec.ivo);
        for (int b = 0; b < nb; ++b) {
            Bank& bk = banks[b];
            for (auto& p : spec.exhaust) {
                bk.pipes.resize(bk.pipes.size() + 1);
                // small left/right length differences keep the two tips from sounding cloned
                bk.pipes[bk.pipes.size() - 1].init(p.len * (1 + 0.035 * b / std::max(1, nb)), PI * p.dia * p.dia / 4,
                                                   cEx * 0.95, rhoEx, p.lossHz, p.gain, spec.steep, tank);
            }
            double meeting = bk.pipes[0].Y;                                    // of the headers and the first pipe
            for (int h : bk.heads) meeting += headers[h].pipe.Y;
            bk.share[0] = 1 / meeting;
            for (int k = 1; k < bk.pipes.size(); ++k) bk.share[k] = 2 / (bk.pipes[k - 1].Y + bk.pipes[k].Y);
            const double rTip = spec.exhaust[spec.exhaust.size() - 1].dia / 2;
            bk.tip.set(clampd(0.18 * cEx / rTip, 800, 9000));
            bk.n2.set(260); bk.air.set(spec.airHz); bk.cut.set(2600);
            const double pan = nb == 1 ? 0 : (2.0 * b / (nb - 1) - 1) * 0.55;
            bk.panL = std::cos((pan + 1) * PI / 4); bk.panR = std::sin((pan + 1) * PI / 4);
        }

        // A silencer is where the pipe is widest.
        for (int k = 1; k < spec.exhaust.size(); ++k) if (spec.exhaust[k].dia > spec.exhaust[vented + 1].dia) vented = k - 1;
        duct.init(spec.ductLen, Athr * 1.7, cIn, rhoIn, 7000, 0.97, 0, tank);
        ductTip.set(clampd(0.18 * cIn / std::sqrt(Athr * 1.7 / PI), 500, 6000));
        exDull = inDull = lpCoef(1200); exBright = lpCoef(3200); inBright = lpCoef(3500);

        for (int i = 0; i < 3; ++i) res[i].bandpass(spec.block[i], i == 0 ? 2.2 : 3.0, SR);
        if (spec.pumpInjector) { head.bandpass(690, 1.1, SR); needle.bandpass(2150, 1.4, SR); }
        tickLp.set(5500); knockHp.set(700); mechLp.set(9000); ringLp1.set(1000); ringLp2.set(1000);
        kOpen = lpCoef(25, SR / SLOW); kClose = lpCoef(spec.quickPlate, SR / SLOW);
        bovLp.set(5200); bovHp.set(900); whLp.set(9000);

        exFlowRef = spec.litres * 1e-3 * 1.1 * spec.redline / 120 * 0.42;
        rushRef = exFlowRef / 0.42 * 0.7 * (1 + spec.boostBar);
        calm = plain ? 1 : 0.20;
    }

    // ---- geometry ------------------------------------------------------------
    template <class X> X volume(X sine, X cosine) const {
        const X s = crankR * sine;
        return Vc + pistonA * (crankR + rodL - crankR * cosine - root(rodL * rodL - s * s));
    }
    // Opening of a valve (smooth cam) at an angle, 0..1.
    static double lift(double ph, double from, double per) {
        const double u = (ph - from) * per;
        if (u <= 0 || u >= 1) return 0;
        const double s = arch(u);
        return s * s * (1.35 - 0.35 * s * s);
    }

    // ---- idle control, overrun, turbo --------------------------------------------------
    void controls() {
        const double r = rpm(), red = spec.redline, want = pedal;
        thrLP += (want > thrLP ? kOpen : kClose) * (want - thrLP);

        // Idle governor: bleeds in just enough air (diesel: fuel) to keep the engine turning.
        const double err = clampd((spec.idle - r) / spec.idle, -1, 1);
        rateLP += ((r - lastRpm) / (SLOW_DT * spec.idle) - rateLP) * SLOW_DT * 12;    // idle speeds gained per second
        lastRpm = r;
        if (!held && r < spec.idle * 2.2 && thrLP < 0.03)
            idleTrim = clampd(idleTrim + clampd(err, -0.3, 0.4) * SLOW_DT * (spec.diesel ? 0.35 : 0.014), 0.0005, spec.diesel ? 0.45 : 0.08);
        if (spec.diesel) { thr = clampd(std::max(thrLP, clampd(idleTrim + 0.30 * err, 0, 0.5)), 0, 1); idleAir = 0; }
        else             { thr = clampd(thrLP, 0, 1); idleAir = clampd(idleTrim + 0.012 * err - 0.002 * rateLP, 0, 0.12); }
        idleSpark = r < spec.idle * 1.5 && thr < 0.05 ? clampd(1 + 2.5 * err, 0.45, 1.25) : 1;
        opening = ((spec.diesel ? 1.0 : std::min(1.0, 0.0004 + idleAir + std::pow(thr, 1.7))) - open) / SLOW;

        // Overrun: most injected engines stop fuelling when you lift off, and ease it back in near idle.
        overrun = want < 0.02 && thrLP < 0.08 && !spec.diesel && r > spec.idle * (overrun ? 1.5 : 2.0);
        fuelCut = clampd(fuelCut + SLOW_DT * (overrun ? 7.0 : (want > 0.02 ? -40.0 : -4.0)), 0, 1);
        coasting = plain ? 0 : overrun || fuelCut > 0 ? coasting + SLOW_DT : 0;
        spark = !limiting;

        gulp = 1 + frenzy.gulp * fury; clatter = 1 + frenzy.clatter * fury; roar = 1 + frenzy.roar * fury; cutout = frenzy.cutout * fury;
        const bool spent = lastFury - fury > 0.2;                        // the boost has just ended: the pressure has to go somewhere
        lastFury += (fury - lastFury) * SLOW_DT * 9;

        // Forced induction
        const double load = clampd(exFlow / exFlowRef, 0, 1.6), most = spec.boostBar + frenzy.pressure * fury;
        double pushed = 0;
        if (spec.blown == Blown::Turbo) {
            double target = std::min(1.0, std::pow(load, 0.8) * (0.25 + 0.75 * thr));
            double tau = (target > turbo ? 0.55 : 0.85) * spec.spool;
            if (frenzy.pressure > 0 && fury > 0) { target += (1 - target) * fury; tau *= 1 - 0.7 * fury; }
            turbo += (target - turbo) * SLOW_DT / tau;
            pushed = most * 1e5 * turbo * turbo;
            if ((lastThr - thrLP > 0.35 || spent) && pushed > 0.22e5 && bovT <= 0 && spec.bov != Valve::None) {
                bovT = spec.bov == Valve::BlowOff ? 0.55 : 0.95;
                bovAmp = clampd(pushed / (spec.boostBar * 1e5), 0, 1); bovPhase = 0;
                if (spec.bov == Valve::BlowOff) turbo *= 0.8;
            }
            lastThr += (thrLP - lastThr) * SLOW_DT * 9;
            shaft = (250 + 2150 * turbo * std::sqrt(most / std::max(spec.boostBar, 1e-9))) / std::sqrt(spec.spool) * DT;
            blast = std::pow(turbo, 1.6) * (0.35 + 0.65 * thr) * (1 + frenzy.whistle * fury);
        } else if (spec.blown == Blown::Roots) {
            pushed = most * 1e5 * smooth01(thr * 1.3) * clampd(r / red * 1.8, 0, 1);
            shaft = omega / (2 * PI) * 2.15 * 6 * DT;
            blast = (0.10 + 0.9 * pushed / (most * 1e5)) * clampd(r / red * 1.5, 0, 1) * (1 + frenzy.whistle * fury);
        }
        boosting = (pushed - boost) / SLOW;
        heat += (std::min(load, 1.0) - heat) * SLOW_DT * 1.2;
        const double gasSpeed = 0.86 + 0.18 * heat;
        for (auto& h : headers) h.pipe.heat(gasSpeed);
        for (auto& b : banks) for (auto& p : b.pipes) p.heat(gasSpeed);
        if (!SAME) hissing(SLOW_DT);
    }

    // ---- noise of the flow -----------------------------------------------------------
    void hissing(double dt) {
        // 0 with no flow, 1 from about 70% of the redline at full load.
        const double pull = clampd(exFlow / rushRef, 0, 1), load = inCabin || plain ? 1 : pull;
        if (!plain) loose += (spec.bare * clampd(2 * pull - 1, 0, 1) - loose) * dt / 0.4;
        // A diesel knocks and hisses in full, except rolling along with little gas.
        ease = plain ? 0 : !spec.diesel ? 1 : inCabin ? 0 : clampd(vel / 5, 0, 1) * clampd(2 - 2 * load, 0, 1);
        // Turbulence grows faster than the flow and gets brighter with it. Some is always left.
        const double least = 0.20 + 0.24;
        calm += (least + (1 - least) * load * load - calm) * dt / 0.15;
        rush = load + ease * (calm - load);
        if (spec.pumpInjector && !muteExtras) rush += running * (0.09 + 0.59 * pull - rush);
        bright = exDull + (exBright - exDull) * rush;
        // An open pipe end sends the lowest notes back in. The faster the gas, the more of them escape.
        heldBack = (0.12 - 0.064 * ease) * (1 - load); burble = 1 + ease * (1 - load) * (1 - load);      // burble: the pulses stand out more at low load
        gust = 0.8 * ease * (1 - load);                                                                  // at low load it hisses in puffs
        inside = muteExtras || plain ? 0 : ease * (1 - loose);
        within = inside / burble;
    }

    // ---- combustion ------------------------------------------------------------
    // Called once per cycle: decides how much heat this charge will release and when.
    void armCombustion(Cylinder& c) {
        const double n = clampd(rpm() / spec.redline, 0, 1);
        const double fresh = clampd(c.mf / std::max(c.m, 1e-9), 0, 1), residual = 1 - fresh;
        const double fuelMix = 2.55e6;                                   // J per kg of mixture
        double eff = 1, late = 0;
        c.burning = false;

        if (spec.diesel) {
            if (limiting) return;
            double full = c.mf * 1.75e6;
            c.Q = full * std::min(1.0, thr) * (1 + spec.burnVar * rng.gauss()) * c.trim;
            if (governed && rpm() > spec.redline * 0.97) c.Q *= clampd((spec.redline * 1.03 - rpm()) / (spec.redline * 0.06), 0, 1);
            c.burnStart = -9 - 7 * n; c.burnDur = 62;
            c.burning = c.Q > 0; c.xb = 0;
            c.mf *= 1 - 0.9 * clampd(c.Q / std::max(full, 1e-9), 0, 1);      // oxygen used up
            return;
        }
        // Exhaust gas left in the cylinder slows and sometimes kills the burn -> lumpy idle.
        double dil = clampd((residual - 0.16) / 0.40, 0, 1);
        // Combustion is steadier at full load than at idle, but no two burns are alike.
        const double steady = 1 - 0.65 * clampd(pPlenum / PATM, 0, 1), luck = clampd(rng.gauss(), -2.5, 2.5), least = plain ? 0 : 1 - loose;
        const double vary = 0.14 * least;
        eff = 1 - 0.45 * dil + (std::max(vary, spec.burnVar * steady * 1.4) + 0.16 * dil) * luck;
        bool fire = spark && !(rng.uni() < (dil - 0.62) * 0.9);
        if (fire && frenzy.misfire * fury > 0 && camNoise.uni() < frenzy.misfire * fury) {
            // Too much of everything: this one goes off as the valve opens, or not before the pipe.
            if (camNoise.uni() < 0.5) { late = 50 + 25 * camNoise.uni(); eff *= 1.1; }
            else { banks[c.s.bank].fuel += c.mf * 1.5; return; }
        }
        if (SAME && fire) rng.next();                                    // the traction control

        if (fire && fuelCut > 0) {
            // For a second after lifting, a crackle tune fires a few cylinders very late, straight into the exhaust.
            const double crackle = spec.crackle * std::max(0.0, 1 - coasting);
            if (rng.uni() < crackle * 0.45 * fuelCut) { late = 48 + 25 * rng.uni(); eff *= 0.95; }
            else if (rng.uni() < fuelCut) { banks[c.s.bank].fuel += c.mf * crackle * 0.6; return; }
        }
        if (!fire) { banks[c.s.bank].fuel += c.mf * (0.25 + spec.crackle); return; }       // unburnt mixture leaves
        c.Q = c.mf * fuelMix * clampd(eff, 0.1, 1.25) * c.trim * idleSpark;
        double adv = 9 + 17 * n + 6 * (1 - clampd(pPlenum / PATM, 0, 1)) - 6 * dil;
        if (spec.boostBar > 0) adv -= 5 * boost / (spec.boostBar * 1e5);
        c.burnStart = -adv + late - 7 * least * luck;                                  // a weak burn is also a late one
        c.burnDur = spec.burnDur * (1 + 0.55 * dil) * (1 + 0.08 * steady * rng.gauss());
        c.burning = true; c.xb = 0;
        c.mf *= 0.02;                                                    // burnt: no longer fresh mixture
    }

    double burnHeat(Cylinder& c, double ph) {                            // ph: -360..360 around TDC
        if (ph < c.burnStart) return 0;
        double u = (ph - c.burnStart) / c.burnDur, x;
        if (u >= 1) { x = 1; c.burning = false; }
        else if (spec.diesel) {                                          // premixed "clack", then the slow burn
            double p = clampd(u / 0.085, 0, 1);
            double share = 0.34 - 0.20 * thr;
            x = share * p * p * (3 - 2 * p) + (1 - share) * (1 - std::exp(-4.6 * u));
        }
        else x = 1 - std::exp(-6 * u * u * u);
        double dq = c.Q * std::max(0.0, x - c.xb);
        c.xb = std::max(c.xb, x);
        return dq;
    }

    // Compression/expansion, heat release, wall losses. X: a double for one cylinder, Two for a pair.
    template <class X> void compress(int i) {
        const auto of = [i](double* list) -> X& { return *reinterpret_cast<X*>(list + i); };
        X &V = of(gas.V), &P = of(gas.P), &warmth = of(gas.warmth), &perVolume = of(gas.perVolume);
        const X sinAt = of(gas.sinAt), cosAt = of(gas.cosAt), P0 = P;
        const X Vn = volume<X>(crankSin * cosAt - crankCos * sinAt, crankCos * cosAt + crankSin * sinAt), inv = 1 / Vn, r = (Vn - V) * inv;
        X now = P * (1 - GAM * r + 0.5 * GAM * (GAM - 1) * r * r);
        warmth = now * Vn * of(gas.perMass);
        const X lost = walls * (0.25 + now * 4e-7) * (warmth * (1 / RGAS) - 460);
        now = floored(now + (GAM - 1) * (of(gas.burnt) - lost) * inv, 3000);
        if (!held) of(gas.work) = (0.5 * (P0 + now) - PATM) * (Vn - V);
        of(gas.rise) = now - P0;
        P = now; V = Vn; perVolume = inv;
    }

    // Move mass across a cylinder boundary (md > 0 leaves). warm: RGAS times the temperature of incoming gas, fresh: the share of it that can burn.
    void moveMass(int i, double md, double warm, double fresh) {
        Cylinder& c = cyls[i];
        const double dm = md * DT;
        double P = gas.P[i];
        if (dm >= 0) {
            const double f = std::min(0.5, dm * gas.perMass[i]);
            P -= GAM * gas.warmth[i] * dm * gas.perVolume[i];
            c.m *= 1 - f; c.mf = std::min(c.mf * (1 - f), c.m * 0.97);
        } else {
            P -= GAM * warm * dm * gas.perVolume[i];
            c.m -= dm; c.mf -= dm * fresh;
        }
        P = std::max(P, 3000.0);
        gas.P[i] = P; gas.perMass[i] = 1 / c.m; gas.warmth[i] = P * gas.V[i] * gas.perMass[i];
    }

    // ---- a piston and its valves --------------------------------------------------
    void turn(int i) {
        Cylinder& c = cyls[i];
        double a = thetaDeg - c.s.fireDeg;                               // 0 = firing TDC
        if (a < 0) a += 720;
        if (a >= c.next || a < c.at) happen(c, a);
        c.at = a;
        gas.burnt[i] = c.burning ? burnHeat(c, a > 360 ? a - 720 : a) : 0;
    }

    /** What comes once per cycle: the spark, the injector and the valves that shut. */
    void happen(Cylinder& c, double a) {
        constexpr double ARM = 720 - 75, CAM = 720 - 14, NEEDLE = 8;
        const auto passes = [&](double mark) { return c.at < mark && a >= mark; };
        const bool round = a < c.at;                                     // a new cycle
        if (passes(ARM) && c.at > 360) armCombustion(c);
        if (spec.pumpInjector && running > 0 && !muteExtras) {
            // Injector follower load, then needle closure.
            if (passes(CAM) && c.at > 360) cam += running * c.trim * (0.8 + 0.3 * camNoise.bi());
            if ((round || c.at < NEEDLE) && a >= NEEDLE && c.Q > 0 && c.burning) seat += running * (0.6 + 0.8 * thr) * (1 + 0.25 * camNoise.bi());
        }
        const bool in = passes(spec.ivc), out = passes(spec.evc) && c.at > 90;
        if (in || out) {
            const double n = 0.25 + rpm() / spec.redline, loud = spec.diesel || spec.plain ? n * n : n * (1 + 0.2 * n);
            if (in) tick += loud * (0.7 + 0.5 * rng.uni());
            if (out) tick += loud * (0.5 + 0.5 * rng.uni());
        }
        c.next = 1e9;
        for (const double mark : {NEEDLE, spec.evc, spec.ivc, ARM, CAM}) if (mark > a) c.next = std::min(c.next, mark);
    }

    void breathe(int i, double& runnerFlow) {
        static constexpr Air PORT{850}, INLET{315};
        Cylinder& c = cyls[i];
        const double Aev = Aex * lift(c.at, spec.evo, perExhaust);
        if (Aev > 1e-9) {
            Header& h = headers[c.header];
            double Up;
            const double Pp = PATM + 2 * h.pipe.outB + h.pipe.Z * (h.Ulast - c.Ux);
            const double md = valveFlow(gas.P[i], gas.warmth[i], GAM * DT * gas.perVolume[i], Pp, PORT, h.pipe.Z, Aev, Up);
            moveMass(i, md, PORT.warm, 0);
            Up *= (1 + 0.04 * rush * spec.exNoise * rng.bi());        // turbulent jet at the valve
            c.Ux = Up; h.U += Up;
            exFlow += std::max(0.0, md) * DT * 6;
        } else c.Ux = 0;

        c.runner.arrive();
        double Up = 0;
        const double Aiv = Ain * lift(c.at, spec.ivo, perIntake);
        if (Aiv > 1e-9) {
            const double md = valveFlow(gas.P[i], gas.warmth[i], GAM * DT * gas.perVolume[i], PATM + 2 * c.runner.outB, INLET, c.runner.Z, Aiv, Up);
            if (md >= 0) { c.back += md * DT * (1 - c.mf * gas.perMass[i]); moveMass(i, md, INLET.warm, 1); }
            else {
                const double dm = -md * DT, burnt = std::min(c.back, dm), share = burnt / std::max(1e-12, dm);       // re-breathes its own exhaust first
                c.back -= burnt;
                moveMass(i, md, RGAS * (315 + 250 * share), 1 - share);
            }
        }
        const double back = pPlenum - PATM - c.runner.outF;
        runnerFlow += (c.runner.outF - back) * c.runner.Y;
        c.runner.send(c.runner.outB + c.runner.Z * Up, back);
    }

    // ---- intake manifold, throttle and air inlet -------------------------------------
    void stepIntake(double runnerFlow, double& in) {
        duct.arrive();
        // The duct's engine end is at the throttle, its far end is the open inlet.
        double Ud = 0;
        static constexpr Air OUTSIDE{310};
        const double md = valveFlow(pPlenum, RGAS * 320, GAM * DT / Vpl, PATM + boost + 2 * duct.outB, OUTSIDE, duct.Z, Athr * open, Ud);
        pPlenum += 1.4 * DT / Vpl * (runnerFlow * pPlenum - md * RGAS * 312);
        if (omega < 5) pPlenum += (PATM - pPlenum) * DT * 3;
        pPlenum = clampd(pPlenum, 0.12 * PATM, 6 * PATM);

        inNoise.a = inDull + (inBright - inDull) * rush;
        const double hiss = inNoise.lp(rng.bi()) * std::fabs(Ud) * duct.Z * 0.05 * rush * spec.intakeHiss;
        const double back = -ductTip.lp(duct.outF) * 0.96;
        in = duct.outF + back + hiss * (1 - inside);          // levels are set with the plain hiss
        duct.send(duct.outB + duct.Z * Ud + hiss * inside, back);
    }

    // ---- exhaust system ----------------------------------------------------------------
    void stepExhaust(double& exL, double& exR) {
        exL = exR = 0;
        exFlow -= exFlow * DT * 6;
        if (SAME) hissing(DT);
        for (auto& b : banks) {                                            // headers meet at the collector
            Pipe& p0 = b.pipes[0];
            double num = p0.Y * p0.outB;
            for (int h : b.heads) num += headers[h].pipe.Y * headers[h].pipe.outF;
            b.pj = (2 * num + afterfire(b)) * b.share[0];
            for (int h : b.heads) {
                Header& H = headers[h];
                H.pipe.send(H.pipe.outB + H.pipe.Z * H.U, b.pj - H.pipe.outF);
                H.Ulast = H.U;
            }
            b.fIn = b.pj - p0.outB;
        }

        const int last = banks[0].pipes.size() - 1;
        for (int k = 0; k < last; ++k) {
            double avg = 0;
            for (auto& b : banks) {
                Pipe &p = b.pipes[k], &q = b.pipes[k + 1];
                b.pj = (p.Y * p.outF + q.Y * q.outB) * b.share[k + 1];
                avg += b.pj;
            }
            const double mix = k == spec.crossAfter ? spec.crossMix : 0;
            if (mix > 0) {
                avg /= banks.size();
                for (auto& b : banks) b.pj += mix * (avg - b.pj);
            }
            if (k == vented && cutout > 0) for (auto& b : banks) {
                // Straight from the pipe to the open air: what the silencer would have kept, and less of it further on.
                b.vent = b.cut.hp(b.pj) + 0.35 * b.cut.z;
                b.pj *= 1 - 0.35 * cutout;
            }
            for (auto& b : banks) {
                Pipe& p = b.pipes[k];
                p.send(b.fIn, b.pj - p.outF);
                b.fIn = b.pj - b.pipes[k + 1].outB;
            }
        }
        for (auto& b : banks) {                                            // the tailpipe tip
            Pipe& p = b.pipes[last];
            const double low = b.tip.lp(p.outF), back = -low * 0.88;
            double rad = (p.outF - low) * burble + (0.12 - heldBack) * low;
            const double flow = std::fabs(p.outF - back);
            b.flow += (flow - b.flow) * DT * 6;
            const double puff = gust > 0 ? 1 - gust + gust * std::min(flow / (b.flow + 1e-9), 4.0) : 1;
            b.n1.a = bright;
            double nz = b.n1.lp(rng.bi()); nz -= b.n2.lp(nz);
            nz *= flow * puff * 0.022 * rush * spec.exNoise * roar;
            rad += nz * (1 - inside); b.fIn += nz * within;               // hiss from inside the tailpipe takes on its sound
            p.send(b.fIn, back);
            rad = b.air.lp(rad + cutout * b.vent);
            exL += rad * b.panL; exR += rad * b.panR;
        }
    }

    // Unburnt mixture lighting up in the hot exhaust: the pops and bangs.
    double afterfire(Bank& b) {
        b.fuel -= b.fuel * DT * (1.6 + 40 * spec.catalyst);
        if (b.popEnv < 0.02) {
            const double unit = Vd * 1.2;
            const double f = b.fuel / unit;
            if (f > 0.15 && heat > 0.12 && rng.uni() < DT * std::min(f, 6.0) * 7.0 * (0.15 + spec.crackle)) {
                const double loud = 0.25 + rng.uni();
                b.popAmp = std::min(f, 4.0) * loud * unit * 55000;
                b.popEnv = b.popTail = 1; b.popRise = 0; b.popTau = 0.0010 + 0.0022 * rng.uni();
                b.fuel *= 0.35;
            }
        }
        if (b.popTail <= 1e-4) return 0;
        b.popEnv  -= b.popEnv * DT / b.popTau;
        b.popTail -= b.popTail * DT / (b.popTau * 4);
        b.popRise += (1 - b.popRise) * DT / 0.00012;
        // The burning pocket swells, then shrinks again as it cools: a crack, not a thud.
        // Limited so it never exceeds a strong blowdown pulse.
        const double swell = (b.popEnv - 0.25 * b.popTail) * b.popRise;
        return clampd(b.popAmp * 1.25 * swell, -0.25, 0.60) * (1 + 0.5 * rng.bi()) * (plain ? 1 : clampd(rpm() / spec.idle - 1, 0.3, 1));     // softer near idle
    }

    // ---- crankshaft, only for an engine that finds its own idle -----------------------------
    void stepCrank(double T) {
        const double n = omega * 60 / (2 * PI) / spec.redline;
        const double vol = spec.litres * 1e-3;
        const double fmep = (0.55 + 0.45 * n + 0.75 * n * n) * 1e5 * spec.friction;
        double drag = fmep * vol / (4 * PI);
        if (spec.blown == Blown::Roots) drag += 0.10 * boost * vol / (4 * PI) * 4;
        T -= omega > 0.5 ? drag : drag * omega * 2;
        omega = std::max(0.0, omega + T / spec.inertia * DT);
    }

    // ---- valve train, block -----------------------------------------------------------------
    void stepMechanical(double knock, double& mech) {
        const double k = knockHp.hp(knock) * 2.2e-4;
        clunk -= clunk * DT * 420;
        // A diesel knocks almost as hard at idle as under load, and the whole block rings with it.
        double low = 1, knocks = k, ring = 0;
        if (spec.diesel && !plain) {
            const double top = 0.7 * spec.redline;
            low = 1 + (std::max(1.0, top / std::max(rpm(), 0.9 * spec.idle)) - 1) * (1 - ease * (0.2 + 0.8 * thrLP));
            const double f = inCabin ? 0 : clampd((low - 1) / (top / spec.idle - 1), 0, 1);      // 1 at idle, 0 at high revs
            knocks *= 1 + 3 * f;
            ringing = std::max(ringing * (1 - DT / 0.014), std::fabs(k));
            ring = ringLp2.lp(ringLp1.lp(rng.bi())) * ringing * 3 * f * (1 + 3 * f) * low;
        }
        const double rattle = tickLp.lp(tick * (0.6 + rng.bi())) * 2.0;
        const double ex = (knocks + rattle) * low + clunk * (0.7 + 0.6 * rng.bi());
        tick -= tick * DT * 2600;
        double y = ring + res[0].run(ex) * 1.2 + res[1].run(ex) + res[2].run(ex) * 0.8;
        mech = mechLp.lp(y) * gMech * spec.mechLevel;
        if (muteExtras || !spec.pumpInjector) return;
        cam -= cam * DT / 0.007;
        seat -= seat * DT / 0.0016;
        const double beat = head.run(camNoise.bi() * cam);
        const double tap = needle.run(camNoise.bi() * seat);
        const double speed = rpm() / spec.redline;
        mech *= 1 - running * (0.48 + 0.33 * turbo);
        mech += (0.30 + 1.65 * speed + 0.45 * turbo) * (2.5 * beat + 1.16 * tap);
    }

    // ---- turbo, blow-off valve, supercharger ----------------------------------------------------
    double blowerSound() {
        if (muteExtras || spec.blown == Blown::None) return 0;
        wob += 0.0006 * (rng.bi() - wob);
        double y = 0;
        if (spec.blown == Blown::Turbo) {
            phTurbo += shaft * (1 + 0.05 * wob); phTurbo -= std::floor(phTurbo);
            y += (wave(phTurbo) * 0.55 + 0.30 * wave(2 * phTurbo)) * blast * 0.075 * spec.whistle;
            y += whLp.lp(rng.bi()) * blast * turbo * 0.045 * spec.whistle * spec.turboHiss;   // compressor rush
            if (bovT > 0) {
                bovT -= DT;
                double nz = bovLp.lp(rng.bi()); nz = bovHp.hp(nz);
                if (spec.bov == Valve::BlowOff) {
                    const double t = 0.55 - bovT;
                    y += nz * bovAmp * std::exp(-t * 8.5) * (1 - std::exp(-t * 220)) * 0.95;
                } else {                                                            // compressor surge: "stu-tu-tu"
                    const double t = 0.95 - bovT;
                    bovPhase += (27 - 15 * t) * DT; bovPhase -= std::floor(bovPhase);
                    const double chop = std::exp(-bovPhase * 5.5) * (1 - std::exp(-bovPhase * 60));
                    y += nz * bovAmp * chop * std::exp(-t * 2.6) * 1.5;
                    y += wave(phTurbo * 0.5) * chop * bovAmp * std::exp(-t * 3) * 0.10;
                }
            }
        } else {
            // Meshing rotors: pitch locked to the crank, loudness follows boost.
            phBlower += shaft * (1 + 0.004 * wob); phBlower -= std::floor(phBlower);
            y += (wave(phBlower) + 0.55 * wave(2 * phBlower + 0.7 / (2 * PI)) + 0.32 * wave(3 * phBlower + 1.9 / (2 * PI)) + 0.15 * wave(4 * phBlower)) * blast * 0.13 * spec.whistle;
        }
        return y;
    }
};

}  // namespace firing
