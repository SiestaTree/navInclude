cmake_minimum_required(VERSION 3.14)
project(ComplexProject LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)

add_subdirectory(core)
add_subdirectory(math)
add_subdirectory(io)
add_subdirectory(utils)

# ── App targets ─────────────────────────────────────────────────────

# Main application
add_executable(main_app
    apps/main.cpp
)
target_link_libraries(main_app PRIVATE core_lib math_lib io_lib utils_lib)

# CLI tool (separate executable)
add_executable(tool_app
    apps/tools/tool_main.cpp
)
target_link_libraries(tool_app PRIVATE io_lib utils_lib)
