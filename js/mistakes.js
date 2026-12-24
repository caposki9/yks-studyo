// =========================================================
// MODUL: mistakes.js — YKS Hata Defteri (IndexedDB + Filtreleme + Tekrar)
// Unity karşılığı: MistakeNotebookManager
// =========================================================

// === [BASLA: HATA_DEFTERI_MODULU] ===
const MISTAKES_DB_NAME = 'yks_studyo_mistakes_db_v1';
const MISTAKES_STORE = 'mistakes';
const VALID_EXAMS = ['TYT', 'AYT'];
const VALID_SUBJECTS = ['Matematik', 'Geometri', 'Fizik', 'Kimya', 'Biyoloji', 'Türkçe', 'Diğer'];
const VALID_DIFFS = ['Kolay', 'Orta', 'Zor'];

let mistakesCache = [];
let mistakesLoaded = false;
let activeMistakeId = null;
let formMistakeImageData = '';

function openMistakesDB() {
    return new Promise((resolve, reject) => {
        if (!window.indexedDB) {
            reject(new Error('Tarayıcı IndexedDB desteklemiyor'));
            return;
        }
        const req = indexedDB.open(MISTAKES_DB_NAME, 1);
        req.onupgradeneeded = e => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains(MISTAKES_STORE)) {
                db.createObjectStore(MISTAKES_STORE, { keyPath: 'id' });
            }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('DB açılamadı'));
    });
}

async function dbGetAllMistakes() {
    const db = await openMistakesDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(MISTAKES_STORE, 'readonly');
        const req = tx.objectStore(MISTAKES_STORE).getAll();
        req.onsuccess = () => {
            const rows = Array.isArray(req.result) ? req.result : [];
            rows.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
            resolve(rows);
        };
        req.onerror = () => reject(req.error);
    });
}

async function dbPutMistake(record) {
    const db = await openMistakesDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(MISTAKES_STORE, 'readwrite');
        tx.objectStore(MISTAKES_STORE).put(record);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
    });
}

async function dbDeleteMistake(id) {
    const db = await openMistakesDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(MISTAKES_STORE, 'readwrite');
        tx.objectStore(MISTAKES_STORE).delete(id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
    });
}

function normalizeExam(v) {
    const s = String(v || '').toUpperCase().trim();
    if (s.includes('AYT')) return 'AYT';
    return 'TYT';
}

function normalizeSubject(v) {
    const n = typeof trNorm === 'function' ? trNorm(v) : String(v || '').toLowerCase();
    if (n.includes('geo')) return 'Geometri';
    if (n.includes('mat') || n.includes('prob')) return 'Matematik';
    if (n.includes('fiz')) return 'Fizik';
    if (n.includes('kim')) return 'Kimya';
    if (n.includes('biyo')) return 'Biyoloji';
    if (n.includes('turk') || n.includes('parag') || n.includes('dil')) return 'Türkçe';
    return VALID_SUBJECTS.includes(v) ? v : 'Diğer';
}

function normalizeDifficulty(v) {
    const n = typeof trNorm === 'function' ? trNorm(v) : String(v || '').toLowerCase();
    if (n.includes('kol')) return 'Kolay';
    if (n.includes('zor') || n.includes('ileri')) return 'Zor';
    return 'Orta';
}

async function ensureMistakesLoaded() {
    if (mistakesLoaded) return mistakesCache;
    try {
        mistakesCache = await dbGetAllMistakes();
    } catch (e) {
        mistakesCache = [];
    }
    mistakesLoaded = true;
    return mistakesCache;
}

