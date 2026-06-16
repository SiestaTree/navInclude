cmake_minimum_required(VERSION 3.14)
project(TestProject LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)

# Main executable target
add_executable(app main.cpp src/foo.cpp)

# Static library target
add_library(mylib STATIC src/bar.cpp include/bar.h)

# Link mylib to app
target_link_libraries(app PRIVATE mylib)

# Include directories
target_include_directories(app PRIVATE src include)
target_include_directories(mylib PUBLIC include)
