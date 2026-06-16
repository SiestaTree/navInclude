#include "vector3.h"
#include "matrix4.h"
#include <cmath>

Vector3::Vector3(float x_, float y_, float z_) : x(x_), y(y_), z(z_) {}

float Vector3::length() const {
    return std::sqrt(x * x + y * y + z * z);
}

Vector3 Vector3::normalized() const {
    float len = length();
    if (len > 0.0001f) {
        return Vector3(x / len, y / len, z / len);
    }
    return *this;
}

Vector3 Vector3::transform(const Matrix4& m) const {
    return Vector3(
        x * m.m[0] + y * m.m[4] + z * m.m[8]  + m.m[12],
        x * m.m[1] + y * m.m[5] + z * m.m[9]  + m.m[13],
        x * m.m[2] + y * m.m[6] + z * m.m[10] + m.m[14]
    );
}
