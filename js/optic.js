// =========================================================
// MODUL: optic.js — Deneme Arşivi, 📷 Optik Okuyucu & 📊 Konu Eksik Analizi
// Unity karşılığı: ExamArchiveManager / OpticalScanner / AnalyticsService
// =========================================================

// === [BASLA: OPTIK_VE_ANALIZ_MODULU] ===
const ARCHIVE_DB_NAME = 'yks_studyo_exam_archive_db_v1';
const ARCHIVE_STORE = 'archived_exams';
const WEAK_SUMMARY_KEY = 'yks_studyo_weak_topics_v1';

let archivedExamsCache = [];
let archivedExamsLoaded = false;
let activeArchiveExamId = null;
let activeArchiveQIdx = 0;
let pendingOpticPhotoData = '';

// =========================================================
// 1. DENEME ARŞİVİ INDEXEDDB DEPOSU
// =========================================================
function openArchiveDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('IndexedDB desteklenmiyor'));
      return;
    }
    const req = indexedDB.open(ARCHIVE_DB_NAME, 1);
    req.onupgradeneeded = e => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(ARCHIVE_STORE)) {
        db.createObjectStore(ARCHIVE_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Arşiv DB açılamadı'));
  });
}

async function archiveDbGetAll() {
  const db = await openArchiveDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ARCHIVE_STORE, 'readonly');
    const req = tx.objectStore(ARCHIVE_STORE).getAll();
    req.onsuccess = () => {
      const rows = Array.isArray(req.result) ? req.result : [];
      rows.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      resolve(rows);
    };
    req.onerror = () => reject(req.error);
  });
}

async function archiveDbPut(record) {
  const db = await openArchiveDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ARCHIVE_STORE, 'readwrite');
    tx.objectStore(ARCHIVE_STORE).put(record);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

async function archiveDbDelete(id) {
  const db = await openArchiveDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ARCHIVE_STORE, 'readwrite');
    tx.objectStore(ARCHIVE_STORE).delete(id);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

async function ensureArchiveLoaded() {
  if (archivedExamsLoaded) return archivedExamsCache;
  try {
    archivedExamsCache = await archiveDbGetAll();
  } catch (e) {
    archivedExamsCache = [];
  }
  archivedExamsLoaded = true;
  return archivedExamsCache;
}

function gradeArchiveRecord(rec) {
  const qs = rec.questions || [];
  if (!Array.isArray(rec.choices)) rec.choices = Array.from({ length: qs.length }, () => '');
  if (!Array.isArray(rec.answerKeys)) {
    rec.answerKeys = qs.map(q => typeof resolveQuestionAnswerKey === 'function' ? resolveQuestionAnswerKey(q) : (q.correctAnswer || ''));
  }
  rec.results = qs.map((q, i) => {
    const ch = String(rec.choices[i] || '').toUpperCase().trim();
    const key = String(rec.answerKeys[i] || '').toUpperCase().trim();
    if (!ch) return 'blank';
    if (!key) return 'pending';
    return ch === key ? 'correct' : 'wrong';
  });

  const correct = rec.results.filter(r => r === 'correct').length;
  const wrong = rec.results.filter(r => r === 'wrong').length;
  const blank = rec.results.filter(r => r === 'blank').length;
  const pending = rec.results.filter(r => r === 'pending').length;
  rec.stats = {
    correct,
    wrong,
    blank,
    pending,
    net: Number((correct - wrong * 0.25).toFixed(2))
  };
  return rec;
}

