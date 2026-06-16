/* ── i18n — Chinese / English language switching ──────────────────── */

const I18N = {
  _lang: localStorage.getItem('navinclude-lang') || 'en',

  messages: {
    // ── Top bar ─────────────────────────────────────────────────
    'project_path_placeholder': { en: 'C++ CMake project path...', zh: 'C++ CMake 项目路径...' },
    'btn_analyze': { en: 'Analyze', zh: '分析' },
    'btn_fit': { en: 'Fit to screen', zh: '适应屏幕' },
    'btn_reset': { en: 'Reset view', zh: '重置视图' },
    'status_ready': { en: 'Ready', zh: '就绪' },
    'status_analyzing': { en: 'Analyzing...', zh: '分析中...' },
    'status_enter_path': { en: 'Please enter a project path', zh: '请输入项目路径' },

    // ── Sidebar ─────────────────────────────────────────────────
    'section_targets': { en: 'Targets', zh: '目标' },
    'section_display': { en: 'Display Mode', zh: '显示模式' },
    'section_legend': { en: 'Legend', zh: '图例' },
    'section_filters': { en: 'Filters', zh: '过滤' },
    'section_details': { en: 'File Details', zh: '文件详情' },
    'section_hidden': { en: 'Hidden Nodes', zh: '已隐藏节点' },

    'placeholder_targets': { en: 'Run analysis to see targets', zh: '运行分析以查看目标' },
    'placeholder_search': { en: 'Search file...', zh: '搜索文件...' },

    'legend_target': { en: 'Target', zh: 'CMake 目标' },
    'legend_source': { en: 'Source (.cpp)', zh: '源文件 (.cpp)' },
    'legend_header': { en: 'Header (.h)', zh: '头文件 (.h)' },
    'legend_external': { en: 'External Lib', zh: '外部库' },
    'legend_entry': { en: 'Entry (main)', zh: '入口 (main)' },
    'legend_target_dep': { en: 'Target Dep', zh: '目标依赖' },
    'legend_include': { en: '#include', zh: '#include' },
    'legend_target_member': { en: 'Target Member', zh: '目标归属' },

    'toggle_container': { en: 'Target as container', zh: '目标作为容器' },
    'toggle_external': { en: 'Show external libs', zh: '显示外部库' },
    'toggle_isolated': { en: 'Show isolated files', zh: '显示孤立文件' },

    'mode_hint_container': { en: 'Files nested inside targets', zh: '文件嵌套在目标内' },
    'mode_hint_node': { en: 'Targets shown as nodes with membership edges', zh: '目标显示为节点+归属边' },

    'btn_hide_node': { en: '✕ Hide Node', zh: '✕ 隐藏节点' },
    'btn_hide_stdlib': { en: 'Hide All Standard Library', zh: '隐藏全部标准库' },
    'btn_restore_all': { en: '↩ Restore All', zh: '↩ 恢复全部' },
    'btn_lang': { en: '中', zh: 'EN' },

    // ── Detail panel ────────────────────────────────────────────
    'detail_target_name': { en: 'Target Name', zh: '目标名称' },
    'detail_type': { en: 'Type', zh: '类型' },
    'detail_files': { en: 'files', zh: '个文件' },
    'detail_dependencies': { en: 'target(s)', zh: '个依赖' },
    'detail_name': { en: 'Name', zh: '名称' },
    'detail_path': { en: 'Path', zh: '路径' },
    'detail_target': { en: 'Target', zh: '所属目标' },
    'detail_connections': { en: 'Connections', zh: '连接数' },
    'detail_entry': { en: 'Entry Point (main)', zh: '入口点 (main)' },
    'detail_none': { en: 'none', zh: '无' },

    // ── Info box ───────────────────────────────────────────────
    'info_title': { en: 'Known Limitations', zh: '已知限制' },
    'info_conditional': { en: 'Conditional compilation macros (#ifdef / #if / #else) are not evaluated. All #include directives in all branches are scanned. The graph shows all potential dependencies, not the actual dependencies for a specific build configuration.', zh: '条件编译宏 (#ifdef / #if / #else) 不会被求值，所有分支的 #include 都会被扫描。图中展示的是全量潜在依赖，非特定构建配置下的实际依赖。' },
    'info_comments': { en: '#include directives inside comments are correctly ignored.', zh: '注释内的 #include 不会被误识别。' },

    // ── File types ──────────────────────────────────────────────
    'type_source': { en: 'Source File (.cpp)', zh: '源文件 (.cpp)' },
    'type_header': { en: 'Header File (.h)', zh: '头文件 (.h)' },
    'type_external_lib': { en: 'External Library', zh: '外部库' },
    'type_external_header': { en: 'External Header', zh: '外部头文件' },
    'type_target': { en: 'CMake Target', zh: 'CMake 目标' },

    // ── Target types ────────────────────────────────────────────
    'target_executable': { en: 'Executable', zh: '可执行文件' },
    'target_static_lib': { en: 'Static Library', zh: '静态库' },
    'target_shared_lib': { en: 'Shared Library', zh: '动态库' },
    'target_module_lib': { en: 'Module Library', zh: '模块库' },
    'target_object_lib': { en: 'Object Library', zh: '对象库' },
    'target_interface_lib': { en: 'Header-only Library', zh: '仅头文件库' },
    'target_utility': { en: 'Utility', zh: '工具' },

    // ── Stats bar ───────────────────────────────────────────────
    'stats_nodes': { en: 'nodes', zh: '个节点' },
    'stats_edges': { en: 'edges', zh: '条边' },
    'stats_targets': { en: 'targets', zh: '个目标' },

    // ── File browser ────────────────────────────────────────────
    'browser_title': { en: 'Select Project Folder', zh: '选择项目文件夹' },
    'browser_cancel': { en: 'Cancel', zh: '取消' },
    'browser_select': { en: 'Select', zh: '选择' },

    // ── Loading ─────────────────────────────────────────────────
    'loading': { en: 'Analyzing project...', zh: '正在分析项目...' },
  },

  /** Get translated string */
  t(key) {
    const msg = this.messages[key];
    if (!msg) return key;
    return msg[this._lang] || msg.en || key;
  },

  /** Get current language */
  lang() { return this._lang; },

  /** Toggle language and update UI */
  toggle() {
    this._lang = this._lang === 'en' ? 'zh' : 'en';
    localStorage.setItem('navinclude-lang', this._lang);
    this._updateDOM();
    return this._lang;
  },

  /** Refresh all data-i18n elements */
  _updateDOM() {
    // data-i18n attributes
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (el.placeholder !== undefined && key.includes('placeholder')) {
        el.placeholder = this.t(key);
      } else {
        el.textContent = this.t(key);
      }
    });
    // data-i18n-title for title attributes
    document.querySelectorAll('[data-i18n-title]').forEach(el => {
      el.title = this.t(el.getAttribute('data-i18n-title'));
    });
    // data-i18n-hint for mode-hint
    document.querySelectorAll('[data-i18n-hint]').forEach(el => {
      // handled by setTargetDisplayMode
    });
  },
};
