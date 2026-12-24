// =========================================================
// MODUL: pdfreader.js — İnteraktif PDF & Fotoğraf Çalışma Stüdyosu
// (Kalem/Silgi + Kayıtlı Notlar + Konu Haritası + Canlı Hana & Model Seçici + Tam Yetkili Çok Sayfalı AI Eğitmen)
// Unity karşılığı: PdfPhotoStudyStudioController
// =========================================================

// === [BASLA: PDF_OKUYUCU_VE_AI_STUDYO] ===
const PR_DB_NAME = 'yks_studyo_pdf_reader_v1';
const PR_STORE_INK = 'ink_pages';
const PR_STORE_META = 'book_meta';
const PR_MAX_MEMORY_PAGES = 4;

let prMode = 'pdf'; // 'pdf' | 'photo'
let prDoc = null;
let prPhotoPages = []; // [{ dataUrl, name }]
let prSourceId = '';
let prBankBookId = '';
let prTitle = '';
let prPageNum = 1;
let prTotalPages = 1;
let prZoom = 1.0;
let prBookmarks = [];
let prToc = []; // [{ topic, startPage, endPage }]

let prTool = 'pen'; // 'pen' | 'highlighter' | 'eraser' | 'pan'
let prColor = '#1e293b';
let prSize = 3.2;
let prPalmReject = false;
let prStrokes = [];
let prIsDrawing = false;
let prActivePointerId = null;
let prCurrentStroke = null;
let prEventsBound = false;

let prCurrentPageDataUrl = '';
let prCurrentPageText = '';
let prPageMemory = []; // Rolling LRU array of { pageNum, text, thumbUrl } (max 4 pages)
let prTutorHistory = []; // { role: 'user'|'model', text, actionLogs, generatedMindMap, generatedVisual }
let prTutorBusy = false;
let prActiveAiTab = 'tutor'; // 'tutor' | 'notebooklm' | 'quiz'
let prLastSummary = null;
let prLastMindMap = null;
let prLastFlashcards = [];
let prQuizState = null;

// =========================================================
// 1. INDEXEDDB (SAYFA BAZLI KALEM NOTLARI, YER İMLERİ & KONU HARİTASI)
// =========================================================
function openPrDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) { reject(new Error('IndexedDB yok')); return; }
    const req = indexedDB.open(PR_DB_NAME, 1);
    req.onupgradeneeded = e => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(PR_STORE_INK)) db.createObjectStore(PR_STORE_INK, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(PR_STORE_META)) db.createObjectStore(PR_STORE_META, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function prDbGet(store, id) {
  try {
    const db = await openPrDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readonly');
      const r = tx.objectStore(store).get(id);
      r.onsuccess = () => resolve(r.result || null);
      r.onerror = () => reject(r.error);
    });
  } catch (e) { return null; }
}

async function prDbPut(store, val) {
  try {
    const db = await openPrDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).put(val);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {}
}

function readImageFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (typeof compressImageFile === 'function') {
      compressImageFile(file, 1400, 0.84).then(r => resolve(r.fullDataUrl)).catch(reject);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Görsel okunamadı'));
    reader.readAsDataURL(file);
  });
}

// =========================================================
// 2. OKUYUCUYU AÇMA (PDF BANKAM / ÖZEL ALAN / YEREL PDF VEYA FOTOĞRAF)
// =========================================================
async function openPdfReaderFromBank(bookId, startPage = null) {
  try {
    showToast('PDF kitabı açılıyor... 📖');
    await ensurePdfBooksLoaded();
    const book = pdfBooksCache.find(b => b.id === bookId);
    const doc = await getPdfDocumentForBook(bookId);
    await launchPdfReaderWithDoc(doc, 'bank_' + bookId, book ? book.title : 'PDF Kitabı', startPage, {
      bankBookId: bookId,
      initialToc: Array.isArray(book?.toc) ? book.toc : []
    });
  } catch (err) {
    showToast('PDF açılamadı: ' + (err.message || err));
  }
}

async function openPdfReaderFromWorkspace(fileId, title = 'PDF Kaynak', startPage = null) {
  try {
    showToast('PDF kaynağı açılıyor... 📖');
    const rec = await wsPdfGet(fileId);
    if (!rec || !rec.blob) { showToast('PDF dosyası bulunamadı.'); return; }
    const buf = await rec.blob.arrayBuffer();
    const doc = await openPdfBytesSafe(new Uint8Array(buf));
    await launchPdfReaderWithDoc(doc, 'ws_' + fileId, title || rec.name || 'PDF Kaynak', startPage);
  } catch (err) {
    showToast('PDF açılamadı: ' + (err.message || err));
  }
}

async function openPdfReaderFromLocalFile(event) {
  const files = event?.target?.files ? Array.from(event.target.files) : [];
  if (event?.target) event.target.value = '';
  if (files.length === 0) return;

  const first = files[0];
  const isPdf = first.type === 'application/pdf' || /\.pdf$/i.test(first.name || '');
  if (isPdf) {
    try {
      showToast('PDF yükleniyor... 📖');
      const buf = await first.arrayBuffer();
      const doc = await openPdfBytesSafe(new Uint8Array(buf));
      const safeId = 'local_' + first.name.replace(/[^\w]+/g, '_') + '_' + first.size;
      await launchPdfReaderWithDoc(doc, safeId, first.name.replace(/\.pdf$/i, ''), 1);
    } catch (err) {
      showToast('PDF açılamadı: ' + (err.message || err));
    }
    return;
  }

  // Fotoğraf(lar) ile Çalışma Modu!
  const imgFiles = files.filter(f => f.type && f.type.startsWith('image/'));
  if (imgFiles.length === 0) {
    showToast('Lütfen PDF veya fotoğraf dosyası seç.');
    return;
  }
  try {
    showToast(`${imgFiles.length} fotoğraf çalışma stüdyosuna açılıyor... 🖼️`);
    const pages = [];
    for (const f of imgFiles) {
      const dataUrl = await readImageFileAsDataUrl(f);
      pages.push({ dataUrl, name: f.name.replace(/\.[^.]+$/, '') });
    }
    const safeId = 'photo_' + Date.now().toString(36);
    await launchPhotoStudyReader(pages, safeId, pages.length === 1 ? pages[0].name : `${pages[0].name} (+${pages.length - 1})`);
  } catch (err) {
    showToast('Fotoğraf açılamadı: ' + err.message);
  }
}

async function openStudyReaderWithPhotoDataUrl(dataUrl, title = 'Fotoğraf Çalışması', sourceId = '') {
  if (!dataUrl) {
    showToast('Çalışılacak fotoğraf bulunamadı.');
    return;
  }
  const sid = sourceId || ('photo_img_' + Date.now().toString(36));
  await launchPhotoStudyReader([{ dataUrl, name: title }], sid, title);
}

async function addPhotoPageToActiveStudy(event) {
  const files = event?.target?.files ? Array.from(event.target.files) : [];
  if (event?.target) event.target.value = '';
  const imgFiles = files.filter(f => f.type && f.type.startsWith('image/'));
  if (imgFiles.length === 0) return;

  if (prMode !== 'photo') {
    await openPdfReaderFromLocalFile({ target: { files: imgFiles } });
    return;
  }
  for (const f of imgFiles) {
    const dataUrl = await readImageFileAsDataUrl(f);
    prPhotoPages.push({ dataUrl, name: f.name.replace(/\.[^.]+$/, '') });
  }
  prTotalPages = prPhotoPages.length;
  document.getElementById('prPageTotalLabel').textContent = `/ ${prTotalPages}`;
  prPageNum = prTotalPages;
  await renderPrCurrentPage();
  showToast(`+${imgFiles.length} fotoğraf eklendi (Toplam ${prTotalPages} sayfa) 🖼️`);
}

function syncPrModelSelectors() {
  if (typeof loadGeminiConfig !== 'function') return;
  const cfg = loadGeminiConfig();
  if (cfg.cachedModels && cfg.cachedModels.length > 0 && typeof populateModelSelects === 'function') {
    populateModelSelects(cfg.cachedModels, cfg.model);
  }
  const tSel = document.getElementById('prThinkingSelect');
  if (tSel) tSel.value = cfg.thinking || 'off';
}