async function archiveGeneratedExam(examObj, extra = {}) {
  if (!examObj || !Array.isArray(examObj.questions) || examObj.questions.length === 0) return null;
  await ensureArchiveLoaded();

  const code = typeof ensureExamCode === 'function'
    ? ensureExamCode(examObj)
    : (examObj.examCode || ('DNM-' + Date.now().toString(36).slice(-3).toUpperCase()));

  const existing = archivedExamsCache.find(x => x.examCode === code);
  const qsClean = examObj.questions.map(q => ({
    id: q.id,
    source: q.source || 'mistakes',
    bookId: q.bookId || '',
    bookTitle: q.bookTitle || '',
    pdfPage: q.pdfPage || null,
    pdfPageKey: q.pdfPageKey || '',
    qNum: q.qNum || null,
    exam: q.exam || 'TYT',
    subject: q.subject || 'Genel',
    topic: q.topic || 'Genel',
    difficulty: q.difficulty || 'Orta',
    correctAnswer: q.correctAnswer || '',
    summary: q.summary || '',
    solution: q.solution || '',
    imageDataUrl: q.imageDataUrl || ''
  }));

  const record = {
    id: existing ? existing.id : ('arch_' + code.toLowerCase() + '_' + Date.now().toString(36)),
    examCode: code,
    title: examObj.title || (existing ? existing.title : 'YKS Denemesi'),
    source: examObj.source || (existing ? existing.source : 'mistakes'),
    createdAt: existing ? existing.createdAt : Date.now(),
    gradedAt: extra.graded ? Date.now() : (existing ? existing.gradedAt : null),
    gradedVia: extra.gradedVia || (existing ? existing.gradedVia : ''),
    questions: qsClean,
    choices: Array.isArray(extra.choices) ? [...extra.choices] : (existing ? existing.choices : Array.from({ length: qsClean.length }, () => '')),
    answerKeys: Array.isArray(extra.answerKeys)
      ? [...extra.answerKeys]
      : (existing ? existing.answerKeys : qsClean.map(q => typeof resolveQuestionAnswerKey === 'function' ? resolveQuestionAnswerKey(q) : (q.correctAnswer || ''))),
    results: [],
    stats: null
  };

  gradeArchiveRecord(record);
  await archiveDbPut(record);

  if (existing) {
    const idx = archivedExamsCache.findIndex(x => x.id === record.id);
    if (idx !== -1) archivedExamsCache[idx] = record;
  } else {
    archivedExamsCache.unshift(record);
  }

  await recomputeAndSaveWeakTopicSummary();
  return record;
}

// =========================================================
// 2. KONU EKSİK ANALİZİ & ASİSTAN HAFIZA ÖZETİ
// =========================================================
async function recomputeAndSaveWeakTopicSummary() {
  await ensureArchiveLoaded();
  if (typeof ensureMistakesLoaded === 'function') await ensureMistakesLoaded();

  const topicMap = {};
  const subjMap = {};

  const touch = (subject, topic) => {
    const s = subject || 'Genel';
    const t = topic || 'Genel';
    const key = `${s}::${t}`;
    if (!topicMap[key]) topicMap[key] = { subject: s, topic: t, total: 0, correct: 0, wrong: 0, blank: 0, unmasteredMistakes: 0 };
    if (!subjMap[s]) subjMap[s] = { subject: s, total: 0, correct: 0, wrong: 0, blank: 0, unmasteredMistakes: 0 };
    return { tRec: topicMap[key], sRec: subjMap[s] };
  };

  const gradedExams = archivedExamsCache.filter(ex => ex.gradedAt);
  for (const ex of gradedExams) {
    const qs = ex.questions || [];
    const resArr = ex.results || [];
    qs.forEach((q, i) => {
      const r = resArr[i];
      if (!r || r === 'pending') return;
      const { tRec, sRec } = touch(q.subject, q.topic);
      tRec.total++; sRec.total++;
      if (r === 'correct') { tRec.correct++; sRec.correct++; }
      else if (r === 'wrong') { tRec.wrong++; sRec.wrong++; }
      else { tRec.blank++; sRec.blank++; }
    });
  }

  if (typeof mistakesCache !== 'undefined' && Array.isArray(mistakesCache)) {
    for (const m of mistakesCache) {
      if (m.mastered) continue;
      const { tRec, sRec } = touch(m.subject, m.topic);
      tRec.unmasteredMistakes++;
      sRec.unmasteredMistakes++;
    }
  }

  const topics = Object.values(topicMap).map(t => {
    const miss = t.wrong + t.blank;
    const acc = t.total > 0 ? Math.round((t.correct / t.total) * 100) : null;
    const weaknessScore = t.wrong * 3 + t.blank * 1.5 + t.unmasteredMistakes * 2 - t.correct * 0.4;
    return { ...t, miss, acc, weaknessScore };
  }).sort((a, b) => b.weaknessScore - a.weaknessScore);

  const recentExams = gradedExams.slice(0, 5).map(ex => ({
    code: ex.examCode,
    title: ex.title,
    net: ex.stats?.net ?? 0,
    total: ex.questions.length,
    correct: ex.stats?.correct ?? 0,
    wrong: ex.stats?.wrong ?? 0
  }));

  const payload = {
    updatedAt: Date.now(),
    gradedExamCount: gradedExams.length,
    topics: topics.slice(0, 20),
    subjects: Object.values(subjMap),
    recentExams
  };

  try {
    localStorage.setItem(WEAK_SUMMARY_KEY, JSON.stringify(payload));
  } catch (e) {}
  return payload;
}

