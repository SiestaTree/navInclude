#pragma once

#include "quaternion.hpp"

class Matrix4 {
public:
    float m[16];

    Matrix4();
    static Matrix4 fromQuaternion(const Quaternion<float>& q);
};
