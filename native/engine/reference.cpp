// The original FIRING ORDER and core.hpp, side by side on the same drives. Built and run by node tools/build-engine.mjs --reference,
// which fetches firing-order.cpp and reads what is printed here. The game does not need this file.
//
// Every sample must be the same, to a billionth of the loudest. But an uneven twin is chaotic, as the real one: the original drifts away from
// itself when one number moves by its last digit. So a second one, nudged that way, tells how far apart two equal engines end up.
// The dyno has its own nudged twin, for a supercharged V8 at full gas is chaotic too.
// The levels are the mean of a few engines, because the pops come at random.
#include <array>
#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <filesystem>
#include <fstream>
#include <functional>
#include <memory>
#include <mutex>
#include <sstream>
#include <string>
#include <thread>
#include <vector>
#include <xmmintrin.h>
#define FIRING_ORDER_NO_APP
#define private public                       // reads the levels the original finds for itself
#define float double                         // as the cells of core.hpp in this test
#include "firing-order.cpp"
#undef float
#undef private
#include "core.hpp"
#include "meter.hpp"
#include "motors.hpp"

struct Image { double rpm, gas; int cut; };

/** Calls play(rpm, gas, cut) for each step of the simulation. */
template <class Play> void drive(const std::vector<Image>& images, Play play) {
    for (size_t i = 1; i < images.size(); ++i) for (int k = 0; k < 1600; ++k) {
        const double u = k / 1600.0;
        play(images[i - 1].rpm + (images[i].rpm - images[i - 1].rpm) * u, images[i - 1].gas + (images[i].gas - images[i - 1].gas) * u, images[i].cut);
    }
}

// reference FILE MOTOR IDLE REDLINE SEEDS, where each line of the file is one image of the game: rpm gas cut.
int main(int, char** argv) {
    std::ifstream file(argv[1]);
    std::vector<Image> images;
    for (Image x; file >> x.rpm >> x.gas >> x.cut;) images.push_back(x);
    const int seeds = std::atoi(argv[5]);

    EngineSpec theirs; firing::EngineSpec ours;
    motors::describe(argv[2], theirs); motors::describe(argv[2], ours);
    theirs.idle = ours.idle = std::atof(argv[3]); theirs.redline = ours.redline = std::atof(argv[4]);
    theirs.shiftTime = ours.quickPlate > 11 ? 0.08 : 0.22;       // the original tells a quick throttle by the gearbox
    static firing::Tank tank;
    static firing::Engine core;
    core.start(ours, {}, tank);
    Engine original(theirs, false), twin(theirs, false);
    original.warmStart(); twin.warmStart();
    twin.pPlenum *= 1 + 4e-16;

    static Meter meters[8];
    double apart = 0, drift = 0, peak = 0;
    drive(images, [&](double rpm, double gas, bool cut) {
        double a[4], b[4], c[4];
        original.hold(rpm, gas, cut); twin.hold(rpm, gas, cut); core.hold(rpm, gas, cut);
        original.step(a[0], a[1], a[2], a[3]); twin.step(b[0], b[1], b[2], b[3]); core.step(c[0], c[1], c[2], c[3]);
        for (int t = 0; t < 4; ++t) {
            peak = std::max(peak, std::fabs(a[t]));
            drift = std::max(drift, std::fabs(a[t] - b[t])); apart = std::max(apart, std::fabs(a[t] - c[t]));
        }
        meters[0].add(a);
    });
    for (int seed = 1; seed < seeds; ++seed) {
        Engine other(theirs, false, seed);
        other.warmStart();
        drive(images, [&](double rpm, double gas, bool cut) { double a[4]; other.hold(rpm, gas, cut); other.step(a[0], a[1], a[2], a[3]); meters[seed].add(a); });
    }
    const Engine dyno(theirs, true); const firing::Tuned tuned = firing::Engine::measure(ours, tank);
    theirs.litres *= 1 + 4e-16;
    const Engine nudged(theirs, true);
    double levels = 0, unsure = 0;
    for (const auto& [a, b, c] : {std::array{dyno.gEx, tuned.exhaust, nudged.gEx}, {dyno.gIn, tuned.intake, nudged.gIn}, {dyno.gMech, tuned.mechanical, nudged.gMech}}) {
        levels = std::max(levels, std::fabs(b / a - 1)); unsure = std::max(unsure, std::fabs(c / a - 1));
    }

    std::printf("{\"apart\":%g,\"drift\":%g,\"levels\":%g,\"unsure\":%g,\"bands\":[", apart / peak, drift / peak, levels, unsure);
    for (int t = 0; t < 4; ++t) for (int b = 0; b < Meter::BANDS; ++b) {
        double sum = 0, squares = 0;
        for (int seed = 0; seed < seeds; ++seed) { const double level = meters[seed].level(t, b); sum += level; squares += level * level; }
        const double mean = sum / seeds;
        std::printf("%s[%.3f,%.3f]", t + b ? "," : "", mean, std::sqrt(std::max(0.0, squares / seeds - mean * mean)));      // and how much it changes from one to the next
    }
    std::printf("]}\n");
}
