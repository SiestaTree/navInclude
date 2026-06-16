/**
 * This file is NOT linked into any CMake target.
 * It should appear as an isolated node in the graph
 * (visible only when "show isolated" filter is on).
 */
#include "orphan.h"
#include <vector>
#include <map>

int unused_function() {
    std::map<int, std::vector<int>> data;
    data[0] = {1, 2, 3};
    return static_cast<int>(data.size());
}