async function launchPhotoStudyReader(pages, sourceId, title) {
  prMode = 'photo';
  prDoc = null;
  prPhotoPages = Array.isArray(pages) ? pages : [];
  prSourceId = sourceId;
  prBankBookId = '';
  prTitle = title || 'Fotoğraf Çalışması';
  prTotalPages = Math.max(1, prPhotoPages.length);
  prZoom = 1.0;
  prPageMemory = [];
  prTutorHistory = [];
  prLastSummary = null;
  prLastMindMap = null;
  prLastFlashcards = [];
  prQuizState = null;
  prToc = [];

  const meta = await prDbGet(PR_STORE_META, prSourceId);
  prBookmarks = Array.isArray(meta?.bookmarks) ? meta.bookmarks : [];
  prPageNum = 1;

  openPrOverlayChrome();
  await renderPrCurrentPage();
}

async function launchPdfReaderWithDoc(doc, sourceId, title, startPage = null, opts = {}) {
  prMode = 'pdf';
  prDoc = doc;
  prPhotoPages = [];
  prSourceId = sourceId;
  prBankBookId = opts.bankBookId || '';
  prTitle = title || 'PDF Kitabı';
  prTotalPages = doc.numPages || 1;
  prZoom = 1.0;
  prPageMemory = [];
  prTutorHistory = [];
  prLastSummary = null;
  prLastMindMap = null;
  prLastFlashcards = [];
  prQuizState = null;

  const meta = await prDbGet(PR_STORE_META, prSourceId);
  prBookmarks = Array.isArray(meta?.bookmarks) ? meta.bookmarks : [];
  prToc = Array.isArray(opts.initialToc) && opts.initialToc.length > 0
    ? opts.initialToc
    : (Array.isArray(meta?.toc) ? meta.toc : []);

  const initPage = startPage ? Number(startPage) : (meta?.lastPage || 1);
  prPageNum = Math.max(1, Math.min(prTotalPages, Math.round(initPage)));

  openPrOverlayChrome();
  await renderPrCurrentPage();

  // Eğer PDF'in yerleşik PDF Outline'ı varsa anında (ücretsiz) konu haritası çıkar!
  if (prToc.length === 0) {
    const outlineToc = await extractBuiltInPdfOutline(prDoc);
    if (outlineToc.length > 0) {
      prToc = outlineToc;
      await savePrMeta();
      renderPrTocPopover();
      syncPrQuizTopicSelector();
      showToast(`🗂️ ${prToc.length} başlıklı konu haritası hazır!`);
    }
  }
}

function openPrOverlayChrome() {
  document.getElementById('prBookTitle').textContent = (prMode === 'photo' ? '🖼️ ' : '📖 ') + prTitle;
  document.getElementById('prPageTotalLabel').textContent = `/ ${prTotalPages}`;
  const tocBtn = document.getElementById('prTocToggleBtn');
  if (tocBtn) tocBtn.style.display = prMode === 'pdf' ? 'inline-flex' : 'none';
  const addPhotoBtn = document.getElementById('prAddPhotoBtn');
  if (addPhotoBtn) addPhotoBtn.style.display = prMode === 'photo' ? 'inline-flex' : 'none';
  document.getElementById('prTocDrawer')?.classList.remove('open');

  document.getElementById('pdfReaderOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';

  if (typeof toggleChat === 'function') toggleChat(false);
  syncPrModelSelectors();
  bindPrCanvasEvents();
  setPrTool('pen');
  switchPrAiTab('tutor');
  renderPrTocPopover();
  syncPrQuizTopicSelector();
  renderPrTutorMessages();
  if (typeof renderCompanion === 'function') renderCompanion();
}

function syncPrQuizTopicSelector() {
  const wrap = document.getElementById('prQuizTopicWrap');
  const sel = document.getElementById('prQuizTopicSelect');
  if (!wrap || !sel) return;
  if (!Array.isArray(prToc) || prToc.length === 0) {
    wrap.style.display = 'none';
    return;
  }
  wrap.style.display = 'block';
  sel.innerHTML = `<option value="">— Konu seçerek sayfa aralığını otomatik doldur —</option>` +
    prToc.map((t, i) => `<option value="${i}">${esc(t.topic)} (s.${t.startPage || 1}${t.endPage && t.endPage !== t.startPage ? '-' + t.endPage : ''})</option>`).join('');
}

function onPrQuizTopicSelectChange(idxStr) {
  if (idxStr === '' || idxStr === null || idxStr === undefined) return;
  const item = prToc[Number(idxStr)];
  if (!item) return;
  const s = Math.max(1, Number(item.startPage) || 1);
  const e = Math.max(s, Math.min(prTotalPages, Number(item.endPage) || Math.min(prTotalPages, s + 3)));
  const sEl = document.getElementById('prQuizStart');
  const eEl = document.getElementById('prQuizEnd');
  if (sEl) sEl.value = s;
  if (eEl) eEl.value = e;
  goPrPage(s);
}

async function openPdfReaderAtTab(sourceType, id, tabName = 'quiz', opts = {}) {
  const startPg = Number(opts.startPage) || null;
  if (sourceType === 'bank') {
    await openPdfReaderFromBank(id, startPg);
  } else if (sourceType === 'workspace') {
    await openPdfReaderFromWorkspace(id, opts.title || 'PDF Kaynak', startPg);
  } else {
    return;
  }
  togglePrAiPanel(true);
  switchPrAiTab(tabName || 'quiz');
  syncPrQuizTopicSelector();

  let s = startPg || prPageNum || 1;
  let e = Number(opts.endPage) || Math.min(prTotalPages, s + 2);
  if (opts.topic && Array.isArray(prToc) && prToc.length > 0 && typeof trNorm === 'function') {
    const q = trNorm(opts.topic);
    const hitIdx = prToc.findIndex(t => trNorm(t.topic).includes(q) || q.includes(trNorm(t.topic)));
    if (hitIdx !== -1) {
      s = Math.max(1, Number(prToc[hitIdx].startPage) || 1);
      e = Math.max(s, Math.min(prTotalPages, Number(prToc[hitIdx].endPage) || Math.min(prTotalPages, s + 3)));
      const sel = document.getElementById('prQuizTopicSelect');
      if (sel) sel.value = String(hitIdx);
      await goPrPage(s);
    }
  }
  const sEl = document.getElementById('prQuizStart');
  const eEl = document.getElementById('prQuizEnd');
  const cEl = document.getElementById('prQuizCount');
  if (sEl) sEl.value = s;
  if (eEl) eEl.value = Math.min(prTotalPages, Math.max(s, e));
  if (cEl && opts.count) cEl.value = String(Math.max(3, Math.min(15, Number(opts.count) || 5)));

  if (opts.autoRun && tabName === 'quiz') {
    runPrGenerateQuiz();
  }
}

async function openPdfStraightTestFromBank(bookId, opts = {}) {
  return openPdfReaderAtTab('bank', bookId, 'quiz', opts);
}

async function openPdfStraightTestFromWorkspace(fileId, title = 'PDF Kaynak', opts = {}) {
  return openPdfReaderAtTab('workspace', fileId, 'quiz', { ...opts, title });
}

async function savePrMeta() {
  if (!prSourceId) return;
  await prDbPut(PR_STORE_META, {
    id: prSourceId,
    lastPage: prPageNum,
    bookmarks: prBookmarks,
    toc: prToc
  });
}

function closePdfReader() {
  document.getElementById('pdfReaderOverlay')?.classList.remove('open');
  document.getElementById('prTocDrawer')?.classList.remove('open');
  document.body.style.overflow = '';
  if (typeof AvatarEngine !== 'undefined') AvatarEngine.unmount('prCompanionStage');
}

function togglePrAiPanel(forceOpen = null) {
  const panel = document.getElementById('prAiSidePanel');
  if (!panel) return;
  const next = forceOpen !== null ? forceOpen : !panel.classList.contains('open');
  panel.classList.toggle('open', next);
  if (next) {
    syncPrModelSelectors();
    if (typeof renderCompanion === 'function') renderCompanion();
    setTimeout(() => document.getElementById('prTutorInput')?.focus(), 80);
  }
}

function switchPrAiTab(tab) {
  prActiveAiTab = tab;
  document.querySelectorAll('.pr-ai-tab-btn').forEach(b => b.classList.toggle('active', b.dataset.prtab === tab));
  document.querySelectorAll('.pr-ai-pane').forEach(p => {
    p.style.display = p.id === 'prAiPane_' + tab ? 'flex' : 'none';
  });
}

// =========================================================
// 2B. KONU HARİTASI (YERLEŞİK OUTLINE + AI OTOMATİK ÇIKARIM)
// =========================================================
async function extractBuiltInPdfOutline(doc) {
  if (!doc || typeof doc.getOutline !== 'function') return [];
  try {
    const outline = await doc.getOutline();
    if (!Array.isArray(outline) || outline.length === 0) return [];
    const items = [];
    const walk = async (nodes) => {
      for (const node of nodes) {
        if (items.length >= 60) break;
        try {
          let dest = node.dest;
          if (typeof dest === 'string') dest = await doc.getDestination(dest);
          if (Array.isArray(dest) && dest[0]) {
            const pageIdx = await doc.getPageIndex(dest[0]);
            const title = String(node.title || '').trim();
            if (title) items.push({ topic: title, startPage: pageIdx + 1, endPage: pageIdx + 1 });
          }
        } catch (e) {}
        if (Array.isArray(node.items) && node.items.length > 0 && items.length < 60) {
          await walk(node.items);
        }
      }
    };
    await walk(outline);
    for (let i = 0; i < items.length; i++) {
      items[i].endPage = i < items.length - 1
        ? Math.max(items[i].startPage, items[i + 1].startPage - 1)
        : (doc.numPages || items[i].startPage);
    }
    return items;
  } catch (e) {
    return [];
  }
}

async function autoExtractPdfTocForDoc(doc, title = 'PDF', maxScanPages = 6) {
  const builtIn = await extractBuiltInPdfOutline(doc);
  if (builtIn.length >= 2) return builtIn;

  if (typeof geminiGenerateJsonWithFallback !== 'function') return [];
  const total = doc.numPages || 1;
  const scanEnd = Math.min(total, Math.max(2, maxScanPages));
  const parts = [];
  let textDump = '';

  for (let p = 1; p <= scanEnd; p++) {
    const page = await doc.getPage(p);
    const txt = await extractPdfPageTextSafe(page);
    if (txt.length >= 120) {
      textDump += `\n[PDF Sayfa ${p}]:\n${txt.slice(0, 2200)}\n`;
    } else {
      const vp1 = page.getViewport({ scale: 1 });
      const scale = Math.min(1.5, Math.max(0.8, 900 / vp1.width));
      const vp = page.getViewport({ scale });
      const c = document.createElement('canvas');
      c.width = Math.round(vp.width);
      c.height = Math.round(vp.height);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      parts.push({ text: `PDF Sayfa ${p}:` });
      parts.push({ inline_data: { mime_type: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.7).split(',')[1] } });
    }
  }

  parts.push({
    text: `Bu sayfalar "${title}" (toplam ${total} sayfa) PDF kitabının ilk sayfalarıdır.
İçindekiler / üniteler / ana konular listesini ve başlangıç-bitiş sayfa numaralarını çıkar.
Eğer kitapta belirgin bir İçindekiler sayfası yoksa bile görülen ana bölüm başlıklarını çıkar.
SADECE geçerli JSON döndür:
{"topics":[{"topic":"Ünite / Konu Adı","startPage":1,"endPage":12}]}`
  });

  const aiRes = await geminiGenerateJsonWithFallback(parts, { temperature: 0.1 });
  let cleaned = String(aiRes.text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  const fb = cleaned.indexOf('{'); const lb = cleaned.lastIndexOf('}');
  if (fb !== -1 && lb > fb) cleaned = cleaned.slice(fb, lb + 1);
  const parsed = JSON.parse(cleaned);
  return (Array.isArray(parsed.topics) ? parsed.topics : [])
    .map(t => ({
      topic: String(t.topic || '').trim(),
      startPage: Math.max(1, Math.min(total, Number(t.startPage) || 1)),
      endPage: Math.max(1, Math.min(total, Number(t.endPage) || Number(t.startPage) || 1))
    }))
    .filter(t => t.topic);
}

function togglePrTocDrawer() {
  const dr = document.getElementById('prTocDrawer');
  if (!dr) return;
  dr.classList.toggle('open');
  if (dr.classList.contains('open')) renderPrTocPopover();
}

function renderPrTocPopover() {
  const listEl = document.getElementById('prTocList');
  if (!listEl) return;
  if (!Array.isArray(prToc) || prToc.length === 0) {
    listEl.innerHTML = `
      <div style="text-align:center; padding:14px 8px; font-size:12px; color:var(--text-muted);">
        Bu PDF için henüz konu haritası çıkarılmadı.<br>Yukarıdaki <b>"✨ Otomatik Çıkar"</b> butonuna basarak ilk sayfalardan içindekileri anında çıkarabilirsin.
      </div>
    `;
    return;
  }
  listEl.innerHTML = prToc.map(t => `
    <button type="button" class="pr-toc-item ${prPageNum >= t.startPage && prPageNum <= t.endPage ? 'active' : ''}" onclick="goPrPage(${t.startPage}); document.getElementById('prTocDrawer').classList.remove('open');">
      <span style="flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${esc(t.topic)}</span>
      <span class="badge">s.${t.startPage}</span>
    </button>
  `).join('');
}

async function runPrAutoExtractToc() {
  if (prMode !== 'pdf' || !prDoc) return;
  const btn = document.getElementById('prTocExtractBtn');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Çıkarılıyor...'; }
  try {
    const topics = await autoExtractPdfTocForDoc(prDoc, prTitle, 6);
    if (topics.length === 0) {
      showToast('İlk sayfalarda içindekiler bulunamadı.');
    } else {
      prToc = topics;
      await savePrMeta();
      if (prBankBookId && typeof pdfBooksCache !== 'undefined' && typeof pdfDbPut === 'function') {
        const b = pdfBooksCache.find(x => x.id === prBankBookId);
        if (b) { b.toc = topics; await pdfDbPut(PDF_STORE_BOOKS, b); }
      }
      renderPrTocPopover();
      showToast(`🗂️ ${topics.length} konuluk harita çıkarıldı!`);
    }
  } catch (err) {
    showToast('Konu haritası çıkarılamadı: ' + err.message);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '✨ Otomatik Çıkar'; }
  }
}

