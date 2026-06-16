#pragma once

#include "utils/logger.h"
#include <string>

class FileReader {
public:
    FileReader();
    std::string readAll(const std::string& path);
    bool exists(const std::string& path) const;
};
