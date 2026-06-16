#pragma once

#include <algorithm>
#include <limits>

/// Header-only axis-aligned bounding box.
struct AABB {
    float minX, minY, minZ;
    float maxX, maxY, maxZ;

    AABB() :
        minX(std::numeric_limits<float>::max()),
        minY(std::numeric_limits<float>::max()),
        minZ(std::numeric_limits<float>::max()),
        maxX(std::numeric_limits<float>::lowest()),
        maxY(std::numeric_limits<float>::lowest()),
        maxZ(std::numeric_limits<float>::lowest()) {}

    void expand(float x, float y, float z) {
        minX = std::min(minX, x);
        minY = std::min(minY, y);
        minZ = std::min(minZ, z);
        maxX = std::max(maxX, x);
        maxY = std::max(maxY, y);
        maxZ = std::max(maxZ, z);
    }

    bool contains(float x, float y, float z) const {
        return x >= minX && x <= maxX &&
               y >= minY && y <= maxY &&
               z >= minZ && z <= maxZ;
    }
};