// =========================================================
// 3. SAYFA RENDER (PDF + FOTOĞRAF), METİN ÇIKARMA & 4 SAYFALIK HAFIZA
// =========================================================
async function extractPdfPageTextSafe(page) {
  try {
    const tc = await page.getTextContent();
    return (tc.items || []).map(it => it.str || '').join(' ').replace(/\s+/g, ' ').trim();
  } catch (e) {
    return '';
  }
}

function pushPageToRollingMemory(pageNum, text, thumbUrl) {
  prPageMemory = prPageMemory.filter(m => m.pageNum !== pageNum);
  prPageMemory.push({
    pageNum,
    text: String(text || '').slice(0, 2200),
    thumbUrl: thumbUrl || ''
  });
  if (prPageMemory.length > PR_MAX_MEMORY_PAGES) {
    prPageMemory = prPageMemory.slice(-PR_MAX_MEMORY_PAGES);
  }
  const pill = document.getElementById('prMemoryBadge');
  if (pill) {
    const nums = prPageMemory.map(m => `s.${m.pageNum}`).join(', ');
    pill.textContent = `🧠 Hafıza (${prPageMemory.length} sayfa): ${nums}`;
  }
}

function prLoadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Görsel yüklenemedi'));
    img.src = src;
  });
}

async function renderPrCurrentPage() {
  const pageInput = document.getElementById('prPageInput');
  if (pageInput) {
    pageInput.value = String(prPageNum);
    pageInput.max = String(prTotalPages);
  }

  const setRangeDefaults = (sId, eId) => {
    const sEl = document.getElementById(sId);
    const eEl = document.getElementById(eId);
    if (sEl) { sEl.value = String(prPageNum); sEl.max = String(prTotalPages); }
    if (eEl) { eEl.value = String(Math.min(prTotalPages, prPageNum + 2)); eEl.max = String(prTotalPages); }
  };
  setRangeDefaults('prNlmStart', 'prNlmEnd');
  setRangeDefaults('prQuizStart', 'prQuizEnd');

  const bmBtn = document.getElementById('prBookmarkBtn');
  if (bmBtn) {
    const isBm = prBookmarks.includes(prPageNum);
    bmBtn.textContent = isBm ? '⭐ Yer İmli' : '☆ Yer İmi';
    bmBtn.classList.toggle('btn-soft', isBm);
  }

  await savePrMeta();

  const pdfCanvas = document.getElementById('prPdfCanvas');
  const inkCanvas = document.getElementById('prInkCanvas');
  const stage = document.getElementById('prPageStage');
  if (!pdfCanvas || !inkCanvas || !stage) return;

  if (prMode === 'photo') {
    const curPhoto = prPhotoPages[prPageNum - 1];
    if (!curPhoto) return;
    const img = await prLoadImageElement(curPhoto.dataUrl);
    const maxW = 1400;
    const scale = img.naturalWidth > maxW ? (maxW / img.naturalWidth) : 1;
    pdfCanvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    pdfCanvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = pdfCanvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, pdfCanvas.width, pdfCanvas.height);
    ctx.drawImage(img, 0, 0, pdfCanvas.width, pdfCanvas.height);

    prCurrentPageDataUrl = curPhoto.dataUrl;
    prCurrentPageText = '';
    pushPageToRollingMemory(prPageNum, '', curPhoto.dataUrl);

    const baseDisplayW = Math.min(860, window.innerWidth - 44);
    stage.style.width = `${Math.round(baseDisplayW * prZoom)}px`;
  } else {
    if (!prDoc) return;
    const page = await prDoc.getPage(prPageNum);
    const vp1 = page.getViewport({ scale: 1 });
    const baseTargetW = Math.min(980, Math.max(640, (window.innerWidth - 60) * 1.15));
    const scale = Math.min(2.4, Math.max(0.9, (baseTargetW / vp1.width) * prZoom));
    const viewport = page.getViewport({ scale });

    pdfCanvas.width = Math.round(viewport.width);
    pdfCanvas.height = Math.round(viewport.height);
    const ctx = pdfCanvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, pdfCanvas.width, pdfCanvas.height);

    await page.render({ canvasContext: ctx, viewport }).promise;

    prCurrentPageDataUrl = pdfCanvas.toDataURL('image/jpeg', 0.78);
    prCurrentPageText = await extractPdfPageTextSafe(page);

    let thumbUrl = '';
    if (prCurrentPageText.length < 180) {
      const tc = document.createElement('canvas');
      const ratio = Math.min(1, 680 / pdfCanvas.width);
      tc.width = Math.round(pdfCanvas.width * ratio);
      tc.height = Math.round(pdfCanvas.height * ratio);
      tc.getContext('2d').drawImage(pdfCanvas, 0, 0, tc.width, tc.height);
      thumbUrl = tc.toDataURL('image/jpeg', 0.62);
    }
    pushPageToRollingMemory(prPageNum, prCurrentPageText, thumbUrl);

    stage.style.width = `${Math.round(vp1.width * Math.min(1.6, Math.max(0.65, (Math.min(860, window.innerWidth - 44) / vp1.width) * prZoom)))}px`;
  }

  const savedInk = await prDbGet(PR_STORE_INK, `${prSourceId}::${prPageNum}`);
  prStrokes = Array.isArray(savedInk?.strokes) ? savedInk.strokes : [];
  syncPrInkCanvasSize();

  const ws = document.getElementById('prCanvasScroll');
  if (ws) ws.scrollTop = 0;
}

