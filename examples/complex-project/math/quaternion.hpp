#pragma once

#include <cmath>
#include <numbers>
#include "aabb.h"

/// Header-only templated quaternion class.
template <typename T>
class Quaternion {
public:
    T x, y, z, w;

    Quaternion() : x(0), y(0), z(0), w(1) {}

    Quaternion(T angle, T axisX, T axisY, T axisZ) {
        T halfAngle = angle * 0.5f;
        T s = std::sin(halfAngle);
        x = axisX * s;
        y = axisY * s;
        z = axisZ * s;
        w = std::cos(halfAngle);
    }

    T length() const {
        return std::sqrt(x * x + y * y + z * z + w * w);
    }

    Quaternion normalized() const {
        T len = length();
        return Quaternion(x / len, y / len, z / len, w / len);
    }
};
