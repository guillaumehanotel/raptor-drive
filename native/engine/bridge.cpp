// What the audio thread of the game calls: pick an engine, tell how fast it turns, get four tracks at the rate of the sound card.
// SPDX-License-Identifier: MIT
//
// Compiled to src/audio/engine.wasm by node tools/build-engine.mjs. The sieve and the level control come from the Studio of FIRING ORDER.
#include "core.hpp"
#include "exhaust.hpp"
#include "motors.hpp"
#include "tuned.hpp"
#ifdef TUNING
#include "meter.hpp"
#endif

using namespace firing;

namespace {

typedef float Four __attribute__((vector_size(16)));          // exhaust left, exhaust right, intake, mechanical

constexpr int TAPS = 48, PLACES = 256, LONGEST = 1024;        // samples in one call
constexpr double BLINKS = 14, DUTY = 0.5, SAG = 0.018;        // the limiter: per second, share of the time without spark, revs lost meanwhile
constexpr double COAST = 0.1;                                 // see breath()
constexpr float INTAKE = 0.55f, MECHANICAL = 0.8f;            // as heard a few metres behind: the plain sum of the tracks is that
constexpr float CLEAN = 2.5f, ROOM = 2.5f;                    // beyond, peaks are rounded off: a pop of the exhaust is 20 times louder than the engine

Tank tank;
Engine engine;
int chosen = -1;

float sieve[PLACES][TAPS];                                    // the low-pass filter down from 96 kHz, for each place between two steps
Four past[2 * TAPS];                                          // every step is written twice, so that the last ones are always in a row
int newest = 0;
double stride = 2, between = 0;                               // steps for one sample of the sound card, and where the next one falls

double rpm = 0, gas = 0, sag = 0, blink = 0, fury = 0;
Four depth{};                                                 // below 30 Hz: nobody hears it, but it would fool the level control
float dive = 0;
double loudness = 0, gain = 1, breathing = 1;
float bold = 1;                                               // of the pipes alone
float tracks[4][LONGEST];

/** Without a throttle, the model of a diesel puffs as loud with no fuel as with all of it. On a real one, the turbine and the silencers stop that. */
double breath() { return engine.spec.diesel ? COAST + (1 - COAST) * std::pow(engine.throttle(), 0.7) : 1; }

float limit(float x) {
    const float over = std::fabs(x) - CLEAN;
    return over <= 0 ? x : std::copysign(CLEAN + ROOM * over / (over + ROOM), x);
}

void step() {
    double a, b, c, d;
    engine.step(a, b, c, d);
    newest = newest ? newest - 1 : TAPS - 1;
    past[newest] = past[newest + TAPS] = Four{static_cast<float>(a), static_cast<float>(b), static_cast<float>(c), static_cast<float>(d)};
}

EngineSpec specOf(int motor, double idle, double redline, const motors::Exhaust& exhaust = {}) {
    EngineSpec spec;
    motors::describe(motors::NAMES[motor], spec);
    motors::refit(spec, exhaust);
    spec.idle = idle; spec.redline = redline;
    return spec;
}

}  // namespace

