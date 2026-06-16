/* ── Cytoscape.js graph setup, styling, and interactions ──────────── */

const GraphView = {
  cy: null,
  _graphData: null,
  _compoundMode: true,

  /** Initialize Cytoscape instance with styles and layout */
  init() {
    this.cy = cytoscape({
      container: document.getElementById('graph-cy'),

      style: [
        // ── Node styles ──────────────────────────────────────────
        {
          selector: 'node',
          style: {
            'label': 'data(label)',
            'font-size': 10,
            'font-family': 'Consolas, Monaco, "Courier New", monospace',
            'color': '#e0e0e0',
            'text-valign': 'center',
            'text-halign': 'center',
            'text-wrap': 'ellipsis',
            'text-max-width': 120,
            'text-background-opacity': 0,
            'background-opacity': 0.9,
            'border-width': 1.5,
            'border-opacity': 0.5,
            'transition-property': 'background-color, border-color, opacity',
            'transition-duration': '0.3s',
          },
        },
        // Source files (.cpp) — blue rounded rectangle
        {
          selector: 'node[type="source"]',
          style: {
            'background-color': '#4FC3F7',
            'border-color': '#29b6f6',
            'shape': 'round-rectangle',
            'width': 18,
            'height': 18,
          },
        },
        // Header files (.h) — green rounded rectangle
        {
          selector: 'node[type="header"]',
          style: {
            'background-color': '#81C784',
            'border-color': '#4caf50',
            'shape': 'round-rectangle',
            'width': 16,
            'height': 16,
          },
        },
        // Target container nodes — large outline boxes (container mode)
        {
          selector: 'node[type="target"]',
          style: {
            'background-color': '#1e2a3a',
            'background-opacity': 0.85,
            'border-width': 2,
            'border-opacity': 0.7,
            'shape': 'round-rectangle',
            'font-size': 12,
            'font-weight': 'bold',
            'text-valign': 'top',
            'text-halign': 'center',
            'text-margin-y': 8,
            'padding': 20,
            'text-wrap': 'none',
          },
        },
        {
          selector: 'node[target_type="EXECUTABLE"]',
          style: { 'border-color': '#FFB74D', 'background-color': '#1e2520' },
        },
        {
          selector: 'node[target_type="STATIC_LIBRARY"]',
          style: { 'border-color': '#81C784', 'background-color': '#1a2220' },
        },
        {
          selector: 'node[target_type="SHARED_LIBRARY"]',
          style: { 'border-color': '#4FC3F7', 'background-color': '#1a2028' },
        },
        // Target nodes in node mode — small solid rectangles
        {
          selector: 'node.node-mode-target',
          style: {
            'width': 30,
            'height': 18,
            'padding': 6,
            'font-size': 9,
            'font-weight': 'bold',
            'text-valign': 'center',
            'text-halign': 'center',
            'text-margin-y': 0,
            'text-wrap': 'none',
            'background-opacity': 0.9,
            'border-width': 1.5,
            'border-opacity': 0.8,
            'shape': 'round-rectangle',
          },
        },
        {
          selector: 'node.node-mode-target[target_type="EXECUTABLE"]',
          style: { 'background-color': '#FF8F00', 'border-color': '#FFB74D', 'color': '#1a1a1a' },
        },
        {
          selector: 'node.node-mode-target[target_type="STATIC_LIBRARY"]',
          style: { 'background-color': '#388E3C', 'border-color': '#81C784', 'color': '#ffffff' },
        },
        {
          selector: 'node.node-mode-target[target_type="SHARED_LIBRARY"]',
          style: { 'background-color': '#0277BD', 'border-color': '#4FC3F7', 'color': '#ffffff' },
        },
        // External libs/headers — gray diamond
        {
          selector: 'node[type="external_lib"], node[type="external_header"]',
          style: {
            'background-color': '#616161',
            'border-color': '#424242',
            'shape': 'diamond',
            'width': 22,
            'height': 22,
            'opacity': 0.7,
          },
        },
        // Entry point (main) — orange with glow
        {
          selector: 'node[?is_entry]',
          style: {
            'background-color': '#FFB74D',
            'border-color': '#ffa726',
            'border-width': 2.5,
            'border-opacity': 0.8,
            'font-weight': 'bold',
            'width': 22,
            'height': 22,
          },
        },

        // ── Edge styles ──────────────────────────────────────────
        {
          selector: 'edge',
          style: {
            'width': 1.2,
            'line-color': '#5a5a78',
            'target-arrow-color': '#5a5a78',
            'target-arrow-shape': 'triangle',
            'arrow-scale': 0.8,
            'curve-style': 'bezier',
            'opacity': 0.5,
            'transition-property': 'opacity, line-color, target-arrow-color',
            'transition-duration': '0.3s',
          },
        },
        // Include edges
        {
          selector: 'edge[type="include"]',
          style: {
            'target-arrow-shape': 'triangle',
          },
        },
        // Target dependency edges (target_link_libraries) — thick colored
        {
          selector: 'edge[type="target_dep"]',
          style: {
            'line-color': '#FFB74D',
            'target-arrow-color': '#FFB74D',
            'target-arrow-shape': 'triangle',
            'width': 2.5,
            'opacity': 0.7,
            'curve-style': 'bezier',
          },
        },
        // Target membership edges (node mode: target → file)
        {
          selector: 'edge[type="target_member"]',
          style: {
            'line-color': '#5a6a7a',
            'target-arrow-shape': 'none',
            'line-style': 'dotted',
            'width': 0.8,
            'opacity': 0.35,
          },
        },

        // ── Highlight states ─────────────────────────────────────
        {
          selector: 'node.highlight',
          style: {
            'opacity': 1,
            'border-opacity': 1,
            'border-width': 3,
            'border-color': '#ffffff',
          },
        },
        {
          selector: 'edge.highlight',
          style: {
            'opacity': 1,
            'line-color': '#ffffff',
            'target-arrow-color': '#ffffff',
            'width': 2,
          },
        },
        {
          selector: 'node.faded',
          style: { 'opacity': 0.15 },
        },
        {
          selector: 'edge.faded',
          style: { 'opacity': 0.05 },
        },
        {
          selector: 'node.hidden',
          style: { 'display': 'none' },
        },
        {
          selector: 'edge.hidden',
          style: { 'display': 'none' },
        },
        // User-manually hidden nodes — completely invisible
        {
          selector: 'node.hidden-node',
          style: {
            'display': 'none',
            'events': 'no',
          },
        },
        {
          selector: 'edge.hidden-edge',
          style: {
            'display': 'none',
          },
        },
      ],

      layout: {
        name: 'dagre',
        rankDir: 'TB',     // Top to Bottom
        nodeSep: 50,       // separation between nodes
        edgeSep: 20,
        rankSep: 80,       // separation between ranks
        animate: true,
        animationDuration: 400,
        animationEasing: 'ease-out-cubic',
        fit: true,
        padding: 40,
      },

      // Interaction
      minZoom: 0.1,
      maxZoom: 3,
      wheelSensitivity: 0.3,
      zoomingEnabled: true,
      userZoomingEnabled: true,
      panningEnabled: true,
      userPanningEnabled: true,
      boxSelectionEnabled: false,
      autoungrabify: false,
      autolock: false,
    });

    this._bindEvents();

    // Bind floating close button
    const closeBtn = document.getElementById('node-close-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (closeBtn._targetNode) {
          this.hideNode(closeBtn._targetNode.id());
        }
      });
    }

    // Bind detail panel hide button
    const hideBtn = document.getElementById('hide-node-btn');
    if (hideBtn) {
      hideBtn.addEventListener('click', () => {
        const closeBtn = document.getElementById('node-close-btn');
        if (closeBtn && closeBtn._targetNode) {
          this.hideNode(closeBtn._targetNode.id());
        }
      });
    }

    // Bind "Hide All Stdlib" button
    const hideStdlibBtn = document.getElementById('hide-stdlib-btn');
    if (hideStdlibBtn) {
      hideStdlibBtn.addEventListener('click', () => {
        this.hideAllStdlib();
      });
    }

    return this.cy;
  },

  /** Hide all standard library / external nodes at once */
  hideAllStdlib() {
    const cy = this.cy;
    if (!cy) return;

    if (!this._hiddenNodes) this._hiddenNodes = new Set();

    const stdlibNodes = cy.nodes('[type="external_lib"], [type="external_header"]');
    let count = 0;

    stdlibNodes.each((node) => {
      const id = node.id();
      // Skip if already hidden
      if (this._hiddenNodes.has(id)) return;

      this._hiddenNodes.add(id);
      node.addClass('hidden-node');
      node.connectedEdges().addClass('hidden-edge');
      count++;
    });

    this._updateHiddenPanel();
    console.log(`Hid ${count} standard library nodes`);
  },

  /** Bind graph interaction events */
  _bindEvents() {
    const cy = this.cy;

    // ── Tap on node: highlight 1-hop neighbors, show close btn ──
    cy.on('tap', 'node', (evt) => {
      const node = evt.target;
      // Reset all
      cy.elements().removeClass('highlight faded');

      // Get 1-hop neighborhood
      const neighborhood = node.closedNeighborhood();
      neighborhood.addClass('highlight');

      // Fade everything else
      cy.elements().not(neighborhood).addClass('faded');

      // Show details in sidebar
      this._showDetail(node);

      // Show floating close button near the node
      this._showCloseBtn(node);
    });

    // ── Tap on background: reset highlight, hide close btn ─────
    cy.on('tap', (evt) => {
      if (evt.target === cy) {
        cy.elements().removeClass('highlight faded');
        this._hideDetail();
        this._hideCloseBtn();
      }
    });

    // ── Pan/zoom: hide the floating close button ───────────────
    cy.on('pan zoom', () => {
      this._hideCloseBtn();
    });

    // ── Double-tap on node: expand/collapse to 2-hop neighbors ──
    cy.on('dbltap', 'node', (evt) => {
      const node = evt.target;
      const twoHop = node.closedNeighborhood()
        .closedNeighborhood(); // 2 hops
      cy.elements().removeClass('highlight faded');
      twoHop.addClass('highlight');
      cy.elements().not(twoHop).addClass('faded');
    });

    // ── Mouse hover: pointer cursor ────────────────────────────
    cy.on('mouseover', 'node', () => {
      cy.container().style.cursor = 'pointer';
    });
    cy.on('mouseout', 'node', () => {
      cy.container().style.cursor = 'default';
    });
  },

  /** Show file details in sidebar */
  _showDetail(node) {
    const panel = document.getElementById('detail-panel');
    const content = document.getElementById('detail-content');
    const data = node.data();
    const t = (k) => I18N.t(k);

    const typeMap = {
      source: t('type_source'), header: t('type_header'),
      external_lib: t('type_external_lib'), external_header: t('type_external_header'),
      target: t('type_target'),
    };

    const targetTypeMap = {
      EXECUTABLE: t('target_executable'), STATIC_LIBRARY: t('target_static_lib'),
      SHARED_LIBRARY: t('target_shared_lib'), MODULE_LIBRARY: t('target_module_lib'),
      OBJECT_LIBRARY: t('target_object_lib'), INTERFACE_LIBRARY: t('target_interface_lib'),
      UTILITY: t('target_utility'),
    };

    const deg = node.degree(false);
    const inDeg = node.indegree(false);
    const outDeg = node.outdegree(false);

    if (data.type === 'target') {
      const children = node.children().length;
      content.innerHTML = `
        <div class="detail-row">
          <div class="detail-label">${t('detail_target_name')}</div>
          <div class="detail-value">${this._esc(data.label)}</div>
        </div>
        <div class="detail-row">
          <div class="detail-label">${t('detail_type')}</div>
          <div class="detail-value">${targetTypeMap[data.target_type] || data.target_type}</div>
        </div>
        <div class="detail-row">
          <div class="detail-label">${t('detail_files')}</div>
          <div class="detail-value">${children} ${t('detail_files')}</div>
        </div>
        <div class="detail-row">
          <div class="detail-label">${t('detail_dependencies')}</div>
          <div class="detail-value">${outDeg} ${t('detail_dependencies')}</div>
        </div>
      `;
    } else {
      content.innerHTML = `
        <div class="detail-row">
          <div class="detail-label">${t('detail_name')}</div>
          <div class="detail-value">${this._esc(data.label)}</div>
        </div>
        <div class="detail-row">
          <div class="detail-label">${t('detail_type')}</div>
          <div class="detail-value">${typeMap[data.type] || data.type}</div>
        </div>
        <div class="detail-row">
          <div class="detail-label">${t('detail_path')}</div>
          <div class="detail-value">${this._esc(data.path || data.id)}</div>
        </div>
        <div class="detail-row">
          <div class="detail-label">${t('detail_target')}</div>
          <div class="detail-value">${this._esc(data.target) || t('detail_none')}</div>
        </div>
        <div class="detail-row">
          <div class="detail-label">${t('detail_connections')}</div>
          <div class="detail-value">${deg} total (${inDeg} in, ${outDeg} out)</div>
        </div>
        ${data.is_entry ? '<div class="detail-row" style="color:#FFB74D;">◈ ' + t('detail_entry') + '</div>' : ''}
      `;
    }
    panel.style.display = '';

    // Store for i18n refresh
    this._lastDetailNode = node;
  },

  /** Refresh detail panel text when language changes */
  _updateDetailI18n() {
    if (this._lastDetailNode) {
      this._showDetail(this._lastDetailNode);
    }
  },

  _hideDetail() {
    document.getElementById('detail-panel').style.display = 'none';
    this._hideCloseBtn();
  },

  // ── Floating close button ───────────────────────────────────────

  /** Show the floating × button near the top-right of a node */
  _showCloseBtn(node) {
    const btn = document.getElementById('node-close-btn');
    if (!btn) return;

    const pos = node.renderedPosition();
    const w = node.renderedWidth();
    const h = node.renderedHeight();

    // Position near the top-right corner of the node
    btn.style.left = (pos.x + w * 0.6) + 'px';
    btn.style.top = (pos.y - h * 0.6) + 'px';
    btn.style.display = 'flex';
    btn._targetNode = node;
  },

  /** Hide the floating × button */
  _hideCloseBtn() {
    const btn = document.getElementById('node-close-btn');
    if (btn) {
      btn.style.display = 'none';
      btn._targetNode = null;
    }
  },

  // ── Hide / Restore node ─────────────────────────────────────────

  /** Hide a node: fade it and its edges, add to hidden list */
  hideNode(nodeId) {
    const cy = this.cy;
    if (!cy) return;

    const node = cy.getElementById(nodeId);
    if (!node || node.length === 0) return;

    // Track hidden nodes
    if (!this._hiddenNodes) this._hiddenNodes = new Set();
    this._hiddenNodes.add(nodeId);

    // Hide the node and its connected edges
    node.addClass('hidden-node');
    node.connectedEdges().addClass('hidden-edge');

    // Hide floating button
    this._hideCloseBtn();
    this._hideDetail();

    // Update sidebar
    this._updateHiddenPanel();
  },

  /** Restore a previously hidden node */
  restoreNode(nodeId) {
    const cy = this.cy;
    if (!cy) return;

    const node = cy.getElementById(nodeId);
    if (!node || node.length === 0) return;

    node.removeClass('hidden-node');
    node.connectedEdges().removeClass('hidden-edge');

    if (this._hiddenNodes) {
      this._hiddenNodes.delete(nodeId);
    }
    this._updateHiddenPanel();
  },

  /** Restore all hidden nodes */
  restoreAll() {
    if (!this._hiddenNodes) return;
    const ids = [...this._hiddenNodes];
    for (const id of ids) {
      this.restoreNode(id);
    }
    this._hiddenNodes.clear();
    this._updateHiddenPanel();
  },

  /** Update the hidden nodes panel in the sidebar */
  _updateHiddenPanel() {
    const panel = document.getElementById('hidden-panel');
    const list = document.getElementById('hidden-list');
    const count = document.getElementById('hidden-count');
    const restoreAllBtn = document.getElementById('restore-all-btn');

    if (!this._hiddenNodes || this._hiddenNodes.size === 0) {
      panel.style.display = 'none';
      if (restoreAllBtn) restoreAllBtn.style.display = 'none';
      return;
    }

    panel.style.display = '';
    count.textContent = `(${this._hiddenNodes.size})`;

    list.innerHTML = '';
    for (const nodeId of this._hiddenNodes) {
      const node = this.cy.getElementById(nodeId);
      const name = node.data('label') || nodeId;
      const item = document.createElement('div');
      item.className = 'hidden-item';
      item.innerHTML = `
        <span title="${this._escAttr(nodeId)}">${this._esc(name)}</span>
        <button class="restore-one" data-node-id="${this._escAttr(nodeId)}">↩</button>
      `;
      item.querySelector('.restore-one').addEventListener('click', (e) => {
        e.stopPropagation();
        this.restoreNode(nodeId);
      });
      list.appendChild(item);
    }

    restoreAllBtn.style.display = '';
    restoreAllBtn.onclick = () => this.restoreAll();
  },

  _escAttr(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
      .replace(/</g, '&lt;').replace(/>/g, '&gt;');
  },

  _esc(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  },

  /** Load graph data and render */
  loadData(graphData) {
    const cy = this.cy;
    if (!cy) return;

    // Store for later mode switching
    this._graphData = graphData;
    this._compoundMode = true;

    // Build elements in current mode
    this._rebuildElements();

    return cy.elements().length;
  },

  /** Rebuild all Cytoscape elements from stored graph data */
  _rebuildElements() {
    const cy = this.cy;
    const graphData = this._graphData;
    if (!cy || !graphData) return;

    // Save current hidden nodes
    const hiddenNodeIds = new Set(this._hiddenNodes || []);
    // Also save currently-applied filter states
    const showExternal = document.getElementById('show-external')?.checked ?? true;
    const showIsolated = document.getElementById('show-isolated')?.checked ?? true;

    // Build a set of target node IDs
    const targetIds = new Set();
    for (const node of graphData.nodes) {
      if (node.type === 'target') {
        targetIds.add(node.id);
      }
    }

    const elements = [];

    for (const node of graphData.nodes) {
      const el = {
        group: 'nodes',
        data: {
          id: node.id,
          label: node.name,
          path: node.path,
          type: node.type,
          target: node.target,
          is_entry: node.is_entry,
          target_type: node.target_type || '',
        },
      };

      if (this._compoundMode) {
        // Container mode: nest files inside target parents
        if (node.type !== 'target' && node.target) {
          const targetId = '__target__:' + node.target;
          if (targetIds.has(targetId)) {
            el.data.parent = targetId;
          }
        }
      }
      // In node mode: no parent field, membership shown via edges

      elements.push(el);
    }

    for (const edge of graphData.edges) {
      elements.push({
        group: 'edges',
        data: {
          id: edge.id,
          source: edge.source,
          target: edge.target,
          type: edge.type,
          line: edge.line,
        },
      });
    }

    // In node mode, add target→file membership edges
    if (!this._compoundMode) {
      const memberEdges = new Set(); // dedup
      for (const node of graphData.nodes) {
        if (node.type !== 'target' && node.target) {
          const targetId = '__target__:' + node.target;
          if (targetIds.has(targetId)) {
            const edgeId = targetId + '--member-->' + node.id;
            if (!memberEdges.has(edgeId)) {
              memberEdges.add(edgeId);
              elements.push({
                group: 'edges',
                data: {
                  id: edgeId,
                  source: targetId,
                  target: node.id,
                  type: 'target_member',
                  line: 0,
                },
              });
            }
          }
        }
      }
    }

    // Remove old elements and add new
    cy.elements().remove();
    cy.add(elements);

    // Run dagre layout (compound only in container mode)
    cy.layout({
      name: 'dagre',
      rankDir: 'TB',
      nodeSep: 50,
      edgeSep: 20,
      rankSep: 80,
      animate: true,
      animationDuration: 400,
      animationEasing: 'ease-out-cubic',
      fit: true,
      padding: 40,
      compound: this._compoundMode,
    }).run();

    // After layout: toggle node-mode class, re-apply hidden state & filters
    cy.one('layoutstop', () => {
      cy.fit(undefined, 40);

      // Toggle node-mode-target class on target nodes
      cy.nodes('[type="target"]').each((t) => {
        if (this._compoundMode) {
          t.removeClass('node-mode-target');
        } else {
          t.addClass('node-mode-target');
        }
      });

      // Re-hide previously hidden nodes
      if (hiddenNodeIds.size > 0) {
        for (const nid of hiddenNodeIds) {
          const node = cy.getElementById(nid);
          if (node && node.length > 0) {
            node.addClass('hidden-node');
            node.connectedEdges().addClass('hidden-edge');
          }
        }
      }

      // Re-apply from stored set
      if (this._hiddenNodes) {
        for (const nid of this._hiddenNodes) {
          const node = cy.getElementById(nid);
          if (node && node.length > 0) {
            node.addClass('hidden-node');
            node.connectedEdges().addClass('hidden-edge');
          }
        }
      }
      this.setFilter({ showExternal, showIsolated });
      this._updateHiddenPanel();
    });
  },

  /** Toggle target display mode: container vs node+edge */
  setTargetDisplayMode(compound) {
    if (this._compoundMode === compound) return; // no change
    this._compoundMode = compound;
    this._rebuildElements();

    // Update the checkbox and hint text
    const checkbox = document.getElementById('target-compound-mode');
    const hint = document.getElementById('mode-hint');
    if (checkbox) checkbox.checked = compound;
    if (hint) {
      hint.textContent = compound
        ? I18N.t('mode_hint_container')
        : I18N.t('mode_hint_node');
    }
  },

  /** Search and focus on a node by name */
  searchNode(query) {
    const cy = this.cy;
    if (!cy || !query) return null;

    const lower = query.toLowerCase();
    let found = null;

    cy.nodes().each((node) => {
      const name = (node.data('label') || '').toLowerCase();
      const path = (node.data('path') || '').toLowerCase();
      if (name.includes(lower) || path.includes(lower)) {
        if (!found) found = node;
      }
    });

    if (found) {
      // Highlight and center
      cy.elements().removeClass('highlight faded');
      cy.center(found);
      found.addClass('highlight');
      found.neighborhood().addClass('highlight');
      cy.elements().not(found.neighborhood()).addClass('faded');
    }

    return found;
  },

  /** Filter nodes by type */
  setFilter(filter) {
    const cy = this.cy;
    if (!cy) return;

    const { showExternal, showIsolated } = filter;

    cy.nodes().each((node) => {
      const type = node.data('type');
      // Never hide target container nodes
      if (type === 'target') {
        node.removeClass('hidden');
        return;
      }
      const isExternal = type === 'external_lib' || type === 'external_header';
      const degree = node.degree(false);
      const isIsolated = degree === 0;

      if (isExternal && !showExternal) {
        node.addClass('hidden');
      } else if (isIsolated && !showIsolated) {
        node.addClass('hidden');
      } else {
        node.removeClass('hidden');
      }
    });

    cy.edges().each((edge) => {
      const edgeType = edge.data('type');
      if (edgeType === 'target_dep' || edgeType === 'target_member') {
        // Never hide target dep or membership edges
        edge.removeClass('hidden');
      } else {
        edge.removeClass('hidden');
      }
    });
  },

  /** Filter by target name */
  filterByTarget(targetName) {
    const cy = this.cy;
    if (!cy) return;

    if (!targetName) {
      cy.nodes().removeClass('hidden');
      cy.edges().removeClass('hidden');
      return;
    }

    cy.nodes().each((node) => {
      const type = node.data('type');
      // Always show target container nodes
      if (type === 'target') {
        node.removeClass('hidden');
        return;
      }
      const t = node.data('target');
      if (t && t !== targetName) {
        node.addClass('hidden');
      } else if (!t) {
        // External nodes — keep visible if they're connected
        node.removeClass('hidden');
      } else {
        node.removeClass('hidden');
      }
    });

    // Show all edges (filterByTarget only hides non-matching file nodes)
    cy.edges().each((edge) => {
      edge.removeClass('hidden');
    });
  },

  /** Reset zoom/pan to fit all */
  fit() {
    if (this.cy) this.cy.fit(undefined, 40);
  },

  /** Reset view (fit + clear highlights) */
  reset() {
    if (!this.cy) return;
    this.cy.elements().removeClass('highlight faded hidden');
    this.cy.fit(undefined, 40);
  },
};
