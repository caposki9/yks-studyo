// =========================================================
// MODUL: pdfbank.js — PDF Soru Bankası Deposu, PDF.js & AI İçindekiler İndeksleyici
// Unity karşılığı: BookLibraryManager / PdfRenderer
// =========================================================

// === [BASLA: PDF_BANK_MODULU] ===
const PDF_DB_NAME = 'yks_studyo_pdfbank_db_v1';
const PDF_STORE_BOOKS = 'books';
const PDF_STORE_FILES = 'files';
const PDF_STORE_CROPS = 'cropped_questions';
const PDF_STORE_PAGES = 'page_images';
const PDFJS_CDN_MAIN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
const PDFJS_CDN_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

let pdfBooksCache = [];
let pdfBooksLoaded = false;
let activePdfBookId = null;
let editingTocDraft = [];
let pdfJsLoadPromise = null;
const pdfDocMemCache = new Map();

// =========================================================
// 1. PDF.js TEMBEL YÜKLEYİCİ (Sadece PDF gerektiğinde 1 kez yüklenir)
// =========================================================
function ensurePdfJsLoaded() {
  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_CDN_WORKER;
    return Promise.resolve(window.pdfjsLib);
  }
  if (pdfJsLoadPromise) return pdfJsLoadPromise;

  pdfJsLoadPromise = new Promise((resolve, reject) => {
    const sc = document.createElement('script');
    sc.src = PDFJS_CDN_MAIN;
    sc.onload = () => {
      if (window.pdfjsLib) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_CDN_WORKER;
        resolve(window.pdfjsLib);
      } else {
        pdfJsLoadPromise = null;
        reject(new Error('PDF.js başlatılamadı'));
      }
    };
    sc.onerror = () => {
      pdfJsLoadPromise = null;
      reject(new Error('PDF.js indirilemedi (İnternet bağlantını kontrol et)'));
    };
    document.head.appendChild(sc);
  });
  return pdfJsLoadPromise;
}

async function openPdfBytesSafe(uint8Data) {
  const pdfjs = await ensurePdfJsLoaded();
  try {
    return await pdfjs.getDocument({ data: uint8Data.slice() }).promise;
  } catch (workerErr) {
    return await pdfjs.getDocument({ data: uint8Data.slice(), disableWorker: true }).promise;
  }
}

// =========================================================
// 2. INDEXEDDB VERİTABANI (KİTAP METADATA + PDF BLOB AYRI DEPO)
// =========================================================
function openPdfBankDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('Tarayıcı IndexedDB desteklemiyor'));
      return;
    }
    const req = indexedDB.open(PDF_DB_NAME, 1);
    req.onupgradeneeded = e => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(PDF_STORE_BOOKS)) db.createObjectStore(PDF_STORE_BOOKS, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(PDF_STORE_FILES)) db.createObjectStore(PDF_STORE_FILES, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(PDF_STORE_CROPS)) db.createObjectStore(PDF_STORE_CROPS, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(PDF_STORE_PAGES)) db.createObjectStore(PDF_STORE_PAGES, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('PDF veritabanı açılamadı'));
  });
}

async function pdfDbGetAll(storeName) {
  const db = await openPdfBankDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
    req.onerror = () => reject(req.error);
  });
}

async function pdfDbGet(storeName, key) {
  const db = await openPdfBankDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).get(key);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

