// Another exhaust on an engine of motors.hpp. Nothing in the game asks for it yet: the audio lab does.
#pragma once

#include <algorithm>
#include <cmath>

namespace motors {

/** The defaults leave everything as it came. */
struct Exhaust {
    double silencer = 1;                                   // 1 its own, 0 a straight pipe instead
    double length = 1;                                     // of the pipes, times their own
    double uneven = 0;                                     // 0 its own headers, 1 one in two much longer
    int exits = 0;                                         // lines of pipes up to the open air, 0 for as many as it came with
};

constexpr double LONGER = 0.9;                             // m, what one header in two gets
constexpr double STRAIGHT_HZ = 12000, STRAIGHT_GAIN = 0.985;       // what a plain pipe lets through
constexpr double SHARED = 1.25;                            // width of one line that takes the place of two

/** The silencer of the model is an empty chamber: this is the wool it lacks. Applied last, or the level control would take it back. */
inline double louder(const Exhaust& e) { return 2 - std::min(1.0, std::max(0.0, e.silencer)); }

template <class S> void refit(S& s, const Exhaust& e) {
    const int n = s.cyl.size(), last = s.exhaust.size() - 1;
    int silencer = 0, lines = 1;
    for (int k = 1; k <= last; ++k) if (s.exhaust[k].dia > s.exhaust[silencer].dia) silencer = k;
    for (auto& c : s.cyl) lines = std::max(lines, c.bank + 1);

    if (e.exits == 1 && lines == 2) {
        for (auto& c : s.cyl) c.bank = 0;
        for (auto& p : s.exhaust) p.dia *= SHARED;
        lines = 1;
    } else if (e.exits == 2 && lines == 1 && n > 1) {      // one cylinder in two on each side, in the order they fire
        for (int i = 0; i < n; ++i) s.cyl[i].bank = i % 2;
        for (auto& p : s.exhaust) p.dia /= SHARED;
        s.crossAfter = -1;
        lines = 2;
    }

    if (e.silencer < 1) {
        auto& box = s.exhaust[silencer];
        const double narrow = s.exhaust[silencer ? silencer - 1 : 1].dia, kept = std::max(0.0, e.silencer);
        box.dia = narrow * std::pow(box.dia / narrow, kept);
        box.lossHz = STRAIGHT_HZ * std::pow(box.lossHz / STRAIGHT_HZ, kept);
        box.gain = STRAIGHT_GAIN + (box.gain - STRAIGHT_GAIN) * kept;
    }

    if (e.length != 1) {
        const double times = std::min(2.0, std::max(0.5, e.length));
        for (auto& c : s.cyl) c.headerLen *= times;
        for (int k = 0; k <= last; ++k) if (k != silencer) s.exhaust[k].len *= times;
    }

    // The long ones get longer still: on a flat four, that is its burble.
    if (e.uneven > 0) for (int line = 0; line < lines; ++line) {
        double sum[2] = {0, 0};
        int seen = 0;
        for (auto& c : s.cyl) if (c.bank == line) sum[seen++ % 2] += c.headerLen;
        if (seen < 2) continue;
        const int longer = sum[1] / (seen / 2) >= sum[0] / ((seen + 1) / 2) ? 1 : 0;
        seen = 0;
        for (auto& c : s.cyl) if (c.bank == line && seen++ % 2 == longer) c.headerLen += LONGER * std::min(1.0, e.uneven);
    }
}

}  // namespace motors