// Sohbetten (bot.js / gemini.js) veya manuel formdan çağrılan ortak kayıt fonksiyonu
async function saveMistakeEntry(entry) {
    await ensureMistakesLoaded();
    const existing = entry.id ? mistakesCache.find(x => x.id === entry.id) : null;

    const record = {
        id: existing ? existing.id : uid(),
        createdAt: existing ? existing.createdAt : Date.now(),
        dateStr: existing ? existing.dateStr : toLocalDateStr(new Date()),
        exam: normalizeExam(entry.exam),
        subject: normalizeSubject(entry.subject),
        topic: String(entry.topic || 'Genel').trim() || 'Genel',
        difficulty: normalizeDifficulty(entry.difficulty),
        summary: String(entry.summary || '').trim(),
        solution: String(entry.solution || '').trim(),
        correctAnswer: /^[A-E]$/.test(String(entry.correctAnswer || '').toUpperCase().trim()) ? String(entry.correctAnswer).toUpperCase().trim() : (existing ? (existing.correctAnswer || '') : ''),

        note: existing ? (entry.note !== undefined ? String(entry.note) : existing.note) : String(entry.note || ''),
        imageDataUrl: entry.imageDataUrl !== undefined ? String(entry.imageDataUrl || '') : (existing ? existing.imageDataUrl : ''),
        mastered: existing ? !!existing.mastered : !!entry.mastered,
        reviewCount: existing ? (Number(existing.reviewCount) || 0) : (Number(entry.reviewCount) || 0),
        lastReviewedAt: existing ? existing.lastReviewedAt : null
    };

    try {
        await dbPutMistake(record);
        if (existing) {
            const idx = mistakesCache.findIndex(x => x.id === record.id);
            if (idx !== -1) mistakesCache[idx] = record;
        } else {
            mistakesCache.unshift(record);
        }
        if (document.getElementById('tab-mistakes')?.classList.contains('active')) {
            renderMistakes();
        }
        return true;
    } catch (e) {
        showToast('Soru kaydedilirken depolama hatası oluştu.');
        return false;
    }
}
function populateMistakeTopicFilter() {
    const sel = document.getElementById('mFilterTopic');
    if (!sel) return;
    const fExam = document.getElementById('mFilterExam')?.value || 'ALL';
    const fSubj = document.getElementById('mFilterSubject')?.value || 'ALL';
    const prevVal = sel.value || 'ALL';

    const counts = {};
    mistakesCache.forEach(m => {
        if (fExam !== 'ALL' && m.exam !== fExam) return;
        if (fSubj !== 'ALL' && m.subject !== fSubj) return;
        counts[m.topic] = (counts[m.topic] || 0) + 1;
    });

    const topics = Object.keys(counts).sort((a, b) => a.localeCompare(b, 'tr'));
    sel.innerHTML = '<option value="ALL">Tüm Konular</option>' +
        topics.map(t => `<option value="${esc(t)}">${esc(t)} (${counts[t]})</option>`).join('');
    sel.value = topics.includes(prevVal) ? prevVal : 'ALL';
}