function getWeakTopicsPromptSummary() {
  try {
    const raw = localStorage.getItem(WEAK_SUMMARY_KEY);
    if (!raw) return '';
    const data = JSON.parse(raw);
    const lines = [];

    if (Array.isArray(data.topics) && data.topics.length > 0) {
      const topWeak = data.topics.filter(t => t.weaknessScore > 0).slice(0, 6);
      if (topWeak.length > 0) {
        lines.push('Öncelikli Eksik Konular: ' + topWeak.map(t => {
          const parts = [];
          if (t.total > 0) parts.push(`${t.correct}D/${t.wrong}Y/${t.blank}B`);
          if (t.unmasteredMistakes > 0) parts.push(`Defterde ${t.unmasteredMistakes} tekrar`);
          return `${t.subject} - ${t.topic} (${parts.join(', ')})`;
        }).join(' | '));
      }
    }

    if (Array.isArray(data.recentExams) && data.recentExams.length > 0) {
      lines.push('Son Denemeler: ' + data.recentExams.slice(0, 3).map(e =>
        `${e.code} "${e.title}": ${e.net} Net (${e.correct}D/${e.wrong}Y/${e.total}s)`
      ).join(' | '));
    }

    return lines.join('\n');
  } catch (e) {
    return '';
  }
}

// =========================================================
// 3. ARAYÜZ & SEKMELER (OPTİK OKUT / ARŞİV / EKSİK ANALİZİ)
// =========================================================
async function openOpticHubModal(initialTab = 'scan') {
  await ensureArchiveLoaded();
  switchOpticTab(initialTab);
  openModal('opticHubModal');
}

function switchOpticTab(tab) {
  const panes = {
    scan: 'opticScanPane',
    archive: 'opticArchivePane',
    weak: 'opticWeakPane',
    review: 'opticReviewPane'
  };
  Object.entries(panes).forEach(([k, id]) => {
    const el = document.getElementById(id);
    if (el) el.style.display = k === tab ? 'block' : 'none';
  });

  document.getElementById('optTabScanBtn')?.classList.toggle('active', tab === 'scan');
  document.getElementById('optTabArchiveBtn')?.classList.toggle('active', tab === 'archive' || tab === 'review');
  document.getElementById('optTabWeakBtn')?.classList.toggle('active', tab === 'weak');

  if (tab === 'scan') populateOpticExamSelect();
  if (tab === 'archive') renderOpticArchiveList();
  if (tab === 'weak') renderWeakTopicAnalytics();
}

function populateOpticExamSelect() {
  const sel = document.getElementById('opticExamSelect');
  if (!sel) return;
  const prev = sel.value || 'AUTO';
  sel.innerHTML = '<option value="AUTO">🔍 Fotoğraftaki Deneme Kodundan Otomatik Bul (Önerilen)</option>' +
    archivedExamsCache.map(ex =>
      `<option value="${ex.id}">${esc(ex.examCode)} — ${esc(ex.title)} (${ex.questions.length} soru)</option>`
    ).join('');
  sel.value = (prev === 'AUTO' || archivedExamsCache.some(e => e.id === prev)) ? prev : 'AUTO';
}

function renderOpticArchiveList() {
  const listEl = document.getElementById('opticArchiveList');
  if (!listEl) return;
  if (archivedExamsCache.length === 0) {
    listEl.innerHTML = `
      <div style="text-align:center; padding:32px 16px; color:var(--text-muted); background:var(--bg-subtle); border-radius:16px; border:1px dashed var(--border);">
        <div style="font-size:30px; margin-bottom:8px;">🗂️</div>
        <strong style="color:var(--text-main);">Henüz arşivlenmiş denemen yok</strong>
        <div style="font-size:12.5px; margin-top:4px;">Bir denemeyi PDF olarak indirdiğinde veya Uygulamada Çözdüğünde koduyla birlikte otomatik buraya kaydedilir.</div>
      </div>
    `;
    return;
  }

  listEl.innerHTML = archivedExamsCache.map(ex => {
    const dateStr = new Date(ex.createdAt).toLocaleDateString('tr-TR');
    const st = ex.stats || { correct: 0, wrong: 0, blank: ex.questions.length, net: 0 };
    const statusPill = ex.gradedAt
      ? `<span class="badge" style="color:var(--success)">✅ ${st.net.toFixed(2)} Net (${st.correct}D/${st.wrong}Y/${st.blank}B)</span>`
      : `<span class="badge" style="color:var(--warning)">⏳ Optik Bekliyor</span>`;
    return `
      <div class="pdf-book-card">
        <div class="pdf-book-info">
          <div class="pdf-book-title"><span class="badge" style="color:var(--accent); margin-right:6px;">${esc(ex.examCode)}</span>${esc(ex.title)}</div>
          <div class="pdf-book-meta">📅 ${dateStr} • ${ex.questions.length} soru • ${statusPill}</div>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" onclick="openArchivedExamReview('${ex.id}')">🔍 İncele</button>
          <button type="button" class="btn btn-danger btn-sm" onclick="deleteArchivedExam('${ex.id}')">🗑️</button>
        </div>
      </div>
    `;
  }).join('');
}

