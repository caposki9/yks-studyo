// =========================================================
// MODUL: workspace.js — Dinamik Özel Alanlar, Alt Sekme, Blok Motoru, Canlı Saat/Hava & Program Gizleme
// Unity karşılığı: DynamicWorkspaceManager
// =========================================================

// === [BASLA: DINAMIK_ALANLAR_MODULU] ===
const WS_STORAGE_KEY = 'yks_studyo_workspaces_v1';
const WS_UI_KEY = 'yks_studyo_ws_ui_v1';
const WS_PDF_DB_NAME = 'yks_studyo_ws_pdfs_v1';
const WS_PDF_STORE = 'pdfs';

let wsData = loadWorkspaceData();
let wsUiPrefs = loadWsUiPrefs();
let activeWorkspaceId = null;
let liveClockTimer = null;

function loadWsUiPrefs() {
  try {
    const raw = localStorage.getItem(WS_UI_KEY);
    const p = raw ? JSON.parse(raw) : {};
    return {
      subOpen: !!p.subOpen,
      liveBar: !!p.liveBar,
      city: String(p.city || 'Ankara').trim() || 'Ankara',
      progCollapsed: !!p.progCollapsed
    };
  } catch (e) {
    return { subOpen: false, liveBar: false, city: 'Ankara', progCollapsed: false };
  }
}

function saveWsUiPrefs() {
  try { localStorage.setItem(WS_UI_KEY, JSON.stringify(wsUiPrefs)); } catch (e) {}
}

