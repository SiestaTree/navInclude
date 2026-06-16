/* ── Main application logic ───────────────────────────────────────── */

const App = {
  graphData: null,

  /** Initialize the application */
  init() {
    // Apply saved language
    I18N._updateDOM();

    // Initialize Cytoscape
    GraphView.init();

    // Bind UI events
    this._bindUI();

    console.log('navInclude ready.');
  },

  /** Bind UI event handlers */
  _bindUI() {
    const analyzeBtn = document.getElementById('analyze-btn');
    const projectPathInput = document.getElementById('project-path');
    const fitBtn = document.getElementById('fit-btn');
    const resetBtn = document.getElementById('reset-btn');
    const searchInput = document.getElementById('search-input');
    const showExternal = document.getElementById('show-external');
    const showIsolated = document.getElementById('show-isolated');
    const browseBtn = document.getElementById('browse-btn');
    const langBtn = document.getElementById('lang-btn');

    // Analyze button
    analyzeBtn.addEventListener('click', () => this._runAnalysis());

    // Enter key in input
    projectPathInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this._runAnalysis();
    });

    // Browse button — open file browser modal
    if (browseBtn) {
      browseBtn.addEventListener('click', async () => {
        const current = document.getElementById('project-path').value.trim()
          || 'C:\\';
        const chosen = await FileBrowser.open(current);
        if (chosen) {
          document.getElementById('project-path').value = chosen;
        }
      });
    }

    // Language toggle
    if (langBtn) {
      langBtn.addEventListener('click', () => {
        const newLang = I18N.toggle();
        langBtn.textContent = newLang === 'en' ? '中' : 'EN';
        this._updateDynamicI18n();
        GraphView._updateDetailI18n();
      });
      langBtn.textContent = I18N.lang() === 'en' ? '中' : 'EN';
    }

    // Fit button
    fitBtn.addEventListener('click', () => GraphView.fit());

    // Reset button
    resetBtn.addEventListener('click', () => GraphView.reset());

    // Search input
    searchInput.addEventListener('input', (e) => {
      GraphView.searchNode(e.target.value);
    });
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        searchInput.value = '';
        GraphView.reset();
      }
    });

    // Filter toggles
    const applyFilters = () => {
      GraphView.setFilter({
        showExternal: showExternal.checked,
        showIsolated: showIsolated.checked,
      });
    };

    showExternal.addEventListener('change', applyFilters);
    showIsolated.addEventListener('change', applyFilters);

    // Target display mode toggle
    const compoundModeToggle = document.getElementById('target-compound-mode');
    if (compoundModeToggle) {
      compoundModeToggle.addEventListener('change', () => {
        GraphView.setTargetDisplayMode(compoundModeToggle.checked);
      });
    }
  },

  /** Update dynamic text that isn't covered by data-i18n attributes */
  _updateDynamicI18n() {
    // Update placeholder in target list if no data yet
    const placeholder = document.querySelector('#target-list .placeholder');
    if (placeholder) {
      placeholder.textContent = I18N.t('placeholder_targets');
    }
    // Update stats bar
    if (this.graphData) {
      const n = this.graphData.nodes.length;
      const e = this.graphData.edges.length;
      const t = this.graphData.targets.length;
      document.getElementById('stat-nodes').innerHTML =
        `${n} <span data-i18n="stats_nodes">${I18N.t('stats_nodes')}</span>`;
      document.getElementById('stat-edges').innerHTML =
        `${e} <span data-i18n="stats_edges">${I18N.t('stats_edges')}</span>`;
      document.getElementById('stat-targets').innerHTML =
        `${t} <span data-i18n="stats_targets">${I18N.t('stats_targets')}</span>`;
    }
  },

  /** Run project analysis */
  async _runAnalysis() {
    const input = document.getElementById('project-path');
    const analyzeBtn = document.getElementById('analyze-btn');
    const statusEl = document.getElementById('status');
    const loading = document.getElementById('loading');

    const projectPath = input.value.trim();
    if (!projectPath) {
      statusEl.textContent = I18N.t('status_enter_path');
      statusEl.style.color = 'var(--danger)';
      return;
    }

    // Show loading
    loading.style.display = 'flex';
    analyzeBtn.disabled = true;
    statusEl.textContent = I18N.t('status_analyzing');
    statusEl.style.color = 'var(--text-muted)';

    try {
      const result = await API.analyze(projectPath);

      if (result.status === 'ok' && result.data) {
        this.graphData = result.data;
        const count = GraphView.loadData(result.data);

        // Update target list
        this._renderTargets(result.data.targets);

        // Update stats bar
        const n = result.data.nodes.length;
        const e = result.data.edges.length;
        const t = result.data.targets.length;
        document.getElementById('stat-nodes').innerHTML =
          `${n} <span data-i18n="stats_nodes">${I18N.t('stats_nodes')}</span>`;
        document.getElementById('stat-edges').innerHTML =
          `${e} <span data-i18n="stats_edges">${I18N.t('stats_edges')}</span>`;
        document.getElementById('stat-targets').innerHTML =
          `${t} <span data-i18n="stats_targets">${I18N.t('stats_targets')}</span>`;
        document.getElementById('stats-bar').style.display = '';

        // Apply current filters
        this._applyCurrentFilters();

        statusEl.textContent = result.message;
        statusEl.style.color = 'var(--accent-2)';

        console.log(`Loaded: ${count} elements, ${result.message}`);
      } else {
        statusEl.textContent = result.message || 'Analysis returned no data';
        statusEl.style.color = 'var(--danger)';
        console.warn('Analysis failed:', result.message);
      }
    } catch (err) {
      statusEl.textContent = `Error: ${err.message}`;
      statusEl.style.color = 'var(--danger)';
      console.error('Analysis error:', err);
    } finally {
      loading.style.display = 'none';
      analyzeBtn.disabled = false;
    }
  },

  /** Render the target list in sidebar */
  _renderTargets(targets) {
    const container = document.getElementById('target-list');
    if (!targets || targets.length === 0) {
      container.innerHTML =
        `<span class="placeholder">${I18N.t('placeholder_targets')}</span>`;
      return;
    }

    container.innerHTML = targets.map((t) => {
      const fileCount = (t.source_files?.length || 0) + (t.header_files?.length || 0);
      return `
        <div class="target-item" data-target="${this._escAttr(t.name)}">
          <span class="target-dot ${t.type}"></span>
          <span class="target-name" title="${this._escAttr(t.name)} (${t.type})">${this._esc(t.name)}</span>
          <span class="target-count">${fileCount}</span>
        </div>
      `;
    }).join('');

    // Bind clicks
    let activeTarget = null;
    container.querySelectorAll('.target-item').forEach((el) => {
      el.addEventListener('click', () => {
        const targetName = el.dataset.target;
        if (activeTarget === targetName) {
          activeTarget = null;
          el.classList.remove('active');
          GraphView.filterByTarget(null);
          GraphView.fit();
        } else {
          container.querySelectorAll('.target-item').forEach((e) => e.classList.remove('active'));
          el.classList.add('active');
          activeTarget = targetName;
          GraphView.filterByTarget(targetName);
          GraphView.fit();
        }
      });
    });
  },

  /** Apply current filter checkbox states */
  _applyCurrentFilters() {
    GraphView.setFilter({
      showExternal: document.getElementById('show-external').checked,
      showIsolated: document.getElementById('show-isolated').checked,
    });
  },

  _esc(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  },

  _escAttr(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
      .replace(/</g, '&lt;').replace(/>/g, '&gt;');
  },
};

// Boot
document.addEventListener('DOMContentLoaded', () => App.init());
