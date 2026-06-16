#pragma once

#include "matrix4.h"
#include <cmath>

class Vector3 {
public:
    float x, y, z;

    Vector3(float x_ = 0, float y_ = 0, float z_ = 0);
    float length() const;
    Vector3 normalized() const;
    Vector3 transform(const Matrix4& m) const;
};