function getDefaultWorkspaceData() {
  return {
    spaces: [
      {
        id: 'ws_todo',
        icon: '✅',
        title: 'Günlük To-Do',
        subtitle: 'Ders dışı hızlı günlük işler',
        pinned: false,
        blocks: [
          { id: 'blk_todo_1', type: 'checklist', title: 'Bugün Yapılacaklar', items: [] }
        ]
      },
      {
        id: 'ws_shop',
        icon: '🛒',
        title: 'Alışveriş Listesi',
        subtitle: 'Alınacaklar listesi (Asistana da ekletebilirsin)',
        pinned: false,
        blocks: [
          { id: 'blk_shop_1', type: 'checklist', title: 'Alınacaklar', items: [] }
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
    return parsed;
  } catch (e) {
    return getDefaultWorkspaceData();
  }
}

function saveWorkspaceData() {
  try {
    localStorage.setItem(WS_STORAGE_KEY, JSON.stringify(wsData));
  } catch (e) {
    showToast('Alanlar kaydedilirken depolama uyarısı oluştu.');
  }
}

// =========================================================
// 1. ÖZEL ALAN PDF DEPOSU (INDEXEDDB — SINIRSIZ BOYUT)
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
// 2. SOL MENÜ (SABİTLİ ALANLAR + AÇILIR/KAPANIR "DİĞER ALANLAR")
// =========================================================
function renderWorkspaceSidebar() {
  const mount = document.getElementById('sidebarWorkspacesMount');
  if (!mount) return;

  const pinned = wsData.spaces.filter(s => s.pinned);
  const hidden = wsData.spaces.filter(s => !s.pinned);
  const isWsTab = document.getElementById('tab-workspace')?.classList.contains('active');

  const pinnedHtml = pinned.map(s => {
    const active = isWsTab && activeWorkspaceId === s.id ? 'active' : '';
    return `
      <button type="button" class="nav-btn ${active}" onclick="openWorkspace('${s.id}')">
        <span class="nav-ico">${esc(s.icon || '🧩')}</span> ${esc(s.title)}
      </button>
    `;
  }).join('');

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

  mount.innerHTML = `
    <div class="ws-sidebar-divider"></div>
    ${pinnedHtml}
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
      <button type="button" class="ws-sub-btn ws-sub-add" onclick="openWsCreateModal()">
        <span>＋</span><span>Yeni Alan Oluştur</span>
      </button>
    </div>
  `;
}

function toggleWsSubMenu() {
  wsUiPrefs.subOpen = !wsUiPrefs.subOpen;
  saveWsUiPrefs();
  renderWorkspaceSidebar();
}

function openWorkspace(spaceId) {
  const sp = wsData.spaces.find(s => s.id === spaceId);
  if (!sp) return;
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
    listEl.innerHTML = wsData.spaces.map(s => `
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
// 3. AKTİF ALAN & 5 BLOK TÜRÜ RENDER MOTORU
// =========================================================
function renderActiveWorkspace() {
  const sp = wsData.spaces.find(s => s.id === activeWorkspaceId);
  const grid = document.getElementById('wsBlocksContainer');
  if (!sp || !grid) return;

  document.getElementById('wsPageTitle').textContent = `${sp.icon || '🧩'} ${sp.title}`;
  document.getElementById('wsPageSub').textContent = sp.subtitle || 'Kişisel çalışma ve düzenleme alanı';

  const pinBtn = document.getElementById('wsPinToggleBtn');
  if (pinBtn) {
    pinBtn.textContent = sp.pinned ? '📂 Diğer Alanlara Gizle' : '📌 Menüye Sabitle';
  }

  if (!Array.isArray(sp.blocks) || sp.blocks.length === 0) {
    grid.innerHTML = `
      <div class="card ws-wide" style="text-align:center; padding:34px 16px; color:var(--text-muted);">
        <div style="font-size:32px; margin-bottom:8px;">🧩</div>
        <strong style="color:var(--text-main);">Bu alan henüz boş</strong>
        <div style="font-size:13px; margin-top:5px;">Yukarıdan <b>"+ Blok Ekle"</b> ile yol haritası, PDF rafı, liste, not veya sayaç ekleyebilirsin.</div>
      </div>
    `;
    return;
  }

  grid.innerHTML = sp.blocks.map(blk => renderSingleWsBlock(sp, blk)).join('');
}

function renderSingleWsBlock(sp, blk) {
  const headHtml = `
    <div class="ws-block-head">
      <div class="ws-block-title">${esc(blk.title)}</div>
      <button type="button" class="btn btn-icon btn-danger" style="width:28px;height:28px;min-height:28px;" onclick="deleteWsBlock('${sp.id}','${blk.id}')" title="Bloğu sil">✕</button>
    </div>
  `;

  if (blk.type === 'checklist') {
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
      <div class="ws-block-card">
        ${headHtml}
        <form class="ws-inline-form" onsubmit="addWsCheckItemForm(event,'${sp.id}','${blk.id}')">
          <input type="text" class="input" id="wsChkInp_${blk.id}" placeholder="Yeni madde ekle..." required>
          <button type="submit" class="btn btn-primary btn-sm">Ekle</button>
        </form>
        <div class="ws-check-list">${rows}</div>
        ${doneCnt > 0 ? `<div style="margin-top:9px; text-align:right;"><button type="button" class="btn btn-sm" onclick="clearDoneWsCheckItems('${sp.id}','${blk.id}')">🧹 Tamamlananları Temizle (${doneCnt})</button></div>` : ''}
      </div>
    `;
  }

  if (blk.type === 'roadmap') {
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
    }).join('') || '<div style="font-size:12.5px; color:var(--text-muted); text-align:center; padding:12px;">Henüz aşama yok. Yukarıdan ilk aşamayı ekle.</div>';

    return `
      <div class="ws-block-card ws-wide">
        <div class="ws-block-head">
          <div class="ws-block-title">🗺️ ${esc(blk.title)} <span class="badge" style="color:var(--accent)">%${pct} (${doneItems}/${totItems})</span></div>
          <div style="display:flex; gap:6px;">
            <button type="button" class="btn btn-sm btn-soft" onclick="addWsRoadmapPhasePrompt('${sp.id}','${blk.id}')">+ Aşama Ekle</button>
            <button type="button" class="btn btn-icon btn-danger" style="width:28px;height:28px;min-height:28px;" onclick="deleteWsBlock('${sp.id}','${blk.id}')">✕</button>
          </div>
        </div>
        <div class="curr-mini-track" style="margin-bottom:11px; height:8px;">
          <div class="curr-mini-fill" style="width:${pct}%"></div>
        </div>
        ${phasesHtml}
      </div>
    `;
  }

  if (blk.type === 'pdf_shelf') {
    const files = Array.isArray(blk.files) ? blk.files : [];
    const rows = files.map(f => `
      <div class="ws-check-item" style="justify-content:space-between; flex-wrap:wrap;">
        <div style="min-width:150px; flex:1;">
          <strong>📄 ${esc(f.name)}</strong>
          <div style="font-size:11.5px; color:var(--text-muted);">${esc(f.sizeText || '')}${f.note ? ' • ' + esc(f.note) : ''}</div>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" onclick="openPdfReaderFromWorkspace('${f.id}','${esc(f.name).replace(/'/g, '')}')">📖 Oku & AI</button>
          <button type="button" class="btn btn-soft btn-sm" onclick="openWsPdfFile('${f.id}')" title="Yeni sekmede aç">↗️</button>
          <button type="button" class="btn btn-danger btn-sm" onclick="deleteWsPdfFile('${sp.id}','${blk.id}','${f.id}')">🗑️</button>
        </div>
      </div>
    `).join('') || '<div style="font-size:12.5px; color:var(--text-muted); text-align:center; padding:12px;">Henüz PDF yüklenmedi. Bu alana özel kitap/not PDF\'lerini buraya ekleyebilirsin.</div>';

    return `
      <div class="ws-block-card ws-wide">
        <div class="ws-block-head">
          <div class="ws-block-title">📚 ${esc(blk.title)} <span class="badge">${files.length} PDF</span></div>
          <div style="display:flex; gap:6px;">
            <input type="file" id="wsPdfUp_${blk.id}" accept="application/pdf,.pdf" style="display:none;" onchange="uploadWsPdfFile(event,'${sp.id}','${blk.id}')">
            <button type="button" class="btn btn-primary btn-sm" onclick="document.getElementById('wsPdfUp_${blk.id}').click()">+ PDF Yükle</button>
            <button type="button" class="btn btn-icon btn-danger" style="width:28px;height:28px;min-height:28px;" onclick="deleteWsBlock('${sp.id}','${blk.id}')">✕</button>
          </div>
        </div>
        <div class="ws-check-list">${rows}</div>
      </div>
    `;
  }

  if (blk.type === 'notes') {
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

    return `
      <div class="ws-block-card">
        ${headHtml}
        <form onsubmit="addWsNoteForm(event,'${sp.id}','${blk.id}')" style="display:flex; flex-direction:column; gap:6px; margin-bottom:10px;">
          <input type="text" class="input" id="wsNoteTitle_${blk.id}" placeholder="Başlık (isteğe bağlı)">
          <textarea class="input" id="wsNoteBody_${blk.id}" rows="2" placeholder="Not, kelime, deyim veya özet yaz..." required></textarea>
          <button type="submit" class="btn btn-soft btn-sm" style="align-self:flex-end;">+ Not Kaydet</button>
        </form>
        ${listHtml}
      </div>
    `;
  }

  if (blk.type === 'tracker') {
    const cur = Number(blk.current) || 0;
    const tgt = Math.max(1, Number(blk.target) || 100);
    const pct = Math.min(100, Math.round((cur / tgt) * 100));
    const unit = blk.unit || 'adet';

    return `
      <div class="ws-block-card">
        ${headHtml}
        <div class="ws-tracker-box">
          <div style="display:flex; align-items:baseline; justify-content:space-between;">
            <span class="ws-tracker-num">${cur} <span style="font-size:14px; color:var(--text-muted); font-weight:700;">/ ${tgt} ${esc(unit)}</span></span>
            <span class="badge" style="color:var(--accent)">%${pct}</span>
          </div>
          <div class="curr-mini-track" style="height:9px;">
            <div class="curr-mini-fill" style="width:${pct}%"></div>
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="btn btn-sm" onclick="stepWsTracker('${sp.id}','${blk.id}',-1)">−1</button>
            <button type="button" class="btn btn-primary btn-sm" onclick="stepWsTracker('${sp.id}','${blk.id}',1)">+1</button>
            <button type="button" class="btn btn-soft btn-sm" onclick="stepWsTracker('${sp.id}','${blk.id}',5)">+5</button>
            <button type="button" class="btn btn-sm" onclick="stepWsTracker('${sp.id}','${blk.id}',10)">+10</button>
            <button type="button" class="btn btn-sm" style="margin-left:auto;" onclick="resetWsTracker('${sp.id}','${blk.id}')">Sıfırla</button>
          </div>
        </div>
      </div>
    `;
  }

  return '';
}

// =========================================================
// 4. ALAN & BLOK İŞLEMLERİ
// =========================================================
function openWsCreateModal() {
  document.getElementById('wsNewIcon').value = '📘';
  document.getElementById('wsNewTitle').value = '';
  document.getElementById('wsNewTemplate').value = 'checklist';
  document.getElementById('wsNewPinned').checked = false;
  openModal('wsCreateModal');
  setTimeout(() => document.getElementById('wsNewTitle').focus(), 80);
}

function normalizeWorkspaceBlock(raw = {}) {
  const validTypes = ['checklist', 'roadmap', 'pdf_shelf', 'notes', 'tracker'];
  const rawType = String(raw.type || raw.blockType || raw.kind || 'checklist').trim().toLowerCase();
  const type = validTypes.includes(rawType) ? rawType : 'checklist';
  const blk = {
    id: raw.id || ('blk_' + uid()),
    type,
    title: String(raw.title || 'Yeni Blok').trim()
  };

  if (type === 'checklist') {
    const srcItems = Array.isArray(raw.items) ? raw.items : [];
    blk.items = srcItems
      .map(x => typeof x === 'string'
        ? { id: 'ci_' + uid(), text: x.trim(), done: false }
        : { id: (x && x.id) || ('ci_' + uid()), text: String((x && (x.text || x.title)) || '').trim(), done: !!(x && x.done) })
      .filter(x => x.text);
  } else if (type === 'roadmap') {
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
      blk.phases = [{ id: 'ph_' + uid(), title: '1. Aşama', collapsed: false, items: [] }];
    }
  } else if (type === 'pdf_shelf') {
    blk.files = Array.isArray(raw.files) ? raw.files : [];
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
  }
  return blk;
}