function goPrPage(nextPage) {
  if (prMode === 'pdf' && !prDoc) return;
  const clamped = Math.max(1, Math.min(prTotalPages, Math.round(Number(nextPage) || 1)));
  if (clamped === prPageNum) return;
  prPageNum = clamped;
  renderPrCurrentPage();
}

function stepPrZoom(delta) {
  prZoom = Math.max(0.7, Math.min(1.8, Math.round((prZoom + delta) * 10) / 10));
  const lbl = document.getElementById('prZoomLabel');
  if (lbl) lbl.textContent = `${Math.round(prZoom * 100)}%`;
  renderPrCurrentPage();
}

async function togglePrBookmark() {
  if (prBookmarks.includes(prPageNum)) {
    prBookmarks = prBookmarks.filter(p => p !== prPageNum);
    showToast(`Sayfa ${prPageNum} yer imlerinden çıkarıldı.`);
  } else {
    prBookmarks.push(prPageNum);
    prBookmarks.sort((a, b) => a - b);
    showToast(`Sayfa ${prPageNum} yer imlerine eklendi ⭐`);
  }
  await savePrMeta();
  const bmBtn = document.getElementById('prBookmarkBtn');
  if (bmBtn) {
    const isBm = prBookmarks.includes(prPageNum);
    bmBtn.textContent = isBm ? '⭐ Yer İmli' : '☆ Yer İmi';
    bmBtn.classList.toggle('btn-soft', isBm);
  }
}

// =========================================================
// 4. KALEM, FOSFORLU, SİLGİ & AVUÇ İÇİ REDDİ MOTORU
// =========================================================
function setPrTool(tool) {
  prTool = tool;
  document.querySelectorAll('[data-prtool]').forEach(b => b.classList.toggle('active', b.dataset.prtool === tool));
  const ink = document.getElementById('prInkCanvas');
  if (ink) ink.classList.toggle('pan-mode', tool === 'pan');
}

function setPrColor(hex) {
  prColor = hex;
  document.querySelectorAll('[data-prcolor]').forEach(b => b.classList.toggle('active', b.dataset.prcolor === hex));
  if (prTool === 'eraser' || prTool === 'pan') setPrTool('pen');
}

function setPrSize(val) {
  prSize = Number(val) || 3.2;
}

function togglePrPalmReject() {
  prPalmReject = !prPalmReject;
  const btn = document.getElementById('prPalmBtn');
  if (btn) btn.classList.toggle('active', prPalmReject);
  showToast(prPalmReject ? '✍️ Sadece kalem modu açık' : '👆 Parmak + kalem çizimi açık');
}

function syncPrInkCanvasSize() {
  const pdfCanvas = document.getElementById('prPdfCanvas');
  const inkCanvas = document.getElementById('prInkCanvas');
  if (!pdfCanvas || !inkCanvas) return;
  const rect = pdfCanvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width || pdfCanvas.width));
  const h = Math.max(1, Math.round(rect.height || pdfCanvas.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  inkCanvas.width = Math.round(w * dpr);
  inkCanvas.height = Math.round(h * dpr);
  const ctx = inkCanvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  redrawPrInk();
}

function redrawPrInk() {
  const inkCanvas = document.getElementById('prInkCanvas');
  if (!inkCanvas) return;
  const ctx = inkCanvas.getContext('2d');
  const rect = inkCanvas.getBoundingClientRect();
  const w = Math.max(1, rect.width);
  const h = Math.max(1, rect.height);
  ctx.clearRect(0, 0, w, h);

  for (const st of prStrokes) {
    if (!st.points || st.points.length === 0) continue;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (st.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = (st.size || 12) * 2.2;
      ctx.strokeStyle = 'rgba(0,0,0,1)';
    } else if (st.tool === 'highlighter') {
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.34;
      ctx.lineWidth = (st.size || 6) * 3.2;
      ctx.strokeStyle = st.color || '#eab308';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineWidth = st.size || 3;
      ctx.strokeStyle = st.color || '#1e293b';
    }
    ctx.beginPath();
    const p0 = st.points[0];
    ctx.moveTo(p0.x * w, p0.y * h);
    for (let i = 1; i < st.points.length; i++) {
      ctx.lineTo(st.points[i].x * w, st.points[i].y * h);
    }
    if (st.points.length === 1) ctx.lineTo(p0.x * w + 0.1, p0.y * h + 0.1);
    ctx.stroke();
    ctx.restore();
  }
}

async function savePrCurrentInk() {
  if (!prSourceId) return;
  await prDbPut(PR_STORE_INK, { id: `${prSourceId}::${prPageNum}`, strokes: prStrokes, updatedAt: Date.now() });
}

async function undoPrStroke() {
  if (prStrokes.length === 0) return;
  prStrokes.pop();
  redrawPrInk();
  await savePrCurrentInk();
}

async function clearPrPageInk() {
  if (prStrokes.length === 0) return;
  if (!confirm(`Sayfa ${prPageNum} üzerindeki tüm kalem çizimleri silinsin mi?`)) return;
  prStrokes = [];
  redrawPrInk();
  await savePrCurrentInk();
}

function bindPrCanvasEvents() {
  if (prEventsBound) return;
  const ink = document.getElementById('prInkCanvas');
  if (!ink) return;
  prEventsBound = true;

  const getNormPos = e => {
    const r = ink.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width))),
      y: Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height)))
    };
  };

  ink.addEventListener('pointerdown', e => {
    if (prTool === 'pan') return;
    if (prPalmReject && e.pointerType === 'touch') return;
    if (prIsDrawing) return;
    e.preventDefault();
    prIsDrawing = true;
    prActivePointerId = e.pointerId;
    try { ink.setPointerCapture(e.pointerId); } catch (err) {}
    prCurrentStroke = {
      tool: prTool,
      color: prColor,
      size: prTool === 'eraser' ? Math.max(8, prSize * 2) : (prTool === 'highlighter' ? Math.max(5, prSize * 1.5) : prSize),
      points: [getNormPos(e)]
    };
    prStrokes.push(prCurrentStroke);
    redrawPrInk();
  });

  ink.addEventListener('pointermove', e => {
    if (!prIsDrawing || e.pointerId !== prActivePointerId || !prCurrentStroke) return;
    e.preventDefault();
    prCurrentStroke.points.push(getNormPos(e));
    redrawPrInk();
  });

  const finishStroke = e => {
    if (!prIsDrawing || e.pointerId !== prActivePointerId) return;
    prIsDrawing = false;
    prActivePointerId = null;
    prCurrentStroke = null;
    savePrCurrentInk();
  };
  ink.addEventListener('pointerup', finishStroke);
  ink.addEventListener('pointercancel', finishStroke);

  window.addEventListener('resize', () => {
    if (document.getElementById('pdfReaderOverlay')?.classList.contains('open')) {
      syncPrInkCanvasSize();
    }
  });
}