async function pdfDbPut(storeName, value) {
  const db = await openPdfBankDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

async function pdfDbDelete(storeName, key) {
  const db = await openPdfBankDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

async function ensurePdfBooksLoaded() {
  if (pdfBooksLoaded) return pdfBooksCache;
  try {
    pdfBooksCache = await pdfDbGetAll(PDF_STORE_BOOKS);
    pdfBooksCache.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  } catch (e) {
    pdfBooksCache = [];
  }
  pdfBooksLoaded = true;
  return pdfBooksCache;
}

// =========================================================
// 3. PDF SAYFA RENDER MOTORU (6A + 6B ORTAK KULLANIM)
// =========================================================
async function getPdfDocumentForBook(bookId) {
  if (pdfDocMemCache.has(bookId)) return pdfDocMemCache.get(bookId);
  const fileRec = await pdfDbGet(PDF_STORE_FILES, bookId);
  if (!fileRec || !fileRec.blob) throw new Error('Kitap PDF dosyası bulunamadı.');
  const buf = await fileRec.blob.arrayBuffer();
  const doc = await openPdfBytesSafe(new Uint8Array(buf));
  pdfDocMemCache.set(bookId, doc);
  return doc;
}

async function renderPdfPageToDataUrl(bookId, pdfPageNum, maxWidth = 1280, quality = 0.8) {
  const doc = await getPdfDocumentForBook(bookId);
  const safePage = Math.max(1, Math.min(doc.numPages, Math.round(Number(pdfPageNum) || 1)));
  const page = await doc.getPage(safePage);
  const vp1 = page.getViewport({ scale: 1 });
  const scale = Math.min(2.2, Math.max(0.8, maxWidth / vp1.width));
  const viewport = page.getViewport({ scale });

  const c = document.createElement('canvas');
  c.width = Math.round(viewport.width);
  c.height = Math.round(viewport.height);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);

  await page.render({ canvasContext: ctx, viewport }).promise;
  return {
    dataUrl: c.toDataURL('image/jpeg', quality),
    width: c.width,
    height: c.height,
    pdfPageNum: safePage
  };
}

// =========================================================
// 4. KÜTÜPHANE ARAYÜZÜ & KİTAP YÜKLEME
// =========================================================
async function openPdfBankModal() {
  await ensurePdfBooksLoaded();
  showPdfBankListView();
  openModal('pdfBankModal');
}

function showPdfBankListView() {
  document.getElementById('pdfBankListView').style.display = 'block';
  document.getElementById('pdfBankUploadView').style.display = 'none';
  document.getElementById('pdfBankTocView').style.display = 'none';
  renderPdfBookList();
}

function formatFileMB(bytes) {
  const mb = (Number(bytes) || 0) / (1024 * 1024);
  return mb < 1 ? `${Math.round((bytes || 0) / 1024)} KB` : `${mb.toFixed(1)} MB`;
}

async function renderPdfBookList() {
  await ensurePdfBooksLoaded();
  const listEl = document.getElementById('pdfBookList');
  if (!listEl) return;

  if (pdfBooksCache.length === 0) {
    listEl.innerHTML = `
      <div style="text-align:center; padding:32px 16px; color:var(--text-muted); background:var(--bg-subtle); border-radius:16px; border:1px dashed var(--border);">
        <div style="font-size:32px; margin-bottom:8px;">📚</div>
        <strong style="color:var(--text-main);">Henüz yüklü PDF soru bankan yok</strong>
        <div style="font-size:12.5px; margin-top:5px;">Matematik, Geometri veya Fen PDF soru bankalarını yükleyip konularını saniyeler içinde indeksleyebilirsin.</div>
      </div>
    `;
    return;
  }

  let cropsAll = [];
  try { cropsAll = await pdfDbGetAll(PDF_STORE_CROPS); } catch (e) {}

  listEl.innerHTML = pdfBooksCache.map(b => {
    const tocLen = Array.isArray(b.toc) ? b.toc.length : 0;
    const bookCrops = cropsAll.filter(c => c.bookId === b.id);
    const solvedCrops = bookCrops.filter(c => (c.usedCount || 0) > 0).length;
    return `
      <div class="pdf-book-card">
        <div class="pdf-book-info">
          <div class="pdf-book-title">${esc(b.title)}</div>
          <div class="pdf-book-meta">
            <span class="badge" style="color:var(--accent)">${esc(b.exam)}</span>
            <span class="badge">${esc(b.subject)}</span>
            • ${b.pageCount || '?'} sayfa • ${formatFileMB(b.fileSize)} • ${tocLen} konu${bookCrops.length ? ` • ${bookCrops.length} kırpılmış soru (${solvedCrops} çözüldü)` : ''}
          </div>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
        <button type="button" class="btn btn-primary btn-sm" onclick="closeModal('pdfBankModal'); openExamBuilderWithSource('pdf', '${b.id}')">📝 Deneme Yap</button>  
        <button type="button" class="btn btn-soft btn-sm" onclick="openPdfTocEditor('${b.id}')">🗂️ Konu Haritası</button>
          <button type="button" class="btn btn-danger btn-sm" onclick="deletePdfBook('${b.id}')">🗑️ Sil</button>
        </div>
      </div>
    `;
  }).join('');
}

function openPdfUploadForm() {
  document.getElementById('pdfFileInput').value = '';
  document.getElementById('pdfFileInfo').textContent = '';
  document.getElementById('pdfBookTitleInput').value = '';
  document.getElementById('pdfBankListView').style.display = 'none';
  document.getElementById('pdfBankUploadView').style.display = 'block';
  document.getElementById('pdfBankTocView').style.display = 'none';
}

function onPdfFilePicked(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const baseName = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim();
  const titleEl = document.getElementById('pdfBookTitleInput');
  if (titleEl && !titleEl.value.trim()) titleEl.value = baseName;

  const n = trNorm(baseName);
  const examSel = document.getElementById('pdfBookExamInput');
  const subjSel = document.getElementById('pdfBookSubjectInput');
  if (examSel) examSel.value = n.includes('ayt') ? 'AYT' : 'TYT';
  if (subjSel) {
    if (n.includes('geo')) subjSel.value = 'Geometri';
    else if (n.includes('mat') || n.includes('prob')) subjSel.value = 'Matematik';
    else if (n.includes('fiz')) subjSel.value = 'Fizik';
    else if (n.includes('kim')) subjSel.value = 'Kimya';
    else if (n.includes('biyo')) subjSel.value = 'Biyoloji';
    else if (n.includes('turk') || n.includes('parag')) subjSel.value = 'Türkçe';
  }
  document.getElementById('pdfFileInfo').textContent = `Seçilen dosya: ${file.name} (${formatFileMB(file.size)})`;
}

async function saveNewPdfBook(e) {
  e.preventDefault();
  const file = document.getElementById('pdfFileInput').files[0];
  const title = document.getElementById('pdfBookTitleInput').value.trim();
  const exam = document.getElementById('pdfBookExamInput').value;
  const subject = document.getElementById('pdfBookSubjectInput').value;
  if (!file || !title) return;

  const btn = document.getElementById('pdfSaveBookBtn');
  btn.disabled = true;
  btn.textContent = '⏳ PDF analiz ediliyor...';

  try {
    if (navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().catch(() => {});
    }
    const buf = await file.arrayBuffer();
    const doc = await openPdfBytesSafe(new Uint8Array(buf));
    const pageCount = doc.numPages;

    const bookId = 'pdf_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    const meta = {
      id: bookId,
      title,
      exam,
      subject,
      pageCount,
      pageOffset: 0,
      toc: [],
      fileSize: file.size,
      createdAt: Date.now()
    };

    await pdfDbPut(PDF_STORE_FILES, { id: bookId, blob: file });
    await pdfDbPut(PDF_STORE_BOOKS, meta);
    pdfDocMemCache.set(bookId, doc);

    pdfBooksCache.unshift(meta);
    showToast(`"${title}" (${pageCount} sayfa) yüklendi! 📚`);
    openPdfTocEditor(bookId);
  } catch (err) {
    showToast('PDF yüklenemedi: ' + (err.message || 'Dosya bozuk veya şifreli olabilir.'));
  } finally {
    btn.disabled = false;
    btn.textContent = '💾 Kitabı Yükle & Konu Haritasına Geç';
  }
}