async function renderMistakes() {
    await ensureMistakesLoaded();

    const total = mistakesCache.length;
    const doneCount = mistakesCache.filter(m => m.mastered).length;
    const todoCount = total - doneCount;

    const subjCounts = {};
    mistakesCache.filter(m => !m.mastered).forEach(m => {
        subjCounts[m.subject] = (subjCounts[m.subject] || 0) + 1;
    });
    let topSubj = '—';
    let topMax = 0;
    Object.entries(subjCounts).forEach(([k, v]) => {
        if (v > topMax) { topMax = v; topSubj = `${k} (${v})`; }
    });

    const elTot = document.getElementById('mStatTotal');
    const elTodo = document.getElementById('mStatTodo');
    const elDone = document.getElementById('mStatDone');
    const elTop = document.getElementById('mStatTopSubj');
    if (elTot) elTot.textContent = String(total);
    if (elTodo) elTodo.textContent = String(todoCount);
    if (elDone) elDone.textContent = String(doneCount);
    if (elTop) elTop.textContent = topSubj;

    const qNorm = trNorm(document.getElementById('mFilterSearch')?.value || '');
    const fExam = document.getElementById('mFilterExam')?.value || 'ALL';
    const fSubj = document.getElementById('mFilterSubject')?.value || 'ALL';
    populateMistakeTopicFilter();
    const fTopic = document.getElementById('mFilterTopic')?.value || 'ALL';

    const fDiff = document.getElementById('mFilterDiff')?.value || 'ALL';
    const fStat = document.getElementById('mFilterStatus')?.value || 'ALL';

    const filtered = mistakesCache.filter(m => {
        if (fExam !== 'ALL' && m.exam !== fExam) return false;
        if (fSubj !== 'ALL' && m.subject !== fSubj) return false;
        if (fTopic !== 'ALL' && m.topic !== fTopic) return false;
        if (fDiff !== 'ALL' && m.difficulty !== fDiff) return false;
        if (fStat === 'TODO' && m.mastered) return false;
        if (fStat === 'DONE' && !m.mastered) return false;
        if (qNorm) {
            const hay = trNorm(`${m.exam} ${m.subject} ${m.topic} ${m.summary} ${m.note}`);
            if (!hay.includes(qNorm)) return false;
        }
        return true;
    });

    const grid = document.getElementById('mistakeGrid');
    if (!grid) return;

    if (filtered.length === 0) {
        grid.innerHTML = `
      <div class="card" style="grid-column: 1 / -1; text-align:center; padding:42px 20px; color:var(--text-muted);">
        <div style="font-size:34px; margin-bottom:10px;">📕</div>
        <div style="font-weight:700; color:var(--text-main); margin-bottom:6px;">
          ${total === 0 ? 'Hata Defterin henüz boş!' : 'Bu filtrelere uyan soru bulunamadı.'}
        </div>
        <div style="font-size:13px;">
          ${total === 0
                ? 'Asistana bir soru fotoğrafı atıp "📌 Hata Defterine Kaydet" tuşuna basabilir ya da sağ üstten manuel soru ekleyebilirsin.'
                : 'Filtreleri sıfırlayıp tüm sorularını görebilirsin.'}
        </div>
      </div>
    `;
        return;
    }

    grid.innerHTML = filtered.map(m => {
        const diffCls = m.difficulty === 'Kolay' ? 'diff-kolay' : (m.difficulty === 'Zor' ? 'diff-zor' : 'diff-orta');
        const dateDisp = (m.dateStr || '').split('-').reverse().join('.');
        return `
      <div class="mistake-card ${m.mastered ? 'mastered' : ''}" onclick="openMistakeDetail('${m.id}')">
        <div class="mistake-thumb-wrap">
          ${m.imageDataUrl
                ? `<img src="${m.imageDataUrl}" alt="${esc(m.topic)}">`
                : `<div class="mistake-thumb-placeholder">📝</div>`}
          <span class="mistake-status-pill ${m.mastered ? 'ok' : 'todo'}">
            ${m.mastered ? '✅ Öğrenildi' : '🔁 Tekrar'}
          </span>
        </div>
        <div class="mistake-card-body">
          <div class="mistake-badges">
            <span class="badge" style="color:var(--accent)">${esc(m.exam)}</span>
            <span class="badge">${esc(m.subject)}</span>
            <span class="badge ${diffCls}">${esc(m.difficulty)}</span>
          </div>
          <div class="mistake-topic-title">${esc(m.topic)}</div>
          ${m.summary ? `<div class="mistake-summary-text">${esc(m.summary)}</div>` : ''}
          <div class="mistake-card-foot">
            <span>📅 ${dateDisp}</span>
            <span>🔁 ${m.reviewCount || 0} tekrar</span>
          </div>
        </div>
      </div>
    `;
    }).join('');
}