function createWorkspaceObject({ icon = '🧩', title = 'Yeni Alan', subtitle = '', pinned = false, template = 'checklist', blocks = null }) {
  const id = 'ws_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5);
  let initBlocks = [];

  if (Array.isArray(blocks)) {
    initBlocks = blocks.map(b => normalizeWorkspaceBlock(b));
  } else if (template === 'checklist') {
    initBlocks = [normalizeWorkspaceBlock({ type: 'checklist', title: title, items: [] })];
  } else if (template === 'study') {
    initBlocks = [
      normalizeWorkspaceBlock({ type: 'roadmap', title: 'Müfredat & Yol Haritası', phases: [{ title: '1. Aşama — Başlangıç', collapsed: false, items: [] }] }),
      normalizeWorkspaceBlock({ type: 'pdf_shelf', title: 'Kaynaklarım (PDF)', files: [] }),
      normalizeWorkspaceBlock({ type: 'notes', title: 'Notlar & Özetler', notes: [] })
    ];
  } else if (template === 'notes') {
    initBlocks = [normalizeWorkspaceBlock({ type: 'notes', title: 'Notlarım', notes: [] })];
  }

  const sp = {
    id,
    icon: String(icon || '🧩').trim(),
    title: String(title || 'Yeni Alan').trim(),
    subtitle: String(subtitle || 'Kişisel çalışma ve düzenleme alanı').trim(),
    pinned: !!pinned,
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

  const sp = createWorkspaceObject({ icon, title, pinned, template });
  if (!pinned) {
    wsUiPrefs.subOpen = true;
    saveWsUiPrefs();
  }
  closeModal('wsCreateModal');
  openWorkspace(sp.id);
  showToast(`"${title}" alanı oluşturuldu! ✨`);
}

function toggleWorkspacePinById(spaceId) {
  const sp = wsData.spaces.find(s => s.id === spaceId);
  if (!sp) return;
  sp.pinned = !sp.pinned;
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
    if (blk.type === 'pdf_shelf' && Array.isArray(blk.files)) {
      for (const f of blk.files) {
        try { await wsPdfDelete(f.id); } catch (e) {}
      }
    }
  }

  wsData.spaces = wsData.spaces.filter(s => s.id !== sp.id);
  activeWorkspaceId = null;
  saveWorkspaceData();
  renderWorkspaceSidebar();
  switchTab('program');
  showToast(`"${sp.title}" silindi.`);
}

