#pragma once

#include "config.h"
#include "math/vector3.h"
#include "io/file_reader.h"

class Engine {
public:
    Engine();
    void init();
    void run();

private:
    bool m_running;
    Vector3 m_rootPos;
};
