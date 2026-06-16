"""Include scanner — regex-based #include detection and resolution."""

import logging
import os
import re
from collections import deque

from .models import TargetInfo, HEADER_EXTS, SOURCE_EXTS, classify_file

logger = logging.getLogger(__name__)

# Regex for #include directives
# Matches: #include "file"  and  #include <file>
_INCLUDE_RE = re.compile(
    r'^\s*#\s*include\s+([<"])(.+?)([>"])',
    re.MULTILINE
)

# Regex for finding main() function
_MAIN_RE = re.compile(
    r'\b(?:int|void)\s+main\s*\(\s*(?:int\s+\w+\s*,\s*char\s*\*\s*\w+\[\s*\]|void|)\s*\)',
    re.MULTILINE
)


def scan_file_includes(filepath: str) -> list[tuple[str, str, int]]:
    """Scan a single file for #include directives.

    Returns list of (include_path, quote_type, line_number) tuples.
    quote_type is '"' for local includes, '<' for system includes.
    """
    if not os.path.isfile(filepath):
        return []

    includes = []
    try:
        with open(filepath, "r", encoding="utf-8", errors="replace") as f:
            content = f.read()
    except Exception:
        return []

    # Count line numbers by tracking newlines up to each match
    line_starts = [0]
    for i, ch in enumerate(content):
        if ch == '\n':
            line_starts.append(i + 1)

    def pos_to_line(pos: int) -> int:
        for i in range(len(line_starts) - 1, -1, -1):
            if line_starts[i] <= pos:
                return i + 1
        return 1

    for m in _INCLUDE_RE.finditer(content):
        quote_type = m.group(1)   # " or <
        include_path = m.group(2)
        line = pos_to_line(m.start())
        includes.append((include_path, quote_type, line))

    return includes


def resolve_include(include_path: str, quote_type: str,
                    current_file_dir: str,
                    include_dirs: list[str]) -> str | None:
    """Resolve an #include directive to an absolute file path.

    For `#include "..."`: look in current file dir first, then include dirs.
    For `#include <...>`: look in include dirs only.

    Returns absolute path if found, None if unresolved (external).
    """
    # Always normalize the include path
    include_path = include_path.replace("\\", "/")

    if quote_type == '"':
        # Local include — check relative to current file directory first
        candidate = os.path.normpath(os.path.join(current_file_dir, include_path))
        if os.path.isfile(candidate):
            return candidate

    # Check include directories
    for inc_dir in include_dirs:
        candidate = os.path.normpath(os.path.join(inc_dir, include_path))
        if os.path.isfile(candidate):
            return candidate

    # Check for absolute paths
    if os.path.isabs(include_path) and os.path.isfile(include_path):
        return os.path.normpath(include_path)

    return None


def find_entry_points(source_files: list[str]) -> list[str]:
    """Find files that contain a main() function definition.

    Only checks files classified as source files (not headers).
    """
    entry_points = []
    for filepath in source_files:
        if classify_file(filepath) != "source":
            continue
        if not os.path.isfile(filepath):
            continue
        try:
            with open(filepath, "r", encoding="utf-8", errors="replace") as f:
                content = f.read()
        except Exception:
            continue
        if _MAIN_RE.search(content):
            entry_points.append(filepath)
            logger.info("Entry point found: %s", filepath)

    return entry_points


def build_include_graph(targets: list[TargetInfo], project_path: str,
                        include_dirs: list[str] | None = None) -> dict:
    """Build the complete include graph for a project.

    Uses per-target include paths from CMake File API to correctly
    handle PUBLIC vs PRIVATE visibility. Each file only resolves
    includes using its own target's effective include directories.

    Returns a dict with:
      - 'include_edges': list of (source, target, line, quote_type) tuples
      - 'external_includes': set of unresolved include names
      - 'reachable_files': set of file paths reachable from entry points
      - 'entry_points': list of entry point files
    """
    # Collect all source files from all targets
    all_source_files: set[str] = set()
    for t in targets:
        all_source_files.update(t.source_files)
        all_source_files.update(t.header_files)

    # Filter to only existing files
    all_files = {f for f in all_source_files if os.path.isfile(f)}

    # Build per-file include paths from target info:
    #   file → [target's effective include dirs + file's own dir + project root]
    file_include_dirs: dict[str, list[str]] = {}
    for t in targets:
        target_dirs = list(t.include_paths) if t.include_paths else []
        for f in t.source_files + t.header_files:
            dirs = list(target_dirs)
            dirs.append(os.path.dirname(f))
            dirs.append(project_path)
            file_include_dirs[f] = dirs

    # Fallback for files without a target — use flat global dirs + own dir
    fallback_dirs = list(include_dirs) if include_dirs else []
    fallback_dirs.append(project_path)

    # Scan all files for includes
    include_edges: list[tuple[str, str, int, str]] = []  # (from, to, line, quote)
    external_includes: set[str] = set()

    for filepath in sorted(all_files):
        current_dir = os.path.dirname(filepath)
        # Get this file's specific include paths
        file_dirs = file_include_dirs.get(
            filepath,
            fallback_dirs + [current_dir]
        )
        for inc_path, quote_type, line in scan_file_includes(filepath):
            resolved = resolve_include(
                inc_path, quote_type, current_dir, file_dirs
            )
            if resolved:
                include_edges.append((filepath, resolved, line, quote_type))
            else:
                external_includes.add(inc_path)
                include_edges.append(
                    (filepath, f"__external__:{inc_path}", line, quote_type)
                )

    # Find entry points (files with main())
    entry_points = find_entry_points(list(all_files))

    # If no main() found, use all source files of EXECUTABLE targets
    if not entry_points:
        for t in targets:
            if t.type == "EXECUTABLE":
                for sf in t.source_files:
                    if os.path.isfile(sf) and sf not in entry_points:
                        entry_points.append(sf)
                        logger.info("Using EXECUTABLE source as entry: %s", sf)

    # BFS traversal from entry points to find reachable files
    adjacency: dict[str, set[str]] = {}
    for src, tgt, _line, _qt in include_edges:
        adjacency.setdefault(src, set()).add(tgt)

    reachable: set[str] = set()
    queue = deque(entry_points)
    while queue:
        current = queue.popleft()
        if current in reachable:
            continue
        reachable.add(current)
        for neighbor in adjacency.get(current, set()):
            if neighbor not in reachable:
                queue.append(neighbor)

    logger.info("Include graph: %d files, %d edges, %d reachable, %d external",
                len(all_files), len(include_edges), len(reachable),
                len(external_includes))

    return {
        "include_edges": include_edges,
        "external_includes": external_includes,
        "reachable_files": reachable,
        "entry_points": entry_points,
        "all_files": all_files,
    }
