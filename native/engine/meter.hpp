// How loud the four tracks of an engine are, octave by octave. For tools/build-engine.mjs --reference only.
#pragma once

#include "core.hpp"

struct Meter {
    static constexpr int BANDS = 8;                                // 62 Hz to 8 kHz
    firing::Biquad band[4][BANDS];
    double sum[4][BANDS]{};
    long count = 0;
    Meter() { for (auto& t : band) for (int b = 0; b < BANDS; ++b) t[b].bandpass(62.5 * (1 << b), 1.4, firing::SR); }
    void add(const double* tracks) {
        ++count;
        for (int t = 0; t < 4; ++t) for (int b = 0; b < BANDS; ++b) { const double y = band[t][b].run(tracks[t]); sum[t][b] += y * y; }
    }
    double level(int t, int b) const { return 10 * std::log10(sum[t][b] / count + 1e-30); }
};