function openMistakeDetail(id) {
    const m = mistakesCache.find(x => x.id === id);
    if (!m) return;
    activeMistakeId = id;

    document.getElementById('mDetTitle').textContent = m.topic;
    const diffCls = m.difficulty === 'Kolay' ? 'diff-kolay' : (m.difficulty === 'Zor' ? 'diff-zor' : 'diff-orta');
    document.getElementById('mDetBadges').innerHTML = `
    <span class="badge" style="color:var(--accent)">${esc(m.exam)}</span>
    <span class="badge">${esc(m.subject)}</span>
    <span class="badge ${diffCls}">${esc(m.difficulty)}</span>
    <span class="badge">${m.mastered ? '✅ Öğrenildi' : '🔁 Tekrar Bekliyor'}</span>
  `;

    const imgBox = document.getElementById('mDetImgBox');
    const imgEl = document.getElementById('mDetImg');
    imgBox.classList.remove('zoomed');
    if (m.imageDataUrl) {
        imgEl.src = m.imageDataUrl;
        imgBox.style.display = 'block';
    } else {
        imgEl.removeAttribute('src');
        imgBox.style.display = 'none';
    }

    const sumBox = document.getElementById('mDetSummaryBox');
    if (m.summary) {
        document.getElementById('mDetSummaryText').textContent = m.summary;
        sumBox.style.display = 'block';
    } else {
        sumBox.style.display = 'none';
    }

    const solBox = document.getElementById('mDetSolutionBox');
    const solBtn = document.getElementById('mDetToggleSolBtn');
    solBox.textContent = m.solution || 'Bu soru için kayıtlı çözüm metni yok.';
    solBox.style.display = 'none';
    solBtn.textContent = '👁️ Çözümü Göster';
    const aiBtn = document.getElementById('mDetAiSolveBtn');
    if (aiBtn) aiBtn.textContent = m.solution ? '🔄 AI ile Yeniden Çöz' : '🤖 AI ile Çözüm Çıkar';


    document.getElementById('mDetReviewCount').textContent = String(m.reviewCount || 0);
    document.getElementById('mDetMasterBtn').textContent = m.mastered ? '↩️ Tekrara Al' : '✅ Öğrenildi İşaretle';
    document.getElementById('mDetNoteInput').value = m.note || '';

    openModal('mistakeDetailModal');
}
async function generateAiSolutionForMistake() {
  const m = mistakesCache.find(x => x.id === activeMistakeId);
  if (!m || typeof solveQuestionWithGemini !== 'function') return;

  const btn = document.getElementById('mDetAiSolveBtn');
  const solBox = document.getElementById('mDetSolutionBox');
  const solToggle = document.getElementById('mDetToggleSolBtn');

  if (btn) { btn.disabled = true; btn.textContent = '⏳ Çözülüyor...'; }
  if (solBox) {
    solBox.style.display = 'block';
    solBox.textContent = '🤖 AI soruyu inceliyor ve adım adım çözüm hazırlıyor...';
  }
  if (solToggle) solToggle.textContent = '🙈 Çözümü Gizle';

  try {
    const res = await solveQuestionWithGemini(m, statusTxt => {
      if (solBox) solBox.textContent = statusTxt;
    });
    openMistakeDetail(m.id);
    const boxAfter = document.getElementById('mDetSolutionBox');
    const togAfter = document.getElementById('mDetToggleSolBtn');
    if (boxAfter) boxAfter.style.display = 'block';
    if (togAfter) togAfter.textContent = '🙈 Çözümü Gizle';
    renderMistakes();
    showToast(`Çözüm kaydedildi${res.correctAnswer ? ' (Cevap: ' + res.correctAnswer + ')' : ''}! ✨`);
    reactCompanion('happy', `${m.topic} sorusunun çözümünü çıkardım ve kaydettim ✨`);
  } catch (err) {
    if (solBox) solBox.textContent = '⚠️ Çözüm çıkarılamadı: ' + (err.message || 'Tekrar dene.');
    showToast('AI çözüm hatası: ' + err.message);
  } finally {
    const btnAfter = document.getElementById('mDetAiSolveBtn');
    if (btnAfter) {
      btnAfter.disabled = false;
      btnAfter.textContent = m.solution ? '🔄 AI ile Yeniden Çöz' : '🤖 AI ile Çözüm Çıkar';
    }
  }
}


function toggleMistakeSolution() {
    const solBox = document.getElementById('mDetSolutionBox');
    const solBtn = document.getElementById('mDetToggleSolBtn');
    const isHidden = solBox.style.display === 'none';
    solBox.style.display = isHidden ? 'block' : 'none';
    solBtn.textContent = isHidden ? '🙈 Çözümü Gizle' : '👁️ Çözümü Göster';
}

