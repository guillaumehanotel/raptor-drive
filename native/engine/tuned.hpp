// Written by tools/build-engine.mjs, from src/audio/motors.ts and a virtual dyno: do not edit.
#pragma once

#include "core.hpp"

struct Setting { double idle, redline; firing::Tuned levels; };
constexpr Setting TUNED[] = {
    {680, 6000, {0.00109365, 0.0131281, 0.263272, 0.00497928}}, // ranger
    {850, 4500, {0.00272310, 0.00835528, 0.145499, 0.192060}}, // multipla
    {1250, 10500, {0.000249269, 0.00164223, 0.263496, 0.00344474}}, // sv650
};
