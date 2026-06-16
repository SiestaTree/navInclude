"""CMake project parser — extracts targets, sources, headers, and dependencies.

Uses CMake File API (codemodel-v2) as primary method, with static regex-based
parsing as fallback when cmake configuration fails.
"""

import json
import logging
import os
import re
import subprocess
import tempfile
from pathlib import Path

from .models import TargetInfo, HEADER_EXTS, SOURCE_EXTS, classify_file

logger = logging.getLogger(__name__)

# ── Public API ───────────────────────────────────────────────────────────────

def parse(project_path: str) -> list[TargetInfo]:
    """Parse a CMake project and return all targets found.

    Tries CMake File API first; falls back to static regex parsing.
    """
    project_path = os.path.abspath(project_path)
    cmake_file = os.path.join(project_path, "CMakeLists.txt")
    if not os.path.isfile(cmake_file):
        raise FileNotFoundError(f"No CMakeLists.txt found in {project_path}")

    # Try CMake File API first
    try:
        return parse_with_cmake_api(project_path)
    except Exception as e:
        logger.warning("CMake File API failed (%s), falling back to static parsing", e)

    # Fallback: static parsing
    return parse_static(project_path)


def get_include_paths_from_cdb(build_dir: str) -> list[str]:
    """Extract include paths from compile_commands.json."""
    cdb_path = os.path.join(build_dir, "compile_commands.json")
    if not os.path.isfile(cdb_path):
        return []

    include_paths = set()
    try:
        with open(cdb_path, "r", encoding="utf-8") as f:
            commands = json.load(f)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return []

    for entry in commands:
        if "command" in entry:
            cmd = entry["command"]
        elif "arguments" in entry:
            cmd = " ".join(entry["arguments"])
        else:
            continue

        # Extract -I and -isystem paths
        for m in re.finditer(r'(?:-I|-isystem|/I)\s*"([^"]+)"', cmd):
            include_paths.add(m.group(1))
        for m in re.finditer(r"(?:-I|-isystem|/I)\s*(\S+)", cmd):
            include_paths.add(m.group(1))

    return list(include_paths)


# ── CMake File API parsing ───────────────────────────────────────────────────

def parse_with_cmake_api(project_path: str) -> list[TargetInfo]:
    """Parse project using CMake File API (codemodel-v2)."""
    build_dir = os.path.join(project_path, "build_navinclude_api")

    # Create query directory for codemodel-v2
    query_dir = os.path.join(build_dir, ".cmake", "api", "v1", "query",
                             "codemodel-v2")
    os.makedirs(query_dir, exist_ok=True)

    # Create an empty query file (the presence signals the request)
    query_file = os.path.join(query_dir, "query.json")
    if not os.path.isfile(query_file):
        with open(query_file, "w") as f:
            f.write("")

    # Also request the CMakeFiles query for compile_commands.json
    cmakefiles_query_dir = os.path.join(build_dir, ".cmake", "api", "v1",
                                        "query", "cmakeFiles-v1")
    os.makedirs(cmakefiles_query_dir, exist_ok=True)
    cmakefiles_query = os.path.join(cmakefiles_query_dir, "query.json")
    if not os.path.isfile(cmakefiles_query):
        with open(cmakefiles_query, "w") as f:
            json.dump({"version": 1}, f)

    # Run cmake configure
    logger.info("Running cmake for project: %s", project_path)
    result = subprocess.run(
        ["cmake", project_path, "-B", build_dir,
         "-DCMAKE_EXPORT_COMPILE_COMMANDS=ON"],
        capture_output=True, text=True
    )
    if result.returncode != 0:
        raise RuntimeError(f"CMake configure failed:\n{result.stderr}")

    # Read the reply
    reply_dir = os.path.join(build_dir, ".cmake", "api", "v1", "reply")
    if not os.path.isdir(reply_dir):
        raise RuntimeError(f"No CMake API reply found in {reply_dir}")

    # Find the codemodel file and target files
    targets = []
    codemodel_file = None

    for fname in os.listdir(reply_dir):
        if fname.startswith("codemodel-v2-") and fname.endswith(".json"):
            codemodel_file = os.path.join(reply_dir, fname)

    if codemodel_file is None:
        raise RuntimeError("No codemodel-v2 reply found")

    with open(codemodel_file, "r", encoding="utf-8") as f:
        codemodel = json.load(f)

    # Read target files
    for target_entry in codemodel.get("configurations", [{}])[0].get("targets", []):
        target_json_path = target_entry.get("jsonFile")
        if target_json_path:
            target_path = os.path.join(reply_dir, target_json_path)
            if os.path.isfile(target_path):
                target = _parse_target_json(target_path, project_path)
                if target:
                    targets.append(target)

    # Filter out internal CMake utility targets
    _INTERNAL_TARGETS = {"ALL_BUILD", "ZERO_CHECK", "RUN_TESTS",
                         "INSTALL", "PACKAGE", "EXPERIMENTAL",
                         "NIGHTLY", "CONTINUOUS", "Nightly",
                         "Continuous", "Experimental"}
    targets = [t for t in targets if t.name not in _INTERNAL_TARGETS]

    if not targets:
        raise RuntimeError("No targets found in CMake API reply")

    logger.info("CMake File API found %d targets: %s",
                len(targets), [t.name for t in targets])
    return targets


