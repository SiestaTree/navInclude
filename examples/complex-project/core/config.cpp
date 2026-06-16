#include "config.h"
#include "utils/logger.h"

#include <fstream>
#include <string>

Config& Config::getInstance() {
    static Config instance;
    return instance;
}

void Config::load(const std::string& path) {
    std::ifstream file(path);
    if (file.is_open()) {
        Logger::info("Config loaded from " + path);
    }
}