async function deleteArchivedExam(id) {
  const ex = archivedExamsCache.find(x => x.id === id);
  if (!ex) return;
  if (!confirm(`"${ex.examCode} — ${ex.title}" arşivden silinsin mi?`)) return;
  await archiveDbDelete(id);
  archivedExamsCache = archivedExamsCache.filter(x => x.id !== id);
  await recomputeAndSaveWeakTopicSummary();
  renderOpticArchiveList();
  showToast('Deneme arşivden silindi.');
}

async function renderWeakTopicAnalytics() {
  const data = await recomputeAndSaveWeakTopicSummary();
  const sumEl = document.getElementById('opticWeakSummary');
  const listEl = document.getElementById('opticWeakList');
  if (!sumEl || !listEl) return;

  if (data.topics.length === 0) {
    sumEl.innerHTML = '📊 Henüz analiz edilecek deneme veya hata verisi yok. Deneme çözüp optik okuttukça eksik konuların burada otomatik sıralanır.';
    listEl.innerHTML = '';
    return;
  }

  const weakOnes = data.topics.filter(t => t.weaknessScore > 0);
  sumEl.innerHTML = `📊 Toplam <strong>${data.gradedExamCount} değerlendirilmiş deneme</strong> ve Hata Defterine göre en çok zorlandığın <strong>${weakOnes.length} konu</strong> belirlendi. Bu verileri asistanın <b>${esc(state.companion.name || 'Hana')}</b> da görebiliyor!`;

  listEl.innerHTML = data.topics.slice(0, 14).map(t => {
    const accPct = t.acc !== null ? t.acc : 0;
    const barCol = t.acc === null ? 'var(--warning)' : (accPct >= 75 ? 'var(--success)' : (accPct >= 45 ? 'var(--warning)' : 'var(--danger)'));
    const barW = t.acc === null ? Math.min(100, t.unmasteredMistakes * 20) : Math.max(8, accPct);
    const statLine = t.total > 0
      ? `Denemelerde: ${t.correct}D / ${t.wrong}Y / ${t.blank}B (%${accPct} isabet)`
      : 'Henüz deneme verisi yok';
    const defterLine = t.unmasteredMistakes > 0 ? ` • Hata Defterinde ${t.unmasteredMistakes} bekleyen soru` : '';

    return `
      <div class="weak-topic-card">
        <div class="weak-topic-head">
          <span><span class="badge" style="margin-right:5px;">${esc(t.subject)}</span>${esc(t.topic)}</span>
          <span style="color:${barCol}; font-size:12px;">${t.acc !== null ? `%${accPct}` : `${t.unmasteredMistakes} hata`}</span>
        </div>
        <div class="weak-bar-track">
          <div class="weak-bar-fill" style="width:${barW}%; background:${barCol};"></div>
        </div>
        <div style="font-size:11.5px; color:var(--text-muted);">${statLine}${defterLine}</div>
      </div>
    `;
  }).join('');
}

function askAssistantAboutWeakTopics() {
  closeModal('opticHubModal');
  toggleChat(true);
  sendQuickChat('Deneme sonuçlarıma ve Hata Defterime bakarak şu an hangi konularda en çok eksiğim olduğunu ve bu hafta nasıl bir telafi planı yapmam gerektiğini özetler misin?');
}

// =========================================================
// 4. 📷 OPTİK FORM FOTOĞRAFI YÜKLEME & GEMİNİ VİSİON OKUYUCU
// =========================================================
async function attachOpticPhotoFile(file) {
  if (!file || !file.type || !file.type.startsWith('image/')) {
    showToast('Lütfen geçerli bir optik fotoğrafı seç.');
    return;
  }
  try {
    const res = await compressImageFile(file, 1400, 0.85);
    pendingOpticPhotoData = res.fullDataUrl;
    const img = document.getElementById('opticPhotoPreview');
    if (img) {
      img.src = pendingOpticPhotoData;
      img.style.display = 'inline-block';
    }
    showToast('Optik fotoğrafı hazır! "🤖 Optiği Okut" butonuna bas 📷');
  } catch (e) {
    showToast('Fotoğraf okunamadı.');
  }
}

function handleOpticPhotoPicked(event) {
  const file = event.target.files && event.target.files[0];
  event.target.value = '';
  if (file) attachOpticPhotoFile(file);
}

