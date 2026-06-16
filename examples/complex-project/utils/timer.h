#pragma once

#include <chrono>
#include <string>

/// Header-only timer utility.
class Timer {
public:
    using Clock = std::chrono::high_resolution_clock;

    static std::string now() {
        auto t = Clock::now().time_since_epoch();
        auto ms = std::chrono::duration_cast<std::chrono::milliseconds>(t).count();
        return std::to_string(ms) + "ms";
    }
};