async function deletePdfBook(bookId) {
  const b = pdfBooksCache.find(x => x.id === bookId);
  if (!b) return;
  if (!confirm(`"${b.title}" kitabı ve kırpılmış soru önbelleği silinsin mi?`)) return;

  await pdfDbDelete(PDF_STORE_BOOKS, bookId);
  await pdfDbDelete(PDF_STORE_FILES, bookId);
  pdfDocMemCache.delete(bookId);

  try {
    const crops = await pdfDbGetAll(PDF_STORE_CROPS);
    for (const c of crops) {
      if (c.bookId === bookId) await pdfDbDelete(PDF_STORE_CROPS, c.id);
    }
    const pages = await pdfDbGetAll(PDF_STORE_PAGES);
    for (const p of pages) {
      if (p.id && p.id.startsWith(bookId + '_')) await pdfDbDelete(PDF_STORE_PAGES, p.id);
    }
  } catch (e) {}

  pdfBooksCache = pdfBooksCache.filter(x => x.id !== bookId);
  renderPdfBookList();
  showToast('PDF soru bankası silindi.');
}

// =========================================================
// 5. KONU HARİTASI (İÇİNDEKİLER) & GEMİNİ OTOMATİK İNDEKSLEME
// =========================================================
function openPdfTocEditor(bookId) {
  const b = pdfBooksCache.find(x => x.id === bookId);
  if (!b) return;
  activePdfBookId = bookId;
  editingTocDraft = Array.isArray(b.toc) ? b.toc.map(t => ({ ...t })) : [];

  document.getElementById('pdfTocBookName').textContent = b.title;
  document.getElementById('pdfTocBookMeta').textContent = `${b.exam} • ${b.subject} • Toplam ${b.pageCount} PDF sayfası`;
  document.getElementById('pdfOffsetInput').value = String(b.pageOffset || 0);
  document.getElementById('pdfTocStartPg').max = b.pageCount;
  document.getElementById('pdfTocEndPg').max = b.pageCount;
  document.getElementById('pdfPreviewBox').style.display = 'none';

  document.getElementById('pdfBankListView').style.display = 'none';
  document.getElementById('pdfBankUploadView').style.display = 'none';
  document.getElementById('pdfBankTocView').style.display = 'block';
  renderPdfTocRows();
}