function clearOpticPhoto() {
  pendingOpticPhotoData = '';
  const img = document.getElementById('opticPhotoPreview');
  if (img) { img.removeAttribute('src'); img.style.display = 'none'; }
}

document.addEventListener('paste', e => {
  const modal = document.getElementById('opticHubModal');
  const pane = document.getElementById('opticScanPane');
  if (!modal || !modal.classList.contains('open') || !pane || pane.style.display === 'none') return;
  const items = e.clipboardData && e.clipboardData.items;
  if (!items) return;
  for (const item of items) {
    if (item.type && item.type.startsWith('image/')) {
      const file = item.getAsFile();
      if (file) { e.preventDefault(); attachOpticPhotoFile(file); }
      break;
    }
  }
});

function setOpticScanStatus(msg) {
  const el = document.getElementById('opticScanStatus');
  if (!el) return;
  if (msg) { el.textContent = msg; el.classList.add('show'); }
  else { el.classList.remove('show'); }
}

async function scanOpticPhotoWithGemini() {
  if (!pendingOpticPhotoData) {
    showToast('Önce doldurduğun optik formun fotoğrafını seç veya yapıştır 📷');
    return;
  }
  if (archivedExamsCache.length === 0) {
    showToast('Arşivde eşleşecek deneme yok. Önce bir denemenin PDF\'ini oluştur.');
    return;
  }

  const selVal = document.getElementById('opticExamSelect')?.value || 'AUTO';
  const manualExam = selVal !== 'AUTO' ? archivedExamsCache.find(x => x.id === selVal) : null;
  const maxQHint = manualExam ? manualExam.questions.length : 40;

  const btn = document.getElementById('opticScanRunBtn');
  btn.disabled = true;
  setOpticScanStatus('🤖 AI optik formdaki kodu ve işaretli şıkları okuyor...');

  try {
    const b64 = pendingOpticPhotoData.split(',')[1];
    const prompt = `Bu fotoğraf bir "YKS Odak Stüdyo" Optik Cevap Formudur.
Görevlerin:
1) Sağ üst kutudaki DENEME KODU'nu oku (örneğin "DNM-001", "DNM-002"). Okunamıyorsa "".
2) Her soru numarası (1'den ${maxQHint}'e kadar formda görünen tüm satırlar) için kalemle içi doldurulmuş / karalanmış / işaretlenmiş baloncuk harfini ("A", "B", "C", "D" veya "E") tespit et.
- Hiçbir baloncuk işaretli değilse (boş bırakılmışsa) "" yaz.
- Birden fazla baloncuk karalanmışsa hangisi baskınsa onu yaz, emin değilsen "".

SADECE geçerli JSON döndür:
{"examCode":"DNM-001","answers":{"1":"C","2":"A","3":""}}`;

    const aiRes = await geminiGenerateJsonWithFallback([
      { inline_data: { mime_type: 'image/jpeg', data: b64 } },
      { text: prompt }
    ], {
      temperature: 0.05,
      onFallback: (fromM, toM) => setOpticScanStatus(`⚡ ${fromM} yoğun — ${toM} ile okunuyor...`)
    });

    let cleaned = String(aiRes.text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
    const fb = cleaned.indexOf('{');
    const lb = cleaned.lastIndexOf('}');
    if (fb !== -1 && lb > fb) cleaned = cleaned.slice(fb, lb + 1);
    const parsed = JSON.parse(cleaned);

    const detectedCode = String(parsed.examCode || '').toUpperCase().trim();
    const ansObj = parsed.answers && typeof parsed.answers === 'object' ? parsed.answers : {};

    let targetExam = manualExam;
    if (!targetExam && detectedCode) {
      targetExam = archivedExamsCache.find(x => x.examCode.toUpperCase() === detectedCode);
    }
    if (!targetExam) {
      throw new Error(detectedCode
        ? `Optikte "${detectedCode}" kodu okundu ama bu cihazın arşivinde eşleşen deneme bulunamadı. Yukarıdan denemeyi elle seçip tekrar dene.`
        : 'Optikteki Deneme Kodu okunamadı. Yukarıdaki listeden ilgili denemeyi elle seçip tekrar okut.');
    }

    const choices = targetExam.questions.map((q, idx) => {
      const raw = ansObj[String(idx + 1)] ?? ansObj[idx + 1] ?? '';
      const clean = String(raw || '').toUpperCase().trim();
      return /^[A-E]$/.test(clean) ? clean : '';
    });

    targetExam.choices = choices;
    targetExam.gradedAt = Date.now();
    targetExam.gradedVia = 'optic';
    gradeArchiveRecord(targetExam);
    await archiveDbPut(targetExam);
    await recomputeAndSaveWeakTopicSummary();

    clearOpticPhoto();
    showToast(`Optik okundu (${targetExam.examCode})! ${targetExam.stats.net.toFixed(2)} Net 🎯`);
    reactCompanion('excited', `${targetExam.examCode} optiğini okudum! ${targetExam.stats.correct} doğru, ${targetExam.stats.wrong} yanlış (${targetExam.stats.net.toFixed(2)} net) ✨`);
    openArchivedExamReview(targetExam.id);
  } catch (err) {
    showToast('Optik okuma hatası: ' + (err.message || 'Tekrar dene.'));
  } finally {
    btn.disabled = false;
    setOpticScanStatus('');
  }
}

// =========================================================
// 5. ARŞİV DENEMESİ İNCELEME, ŞIK DÜZELTME & TEK SORU AI ÇÖZÜM
// =========================================================
function openArchivedExamReview(examId) {
  const ex = archivedExamsCache.find(x => x.id === examId);
  if (!ex) return;
  activeArchiveExamId = examId;
  gradeArchiveRecord(ex);
  switchOpticTab('review');

  document.getElementById('optRevTitle').textContent = `${ex.examCode} — ${ex.title}`;
  document.getElementById('optRevMeta').textContent =
    `${new Date(ex.createdAt).toLocaleDateString('tr-TR')} • ${ex.questions.length} soru` +
    (ex.stats.pending > 0 ? ` • ⚠️ ${ex.stats.pending} sorunun cevap anahtarı eksik` : '');

  document.getElementById('optRevCorrect').textContent = String(ex.stats.correct);
  document.getElementById('optRevWrong').textContent = String(ex.stats.wrong);
  document.getElementById('optRevBlank').textContent = String(ex.stats.blank);
  document.getElementById('optRevNet').textContent = ex.stats.net.toFixed(2);

  const listEl = document.getElementById('optRevQuestionList');
  listEl.innerHTML = ex.questions.map((q, i) => {
    const ch = ex.choices[i] || '';
    const key = ex.answerKeys[i] || '';
    const res = ex.results[i] || 'blank';
    const rowCls = res === 'correct' ? 'row-correct' : (res === 'wrong' ? 'row-wrong' : 'row-blank');
    const stBadge = res === 'correct'
      ? '<span class="badge" style="color:var(--success)">✅ Doğru</span>'
      : res === 'wrong'
      ? '<span class="badge" style="color:var(--danger)">❌ Yanlış</span>'
      : res === 'pending'
      ? '<span class="badge" style="color:var(--warning)">❓ Anahtar Yok</span>'
      : '<span class="badge">⬜ Boş</span>';

    const editChoiceBtns = ['A', 'B', 'C', 'D', 'E'].map(L =>
      `<button type="button" class="choice-btn ${ch === L ? 'active' : ''}" style="width:24px;height:24px;font-size:11px;" onclick="setArchiveUserChoice(${i},'${L}')">${L}</button>`
    ).join('');

    const keyPicker = !key
      ? `<div style="display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
           <span style="font-size:11px; color:var(--warning); font-weight:700;">Doğru şık:</span>
           ${['A', 'B', 'C', 'D', 'E'].map(L => `<button type="button" class="choice-btn" style="width:24px;height:24px;font-size:11px;" onclick="setArchiveAnswerKey(${i},'${L}')">${L}</button>`).join('')}
         </div>`
      : '';

    return `
      <div class="optic-q-row ${rowCls}">
        <div class="optic-q-top">
          <span class="exam-q-num">${i + 1}</span>
          <div style="flex:1; min-width:140px;">
            <strong>${esc(q.topic)}</strong>
            <span style="font-size:11.5px; color:var(--text-muted); margin-left:5px;">
              ${esc(q.subject)} • Senin: <b>${ch || 'Boş'}</b>${key ? ` • Cevap: <b>${key}</b>` : ''}
            </span>
          </div>
          ${stBadge}
          <button type="button" class="btn btn-soft btn-sm" onclick="openArchivedQuestionModal(${i})">👁️ Soruyu & Çözümü Gör</button>
        </div>
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
          <div style="display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
            <span style="font-size:11px; color:var(--text-muted); font-weight:700;">İşaretin:</span>
            ${editChoiceBtns}
          </div>
          ${keyPicker}
        </div>
      </div>
    `;
  }).join('');
}

async function setArchiveUserChoice(qIdx, letter) {
  const ex = archivedExamsCache.find(x => x.id === activeArchiveExamId);
  if (!ex) return;
  ex.choices[qIdx] = ex.choices[qIdx] === letter ? '' : letter;
  ex.gradedAt = Date.now();
  gradeArchiveRecord(ex);
  await archiveDbPut(ex);
  await recomputeAndSaveWeakTopicSummary();
  openArchivedExamReview(ex.id);
}

async function setArchiveAnswerKey(qIdx, letter) {
  const ex = archivedExamsCache.find(x => x.id === activeArchiveExamId);
  if (!ex) return;
  ex.answerKeys[qIdx] = letter;
  if (ex.questions[qIdx]) ex.questions[qIdx].correctAnswer = letter;
  ex.gradedAt = Date.now();
  gradeArchiveRecord(ex);
  await archiveDbPut(ex);
  await recomputeAndSaveWeakTopicSummary();
  openArchivedExamReview(ex.id);
}

async function solveMissingKeysForActiveArchive() {
  const ex = archivedExamsCache.find(x => x.id === activeArchiveExamId);
  if (!ex || typeof solveQuestionWithGemini !== 'function') return;

  const missingIndices = ex.questions
    .map((q, i) => ({ q, i }))
    .filter(({ i }) => !ex.answerKeys[i]);

  if (missingIndices.length === 0) {
    showToast('Bu denemedeki tüm soruların cevap anahtarı zaten mevcut! ✅');
    return;
  }

  const btn = document.getElementById('optRevSolveMissingBtn');
  if (btn) btn.disabled = true;

  try {
    let solved = 0;
    for (const { q, i } of missingIndices) {
      if (btn) btn.textContent = `⏳ AI çözüyor (${solved + 1}/${missingIndices.length})...`;
      try {
        const res = await solveQuestionWithGemini(q);
        if (res.correctAnswer) ex.answerKeys[i] = res.correctAnswer;
        solved++;
      } catch (e) {}
    }
    ex.gradedAt = Date.now();
    gradeArchiveRecord(ex);
    await archiveDbPut(ex);
    await recomputeAndSaveWeakTopicSummary();
    openArchivedExamReview(ex.id);
    showToast(`${solved} sorunun çözümü ve cevap anahtarı AI ile tamamlandı! ✨`);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '🤖 Eksik Cevap Anahtarlarını AI ile Bul';
    }
  }
}

