add_library(math_lib STATIC
    vector3.cpp
    vector3.h
    matrix4.cpp
    matrix4.h
)
target_include_directories(math_lib PUBLIC ${CMAKE_CURRENT_SOURCE_DIR})
target_link_libraries(math_lib PUBLIC utils_lib)