async function incrementMistakeReview() {
    const m = mistakesCache.find(x => x.id === activeMistakeId);
    if (!m) return;
    m.reviewCount = (Number(m.reviewCount) || 0) + 1;
    m.lastReviewedAt = Date.now();
    await dbPutMistake(m);
    document.getElementById('mDetReviewCount').textContent = String(m.reviewCount);
    renderMistakes();
    showToast(`Harika! Bu soruyu ${m.reviewCount}. kez tekrar ettin 🔁`);
    reactCompanion('happy', `${m.topic} sorusu tekrar edildi! Unutmak yok artık ✨`);
}

async function toggleMistakeMastered() {
    const m = mistakesCache.find(x => x.id === activeMistakeId);
    if (!m) return;
    m.mastered = !m.mastered;
    await dbPutMistake(m);
    openMistakeDetail(m.id);
    renderMistakes();
    showToast(m.mastered ? 'Öğrenildi olarak işaretlendi! 🎉' : 'Tekrar listesine geri alındı.');
    if (m.mastered) reactCompanion('excited', `${m.exam} ${m.subject} sorusunu tamamen halletmişsin! 🌟`);
}

async function saveMistakePersonalNote() {
    const m = mistakesCache.find(x => x.id === activeMistakeId);
    if (!m) return;
    m.note = document.getElementById('mDetNoteInput').value.trim();
    await dbPutMistake(m);
    renderMistakes();
    showToast('Kişisel notun kaydedildi! 📝');
}

async function deleteCurrentMistake() {
    const m = mistakesCache.find(x => x.id === activeMistakeId);
    if (!m) return;
    if (!confirm(`"${m.topic}" sorusu Hata Defterinden silinsin mi?`)) return;
    await dbDeleteMistake(m.id);
    mistakesCache = mistakesCache.filter(x => x.id !== m.id);
    activeMistakeId = null;
    closeModal('mistakeDetailModal');
    renderMistakes();
    showToast('Soru Hata Defterinden silindi.');
}

function askAssistantAboutMistake() {
    const m = mistakesCache.find(x => x.id === activeMistakeId);
    if (!m) return;
    closeModal('mistakeDetailModal');
    toggleChat(true);
    const prompt = `Hata Defterimdeki şu soruyu tekrar ediyorum: ${m.exam} ${m.subject} - ${m.topic} (${m.difficulty}).${m.summary ? ' Püf noktası: ' + m.summary : ''} Bana bu konuyla ilgili en sık düşülen tuzakları 3 kısa maddede özetler misin?`;
    const imgPayload = m.imageDataUrl
        ? { fullDataUrl: m.imageDataUrl, thumbDataUrl: m.imageDataUrl, mimeType: 'image/jpeg' }
        : null;
    sendQuickChat(prompt, imgPayload);
}

function openMistakeFormModal(editId = null) {
    if (typeof toggleChat === 'function') toggleChat(false);
    const existing = editId ? mistakesCache.find(x => x.id === editId) : null;
    document.getElementById('mFormTitle').textContent = existing ? 'Soruyu Düzenle' : 'Hata Defterine Soru Ekle';
    document.getElementById('mFormId').value = existing ? existing.id : '';
    document.getElementById('mFormExam').value = existing ? existing.exam : 'TYT';
    document.getElementById('mFormSubject').value = existing ? existing.subject : 'Matematik';
    document.getElementById('mFormTopic').value = existing ? existing.topic : '';
    document.getElementById('mFormDiff').value = existing ? existing.difficulty : 'Orta';
    if (document.getElementById('mFormAnswer')) document.getElementById('mFormAnswer').value = existing ? (existing.correctAnswer || '') : '';

    document.getElementById('mFormSummary').value = existing ? existing.summary : '';
    document.getElementById('mFormSolution').value = existing ? existing.solution : '';

    formMistakeImageData = existing ? (existing.imageDataUrl || '') : '';
    updateMistakeFormPreview();
    openModal('mistakeFormModal');
}