async function saveAllWrongFromArchiveToMistakes() {
  const ex = archivedExamsCache.find(x => x.id === activeArchiveExamId);
  if (!ex || typeof saveMistakeEntry !== 'function') return;
  let added = 0;
  for (let i = 0; i < ex.questions.length; i++) {
    const res = ex.results[i];
    if (res !== 'wrong' && res !== 'blank') continue;
    const q = ex.questions[i];
    await ensureMistakesLoaded();
    if (mistakesCache.some(m => m.id === q.id)) continue;
    const ok = await saveMistakeEntry({
      exam: q.exam,
      subject: q.subject,
      topic: q.topic,
      difficulty: q.difficulty,
      correctAnswer: ex.answerKeys[i] || q.correctAnswer || '',
      summary: (typeof isRealSummaryTip === 'function' && isRealSummaryTip(q)) ? q.summary : `${ex.examCode} • Soru ${i + 1}`,
      solution: q.solution || '',
      imageDataUrl: q.imageDataUrl || ''
    });
    if (ok) added++;
  }
  await recomputeAndSaveWeakTopicSummary();
  showToast(added > 0 ? `${added} yanlış/boş soru Hata Defterine eklendi! 📕` : 'Eklenecek yeni yanlış/boş soru yok.');
}

function exportArchivedExamPDF() {
  const ex = archivedExamsCache.find(x => x.id === activeArchiveExamId);
  if (!ex || typeof exportActiveExamPDF !== 'function') return;
  exportActiveExamPDF(ex);
}