// =========================================================
// 5. TAM YETKİLİ & ÇOK SAYFALI HAFIZALI AI EĞİTMEN
//    (PDF/Fotoğraftan çıkmadan Özel Alanlara, Kelime Kutuna, Programa, Not Defterine müdahale eder!)
// =========================================================
function studyCurrentPageWithAssistant(quickPrompt = '') {
  togglePrAiPanel(true);
  switchPrAiTab('tutor');
  if (quickPrompt) {
    sendPrTutorMessage(quickPrompt);
  } else {
    document.getElementById('prTutorInput')?.focus();
  }
}

function openPrTutorVisualLightbox(idx) {
  const m = prTutorHistory[idx];
  if (!m || !m.generatedVisual || typeof openVisualLightbox !== 'function') return;
  const v = m.generatedVisual;
  openVisualLightbox(v.kind === 'image' ? 'image' : 'svg', v.kind === 'image' ? v.dataUrl : v.svg, v.title || 'AI Görseli');
}

function openPrTutorMindMapLightbox(idx) {
  const m = prTutorHistory[idx];
  if (!m || !m.generatedMindMap || typeof openVisualLightbox !== 'function' || typeof renderMindMapSVG !== 'function') return;
  openVisualLightbox('svg', renderMindMapSVG(m.generatedMindMap), m.generatedMindMap.root);
}

function renderPrTutorMessages() {
  const box = document.getElementById('prTutorMessages');
  if (!box) return;
  if (prTutorHistory.length === 0) {
    const name = state?.companion?.name || 'Hana';
    box.innerHTML = `
      <div class="msg msg-bot">
        Merhaba! Ben ${esc(name)} 📖<br>Şu an <b>${esc(prTitle)}</b> — <b>${prPageNum}. sayfayı</b> canlı olarak görüyorum ve son 4 sayfayı aklımda tutuyorum.<br>Benden sayfayı anlatmamı isteyebilir, hatta buradan çıkmadan <b>"Bu kelimeyi İngilizce notlarıma/kelime kutuma kaydet"</b> veya <b>"Programıma ekle"</b> diyebilirsin!
      </div>
    `;
    return;
  }
  box.innerHTML = prTutorHistory.map((m, idx) => {
    const actHtml = (m.role === 'model' && Array.isArray(m.actionLogs) && m.actionLogs.length > 0)
      ? `<div class="msg-action-log">⚡ Uygulandı: ${esc(m.actionLogs.join(' • '))}</div>`
      : '';

    let richHtml = '';
    if (m.role === 'model' && m.generatedMindMap && typeof renderMindMapSVG === 'function') {
      richHtml += `<div class="msg-visual-box" onclick="openPrTutorMindMapLightbox(${idx})">${renderMindMapSVG(m.generatedMindMap)}</div>`;
    }
    if (m.role === 'model' && m.generatedVisual) {
      const v = m.generatedVisual;
      richHtml += `<div class="msg-visual-box" onclick="openPrTutorVisualLightbox(${idx})">${v.kind === 'image' ? `<img src="${v.dataUrl}" onerror="handleBrokenVisualImg(this)">` : v.svg}</div>`;
    }

    return `
      <div class="msg ${m.role === 'user' ? 'msg-user' : 'msg-bot'}">
        ${esc(m.text)}${richHtml}${actHtml}
        ${m.role === 'model' ? `<div style="margin-top:6px;"><button type="button" class="btn btn-sm" style="min-height:24px; padding:2px 8px; font-size:11px;" onclick="savePrTutorReplyToNotebook(${idx})">📓 Deftere Kaydet</button></div>` : ''}
      </div>
    `;
  }).join('');
  box.scrollTop = box.scrollHeight;
}

function savePrTutorReplyToNotebook(idx) {
  const m = prTutorHistory[idx];
  if (!m || typeof saveStructuredNoteToNotebook !== 'function') return;
  saveStructuredNoteToNotebook({
    notebook: prTitle,
    title: `${prTitle} — s.${prPageNum} Çalışma Notu`,
    content: m.text,
    tags: [prMode === 'photo' ? 'Fotoğraf' : 'PDF', `s.${prPageNum}`],
    mindMap: m.generatedMindMap || null,
    visual: m.generatedVisual || null
  });
  showToast('Not Defterine kaydedildi! 📓✨');
}

function handlePrTutorSubmit(e) {
  e.preventDefault();
  const inp = document.getElementById('prTutorInput');
  const txt = inp?.value.trim();
  if (!txt) return;
  inp.value = '';
  sendPrTutorMessage(txt);
}

