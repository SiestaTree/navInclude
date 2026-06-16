"""Graph builder — converts parsed targets and include data into GraphData."""

import logging
import os

from .models import (
    GraphData, FileNode, IncludeEdge, TargetInfo, classify_file, HEADER_EXTS,
)

logger = logging.getLogger(__name__)


def build_full_graph(targets: list[TargetInfo],
                     include_graph: dict,
                     project_path: str) -> GraphData:
    """Build the complete graph data from parsed targets and include graph.

    Args:
        targets: List of TargetInfo from cmake_parser
        include_graph: Dict from include_scanner.build_include_graph()
        project_path: Root project path

    Returns:
        GraphData with nodes, edges, and targets ready for API response
    """
    project_path = os.path.abspath(project_path)
    include_edges_data = include_graph.get("include_edges", [])
    external_includes = include_graph.get("external_includes", set())
    reachable_files = include_graph.get("reachable_files", set())
    entry_points = include_graph.get("entry_points", [])
    all_files = include_graph.get("all_files", set())

    # ── Build nodes ──────────────────────────────────────────────────────
    nodes: dict[str, FileNode] = {}

    # Build a file-to-target mapping from explicit CMake listings
    file_to_target: dict[str, str] = {}
    for t in targets:
        for f in t.source_files:
            file_to_target[f] = t.name
        for f in t.header_files:
            file_to_target[f] = t.name

    # Propagate target membership through include edges:
    # If a file (e.g., a header not in CMakeLists.txt) is included by
    # files from target X, assign it to target X too.
    include_edges_data = include_graph.get("include_edges", [])
    changed = True
    while changed:
        changed = False
        for src, tgt, _line, _qt in include_edges_data:
            src_target = file_to_target.get(src, "")
            tgt_target = file_to_target.get(tgt, "")
            # Propagate from source to target
            if src_target and not tgt_target:
                file_to_target[tgt] = src_target
                changed = True
            # Propagate from target to source
            if tgt_target and not src_target:
                file_to_target[src] = tgt_target
                changed = True

    # Add all known project files
    for filepath in sorted(all_files):
        rel_path = _make_relative(filepath, project_path)
        ftype = classify_file(filepath)
        target_name = file_to_target.get(filepath, "")
        is_entry = filepath in entry_points

        nodes[filepath] = FileNode(
            id=filepath,
            name=os.path.basename(filepath),
            path=rel_path,
            type=ftype,
            target=target_name,
            is_entry=is_entry,
        )

    # Add external include nodes
    for ext_inc in sorted(external_includes):
        ext_id = f"__external__:{ext_inc}"
        if ext_id not in nodes:
            # Determine if it looks like a header
            ext_lower = ext_inc.lower()
            is_header_like = any(ext_lower.endswith(e) for e in HEADER_EXTS)
            nodes[ext_id] = FileNode(
                id=ext_id,
                name=ext_inc,
                path=ext_inc,  # use the include string as the path
                type="external_header" if is_header_like else "external_lib",
                target="",
                is_entry=False,
            )

    # Add files referenced in include edges that aren't in the project
    # (e.g., headers found via include path resolution that are outside project)
    referenced_files = set()
    for src, tgt, _line, _qt in include_edges_data:
        referenced_files.add(tgt)

    for filepath in referenced_files:
        if filepath not in nodes and os.path.isfile(filepath):
            rel_path = _make_relative(filepath, project_path)
            ftype = classify_file(filepath)

            # If the file is outside the project, mark as external
            if rel_path.startswith("..") or os.path.isabs(rel_path):
                if ftype == "header":
                    etype = "external_header"
                else:
                    etype = "external_lib"
            else:
                etype = ftype

            target_name = file_to_target.get(filepath, "")
            is_entry = filepath in entry_points

            nodes[filepath] = FileNode(
                id=filepath,
                name=os.path.basename(filepath),
                path=rel_path,
                type=etype,
                target=target_name,
                is_entry=is_entry,
            )

    # ── Add target container nodes ───────────────────────────────────────
    for t in targets:
        target_id = f"__target__:{t.name}"
        nodes[target_id] = FileNode(
            id=target_id,
            name=t.name,
            path=t.name,
            type="target",
            target=t.name,
            is_entry=False,
            target_type=t.type,
        )

    # ── Build edges ──────────────────────────────────────────────────────
    edges: list[IncludeEdge] = []

    # Add include edges
    for src, tgt, line, _qt in include_edges_data:
        src_id = src
        tgt_id = tgt if tgt in nodes else f"__external__:{tgt}"

        edge_id = f"{src_id}->{tgt_id}"
        # Avoid duplicates
        if not any(e.id == edge_id for e in edges):
            edges.append(IncludeEdge(
                id=edge_id,
                source=src_id,
                target=tgt_id,
                type="include",
                line=line,
            ))

    # Add target dependency edges (target_link_libraries)
    for t in targets:
        for dep in t.dependencies:
            dep_target_id = f"__target__:{dep}"
            if dep_target_id in nodes:
                edge_id = f"__target__:{t.name}--depends-->{dep_target_id}"
                if not any(e.id == edge_id for e in edges):
                    edges.append(IncludeEdge(
                        id=edge_id,
                        source=f"__target__:{t.name}",
                        target=dep_target_id,
                        type="target_dep",
                        line=0,
                    ))

    # ── Assemble targets info ─────────────────────────────────────────────
    targets_info = list(targets)

    logger.info("GraphData built: %d nodes, %d edges, %d targets",
                len(nodes), len(edges), len(targets_info))

    return GraphData(
        nodes=list(nodes.values()),
        edges=edges,
        targets=targets_info,
    )


def _make_relative(filepath: str, project_path: str) -> str:
    """Make a path relative to the project root, with forward slashes."""
    try:
        rel = os.path.relpath(filepath, project_path)
        return rel.replace("\\", "/")
    except ValueError:
        return filepath.replace("\\", "/")