function openArchivedQuestionModal(qIdx) {
  const ex = archivedExamsCache.find(x => x.id === activeArchiveExamId);
  if (!ex || !ex.questions[qIdx]) return;
  activeArchiveQIdx = qIdx;
  const q = ex.questions[qIdx];
  const ch = ex.choices[qIdx] || 'Boş';
  const key = ex.answerKeys[qIdx] || '—';

  document.getElementById('oqModalTitle').textContent = `${ex.examCode} • Soru ${qIdx + 1} (${q.topic})`;
  document.getElementById('oqModalBadges').innerHTML = `
    <span class="badge" style="color:var(--accent)">${esc(q.exam)}</span>
    <span class="badge">${esc(q.subject)}</span>
    <span class="badge">${esc(q.difficulty)}</span>
    <span class="badge">Senin: <b>${esc(ch)}</b></span>
    <span class="badge">Cevap: <b>${esc(key)}</b></span>
  `;

  const imgBox = document.getElementById('oqImgBox');
  const imgEl = document.getElementById('oqImg');
  imgBox.classList.remove('zoomed');
  if (q.imageDataUrl) {
    imgEl.src = q.imageDataUrl;
    imgBox.style.display = 'block';
  } else {
    imgEl.removeAttribute('src');
    imgBox.style.display = 'none';
  }

  const fpBtn = document.getElementById('oqFullPageBtn');
  if (fpBtn) fpBtn.style.display = q.pdfPageKey ? 'inline-flex' : 'none';

  const sumBox = document.getElementById('oqSummaryBox');
  if (typeof isRealSummaryTip === 'function' ? isRealSummaryTip(q) : !!q.summary) {
    sumBox.innerHTML = `<strong>💡 Püf Noktası:</strong> ${esc(q.summary)}`;
    sumBox.style.display = 'block';
  } else {
    sumBox.style.display = 'none';
  }

  const solBox = document.getElementById('oqSolutionBox');
  solBox.textContent = q.solution || 'Bu soru için henüz kayıtlı çözüm yok. Yukarıdaki "🤖 AI ile Çözüm Çıkar" butonuna basabilirsin.';

  const aiBtn = document.getElementById('oqAiSolveBtn');
  if (aiBtn) aiBtn.textContent = q.solution ? '🔄 AI ile Yeniden Çöz' : '🤖 AI ile Çözüm Çıkar';

  openModal('opticQuestionModal');
}

