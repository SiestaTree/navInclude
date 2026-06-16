#pragma once

#include "utils/logger.h"
#include <string>

class Config {
public:
    static Config& getInstance();
    void load(const std::string& path);

private:
    Config() = default;
};
