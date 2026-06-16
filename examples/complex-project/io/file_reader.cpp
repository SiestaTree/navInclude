#include "file_reader.h"
#include "utils/logger.h"

#include <fstream>
#include <sstream>
#include <filesystem>

FileReader::FileReader() = default;

std::string FileReader::readAll(const std::string& path) {
    Logger::info("Reading file: " + path);

    std::ifstream file(path);
    if (!file.is_open()) {
        Logger::warn("Failed to open: " + path);
        return "";
    }

    std::stringstream buffer;
    buffer << file.rdbuf();
    return buffer.str();
}

bool FileReader::exists(const std::string& path) const {
    return std::filesystem::exists(path);
}