def _parse_target_json(json_path: str, project_path: str) -> TargetInfo | None:
    """Parse a single target JSON file from CMake File API."""
    try:
        with open(json_path, "r", encoding="utf-8") as f:
            data = json.load(f)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None

    name = data.get("name", "")
    target_type = data.get("type", "UNKNOWN")
    paths_info = data.get("paths", {})
    target_source_dir = paths_info.get("source", project_path)

    # Resolve sources from sourceGroups
    sources_list = data.get("sources", [])
    source_files: list[str] = []
    header_files: list[str] = []

    for sg in data.get("sourceGroups", []):
        for idx in sg.get("sourceIndexes", []):
            if idx < len(sources_list):
                src = sources_list[idx]
                filepath = _resolve_source_path(src, target_source_dir, project_path)
                if filepath:
                    file_type = classify_file(filepath)
                    if file_type == "source":
                        source_files.append(filepath)
                    elif file_type == "header":
                        header_files.append(filepath)

    # Collect include paths from compileGroups
    include_paths: list[str] = []
    for cg in data.get("compileGroups", []):
        for inc in cg.get("includes", []):
            p = inc.get("path", "")
            if p:
                # Resolve relative paths
                if not os.path.isabs(p):
                    p = os.path.normpath(os.path.join(project_path, p))
                include_paths.append(p)

    # Dependencies
    dep_names: list[str] = []
    _INTERNAL_DEPS = {"ZERO_CHECK"}
    for dep in data.get("dependencies", []):
        dep_id = dep.get("id", "")
        if dep_id:
            # Clean CMake internal suffix (e.g., "mylib::@6890427...")
            clean_id = re.sub(r'::@[0-9a-fA-F]+.*$', '', dep_id)
            if clean_id and clean_id not in _INTERNAL_DEPS:
                dep_names.append(clean_id)

    logger.debug("Target %s: %d sources, %d headers, %d include paths, %d deps",
                 name, len(source_files), len(header_files),
                 len(include_paths), len(dep_names))

    return TargetInfo(
        name=name,
        type=target_type,
        source_files=sorted(set(source_files)),
        header_files=sorted(set(header_files)),
        include_paths=sorted(set(include_paths)),
        dependencies=sorted(set(dep_names)),
    )


