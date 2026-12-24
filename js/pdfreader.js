// =========================================================
// MODUL: pdfreader.js — İnteraktif PDF Kitap Okuyucu (Kalem/Silgi + Kayıtlı Notlar)
//                       & NotebookLM AI Stüdyo (Çok Sayfalı Hafızalı AI Eğitmen, Özet, Harita, Kart, Test)
// Unity karşılığı: PdfStudyStudioController
// =========================================================

// === [BASLA: PDF_OKUYUCU_VE_AI_STUDYO] ===
const PR_DB_NAME = 'yks_studyo_pdf_reader_v1';
const PR_STORE_INK = 'ink_pages';
const PR_STORE_META = 'book_meta';
const PR_MAX_MEMORY_PAGES = 4;

let prDoc = null;
let prSourceId = '';
let prTitle = '';
let prPageNum = 1;
let prTotalPages = 1;
let prZoom = 1.0;
let prBookmarks = [];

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
let prTutorHistory = []; // { role: 'user'|'model', text }
let prTutorBusy = false;
let prActiveAiTab = 'tutor'; // 'tutor' | 'notebooklm' | 'quiz'
let prLastSummary = null;
let prLastMindMap = null;
let prLastFlashcards = [];
let prQuizState = null;

// =========================================================
// 1. INDEXEDDB (SAYFA BAZLI KALEM NOTLARI & YER İMLERİ)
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

