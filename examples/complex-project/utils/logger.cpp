#include "logger.h"
#include "string_utils.hpp"
#include "timer.h"

#include <iostream>
#include <sstream>
#include <chrono>

void Logger::info(const std::string& msg) {
    auto now = Timer::now();
    std::cout << "[INFO " << now << "] " << msg << std::endl;
}

void Logger::warn(const std::string& msg) {
    std::string upper = StringUtils::toUpper(msg);
    std::cout << "[WARN] " << upper << std::endl;
}

void Logger::error(const std::string& msg) {
    std::string trimmed = StringUtils::trim(msg);
    std::cerr << "[ERROR] " << trimmed << std::endl;
}