extern "C" {

/** Once, with the rate of the sound card. */
void prepare(double rate) {
    stride = SR / rate;
    dive = static_cast<float>(lpCoef(30, rate));
    const double cutoff = 0.46 * std::min(1.0, rate / RATE);
    for (int place = 0; place < PLACES; ++place) {
        double sum = 0, row[TAPS];
        for (int i = 0; i < TAPS; ++i) {
            const double x = i - 23 + static_cast<double>(place) / PLACES, turn = PI * x / 23;
            const double window = std::fabs(x) >= 23 ? 0 : 0.42 + 0.5 * std::cos(turn) + 0.08 * std::cos(2 * turn);
            row[i] = window * (std::fabs(x) < 1e-9 ? cutoff : std::sin(PI * cutoff * x) / (PI * x));
            sum += row[i];
        }
        for (int i = 0; i < TAPS; ++i) sieve[place][i] = static_cast<float>(row[i] / sum);
    }
}

int count() { return motors::COUNT; }
const char* name(int motor) { return motors::NAMES[motor]; }
double idle(int motor) { return TUNED[motor].idle; }
double redline(int motor) { return TUNED[motor].redline; }
float* track(int i) { return tracks[i]; }

/** Another engine takes the place of this one, already turning at that speed. Its exhaust: see exhaust.hpp. The levels stay those of its own, so that a louder one is louder. */
void choose(int motor, double turning, double silencer, double length, double uneven, int exits) {
    const motors::Exhaust exhaust{silencer, length, uneven, exits};
    chosen = motor;
    tank.clear();
    engine.start(specOf(motor, TUNED[motor].idle, TUNED[motor].redline, exhaust), TUNED[motor].levels, tank);
    bold = static_cast<float>(motors::louder(exhaust));
    engine.frenzy = motors::frenzyOf<Frenzy>(motors::NAMES[motor]);
    engine.governed = false;                                  // the game says how fast it turns, and it may be too fast
    for (Four& x : past) x = Four{};
    rpm = turning; gas = sag = blink = fury = 0;
    depth = Four{}; loudness = 0; gain = 1; breathing = breath();
}

/** Fills the tracks. `turning`, `pedal` and `boost` are where the engine is at the end of them. */
void render(int frames, double turning, double pedal, int cut, int limiting, double speed, double boost) {
    if (chosen < 0 || frames > LONGEST) return;
    const double faster = (turning - rpm) / frames, deeper = (pedal - gas) / frames, madder = (boost - fury) / frames, blinks = BLINKS * frames / (RATE * 2 / stride);
    blink = limiting ? blink + blinks - std::floor(blink + blinks) : 0;
    const bool dark = cut || (limiting && blink < DUTY);
    const double lost = limiting && dark ? SAG : 0, sagging = 1 - std::exp(-frames * stride * DT / 0.03);
    const double sink = (lost - sag) * sagging / frames, puff = (breath() - breathing) * (1 - std::exp(-frames * stride * DT / 0.04)) / frames;
    double power = 0;
    for (int n = 0; n < frames; ++n) {
        rpm += faster; gas += deeper; sag += sink; fury += madder;
        engine.hold(rpm * (1 - sag), gas, dark, speed, clampd(fury, 0, 1));
        for (between += stride; between >= 1; between -= 1) step();
        const float* taps = sieve[static_cast<int>(between * PLACES)];
        const Four* from = past + newest;
        Four sum{};
        for (int i = 0; i < TAPS; ++i) sum += from[i] * taps[i];
        breathing += puff;
        const float air = static_cast<float>(breathing);
        depth += dive * (sum - depth);
        sum = (sum - depth) * Four{air, air, air * INTAKE, MECHANICAL};
        for (int t = 0; t < 4; ++t) tracks[t][n] = sum[t];
        const double left = sum[0] + sum[2] + sum[3], right = sum[1] + sum[2] + sum[3];
        power += left * left + right * right;
    }
    engine.settle();
    // The level control of a recorder: idle stays audible, full throttle does not drown everything.
    power /= 2 * frames;
    const double seconds = frames * stride * DT;
    loudness += (power - loudness) * (1 - std::exp(-seconds / (power > loudness ? 0.023 : 0.2)));
    const double wanted = std::min(6.0, std::pow(std::sqrt(loudness) / 0.9 + 1e-4, -0.55));
    const double rise = (wanted - gain) * (1 - std::exp(-seconds / 0.01)) / frames;
    for (int n = 0; n < frames; ++n) {
        gain += rise;
        for (auto& t : tracks) t[n] = limit(t[n] * static_cast<float>(gain));
        tracks[0][n] *= bold; tracks[1][n] *= bold;
    }
}

#ifdef TUNING
// The rest only serves tools/build-engine.mjs, in a version that is thrown away.

/** The levels of an engine and the air it needs to idle, then how many cells its pipes take, with its own exhaust and with the longest. */
double* tune(int motor, double idle, double redline) {
    static double found[6];
    const Tuned t = Engine::measure(specOf(motor, idle, redline), tank);
    found[0] = t.exhaust; found[1] = t.intake; found[2] = t.mechanical; found[3] = t.idleTrim; found[4] = static_cast<double>(tank.asked);
    tank.clear();
    engine.start(specOf(motor, idle, redline, {1, 2, 1, 2}), {}, tank);
    found[5] = static_cast<double>(tank.asked);
    return found;
}

Meter meter;

/** The drives of reference.cpp: starts one, */
void rehearse(int motor, double idle, double redline, int seed) {
    tank.clear();
    engine.start(specOf(motor, idle, redline), {}, tank, seed);
    meter = Meter();
}
/** plays one image of the game, */
void act(double rpm0, double gas0, double rpm1, double gas1, int cut) {
    for (int k = 0; k < 1600; ++k) {
        const double u = k / 1600.0;
        double out[4];
        engine.hold(rpm0 + (rpm1 - rpm0) * u, gas0 + (gas1 - gas0) * u, cut);
        engine.step(out[0], out[1], out[2], out[3]);
        if (k % 256 == 0) engine.settle();
        meter.add(out);
    }
}
/** and tells how loud it was. */
double heard(int track, int band) { return meter.level(track, band); }
#endif

}
