// =========================================================
// MODUL: workspace.js — Modüler Sayfa Motoru, Sürükle-Bırak Sidebar & Klasörler,
// Mouse ile Boyutlanabilir/Sürüklenebilir Widget'lar, Sayfaya Özel Analiz/Müfredat/Hata/AI Kaynaklar
// Unity karşılığı: DynamicWorkspaceManager
// =========================================================

// === [BASLA: DINAMIK_ALANLAR_MODULU] ===
const WS_STORAGE_KEY = 'yks_studyo_workspaces_v1';
const WS_UI_KEY = 'yks_studyo_ws_ui_v1';
const WS_PDF_DB_NAME = 'yks_studyo_ws_pdfs_v1';
const WS_PDF_STORE = 'pdfs';

const WS_BUILTIN_NAV = [
  { id: 'builtin:program', tab: 'program', icon: '📅', title: 'Programım' },
  { id: 'builtin:focus', tab: 'focus', icon: '⏱️', title: 'Odak & Sayaç' },
  { id: 'builtin:notebooks', tab: 'notebooks', icon: '📓', title: 'Not Defteri' },
  { id: 'builtin:settings', tab: 'settings', icon: '🎨', title: 'Temalar & Ayarlar' }
];

const WS_SIZE_TO_COLS = { '1x1': 4, '2x1': 6, '2x2': 8, 'full': 12 };
const WS_SIZE_ORDER = ['1x1', '2x1', '2x2', 'full'];
const WS_SIZE_LABELS = { '1x1': 'S', '2x1': 'M', '2x2': 'L', 'full': 'Tam' };
const WS_COLS_CYCLE = [4, 6, 8, 12];

let wsData = loadWorkspaceData();
let wsUiPrefs = loadWsUiPrefs();
let activeWorkspaceId = null;
let liveClockTimer = null;
let wsDraggedNavId = null;
let wsDraggedBlockId = null;
const wsPomoTimers = {};

function loadWsUiPrefs() {
  try {
    const raw = localStorage.getItem(WS_UI_KEY);
    const p = raw ? JSON.parse(raw) : {};
    return {
      subOpen: !!p.subOpen,
      liveBar: !!p.liveBar,
      city: String(p.city || 'Ankara').trim() || 'Ankara',
      progCollapsed: !!p.progCollapsed,
      sidebarCollapsed: !!p.sidebarCollapsed,
      navOrder: Array.isArray(p.navOrder) ? p.navOrder : ['builtin:program', 'ws_yks', 'builtin:focus', 'builtin:notebooks', 'builtin:settings'],
      builtinParents: p.builtinParents && typeof p.builtinParents === 'object' ? p.builtinParents : {}
    };
  } catch (e) {
    return {
      subOpen: false,
      liveBar: false,
      city: 'Ankara',
      progCollapsed: false,
      sidebarCollapsed: false,
      navOrder: ['builtin:program', 'ws_yks', 'builtin:focus', 'builtin:notebooks', 'builtin:settings'],
      builtinParents: {}
    };
  }
}

function saveWsUiPrefs() {
  try { localStorage.setItem(WS_UI_KEY, JSON.stringify(wsUiPrefs)); } catch (e) {}
}

function buildDefaultYksSpace() {
  return {
    id: 'ws_yks',
    icon: '🎯',
    title: 'YKS Hazırlık',
    subtitle: 'Analiz, müfredat, hata defteri ve PDF kaynakların tek özelleştirilebilir sayfada (düzenleyebilir veya silebilirsin)',
    pinned: true,
    isFolder: false,
    parentId: '',
    collapsed: false,
    blocks: [
      { id: 'blk_yks_analytics', type: 'analytics', title: 'YKS Çalışma Analizi & Geçmiş', scope: 'yks', cols: 6, size: '2x1', logs: [] },
      { id: 'blk_yks_mistakes', type: 'mistakes', title: 'YKS Hata Defteri & Deneme', scope: 'yks', cols: 6, size: '2x1', items: [] },
      { id: 'blk_yks_curr', type: 'curriculum', title: 'YKS Müfredat & Kaynak Takibi', scope: 'yks', cols: 12, size: 'full', phases: [] },
      { id: 'blk_yks_ai_study', type: 'ai_study', title: 'AI ile Çalış & PDF Kaynaklarım', includeBank: true, cols: 12, size: 'full', files: [] }
    ]
  };
}

function getDefaultWorkspaceData() {
  return {
    yksMigrated: true,
    spaces: [
      buildDefaultYksSpace(),
      {
        id: 'ws_todo',
        icon: '✅',
        title: 'Günlük To-Do',
        subtitle: 'Ders dışı hızlı günlük işler',
        pinned: false,
        isFolder: false,
        parentId: '',
        collapsed: false,
        blocks: [
          { id: 'blk_todo_1', type: 'checklist', title: 'Bugün Yapılacaklar', cols: 6, size: '2x1', items: [] }
        ]
      },
      {
        id: 'ws_shop',
        icon: '🛒',
        title: 'Alışveriş Listesi',
        subtitle: 'Alınacaklar listesi (Asistana da ekletebilirsin)',
        pinned: false,
        isFolder: false,
        parentId: '',
        collapsed: false,
        blocks: [
          { id: 'blk_shop_1', type: 'checklist', title: 'Alınacaklar', cols: 6, size: '2x1', items: [] }
        ]
      }
    ]
  };
}

function loadWorkspaceData() {
  try {
    const raw = localStorage.getItem(WS_STORAGE_KEY);
    if (!raw) return getDefaultWorkspaceData();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.spaces)) return getDefaultWorkspaceData();
    // Mevcut kullanıcılar için YKS Hazırlık sayfasını 1 kerelik ekle (sonradan tamamen silinebilir/düzenlenebilir)
    if (!parsed.yksMigrated) {
      if (!parsed.spaces.some(s => s.id === 'ws_yks')) {
        parsed.spaces.unshift(buildDefaultYksSpace());
      }
      parsed.yksMigrated = true;
      try { localStorage.setItem(WS_STORAGE_KEY, JSON.stringify(parsed)); } catch (err) {}
    }
    parsed.spaces.forEach(s => {
      if (typeof s.isFolder !== 'boolean') s.isFolder = false;
      if (typeof s.parentId !== 'string') s.parentId = '';
      if (typeof s.collapsed !== 'boolean') s.collapsed = false;
    });
    return parsed;
  } catch (e) {
    return getDefaultWorkspaceData();
  }
}

function saveWorkspaceData() {
  try {
    localStorage.setItem(WS_STORAGE_KEY, JSON.stringify(wsData));
  } catch (e) {
    if (typeof showToast === 'function') showToast('Alanlar kaydedilirken depolama uyarısı oluştu.');
  }
}