def _resolve_source_path(src: dict, target_source_dir: str,
                         project_path: str) -> str | None:
    """Resolve a source entry to an absolute path."""
    path = src.get("path", "")
    if not path:
        return None
    if os.path.isabs(path):
        return os.path.normpath(path)
    # Try relative to target source dir first, then project root
    candidate = os.path.normpath(os.path.join(target_source_dir, path))
    if os.path.isfile(candidate):
        return candidate
    candidate = os.path.normpath(os.path.join(project_path, path))
    if os.path.isfile(candidate):
        return candidate
    return candidate


# ── Static regex-based fallback ──────────────────────────────────────────────

_VAR_RE = re.compile(r'\b(\w+)\s*=\s*["\']?([^"\')\s]+)["\']?')

# CMake commands we care about
_ADD_EXECUTABLE_RE = re.compile(
    r'add_executable\s*\(\s*(\w+)\s+(.+?)\)', re.DOTALL)
_ADD_LIBRARY_RE = re.compile(
    r'add_library\s*\(\s*(\w+)\s+(.+?)\)', re.DOTALL)
_TARGET_SOURCES_RE = re.compile(
    r'target_sources\s*\(\s*(\w+)\s+(?:PUBLIC|PRIVATE|INTERFACE)?\s*(.+?)\)',
    re.DOTALL)
_TARGET_INCLUDE_DIRS_RE = re.compile(
    r'target_include_directories\s*\(\s*(\w+)\s+(?:PUBLIC|PRIVATE|INTERFACE)?\s*(.+?)\)',
    re.DOTALL)
_TARGET_LINK_LIBS_RE = re.compile(
    r'target_link_libraries\s*\(\s*(\w+)\s+(.+?)\)', re.DOTALL)
_ADD_SUBDIR_RE = re.compile(r'add_subdirectory\s*\(\s*(\S+)\s*')
_INCLUDE_DIRS_RE = re.compile(
    r'include_directories\s*\(\s*(.+?)\)', re.DOTALL)


def parse_static(project_path: str) -> list[TargetInfo]:
    """Static regex-based CMakeLists.txt parsing.

    Best-effort; does not handle generator expressions, complex variable
    substitution, or conditions.
    """
    targets: dict[str, TargetInfo] = {}
    global_include_dirs: list[str] = []
    variables: dict[str, str] = {}

    # First pass: discover CMakeLists.txt files
    cmake_files = _discover_cmake_files(project_path)
    logger.info("Static parsing: found %d CMakeLists.txt files", len(cmake_files))

    def resolve_path(p: str, base_dir: str) -> str:
        """Resolve a path, substituting known variables."""
        for vname, vval in variables.items():
            p = p.replace(f"${{{vname}}}", vval)
            p = p.replace(f"${{{vname}}}", vval)
        if not os.path.isabs(p):
            p = os.path.normpath(os.path.join(base_dir, p))
        return p

    for cmake_path in sorted(cmake_files):
        try:
            with open(cmake_path, "r", encoding="utf-8", errors="replace") as f:
                content = f.read()
        except Exception:
            continue

        base_dir = os.path.dirname(cmake_path)

        # Extract variables
        for m in _VAR_RE.finditer(content):
            variables[m.group(1)] = m.group(2).strip()

        # Extract global include_directories
        for m in _INCLUDE_DIRS_RE.finditer(content):
            for part in _split_args(m.group(1)):
                global_include_dirs.append(resolve_path(part, base_dir))

        # Extract add_subdirectory (just note them, CMakeLists in subdirs
        # are already discovered)

        # Extract add_executable
        for m in _ADD_EXECUTABLE_RE.finditer(content):
            tname = m.group(1)
            args = _split_args(m.group(2))
            srcs = _filter_source_files(args, base_dir, variables)
            targets[tname] = TargetInfo(
                name=tname, type="EXECUTABLE", source_files=srcs)

        # Extract add_library
        for m in _ADD_LIBRARY_RE.finditer(content):
            tname = m.group(1)
            args = _split_args(m.group(2))
            # Skip the library type keyword (STATIC, SHARED, etc.)
            lib_type = "STATIC_LIBRARY"
            first = args[0].upper() if args else ""
            if first in ("STATIC", "SHARED", "MODULE", "OBJECT", "INTERFACE"):
                lib_type = {
                    "STATIC": "STATIC_LIBRARY", "SHARED": "SHARED_LIBRARY",
                    "MODULE": "MODULE_LIBRARY", "OBJECT": "OBJECT_LIBRARY",
                    "INTERFACE": "INTERFACE_LIBRARY"
                }.get(first, "STATIC_LIBRARY")
                args = args[1:]
            srcs = _filter_source_files(args, base_dir, variables)
            targets[tname] = TargetInfo(
                name=tname, type=lib_type, source_files=srcs)

        # Extract target_sources
        for m in _TARGET_SOURCES_RE.finditer(content):
            tname = m.group(1)
            args = _split_args(m.group(2))
            srcs = _filter_source_files(args, base_dir, variables)
            if tname in targets:
                targets[tname].source_files.extend(srcs)

        # Extract target_link_libraries
        for m in _TARGET_LINK_LIBS_RE.finditer(content):
            tname = m.group(1)
            args = _split_args(m.group(2))
            # Filter out visibility keywords
            deps = [a for a in args if a.upper()
                    not in ("PUBLIC", "PRIVATE", "INTERFACE")]
            if tname in targets:
                targets[tname].dependencies.extend(deps)

    # Classify files into source and header
    for t in targets.values():
        srcs = []
        hdrs = []
        for f in t.source_files:
            if classify_file(f) == "header":
                hdrs.append(f)
            else:
                srcs.append(f)
        t.source_files = sorted(set(srcs))
        t.header_files = sorted(set(hdrs))

    logger.info("Static parsing found %d targets: %s",
                len(targets), list(targets.keys()))
    return list(targets.values())