function renderPdfTocRows() {
  const listEl = document.getElementById('pdfTocList');
  if (!listEl) return;
  if (editingTocDraft.length === 0) {
    listEl.innerHTML = '<div style="text-align:center; padding:16px; font-size:12.5px; color:var(--text-muted);">Henüz konu yok. Yukarıdan <b>"✨ İçindekileri AI ile Oku"</b> butonuna bas ya da elle satır ekle.</div>';
    return;
  }
  listEl.innerHTML = editingTocDraft.map((row, idx) => `
    <div class="pdf-toc-row">
      <input type="text" class="input" value="${esc(row.topic)}" placeholder="Konu adı" oninput="editingTocDraft[${idx}].topic = this.value">
      <input type="number" class="input" min="1" value="${row.startPage}" title="Başlangıç sayfa" oninput="editingTocDraft[${idx}].startPage = Number(this.value) || 1">
      <input type="number" class="input" min="1" value="${row.endPage}" title="Bitiş sayfa" oninput="editingTocDraft[${idx}].endPage = Number(this.value) || 1">
      <button type="button" class="btn btn-icon btn-danger" style="width:30px;height:30px;min-height:30px;" onclick="removePdfTocRow(${idx})">✕</button>
    </div>
  `).join('');
}

function addManualPdfTocRow() {
  const lastEnd = editingTocDraft.length ? (Number(editingTocDraft[editingTocDraft.length - 1].endPage) || 1) + 1 : 1;
  editingTocDraft.push({ topic: '', startPage: lastEnd, endPage: lastEnd + 10 });
  renderPdfTocRows();
}

function removePdfTocRow(idx) {
  editingTocDraft.splice(idx, 1);
  renderPdfTocRows();
}

async function savePdfOffsetOnly() {
  const b = pdfBooksCache.find(x => x.id === activePdfBookId);
  if (!b) return;
  b.pageOffset = Number(document.getElementById('pdfOffsetInput').value) || 0;
  await pdfDbPut(PDF_STORE_BOOKS, b);
}

async function previewPdfCheckPage() {
  const b = pdfBooksCache.find(x => x.id === activePdfBookId);
  if (!b) return;
  const bookPg = Number(document.getElementById('pdfCheckPageInput').value) || 1;
  const offset = Number(document.getElementById('pdfOffsetInput').value) || 0;
  const pdfPg = Math.max(1, Math.min(b.pageCount, bookPg + offset));

  showToast(`PDF Sayfa ${pdfPg} yükleniyor...`);
  try {
    const rendered = await renderPdfPageToDataUrl(b.id, pdfPg, 900, 0.72);
    document.getElementById('pdfPreviewImg').src = rendered.dataUrl;
    document.getElementById('pdfPreviewLabel').textContent = `Kitap s.${bookPg} + Kayma (${offset}) = PDF Sayfa ${rendered.pdfPageNum}`;
    document.getElementById('pdfPreviewBox').style.display = 'block';
  } catch (err) {
    showToast('Sayfa önizlenemedi: ' + err.message);
  }
}

