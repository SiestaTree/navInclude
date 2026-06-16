#include "serializer.h"

#include <sstream>
#include <string>

Serializer::Serializer() = default;

std::string Serializer::toJson(const std::string& raw) {
    std::stringstream ss;
    ss << "{\"data\": \"" << raw << "\"}";
    return ss.str();
}

std::string Serializer::fromJson(const std::string& json) {
    // Simplified: just return the content
    return json;
}