// =========================================================
// 2. OKUYUCUYU AÇMA (PDF BANKAM / ÖZEL ALAN / YEREL DOSYA)
// =========================================================
async function openPdfReaderFromBank(bookId, startPage = null) {
  try {
    showToast('PDF kitabı açılıyor... 📖');
    await ensurePdfBooksLoaded();
    const book = pdfBooksCache.find(b => b.id === bookId);
    const doc = await getPdfDocumentForBook(bookId);
    await launchPdfReaderWithDoc(doc, 'bank_' + bookId, book ? book.title : 'PDF Kitabı', startPage);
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
  const file = event?.target?.files?.[0];
  if (event?.target) event.target.value = '';
  if (!file) return;
  try {
    showToast('PDF yükleniyor... 📖');
    const buf = await file.arrayBuffer();
    const doc = await openPdfBytesSafe(new Uint8Array(buf));
    const safeId = 'local_' + file.name.replace(/[^\w]+/g, '_') + '_' + file.size;
    await launchPdfReaderWithDoc(doc, safeId, file.name.replace(/\.pdf$/i, ''), 1);
  } catch (err) {
    showToast('PDF açılamadı: ' + (err.message || err));
  }
}

async function launchPdfReaderWithDoc(doc, sourceId, title, startPage = null) {
  prDoc = doc;
  prSourceId = sourceId;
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
  const initPage = startPage ? Number(startPage) : (meta?.lastPage || 1);
  prPageNum = Math.max(1, Math.min(prTotalPages, Math.round(initPage)));

  document.getElementById('prBookTitle').textContent = prTitle;
  document.getElementById('prPageTotalLabel').textContent = `/ ${prTotalPages}`;
  document.getElementById('pdfReaderOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';

  if (typeof toggleChat === 'function') toggleChat(false);
  bindPrCanvasEvents();
  setPrTool('pen');
  switchPrAiTab('tutor');
  renderPrTutorMessages();
  await renderPrCurrentPage();
}

function closePdfReader() {
  document.getElementById('pdfReaderOverlay')?.classList.remove('open');
  document.body.style.overflow = '';
}

function togglePrAiPanel(forceOpen = null) {
  const panel = document.getElementById('prAiSidePanel');
  if (!panel) return;
  const next = forceOpen !== null ? forceOpen : !panel.classList.contains('open');
  panel.classList.toggle('open', next);
  if (next) {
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
// 3. SAYFA RENDER, METİN ÇIKARMA & ÇOK SAYFALI HAFIZA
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

async function renderPrCurrentPage() {
  if (!prDoc) return;
  const pageInput = document.getElementById('prPageInput');
  if (pageInput) {
    pageInput.value = String(prPageNum);
    pageInput.max = String(prTotalPages);
  }

  // Update range defaults in NotebookLM & Quiz tabs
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

  await prDbPut(PR_STORE_META, { id: prSourceId, lastPage: prPageNum, bookmarks: prBookmarks });

  const page = await prDoc.getPage(prPageNum);
  const vp1 = page.getViewport({ scale: 1 });
  const baseTargetW = Math.min(980, Math.max(640, (window.innerWidth - 60) * 1.15));
  const scale = Math.min(2.4, Math.max(0.9, (baseTargetW / vp1.width) * prZoom));
  const viewport = page.getViewport({ scale });

  const pdfCanvas = document.getElementById('prPdfCanvas');
  const inkCanvas = document.getElementById('prInkCanvas');
  const stage = document.getElementById('prPageStage');
  if (!pdfCanvas || !inkCanvas || !stage) return;

  pdfCanvas.width = Math.round(viewport.width);
  pdfCanvas.height = Math.round(viewport.height);
  const ctx = pdfCanvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, pdfCanvas.width, pdfCanvas.height);

  await page.render({ canvasContext: ctx, viewport }).promise;

  // Capture image + text for AI Tutor rolling memory
  prCurrentPageDataUrl = pdfCanvas.toDataURL('image/jpeg', 0.78);
  prCurrentPageText = await extractPdfPageTextSafe(page);

  // Compact thumbnail for older memory slots (when PDF is scanned / low text)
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

  // Load saved strokes for this page
  const savedInk = await prDbGet(PR_STORE_INK, `${prSourceId}::${prPageNum}`);
  prStrokes = Array.isArray(savedInk?.strokes) ? savedInk.strokes : [];

  stage.style.width = `${Math.round(vp1.width * Math.min(1.6, Math.max(0.65, (Math.min(860, window.innerWidth - 44) / vp1.width) * prZoom)))}px`;
  syncPrInkCanvasSize();

  const ws = document.getElementById('prCanvasScroll');
  if (ws) ws.scrollTop = 0;
}

function goPrPage(nextPage) {
  if (!prDoc) return;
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
  await prDbPut(PR_STORE_META, { id: prSourceId, lastPage: prPageNum, bookmarks: prBookmarks });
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
// 5. ÇOK SAYFALI HAFIZALI AI EĞİTMEN ("BU SAYFADA ASİSTANLA ÇALIŞ")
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

function renderPrTutorMessages() {
  const box = document.getElementById('prTutorMessages');
  if (!box) return;
  if (prTutorHistory.length === 0) {
    const name = state?.companion?.name || 'Hana';
    box.innerHTML = `
      <div class="msg msg-bot">
        Merhaba! Ben ${esc(name)} 📖<br>Şu an <b>${esc(prTitle)}</b> kitabının <b>${prPageNum}. sayfasını</b> canlı olarak görüyorum ve son gezdiğin birkaç sayfayı da aklımda tutuyorum.<br>Aşağıdaki hızlı butonlara basabilir ya da bu sayfayla ilgili istediğini sorabilirsin!
      </div>
    `;
    return;
  }
  box.innerHTML = prTutorHistory.map((m, idx) => `
    <div class="msg ${m.role === 'user' ? 'msg-user' : 'msg-bot'}">
      ${esc(m.text)}
      ${m.role === 'model' ? `<div style="margin-top:6px;"><button type="button" class="btn btn-sm" style="min-height:24px; padding:2px 8px; font-size:11px;" onclick="savePrTutorReplyToNotebook(${idx})">📓 Not Defterine Kaydet</button></div>` : ''}
    </div>
  `).join('');
  box.scrollTop = box.scrollHeight;
}

function savePrTutorReplyToNotebook(idx) {
  const m = prTutorHistory[idx];
  if (!m || typeof saveStructuredNoteToNotebook !== 'function') return;
  saveStructuredNoteToNotebook({
    notebook: prTitle,
    title: `${prTitle} — s.${prPageNum} Çalışma Notu`,
    content: m.text,
    tags: ['PDF', `s.${prPageNum}`]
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
      ? priorPages.map(m => `[Önceki Sayfa s.${m.pageNum}]: ${m.text || '(Görsel sayfa - aşağıda eklendi)'}`).join('\n')
      : 'Henüz önceki sayfa yok.';

    const systemPrompt = `Sen "${name}" adlı canlı çalışma arkadaşısın. Şu an öğrenciyle birlikte "${prTitle}" adlı PDF kitabının ${prPageNum}. sayfası (toplam ${prTotalPages} sayfa) üzerinde çalışıyorsun.
Kişilik:
${persona}

ÖNCEKİ SAYFA HAFIZAN (Bağlamı kaybetme, önceki sayfalara atıf yapabilirsin):
${memoryTextBlock}

KURALLAR:
- Öğrencinin şu an açık olan ${prPageNum}. sayfasının görselini ve metnini doğrudan görüyorsun.
- İngilizce/dil kitabıysa kelimeleri, gramer kurallarını, örnek cümleleri ve alıştırmaları açık ve öğretici anlat.
- Soru/alıştırma sorulduysa adım adım net çöz.
- Doğal, sıcak ve sade Türkçe yaz; gereksiz JSON etiketi ekleme.`;

    const parts = [];
    // Attach compact thumbs of up to 2 recent scanned pages without text
    for (const pm of priorPages.slice(-2)) {
      if (pm.thumbUrl && pm.thumbUrl.includes(',')) {
        parts.push({ text: `Önceki sayfa görseli (Sayfa ${pm.pageNum}):` });
        parts.push({ inline_data: { mime_type: 'image/jpeg', data: pm.thumbUrl.split(',')[1] } });
      }
    }
    // Attach current page full clarity image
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

    const candidates = await getGeminiFallbackCandidates('');
    let reply = '';
    for (let i = 0; i < candidates.length; i++) {
      const modelId = candidates[i];
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts }],
          generationConfig: { temperature: 0.45 }
        })
      });
      if (res.ok) {
        const data = await res.json();
        const outParts = data?.candidates?.[0]?.content?.parts || [];
        const txtPart = outParts.find(p => !p.thought && typeof p.text === 'string') || outParts.find(p => typeof p.text === 'string');
        if (txtPart?.text) { reply = txtPart.text.trim(); break; }
      } else if (i === candidates.length - 1) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error?.message || `HTTP ${res.status}`);
      }
    }

    prTutorHistory.push({ role: 'model', text: reply || 'Bu sayfayı inceledim, başka ne sorarsın?' });
    if (prTutorHistory.length > 30) prTutorHistory = prTutorHistory.slice(-30);
  } catch (err) {
    prTutorHistory.push({ role: 'model', text: '⚠️ Yanıt alınamadı: ' + (err.message || 'Bağlantını kontrol et.') });
  } finally {
    prTutorBusy = false;
    document.getElementById('prTutorTyping')?.remove();
    renderPrTutorMessages();
  }
}

