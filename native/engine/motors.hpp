// The engines of the vehicles, in the words of core.hpp. Names are those of src/audio/motors.ts, which also gives idle and red line.
// A template, because tools/build-engine.mjs --reference hands the same engines to the original FIRING ORDER.
#pragma once

#include <cstring>
#include <initializer_list>

namespace motors {

constexpr const char* NAMES[] = {"ranger", "peugeot", "landcruiser", "multipla", "impala", "barbie", "delorean", "gti", "nissan", "vw", "tuktuk", "citroen", "sandshark", "hopper",
                                 "sv650", "forklift", "boomlift"};
constexpr int COUNT = sizeof NAMES / sizeof NAMES[0];

/** One cylinder after another: degrees of the crank, side of the engine, metres to the collector. */
template <class S> void fires(S& s, std::initializer_list<double> degrees, std::initializer_list<int> banks, std::initializer_list<double> headers) {
    int i = 0;
    for (double degree : degrees) {
        s.cyl.push_back({degree, banks.begin()[i % banks.size()], headers.begin()[i % headers.size()], -1});
        ++i;
    }
}

template <class S> bool describe(const char* name, S& s) {
    using Blown = decltype(s.blown);
    using Valve = decltype(s.bov);
    const auto is = [name](const char* other) { return !std::strcmp(name, other); };

    if (is("ranger")) {                                    // 3.0 V6, two small turbos, two pipes
        fires(s, {0, 120, 240, 360, 480, 600}, {0, 1}, {0.20, 0.24, 0.28, 0.22, 0.25, 0.27});
        s.litres = 3.0; s.boreStroke = 0.99; s.compression = 9.5; s.inertia = 0.18;
        s.evo = 120; s.evc = 380; s.ivo = 342; s.ivc = 596; s.burnVar = 0.05;
        s.headerDia = 0.040;
        s.exhaust = {{0.18, 0.050, 3600, 0.85}, {1.6, 0.064, 7500, 0.97}, {0.48, 0.150, 2800, 0.94}, {0.70, 0.064, 7500, 0.97}};
        s.crossAfter = 1; s.crossMix = 0.55; s.steep = 1.1; s.exNoise = 1.1; s.crackle = 0.45;
        s.blown = Blown::Turbo; s.boostBar = 1.1; s.spool = 0.75; s.bov = Valve::BlowOff; s.whistle = 1.1;
        s.inLevel = 0.42; s.mechLevel = 0.20;
        return true;
    }
    if (is("peugeot")) {                                   // 1.2 three-cylinder turbo: the manifold is cast into the head
        fires(s, {0, 240, 480}, {0}, {0.13, 0.10, 0.12});
        s.litres = 1.199; s.boreStroke = 0.829; s.compression = 10.5; s.rodRatio = 1.6; s.inertia = 0.10;
        s.breath = 0.90; s.evo = 126; s.evc = 376; s.ivo = 344; s.ivc = 592; s.burnVar = 0.05;
        s.headerDia = 0.038;
        s.exhaust = {{0.14, 0.046, 3200, 0.85}, {2.0, 0.054, 6500, 0.97}, {0.46, 0.150, 2700, 0.94}, {0.40, 0.052, 7000, 0.97}};
        s.steep = 0.95; s.crackle = 0.3;
        s.blown = Blown::Turbo; s.boostBar = 1.2; s.spool = 0.55; s.bov = Valve::BlowOff; s.whistle = 1.2;
        s.plenum = 2.0; s.inLevel = 0.44; s.mechLevel = 0.26;
        s.block = {{950, 2000, 3700}};
        return true;
    }
    if (is("landcruiser")) {                               // 4.2 turbo diesel, six in a row: slow, deep and even
        s.diesel = true;
        fires(s, {0, 120, 240, 360, 480, 600}, {0}, {0.30, 0.38, 0.34, 0.44, 0.32, 0.40});
        s.litres = 4.164; s.boreStroke = 0.94; s.compression = 18.8; s.inertia = 0.6;
        s.breath = 0.90; s.evo = 126; s.evc = 372; s.ivo = 348; s.ivc = 580; s.burnVar = 0.05; s.friction = 1.2;
        s.headerDia = 0.042;
        s.exhaust = {{0.22, 0.056, 2700, 0.85}, {2.3, 0.064, 5200, 0.97}, {0.62, 0.180, 2300, 0.93}, {1.1, 0.060, 5500, 0.97}};
        s.steep = 0.8;
        s.blown = Blown::Turbo; s.boostBar = 0.9; s.spool = 1.2; s.whistle = 1.5; s.plenum = 7;
        s.inLevel = 0.32; s.mechLevel = 0.55;
        s.block = {{680, 1550, 2900}};
        return true;
    }
    if (is("multipla")) {                                  // 1.9 JTD: common rail, so no knocking injectors
        s.diesel = true;
        fires(s, {0, 180, 360, 540}, {0}, {0.24, 0.20, 0.21, 0.25});
        s.litres = 1.91; s.boreStroke = 0.907; s.compression = 18.5; s.inertia = 0.15;
        s.breath = 0.85; s.evo = 128; s.evc = 372; s.ivo = 348; s.ivc = 578; s.burnVar = 0.05;
        s.headerDia = 0.036;
        s.exhaust = {{0.15, 0.045, 2800, 0.84}, {1.9, 0.055, 5500, 0.97}, {0.50, 0.160, 2400, 0.93}, {0.60, 0.054, 6000, 0.97}};
        s.steep = 0.8;
        s.blown = Blown::Turbo; s.boostBar = 1.1; s.spool = 0.8; s.whistle = 1.4;
        s.inLevel = 0.32; s.mechLevel = 0.50;
        s.block = {{800, 1750, 3300}};
        return true;
    }
    if (is("impala")) {                                    // 6.5 big block: cast manifolds, two long pipes, hardly joined
        // Firing order 1-8-4-3-6-5-7-2: each side fires unevenly, and that is the burble.
        fires(s, {0, 90, 180, 270, 360, 450, 540, 630}, {0, 1, 1, 0, 1, 0, 0, 1}, {0.42, 0.60, 0.36, 0.68, 0.52, 0.40, 0.72, 0.48});
        s.litres = 6.49; s.boreStroke = 1.09; s.compression = 10.2; s.inertia = 0.42;
        s.evo = 116; s.evc = 388; s.ivo = 334; s.ivc = 602; s.burnVar = 0.07;
        s.headerDia = 0.046;
        s.exhaust = {{1.4, 0.062, 8000, 0.97}, {1.0, 0.060, 7500, 0.97}, {0.55, 0.150, 3200, 0.94}, {0.80, 0.058, 8000, 0.97}};
        s.crossAfter = 0; s.crossMix = 0.25; s.steep = 1.0; s.exNoise = 1.1; s.crackle = 0.35;
        s.plenum = 4.0; s.inLevel = 0.36; s.mechLevel = 0.20;
        s.block = {{780, 1750, 3400}};
        return true;
    }
    if (is("barbie")) {                                    // 5.7 small block: tubular headers, two pairs of pipes side by side
        fires(s, {0, 90, 180, 270, 360, 450, 540, 630}, {0, 1, 1, 0, 1, 0, 0, 1}, {0.62, 0.70, 0.58, 0.74, 0.66, 0.60, 0.76, 0.64});
        s.litres = 5.67; s.boreStroke = 1.077; s.compression = 10.5; s.inertia = 0.22;
        s.evo = 114; s.evc = 386; s.ivo = 336; s.ivc = 598; s.burnVar = 0.06;
        s.headerDia = 0.044;
        s.exhaust = {{0.90, 0.064, 8500, 0.975}, {0.70, 0.062, 8000, 0.97}, {0.48, 0.150, 3400, 0.94}, {0.45, 0.062, 8500, 0.975}};
        s.crossAfter = 0; s.crossMix = 0.45; s.steep = 1.1; s.exNoise = 1.1; s.crackle = 0.5;
        s.plenum = 3.5; s.inLevel = 0.42; s.mechLevel = 0.18;
        s.block = {{840, 1850, 3500}};
        return true;
    }
    if (is("delorean")) {                                  // 2.85 PRV: a V8 short of two cylinders, so it fires after 90 degrees, then 150
        fires(s, {0, 90, 240, 330, 480, 570}, {0, 1}, {0.34, 0.40, 0.44, 0.36, 0.41, 0.46});
        s.litres = 2.849; s.boreStroke = 1.247; s.compression = 8.8; s.inertia = 0.17;
        s.breath = 0.90; s.evo = 122; s.evc = 378; s.ivo = 342; s.ivc = 594; s.burnVar = 0.06;
        s.headerDia = 0.040;
        s.exhaust = {{0.60, 0.050, 7000, 0.96}, {0.48, 0.150, 2900, 0.93}, {0.40, 0.048, 8000, 0.97}};
        s.crossAfter = 1; s.crossMix = 0.6; s.steep = 1.0; s.crackle = 0.25;
        s.inLevel = 0.46; s.mechLevel = 0.24;
        s.block = {{980, 2150, 3900}};
        return true;
    }
    if (is("gti")) {                                       // 1.9 injected eight-valve four, free-breathing and eager
        fires(s, {0, 180, 360, 540}, {0}, {0.44, 0.50, 0.47, 0.53});
        s.litres = 1.905; s.boreStroke = 0.943; s.compression = 9.6; s.inertia = 0.10;
        s.breath = 1.05; s.evo = 120; s.evc = 382; s.ivo = 340; s.ivc = 600; s.burnVar = 0.05;
        s.headerDia = 0.041;
        s.exhaust = {{1.7, 0.052, 9000, 0.975}, {0.42, 0.135, 3800, 0.94}, {0.42, 0.048, 9000, 0.975}};
        s.steep = 1.15; s.crackle = 0.45;
        s.runnerLen = 0.36; s.plenum = 2.2; s.inLevel = 0.62; s.mechLevel = 0.20;
        s.block = {{1000, 2200, 4000}};
        return true;
    }
    if (is("nissan")) {                                    // 1.8 sixteen-valve turbo, wide pipe behind it
        fires(s, {0, 180, 360, 540}, {0}, {0.22, 0.17, 0.19, 0.25});
        s.litres = 1.809; s.boreStroke = 0.993; s.compression = 8.5; s.inertia = 0.11;
        s.breath = 1.1; s.evo = 122; s.evc = 380; s.ivo = 342; s.ivc = 598; s.burnVar = 0.06;
        s.headerDia = 0.040;
        s.exhaust = {{0.20, 0.052, 3900, 0.86}, {1.9, 0.072, 9000, 0.975}, {0.42, 0.150, 4000, 0.95}, {0.40, 0.076, 9000, 0.975}};
        s.steep = 1.15; s.exNoise = 1.2; s.crackle = 0.75;
        s.blown = Blown::Turbo; s.boostBar = 1.0; s.spool = 0.95; s.bov = Valve::BlowOff; s.whistle = 1.5;
        s.inLevel = 0.44; s.mechLevel = 0.22;
        s.block = {{1050, 2250, 4100}};
        return true;
    }
    if (is("vw")) {                                        // 1.6 air-cooled: the front cylinders reach the muffler through the heat exchangers
        fires(s, {0, 180, 360, 540}, {0}, {0.85, 0.25, 0.88, 0.23});
        s.litres = 1.584; s.boreStroke = 1.24; s.compression = 7.5; s.rodRatio = 1.99; s.inertia = 0.13;
        s.breath = 0.70; s.evo = 135.5; s.evc = 364; s.ivo = 352.5; s.ivc = 577; s.burnDur = 62;
        s.burnVar = 0.25; s.friction = 1.8;                // one small carburettor feeds all four through long pipes; the fan drags
        s.headerDia = 0.034;
        s.exhaust = {{0.50, 0.130, 2600, 0.93}, {0.22, 0.040, 8000, 0.97}};
        s.steep = 0.9; s.crackle = 0.12;
        s.runnerLen = 0.28; s.plenum = 0.6; s.ductLen = 0.25; s.inLevel = 0.30; s.mechLevel = 0.32;
        s.block = {{950, 2100, 3900}};
        return true;
    }
    if (is("tuktuk")) {                                    // 200 cc four-stroke single, a tin can for a silencer
        fires(s, {0}, {0}, {0.42});
        s.litres = 0.199; s.boreStroke = 1.12; s.compression = 9.0; s.inertia = 0.022;
        s.breath = 1.0; s.evo = 118; s.evc = 384; s.ivo = 336; s.ivc = 600; s.burnVar = 0.12; s.friction = 1.4;
        s.headerDia = 0.026;
        s.exhaust = {{0.32, 0.070, 5200, 0.95}, {0.12, 0.024, 10000, 0.98}};
        s.steep = 1.25; s.exNoise = 1.2; s.crackle = 0.5;
        s.runnerLen = 0.12; s.plenum = 0.5; s.ductLen = 0.2; s.inLevel = 0.42; s.mechLevel = 0.34;
        s.block = {{1250, 2650, 4800}};
        return true;
    }
    if (is("citroen")) {                                   // 602 cc flat twin: one bang per turn, a fan, and tappets
        fires(s, {0, 360}, {0}, {0.62, 0.58});
        s.litres = 0.602; s.boreStroke = 1.057; s.compression = 8.5; s.inertia = 0.07;
        s.breath = 0.85; s.evo = 124; s.evc = 374; s.ivo = 346; s.ivc = 588; s.burnVar = 0.14; s.friction = 1.6;
        s.headerDia = 0.032;
        s.exhaust = {{0.48, 0.105, 3000, 0.93}, {1.1, 0.034, 7500, 0.97}};
        s.steep = 1.0; s.crackle = 0.2;
        s.runnerLen = 0.34; s.plenum = 0.6; s.ductLen = 0.25; s.inLevel = 0.36; s.mechLevel = 0.38;
        s.block = {{1050, 2350, 4300}};
        return true;
    }
    if (is("sandshark")) {                                 // 2.0 flat four of a beach buggy: a megaphone on each side
        fires(s, {0, 180, 360, 540}, {0, 1, 1, 0}, {0.52, 0.58, 0.55, 0.60});
        s.litres = 1.97; s.boreStroke = 1.26; s.compression = 9.5; s.inertia = 0.11;
        s.breath = 1.0; s.evo = 114; s.evc = 390; s.ivo = 332; s.ivc = 604; s.burnVar = 0.09; s.friction = 1.4;
        s.headerDia = 0.040;
        s.exhaust = {{0.50, 0.056, 12000, 0.985}, {0.38, 0.094, 10000, 0.98}};
        s.steep = 1.35; s.exNoise = 1.3; s.crackle = 0.7; s.bare = 1;
        s.runnerLen = 0.22; s.plenum = 1.2; s.ductLen = 0.25; s.inLevel = 0.46; s.mechLevel = 0.28;
        s.block = {{950, 2100, 3900}};
        return true;
    }
    if (is("hopper")) {                                    // 3.5 racing V6: equal headers, hardly any silencer
        fires(s, {0, 120, 240, 360, 480, 600}, {0, 1}, {0.500, 0.506, 0.496, 0.503, 0.498, 0.508});
        s.litres = 3.5; s.boreStroke = 1.28; s.compression = 12.5; s.rodRatio = 1.8; s.inertia = 0.11;
        s.breath = 1.25; s.evo = 116; s.evc = 388; s.ivo = 334; s.ivc = 606; s.friction = 1.2;
        s.headerDia = 0.044;
        s.exhaust = {{0.70, 0.062, 12500, 0.985}, {0.28, 0.105, 8000, 0.97}, {0.25, 0.062, 12500, 0.985}};
        s.crossAfter = 0; s.crossMix = 0.35; s.steep = 1.35; s.exNoise = 1.1; s.crackle = 0.5;
        s.runnerLen = 0.20; s.plenum = 5.0; s.ductLen = 0.35; s.inLevel = 0.58; s.mechLevel = 0.20;
        s.block = {{1150, 2450, 4400}};
        return true;
    }
    if (is("sv650")) {                                     // 90 degrees between the cylinders: 270 of crank, then 450
        fires(s, {0, 270}, {0}, {0.52, 0.74});
        s.litres = 0.645; s.boreStroke = 1.294; s.compression = 11.5; s.rodRatio = 1.8; s.inertia = 0.021;
        s.breath = 1.15; s.evo = 118; s.evc = 384; s.ivo = 336; s.ivc = 604; s.friction = 1.2; s.burnVar = 0.06;
        s.headerDia = 0.040;
        s.exhaust = {{0.50, 0.048, 12000, 0.98}, {0.38, 0.092, 5500, 0.95}, {0.09, 0.046, 12000, 0.99}};
        s.steep = 1.2; s.exNoise = 1.2; s.crackle = 0.4;
        s.runnerLen = 0.17; s.plenum = 0.8; s.ductLen = 0.3;
        s.inLevel = 0.50; s.mechLevel = 0.22;
        s.block = {{1100, 2300, 4300}};
        return true;
    }
    if (is("forklift")) {                                  // 2.0 industrial four on gas, under a heavy muffler
        fires(s, {0, 180, 360, 540}, {0}, {0.24, 0.20, 0.22, 0.26});
        s.litres = 2.0; s.boreStroke = 1.0; s.compression = 8.7; s.inertia = 0.28;
        s.breath = 0.70; s.evo = 130; s.evc = 370; s.ivo = 348; s.ivc = 582; s.burnVar = 0.08; s.friction = 1.4;
        s.headerDia = 0.036;
        s.exhaust = {{0.90, 0.046, 6500, 0.96}, {0.45, 0.140, 2700, 0.93}, {0.70, 0.042, 7000, 0.97}};
        s.steep = 1.0; s.crackle = 0.1;
        s.plenum = 1.6; s.inLevel = 0.36; s.mechLevel = 0.40;
        s.block = {{820, 1800, 3400}};
        return true;
    }
    if (is("boomlift")) {                                  // 1.1 three-cylinder diesel, all clatter
        s.diesel = true;
        fires(s, {0, 240, 480}, {0}, {0.16, 0.12, 0.15});
        s.litres = 1.123; s.boreStroke = 0.995; s.compression = 22; s.inertia = 0.16;
        s.breath = 0.75; s.evo = 130; s.evc = 370; s.ivo = 349; s.ivc = 578; s.burnVar = 0.06; s.friction = 1.4;
        s.headerDia = 0.032;
        s.exhaust = {{0.55, 0.038, 5000, 0.95}, {0.40, 0.110, 2500, 0.92}, {0.28, 0.036, 7000, 0.97}};
        s.steep = 0.9;
        s.runnerLen = 0.18; s.plenum = 0.9; s.ductLen = 0.25; s.inLevel = 0.30; s.mechLevel = 0.62;
        s.block = {{880, 1950, 3600}};
        return true;
    }
    return false;
}

/** What the boost of the game does to it: how each vehicle goes mad. A field left out is 0. */
template <class F> F frenzyOf(const char* name) {
    const auto is = [name](const char* other) { return !std::strcmp(name, other); };
    F f;
    if (is("ranger"))      { f.pressure = 0.9; f.whistle = 2.6; f.cutout = 0.5; f.roar = 1.0; }                       // both turbos at once
    if (is("peugeot"))     { f.pressure = 1.2; f.whistle = 3.0; f.gulp = 0.8; f.cutout = 0.25; }                      // all turbo, then the valve lets go
    if (is("landcruiser")) { f.pressure = 0.8; f.whistle = 1.8; f.clatter = 0.4; f.roar = 1.0; f.cutout = 0.25; }     // a rumble and a whistle
    if (is("multipla"))    { f.pressure = 0.8; f.whistle = 1.0; f.clatter = 1.2; f.cutout = 0.4; }                    // about to burst
    if (is("impala"))      { f.cutout = 1.0; f.misfire = 0.03; }                                                      // open pipes
    if (is("barbie"))      { f.gulp = 1.0; f.cutout = 0.8; f.misfire = 0.02; }                                        // wide open, and it crackles
    if (is("delorean"))    { f.gulp = 1.4; f.cutout = 0.3; }                                                          // wide open intake
    if (is("gti"))         { f.gulp = 1.6; f.cutout = 0.25; }                                                         // it barks through its intake
    if (is("nissan"))      { f.pressure = 0.8; f.whistle = 1.5; f.cutout = 0.35; f.misfire = 0.03; }                  // turbo, then the valve
    if (is("vw"))          { f.gulp = 0.8; f.clatter = 2.2; f.misfire = 0.12; f.cutout = 0.8; }                       // runs away
    if (is("tuktuk"))      { f.misfire = 0.30; f.cutout = 0.8; }                                                      // backfires without end
    if (is("citroen"))     { f.clatter = 1.0; f.misfire = 0.12; f.cutout = 0.4; }                                     // dying
    if (is("sandshark"))   { f.cutout = 1.0; f.misfire = 0.06; f.roar = 0.6; }                                        // open pipes
    if (is("hopper"))      { f.gulp = 0.9; f.cutout = 0.8; }                                                          // howls
    if (is("sv650"))       { f.gulp = 1.8; f.clatter = 1.5; f.cutout = 1.0; }                                         // howls, gears and all
    if (is("forklift"))    { f.clatter = 0.9; f.misfire = 0.05; f.cutout = 0.4; }                                     // should not turn so fast
    if (is("boomlift"))    { f.clatter = 1.2; f.cutout = 0.4; }                                                       // neither should this one
    return f;
}

}  // namespace motors
