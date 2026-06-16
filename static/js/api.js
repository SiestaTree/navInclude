/* ── API client for navInclude backend ────────────────────────────── */

const API = {
  /**
   * Analyze a C++ CMake project and get the dependency graph.
   * @param {string} projectPath - Absolute path to the project directory
   * @returns {Promise<Object>} - { status, message, data }
   */
  async analyze(projectPath) {
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project_path: projectPath }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(err.detail || `HTTP ${res.status}`);
    }
    return res.json();
  },

  /**
   * Get the cached analysis result.
   * @returns {Promise<Object>}
   */
  async getGraph() {
    const res = await fetch('/api/graph');
    return res.json();
  },

  /**
   * Health check.
   */
  async health() {
    const res = await fetch('/api/health');
    return res.json();
  },
};