async function autoIndexPdfTocWithGemini() {
  const b = pdfBooksCache.find(x => x.id === activePdfBookId);
  if (!b) return;
  let cfg = typeof loadGeminiConfig === 'function' ? loadGeminiConfig() : null;
  if (!cfg || !cfg.apiKey) {
    showToast('Otomatik okuma için Temalar & Ayarlar sekmesinden Gemini API anahtarını gir.');
    return;
  }

  const startPg = Math.max(1, Number(document.getElementById('pdfTocStartPg').value) || 2);
  const endPg = Math.min(b.pageCount, Math.max(startPg, Number(document.getElementById('pdfTocEndPg').value) || startPg + 2));
  if (endPg - startPg > 6) {
    showToast('En fazla 7 sayfalık İçindekiler aralığı seçebilirsin.');
    return;
  }

  const btn = document.getElementById('pdfAutoIndexBtn');
  btn.disabled = true;
  btn.textContent = '⏳ Sayfalar okunuyor...';

  try {
    let modelId = (cfg.model || '').replace(/^models\//, '').trim();
    if (!modelId && typeof fetchAvailableGeminiModels === 'function') {
      const listRes = await fetchAvailableGeminiModels(cfg.apiKey);
      if (listRes.ok && listRes.models.length > 0) modelId = listRes.models[0].id;
    }
    if (!modelId) throw new Error('Aktif Gemini modeli bulunamadı. Ayarlardan bağlantıyı test et.');

    const parts = [];
    for (let p = startPg; p <= endPg; p++) {
      const rendered = await renderPdfPageToDataUrl(b.id, p, 1100, 0.76);
      const b64 = rendered.dataUrl.split(',')[1];
      parts.push({ inline_data: { mime_type: 'image/jpeg', data: b64 } });
    }

    parts.push({
      text: `Bu görseller "${b.title}" (${b.exam} ${b.subject}, toplam ${b.pageCount} sayfa) YKS soru bankasının İçindekiler sayfalarıdır.
Her ana konunun adını ve başlangıç-bitiş kitap sayfa numaralarını çıkar.
Eğer kitapta sadece başlangıç sayfası yazıyorsa, bir konunun bitiş sayfasını bir sonraki konunun başlangıç sayfasından 1 eksik olarak hesapla (son konu için ${b.pageCount} veya cevap anahtarı öncesi olarak ver).
SADECE geçerli JSON döndür, başka metin ekleme:
{"topics":[{"topic":"Konu Adı","startPage":10,"endPage":24}]}`
    });

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;

    btn.textContent = '🤖 Gemini indeksliyor...';
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: { temperature: 0.1, responseMimeType: 'application/json' }
      })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || `HTTP ${res.status}`);
    }

    const data = await res.json();
    const outParts = data?.candidates?.[0]?.content?.parts || [];
    const txtPart = outParts.find(p => !p.thought && typeof p.text === 'string') || outParts.find(p => typeof p.text === 'string');
    if (!txtPart || !txtPart.text) throw new Error('Boş yanıt döndü');

    let cleaned = txtPart.text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
    const fb = cleaned.indexOf('{');
    const lb = cleaned.lastIndexOf('}');
    if (fb !== -1 && lb > fb) cleaned = cleaned.slice(fb, lb + 1);
    const parsed = JSON.parse(cleaned);
    const topics = Array.isArray(parsed.topics) ? parsed.topics : [];

    if (topics.length === 0) throw new Error('İçindekiler tablosu bulunamadı. Doğru sayfa aralığını seçtiğinden emin ol.');

    editingTocDraft = topics
      .filter(t => t && t.topic)
      .map(t => {
        const sp = Math.max(1, Number(t.startPage) || 1);
        const ep = Math.max(sp, Math.min(b.pageCount, Number(t.endPage) || sp));
        return { topic: String(t.topic).trim(), startPage: sp, endPage: ep };
      });

    renderPdfTocRows();
    showToast(`${editingTocDraft.length} konu otomatik çıkarıldı! Kontrol edip Kaydet'e bas ✨`);
    reactCompanion('excited', `"${b.title}" kitabının ${editingTocDraft.length} konusunu çıkardım! 📚`);
  } catch (err) {
    showToast('İndeksleme hatası: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = '✨ İçindekileri AI ile Oku';
  }
}

async function savePdfTocChanges() {
  const b = pdfBooksCache.find(x => x.id === activePdfBookId);
  if (!b) return;

  b.pageOffset = Number(document.getElementById('pdfOffsetInput').value) || 0;
  b.toc = editingTocDraft
    .filter(r => r.topic && r.topic.trim())
    .map(r => {
      const sp = Math.max(1, Number(r.startPage) || 1);
      const ep = Math.max(sp, Number(r.endPage) || sp);
      return { topic: r.topic.trim(), startPage: sp, endPage: ep };
    });

  await pdfDbPut(PDF_STORE_BOOKS, b);
  showToast(`"${b.title}" için ${b.toc.length} konu kaydedildi! 💾`);
  showPdfBankListView();
}

ensurePdfBooksLoaded();
// === [BITIS: PDF_BANK_MODULU] ===