async function sendPrTutorMessage(userText) {
  if (prTutorBusy) return;
  const cfg = typeof loadGeminiConfig === 'function' ? loadGeminiConfig() : null;
  if (!cfg || !cfg.apiKey) {
    showToast('Önce Temalar & Ayarlar sekmesinden Gemini API anahtarını aktif et.');
    return;
  }

  prTutorHistory.push({ role: 'user', text: userText });
  renderPrTutorMessages();
  prTutorBusy = true;
  if (typeof setCompanionMood === 'function') setCompanionMood('thinking', 0);

  const box = document.getElementById('prTutorMessages');
  const typing = document.createElement('div');
  typing.id = 'prTutorTyping';
  typing.className = 'msg msg-bot msg-typing';
  typing.innerHTML = '<span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span>';
  if (box) { box.appendChild(typing); box.scrollTop = box.scrollHeight; }

  try {
    const persona = typeof buildCompanionPersonaBlock === 'function'
      ? buildCompanionPersonaBlock()
      : 'Samimi, net ve öğretici bir çalışma arkadaşı gibi konuş.';
    const name = state?.companion?.name || 'Hana';

    const priorPages = prPageMemory.filter(m => m.pageNum !== prPageNum);
    const memoryTextBlock = priorPages.length > 0
      ? priorPages.map(m => `[Önceki Sayfa s.${m.pageNum}]: ${m.text || '(Görsel sayfa)'}`).join('\n')
      : 'Henüz önceki sayfa yok.';

    const wsInfo = typeof getWorkspacesPromptSummary === 'function' ? getWorkspacesPromptSummary() : '';
    const nbInfo = typeof getNotebooksPromptSummary === 'function' ? getNotebooksPromptSummary() : '';
    const actionsSpec = typeof getAssistantActionsPromptSpec === 'function' ? getAssistantActionsPromptSpec() : '';

    const systemPrompt = `Sen "${name}" adlı canlı çalışma arkadaşısın. Şu an öğrenciyle birlikte "${prTitle}" (${prMode === 'photo' ? 'Fotoğraf' : 'PDF'}) kaynağının ${prPageNum}. sayfası (toplam ${prTotalPages} sayfa) üzerinde çalışıyorsun.

KİŞİLİK:
${persona}

ÖNCEKİ SAYFA HAFIZAN (Son 4 sayfa bağlamı):
${memoryTextBlock}

${wsInfo ? 'ÖZEL ALANLAR (Buradan çıkmadan kelime/not/madde ekleyebilirsin!):\n' + wsInfo + '\n' : ''}
${nbInfo ? 'NOT DEFTERLERİ:\n' + nbInfo + '\n' : ''}

KURALLAR:
- Öğrencinin açık olan ${prPageNum}. sayfasını görsel ve metin olarak doğrudan görüyorsun.
- Öğrenci bu sayfadan bir kelimeyi, notu, görevi veya zihin haritasını herhangi bir Özel Alana (örn. İngilizce Kelime Notları, To-Do, sayaç) veya Not Defterine ya da Haftalık Programa kaydetmeni isterse HEMEN aşağıdaki actions içine koyup uygula!
- Cevabını normal metin olarak yaz ve EN SONUNA tek satır gizli komut etiketi ekle:
  [[CMD:{"mood":"happy","actions":[]}]]
- Geçerli mood: "normal","happy","excited","laughing","love","affectionate","playful","smug","shy","surprised","pouting","angry","focus","thinking","sad","sleepy".

${actionsSpec}`;

    const parts = [];
    for (const pm of priorPages.slice(-2)) {
      if (pm.thumbUrl && pm.thumbUrl.includes(',')) {
        parts.push({ text: `Önceki sayfa görseli (Sayfa ${pm.pageNum}):` });
        parts.push({ inline_data: { mime_type: 'image/jpeg', data: pm.thumbUrl.split(',')[1] } });
      }
    }
    if (prCurrentPageDataUrl && prCurrentPageDataUrl.includes(',')) {
      parts.push({ text: `ŞU AN AÇIK OLAN SAYFA (Sayfa ${prPageNum}):` });
      parts.push({ inline_data: { mime_type: 'image/jpeg', data: prCurrentPageDataUrl.split(',')[1] } });
    }
    if (prCurrentPageText) {
      parts.push({ text: `Sayfa ${prPageNum} metin katmanı:\n${prCurrentPageText.slice(0, 3500)}` });
    }

    const recentChat = prTutorHistory.slice(-7, -1).map(m => `${m.role === 'user' ? 'Öğrenci' : name}: ${m.text}`).join('\n');
    parts.push({
      text: `${recentChat ? 'Önceki Sohbet:\n' + recentChat + '\n\n' : ''}Öğrencinin Şu Anki Sorusu / İsteği:\n${userText}`
    });

    const chosenModel = document.getElementById('prModelSelect')?.value || cfg.model || '';
    const candidates = await getGeminiFallbackCandidates(chosenModel);
    let rawReply = '';

    for (let i = 0; i < candidates.length; i++) {
      const modelId = candidates[i];
      const genCfg = { temperature: 0.5 };
      const thinkLvl = document.getElementById('prThinkingSelect')?.value || cfg.thinking || 'off';
      if (typeof buildThinkingConfig === 'function') {
        const tc = buildThinkingConfig(modelId, thinkLvl);
        if (tc) genCfg.thinkingConfig = tc;
      }
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts }],
          generationConfig: genCfg,
          safetySettings: typeof buildGeminiSafetySettings === 'function' ? buildGeminiSafetySettings(false) : undefined
        })
      });
      if (res.ok) {
        const data = await res.json();
        const outParts = data?.candidates?.[0]?.content?.parts || [];
        const txtPart = outParts.find(p => !p.thought && typeof p.text === 'string') || outParts.find(p => typeof p.text === 'string');
        if (txtPart?.text) { rawReply = txtPart.text.trim(); break; }
      } else if (res.status === 400 && i === 0) {
        // Retry without thinkingConfig/strict safety if model rejected it
        const retryRes = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts }],
            generationConfig: { temperature: 0.5 }
          })
        });
        if (retryRes.ok) {
          const data = await retryRes.json();
          const outParts = data?.candidates?.[0]?.content?.parts || [];
          const txtPart = outParts.find(p => !p.thought && typeof p.text === 'string') || outParts.find(p => typeof p.text === 'string');
          if (txtPart?.text) { rawReply = txtPart.text.trim(); break; }
        }
      } else if (i === candidates.length - 1) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error?.message || `HTTP ${res.status}`);
      }
    }

    const { visible, cmd } = typeof splitVisibleAndCmd === 'function'
      ? splitVisibleAndCmd(rawReply)
      : { visible: rawReply, cmd: null };
    const replyText = (visible || '').trim() || 'İşlemi tamamladım! ✨';

    let actionLogs = [];
    let generatedVisual = null;
    let generatedMindMap = null;
    if (cmd && Array.isArray(cmd.actions) && cmd.actions.length > 0 && typeof executeAssistantActionsBatch === 'function') {
      const actRes = await executeAssistantActionsBatch(cmd.actions, {
        replyText,
        imageDataUrl: prCurrentPageDataUrl
      });
      actionLogs = Array.isArray(actRes.logs) ? actRes.logs : [];
      generatedVisual = actRes.generatedVisual || null;
      generatedMindMap = actRes.generatedMindMap || null;
    }

    const nextMood = cmd && typeof VALID_COMPANION_MOODS !== 'undefined' && VALID_COMPANION_MOODS.includes(cmd.mood)
      ? cmd.mood
      : 'happy';
    if (typeof setCompanionMood === 'function') setCompanionMood(nextMood, 5200);
    if (typeof triggerCompanionTalking === 'function') triggerCompanionTalking(1600);

    prTutorHistory.push({ role: 'model', text: replyText, actionLogs, generatedVisual, generatedMindMap });
    if (prTutorHistory.length > 30) prTutorHistory = prTutorHistory.slice(-30);
  } catch (err) {
    if (typeof setCompanionMood === 'function') setCompanionMood('sad', 3000);
    prTutorHistory.push({ role: 'model', text: '⚠️ Yanıt alınamadı: ' + (err.message || 'Bağlantını kontrol et.') });
  } finally {
    prTutorBusy = false;
    document.getElementById('prTutorTyping')?.remove();
    renderPrTutorMessages();
  }
}

// =========================================================
// 6. NOTEBOOKLM STÜDYO (PDF + FOTOĞRAFTAN ÖZET, ZİHİN HARİTASI, KART, TEST)
// =========================================================
async function collectPdfPagesPayload(startPg, endPg, maxPages = 8) {
  const s = Math.max(1, Math.min(prTotalPages, Number(startPg) || prPageNum));
  const e = Math.max(s, Math.min(prTotalPages, Number(endPg) || s));
  if (e - s + 1 > maxPages) {
    throw new Error(`Tek seferde en fazla ${maxPages} sayfa seçebilirsin (${s}–${s + maxPages - 1}).`);
  }

  const parts = [];
  let combinedText = '';

  if (prMode === 'photo') {
    for (let p = s; p <= e; p++) {
      const ph = prPhotoPages[p - 1];
      if (ph && ph.dataUrl && ph.dataUrl.includes(',')) {
        parts.push({ text: `Fotoğraf Sayfa ${p}:` });
        parts.push({ inline_data: { mime_type: 'image/jpeg', data: ph.dataUrl.split(',')[1] } });
      }
    }
    return { start: s, end: e, parts, combinedText };
  }

  if (!prDoc) throw new Error('Açık PDF yok.');
  for (let p = s; p <= e; p++) {
    const page = await prDoc.getPage(p);
    const txt = await extractPdfPageTextSafe(page);
    if (txt.length >= 160) {
      combinedText += `\n--- Sayfa ${p} ---\n${txt.slice(0, 3200)}\n`;
    } else {
      const vp1 = page.getViewport({ scale: 1 });
      const scale = Math.min(1.6, Math.max(0.8, 920 / vp1.width));
      const vp = page.getViewport({ scale });
      const c = document.createElement('canvas');
      c.width = Math.round(vp.width);
      c.height = Math.round(vp.height);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      const b64 = c.toDataURL('image/jpeg', 0.72).split(',')[1];
      parts.push({ text: `Sayfa ${p} görseli:` });
      parts.push({ inline_data: { mime_type: 'image/jpeg', data: b64 } });
      if (txt) combinedText += `\n--- Sayfa ${p} ---\n${txt}\n`;
    }
  }
  return { start: s, end: e, parts, combinedText };
}