def _discover_cmake_files(project_path: str) -> list[str]:
    """Find all CMakeLists.txt files recursively."""
    cmake_files = []
    for root, dirs, _files in os.walk(project_path):
        # Skip build directories
        dirs[:] = [d for d in dirs if not d.startswith("build") and not d.startswith(".")]
        cmake_path = os.path.join(root, "CMakeLists.txt")
        if os.path.isfile(cmake_path):
            cmake_files.append(cmake_path)
    return cmake_files


def _split_args(args_str: str) -> list[str]:
    """Split CMake argument string into individual arguments.

    Handles quoted strings and line continuations.
    """
    args_str = args_str.replace("\\\n", " ")
    parts = []
    current = ""
    in_quote = False
    quote_char = None

    for ch in args_str:
        if in_quote:
            if ch == quote_char:
                in_quote = False
                if current.strip():
                    parts.append(current.strip())
                current = ""
            else:
                current += ch
        elif ch in ('"', "'"):
            in_quote = True
            quote_char = ch
        elif ch in (' ', '\t', '\n', '\r', ','):
            if current.strip():
                parts.append(current.strip())
                current = ""
        elif ch in ('(', ')'):
            continue  # skip parens
        else:
            current += ch

    if current.strip():
        parts.append(current.strip())

    return [p for p in parts if p]


def _filter_source_files(args: list[str], base_dir: str,
                         variables: dict) -> list[str]:
    """Filter and resolve file paths from CMake arguments."""
    files = []
    for arg in args:
        # Skip keywords
        if arg.upper() in ("PUBLIC", "PRIVATE", "INTERFACE", "STATIC",
                           "SHARED", "MODULE", "OBJECT", "INTERFACE",
                           "WIN32", "MACOSX_BUNDLE", "EXCLUDE_FROM_ALL"):
            continue
        # Resolve variables
        for vname, vval in variables.items():
            arg = arg.replace(f"${{{vname}}}", vval)
        if not os.path.isabs(arg):
            arg = os.path.normpath(os.path.join(base_dir, arg))
        if os.path.isfile(arg):
            files.append(arg)
        else:
            # Might be a glob or not yet existing — include it anyway
            files.append(arg)
    return files
