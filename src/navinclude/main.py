"""FastAPI server for navInclude — C++ include dependency graph visualization."""

import logging
import os
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .cmake_parser import parse, get_include_paths_from_cdb
from .include_scanner import build_include_graph
from .graph_builder import build_full_graph
from .models import AnalyzeRequest, AnalyzeResponse, GraphData

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="navInclude",
    description="C++ project include dependency graph visualization tool",
    version="0.1.0",
)

# CORS – allow all origins for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory cache for the latest analysis result
_latest_graph: GraphData | None = None


@app.get("/api/health")
async def health():
    """Health check endpoint."""
    return {"status": "ok"}


@app.post("/api/analyze", response_model=AnalyzeResponse)
async def analyze(request: AnalyzeRequest):
    """Analyze a CMake C++ project and return the include dependency graph."""
    global _latest_graph

    project_path = os.path.abspath(request.project_path)

    # Validate project path
    if not os.path.isdir(project_path):
        raise HTTPException(
            status_code=400,
            detail=f"Project path does not exist: {project_path}",
        )

    cmake_file = os.path.join(project_path, "CMakeLists.txt")
    if not os.path.isfile(cmake_file):
        raise HTTPException(
            status_code=400,
            detail=f"No CMakeLists.txt found in: {project_path}",
        )

    logger.info("Analyzing project: %s", project_path)

    try:
        # Step 1: Parse CMake targets
        targets = parse(project_path)
        if not targets:
            return AnalyzeResponse(
                status="error",
                message="No targets found in the project",
            )

        # Step 2: Build include graph (uses per-target include paths from
        # CMake File API, so PUBLIC/PRIVATE visibility is respected)
        build_dir = os.path.join(project_path, "build_navinclude_api")
        fallback_dirs = get_include_paths_from_cdb(build_dir)
        include_graph = build_include_graph(targets, project_path, fallback_dirs)

        # Step 3: Build final graph data
        graph_data = build_full_graph(targets, include_graph, project_path)

        _latest_graph = graph_data

        return AnalyzeResponse(
            status="ok",
            message=f"Analysis complete: {len(graph_data.nodes)} nodes, "
                    f"{len(graph_data.edges)} edges, "
                    f"{len(graph_data.targets)} targets",
            data=graph_data,
        )

    except FileNotFoundError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except RuntimeError as e:
        logger.exception("CMake analysis failed")
        return AnalyzeResponse(
            status="error",
            message=f"Analysis failed: {e}",
        )
    except Exception as e:
        logger.exception("Unexpected error during analysis")
        return AnalyzeResponse(
            status="error",
            message=f"Unexpected error: {e}",
        )


@app.get("/api/graph", response_model=AnalyzeResponse)
async def get_graph():
    """Get the latest analysis result (cached)."""
    if _latest_graph is None:
        return AnalyzeResponse(
            status="error",
            message="No analysis has been run yet. Use POST /api/analyze first.",
        )
    return AnalyzeResponse(
        status="ok",
        message="Cached analysis result",
        data=_latest_graph,
    )


@app.post("/api/browse")
async def browse(request: AnalyzeRequest):
    """Browse a directory — return folder contents for the file picker."""
    import platform
    target = os.path.abspath(request.project_path) if request.project_path else ""

    # If empty or doesn't exist, show drive roots / home
    if not target or not os.path.exists(target):
        if platform.system() == "Windows":
            # Return available drives
            import string
            entries = []
            for letter in string.ascii_uppercase:
                drive = f"{letter}:\\"
                if os.path.exists(drive):
                    entries.append({
                        "name": f"Drive ({letter}:)",
                        "path": drive,
                        "is_dir": True,
                    })
            return {"current_path": "", "parent_path": None, "entries": entries}
        else:
            target = os.path.expanduser("~")

    if not os.path.isdir(target):
        target = os.path.dirname(target)

    parent = os.path.dirname(target)
    if parent == target:
        parent = None  # root

    entries = []
    try:
        for name in sorted(os.listdir(target)):
            full = os.path.join(target, name)
            try:
                is_dir = os.path.isdir(full)
            except OSError:
                continue
            # Skip hidden files/dirs (start with .)
            if name.startswith("."):
                continue
            entries.append({
                "name": name,
                "path": full.replace("\\", "/"),
                "is_dir": is_dir,
            })
    except PermissionError:
        pass

    # Sort: folders first, then files
    entries.sort(key=lambda e: (not e["is_dir"], e["name"].lower()))

    return {
        "current_path": target.replace("\\", "/"),
        "parent_path": parent.replace("\\", "/") if parent else None,
        "entries": entries,
    }


# Serve static files
_static_dir = Path(__file__).parent.parent.parent / "static"
if _static_dir.is_dir():
    app.mount("/", StaticFiles(directory=str(_static_dir), html=True), name="static")


def main():
    """Entry point for `uv run navinclude` or `python -m navinclude.main`."""
    import uvicorn
    uvicorn.run(
        "navinclude.main:app",
        host="127.0.0.1",
        port=8000,
        reload=True,
        log_level="info",
    )


if __name__ == "__main__":
    main()
