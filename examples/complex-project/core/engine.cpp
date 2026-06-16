#include "engine.h"
#include "config.h"
#include "math/vector3.h"
#include "io/file_reader.h"

#include <algorithm>

Engine::Engine() : m_running(false) {}

void Engine::init() {
    Config::getInstance().load("settings.ini");
    m_running = true;

    FileReader reader;
    auto bootData = reader.readAll("boot.cfg");

    Vector3 origin(0, 0, 0);
    m_rootPos = origin;
}

void Engine::run() {
    while (m_running) {
        // main loop
        break;
    }
}
