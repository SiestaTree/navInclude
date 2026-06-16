"""Data models for navInclude — C++ include dependency graph."""

from pydantic import BaseModel

# ── API request/response models ──────────────────────────────────────────────

class AnalyzeRequest(BaseModel):
    project_path: str

class AnalyzeResponse(BaseModel):
    status: str  # "ok" | "error"
    message: str = ""
    data: "GraphData | None" = None

# ── Core graph models ────────────────────────────────────────────────────────

class FileNode(BaseModel):
    id: str            # absolute file path (unique identifier)
    name: str          # file name only
    path: str          # relative path from project root
    type: str          # "source" | "header" | "external_lib" | "external_header" | "target"
    target: str        # owning CMake target name (empty string for external)
    is_entry: bool = False  # contains main() / entry point
    target_type: str = ""  # for target nodes: EXECUTABLE / STATIC_LIBRARY / ...

class IncludeEdge(BaseModel):
    id: str            # "<source>-><target>"
    source: str        # source file path
    target: str        # target file path
    type: str          # "include" | "target_dep" | "target_member"
    line: int = 0      # line number of the #include directive (include type only)

class TargetInfo(BaseModel):
    name: str
    type: str          # EXECUTABLE / STATIC_LIBRARY / SHARED_LIBRARY / ...
    source_files: list[str] = []
    header_files: list[str] = []
    include_paths: list[str] = []  # effective include paths for this target
    dependencies: list[str] = []  # names of depended targets/libraries

class GraphData(BaseModel):
    nodes: list[FileNode] = []
    edges: list[IncludeEdge] = []
    targets: list[TargetInfo] = []

# ── Internal-use types (not sent over API directly) ──────────────────────────

# Extension categories
SOURCE_EXTS = {".cpp", ".cc", ".cxx", ".c", ".c++", ".C"}
HEADER_EXTS = {".h", ".hpp", ".hxx", ".h++", ".hh", ".H", ".inl"}

def classify_file(filepath: str) -> str:
    """Classify a file as 'source', 'header', or 'other' based on extension."""
    import os
    ext = os.path.splitext(filepath)[1]
    if ext in SOURCE_EXTS:
        return "source"
    elif ext in HEADER_EXTS:
        return "header"
    return "other"
