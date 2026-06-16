#pragma once

#include <string>

class Serializer {
public:
    Serializer();
    std::string toJson(const std::string& raw);
    std::string fromJson(const std::string& json);
};
