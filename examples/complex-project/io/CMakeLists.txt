add_library(io_lib STATIC
    file_reader.cpp
    file_reader.h
    serializer.cpp
    serializer.h
)
target_include_directories(io_lib PUBLIC ${CMAKE_CURRENT_SOURCE_DIR})
target_link_libraries(io_lib PUBLIC utils_lib)