// =========================================================
// 1. ÖZEL ALAN PDF DEPOSU (INDEXEDDB)
// =========================================================
function openWsPdfDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) { reject(new Error('IndexedDB desteklenmiyor')); return; }
    const req = indexedDB.open(WS_PDF_DB_NAME, 1);
    req.onupgradeneeded = e => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(WS_PDF_STORE)) {
        db.createObjectStore(WS_PDF_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function wsPdfPut(rec) {
  const db = await openWsPdfDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(WS_PDF_STORE, 'readwrite');
    tx.objectStore(WS_PDF_STORE).put(rec);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

async function wsPdfGet(id) {
  const db = await openWsPdfDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(WS_PDF_STORE, 'readonly');
    const req = tx.objectStore(WS_PDF_STORE).get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

async function wsPdfDelete(id) {
  const db = await openWsPdfDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(WS_PDF_STORE, 'readwrite');
    tx.objectStore(WS_PDF_STORE).delete(id);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

// =========================================================
// 2. GİZLENEBİLİR SOL MENÜ + SÜRÜKLE-BIRAK & KLASÖR / ALT SAYFA AĞACI
// =========================================================
function applySidebarCollapsedState() {
  const collapsed = !!wsUiPrefs.sidebarCollapsed;
  document.body.classList.toggle('sidebar-collapsed', collapsed);
  const btn = document.getElementById('sidebarToggleBtn');
  if (btn) {
    btn.textContent = collapsed ? '☰ Menü' : '◀ Gizle';
    btn.title = collapsed ? 'Sol menüyü aç' : 'Sol menüyü gizle';
  }
}

function toggleSidebarCollapsed(forceVal = null) {
  wsUiPrefs.sidebarCollapsed = forceVal !== null ? !!forceVal : !wsUiPrefs.sidebarCollapsed;
  saveWsUiPrefs();
  applySidebarCollapsedState();
}

function getAllPinnedNavNodes() {
  const nodes = [];
  for (const b of WS_BUILTIN_NAV) {
    const pid = wsUiPrefs.builtinParents?.[b.id] || '';
    const validParent = pid && wsData.spaces.some(s => s.id === pid && s.pinned) ? pid : '';
    nodes.push({
      id: b.id,
      kind: 'builtin',
      tab: b.tab,
      icon: b.icon,
      title: b.title,
      parentId: validParent,
      isFolder: false
    });
  }
  for (const s of wsData.spaces) {
    if (!s.pinned) continue;
    const validParent = s.parentId && s.parentId !== s.id && wsData.spaces.some(p => p.id === s.parentId && p.pinned) ? s.parentId : '';
    nodes.push({
      id: s.id,
      kind: 'space',
      icon: s.icon || (s.isFolder ? '📁' : '🧩'),
      title: s.title,
      parentId: validParent,
      isFolder: !!s.isFolder,
      collapsed: !!s.collapsed
    });
  }

  const order = Array.isArray(wsUiPrefs.navOrder) ? wsUiPrefs.navOrder : [];
  nodes.sort((a, b) => {
    const ia = order.indexOf(a.id);
    const ib = order.indexOf(b.id);
    if (ia === -1 && ib === -1) return 0;
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });
  return nodes;
}

function isNavDescendant(possibleChildId, ancestorId) {
  if (!possibleChildId || !ancestorId) return false;
  let cur = possibleChildId;
  const visited = new Set();
  while (cur && !visited.has(cur)) {
    visited.add(cur);
    if (cur === ancestorId) return true;
    if (cur.startsWith('builtin:')) {
      cur = wsUiPrefs.builtinParents?.[cur] || '';
    } else {
      const sp = wsData.spaces.find(s => s.id === cur);
      cur = sp ? (sp.parentId || '') : '';
    }
  }
  return false;
}

function setNavNodeParent(nodeId, newParentId) {
  if (!nodeId || nodeId === newParentId) return false;
  if (newParentId && isNavDescendant(newParentId, nodeId)) return false;

  if (nodeId.startsWith('builtin:')) {
    if (!wsUiPrefs.builtinParents) wsUiPrefs.builtinParents = {};
    wsUiPrefs.builtinParents[nodeId] = newParentId || '';
    saveWsUiPrefs();
  } else {
    const sp = wsData.spaces.find(s => s.id === nodeId);
    if (!sp) return false;
    sp.parentId = newParentId || '';
    if (newParentId) sp.pinned = true;
    saveWorkspaceData();
  }
  if (newParentId) {
    const parentSp = wsData.spaces.find(s => s.id === newParentId);
    if (parentSp) {
      parentSp.collapsed = false;
      saveWorkspaceData();
    }
  }
  return true;
}

function reorderNavNodeRelative(dragId, targetId, position) {
  const allIds = getAllPinnedNavNodes().map(n => n.id);
  const filtered = allIds.filter(id => id !== dragId);
  const tIdx = filtered.indexOf(targetId);
  if (tIdx === -1) {
    filtered.push(dragId);
  } else {
    filtered.splice(position === 'after' ? tIdx + 1 : tIdx, 0, dragId);
  }
  wsUiPrefs.navOrder = filtered;
  saveWsUiPrefs();
}

function toggleWsFolderExpand(spaceId, e) {
  if (e) e.stopPropagation();
  const sp = wsData.spaces.find(s => s.id === spaceId);
  if (!sp) return;
  sp.collapsed = !sp.collapsed;
  saveWorkspaceData();
  renderWorkspaceSidebar();
}

function renderWorkspaceSidebar() {
  const navMount = document.getElementById('sidebarNavTreeMount') || document.getElementById('sidebarWorkspacesMount');
  if (!navMount) return;

  const isWsTab = document.getElementById('tab-workspace')?.classList.contains('active');
  const activeTabEl = document.querySelector('.tab-panel.active');
  const activeTabId = activeTabEl ? activeTabEl.id.replace('tab-', '') : 'program';

  const allNodes = getAllPinnedNavNodes();
  const byParent = {};
  allNodes.forEach(n => {
    const k = n.parentId || '__root__';
    if (!byParent[k]) byParent[k] = [];
    byParent[k].push(n);
  });

  const renderBranch = (parentKey, depth = 0) => {
    const list = byParent[parentKey] || [];
    return list.map(n => {
      const children = byParent[n.id] || [];
      const hasChildren = children.length > 0 || n.isFolder;
      const isActive = n.kind === 'builtin'
        ? (activeTabId === n.tab)
        : (isWsTab && activeWorkspaceId === n.id);

      const clickAttr = n.kind === 'builtin'
        ? `switchTab('${n.tab}')`
        : (n.isFolder ? `toggleWsFolderExpand('${n.id}', event)` : `openWorkspace('${n.id}')`);

      const chevronHtml = hasChildren
        ? `<span class="ws-nav-chev" onclick="toggleWsFolderExpand('${n.id}', event)" title="Alt sayfaları aç/kapat">${n.collapsed ? '▸' : '▾'}</span>`
        : '';

      const childHtml = (hasChildren && !n.collapsed)
        ? `<div class="ws-nested-list">${children.length > 0 ? renderBranch(n.id, depth + 1) : '<div class="ws-nested-empty">Sayfayı buraya sürükle</div>'}</div>`
        : '';

      return `
        <div class="ws-nav-node" data-nav-id="${n.id}" data-nav-kind="${n.kind}">
          <div class="nav-btn ws-drag-nav ${isActive ? 'active' : ''} ${depth > 0 ? 'is-nested' : ''} ${n.isFolder ? 'is-folder' : ''}"
               draggable="true"
               data-nav-id="${n.id}"
               data-nav-kind="${n.kind}"
               onclick="${clickAttr}"
               title="Sürükleyerek sırala veya bir klasör/sayfa altına bırak">
            ${chevronHtml}
            <span class="nav-ico">${esc(n.icon)}</span>
            <span class="ws-nav-label">${esc(n.title)}</span>
            <span class="ws-nav-grip" title="Sürükle">⋮⋮</span>
          </div>
          ${childHtml}
        </div>
      `;
    }).join('');
  };

  const hidden = wsData.spaces.filter(s => !s.pinned);
  const hiddenItemsHtml = hidden.map(s => {
    const active = isWsTab && activeWorkspaceId === s.id ? 'active' : '';
    return `
      <button type="button" class="ws-sub-btn ${active}" onclick="openWorkspace('${s.id}')">
        <span>${esc(s.icon || '🧩')}</span>
        <span style="flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${esc(s.title)}</span>
      </button>
    `;
  }).join('');

  const openCls = wsUiPrefs.subOpen ? 'open' : '';

  navMount.innerHTML = `
    <div id="wsSidebarRootDrop" class="ws-root-dropzone">⬆️ Ana Seviyeye Çıkar</div>
    <div class="ws-nav-tree">${renderBranch('__root__', 0)}</div>
    <div class="ws-sidebar-quick-row">
      <button type="button" class="ws-quick-pill" onclick="openWsCreateModal()" title="Yeni özel sayfa oluştur">＋ Sayfa</button>
      <button type="button" class="ws-quick-pill" onclick="createWsFolderPrompt()" title="Yeni klasör oluştur">＋ 📁 Klasör</button>
    </div>
    <div class="ws-sidebar-divider"></div>
    <button type="button" class="ws-sub-toggle ${openCls}" onclick="toggleWsSubMenu()">
      <span style="display:flex; align-items:center; gap:7px;">
        <span>${wsUiPrefs.subOpen ? '▾' : '▸'}</span>
        <span>📂 Diğer Alanlar</span>
      </span>
      <span class="ws-sub-count">${hidden.length}</span>
    </button>
    <div class="ws-sub-list ${openCls}">
      ${hiddenItemsHtml || '<div style="font-size:11.5px; color:var(--text-muted); padding:4px 8px;">Gizli alan yok</div>'}
      <button type="button" class="ws-sub-btn" onclick="toggleLiveWidgetBar(!wsUiPrefs.liveBar)">
        <span>🕒</span><span>${wsUiPrefs.liveBar ? 'Saat & Havayı Gizle' : 'Saat & Havayı Aç'}</span>
      </button>
    </div>
  `;

  bindSidebarDragEvents(navMount);
}

function bindSidebarDragEvents(mount) {
  const rootDrop = mount.querySelector('#wsSidebarRootDrop');
  const clearDrops = () => {
    mount.querySelectorAll('.ws-drop-before, .ws-drop-after, .ws-drop-inside').forEach(el => {
      el.classList.remove('ws-drop-before', 'ws-drop-after', 'ws-drop-inside');
    });
    if (rootDrop) rootDrop.classList.remove('over');
  };

  mount.querySelectorAll('.ws-drag-nav').forEach(item => {
    item.addEventListener('dragstart', e => {
      wsDraggedNavId = item.dataset.navId;
      item.classList.add('is-dragging');
      if (rootDrop) rootDrop.classList.add('active');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', wsDraggedNavId);
      }
    });

    item.addEventListener('dragend', () => {
      wsDraggedNavId = null;
      item.classList.remove('is-dragging');
      if (rootDrop) rootDrop.classList.remove('active', 'over');
      clearDrops();
    });

    item.addEventListener('dragover', e => {
      const targetId = item.dataset.navId;
      if (!wsDraggedNavId || wsDraggedNavId === targetId) return;
      if (isNavDescendant(targetId, wsDraggedNavId)) return;
      e.preventDefault();
      clearDrops();

      const rect = item.getBoundingClientRect();
      const ratio = (e.clientY - rect.top) / Math.max(1, rect.height);
      const canNest = item.dataset.navKind === 'space';

      if (canNest && ratio > 0.27 && ratio < 0.73) {
        item.classList.add('ws-drop-inside');
      } else if (ratio <= 0.5) {
        item.classList.add('ws-drop-before');
      } else {
        item.classList.add('ws-drop-after');
      }
    });

    item.addEventListener('dragleave', () => {
      item.classList.remove('ws-drop-before', 'ws-drop-after', 'ws-drop-inside');
    });

    item.addEventListener('drop', e => {
      e.preventDefault();
      const targetId = item.dataset.navId;
      const dragId = wsDraggedNavId || (e.dataTransfer && e.dataTransfer.getData('text/plain'));
      if (!dragId || !targetId || dragId === targetId) return;

      const isInside = item.classList.contains('ws-drop-inside');
      const isAfter = item.classList.contains('ws-drop-after');
      clearDrops();

      if (isInside && item.dataset.navKind === 'space') {
        if (setNavNodeParent(dragId, targetId)) {
          showToast('Alt sayfa olarak yerleştirildi 📂');
        }
      } else {
        let targetParent = '';
        if (targetId.startsWith('builtin:')) {
          targetParent = wsUiPrefs.builtinParents?.[targetId] || '';
        } else {
          const tsp = wsData.spaces.find(s => s.id === targetId);
          targetParent = tsp ? (tsp.parentId || '') : '';
        }
        setNavNodeParent(dragId, targetParent);
        reorderNavNodeRelative(dragId, targetId, isAfter ? 'after' : 'before');
      }
      renderWorkspaceSidebar();
    });
  });

  if (rootDrop) {
    rootDrop.addEventListener('dragover', e => {
      if (!wsDraggedNavId) return;
      e.preventDefault();
      rootDrop.classList.add('over');
    });
    rootDrop.addEventListener('dragleave', () => rootDrop.classList.remove('over'));
    rootDrop.addEventListener('drop', e => {
      e.preventDefault();
      const dragId = wsDraggedNavId;
      clearDrops();
      if (dragId) {
        setNavNodeParent(dragId, '');
        renderWorkspaceSidebar();
        showToast('Ana seviyeye çıkarıldı ⬆️');
      }
    });
  }
}

function createWsFolderPrompt() {
  const title = prompt('Yeni klasör adı (Örn: Dersler, Diller, Projeler):');
  if (!title || !title.trim()) return;
  const sp = createWorkspaceObject({
    icon: '📁',
    title: title.trim(),
    subtitle: 'Sayfaları içine sürükleyip düzenleyebilirsin',
    pinned: true,
    isFolder: true,
    blocks: []
  });
  showToast(`"${sp.title}" klasörü oluşturuldu! Sayfaları içine sürükleyebilirsin 📁`);
}

function toggleWsSubMenu() {
  wsUiPrefs.subOpen = !wsUiPrefs.subOpen;
  saveWsUiPrefs();
  renderWorkspaceSidebar();
}

function openWorkspace(spaceId) {
  const sp = wsData.spaces.find(s => s.id === spaceId);
  if (!sp) return;
  if (sp.isFolder) {
    toggleWsFolderExpand(spaceId);
    return;
  }
  activeWorkspaceId = spaceId;
  switchTab('workspace');
  renderActiveWorkspace();
  renderWorkspaceSidebar();
}

function openWsDrawerModal() {
  const chk = document.getElementById('wsLiveBarToggleChk');
  if (chk) chk.checked = !!wsUiPrefs.liveBar;
  const listEl = document.getElementById('wsDrawerList');
  if (listEl) {
    listEl.innerHTML = wsData.spaces.filter(s => !s.isFolder).map(s => `
      <div class="ws-check-item" style="justify-content:space-between;">
        <button type="button" style="border:none; background:transparent; display:flex; align-items:center; gap:9px; flex:1; text-align:left; font-weight:800; color:var(--text-main); font-size:13.5px;" onclick="closeModal('wsDrawerModal'); openWorkspace('${s.id}');">
          <span style="font-size:18px;">${esc(s.icon || '🧩')}</span>
          <span>${esc(s.title)}</span>
          ${s.pinned ? '<span class="badge" style="color:var(--accent)">📌 Sabit</span>' : '<span class="badge">📂 Gizli</span>'}
        </button>
        <button type="button" class="btn btn-sm" onclick="toggleWorkspacePinById('${s.id}'); openWsDrawerModal();" title="Sabitle / Gizle">${s.pinned ? 'Gizle' : 'Sabitle'}</button>
      </div>
    `).join('') || '<div style="text-align:center; padding:16px; color:var(--text-muted);">Henüz özel alan yok.</div>';
  }
  openModal('wsDrawerModal');
}

// =========================================================
// 3. AKTİF ALAN & KONSOLİDE MODÜLER BLOK MOTORU (SÜRÜKLE & MOUSE RESIZE)
// =========================================================
function getBlockCols(blk) {
  const n = Number(blk?.cols);
  if (Number.isFinite(n) && n >= 3 && n <= 12) return Math.round(n);
  if (blk?.size && WS_SIZE_TO_COLS[blk.size]) return WS_SIZE_TO_COLS[blk.size];
  const wideTypes = ['roadmap', 'curriculum', 'pdf_shelf', 'ai_study', 'vocab_box', 'flashcards', 'kanban', 'table'];
  return wideTypes.includes(blk?.type) ? 12 : 6;
}

function getWsBlockSizeLabel(blk) {
  const c = getBlockCols(blk);
  if (c <= 4) return 'S';
  if (c <= 6) return 'M';
  if (c <= 9) return 'L';
  return 'Tam';
}

function cycleWsBlockSize(spaceId, blockId) {
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk) return;
  const cur = getBlockCols(blk);
  const next = WS_COLS_CYCLE.find(c => c > cur) || WS_COLS_CYCLE[0];
  blk.cols = next;
  blk.size = next <= 4 ? '1x1' : (next <= 6 ? '2x1' : (next <= 9 ? '2x2' : 'full'));
  saveWorkspaceData();
  renderActiveWorkspace();
}

function renderActiveWorkspace() {
  const sp = wsData.spaces.find(s => s.id === activeWorkspaceId);
  const grid = document.getElementById('wsBlocksContainer');
  if (!sp || !grid) return;

  const titleEl = document.getElementById('wsPageTitle');
  const subEl = document.getElementById('wsPageSub');
  if (titleEl) titleEl.textContent = `${sp.icon || '🧩'} ${sp.title}`;
  if (subEl) subEl.textContent = sp.subtitle || 'Kişisel çalışma ve düzenleme alanı (blokları sürükleyip köşesinden boyutlandırabilirsin)';

  const pinBtn = document.getElementById('wsPinToggleBtn');
  if (pinBtn) {
    pinBtn.textContent = sp.pinned ? '📂 Diğer Alanlara Gizle' : '📌 Menüye Sabitle';
  }

  if (!Array.isArray(sp.blocks) || sp.blocks.length === 0) {
    grid.innerHTML = `
      <div class="card ws-wide" style="grid-column:1 / -1; text-align:center; padding:34px 16px; color:var(--text-muted);">
        <div style="font-size:32px; margin-bottom:8px;">🧩</div>
        <strong style="color:var(--text-main);">Bu alan henüz boş</strong>
        <div style="font-size:13px; margin-top:5px;">Yukarıdan <b>"+ Blok Ekle"</b> ile Analiz, Müfredat, Hata Defteri, AI Kaynaklar, Kelime Kutusu, Kanban veya Tablo ekleyebilirsin.</div>
      </div>
    `;
    return;
  }

  grid.innerHTML = sp.blocks.map(blk => renderSingleWsBlock(sp, blk)).join('');
  bindWsBlockDragAndResize(sp.id, grid);
}

function bindWsBlockDragAndResize(spaceId, grid) {
  const cards = grid.querySelectorAll('.ws-block-card[data-block-id]');

  cards.forEach(card => {
    const blockId = card.dataset.blockId;
    const handle = card.querySelector('.ws-drag-handle');
    const grip = card.querySelector('.ws-resize-grip');

    // 1) Mouse Drag-and-Drop Reordering (initiated only via drag handle)
    if (handle) {
      handle.addEventListener('pointerdown', () => { card.setAttribute('draggable', 'true'); });
      handle.addEventListener('pointerup', () => { card.setAttribute('draggable', 'false'); });
    }

    card.addEventListener('dragstart', e => {
      if (card.getAttribute('draggable') !== 'true') { e.preventDefault(); return; }
      wsDraggedBlockId = blockId;
      card.classList.add('ws-dragging-block');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', blockId);
      }
    });

    card.addEventListener('dragend', () => {
      wsDraggedBlockId = null;
      card.setAttribute('draggable', 'false');
      card.classList.remove('ws-dragging-block');
      grid.querySelectorAll('.ws-block-drop-over').forEach(el => el.classList.remove('ws-block-drop-over'));
    });

    card.addEventListener('dragover', e => {
      if (!wsDraggedBlockId || wsDraggedBlockId === blockId) return;
      e.preventDefault();
      grid.querySelectorAll('.ws-block-drop-over').forEach(el => el.classList.remove('ws-block-drop-over'));
      card.classList.add('ws-block-drop-over');
    });

    card.addEventListener('dragleave', () => card.classList.remove('ws-block-drop-over'));

    card.addEventListener('drop', e => {
      e.preventDefault();
      card.classList.remove('ws-block-drop-over');
      const dragId = wsDraggedBlockId;
      if (!dragId || dragId === blockId) return;
      const sp = wsData.spaces.find(s => s.id === spaceId);
      if (!sp || !Array.isArray(sp.blocks)) return;
      const fromIdx = sp.blocks.findIndex(b => b.id === dragId);
      const toIdx = sp.blocks.findIndex(b => b.id === blockId);
      if (fromIdx === -1 || toIdx === -1) return;
      const [moved] = sp.blocks.splice(fromIdx, 1);
      sp.blocks.splice(toIdx, 0, moved);
      saveWorkspaceData();
      renderActiveWorkspace();
    });

    // 2) Mouse Corner Resize Grip (cols 4..12 + minH px)
    if (grip) {
      grip.addEventListener('dblclick', e => {
        e.stopPropagation();
        const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
        if (!blk) return;
        delete blk.minH;
        saveWorkspaceData();
        renderActiveWorkspace();
        showToast('Blok yüksekliği otomatiğe alındı 📐');
      });

      grip.addEventListener('pointerdown', e => {
        e.preventDefault();
        e.stopPropagation();
        const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
        if (!blk) return;

        const pid = e.pointerId;
        const startX = e.clientX;
        const startY = e.clientY;
        const cardRect = card.getBoundingClientRect();
        const gridRect = grid.getBoundingClientRect();
        const colW = Math.max(40, gridRect.width / 12);
        const startW = cardRect.width;
        const startH = cardRect.height;
        let curCols = getBlockCols(blk);
        let curMinH = Math.round(startH);

        card.classList.add('ws-resizing-block');
        let hud = card.querySelector('.ws-resize-hud');
        if (!hud) {
          hud = document.createElement('div');
          hud.className = 'ws-resize-hud';
          card.appendChild(hud);
        }
        hud.textContent = `${curCols}/12 • ${curMinH}px`;

        try { grip.setPointerCapture(pid); } catch (err) {}

        const onMove = ev => {
          if (ev.pointerId !== pid) return;
          const nextW = Math.max(colW * 4, Math.min(gridRect.width, startW + (ev.clientX - startX)));
          curCols = Math.max(4, Math.min(12, Math.round(nextW / colW)));
          curMinH = Math.max(150, Math.min(900, Math.round(startH + (ev.clientY - startY))));
          card.style.gridColumn = `span ${curCols}`;
          card.style.minHeight = `${curMinH}px`;
          hud.textContent = `${curCols}/12 • ${curMinH}px`;
        };

        const onUp = ev => {
          if (ev.pointerId !== pid) return;
          grip.removeEventListener('pointermove', onMove);
          grip.removeEventListener('pointerup', onUp);
          grip.removeEventListener('pointercancel', onUp);
          card.classList.remove('ws-resizing-block');
          if (hud) hud.remove();
          blk.cols = curCols;
          blk.size = curCols <= 4 ? '1x1' : (curCols <= 6 ? '2x1' : (curCols <= 9 ? '2x2' : 'full'));
          blk.minH = curMinH;
          saveWorkspaceData();
          const szBtn = card.querySelector('.ws-size-btn');
          if (szBtn) szBtn.textContent = `📐 ${getWsBlockSizeLabel(blk)}`;
        };

        grip.addEventListener('pointermove', onMove);
        grip.addEventListener('pointerup', onUp);
        grip.addEventListener('pointercancel', onUp);
      });
    }
  });
}

function buildWsCardOpenTag(blk, extraStyle = '') {
  const cols = getBlockCols(blk);
  const minHStyle = Number(blk.minH) > 120 ? `min-height:${Math.round(blk.minH)}px;` : '';
  return `<div class="ws-block-card" data-block-id="${blk.id}" style="grid-column:span ${cols}; ${minHStyle} ${extraStyle}">`;
}

function buildWsCardFooter() {
  return `<div class="ws-resize-grip" title="Köşeden sürükleyerek boyutlandır (çift tık: yüksekliği sıfırla)"></div></div>`;
}

function buildWsHeader(sp, blk, titleHtml, extraBtns = '') {
  const sizeLbl = getWsBlockSizeLabel(blk);
  return `
    <div class="ws-block-head">
      <div class="ws-block-title-wrap">
        <span class="ws-drag-handle" title="Bloğu sürükleyip yerini değiştir">⋮⋮</span>
        <div class="ws-block-title">${titleHtml}</div>
      </div>
      <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap;">
        ${extraBtns}
        <button type="button" class="btn btn-sm ws-size-btn" onclick="cycleWsBlockSize('${sp.id}','${blk.id}')" title="Hızlı genişlik değiştir (veya sağ alt köşeden sürükle)">📐 ${sizeLbl}</button>
        <button type="button" class="btn btn-icon btn-danger" style="width:28px;height:28px;min-height:28px;" onclick="deleteWsBlock('${sp.id}','${blk.id}')" title="Bloğu sil">✕</button>
      </div>
    </div>
  `;
}

function renderSingleWsBlock(sp, blk) {
  const normType = blk.type === 'pdf_shelf' ? 'ai_study' : (blk.type === 'roadmap' ? 'curriculum' : blk.type);

  // 1) AI İLE ÇALIŞ & PDF / FOTOĞRAF KAYNAKLARI (Birleştirilmiş blok!)
  if (normType === 'ai_study') {
    const files = Array.isArray(blk.files) ? blk.files : [];
    const showBank = !!blk.includeBank;
    const bankBooks = showBank && typeof pdfBooksCache !== 'undefined' && Array.isArray(pdfBooksCache) ? pdfBooksCache : [];

    const wsRows = files.map(f => `
      <div class="ws-check-item" style="justify-content:space-between; flex-wrap:wrap;">
        <div style="min-width:145px; flex:1;">
          <strong>📄 ${esc(f.name)}</strong>
          <div style="font-size:11.5px; color:var(--text-muted);">${esc(f.sizeText || '')}${f.note ? ' • ' + esc(f.note) : ''}</div>
        </div>
        <div style="display:flex; gap:5px; flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" onclick="openPdfReaderFromWorkspace('${f.id}','${esc(f.name).replace(/'/g, '')}')">📖 Oku & AI</button>
          <button type="button" class="btn btn-soft btn-sm" onclick="openPdfStraightTestFromWorkspace('${f.id}','${esc(f.name).replace(/'/g, '')}')">📝 Düz Test</button>
          <button type="button" class="btn btn-sm" onclick="openWsPdfFile('${f.id}')" title="Yeni sekmede aç">↗️</button>
          <button type="button" class="btn btn-danger btn-sm" onclick="deleteWsPdfFile('${sp.id}','${blk.id}','${f.id}')">🗑️</button>
        </div>
      </div>
    `).join('');

    const bankRows = bankBooks.map(b => `
      <div class="ws-check-item" style="justify-content:space-between; flex-wrap:wrap; border-left:3px solid var(--accent);">
        <div style="min-width:145px; flex:1;">
          <strong>📚 ${esc(b.title)}</strong>
          <div style="font-size:11.5px; color:var(--text-muted);">${esc(b.exam || '')} ${esc(b.subject || '')} • ${b.pageCount || '?'} sayfa • ${(b.toc || []).length} konu</div>
        </div>
        <div style="display:flex; gap:5px; flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" onclick="openPdfReaderFromBank('${b.id}')">📖 Oku & AI</button>
          <button type="button" class="btn btn-soft btn-sm" onclick="openPdfStraightTestFromBank('${b.id}')">📝 Konu/Sayfa Testi</button>
          <button type="button" class="btn btn-sm" onclick="openExamBuilderWithSource('pdf','${b.id}')">🎯 Deneme</button>
        </div>
      </div>
    `).join('');

    const emptyHtml = (!wsRows && !bankRows)
      ? `<div style="font-size:12.5px; color:var(--text-muted); text-align:center; padding:14px;">Henüz kaynak yok. <b>+ PDF</b> ile kitap/not yükle veya <b>🖼️ Fotoğraf</b> ile hemen AI çalışma stüdyosunu aç!</div>`
      : '';

    const extraBtns = `
      <input type="file" id="wsPdfUp_${blk.id}" accept="application/pdf,.pdf" style="display:none;" onchange="uploadWsPdfFile(event,'${sp.id}','${blk.id}')">
      <input type="file" id="wsPhotoUp_${blk.id}" accept="image/*" multiple style="display:none;" onchange="openPdfReaderFromLocalFile(event)">
      <button type="button" class="btn btn-primary btn-sm" onclick="document.getElementById('wsPdfUp_${blk.id}').click()">+ PDF</button>
      <button type="button" class="btn btn-soft btn-sm" onclick="document.getElementById('wsPhotoUp_${blk.id}').click()">🖼️ Fotoğraf & AI</button>
      <button type="button" class="btn btn-sm" onclick="toggleWsAiStudyBank('${sp.id}','${blk.id}')" title="PDF Kaynaklarım kütüphanesini bağla/gizle">${showBank ? '📚 Kütüphane Açık' : '📚 Kütüphane Bağla'}</button>
      ${showBank ? `<button type="button" class="btn btn-sm" onclick="openPdfBankModal()" title="PDF Kaynaklarım yöneticisi">⚙️</button>` : ''}
    `;

    return `
      ${buildWsCardOpenTag(blk)}
      ${buildWsHeader(sp, blk, `📖 ${esc(blk.title)} <span class="badge">${files.length + bankBooks.length} kaynak</span>`, extraBtns)}
      <div class="ws-check-list">${wsRows}${bankRows}${emptyHtml}</div>
      ${buildWsCardFooter()}
    `;
  }

  // 2) SAYFAYA ÖZEL VEYA YKS GEÇMİŞ & ÇALIŞMA ANALİZİ
  if (normType === 'analytics') {
    const isYks = blk.scope === 'yks';
    const logs = isYks
      ? (Array.isArray(state?.logs) ? state.logs : [])
      : (Array.isArray(blk.logs) ? blk.logs : []);

    const todayStr = typeof toLocalDateStr === 'function' ? toLocalDateStr(new Date()) : new Date().toISOString().slice(0, 10);
    const todayMins = logs.filter(l => l.dateStr === todayStr).reduce((s, l) => s + (Number(l.minutes) || 0), 0);

    const last7 = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const ds = typeof toLocalDateStr === 'function' ? toLocalDateStr(d) : d.toISOString().slice(0, 10);
      const sum = logs.filter(l => l.dateStr === ds).reduce((s, l) => s + (Number(l.minutes) || 0), 0);
      const lbl = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'][d.getDay()];
      last7.push({ ds, lbl, sum });
    }
    const weekMins = last7.reduce((s, x) => s + x.sum, 0);
    const maxDay = Math.max(30, ...last7.map(x => x.sum));

    const barsHtml = last7.map(d => {
      const hPct = Math.max(6, Math.round((d.sum / maxDay) * 100));
      return `
        <div class="ws-mini-bar-col" title="${d.ds}: ${d.sum} dk">
          <div class="ws-mini-bar-val">${d.sum > 0 ? d.sum : ''}</div>
          <div class="ws-mini-bar-track"><div class="ws-mini-bar-fill" style="height:${hPct}%"></div></div>
          <div class="ws-mini-bar-lbl">${d.lbl}</div>
        </div>
      `;
    }).join('');

    const recentHtml = logs.slice(0, 6).map(l => `
      <div class="ws-check-item" style="justify-content:space-between;">
        <div style="min-width:0; flex:1;">
          <strong>${esc(l.title || 'Çalışma')}</strong>
          <div style="font-size:11px; color:var(--text-muted);">${esc(l.dateStr || '')} • ${Number(l.minutes) || 0} dk${l.note ? ' • ' + esc(l.note) : ''}</div>
        </div>
        ${!isYks ? `<button type="button" class="btn btn-icon" style="width:24px;height:24px;min-height:24px;" onclick="deleteWsAnalyticsLog('${sp.id}','${blk.id}','${l.id}')">✕</button>` : ''}
      </div>
    `).join('') || '<div style="font-size:12px; color:var(--text-muted); text-align:center; padding:8px;">Henüz kayıt yok. Süre ekle veya bu sayfadaki Pomodoro ile çalış!</div>';

    const extraBtns = isYks
      ? `<button type="button" class="btn btn-soft btn-sm" onclick="openManualLogModal()">+ Kayıt</button>
         <button type="button" class="btn btn-sm" onclick="switchTab('history')">📊 Tam Ekran</button>`
      : `<button type="button" class="btn btn-soft btn-sm" onclick="askAssistantAboutWsBlock('${sp.id}','${blk.id}')">💬 AI Analiz</button>`;

    return `
      ${buildWsCardOpenTag(blk)}
      ${buildWsHeader(sp, blk, `📊 ${esc(blk.title)}`, extraBtns)}
      <div class="ws-stat-mini-grid">
        <div class="ws-stat-mini"><div class="ws-stat-mini-val">${todayMins} dk</div><div class="ws-stat-mini-lbl">Bugün</div></div>
        <div class="ws-stat-mini"><div class="ws-stat-mini-val">${(weekMins / 60).toFixed(1)} sa</div><div class="ws-stat-mini-lbl">Son 7 Gün</div></div>
        <div class="ws-stat-mini"><div class="ws-stat-mini-val">${logs.length}</div><div class="ws-stat-mini-lbl">Oturum</div></div>
      </div>
      <div class="ws-mini-chart">${barsHtml}</div>
      ${!isYks ? `
        <form onsubmit="addWsAnalyticsLogForm(event,'${sp.id}','${blk.id}')" style="display:grid; grid-template-columns:1.4fr 78px auto; gap:6px; margin:10px 0 8px;">
          <input type="text" class="input" id="wsAnTitle_${blk.id}" placeholder="Ne çalıştın? (Örn: Reading)" style="padding:6px 9px; font-size:12.5px;" required>
          <input type="number" class="input" id="wsAnMin_${blk.id}" min="1" max="600" value="30" style="padding:6px 8px; font-size:12.5px;" title="Dakika" required>
          <button type="submit" class="btn btn-primary btn-sm">+ dk</button>
        </form>
      ` : ''}
      <div class="ws-check-list" style="max-height:175px; overflow-y:auto;">${recentHtml}</div>
      ${buildWsCardFooter()}
    `;
  }

  // 3) SAYFAYA ÖZEL VEYA YKS HATA DEFTERİ
  if (normType === 'mistakes') {
    const isYks = blk.scope === 'yks';
    if (isYks) {
      const arr = typeof mistakesCache !== 'undefined' && Array.isArray(mistakesCache) ? mistakesCache : [];
      const todo = arr.filter(m => !m.mastered).length;
      const done = arr.filter(m => m.mastered).length;
      const recent = arr.filter(m => !m.mastered).slice(0, 4).map(m => `
        <div class="ws-check-item" style="justify-content:space-between; cursor:pointer;" onclick="switchTab('mistakes'); openMistakeDetail('${m.id}');">
          <div style="min-width:0; flex:1;">
            <strong>${esc(m.subject)} — ${esc(m.topic)}</strong>
            <div style="font-size:11px; color:var(--text-muted);">${esc(m.exam)} • ${esc(m.difficulty || 'Orta')}${m.summary ? ' • ' + esc(m.summary) : ''}</div>
          </div>
          <span class="badge" style="color:var(--accent)">Aç →</span>
        </div>
      `).join('') || '<div style="font-size:12px; color:var(--text-muted); text-align:center; padding:8px;">Tekrar bekleyen hata yok veya Hata Defteri yükleniyor.</div>';

      const extraBtns = `
        <button type="button" class="btn btn-primary btn-sm" onclick="openMistakeFormModal()">+ Soru</button>
        <button type="button" class="btn btn-soft btn-sm" onclick="openExamBuilder()">📝 Deneme</button>
        <button type="button" class="btn btn-sm" onclick="openOpticHubModal('scan')">🎯 Optik</button>
        <button type="button" class="btn btn-sm" onclick="switchTab('mistakes')">📂 Tümü</button>
      `;

      return `
        ${buildWsCardOpenTag(blk)}
        ${buildWsHeader(sp, blk, `📕 ${esc(blk.title)}`, extraBtns)}
        <div class="ws-stat-mini-grid">
          <div class="ws-stat-mini"><div class="ws-stat-mini-val">${arr.length}</div><div class="ws-stat-mini-lbl">Toplam</div></div>
          <div class="ws-stat-mini"><div class="ws-stat-mini-val" style="color:var(--warning)">${todo}</div><div class="ws-stat-mini-lbl">Tekrar</div></div>
          <div class="ws-stat-mini"><div class="ws-stat-mini-val" style="color:var(--success)">${done}</div><div class="ws-stat-mini-lbl">Öğrenildi</div></div>
        </div>
        <div class="ws-check-list" style="margin-top:8px;">${recent}</div>
        ${buildWsCardFooter()}
      `;
    }

    // Sayfaya özel Hata Defteri (örn. İngilizce gramer hataları)
    const items = Array.isArray(blk.items) ? blk.items : [];
    const todoCnt = items.filter(x => !x.mastered).length;
    const rows = items.map(it => `
      <div class="ws-check-item ${it.mastered ? 'done' : ''}" style="align-items:flex-start; justify-content:space-between;">
        <div style="display:flex; gap:8px; align-items:flex-start; flex:1; min-width:0;">
          <input type="checkbox" ${it.mastered ? 'checked' : ''} onchange="toggleWsMistakeItem('${sp.id}','${blk.id}','${it.id}')" style="margin-top:3px; width:16px; height:16px; accent-color:var(--accent); cursor:pointer;">
          <div style="min-width:0; flex:1;">
            <strong class="ws-check-txt" onclick="toggleWsMistakeItem('${sp.id}','${blk.id}','${it.id}')">${esc(it.topic)}</strong>
            ${it.note ? `<div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">⚠️ ${esc(it.note)}</div>` : ''}
            ${it.answer ? `<div style="font-size:11.5px; color:var(--success); margin-top:2px;">✅ ${esc(it.answer)}</div>` : ''}
          </div>
        </div>
        <button type="button" class="btn btn-icon" style="width:24px;height:24px;min-height:24px;" onclick="deleteWsMistakeItem('${sp.id}','${blk.id}','${it.id}')">✕</button>
      </div>
    `).join('') || '<div style="font-size:12px; color:var(--text-muted); text-align:center; padding:10px;">Henüz hata kaydı yok. Aşağıdan ekle veya asistana kaydettir!</div>';

    return `
      ${buildWsCardOpenTag(blk)}
      ${buildWsHeader(sp, blk, `📕 ${esc(blk.title)} <span class="badge" style="color:var(--warning)">${todoCnt} tekrar</span>`, `<button type="button" class="btn btn-soft btn-sm" onclick="askAssistantAboutWsBlock('${sp.id}','${blk.id}')">💬 Tekrar Et</button>`)}
      <form onsubmit="addWsMistakeItemForm(event,'${sp.id}','${blk.id}')" style="display:grid; grid-template-columns:1fr 1fr auto; gap:6px; margin-bottom:9px;">
        <input type="text" class="input" id="wsMistTop_${blk.id}" placeholder="Hata / Konu (Örn: Present Perfect)" style="padding:6px 9px; font-size:12.5px;" required>
        <input type="text" class="input" id="wsMistNote_${blk.id}" placeholder="Doğrusu / Püf noktası" style="padding:6px 9px; font-size:12.5px;">
        <button type="submit" class="btn btn-primary btn-sm">+ Ekle</button>
      </form>
      <div class="ws-check-list" style="max-height:240px; overflow-y:auto;">${rows}</div>
      ${buildWsCardFooter()}
    `;
  }

  // 4) MÜFREDAT & YOL HARİTASI (YKS Müfredat veya Sayfaya Özel Aşamalı Yol Haritası)
  if (normType === 'curriculum') {
    if (blk.scope === 'yks' && typeof currData !== 'undefined' && Array.isArray(currData?.subjects)) {
      let tot = 0, done = 0;
      const rows = currData.subjects.map(s => {
        const resList = Array.isArray(s.resources) ? s.resources : [];
        let sTot = 0, sDone = 0;
        (s.topics || []).forEach(t => {
          sTot++;
          tot++;
          const dArr = Array.isArray(t.doneResources) ? t.doneResources : [];
          if (dArr.length > 0 && (resList.length === 0 || dArr.length >= Math.min(1, resList.length))) {
            sDone++;
            done++;
          }
        });
        const pct = sTot > 0 ? Math.round((sDone / sTot) * 100) : 0;
        return `
          <div class="ws-curr-row" onclick="switchTab('curriculum')" title="Müfredatı açmak için tıkla">
            <div style="display:flex; justify-content:space-between; font-size:12.5px; font-weight:700; margin-bottom:4px;">
              <span>${esc(s.name)}</span>
              <span style="color:var(--accent)">%${pct} (${sDone}/${sTot})</span>
            </div>
            <div class="curr-mini-track" style="height:6px;"><div class="curr-mini-fill" style="width:${pct}%"></div></div>
          </div>
        `;
      }).join('');
      const allPct = tot > 0 ? Math.round((done / tot) * 100) : 0;

      return `
        ${buildWsCardOpenTag(blk)}
        ${buildWsHeader(sp, blk, `📚 ${esc(blk.title)} <span class="badge" style="color:var(--accent)">%${allPct} (${done}/${tot})</span>`, `
          <button type="button" class="btn btn-soft btn-sm" onclick="switchTab('curriculum')">📚 Tam Müfredatı Aç</button>
          <button type="button" class="btn btn-sm" onclick="askAssistantAboutCurriculum()">💬 AI Analiz</button>
        `)}
        <div class="ws-curr-grid">${rows}</div>
        ${buildWsCardFooter()}
      `;
    }

    const phases = Array.isArray(blk.phases) ? blk.phases : [];
    let totItems = 0, doneItems = 0;
    phases.forEach(ph => (ph.items || []).forEach(it => { totItems++; if (it.done) doneItems++; }));
    const pct = totItems > 0 ? Math.round((doneItems / totItems) * 100) : 0;

    const phasesHtml = phases.map(ph => {
      const pItems = Array.isArray(ph.items) ? ph.items : [];
      const pDone = pItems.filter(x => x.done).length;
      const itemsHtml = pItems.map(it => `
        <div class="ws-check-item ${it.done ? 'done' : ''}">
          <input type="checkbox" ${it.done ? 'checked' : ''} onchange="toggleWsRoadmapItem('${sp.id}','${blk.id}','${ph.id}','${it.id}')" style="width:16px;height:16px;accent-color:var(--accent);cursor:pointer;">
          <span class="ws-check-txt" onclick="toggleWsRoadmapItem('${sp.id}','${blk.id}','${ph.id}','${it.id}')">${esc(it.text)}</span>
          <button type="button" class="btn btn-icon" style="width:24px;height:24px;min-height:24px;" onclick="deleteWsRoadmapItem('${sp.id}','${blk.id}','${ph.id}','${it.id}')">✕</button>
        </div>
      `).join('');

      return `
        <div class="ws-phase-card ${ph.collapsed ? 'collapsed' : ''}">
          <button type="button" class="ws-phase-head" onclick="toggleWsRoadmapPhase('${sp.id}','${blk.id}','${ph.id}')">
            <span>${ph.collapsed ? '▸' : '▾'} ${esc(ph.title)}</span>
            <span class="badge" style="color:var(--accent)">${pDone}/${pItems.length}</span>
          </button>
          <div class="ws-phase-body">
            ${itemsHtml}
            <form class="ws-inline-form" style="margin-bottom:0; margin-top:4px;" onsubmit="addWsRoadmapItemForm(event,'${sp.id}','${blk.id}','${ph.id}')">
              <input type="text" class="input" id="wsRmInp_${ph.id}" placeholder="Bu aşamaya konu/hedef ekle..." style="padding:6px 9px; font-size:12.5px;" required>
              <button type="submit" class="btn btn-soft btn-sm">+</button>
            </form>
          </div>
        </div>
      `;
    }).join('') || '<div style="font-size:12.5px; color:var(--text-muted); text-align:center; padding:12px;">Henüz aşama yok. "+ Aşama" ile ekle veya asistana oluşturttur.</div>';

    return `
      ${buildWsCardOpenTag(blk)}
      ${buildWsHeader(sp, blk, `🗺️ ${esc(blk.title)} <span class="badge" style="color:var(--accent)">%${pct} (${doneItems}/${totItems})</span>`, `<button type="button" class="btn btn-sm btn-soft" onclick="addWsRoadmapPhasePrompt('${sp.id}','${blk.id}')">+ Aşama</button>`)}
      <div class="curr-mini-track" style="margin-bottom:11px; height:8px;"><div class="curr-mini-fill" style="width:${pct}%"></div></div>
      ${phasesHtml}
      ${buildWsCardFooter()}
    `;
  }

  // 5) KELİME KUTUSU & FLASHCARDS (DuoCards SM-2 SRS)
  if (normType === 'vocab_box' || normType === 'flashcards') {
    const isVocab = normType === 'vocab_box' && blk.cardMode !== 'general';
    const cards = Array.isArray(blk.cards) ? blk.cards : [];
    const st = typeof getSrsDeckStats === 'function' ? getSrsDeckStats(cards) : { total: cards.length, due: 0, fresh: cards.length, mastered: 0 };
    const rows = cards.slice(0, 24).map(c => `
      <div class="ws-check-item" style="justify-content:space-between; flex-wrap:wrap;">
        <div style="min-width:140px; flex:1;">
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <strong>${esc(c.front)}</strong>
            <span style="color:var(--text-muted);">→ ${esc(c.back)}</span>
            <span class="badge" style="font-size:10px;">📦 ${c.box || 0}/5</span>
          </div>
          ${c.example ? `<div style="font-size:11px; color:var(--text-muted); margin-top:2px; font-style:italic;">"${esc(c.example)}"</div>` : ''}
        </div>
        <div style="display:flex; gap:4px; align-items:center;">
          ${isVocab ? `<button type="button" class="btn btn-icon" style="width:26px;height:26px;min-height:26px;" onclick="speakSrsText('${esc(c.front).replace(/'/g, '')}','${esc(c.lang || 'en-US')}')" title="Telaffuz dinle">🔊</button>` : ''}
          <button type="button" class="btn btn-icon" style="width:26px;height:26px;min-height:26px;" onclick="deleteWsSrsCard('${sp.id}','${blk.id}','${c.id}')">✕</button>
        </div>
      </div>
    `).join('') || `<div style="font-size:12.5px; color:var(--text-muted); text-align:center; padding:12px;">Henüz ${isVocab ? 'kelime' : 'kart'} eklenmedi. Aşağıdan ekle veya AI ile otomatik üret!</div>`;

    const extraBtns = `
      <button type="button" class="btn btn-primary btn-sm" onclick="openSrsStudyModal('${sp.id}','${blk.id}','cards')">🎮 Kart Çalış</button>
      <button type="button" class="btn btn-soft btn-sm" onclick="openSrsStudyModal('${sp.id}','${blk.id}','story')">📖 Hikaye</button>
      <button type="button" class="btn btn-sm" onclick="openSrsStudyModal('${sp.id}','${blk.id}','quiz')">✍️ Soru</button>
      <button type="button" class="btn btn-sm" onclick="aiPopulateSrsBlock('${sp.id}','${blk.id}')" title="AI ile yeni kartlar üret">✨ AI Üret</button>
    `;

    return `
      ${buildWsCardOpenTag(blk)}
      ${buildWsHeader(sp, blk, `${isVocab ? '🔤' : '🃏'} ${esc(blk.title)} <span class="badge" style="color:var(--accent)">${st.total} kart</span>${st.due > 0 ? ` <span class="badge" style="color:var(--warning)">⏰ ${st.due}</span>` : ''}`, extraBtns)}
      <form onsubmit="addWsSrsCardForm(event,'${sp.id}','${blk.id}')" style="display:grid; grid-template-columns:1fr 1fr 1fr auto; gap:6px; margin-bottom:10px;">
        <input type="text" class="input" id="wsCardF_${blk.id}" placeholder="${isVocab ? 'Kelime (Örn: resilient)' : 'Ön Yüz / Soru'}" style="padding:7px 9px; font-size:12.5px;" required>
        <input type="text" class="input" id="wsCardB_${blk.id}" placeholder="${isVocab ? 'Anlamı (Örn: dayanıklı)' : 'Arka Yüz / Cevap'}" style="padding:7px 9px; font-size:12.5px;" required>
        <input type="text" class="input" id="wsCardE_${blk.id}" placeholder="${isVocab ? 'Örnek cümle' : 'Püf noktası'}" style="padding:7px 9px; font-size:12.5px;">
        <button type="submit" class="btn btn-primary btn-sm">+ Ekle</button>
      </form>
      <div class="ws-check-list" style="max-height:240px; overflow-y:auto;">${rows}</div>
      ${buildWsCardFooter()}
    `;
  }

  // 6) KANBAN GÖREV PANOSU (YENİ!)
  if (normType === 'kanban') {
    const colsDef = [
      { key: 'todo', label: '📌 Yapılacak', color: 'var(--text-muted)' },
      { key: 'doing', label: '⚡ Sürüyor', color: 'var(--accent)' },
      { key: 'done', label: '✅ Bitti', color: 'var(--success)' }
    ];
    const items = Array.isArray(blk.items) ? blk.items : [];
    const colsHtml = colsDef.map((c, cIdx) => {
      const colCards = items.filter(x => (x.col || 'todo') === c.key);
      return `
        <div class="ws-kanban-col">
          <div class="ws-kanban-col-head" style="color:${c.color}">
            <span>${c.label}</span>
            <span class="badge">${colCards.length}</span>
          </div>
          <div class="ws-kanban-cards">
            ${colCards.map(it => `
              <div class="ws-kanban-card">
                <div style="font-size:12.5px; font-weight:700; line-height:1.35;">${esc(it.text)}</div>
                <div class="ws-kanban-card-acts">
                  ${cIdx > 0 ? `<button type="button" class="btn btn-icon" style="width:22px;height:22px;min-height:22px;font-size:11px;" onclick="moveWsKanbanItem('${sp.id}','${blk.id}','${it.id}',-1)" title="Sola taşı">←</button>` : ''}
                  ${cIdx < 2 ? `<button type="button" class="btn btn-icon" style="width:22px;height:22px;min-height:22px;font-size:11px;" onclick="moveWsKanbanItem('${sp.id}','${blk.id}','${it.id}',1)" title="Sağa taşı">→</button>` : ''}
                  <button type="button" class="btn btn-icon" style="width:22px;height:22px;min-height:22px;font-size:11px;margin-left:auto;" onclick="deleteWsKanbanItem('${sp.id}','${blk.id}','${it.id}')">✕</button>
                </div>
              </div>
            `).join('') || '<div style="font-size:11px; color:var(--text-muted); text-align:center; padding:8px 4px;">Boş</div>'}
          </div>
        </div>
      `;
    }).join('');

    return `
      ${buildWsCardOpenTag(blk)}
      ${buildWsHeader(sp, blk, `📋 ${esc(blk.title)} <span class="badge">${items.length} kart</span>`)}
      <form onsubmit="addWsKanbanItemForm(event,'${sp.id}','${blk.id}')" style="display:flex; gap:6px; margin-bottom:10px;">
        <input type="text" class="input" id="wsKbInp_${blk.id}" placeholder="Yeni Kanban kartı ekle..." style="padding:7px 10px; font-size:12.5px;" required>
        <button type="submit" class="btn btn-primary btn-sm">+ Ekle</button>
      </form>
      <div class="ws-kanban-grid">${colsHtml}</div>
      ${buildWsCardFooter()}
    `;
  }

  // 7) ÖZEL TABLO & NET / PUAN TAKİPÇİSİ (YENİ!)
  if (normType === 'table') {
    const columns = Array.isArray(blk.columns) && blk.columns.length > 0 ? blk.columns : ['Başlık', 'Değer / Net', 'Tarih'];
    const rows = Array.isArray(blk.rows) ? blk.rows : [];
    const headCols = columns.map(c => `<th>${esc(c)}</th>`).join('') + '<th style="width:32px;"></th>';
    const bodyRows = rows.map(r => {
      const cells = Array.isArray(r.cells) ? r.cells : [];
      return `
        <tr>
          ${columns.map((_, ci) => `<td>${esc(cells[ci] || '')}</td>`).join('')}
          <td><button type="button" class="btn btn-icon" style="width:22px;height:22px;min-height:22px;" onclick="deleteWsTableRow('${sp.id}','${blk.id}','${r.id}')">✕</button></td>
        </tr>
      `;
    }).join('') || `<tr><td colspan="${columns.length + 1}" style="text-align:center; color:var(--text-muted); padding:10px;">Henüz satır yok.</td></tr>`;

    return `
      ${buildWsCardOpenTag(blk)}
      ${buildWsHeader(sp, blk, `📑 ${esc(blk.title)} <span class="badge">${rows.length} satır</span>`, `<button type="button" class="btn btn-sm" onclick="editWsTableColumns('${sp.id}','${blk.id}')" title="Sütun başlıklarını düzenle">✎ Sütunlar</button>`)}
      <form onsubmit="addWsTableRowForm(event,'${sp.id}','${blk.id}')" style="display:grid; grid-template-columns:repeat(${columns.length}, 1fr) auto; gap:5px; margin-bottom:9px;">
        ${columns.map((c, ci) => `<input type="text" class="input" id="wsTblC_${blk.id}_${ci}" placeholder="${esc(c)}" style="padding:6px 8px; font-size:12px;" ${ci === 0 ? 'required' : ''}>`).join('')}
        <button type="submit" class="btn btn-primary btn-sm">+</button>
      </form>
      <div style="overflow-x:auto;">
        <table class="ws-mini-table">
          <thead><tr>${headCols}</tr></thead>
          <tbody>${bodyRows}</tbody>
        </table>
      </div>
      ${buildWsCardFooter()}
    `;
  }

  // 8) YAPILACAKLAR LİSTESİ
  if (normType === 'checklist') {
    const items = Array.isArray(blk.items) ? blk.items : [];
    const doneCnt = items.filter(x => x.done).length;
    const rows = items.map(it => `
      <div class="ws-check-item ${it.done ? 'done' : ''}">
        <input type="checkbox" ${it.done ? 'checked' : ''} onchange="toggleWsCheckItem('${sp.id}','${blk.id}','${it.id}')" style="width:16px;height:16px;accent-color:var(--accent);cursor:pointer;">
        <span class="ws-check-txt" onclick="toggleWsCheckItem('${sp.id}','${blk.id}','${it.id}')">${esc(it.text)}</span>
        <button type="button" class="btn btn-icon" style="width:26px;height:26px;min-height:26px;" onclick="deleteWsCheckItem('${sp.id}','${blk.id}','${it.id}')">✕</button>
      </div>
    `).join('') || '<div style="font-size:12.5px; color:var(--text-muted); text-align:center; padding:10px;">Henüz madde yok.</div>';

    return `
      ${buildWsCardOpenTag(blk)}
      ${buildWsHeader(sp, blk, `✅ ${esc(blk.title)}`)}
      <form class="ws-inline-form" onsubmit="addWsCheckItemForm(event,'${sp.id}','${blk.id}')">
        <input type="text" class="input" id="wsChkInp_${blk.id}" placeholder="Yeni madde ekle..." required>
        <button type="submit" class="btn btn-primary btn-sm">Ekle</button>
      </form>
      <div class="ws-check-list">${rows}</div>
      ${doneCnt > 0 ? `<div style="margin-top:9px; text-align:right;"><button type="button" class="btn btn-sm" onclick="clearDoneWsCheckItems('${sp.id}','${blk.id}')">🧹 Tamamlananları Temizle (${doneCnt})</button></div>` : ''}
      ${buildWsCardFooter()}
    `;
  }

  // 9) MİNİ ODAK & POMODORO (+ ORTAM SESİ + SAYFA ANALİZİNE OTOMATİK KAYIT)
  if (normType === 'pomodoro') {
    const mins = Math.max(1, Number(blk.minutes) || 25);
    const st = wsPomoTimers[blk.id] || { running: false, secLeft: mins * 60, totalSec: mins * 60, iv: null };
    wsPomoTimers[blk.id] = st;
    const mm = String(Math.floor(st.secLeft / 60)).padStart(2, '0');
    const ss = String(st.secLeft % 60).padStart(2, '0');
    const amb = typeof currentAmbient !== 'undefined' ? currentAmbient : 'off';

    return `
      ${buildWsCardOpenTag(blk)}
      ${buildWsHeader(sp, blk, `⏱️ ${esc(blk.title)}`)}
      <div style="text-align:center; padding:4px 0;">
        <div id="wsPomoDisp_${blk.id}" style="font-size:34px; font-weight:900; color:var(--accent); font-variant-numeric:tabular-nums;">${mm}:${ss}</div>
        <div style="display:flex; justify-content:center; gap:5px; margin:7px 0 9px; flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" onclick="setWsPomoPreset('${sp.id}','${blk.id}',15)">15dk</button>
          <button type="button" class="btn btn-sm" onclick="setWsPomoPreset('${sp.id}','${blk.id}',25)">25dk</button>
          <button type="button" class="btn btn-sm" onclick="setWsPomoPreset('${sp.id}','${blk.id}',40)">40dk</button>
          <button type="button" class="btn btn-sm" onclick="setWsPomoPreset('${sp.id}','${blk.id}',50)">50dk</button>
        </div>
        <div style="display:flex; justify-content:center; gap:7px; flex-wrap:wrap; margin-bottom:8px;">
          <button type="button" class="btn btn-primary btn-sm" id="wsPomoBtn_${blk.id}" onclick="toggleWsPomo('${sp.id}','${blk.id}')">${st.running ? '⏸️ Duraklat' : '▶ Başlat'}</button>
          <button type="button" class="btn btn-sm" onclick="resetWsPomo('${sp.id}','${blk.id}')">↺ Sıfırla</button>
        </div>
        <div style="display:flex; justify-content:center; gap:5px; flex-wrap:wrap;">
          <button type="button" class="btn btn-sm ${amb === 'rain' ? 'btn-soft' : ''}" onclick="if(typeof toggleAmbient==='function'){toggleAmbient('rain'); renderActiveWorkspace();}">🌧️ Yağmur</button>
          <button type="button" class="btn btn-sm ${amb === 'brown' ? 'btn-soft' : ''}" onclick="if(typeof toggleAmbient==='function'){toggleAmbient('brown'); renderActiveWorkspace();}">☕ Kafe</button>
          <button type="button" class="btn btn-sm ${amb === 'wind' ? 'btn-soft' : ''}" onclick="if(typeof toggleAmbient==='function'){toggleAmbient('wind'); renderActiveWorkspace();}">🍃 Rüzgar</button>
        </div>
      </div>
      ${buildWsCardFooter()}
    `;
  }

  // 10) HAFTALIK ALIŞKANLIK ZİNCİRİ
  if (normType === 'habit') {
    const days = Array.isArray(blk.days) && blk.days.length === 7 ? blk.days : [false, false, false, false, false, false, false];
    const doneCnt = days.filter(Boolean).length;
    const labels = typeof DAYS_SHORT !== 'undefined' ? DAYS_SHORT : ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
    return `
      ${buildWsCardOpenTag(blk)}
      ${buildWsHeader(sp, blk, `🔥 ${esc(blk.title)} <span class="badge" style="color:var(--accent)">${doneCnt}/7</span>`)}
      <div class="ws-habit-row">
        ${labels.map((lb, idx) => `
          <button type="button" class="ws-habit-dot ${days[idx] ? 'done' : ''}" onclick="toggleWsHabitDay('${sp.id}','${blk.id}',${idx})">
            <span>${lb}</span>
            <b>${days[idx] ? '✓' : '○'}</b>
          </button>
        `).join('')}
      </div>
      ${buildWsCardFooter()}
    `;
  }

  // 11) GERİ SAYIM
  if (normType === 'countdown') {
    const targetDate = blk.targetDate || '2027-06-19';
    const diff = Math.ceil((new Date(targetDate + 'T09:00:00') - new Date()) / (1000 * 60 * 60 * 24));
    const txt = diff > 0 ? `${diff} gün` : (diff === 0 ? 'Bugün!' : 'Geçti');
    return `
      ${buildWsCardOpenTag(blk)}
      ${buildWsHeader(sp, blk, `⏳ ${esc(blk.title)}`)}
      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
        <div>
          <div style="font-size:30px; font-weight:900; color:var(--accent); font-variant-numeric:tabular-nums;">⏳ ${txt}</div>
          <div style="font-size:12px; color:var(--text-muted);">Hedef: ${esc(targetDate.split('-').reverse().join('.'))}</div>
        </div>
        <input type="date" class="input" value="${esc(targetDate)}" style="width:auto; padding:6px 9px; font-size:12px;" onchange="updateWsCountdownDate('${sp.id}','${blk.id}',this.value)">
      </div>
      ${buildWsCardFooter()}
    `;
  }

  // 12) HIZLI LİNKLER
  if (normType === 'links') {
    const links = Array.isArray(blk.links) ? blk.links : [];
    const chips = links.map(l => `
      <div class="ws-check-item" style="justify-content:space-between;">
        <a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" style="flex:1; font-weight:700; color:var(--accent); text-decoration:none; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">🔗 ${esc(l.label || l.url)}</a>
        <button type="button" class="btn btn-icon" style="width:24px;height:24px;min-height:24px;" onclick="deleteWsLink('${sp.id}','${blk.id}','${l.id}')">✕</button>
      </div>
    `).join('') || '<div style="font-size:12px; color:var(--text-muted); text-align:center; padding:8px;">Henüz link yok.</div>';

    return `
      ${buildWsCardOpenTag(blk)}
      ${buildWsHeader(sp, blk, `🔗 ${esc(blk.title)}`)}
      <form onsubmit="addWsLinkForm(event,'${sp.id}','${blk.id}')" style="display:grid; grid-template-columns:1fr 1.2fr auto; gap:6px; margin-bottom:9px;">
        <input type="text" class="input" id="wsLinkLbl_${blk.id}" placeholder="Adı (Örn: Cambridge)" style="padding:6px 9px; font-size:12.5px;" required>
        <input type="url" class="input" id="wsLinkUrl_${blk.id}" placeholder="https://..." style="padding:6px 9px; font-size:12.5px;" required>
        <button type="submit" class="btn btn-soft btn-sm">+</button>
      </form>
      <div class="ws-check-list">${chips}</div>
      ${buildWsCardFooter()}
    `;
  }

  // 13) MOTİVASYON / HEDEF KARTI (geriye dönük uyumlu)
  if (normType === 'quote') {
    return `
      ${buildWsCardOpenTag(blk, 'background:linear-gradient(135deg, var(--accent-soft), var(--bg-surface));')}
      ${buildWsHeader(sp, blk, `✨ ${esc(blk.title)}`)}
      <textarea class="textarea" rows="3" placeholder="Günlük hedefin, mottan veya hatırlatman..." style="background:transparent; border:1px dashed var(--border); font-weight:700; font-size:14px;" oninput="updateWsQuoteText('${sp.id}','${blk.id}',this.value)">${esc(blk.text || '')}</textarea>
      ${buildWsCardFooter()}
    `;
  }

  // 14) NOTLAR, PANO & HIZLI ZİHİN HARİTASI / GÖRSEL
  if (normType === 'notes') {
    const notes = Array.isArray(blk.notes) ? blk.notes : [];
    const listHtml = notes.map(n => `
      <div class="ws-note-card">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <strong style="font-size:13px;">${esc(n.title || 'Not')}</strong>
          <button type="button" class="btn btn-icon" style="width:24px;height:24px;min-height:24px;" onclick="deleteWsNote('${sp.id}','${blk.id}','${n.id}')">✕</button>
        </div>
        <div class="ws-note-body">${esc(n.body)}</div>
      </div>
    `).join('') || '<div style="font-size:12.5px; color:var(--text-muted); text-align:center; padding:10px;">Henüz not yok.</div>';

    const extraBtns = `
      <button type="button" class="btn btn-soft btn-sm" onclick="toggleChat(true); sendQuickChat('${esc(sp.title).replace(/'/g, '')} sayfam için bir zihin haritası çıkarıp not defterime kaydeder misin?')" title="AI Zihin Haritası çıkar">🧠 Harita</button>
    `;

    return `
      ${buildWsCardOpenTag(blk)}
      ${buildWsHeader(sp, blk, `📝 ${esc(blk.title)}`, extraBtns)}
      <form onsubmit="addWsNoteForm(event,'${sp.id}','${blk.id}')" style="display:flex; flex-direction:column; gap:6px; margin-bottom:10px;">
        <input type="text" class="input" id="wsNoteTitle_${blk.id}" placeholder="Başlık (isteğe bağlı)">
        <textarea class="input" id="wsNoteBody_${blk.id}" rows="2" placeholder="Not, kelime, deyim veya özet yaz..." required></textarea>
        <button type="submit" class="btn btn-soft btn-sm" style="align-self:flex-end;">+ Not Kaydet</button>
      </form>
      ${listHtml}
      ${buildWsCardFooter()}
    `;
  }

  // 15) HEDEF SAYACI
  if (normType === 'tracker') {
    const cur = Number(blk.current) || 0;
    const tgt = Math.max(1, Number(blk.target) || 100);
    const pct = Math.min(100, Math.round((cur / tgt) * 100));
    const unit = blk.unit || 'adet';

    return `
      ${buildWsCardOpenTag(blk)}
      ${buildWsHeader(sp, blk, `🎯 ${esc(blk.title)}`)}
      <div class="ws-tracker-box">
        <div style="display:flex; align-items:baseline; justify-content:space-between;">
          <span class="ws-tracker-num">${cur} <span style="font-size:14px; color:var(--text-muted); font-weight:700;">/ ${tgt} ${esc(unit)}</span></span>
          <span class="badge" style="color:var(--accent)">%${pct}</span>
        </div>
        <div class="curr-mini-track" style="height:9px;"><div class="curr-mini-fill" style="width:${pct}%"></div></div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" onclick="stepWsTracker('${sp.id}','${blk.id}',-1)">−1</button>
          <button type="button" class="btn btn-primary btn-sm" onclick="stepWsTracker('${sp.id}','${blk.id}',1)">+1</button>
          <button type="button" class="btn btn-soft btn-sm" onclick="stepWsTracker('${sp.id}','${blk.id}',5)">+5</button>
          <button type="button" class="btn btn-sm" onclick="stepWsTracker('${sp.id}','${blk.id}',10)">+10</button>
          <button type="button" class="btn btn-sm" style="margin-left:auto;" onclick="resetWsTracker('${sp.id}','${blk.id}')">Sıfırla</button>
        </div>
      </div>
      ${buildWsCardFooter()}
    `;
  }

  return '';
}

// =========================================================
// 4. ALAN & BLOK OLUŞTURMA / NORMALİZASYON / İŞLEMLER
// =========================================================
function openWsCreateModal() {
  document.getElementById('wsNewIcon').value = '📘';
  document.getElementById('wsNewTitle').value = '';
  document.getElementById('wsNewTemplate').value = 'study';
  document.getElementById('wsNewPinned').checked = true;
  openModal('wsCreateModal');
  setTimeout(() => document.getElementById('wsNewTitle').focus(), 80);
}

function normalizeWorkspaceBlock(raw = {}) {
  const validTypes = [
    'ai_study', 'pdf_shelf', 'analytics', 'mistakes', 'curriculum', 'roadmap',
    'vocab_box', 'flashcards', 'checklist', 'notes', 'tracker', 'pomodoro',
    'habit', 'countdown', 'links', 'quote', 'kanban', 'table'
  ];
  let rawType = String(raw.type || raw.blockType || raw.kind || 'checklist').trim().toLowerCase();
  if (rawType === 'pdf_shelf') rawType = 'ai_study';
  if (rawType === 'roadmap') rawType = 'curriculum';
  const type = validTypes.includes(rawType) ? rawType : 'checklist';

  const wideTypes = ['curriculum', 'ai_study', 'vocab_box', 'flashcards', 'kanban', 'table'];
  const defaultCols = wideTypes.includes(type) ? 12 : 6;
  let cols = Number(raw.cols);
  if (!Number.isFinite(cols) || cols < 4 || cols > 12) {
    cols = WS_SIZE_TO_COLS[raw.size] || defaultCols;
  }
  const size = cols <= 4 ? '1x1' : (cols <= 6 ? '2x1' : (cols <= 9 ? '2x2' : 'full'));

  const blk = {
    id: raw.id || ('blk_' + uid()),
    type,
    title: String(raw.title || 'Yeni Blok').trim(),
    cols,
    size
  };
  if (Number(raw.minH) > 120) blk.minH = Math.round(Number(raw.minH));

  if (type === 'checklist') {
    const srcItems = Array.isArray(raw.items) ? raw.items : [];
    blk.items = srcItems
      .map(x => typeof x === 'string'
        ? { id: 'ci_' + uid(), text: x.trim(), done: false }
        : { id: (x && x.id) || ('ci_' + uid()), text: String((x && (x.text || x.title)) || '').trim(), done: !!(x && x.done) })
      .filter(x => x.text);
  } else if (type === 'curriculum') {
    if (raw.scope === 'yks') blk.scope = 'yks';
    const srcPhases = Array.isArray(raw.phases) ? raw.phases : [];
    if (srcPhases.length > 0) {
      blk.phases = srcPhases.map((p, idx) => ({
        id: (p && p.id) || ('ph_' + uid()),
        title: String((p && p.title) || `${idx + 1}. Aşama`).trim(),
        collapsed: !!(p && p.collapsed),
        items: (Array.isArray(p && p.items) ? p.items : [])
          .map(it => typeof it === 'string'
            ? { id: 'ri_' + uid(), text: it.trim(), done: false }
            : { id: (it && it.id) || ('ri_' + uid()), text: String((it && (it.text || it.title)) || '').trim(), done: !!(it && it.done) })
          .filter(it => it.text)
      }));
    } else if (Array.isArray(raw.items) && raw.items.length > 0) {
      blk.phases = [{
        id: 'ph_' + uid(),
        title: String(raw.phase || '1. Aşama').trim(),
        collapsed: false,
        items: raw.items
          .map(it => typeof it === 'string'
            ? { id: 'ri_' + uid(), text: it.trim(), done: false }
            : { id: (it && it.id) || ('ri_' + uid()), text: String((it && (it.text || it.title)) || '').trim(), done: !!(it && it.done) })
          .filter(it => it.text)
      }];
    } else {
      blk.phases = blk.scope === 'yks' ? [] : [{ id: 'ph_' + uid(), title: '1. Aşama', collapsed: false, items: [] }];
    }
  } else if (type === 'ai_study') {
    blk.files = Array.isArray(raw.files) ? raw.files : [];
    blk.includeBank = !!raw.includeBank;
  } else if (type === 'analytics') {
    if (raw.scope === 'yks') blk.scope = 'yks';
    blk.logs = Array.isArray(raw.logs) ? raw.logs : [];
  } else if (type === 'mistakes') {
    if (raw.scope === 'yks') blk.scope = 'yks';
    blk.items = (Array.isArray(raw.items) ? raw.items : []).map(it => ({
      id: (it && it.id) || ('wm_' + uid()),
      topic: String((it && it.topic) || '').trim(),
      note: String((it && it.note) || '').trim(),
      answer: String((it && it.answer) || '').trim(),
      mastered: !!(it && it.mastered)
    })).filter(it => it.topic);
  } else if (type === 'kanban') {
    blk.items = (Array.isArray(raw.items) ? raw.items : []).map(it => typeof it === 'string'
      ? { id: 'kb_' + uid(), text: it.trim(), col: 'todo' }
      : { id: (it && it.id) || ('kb_' + uid()), text: String((it && it.text) || '').trim(), col: ['todo', 'doing', 'done'].includes(it && it.col) ? it.col : 'todo' }
    ).filter(it => it.text);
  } else if (type === 'table') {
    blk.columns = Array.isArray(raw.columns) && raw.columns.length > 0
      ? raw.columns.map(c => String(c || '').trim()).filter(Boolean)
      : ['Başlık', 'Değer / Net', 'Tarih'];
    blk.rows = (Array.isArray(raw.rows) ? raw.rows : []).map(r => ({
      id: (r && r.id) || ('tr_' + uid()),
      cells: Array.isArray(r && r.cells) ? r.cells.map(v => String(v || '')) : (Array.isArray(r) ? r.map(v => String(v || '')) : [])
    }));
  } else if (type === 'notes') {
    const srcNotes = Array.isArray(raw.notes) ? raw.notes : [];
    blk.notes = srcNotes
      .map(n => typeof n === 'string'
        ? { id: 'wn_' + uid(), title: 'Not', body: n.trim(), at: Date.now() }
        : { id: (n && n.id) || ('wn_' + uid()), title: String((n && n.title) || 'Not').trim(), body: String((n && (n.body || n.text || n.content)) || '').trim(), at: (n && n.at) || Date.now() })
      .filter(n => n.body);
  } else if (type === 'tracker') {
    blk.current = Math.max(0, Number(raw.current) || 0);
    blk.target = Math.max(1, Number(raw.target) || 100);
    blk.unit = String(raw.unit || 'adet').trim() || 'adet';
  } else if (type === 'vocab_box' || type === 'flashcards') {
    blk.cardMode = type === 'flashcards' ? 'general' : (raw.cardMode || 'vocab');
    const srcCards = Array.isArray(raw.cards) ? raw.cards : (Array.isArray(raw.words) ? raw.words : []);
    blk.cards = srcCards
      .map(c => typeof normalizeSrsCard === 'function' ? normalizeSrsCard(c) : c)
      .filter(Boolean);
  } else if (type === 'pomodoro') {
    blk.minutes = Math.max(1, Number(raw.minutes) || 25);
  } else if (type === 'habit') {
    blk.days = Array.isArray(raw.days) && raw.days.length === 7 ? raw.days.map(Boolean) : [false, false, false, false, false, false, false];
  } else if (type === 'countdown') {
    blk.targetDate = /^\d{4}-\d{2}-\d{2}$/.test(String(raw.targetDate || '')) ? raw.targetDate : '2027-06-19';
  } else if (type === 'links') {
    blk.links = (Array.isArray(raw.links) ? raw.links : []).map(l => ({
      id: (l && l.id) || ('lnk_' + uid()),
      label: String((l && l.label) || (l && l.url) || '').trim(),
      url: String((l && l.url) || '').trim()
    })).filter(l => l.url);
  } else if (type === 'quote') {
    blk.text = String(raw.text || 'Her gün küçük bir adım, büyük sonuçlar getirir! ✨').trim();
  }
  return blk;
}

function createWorkspaceObject({ icon = '🧩', title = 'Yeni Alan', subtitle = '', pinned = false, isFolder = false, parentId = '', template = 'checklist', blocks = null }) {
  const id = (isFolder ? 'fld_' : 'ws_') + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5);
  let initBlocks = [];

  if (isFolder) {
    initBlocks = [];
  } else if (Array.isArray(blocks)) {
    initBlocks = blocks.map(b => normalizeWorkspaceBlock(b));
  } else if (template === 'checklist') {
    initBlocks = [normalizeWorkspaceBlock({ type: 'checklist', title: title, items: [] })];
  } else if (template === 'language') {
    initBlocks = [
      normalizeWorkspaceBlock({ type: 'analytics', title: `${title} Çalışma Analizi`, cols: 6 }),
      normalizeWorkspaceBlock({ type: 'pomodoro', title: 'Dil Odak Sayacı', minutes: 25, cols: 6 }),
      normalizeWorkspaceBlock({ type: 'vocab_box', title: 'Kelime Kutum (DuoCards SRS)', cards: [], cols: 12 }),
      normalizeWorkspaceBlock({ type: 'mistakes', title: 'Gramer & Hata Defteri', items: [], cols: 6 }),
      normalizeWorkspaceBlock({ type: 'habit', title: 'Günlük Pratik Zinciri', cols: 6 }),
      normalizeWorkspaceBlock({ type: 'curriculum', title: 'Dil Yol Haritası', phases: [{ title: '1. Aşama — Temel', collapsed: false, items: [] }], cols: 12 }),
      normalizeWorkspaceBlock({ type: 'ai_study', title: 'AI ile Çalış & Kitaplarım (PDF/Foto)', files: [], cols: 12 })
    ];
  } else if (template === 'study') {
    initBlocks = [
      normalizeWorkspaceBlock({ type: 'analytics', title: `${title} Analiz & Geçmiş`, cols: 6 }),
      normalizeWorkspaceBlock({ type: 'mistakes', title: `${title} Hata Defteri`, cols: 6 }),
      normalizeWorkspaceBlock({ type: 'curriculum', title: 'Müfredat & Yol Haritası', phases: [{ title: '1. Aşama — Başlangıç', collapsed: false, items: [] }], cols: 12 }),
      normalizeWorkspaceBlock({ type: 'ai_study', title: 'AI ile Çalış & PDF Kaynaklar', files: [], cols: 12 })
    ];
  } else if (template === 'notes') {
    initBlocks = [normalizeWorkspaceBlock({ type: 'notes', title: 'Notlarım', notes: [], cols: 12 })];
  }

  const sp = {
    id,
    icon: String(icon || (isFolder ? '📁' : '🧩')).trim(),
    title: String(title || 'Yeni Alan').trim(),
    subtitle: String(subtitle || 'Kişisel çalışma ve düzenleme alanı').trim(),
    pinned: !!pinned,
    isFolder: !!isFolder,
    parentId: String(parentId || ''),
    collapsed: false,
    blocks: initBlocks
  };
  wsData.spaces.push(sp);
  saveWorkspaceData();
  renderWorkspaceSidebar();
  return sp;
}

function saveNewWorkspaceForm(e) {
  e.preventDefault();
  const icon = document.getElementById('wsNewIcon').value.trim() || '📘';
  const title = document.getElementById('wsNewTitle').value.trim();
  const template = document.getElementById('wsNewTemplate').value;
  const pinned = !!document.getElementById('wsNewPinned').checked;
  if (!title) return;

  const isFolder = template === 'folder';
  const sp = createWorkspaceObject({ icon: isFolder ? '📁' : icon, title, pinned: isFolder ? true : pinned, isFolder, template });
  if (!sp.pinned) {
    wsUiPrefs.subOpen = true;
    saveWsUiPrefs();
  }
  closeModal('wsCreateModal');
  if (!isFolder) openWorkspace(sp.id);
  showToast(`"${title}" ${isFolder ? 'klasörü' : 'alanı'} oluşturuldu! ✨`);
}

function toggleWorkspacePinById(spaceId) {
  const sp = wsData.spaces.find(s => s.id === spaceId);
  if (!sp) return;
  sp.pinned = !sp.pinned;
  if (!sp.pinned) sp.parentId = '';
  saveWorkspaceData();
  renderWorkspaceSidebar();
  if (activeWorkspaceId === spaceId) renderActiveWorkspace();
  showToast(sp.pinned ? `"${sp.title}" ana menüye sabitlendi 📌` : `"${sp.title}" Diğer Alanlar altına gizlendi 📂`);
}

function toggleActiveWorkspacePin() {
  if (activeWorkspaceId) toggleWorkspacePinById(activeWorkspaceId);
}

async function deleteActiveWorkspace() {
  const sp = wsData.spaces.find(s => s.id === activeWorkspaceId);
  if (!sp) return;
  if (!confirm(`"${sp.title}" alanı ve içindeki tüm bloklar silinsin mi?`)) return;

  for (const blk of (sp.blocks || [])) {
    if ((blk.type === 'pdf_shelf' || blk.type === 'ai_study') && Array.isArray(blk.files)) {
      for (const f of blk.files) {
        try { await wsPdfDelete(f.id); } catch (e) {}
      }
    }
  }
  // Çocuklarını üst seviyeye taşı
  wsData.spaces.forEach(s => { if (s.parentId === sp.id) s.parentId = ''; });
  if (wsUiPrefs.builtinParents) {
    Object.keys(wsUiPrefs.builtinParents).forEach(k => {
      if (wsUiPrefs.builtinParents[k] === sp.id) wsUiPrefs.builtinParents[k] = '';
    });
    saveWsUiPrefs();
  }

  wsData.spaces = wsData.spaces.filter(s => s.id !== sp.id);
  activeWorkspaceId = null;
  saveWorkspaceData();
  renderWorkspaceSidebar();
  switchTab('program');
  showToast(`"${sp.title}" silindi.`);
}

function openWsAddBlockModal() {
  document.getElementById('wsBlockTypeInput').value = 'ai_study';
  document.getElementById('wsBlockTitleInput').value = '';
  document.getElementById('wsBlockTargetInput').value = '100';
  document.getElementById('wsBlockUnitInput').value = 'adet';
  onWsBlockTypeChange();
  openModal('wsAddBlockModal');
}

function onWsBlockTypeChange() {
  const type = document.getElementById('wsBlockTypeInput')?.value;
  const tf = document.getElementById('wsTrackerFields');
  if (tf) tf.style.display = type === 'tracker' ? 'grid' : 'none';
}

function addBlockToWorkspace(spaceId, opts = {}) {
  const sp = wsData.spaces.find(s => s.id === spaceId);
  if (!sp) return null;
  if (!Array.isArray(sp.blocks)) sp.blocks = [];

  const blk = normalizeWorkspaceBlock(opts);
  sp.blocks.push(blk);
  saveWorkspaceData();
  if (activeWorkspaceId === spaceId) renderActiveWorkspace();
  return blk;
}

function saveNewWsBlockForm(e) {
  e.preventDefault();
  if (!activeWorkspaceId) return;
  const type = document.getElementById('wsBlockTypeInput').value;
  const title = document.getElementById('wsBlockTitleInput').value.trim();
  const target = Number(document.getElementById('wsBlockTargetInput').value) || 100;
  const unit = document.getElementById('wsBlockUnitInput').value.trim() || 'adet';
  const size = document.getElementById('wsBlockSizeInput')?.value || undefined;
  if (!title) return;
  addBlockToWorkspace(activeWorkspaceId, { type, title, target, unit, size });
  closeModal('wsAddBlockModal');
  showToast(`"${title}" bloğu eklendi! ✨`);
}

async function deleteWsBlock(spaceId, blockId) {
  const sp = wsData.spaces.find(s => s.id === spaceId);
  const blk = sp?.blocks?.find(b => b.id === blockId);
  if (!blk) return;
  if (!confirm(`"${blk.title}" bloğu silinsin mi?`)) return;
  if ((blk.type === 'pdf_shelf' || blk.type === 'ai_study') && Array.isArray(blk.files)) {
    for (const f of blk.files) {
      try { await wsPdfDelete(f.id); } catch (e) {}
    }
  }
  sp.blocks = sp.blocks.filter(b => b.id !== blockId);
  saveWorkspaceData();
  renderActiveWorkspace();
}

// --- Yeni Sayfa Bazlı Blok İşlemleri ---
function toggleWsAiStudyBank(spaceId, blockId) {
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk) return;
  blk.includeBank = !blk.includeBank;
  saveWorkspaceData();
  if (blk.includeBank && typeof ensurePdfBooksLoaded === 'function') {
    ensurePdfBooksLoaded().then(() => renderActiveWorkspace());
  } else {
    renderActiveWorkspace();
  }
}

function addWsAnalyticsLog(spaceId, blockId, { minutes, title, note = '' }) {
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk) return false;
  const mins = Math.max(1, Number(minutes) || 25);
  const ttl = String(title || 'Çalışma').trim();
  if (blk.scope === 'yks' && typeof addLogEntry === 'function') {
    addLogEntry('YKS', mins, ttl, 'Diğer', note);
    renderActiveWorkspace();
    return true;
  }
  if (!Array.isArray(blk.logs)) blk.logs = [];
  const dateStr = typeof toLocalDateStr === 'function' ? toLocalDateStr(new Date()) : new Date().toISOString().slice(0, 10);
  blk.logs.unshift({ id: 'wlog_' + uid(), dateStr, minutes: mins, title: ttl, note: String(note || '').trim(), at: Date.now() });
  saveWorkspaceData();
  if (activeWorkspaceId === spaceId) renderActiveWorkspace();
  return true;
}

function addWsAnalyticsLogForm(e, spaceId, blockId) {
  e.preventDefault();
  const tEl = document.getElementById('wsAnTitle_' + blockId);
  const mEl = document.getElementById('wsAnMin_' + blockId);
  if (!tEl || !mEl) return;
  addWsAnalyticsLog(spaceId, blockId, { title: tEl.value.trim(), minutes: Number(mEl.value) || 30 });
  showToast('Sayfa analizine çalışma süresi eklendi 📊');
}

function deleteWsAnalyticsLog(spaceId, blockId, logId) {
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk || !Array.isArray(blk.logs)) return;
  blk.logs = blk.logs.filter(l => l.id !== logId);
  saveWorkspaceData();
  renderActiveWorkspace();
}

function addWsMistakeItemForm(e, spaceId, blockId) {
  e.preventDefault();
  const tEl = document.getElementById('wsMistTop_' + blockId);
  const nEl = document.getElementById('wsMistNote_' + blockId);
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk || !tEl?.value.trim()) return;
  if (!Array.isArray(blk.items)) blk.items = [];
  blk.items.unshift({ id: 'wm_' + uid(), topic: tEl.value.trim(), note: '', answer: nEl?.value.trim() || '', mastered: false });
  saveWorkspaceData();
  renderActiveWorkspace();
}

function toggleWsMistakeItem(spaceId, blockId, itemId) {
  const it = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId)?.items?.find(x => x.id === itemId);
  if (!it) return;
  it.mastered = !it.mastered;
  saveWorkspaceData();
  renderActiveWorkspace();
}

function deleteWsMistakeItem(spaceId, blockId, itemId) {
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk || !Array.isArray(blk.items)) return;
  blk.items = blk.items.filter(x => x.id !== itemId);
  saveWorkspaceData();
  renderActiveWorkspace();
}

function addWsKanbanItemForm(e, spaceId, blockId) {
  e.preventDefault();
  const inp = document.getElementById('wsKbInp_' + blockId);
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk || !inp?.value.trim()) return;
  if (!Array.isArray(blk.items)) blk.items = [];
  blk.items.push({ id: 'kb_' + uid(), text: inp.value.trim(), col: 'todo' });
  saveWorkspaceData();
  renderActiveWorkspace();
}

function moveWsKanbanItem(spaceId, blockId, itemId, dir) {
  const order = ['todo', 'doing', 'done'];
  const it = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId)?.items?.find(x => x.id === itemId);
  if (!it) return;
  const idx = order.indexOf(it.col || 'todo');
  const next = Math.max(0, Math.min(2, idx + dir));
  it.col = order[next];
  saveWorkspaceData();
  renderActiveWorkspace();
}

function deleteWsKanbanItem(spaceId, blockId, itemId) {
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk || !Array.isArray(blk.items)) return;
  blk.items = blk.items.filter(x => x.id !== itemId);
  saveWorkspaceData();
  renderActiveWorkspace();
}

function addWsTableRowForm(e, spaceId, blockId) {
  e.preventDefault();
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk) return;
  const cols = Array.isArray(blk.columns) && blk.columns.length > 0 ? blk.columns : ['Başlık', 'Değer / Net', 'Tarih'];
  const cells = cols.map((_, ci) => document.getElementById(`wsTblC_${blockId}_${ci}`)?.value.trim() || '');
  if (!cells.some(Boolean)) return;
  if (!Array.isArray(blk.rows)) blk.rows = [];
  blk.rows.unshift({ id: 'tr_' + uid(), cells });
  saveWorkspaceData();
  renderActiveWorkspace();
}

function deleteWsTableRow(spaceId, blockId, rowId) {
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk || !Array.isArray(blk.rows)) return;
  blk.rows = blk.rows.filter(r => r.id !== rowId);
  saveWorkspaceData();
  renderActiveWorkspace();
}

function editWsTableColumns(spaceId, blockId) {
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk) return;
  const cur = (blk.columns || ['Başlık', 'Değer / Net', 'Tarih']).join(', ');
  const next = prompt('Sütun adlarını virgülle ayırarak yaz (en fazla 5 sütun):', cur);
  if (!next || !next.trim()) return;
  const arr = next.split(',').map(s => s.trim()).filter(Boolean).slice(0, 5);
  if (arr.length === 0) return;
  blk.columns = arr;
  saveWorkspaceData();
  renderActiveWorkspace();
}

function askAssistantAboutWsBlock(spaceId, blockId) {
  const sp = wsData.spaces.find(s => s.id === spaceId);
  const blk = sp?.blocks?.find(b => b.id === blockId);
  if (!sp || !blk) return;
  toggleChat(true);
  sendQuickChat(`"${sp.title}" sayfamın "${blk.title}" bloğundaki verilerimi inceleyip analiz eder ve güncel öneriler verir misin?`);
}

// --- Mevcut Blok İşlemleri ---
function addWsCheckItemForm(e, spaceId, blockId) {
  e.preventDefault();
  const inp = document.getElementById('wsChkInp_' + blockId);
  const txt = inp?.value.trim();
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk || !txt) return;
  if (!Array.isArray(blk.items)) blk.items = [];
  blk.items.push({ id: 'ci_' + uid(), text: txt, done: false });
  saveWorkspaceData();
  renderActiveWorkspace();
}

function toggleWsCheckItem(spaceId, blockId, itemId) {
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  const it = blk?.items?.find(x => x.id === itemId);
  if (!it) return;
  it.done = !it.done;
  saveWorkspaceData();
  renderActiveWorkspace();
}

function deleteWsCheckItem(spaceId, blockId, itemId) {
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk || !Array.isArray(blk.items)) return;
  blk.items = blk.items.filter(x => x.id !== itemId);
  saveWorkspaceData();
  renderActiveWorkspace();
}

function clearDoneWsCheckItems(spaceId, blockId) {
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk || !Array.isArray(blk.items)) return;
  blk.items = blk.items.filter(x => !x.done);
  saveWorkspaceData();
  renderActiveWorkspace();
}

function toggleWsRoadmapPhase(spaceId, blockId, phaseId) {
  const ph = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId)?.phases?.find(p => p.id === phaseId);
  if (!ph) return;
  ph.collapsed = !ph.collapsed;
  saveWorkspaceData();
  renderActiveWorkspace();
}

function addWsRoadmapPhasePrompt(spaceId, blockId) {
  const name = prompt('Yeni aşama adı (Örn: 2. Aşama — B2 Gramer & Okuma):');
  if (!name || !name.trim()) return;
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk) return;
  if (!Array.isArray(blk.phases)) blk.phases = [];
  blk.phases.push({ id: 'ph_' + uid(), title: name.trim(), collapsed: false, items: [] });
  saveWorkspaceData();
  renderActiveWorkspace();
}

function addWsRoadmapItemForm(e, spaceId, blockId, phaseId) {
  e.preventDefault();
  const inp = document.getElementById('wsRmInp_' + phaseId);
  const txt = inp?.value.trim();
  const ph = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId)?.phases?.find(p => p.id === phaseId);
  if (!ph || !txt) return;
  if (!Array.isArray(ph.items)) ph.items = [];
  ph.items.push({ id: 'ri_' + uid(), text: txt, done: false });
  saveWorkspaceData();
  renderActiveWorkspace();
}

function toggleWsRoadmapItem(spaceId, blockId, phaseId, itemId) {
  const ph = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId)?.phases?.find(p => p.id === phaseId);
  const it = ph?.items?.find(x => x.id === itemId);
  if (!it) return;
  it.done = !it.done;
  saveWorkspaceData();
  renderActiveWorkspace();
}

function deleteWsRoadmapItem(spaceId, blockId, phaseId, itemId) {
  const ph = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId)?.phases?.find(p => p.id === phaseId);
  if (!ph || !Array.isArray(ph.items)) return;
  ph.items = ph.items.filter(x => x.id !== itemId);
  saveWorkspaceData();
  renderActiveWorkspace();
}

async function uploadWsPdfFile(event, spaceId, blockId) {
  const file = event.target.files && event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk) return;

  try {
    const fileId = 'wspdf_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5);
    await wsPdfPut({ id: fileId, name: file.name, blob: file, addedAt: Date.now() });
    if (!Array.isArray(blk.files)) blk.files = [];
    const mb = file.size / (1024 * 1024);
    const sizeText = mb < 1 ? `${Math.round(file.size / 1024)} KB` : `${mb.toFixed(1)} MB`;
    blk.files.push({ id: fileId, name: file.name.replace(/\.pdf$/i, ''), sizeText, note: '' });
    saveWorkspaceData();
    renderActiveWorkspace();
    showToast(`"${file.name}" kaynak rafına eklendi! 📚`);
  } catch (err) {
    showToast('PDF kaydedilemedi: ' + err.message);
  }
}

async function openWsPdfFile(fileId) {
  try {
    const rec = await wsPdfGet(fileId);
    if (!rec || !rec.blob) { showToast('PDF dosyası bulunamadı.'); return; }
    const url = URL.createObjectURL(rec.blob);
    window.open(url, '_blank');
  } catch (err) {
    showToast('PDF açılamadı.');
  }
}

async function deleteWsPdfFile(spaceId, blockId, fileId) {
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk || !Array.isArray(blk.files)) return;
  if (!confirm('Bu PDF kaynak rafından silinsin mi?')) return;
  try { await wsPdfDelete(fileId); } catch (e) {}
  blk.files = blk.files.filter(f => f.id !== fileId);
  saveWorkspaceData();
  renderActiveWorkspace();
}

function addWsNoteForm(e, spaceId, blockId) {
  e.preventDefault();
  const tEl = document.getElementById('wsNoteTitle_' + blockId);
  const bEl = document.getElementById('wsNoteBody_' + blockId);
  const body = bEl?.value.trim();
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk || !body) return;
  if (!Array.isArray(blk.notes)) blk.notes = [];
  blk.notes.unshift({ id: 'wn_' + uid(), title: (tEl?.value.trim() || 'Not'), body, at: Date.now() });
  saveWorkspaceData();
  renderActiveWorkspace();
}

function deleteWsNote(spaceId, blockId, noteId) {
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk || !Array.isArray(blk.notes)) return;
  blk.notes = blk.notes.filter(n => n.id !== noteId);
  saveWorkspaceData();
  renderActiveWorkspace();
}

function stepWsTracker(spaceId, blockId, delta) {
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk) return;
  blk.current = Math.max(0, (Number(blk.current) || 0) + delta);
  saveWorkspaceData();
  renderActiveWorkspace();
}

function resetWsTracker(spaceId, blockId) {
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk) return;
  blk.current = 0;
  saveWorkspaceData();
  renderActiveWorkspace();
}

function addWsSrsCardForm(e, spaceId, blockId) {
  e.preventDefault();
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  const f = document.getElementById('wsCardF_' + blockId)?.value.trim();
  const b = document.getElementById('wsCardB_' + blockId)?.value.trim();
  const ex = document.getElementById('wsCardE_' + blockId)?.value.trim() || '';
  if (!blk || !f) return;
  if (!Array.isArray(blk.cards)) blk.cards = [];
  const card = typeof createSrsCard === 'function' ? createSrsCard({ front: f, back: b, example: ex }) : { id: 'crd_' + uid(), front: f, back: b, example: ex, box: 0 };
  blk.cards.unshift(card);
  saveWorkspaceData();
  renderActiveWorkspace();
}

function deleteWsSrsCard(spaceId, blockId, cardId) {
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk || !Array.isArray(blk.cards)) return;
  blk.cards = blk.cards.filter(c => c.id !== cardId);
  saveWorkspaceData();
  renderActiveWorkspace();
}

function setWsPomoPreset(spaceId, blockId, mins) {
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk) return;
  blk.minutes = mins;
  const st = wsPomoTimers[blockId];
  if (st && st.iv) clearInterval(st.iv);
  wsPomoTimers[blockId] = { running: false, secLeft: mins * 60, totalSec: mins * 60, iv: null };
  saveWorkspaceData();
  renderActiveWorkspace();
}

function toggleWsPomo(spaceId, blockId) {
  const sp = wsData.spaces.find(s => s.id === spaceId);
  const blk = sp?.blocks?.find(b => b.id === blockId);
  if (!blk) return;
  const st = wsPomoTimers[blockId] || { running: false, secLeft: (blk.minutes || 25) * 60, totalSec: (blk.minutes || 25) * 60, iv: null };
  wsPomoTimers[blockId] = st;

  if (st.running) {
    st.running = false;
    clearInterval(st.iv);
    st.iv = null;
  } else {
    st.running = true;
    st.iv = setInterval(() => {
      st.secLeft = Math.max(0, st.secLeft - 1);
      const disp = document.getElementById('wsPomoDisp_' + blockId);
      if (disp) {
        disp.textContent = `${String(Math.floor(st.secLeft / 60)).padStart(2, '0')}:${String(st.secLeft % 60).padStart(2, '0')}`;
      }
      if (st.secLeft <= 0) {
        clearInterval(st.iv);
        st.iv = null;
        st.running = false;
        const minsDone = Math.round(st.totalSec / 60);
        // Aynı sayfadaki sayfa-özel analytics bloğuna da otomatik kaydet!
        const anBlk = sp?.blocks?.find(b => b.type === 'analytics' && b.scope !== 'yks');
        if (anBlk) {
          addWsAnalyticsLog(spaceId, anBlk.id, { minutes: minsDone, title: blk.title || sp.title || 'Odak' });
        }
        if (typeof addLogEntry === 'function') addLogEntry('Mini Sayaç', minsDone, `${sp.title}: ${blk.title || 'Odak'}`, 'Diğer', '');
        showToast(`⏱️ "${blk.title}" tamamlandı (${minsDone} dk kaydedildi)! 🎉`);
        if (typeof reactCompanion === 'function') reactCompanion('excited', `"${blk.title}" sayacı bitti! Harika odaklandın 🎉`);
        renderActiveWorkspace();
      }
    }, 1000);
  }
  const btn = document.getElementById('wsPomoBtn_' + blockId);
  if (btn) btn.textContent = st.running ? '⏸️ Duraklat' : '▶ Başlat';
}

function resetWsPomo(spaceId, blockId) {
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk) return;
  setWsPomoPreset(spaceId, blockId, blk.minutes || 25);
}

function toggleWsHabitDay(spaceId, blockId, dayIdx) {
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk) return;
  if (!Array.isArray(blk.days) || blk.days.length !== 7) blk.days = [false, false, false, false, false, false, false];
  blk.days[dayIdx] = !blk.days[dayIdx];
  saveWorkspaceData();
  renderActiveWorkspace();
}

function updateWsCountdownDate(spaceId, blockId, val) {
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk || !val) return;
  blk.targetDate = val;
  saveWorkspaceData();
  renderActiveWorkspace();
}

function addWsLinkForm(e, spaceId, blockId) {
  e.preventDefault();
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  const label = document.getElementById('wsLinkLbl_' + blockId)?.value.trim();
  const url = document.getElementById('wsLinkUrl_' + blockId)?.value.trim();
  if (!blk || !url) return;
  if (!Array.isArray(blk.links)) blk.links = [];
  blk.links.push({ id: 'lnk_' + uid(), label: label || url, url });
  saveWorkspaceData();
  renderActiveWorkspace();
}

function deleteWsLink(spaceId, blockId, linkId) {
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk || !Array.isArray(blk.links)) return;
  blk.links = blk.links.filter(l => l.id !== linkId);
  saveWorkspaceData();
  renderActiveWorkspace();
}

function updateWsQuoteText(spaceId, blockId, val) {
  const blk = wsData.spaces.find(s => s.id === spaceId)?.blocks?.find(b => b.id === blockId);
  if (!blk) return;
  blk.text = String(val || '');
  saveWorkspaceData();
}

function askAssistantAboutActiveWorkspace() {
  const sp = wsData.spaces.find(s => s.id === activeWorkspaceId);
  if (!sp) return;
  toggleChat(true);
  sendQuickChat(`"${sp.title}" alanımı inceleyip eksiklerimi veya ekleyebileceğimiz yeni maddeleri önerir misin?`);
}

// =========================================================
// 4B. ASİSTAN İÇİN ÖZEL ALANLAR ÖZETİ (SABİTLİ + GİZLİ + SAYFA-ÖZEL ANALİZ/HATA/KANBAN/TABLO)
// =========================================================
function getWorkspacesPromptSummary() {
  if (!wsData || !Array.isArray(wsData.spaces)) return '';
  const liveLine = `Üst Canlı Saat & Hava Şeridi: ${wsUiPrefs.liveBar ? 'Açık' : 'Kapalı'} (Şehir: ${wsUiPrefs.city || 'Ankara'})`;
  if (wsData.spaces.length === 0) return `${liveLine}\nÖzel alan yok.`;

  const lines = [liveLine];
  for (const sp of wsData.spaces) {
    const pinLabel = sp.isFolder ? 'Klasör' : (sp.pinned ? 'Sabitli' : 'Diğer Alanlar/Gizli');
    const parentObj = sp.parentId ? wsData.spaces.find(p => p.id === sp.parentId) : null;
    const parentMark = parentObj ? `, Üst: ${parentObj.title}` : '';
    const activeMark = activeWorkspaceId === sp.id ? ', Şu an açık' : '';
    lines.push(`• ${sp.icon || '🧩'} "${sp.title}" [${pinLabel}${parentMark}${activeMark}]`);

    if (sp.isFolder) continue;
    const blocks = Array.isArray(sp.blocks) ? sp.blocks : [];
    if (blocks.length === 0) {
      lines.push('  (Blok yok)');
      continue;
    }

    for (const blk of blocks) {
      const t = blk.type === 'pdf_shelf' ? 'ai_study' : (blk.type === 'roadmap' ? 'curriculum' : blk.type);
      if (t === 'checklist') {
        const items = Array.isArray(blk.items) ? blk.items : [];
        const txt = items.length ? items.slice(0, 25).map(it => `${it.done ? '[OK]' : '[ ]'} ${it.text}`).join('; ') : 'boş';
        lines.push(`  - Liste "${blk.title}": ${txt}`);
      } else if (t === 'curriculum') {
        if (blk.scope === 'yks') {
          lines.push(`  - YKS Müfredat Bloğu "${blk.title}" (Canlı YKS müfredatına bağlı)`);
        } else {
          const phases = Array.isArray(blk.phases) ? blk.phases : [];
          let tot = 0, done = 0;
          phases.forEach(ph => (ph.items || []).forEach(it => { tot++; if (it.done) done++; }));
          const pct = tot > 0 ? Math.round((done / tot) * 100) : 0;
          const phDesc = phases.map(ph => `${ph.title}: [${(ph.items || []).slice(0, 15).map(it => `${it.done ? '[OK]' : '[ ]'} ${it.text}`).join(', ') || 'boş'}]`).join(' | ');
          lines.push(`  - Müfredat/Yol Haritası "${blk.title}" (%${pct}, ${done}/${tot}): ${phDesc || 'boş'}`);
        }
      } else if (t === 'analytics') {
        if (blk.scope === 'yks') {
          lines.push(`  - YKS Analiz Bloğu "${blk.title}" (Global çalışma geçmişine bağlı)`);
        } else {
          const logs = Array.isArray(blk.logs) ? blk.logs : [];
          const totalMin = logs.reduce((s, l) => s + (Number(l.minutes) || 0), 0);
          const recent = logs.slice(0, 6).map(l => `${l.dateStr} ${l.title}(${l.minutes}dk)`).join(', ');
          lines.push(`  - Sayfa Analizi "${blk.title}": Toplam ${totalMin} dk (${logs.length} oturum)${recent ? ' | Son: ' + recent : ''}`);
        }
      } else if (t === 'mistakes') {
        if (blk.scope === 'yks') {
          lines.push(`  - YKS Hata Defteri Bloğu "${blk.title}" (Hata Defterine bağlı)`);
        } else {
          const items = Array.isArray(blk.items) ? blk.items : [];
          const txt = items.slice(0, 15).map(it => `${it.mastered ? '[OK]' : '[!]'} ${it.topic}${it.answer ? ' -> ' + it.answer : ''}`).join('; ') || 'boş';
          lines.push(`  - Sayfa Hata Defteri "${blk.title}": ${txt}`);
        }
      } else if (t === 'ai_study') {
        const files = Array.isArray(blk.files) ? blk.files : [];
        const fTxt = files.slice(0, 15).map(f => f.name).join(', ') || 'boş';
        lines.push(`  - AI Çalışma & PDF "${blk.title}" (${files.length} PDF${blk.includeBank ? ' + Kütüphane' : ''}): ${fTxt}`);
      } else if (t === 'kanban') {
        const items = Array.isArray(blk.items) ? blk.items : [];
        const kTxt = items.slice(0, 20).map(it => `[${it.col}] ${it.text}`).join('; ') || 'boş';
        lines.push(`  - Kanban "${blk.title}": ${kTxt}`);
      } else if (t === 'table') {
        const cols = (blk.columns || []).join('/');
        const rTxt = (blk.rows || []).slice(0, 10).map(r => (r.cells || []).join(' | ')).join('; ') || 'boş';
        lines.push(`  - Tablo "${blk.title}" (${cols}): ${rTxt}`);
      } else if (t === 'notes') {
        const notes = Array.isArray(blk.notes) ? blk.notes : [];
        const nTxt = notes.slice(0, 12).map(n => `${n.title || 'Not'}: ${String(n.body || '').slice(0, 100)}`).join(' | ') || 'boş';
        lines.push(`  - Notlar "${blk.title}": ${nTxt}`);
      } else if (t === 'tracker') {
        const cur = Number(blk.current) || 0;
        const tgt = Math.max(1, Number(blk.target) || 100);
        lines.push(`  - Sayaç "${blk.title}": ${cur}/${tgt} ${blk.unit || 'adet'}`);
      } else if (t === 'vocab_box' || t === 'flashcards') {
        const cards = Array.isArray(blk.cards) ? blk.cards : [];
        const cTxt = cards.slice(0, 20).map(c => `${c.front}=${c.back}(Kutu ${c.box || 0})`).join('; ') || 'boş';
        lines.push(`  - ${t === 'vocab_box' ? 'Kelime Kutusu' : 'Flashcards'} "${blk.title}" (${cards.length}): ${cTxt}`);
      } else if (t === 'habit') {
        lines.push(`  - Alışkanlık "${blk.title}": ${(blk.days || []).filter(Boolean).length}/7 gün`);
      } else if (t === 'countdown') {
        lines.push(`  - Geri Sayım "${blk.title}": ${blk.targetDate || ''}`);
      } else if (t === 'links') {
        lines.push(`  - Linkler "${blk.title}": ${(blk.links || []).slice(0, 10).map(l => l.label).join(', ') || 'boş'}`);
      } else if (t === 'pomodoro') {
        lines.push(`  - Odak Sayacı "${blk.title}": ${blk.minutes || 25} dk`);
      }
    }
  }
  return lines.join('\n');
}

// =========================================================
// 5. OPSİYONEL CANLI SAAT & HAVA DURUMU
// =========================================================
function toggleLiveWidgetBar(show) {
  wsUiPrefs.liveBar = !!show;
  saveWsUiPrefs();
  const chk = document.getElementById('wsLiveBarToggleChk');
  if (chk) chk.checked = !!wsUiPrefs.liveBar;
  applyLiveWidgetBarState();
  renderWorkspaceSidebar();
}

function applyLiveWidgetBarState() {
  const bar = document.getElementById('liveWidgetBar');
  if (!bar) return;
  bar.classList.toggle('show', !!wsUiPrefs.liveBar);

  if (wsUiPrefs.liveBar) {
    updateLiveClock();
    if (!liveClockTimer) liveClockTimer = setInterval(updateLiveClock, 1000);
    fetchLiveWeather(wsUiPrefs.city);
  } else if (liveClockTimer) {
    clearInterval(liveClockTimer);
    liveClockTimer = null;
  }
}

function updateLiveClock() {
  const now = new Date();
  const tEl = document.getElementById('liveClockTime');
  const dEl = document.getElementById('liveClockDate');
  if (tEl) tEl.textContent = now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  if (dEl) dEl.textContent = now.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
}

function weatherCodeToText(code) {
  if (code === 0) return '☀️ Açık';
  if ([1, 2, 3].includes(code)) return '⛅ Parçalı Bulutlu';
  if ([45, 48].includes(code)) return '🌫️ Sisli';
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return '🌧️ Yağmurlu';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return '❄️ Karlı';
  if ([95, 96, 99].includes(code)) return '⛈️ Fırtınalı';
  return '🌤️ Hava';
}

async function fetchLiveWeather(cityName) {
  const el = document.getElementById('liveWeatherText');
  if (!el) return;
  if (!navigator.onLine) {
    el.textContent = `🌤️ ${cityName} (Çevrimdışı)`;
    return;
  }
  try {
    const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=tr&format=json`);
    const geo = await geoRes.json();
    const loc = geo?.results?.[0];
    if (!loc) { el.textContent = `📍 ${cityName} bulunamadı`; return; }

    const wRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,weather_code&timezone=auto`);
    const wData = await wRes.json();
    const cur = wData?.current;
    if (!cur) return;
    el.textContent = `${weatherCodeToText(cur.weather_code)} • ${Math.round(cur.temperature_2m)}°C (${loc.name})`;
  } catch (e) {
    el.textContent = `🌤️ ${cityName}`;
  }
}

function changeLiveWeatherCity() {
  const next = prompt('Hava durumu için şehir adı yaz:', wsUiPrefs.city || 'Ankara');
  if (!next || !next.trim()) return;
  wsUiPrefs.city = next.trim();
  saveWsUiPrefs();
  fetchLiveWeather(wsUiPrefs.city);
}

// =========================================================
// 6. HAFTALIK PROGRAM GÖREV GİZLE / GÖSTER (AKORDİYON)
// =========================================================
function enhanceProgramTaskCollapsible() {
  const progTab = document.getElementById('tab-program');
  if (!progTab) return;

  const taskContainer = progTab.querySelector('#dayTaskList, #taskList, .task-list, #programTaskList');
  if (!taskContainer) return;

  const card = taskContainer.closest('.card') || taskContainer.parentElement;
  if (!card) return;

  let head = card.querySelector('.day-header-row, .card-head, .section-head, .day-header');
  if (!head) {
    head = document.createElement('div');
    head.className = 'card-head';
    head.style.cssText = 'display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;';
    card.insertBefore(head, taskContainer);
  }

  let mountTarget = head;
  if (head.classList.contains('day-header-row')) {
    let actionsWrap = head.querySelector('.day-header-actions');
    if (!actionsWrap) {
      actionsWrap = document.createElement('div');
      actionsWrap.className = 'day-header-actions';
      const existingBtns = Array.from(head.children).filter(el => el.tagName === 'BUTTON');
      head.appendChild(actionsWrap);
      existingBtns.forEach(b => actionsWrap.appendChild(b));
    }
    mountTarget = actionsWrap;
  }

  let btn = card.querySelector('#progCollapseToggleBtn');
  if (!btn) {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'progCollapseToggleBtn';
    btn.className = 'prog-collapse-btn';
    btn.onclick = () => {
      wsUiPrefs.progCollapsed = !wsUiPrefs.progCollapsed;
      saveWsUiPrefs();
      applyProgramCollapseState();
    };
    mountTarget.insertBefore(btn, mountTarget.firstChild);
  }
  applyProgramCollapseState();
}

function applyProgramCollapseState() {
  const progTab = document.getElementById('tab-program');
  if (!progTab) return;
  const taskContainer = progTab.querySelector('#dayTaskList, #taskList, .task-list, #programTaskList');
  const btn = document.getElementById('progCollapseToggleBtn');
  if (!taskContainer || !btn) return;

  const isCollapsed = !!wsUiPrefs.progCollapsed;
  taskContainer.classList.toggle('prog-tasks-collapsed', isCollapsed);
  const count = taskContainer.querySelectorAll('.task-item').length;
  btn.textContent = isCollapsed ? `▸ Görevleri Göster (${count})` : '▾ Görevleri Gizle';
}

function initWorkspaceSystem() {
  if (typeof window.renderProgram === 'function' && !window.renderProgram._wsWrapped) {
    const origRenderProgram = window.renderProgram;
    window.renderProgram = function (...args) {
      const r = origRenderProgram.apply(this, args);
      enhanceProgramTaskCollapsible();
      return r;
    };
    window.renderProgram._wsWrapped = true;
  }

  if (typeof window.switchTab === 'function' && !window.switchTab._wsWrapped) {
    const origSwitchTab = window.switchTab;
    window.switchTab = function (tabId, ...args) {
      const r = origSwitchTab.apply(this, [tabId, ...args]);
      if (tabId === 'workspace') {
        if (!activeWorkspaceId && wsData.spaces.length > 0) {
          const firstPage = wsData.spaces.find(s => !s.isFolder);
          if (firstPage) activeWorkspaceId = firstPage.id;
        }
        if (activeWorkspaceId) {
          // YKS blokları varsa PDF ve Hata Defteri önbelleklerini tazele
          const sp = wsData.spaces.find(s => s.id === activeWorkspaceId);
          const needsBank = sp?.blocks?.some(b => b.includeBank);
          const needsMistakes = sp?.blocks?.some(b => b.type === 'mistakes' && b.scope === 'yks');
          renderActiveWorkspace();
          if (needsBank && typeof ensurePdfBooksLoaded === 'function') ensurePdfBooksLoaded().then(() => renderActiveWorkspace());
          if (needsMistakes && typeof ensureMistakesLoaded === 'function') ensureMistakesLoaded().then(() => renderActiveWorkspace());
        }
      }
      renderWorkspaceSidebar();
      if (tabId === 'program') enhanceProgramTaskCollapsible();
      return r;
    };
    window.switchTab._wsWrapped = true;
  }

  applySidebarCollapsedState();
  renderWorkspaceSidebar();
  applyLiveWidgetBarState();
  enhanceProgramTaskCollapsible();
}

setTimeout(initWorkspaceSystem, 0);
// === [BITIS: DINAMIK_ALANLAR_MODULU] ===
