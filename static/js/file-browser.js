/* ── File browser modal for directory selection ──────────────────── */

const FileBrowser = {
  _currentPath: '',
  _resolve: null,

  /** Open the browser, return a promise that resolves with selected path */
  async open(initialPath) {
    return new Promise((resolve) => {
      this._resolve = resolve;
      this._currentPath = initialPath || '/';
      document.getElementById('file-browser-overlay').style.display = 'flex';
      this._navigate(this._currentPath);
    });
  },

  _close() {
    document.getElementById('file-browser-overlay').style.display = 'none';
    if (this._resolve) {
      this._resolve(null);
      this._resolve = null;
    }
  },

  _select() {
    document.getElementById('file-browser-overlay').style.display = 'none';
    if (this._resolve) {
      this._resolve(this._currentPath);
      this._resolve = null;
    }
  },

  async _navigate(path) {
    this._currentPath = path;
    this._renderBreadcrumb(path);

    const list = document.getElementById('browser-list');
    list.innerHTML = '<div class="browser-empty">Loading...</div>';

    try {
      const res = await fetch('/api/browse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project_path: path }),
      });
      const data = await res.json();
      this._renderEntries(data);
    } catch (err) {
      list.innerHTML =
        '<div class="browser-empty">Failed to load directory</div>';
    }
  },

  _renderBreadcrumb(path) {
    const bc = document.getElementById('browser-breadcrumb');
    if (!path) {
      bc.innerHTML = '<span class="breadcrumb-seg" data-path="">/</span>';
      return;
    }

    // Split path into segments
    const isWin = /^[A-Za-z]:/.test(path);
    const sep = isWin ? '\\' : '/';

    const parts = [];
    if (isWin) {
      const drive = path.substring(0, 2);
      parts.push({ label: drive, path: drive + '\\' });
      const rest = path.substring(3);
      if (rest) {
        const segs = rest.replace(/\\/g, '/').split('/').filter(Boolean);
        let accum = drive + '\\';
        for (const s of segs) {
          accum = accum.replace(/\\$/, '') + '\\' + s;
          parts.push({ label: s, path: accum });
        }
      }
    } else {
      parts.push({ label: '/', path: '/' });
      const segs = path.replace(/\\/g, '/').split('/').filter(Boolean);
      let accum = '';
      for (const s of segs) {
        accum += '/' + s;
        parts.push({ label: s, path: accum });
      }
    }

    let html = '';
    for (let i = 0; i < parts.length; i++) {
      if (i > 0) html += '<span class="breadcrumb-sep">›</span>';
      html += `<span class="breadcrumb-seg" data-path="${this._escAttr(parts[i].path)}">${this._esc(parts[i].label)}</span>`;
    }
    bc.innerHTML = html;

    // Bind clicks
    bc.querySelectorAll('.breadcrumb-seg').forEach((seg) => {
      seg.addEventListener('click', () => {
        this._navigate(seg.dataset.path);
      });
    });
  },

  _renderEntries(data) {
    const list = document.getElementById('browser-list');
    const entries = data.entries || [];

    if (entries.length === 0) {
      list.innerHTML =
        '<div class="browser-empty">Empty directory</div>';
      return;
    }

    let html = '';
    for (const entry of entries) {
      // Show directories + CMakeLists.txt files only
      if (!entry.is_dir && entry.name !== 'CMakeLists.txt') continue;
      const icon = entry.is_dir ? '📁' : '📄';
      const cssClass = entry.is_dir ? 'is-dir' : 'is-cmake';
      html += `
        <div class="browser-entry ${cssClass}" data-path="${this._escAttr(entry.path)}">
          <span class="entry-icon">${icon}</span>
          <span class="entry-name">${this._esc(entry.name)}</span>
        </div>
      `;
    }
    list.innerHTML = html;

    // Bind clicks: single click to browse, double click to select+close
    list.querySelectorAll('.browser-entry').forEach((el) => {
      el.addEventListener('click', () => {
        this._navigate(el.dataset.path);
      });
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

// Bind modal close/cancel/select events
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('browser-close').addEventListener('click', () => FileBrowser._close());
  document.getElementById('browser-cancel').addEventListener('click', () => FileBrowser._close());
  document.getElementById('browser-select').addEventListener('click', () => FileBrowser._select());
  // Close on overlay click
  document.getElementById('file-browser-overlay').addEventListener('click', (e) => {
    if (e.target.id === 'file-browser-overlay') FileBrowser._close();
  });
});