function editCurrentMistake() {
    const id = activeMistakeId;
    closeModal('mistakeDetailModal');
    openMistakeFormModal(id);
}

function updateMistakeFormPreview() {
    const prev = document.getElementById('mFormImgPreview');
    const clearBtn = document.getElementById('mFormClearImgBtn');
    if (formMistakeImageData) {
        prev.src = formMistakeImageData;
        prev.style.display = 'inline-block';
        clearBtn.style.display = 'inline-flex';
    } else {
        prev.removeAttribute('src');
        prev.style.display = 'none';
        clearBtn.style.display = 'none';
    }
}

async function handleMistakeFormImage(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) return;
    try {
        const res = await compressImageFile(file, 960, 0.72);
        formMistakeImageData = res.fullDataUrl;
        updateMistakeFormPreview();
        showToast('Fotoğraf eklendi 📷');
    } catch (e) {
        showToast('Fotoğraf işlenemedi.');
    }
}

function clearMistakeFormImage() {
    formMistakeImageData = '';
    updateMistakeFormPreview();
}

// "+ Soru Ekle" penceresi açıkken de Ctrl+V ile ekran görüntüsü yapıştırılabilsin
document.addEventListener('paste', e => {
    const modal = document.getElementById('mistakeFormModal');
    if (!modal || !modal.classList.contains('open')) return;
    const items = e.clipboardData && e.clipboardData.items;
    if (!items) return;
    for (const item of items) {
        if (item.type && item.type.startsWith('image/')) {
            const file = item.getAsFile();
            if (file) {
                e.preventDefault();
                compressImageFile(file, 960, 0.72).then(res => {
                    formMistakeImageData = res.fullDataUrl;
                    updateMistakeFormPreview();
                    showToast('Ekran görüntüsü yapıştırıldı 📷');
                }).catch(() => showToast('Fotoğraf işlenemedi.'));
            }
            break;
        }
    }
});

async function saveMistakeForm(e) {
    e.preventDefault();
    const id = document.getElementById('mFormId').value || null;
    const ok = await saveMistakeEntry({
        id,
        exam: document.getElementById('mFormExam').value,
        subject: document.getElementById('mFormSubject').value,
        topic: document.getElementById('mFormTopic').value.trim(),
        difficulty: document.getElementById('mFormDiff').value,
        correctAnswer: document.getElementById('mFormAnswer')?.value || '',

        summary: document.getElementById('mFormSummary').value.trim(),
        solution: document.getElementById('mFormSolution').value.trim(),
        imageDataUrl: formMistakeImageData
    });
    if (ok) {
        closeModal('mistakeFormModal');
        renderMistakes();
        showToast(id ? 'Soru güncellendi! ✨' : 'Soru Hata Defterine eklendi! 📕');
    }
}

async function exportMistakesBackup() {
    await ensureMistakesLoaded();
    if (mistakesCache.length === 0) {
        showToast('Yedeklenecek soru yok.');
        return;
    }
    const blob = new Blob([JSON.stringify({ version: 1, mistakes: mistakesCache }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yks_hata_defteri_${toLocalDateStr(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`${mistakesCache.length} soru yedeklendi! 📦`);
}

function importMistakesBackup(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
        try {
            const parsed = JSON.parse(reader.result);
            const list = Array.isArray(parsed) ? parsed : parsed?.mistakes;
            if (!Array.isArray(list)) throw new Error('Geçersiz format');
            await ensureMistakesLoaded();
            let added = 0;
            for (const item of list) {
                if (!item || !item.topic) continue;
                const ok = await saveMistakeEntry(item);
                if (ok) added++;
            }
            renderMistakes();
            showToast(`${added} soru Hata Defterine aktarıldı! 🎉`);
        } catch (e) {
            showToast('Yedek dosyası okunamadı.');
        }
    };
    reader.readAsText(file);
}

ensureMistakesLoaded();
// === [BITIS: HATA_DEFTERI_MODULU] ===
