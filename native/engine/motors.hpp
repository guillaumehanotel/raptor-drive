// The engines of the vehicles, in the words of core.hpp. Names are those of src/audio/motors.ts, which also gives idle and red line.
// A template, because tools/build-engine.mjs --reference hands the same engines to the original FIRING ORDER.
#pragma once

#include <cstring>
#include <initializer_list>

namespace motors {

constexpr const char* NAMES[] = {"ranger", "multipla", "sv650"};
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
    return false;
}

}  // namespace motors