async function solveArchivedQuestionWithAi() {
  const ex = archivedExamsCache.find(x => x.id === activeArchiveExamId);
  if (!ex || !ex.questions[activeArchiveQIdx] || typeof solveQuestionWithGemini !== 'function') return;
  const q = ex.questions[activeArchiveQIdx];

  const btn = document.getElementById('oqAiSolveBtn');
  const solBox = document.getElementById('oqSolutionBox');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Çözülüyor...'; }
  if (solBox) solBox.textContent = '🤖 AI soruyu inceliyor ve çözüm hazırlıyor...';

  try {
    const res = await solveQuestionWithGemini(q, st => { if (solBox) solBox.textContent = st; });
    if (res.correctAnswer) ex.answerKeys[activeArchiveQIdx] = res.correctAnswer;
    gradeArchiveRecord(ex);
    await archiveDbPut(ex);
    await recomputeAndSaveWeakTopicSummary();
    openArchivedExamReview(ex.id);
    openArchivedQuestionModal(activeArchiveQIdx);
    showToast(`Çözüm çıkarıldı${res.correctAnswer ? ' (Cevap: ' + res.correctAnswer + ')' : ''}! ✨`);
  } catch (err) {
    if (solBox) solBox.textContent = '⚠️ Çözüm çıkarılamadı: ' + err.message;
    showToast('AI çözüm hatası: ' + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = q.solution ? '🔄 AI ile Yeniden Çöz' : '🤖 AI ile Çözüm Çıkar';
    }
  }
}

async function addArchivedQuestionToMistakes() {
  const ex = archivedExamsCache.find(x => x.id === activeArchiveExamId);
  if (!ex || !ex.questions[activeArchiveQIdx] || typeof saveMistakeEntry !== 'function') return;
  const q = ex.questions[activeArchiveQIdx];
  const ok = await saveMistakeEntry({
    exam: q.exam,
    subject: q.subject,
    topic: q.topic,
    difficulty: q.difficulty,
    correctAnswer: ex.answerKeys[activeArchiveQIdx] || q.correctAnswer || '',
    summary: (typeof isRealSummaryTip === 'function' && isRealSummaryTip(q)) ? q.summary : `${ex.examCode} • Soru ${activeArchiveQIdx + 1}`,
    solution: q.solution || '',
    imageDataUrl: q.imageDataUrl || ''
  });
  if (ok) {
    await recomputeAndSaveWeakTopicSummary();
    showToast('Soru Hata Defterine eklendi! 📕');
  }
}

function openArchivedQuestionFullPage() {
  const ex = archivedExamsCache.find(x => x.id === activeArchiveExamId);
  const q = ex?.questions?.[activeArchiveQIdx];
  if (q && q.pdfPageKey && typeof openPdfFullPageByKey === 'function') {
    openPdfFullPageByKey(q.pdfPageKey);
  }
}

ensureArchiveLoaded().then(() => recomputeAndSaveWeakTopicSummary()).catch(() => {});
// === [BITIS: OPTIK_VE_ANALIZ_MODULU] ===