async function runPrNotebookLmSummary() {
  const out = document.getElementById('prNlmOutput');
  const s = document.getElementById('prNlmStart')?.value;
  const e = document.getElementById('prNlmEnd')?.value;
  if (out) out.innerHTML = '<div class="exam-notice-box">⏳ Seçilen sayfalar NotebookLM motoruyla özetleniyor...</div>';

  try {
    const payload = await collectPdfPagesPayload(s, e, 8);
    const chosenModel = document.getElementById('prModelSelect')?.value || '';
    const parts = [...payload.parts, {
      text: `Sen NotebookLM tarzında çalışan üst düzey bir ders çalışma asistanısın.
"${prTitle}" kaynağının ${payload.start}–${payload.end}. sayfalarını analiz et ve kapsamlı ama akıcı bir çalışma rehberi çıkar.
${payload.combinedText ? 'Sayfa Metinleri:\n' + payload.combinedText : ''}

SADECE geçerli JSON döndür:
{
  "title": "Kısa Konu Başlığı",
  "overview": "2-3 cümlelik ana özet",
  "keyPoints": ["Ana madde 1", "Ana madde 2"],
  "glossary": [{"term": "Kavram / Kelime", "meaning": "Kısa ve net açıklaması"}],
  "studyTips": ["Dikkat edilecek püf nokta 1"]
}`
    }];

    const aiRes = await geminiGenerateJsonWithFallback(parts, { temperature: 0.25, preferredModel: chosenModel });
    let cleaned = String(aiRes.text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
    const fb = cleaned.indexOf('{'); const lb = cleaned.lastIndexOf('}');
    if (fb !== -1 && lb > fb) cleaned = cleaned.slice(fb, lb + 1);
    const data = JSON.parse(cleaned);
    prLastSummary = { ...data, range: `s.${payload.start}-${payload.end}` };

    const glossHtml = (data.glossary || []).map(g => `<li><b>${esc(g.term)}:</b> ${esc(g.meaning)}</li>`).join('');
    const ptsHtml = (data.keyPoints || []).map(x => `<li>${esc(x)}</li>`).join('');
    const tipsHtml = (data.studyTips || []).map(x => `<li>${esc(x)}</li>`).join('');

    if (out) {
      out.innerHTML = `
        <div class="pr-nlm-card">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
            <strong style="font-size:15px;">📑 ${esc(data.title || 'Özet')} (${prLastSummary.range})</strong>
            <button type="button" class="btn btn-primary btn-sm" onclick="savePrSummaryToNotebook()">📓 Not Defterine Kaydet</button>
          </div>
          <p style="font-size:13px; line-height:1.5; margin:0 0 10px;">${esc(data.overview || '')}</p>
          ${ptsHtml ? `<div style="font-weight:800; font-size:12.5px; color:var(--accent); margin-bottom:4px;">📌 Ana Noktalar</div><ul style="margin:0 0 10px; padding-left:18px; font-size:12.5px; line-height:1.55;">${ptsHtml}</ul>` : ''}
          ${glossHtml ? `<div style="font-weight:800; font-size:12.5px; color:var(--accent); margin-bottom:4px;">🔤 Kritik Kavramlar & Kelimeler</div><ul style="margin:0 0 10px; padding-left:18px; font-size:12.5px; line-height:1.55;">${glossHtml}</ul>` : ''}
          ${tipsHtml ? `<div style="font-weight:800; font-size:12.5px; color:var(--accent); margin-bottom:4px;">💡 Püf Noktaları</div><ul style="margin:0; padding-left:18px; font-size:12.5px; line-height:1.55;">${tipsHtml}</ul>` : ''}
        </div>
      `;
    }
  } catch (err) {
    if (out) out.innerHTML = `<div class="exam-notice-box">⚠️ Özet çıkarılamadı: ${esc(err.message)}</div>`;
  }
}

function savePrSummaryToNotebook() {
  if (!prLastSummary || typeof saveStructuredNoteToNotebook !== 'function') return;
  const lines = [
    prLastSummary.overview || '',
    '',
    '📌 Ana Noktalar:',
    ...(prLastSummary.keyPoints || []).map(x => '• ' + x),
    '',
    '🔤 Kavramlar / Kelimeler:',
    ...(prLastSummary.glossary || []).map(g => `• ${g.term}: ${g.meaning}`),
    '',
    '💡 Püf Noktaları:',
    ...(prLastSummary.studyTips || []).map(x => '• ' + x)
  ].filter(Boolean).join('\n');

  saveStructuredNoteToNotebook({
    notebook: prTitle,
    title: `${prLastSummary.title || prTitle} (${prLastSummary.range})`,
    content: lines,
    tags: [prMode === 'photo' ? 'Fotoğraf Özeti' : 'PDF Özeti', prLastSummary.range],
    mindMap: prLastMindMap || null
  });
  showToast('Özet Not Defterine kaydedildi! 📓✨');
}

async function runPrNotebookLmMindMap() {
  const out = document.getElementById('prNlmOutput');
  const s = document.getElementById('prNlmStart')?.value;
  const e = document.getElementById('prNlmEnd')?.value;
  if (out) out.innerHTML = '<div class="exam-notice-box">⏳ Zihin haritası çıkarılıyor...</div>';

  try {
    const payload = await collectPdfPagesPayload(s, e, 6);
    const chosenModel = document.getElementById('prModelSelect')?.value || '';
    const parts = [...payload.parts, {
      text: `"${prTitle}" kaynağının ${payload.start}–${payload.end}. sayfaları için net, Türkçe bir Zihin Haritası (Mind Map) çıkar.
${payload.combinedText ? 'Sayfa Metinleri:\n' + payload.combinedText : ''}
SADECE geçerli JSON döndür:
{"root":"Ana Konu","branches":[{"title":"Dal 1","color":"#e15b91","children":["Alt madde 1","Alt madde 2"]}]}`
    }];
    const aiRes = await geminiGenerateJsonWithFallback(parts, { temperature: 0.25, preferredModel: chosenModel });
    let cleaned = String(aiRes.text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
    const fb = cleaned.indexOf('{'); const lb = cleaned.lastIndexOf('}');
    if (fb !== -1 && lb > fb) cleaned = cleaned.slice(fb, lb + 1);
    prLastMindMap = normalizeMindMapData(JSON.parse(cleaned));
    if (!prLastMindMap) throw new Error('Zihin haritası oluşturulamadı.');

    const svg = renderMindMapSVG(prLastMindMap);
    if (out) {
      out.innerHTML = `
        <div class="pr-nlm-card">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:8px;">
            <strong>🧠 ${esc(prLastMindMap.root)} (s.${payload.start}-${payload.end})</strong>
            <div style="display:flex; gap:6px;">
              <button type="button" class="btn btn-sm" onclick="openVisualLightbox('svg', renderMindMapSVG(prLastMindMap), prLastMindMap.root)">🔍 Büyüt</button>
              <button type="button" class="btn btn-primary btn-sm" onclick="savePrMindMapToNotebook(${payload.start}, ${payload.end})">📓 Kaydet</button>
            </div>
          </div>
          <div class="nb-svg-wrap" onclick="openVisualLightbox('svg', renderMindMapSVG(prLastMindMap), prLastMindMap.root)">${svg}</div>
        </div>
      `;
    }
  } catch (err) {
    if (out) out.innerHTML = `<div class="exam-notice-box">⚠️ Zihin haritası hatası: ${esc(err.message)}</div>`;
  }
}

function savePrMindMapToNotebook(s, e) {
  if (!prLastMindMap || typeof saveStructuredNoteToNotebook !== 'function') return;
  saveStructuredNoteToNotebook({
    notebook: prTitle,
    title: `${prLastMindMap.root} — Zihin Haritası (s.${s}-${e})`,
    content: `${prTitle} kaynağının ${s}-${e}. sayfalarından çıkarılan zihin haritası.`,
    tags: ['Zihin Haritası', `s.${s}-${e}`],
    mindMap: prLastMindMap
  });
  showToast('Zihin haritası Not Defterine kaydedildi! 🧠📓');
}

async function runPrNotebookLmFlashcards() {
  const out = document.getElementById('prNlmOutput');
  const s = document.getElementById('prNlmStart')?.value;
  const e = document.getElementById('prNlmEnd')?.value;
  if (out) out.innerHTML = '<div class="exam-notice-box">⏳ Bilgi kartları (Flashcards) hazırlanıyor...</div>';

  try {
    const payload = await collectPdfPagesPayload(s, e, 6);
    const chosenModel = document.getElementById('prModelSelect')?.value || '';
    const parts = [...payload.parts, {
      text: `"${prTitle}" kaynağının ${payload.start}–${payload.end}. sayfalarından ezberlemeye/tekrara uygun 8 adet Bilgi Kartı (Flashcard) oluştur.
${payload.combinedText ? 'Sayfa Metinleri:\n' + payload.combinedText : ''}
SADECE geçerli JSON döndür:
{"cards":[{"front":"Soru / Kelime / Kavram","back":"Net cevap / Türkçe anlamı / Kısa örnek"}]}`
    }];
    const aiRes = await geminiGenerateJsonWithFallback(parts, { temperature: 0.3, preferredModel: chosenModel });
    let cleaned = String(aiRes.text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
    const fb = cleaned.indexOf('{'); const lb = cleaned.lastIndexOf('}');
    if (fb !== -1 && lb > fb) cleaned = cleaned.slice(fb, lb + 1);
    const parsed = JSON.parse(cleaned);
    prLastFlashcards = Array.isArray(parsed.cards) ? parsed.cards : [];
    if (prLastFlashcards.length === 0) throw new Error('Kart oluşturulamadı.');

    if (out) {
      out.innerHTML = `
        <div class="pr-nlm-card">
          <div style="font-weight:800; font-size:13.5px; margin-bottom:8px;">🃏 Bilgi Kartları (Cevabı görmek için karta tıkla)</div>
          <div class="pr-fc-grid">
            ${prLastFlashcards.map((c, idx) => `
              <div class="pr-fc-card" onclick="this.classList.toggle('flipped')">
                <div class="pr-fc-front"><span class="badge" style="margin-bottom:4px;">#${idx + 1}</span><div>${esc(c.front)}</div></div>
                <div class="pr-fc-back"><b>Cevap:</b> ${esc(c.back)}</div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }
  } catch (err) {
    if (out) out.innerHTML = `<div class="exam-notice-box">⚠️ Kart oluşturulamadı: ${esc(err.message)}</div>`;
  }
}

async function runPrGenerateQuiz() {
  const out = document.getElementById('prQuizOutput');
  const s = document.getElementById('prQuizStart')?.value;
  const e = document.getElementById('prQuizEnd')?.value;
  const count = Math.max(3, Math.min(15, Number(document.getElementById('prQuizCount')?.value) || 5));
  const diff = document.getElementById('prQuizDiff')?.value || 'Karışık';
  if (out) out.innerHTML = `<div class="exam-notice-box">⏳ Seçilen sayfalardan ${count} soruluk test hazırlanıyor...</div>`;

  try {
    const payload = await collectPdfPagesPayload(s, e, 8);
    const chosenModel = document.getElementById('prModelSelect')?.value || '';
    const parts = [...payload.parts, {
      text: `"${prTitle}" kaynağının ${payload.start}–${payload.end}. sayfalarındaki bilgilere dayanarak ${count} adet özgün, kaliteli çoktan seçmeli test sorusu oluştur. Zorluk: ${diff}.
${payload.combinedText ? 'Sayfa Metinleri:\n' + payload.combinedText : ''}

SADECE geçerli JSON döndür:
{
  "title": "Test Başlığı",
  "questions": [
    {
      "question": "Soru metni",
      "options": {"A":"...", "B":"...", "C":"...", "D":"...", "E":"..."},
      "answer": "C",
      "explanation": "Kısa ve net çözüm açıklaması"
    }
  ]
}`
    }];

    const aiRes = await geminiGenerateJsonWithFallback(parts, { temperature: 0.35, preferredModel: chosenModel });
    let cleaned = String(aiRes.text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
    const fb = cleaned.indexOf('{'); const lb = cleaned.lastIndexOf('}');
    if (fb !== -1 && lb > fb) cleaned = cleaned.slice(fb, lb + 1);
    const parsed = JSON.parse(cleaned);
    const qs = Array.isArray(parsed.questions) ? parsed.questions : [];
    if (qs.length === 0) throw new Error('Test sorusu üretilemedi.');

    prQuizState = {
      title: parsed.title || `${prTitle} Testi (s.${payload.start}-${payload.end})`,
      range: `s.${payload.start}-${payload.end}`,
      questions: qs,
      picks: Array(qs.length).fill(''),
      graded: false
    };
    renderPrQuizUI();
  } catch (err) {
    if (out) out.innerHTML = `<div class="exam-notice-box">⚠️ Test oluşturulamadı: ${esc(err.message)}</div>`;
  }
}

function pickPrQuizOption(qIdx, letter) {
  if (!prQuizState || prQuizState.graded) return;
  prQuizState.picks[qIdx] = prQuizState.picks[qIdx] === letter ? '' : letter;
  renderPrQuizUI();
}

function gradePrQuiz() {
  if (!prQuizState) return;
  prQuizState.graded = true;
  renderPrQuizUI();
}

function renderPrQuizUI() {
  const out = document.getElementById('prQuizOutput');
  if (!out || !prQuizState) return;

  let summaryBanner = '';
  if (prQuizState.graded) {
    let d = 0, y = 0, b = 0;
    prQuizState.questions.forEach((q, i) => {
      const p = prQuizState.picks[i];
      if (!p) b++;
      else if (p === String(q.answer || '').toUpperCase().trim()) d++;
      else y++;
    });
    const net = (d - y * 0.25).toFixed(2);
    summaryBanner = `
      <div class="exam-notice-box" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <strong>🏁 Sonuç: ✅ ${d} Doğru • ❌ ${y} Yanlış • ⬜ ${b} Boş • 🎯 ${net} Net</strong>
        <button type="button" class="btn btn-sm btn-soft" onclick="savePrQuizToNotebook()">📓 Not Defterine Kaydet</button>
      </div>
    `;
  }

  const qHtml = prQuizState.questions.map((q, qi) => {
    const ans = String(q.answer || '').toUpperCase().trim();
    const pick = prQuizState.picks[qi];
    const opts = ['A', 'B', 'C', 'D', 'E'].filter(k => q.options && q.options[k]).map(k => {
      let cls = 'pr-quiz-opt';
      if (!prQuizState.graded && pick === k) cls += ' selected';
      if (prQuizState.graded) {
        if (k === ans) cls += ' is-correct';
        else if (pick === k && k !== ans) cls += ' is-wrong';
      }
      return `<button type="button" class="${cls}" onclick="pickPrQuizOption(${qi}, '${k}')"><b>${k})</b> ${esc(q.options[k])}</button>`;
    }).join('');

    return `
      <div class="pr-nlm-card">
        <div style="font-weight:800; font-size:13px; margin-bottom:7px;">${qi + 1}. ${esc(q.question)}</div>
        <div style="display:flex; flex-direction:column; gap:5px;">${opts}</div>
        ${prQuizState.graded && q.explanation ? `<div style="margin-top:8px; padding:8px 10px; border-radius:9px; background:var(--accent-soft); font-size:12px; line-height:1.45;"><b>🔑 Çözüm (${ans}):</b> ${esc(q.explanation)}</div>` : ''}
      </div>
    `;
  }).join('');

  out.innerHTML = `
    ${summaryBanner}
    ${qHtml}
    ${!prQuizState.graded ? `<button type="button" class="btn btn-primary" style="width:100%;" onclick="gradePrQuiz()">✅ Testi Değerlendir & Cevapları Gör</button>` : ''}
  `;
}

function savePrQuizToNotebook() {
  if (!prQuizState || typeof saveStructuredNoteToNotebook !== 'function') return;
  const text = prQuizState.questions.map((q, i) =>
    `${i + 1}. ${q.question}\nDoğru Cevap: ${q.answer} — ${q.explanation || ''}`
  ).join('\n\n');
  saveStructuredNoteToNotebook({
    notebook: prTitle,
    title: `${prQuizState.title}`,
    content: text,
    tags: [prMode === 'photo' ? 'Fotoğraf Test' : 'PDF Test', prQuizState.range]
  });
  showToast('Test ve çözümleri Not Defterine kaydedildi! 📓');
}

// =========================================================
// 7. KLAVYE KISAYOLLARI & CTRL+V FOTOĞRAF YAPIŞTIRMA
// =========================================================
document.addEventListener('keydown', e => {
  const overlay = document.getElementById('pdfReaderOverlay');
  if (!overlay || !overlay.classList.contains('open')) return;
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (e.key === 'ArrowRight') goPrPage(prPageNum + 1);
  else if (e.key === 'ArrowLeft') goPrPage(prPageNum - 1);
});

document.addEventListener('paste', async e => {
  const overlay = document.getElementById('pdfReaderOverlay');
  if (!overlay || !overlay.classList.contains('open')) return;
  const items = e.clipboardData && e.clipboardData.items;
  if (!items) return;
  for (const item of items) {
    if (item.type && item.type.startsWith('image/')) {
      const file = item.getAsFile();
      if (file) {
        e.preventDefault();
        const dataUrl = await readImageFileAsDataUrl(file);
        if (prMode === 'photo') {
          prPhotoPages.push({ dataUrl, name: `Yapıştırılan #${prPhotoPages.length + 1}` });
          prTotalPages = prPhotoPages.length;
          document.getElementById('prPageTotalLabel').textContent = `/ ${prTotalPages}`;
          prPageNum = prTotalPages;
          await renderPrCurrentPage();
          showToast(`Fotoğraf sayfa ${prTotalPages} olarak eklendi! 🖼️`);
        } else {
          await openStudyReaderWithPhotoDataUrl(dataUrl, 'Yapıştırılan Fotoğraf');
        }
      }
      break;
    }
  }
});
// === [BITIS: PDF_OKUYUCU_VE_AI_STUDYO] ===
