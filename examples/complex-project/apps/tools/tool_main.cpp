/**
 * CLI tool — separate executable, depends only on io_lib and utils_lib.
 *
 * Include chain:
 *   tool_main.cpp
 *   ├── io/file_reader.h ── utils/logger.h
 *   └── io/serializer.h ── <string>, <sstream>
 */
#include "io/file_reader.h"
#include "io/serializer.h"

#include <iostream>
#include <string>

int main() {
    FileReader reader;
    auto data = reader.readAll("config.json");

    Serializer ser;
    auto json = ser.toJson(data);

    std::cout << "Serialized: " << json << std::endl;
    return 0;
}
