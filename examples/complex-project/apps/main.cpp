/**
 * Main application entry point.
 *
 * Include chain:
 *   main.cpp
 *   ├── core/engine.h
 *   │   ├── core/config.h ─── utils/logger.h ─── utils/string_utils.hpp ── <string>, <sstream>
 *   │   ├── math/vector3.h ── math/matrix4.h ── math/quaternion.hpp ── <cmath>, <numbers>
 *   │   └── io/file_reader.h ── <fstream>, <filesystem>
 *   └── math/vector3.h (direct)
 */
#include "core/engine.h"
#include "math/vector3.h"

#include <iostream>
#include <memory>

int main() {
    auto engine = std::make_unique<Engine>();
    engine->init();
    engine->run();

    Vector3 pos(1.0f, 2.0f, 3.0f);
    std::cout << "Position: " << pos.x << ", " << pos.y << ", " << pos.z << std::endl;

    return 0;
}