function openWsAddBlockModal() {
  document.getElementById('wsBlockTypeInput').value = 'checklist';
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

function addBlockToWorkspace(spaceId, { type = 'checklist', title = 'Yeni Blok', target = 100, current = 0, unit = 'adet', items = [], phases = [], notes = [], phase = '' }) {
  const sp = wsData.spaces.find(s => s.id === spaceId);
  if (!sp) return null;
  if (!Array.isArray(sp.blocks)) sp.blocks = [];

  const blk = normalizeWorkspaceBlock({ type, title, target, current, unit, items, phases, notes, phase });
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
  if (!title) return;
  addBlockToWorkspace(activeWorkspaceId, { type, title, target, unit });
  closeModal('wsAddBlockModal');
  showToast(`"${title}" bloğu eklendi! ✨`);
}

async function deleteWsBlock(spaceId, blockId) {
  const sp = wsData.spaces.find(s => s.id === spaceId);
  const blk = sp?.blocks?.find(b => b.id === blockId);
  if (!blk) return;
  if (!confirm(`"${blk.title}" bloğu silinsin mi?`)) return;
  if (blk.type === 'pdf_shelf' && Array.isArray(blk.files)) {
    for (const f of blk.files) {
      try { await wsPdfDelete(f.id); } catch (e) {}
    }
  }
  sp.blocks = sp.blocks.filter(b => b.id !== blockId);
  saveWorkspaceData();
  renderActiveWorkspace();
}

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

function askAssistantAboutActiveWorkspace() {
  const sp = wsData.spaces.find(s => s.id === activeWorkspaceId);
  if (!sp) return;
  toggleChat(true);
  sendQuickChat(`"${sp.title}" alanımı inceleyip eksiklerimi veya ekleyebileceğimiz yeni maddeleri önerir misin?`);
}

// =========================================================
// 4B. ASİSTAN İÇİN ÖZEL ALANLAR ÖZETİ (SABİTLİ + GİZLİ)
// =========================================================
function getWorkspacesPromptSummary() {
  if (!wsData || !Array.isArray(wsData.spaces)) return '';
  const liveLine = `Üst Canlı Saat & Hava Şeridi: ${wsUiPrefs.liveBar ? 'Açık' : 'Kapalı'} (Şehir: ${wsUiPrefs.city || 'Ankara'})`;
  if (wsData.spaces.length === 0) {
    return `${liveLine}\nÖzel alan yok.`;
  }

  const lines = [liveLine];
  for (const sp of wsData.spaces) {
    const pinLabel = sp.pinned ? 'Sabitli' : 'Diğer Alanlar/Gizli';
    const activeMark = activeWorkspaceId === sp.id ? ', Şu an açık' : '';
    const subStr = sp.subtitle ? ` — ${sp.subtitle}` : '';
    lines.push(`• ${sp.icon || '🧩'} "${sp.title}" [${pinLabel}${activeMark}]${subStr}`);

    const blocks = Array.isArray(sp.blocks) ? sp.blocks : [];
    if (blocks.length === 0) {
      lines.push('  (Blok yok)');
      continue;
    }

    for (const blk of blocks) {
      if (blk.type === 'checklist') {
        const items = Array.isArray(blk.items) ? blk.items : [];
        const txt = items.length > 0
          ? items.slice(0, 30).map(it => `${it.done ? '[OK]' : '[ ]'} ${it.text}`).join('; ')
          : 'boş';
        lines.push(`  - Liste "${blk.title}": ${txt}`);
      } else if (blk.type === 'roadmap') {
        const phases = Array.isArray(blk.phases) ? blk.phases : [];
        let tot = 0, done = 0;
        phases.forEach(ph => (ph.items || []).forEach(it => { tot++; if (it.done) done++; }));
        const pct = tot > 0 ? Math.round((done / tot) * 100) : 0;
        const phDesc = phases.map(ph => {
          const pItems = Array.isArray(ph.items) ? ph.items : [];
          const itTxt = pItems.length > 0
            ? pItems.slice(0, 20).map(it => `${it.done ? '[OK]' : '[ ]'} ${it.text}`).join(', ')
            : 'boş';
          return `${ph.title}: [${itTxt}]`;
        }).join(' | ');
        lines.push(`  - Yol Haritası "${blk.title}" (%${pct}, ${done}/${tot}): ${phDesc || 'boş'}`);
      } else if (blk.type === 'pdf_shelf') {
        const files = Array.isArray(blk.files) ? blk.files : [];
        const fTxt = files.length > 0
          ? files.slice(0, 15).map(f => f.name).join(', ')
          : 'boş';
        lines.push(`  - PDF Rafı "${blk.title}" (${files.length}): ${fTxt}`);
      } else if (blk.type === 'notes') {
        const notes = Array.isArray(blk.notes) ? blk.notes : [];
        const nTxt = notes.length > 0
          ? notes.slice(0, 15).map(n => {
              const body = String(n.body || '').replace(/\s+/g, ' ').trim();
              const shortBody = body.length > 120 ? body.slice(0, 117) + '...' : body;
              return `${n.title || 'Not'}: ${shortBody}`;
            }).join(' | ')
          : 'boş';
        lines.push(`  - Notlar "${blk.title}": ${nTxt}`);
      } else if (blk.type === 'tracker') {
        const cur = Number(blk.current) || 0;
        const tgt = Math.max(1, Number(blk.target) || 100);
        const pct = Math.min(100, Math.round((cur / tgt) * 100));
        lines.push(`  - Sayaç "${blk.title}": ${cur}/${tgt} ${blk.unit || 'adet'} (%${pct})`);
      }
    }
  }
  return lines.join('\n');
}

// =========================================================
// 5. OPSİYONEL CANLI SAAT & HAVA DURUMU (OPEN-METEO — ÜCRETSİZ)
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
          activeWorkspaceId = wsData.spaces[0].id;
        }
        if (activeWorkspaceId) renderActiveWorkspace();
      }
      renderWorkspaceSidebar();
      if (tabId === 'program') enhanceProgramTaskCollapsible();
      return r;
    };
    window.switchTab._wsWrapped = true;
  }

  renderWorkspaceSidebar();
  applyLiveWidgetBarState();
  enhanceProgramTaskCollapsible();
}

setTimeout(initWorkspaceSystem, 0);
// === [BITIS: DINAMIK_ALANLAR_MODULU] ===
