add_library(core_lib STATIC
    engine.cpp
    engine.h
    config.cpp
    config.h
)
target_include_directories(core_lib PUBLIC ${CMAKE_CURRENT_SOURCE_DIR})
target_link_libraries(core_lib PUBLIC math_lib io_lib utils_lib)