// =========================================================
// 6. NOTEBOOKLM STÜDYO (SAYFA ARALIĞINDAN ÖZET, ZİHİN HARİTASI, KARTLAR, TEST)
// =========================================================
async function collectPdfPagesPayload(startPg, endPg, maxPages = 8) {
  if (!prDoc) throw new Error('Açık PDF yok.');
  const s = Math.max(1, Math.min(prTotalPages, Number(startPg) || prPageNum));
  const e = Math.max(s, Math.min(prTotalPages, Number(endPg) || s));
  if (e - s + 1 > maxPages) {
    throw new Error(`Tek seferde en fazla ${maxPages} sayfa seçebilirsin (${s}–${s + maxPages - 1}).`);
  }

  const parts = [];
  let combinedText = '';
  for (let p = s; p <= e; p++) {
    const page = await prDoc.getPage(p);
    const txt = await extractPdfPageTextSafe(page);
    if (txt.length >= 160) {
      combinedText += `\n--- Sayfa ${p} ---\n${txt.slice(0, 3200)}\n`;
    } else {
      // Scanned or image-rich page: render JPEG so Gemini reads visually!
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
    const parts = [...payload.parts, {
      text: `Sen NotebookLM tarzında çalışan üst düzey bir ders çalışma asistanısın.
"${prTitle}" kitabının ${payload.start}–${payload.end}. sayfalarını analiz et ve kapsamlı ama akıcı bir çalışma rehberi çıkar.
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

    const aiRes = await geminiGenerateJsonWithFallback(parts, { temperature: 0.25 });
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
    tags: ['PDF Özeti', prLastSummary.range],
    mindMap: prLastMindMap || null
  });
  showToast('PDF özeti Not Defterine kaydedildi! 📓✨');
}

async function runPrNotebookLmMindMap() {
  const out = document.getElementById('prNlmOutput');
  const s = document.getElementById('prNlmStart')?.value;
  const e = document.getElementById('prNlmEnd')?.value;
  if (out) out.innerHTML = '<div class="exam-notice-box">⏳ Zihin haritası çıkarılıyor...</div>';

  try {
    const payload = await collectPdfPagesPayload(s, e, 6);
    const parts = [...payload.parts, {
      text: `"${prTitle}" kitabının ${payload.start}–${payload.end}. sayfaları için net, Türkçe bir Zihin Haritası (Mind Map) çıkar.
${payload.combinedText ? 'Sayfa Metinleri:\n' + payload.combinedText : ''}
SADECE geçerli JSON döndür:
{"root":"Ana Konu","branches":[{"title":"Dal 1","color":"#e15b91","children":["Alt madde 1","Alt madde 2"]}]}`
    }];
    const aiRes = await geminiGenerateJsonWithFallback(parts, { temperature: 0.25 });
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
    content: `${prTitle} kitabının ${s}-${e}. sayfalarından çıkarılan zihin haritası.`,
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
    const parts = [...payload.parts, {
      text: `"${prTitle}" kitabının ${payload.start}–${payload.end}. sayfalarından ezberlemeye/tekrara uygun 8 adet Bilgi Kartı (Flashcard) oluştur.
${payload.combinedText ? 'Sayfa Metinleri:\n' + payload.combinedText : ''}
SADECE geçerli JSON döndür:
{"cards":[{"front":"Soru / Kelime / Kavram","back":"Net cevap / Türkçe anlamı / Kısa örnek"}]}`
    }];
    const aiRes = await geminiGenerateJsonWithFallback(parts, { temperature: 0.3 });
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
    const parts = [...payload.parts, {
      text: `"${prTitle}" kitabının ${payload.start}–${payload.end}. sayfalarındaki bilgilere dayanarak ${count} adet özgün, kaliteli çoktan seçmeli test sorusu oluştur. Zorluk: ${diff}.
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

    const aiRes = await geminiGenerateJsonWithFallback(parts, { temperature: 0.35 });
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
    tags: ['PDF Test', prQuizState.range]
  });
  showToast('Test ve çözümleri Not Defterine kaydedildi! 📓');
}

// =========================================================
// 7. KLAVYE KISAYOLLARI (OK TUŞLARI İLE SAYFA GEÇİŞİ)
// =========================================================
document.addEventListener('keydown', e => {
  const overlay = document.getElementById('pdfReaderOverlay');
  if (!overlay || !overlay.classList.contains('open')) return;
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (e.key === 'ArrowRight') goPrPage(prPageNum + 1);
  else if (e.key === 'ArrowLeft') goPrPage(prPageNum - 1);
});
// === [BITIS: PDF_OKUYUCU_VE_AI_STUDYO] ===
