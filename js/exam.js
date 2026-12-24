// =========================================================
// MODUL: exam.js — Akıllı Deneme Oluşturucu, Tekrar Önleyici Algoritma & PDF
// Unity karşılığı: ExamGenerator / BookletExporter
// =========================================================

// === [BASLA: DENEME_MODULU] ===
const EXAM_HISTORY_KEY = 'yks_studyo_exam_history_v1';
const OSYM_SUBJECT_ORDER = ['Türkçe', 'Matematik', 'Geometri', 'Fizik', 'Kimya', 'Biyoloji', 'Diğer'];

let examBuilderMode = 'simple';
let examSelectedSubjects = new Set(OSYM_SUBJECT_ORDER);
let examTopicCounts = {};
let currentPreparedExam = null;

function loadExamHistory() {
  try {
    const raw = localStorage.getItem(EXAM_HISTORY_KEY);
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
  } catch (e) {
    return [];
  }
}

function recordExamHistory(questionIds) {
  if (!Array.isArray(questionIds) || questionIds.length === 0) return;
  const hist = loadExamHistory();
  hist.unshift({ at: Date.now(), ids: questionIds });
  try {
    localStorage.setItem(EXAM_HISTORY_KEY, JSON.stringify(hist.slice(0, 8)));
  } catch (e) { }
}

async function openExamBuilder() {
  if (typeof openExamBuilderWithSource === 'function') return openExamBuilderWithSource();
  await ensureMistakesLoaded();
  if (mistakesCache.length === 0) {
    showToast('Deneme oluşturmak için önce Hata Defterine en az 1 soru eklemelisin! 📕');
    return;
  }
  document.getElementById('examSetupStep').style.display = 'block';
  document.getElementById('examPreviewStep').style.display = 'none';
  setExamBuilderMode(examBuilderMode);
  refreshExamBuilderPools();
  openModal('examBuilderModal');
}

function setExamBuilderMode(mode) {
  examBuilderMode = mode === 'detailed' ? 'detailed' : 'simple';
  document.getElementById('examModeSimpleBtn').classList.toggle('active', examBuilderMode === 'simple');
  document.getElementById('examModeDetailedBtn').classList.toggle('active', examBuilderMode === 'detailed');
  document.getElementById('examSimplePane').style.display = examBuilderMode === 'simple' ? 'block' : 'none';
  document.getElementById('examDetailedPane').style.display = examBuilderMode === 'detailed' ? 'block' : 'none';
  refreshExamBuilderPools();
}

function getBaseExamPool() {
  const fExam = document.getElementById('exExamFilter')?.value || 'ALL';
  const onlyTodo = !!document.getElementById('exOnlyTodo')?.checked;
  return mistakesCache.filter(m => {
    if (fExam !== 'ALL' && m.exam !== fExam) return false;
    if (onlyTodo && m.mastered) return false;
    return true;
  });
}

function toggleExamSubject(subj) {
  if (examSelectedSubjects.has(subj)) {
    examSelectedSubjects.delete(subj);
    Object.keys(examTopicCounts).forEach(k => {
      if (k.startsWith(subj + '::')) delete examTopicCounts[k];
    });
  } else {
    examSelectedSubjects.add(subj);
  }
  refreshExamBuilderPools();
}

function stepExamTopicCount(encodedKey, delta, maxVal) {
  const key = decodeURIComponent(encodedKey);
  const cur = Number(examTopicCounts[key]) || 0;
  const next = Math.max(0, Math.min(maxVal, cur + delta));
  if (next === 0) delete examTopicCounts[key];
  else examTopicCounts[key] = next;
  refreshExamBuilderPools();
}

function clearExamTopicCounts() {
  examTopicCounts = {};
  refreshExamBuilderPools();
}

function refreshExamBuilderPools() {
  const basePool = getBaseExamPool();

  if (examBuilderMode === 'simple') {
    const fSubj = document.getElementById('exSimpleSubject')?.value || 'ALL';
    const filtered = fSubj === 'ALL' ? basePool : basePool.filter(m => m.subject === fSubj);
    const easy = filtered.filter(m => m.difficulty === 'Kolay').length;
    const med = filtered.filter(m => m.difficulty === 'Orta').length;
    const hard = filtered.filter(m => m.difficulty === 'Zor').length;
    const sumEl = document.getElementById('exPoolSummary');
    if (sumEl) {
      sumEl.innerHTML = filtered.length > 0
        ? `📦 Uygun Havuz: <strong>${filtered.length} soru</strong> (Kolay: ${easy} • Orta: ${med} • Zor: ${hard})`
        : '⚠️ Bu filtrelere uyan soru yok. "Sadece Tekrar Bekleyenler" tikini kaldırabilir veya sınav/ders filtresini genişletebilirsin.';
    }
    return;
  }

  const subjMap = {};
  basePool.forEach(m => { subjMap[m.subject] = (subjMap[m.subject] || 0) + 1; });

  const subjEl = document.getElementById('exDetailedSubjects');
  if (subjEl) {
    subjEl.innerHTML = OSYM_SUBJECT_ORDER
      .filter(s => subjMap[s] > 0)
      .map(s => `
        <button type="button" class="exam-subj-chip ${examSelectedSubjects.has(s) ? 'active' : ''}" onclick="toggleExamSubject('${s}')">
          ${esc(s)} (${subjMap[s]})
        </button>
      `).join('') || '<span style="font-size:12.5px; color:var(--text-muted);">Bu filtrede uygun ders yok.</span>';
  }

  const activePool = basePool.filter(m => examSelectedSubjects.has(m.subject));

  const topicMap = {};
  activePool.forEach(m => {
    const key = `${m.subject}::${m.topic}`;
    if (!topicMap[key]) topicMap[key] = { key, subject: m.subject, topic: m.topic, count: 0 };
    topicMap[key].count++;
  });

  Object.keys(examTopicCounts).forEach(k => {
    if (!topicMap[k]) delete examTopicCounts[k];
    else if (examTopicCounts[k] > topicMap[k].count) examTopicCounts[k] = topicMap[k].count;
  });

  const topicRows = Object.values(topicMap).sort((a, b) =>
    OSYM_SUBJECT_ORDER.indexOf(a.subject) - OSYM_SUBJECT_ORDER.indexOf(b.subject) || b.count - a.count
  );

  const totalPickedTopics = Object.values(examTopicCounts).reduce((a, b) => a + b, 0);
  const sumTxt = document.getElementById('exTopicSumText');
  if (sumTxt) sumTxt.textContent = String(totalPickedTopics);

  const topicEl = document.getElementById('exDetailedTopics');
  if (topicEl) {
    topicEl.innerHTML = topicRows.length > 0
      ? topicRows.map(tr => {
        const val = examTopicCounts[tr.key] || 0;
        const encKey = encodeURIComponent(tr.key);
        return `
            <div class="exam-topic-row">
              <div style="min-width:0;">
                <span class="badge" style="margin-right:5px;">${esc(tr.subject)}</span>
                <strong>${esc(tr.topic)}</strong>
                <span style="color:var(--text-muted); font-size:11.5px; margin-left:4px;">(havuz: ${tr.count})</span>
              </div>
              <div class="exam-stepper">
                <button type="button" onclick="stepExamTopicCount('${encKey}', -1, ${tr.count})">−</button>
                <span>${val}</span>
                <button type="button" onclick="stepExamTopicCount('${encKey}', 1, ${tr.count})">+</button>
              </div>
            </div>
          `;
      }).join('')
      : '<div style="text-align:center; padding:14px; font-size:12.5px; color:var(--text-muted);">Üstten en az bir ders seç.</div>';
  }

  const easy = activePool.filter(m => m.difficulty === 'Kolay').length;
  const med = activePool.filter(m => m.difficulty === 'Orta').length;
  const hard = activePool.filter(m => m.difficulty === 'Zor').length;
  const sumEl = document.getElementById('exPoolSummary');
  if (sumEl) {
    sumEl.innerHTML = activePool.length > 0
      ? `📦 Seçili Ders Havuzu: <strong>${activePool.length} soru</strong> (Kolay: ${easy} • Orta: ${med} • Zor: ${hard})`
      : '⚠️ Seçili derslerde uygun soru bulunamadı.';
  }
}

// =========================================================
// AKILLI SEÇİM ALGORİTMASI (Spaced Repetition + Cooldown + Anti-Clumping)
// =========================================================
function computeQuestionPriority(q, recentExams, extraRandom = 18) {
  let score = 0;
  const id = q.id;

  if (recentExams[0] && recentExams[0].ids.includes(id)) score -= 1200;
  else if (recentExams[1] && recentExams[1].ids.includes(id)) score -= 450;
  else if (recentExams[2] && recentExams[2].ids.includes(id)) score -= 180;
  else if (recentExams[3] && recentExams[3].ids.includes(id)) score -= 60;

  if (!q.mastered) score += 130;
  const rev = Number(q.reviewCount) || 0;
  score += Math.max(0, 70 - rev * 16);

  const lastTime = q.lastReviewedAt || q.createdAt || Date.now();
  const daysAgo = Math.max(0, (Date.now() - lastTime) / (1000 * 60 * 60 * 24));
  score += Math.min(50, daysAgo * 3.5);

  score += Math.random() * extraRandom;
  return score;
}

function pickByDifficultyQuota(candidates, totalTarget, diffQuotas, scoreMap) {
  const chosen = [];
  const usedIds = new Set();
  const notices = [];
  const sortedAll = [...candidates].sort((a, b) => scoreMap.get(b.id) - scoreMap.get(a.id));

  const quotaSum = (diffQuotas.Kolay || 0) + (diffQuotas.Orta || 0) + (diffQuotas.Zor || 0);
  if (quotaSum > 0) {
    for (const diff of ['Zor', 'Orta', 'Kolay']) {
      const want = Number(diffQuotas[diff]) || 0;
      if (want <= 0) continue;
      const matches = sortedAll.filter(q => q.difficulty === diff && !usedIds.has(q.id));
      const take = matches.slice(0, want);
      take.forEach(q => { chosen.push(q); usedIds.add(q.id); });
      if (take.length < want) {
        notices.push(`İstenen ${want} "${diff}" sorudan havuzda ${take.length} tane vardı.`);
      }
    }
  }

  const finalTarget = Math.min(candidates.length, totalTarget || quotaSum || candidates.length);
  if (chosen.length < finalTarget) {
    const remaining = sortedAll.filter(q => !usedIds.has(q.id));
    const need = finalTarget - chosen.length;
    remaining.slice(0, need).forEach(q => { chosen.push(q); usedIds.add(q.id); });
  }
  return { chosen, notices };
}

function orderExamQuestions(questions, orderMode) {
  if (orderMode === 'osym') {
    return [...questions].sort((a, b) => {
      const sa = OSYM_SUBJECT_ORDER.indexOf(a.subject);
      const sb = OSYM_SUBJECT_ORDER.indexOf(b.subject);
      if (sa !== sb) return (sa === -1 ? 99 : sa) - (sb === -1 ? 99 : sb);
      return a.topic.localeCompare(b.topic, 'tr');
    });
  }

  const remaining = [...questions];
  const ordered = [];
  while (remaining.length > 0) {
    if (ordered.length === 0) {
      ordered.push(remaining.shift());
      continue;
    }
    const prev = ordered[ordered.length - 1];
    let idx = remaining.findIndex(q => q.subject !== prev.subject && q.topic !== prev.topic);
    if (idx === -1) idx = remaining.findIndex(q => q.topic !== prev.topic);
    if (idx === -1) idx = 0;
    ordered.push(remaining.splice(idx, 1)[0]);
  }
  return ordered;
}

function buildAndPreviewExam(isReshuffle = false) {
  if (typeof examSourceType !== 'undefined' && examSourceType === 'pdf' && typeof buildPdfExamAndPreview === 'function') return buildPdfExamAndPreview();
  if (typeof examSourceType !== 'undefined' && examSourceType === 'mix' && typeof buildMixExamAndPreview === 'function') return buildMixExamAndPreview();

  const basePool = getBaseExamPool();
  const orderMode = document.getElementById('exOrderMode')?.value || 'interleave';
  const recentExams = loadExamHistory();
  const notices = [];
  let selected = [];

  const scoreMap = new Map();
  const randSpread = isReshuffle ? 55 : 20;
  basePool.forEach(q => scoreMap.set(q.id, computeQuestionPriority(q, recentExams, randSpread)));

  if (examBuilderMode === 'simple') {
    const fSubj = document.getElementById('exSimpleSubject')?.value || 'ALL';
    const pool = fSubj === 'ALL' ? basePool : basePool.filter(m => m.subject === fSubj);
    if (pool.length === 0) {
      showToast('Bu seçimde uygun soru bulunamadı.');
      return;
    }
    const reqCount = Math.max(1, Number(document.getElementById('exSimpleCount')?.value) || 10);
    const targetCount = Math.min(pool.length, reqCount);
    if (reqCount > pool.length) {
      notices.push(`Havuzda toplam ${pool.length} uygun soru bulunduğu için deneme ${pool.length} soru olarak hazırlandı.`);
    }

    const mix = document.getElementById('exSimpleDiffMix')?.value || 'any';
    let quotas = { Kolay: 0, Orta: 0, Zor: 0 };
    if (mix === 'balanced') {
      quotas = {
        Kolay: Math.round(targetCount * 0.2),
        Zor: Math.round(targetCount * 0.3),
        Orta: Math.max(0, targetCount - Math.round(targetCount * 0.2) - Math.round(targetCount * 0.3))
      };
    } else if (mix === 'hard') {
      quotas = {
        Zor: Math.round(targetCount * 0.6),
        Orta: Math.max(0, targetCount - Math.round(targetCount * 0.6)),
        Kolay: 0
      };
    } else if (mix === 'only_hard') {
      quotas = { Zor: targetCount, Orta: 0, Kolay: 0 };
    }

    const res = pickByDifficultyQuota(pool, targetCount, quotas, scoreMap);
    selected = res.chosen;
    notices.push(...res.notices);
  } else {
    const activePool = basePool.filter(m => examSelectedSubjects.has(m.subject));
    if (activePool.length === 0) {
      showToast('Lütfen soru içeren en az bir ders seç.');
      return;
    }

    const wantEasy = Math.max(0, Number(document.getElementById('exDetEasy')?.value) || 0);
    const wantMed = Math.max(0, Number(document.getElementById('exDetMedium')?.value) || 0);
    const wantHard = Math.max(0, Number(document.getElementById('exDetHard')?.value) || 0);
    const diffQuotas = { Kolay: wantEasy, Orta: wantMed, Zor: wantHard };
    const diffSum = wantEasy + wantMed + wantHard;

    const topicEntries = Object.entries(examTopicCounts).filter(([, c]) => c > 0);
    if (topicEntries.length > 0) {
      const usedIds = new Set();
      const remDiff = { ...diffQuotas };

      for (const [key, count] of topicEntries) {
        const [subj, topic] = key.split('::');
        const topicPool = activePool.filter(q => q.subject === subj && q.topic === topic && !usedIds.has(q.id));
        const ranked = [...topicPool].sort((a, b) => {
          const bonusA = (remDiff[a.difficulty] || 0) > 0 ? 90 : 0;
          const bonusB = (remDiff[b.difficulty] || 0) > 0 ? 90 : 0;
          return (scoreMap.get(b.id) + bonusB) - (scoreMap.get(a.id) + bonusA);
        });
        ranked.slice(0, count).forEach(q => {
          selected.push(q);
          usedIds.add(q.id);
          if (remDiff[q.difficulty] > 0) remDiff[q.difficulty]--;
        });
      }
      if (diffSum > 0) {
        const leftDiff = (remDiff.Kolay || 0) + (remDiff.Orta || 0) + (remDiff.Zor || 0);
        if (leftDiff > 0) {
          notices.push('Seçtiğin konulardaki zorluk dağılımı nedeniyle bazı zorluk hedefleri en yakın sorularla karşılandı.');
        }
      }
    } else {
      const targetCount = diffSum > 0 ? Math.min(activePool.length, diffSum) : Math.min(activePool.length, 15);
      const res = pickByDifficultyQuota(activePool, targetCount, diffQuotas, scoreMap);
      selected = res.chosen;
      notices.push(...res.notices);
    }
  }

  if (recentExams[0]) {
    const repeated = selected.filter(q => recentExams[0].ids.includes(q.id)).length;
    if (repeated > 0) {
      notices.push(`Havuzda yeterli yeni soru kalmadığı için ${repeated} soru önceki denemeden alındı.`);
    }
  }

  const ordered = orderExamQuestions(selected, orderMode);
  const examNo = loadExamHistory().length + 1;
  const fExamLbl = document.getElementById('exExamFilter')?.value || 'ALL';
  const defaultTitle = `${fExamLbl === 'ALL' ? 'YKS' : fExamLbl} Tekrar Denemesi #${examNo}`;

  currentPreparedExam = {
    title: defaultTitle,
    createdAt: Date.now(),
    questions: ordered,
    notices
  };

  renderExamPreview();
}

function renderExamPreview() {
  if (!currentPreparedExam) return;
  document.getElementById('examSetupStep').style.display = 'none';
  const pPane = document.getElementById('examPdfPane'); if (pPane) pPane.style.display = 'none';
  const xPane = document.getElementById('examMixPane'); if (xPane) xPane.style.display = 'none';

  const swEl = document.getElementById('examSourceSwitcher'); if (swEl) swEl.style.display = 'none';
  document.getElementById('examPreviewStep').style.display = 'block';
  document.getElementById('exPreviewTitle').value = currentPreparedExam.title;

  const qs = currentPreparedExam.questions;
  const easy = qs.filter(q => q.difficulty === 'Kolay').length;
  const med = qs.filter(q => q.difficulty === 'Orta').length;
  const hard = qs.filter(q => q.difficulty === 'Zor').length;
  const estMin = Math.max(5, Math.round(qs.length * 1.8));
  document.getElementById('exPreviewStats').textContent =
    `Toplam ${qs.length} soru • Kolay: ${easy} | Orta: ${med} | Zor: ${hard} • Önerilen süre: ~${estMin} dk`;

  const noticeBox = document.getElementById('exPreviewNotice');
  if (currentPreparedExam.notices.length > 0) {
    noticeBox.innerHTML = 'ℹ️ ' + currentPreparedExam.notices.map(esc).join('<br>ℹ️ ');
    noticeBox.style.display = 'block';
  } else {
    noticeBox.style.display = 'none';
  }

  document.getElementById('exPreviewList').innerHTML = qs.map((q, i) => {
    const diffCls = q.difficulty === 'Kolay' ? 'diff-kolay' : (q.difficulty === 'Zor' ? 'diff-zor' : 'diff-orta');
    return `
      <div class="exam-preview-item">
        <span class="exam-q-num">${i + 1}</span>
        <div style="flex:1; min-width:0;">
          <strong>${esc(q.topic)}</strong>
          <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">
            ${esc(q.exam)} • ${esc(q.subject)} ${q.imageDataUrl ? '• 📷 Fotoğraflı' : '• 📝 Metin'}
          </div>
        </div>
        <span class="badge ${diffCls}">${esc(q.difficulty)}</span>
      </div>
    `;
  }).join('');
}

function backToExamSetup() {
  document.getElementById('examPreviewStep').style.display = 'none';
  const swEl = document.getElementById('examSourceSwitcher'); if (swEl) swEl.style.display = 'grid';
  if (typeof setExamSourceType === 'function' && typeof examSourceType !== 'undefined') setExamSourceType(examSourceType);
  else document.getElementById('examSetupStep').style.display = 'block';
}


function launchExamSolver() {
  if (!currentPreparedExam || !currentPreparedExam.questions.length) return;
  currentPreparedExam.title = document.getElementById('exPreviewTitle').value.trim() || currentPreparedExam.title;
  recordExamHistory(currentPreparedExam.questions.map(q => q.id));
  if (typeof archiveGeneratedExam === 'function') archiveGeneratedExam(currentPreparedExam);

  if (typeof markPdfExamQuestionsUsed === 'function') markPdfExamQuestionsUsed(currentPreparedExam);
  if (typeof openExamSolver === 'function') {
    closeModal('examBuilderModal');
    openExamSolver(currentPreparedExam);
  } else {
    showToast('Çizimli Çözüm Ekranı bir sonraki aşamada (5B) aktif olacak! Şimdilik PDF olarak indirebilirsin 📄');
  }
}

// =========================================================
// PDF / YAZDIRILABİLİR ÖSYM KİTAPÇIK ÜRETİCİ
// =========================================================
function buildExamPrintHTML(exam, layoutMode, includeSolutions) {
  const isTwoCol = layoutMode === '2col';
  const dateDisp = toLocalDateStr(new Date()).split('-').reverse().join('.');
  const qs = exam.questions;
  const estMin = Math.max(5, Math.round(qs.length * 1.8));

  const qCardsHtml = qs.map((q, i) => `
    <article class="q-block">
      <div class="q-head">
        <span class="q-no">${i + 1}.</span>
        <span class="q-tag">${esc(q.exam)} • ${esc(q.subject)} • ${esc(q.topic)}</span>
        <span class="q-diff q-diff-${trNorm(q.difficulty)}">${esc(q.difficulty)}</span>
      </div>
      ${q.imageDataUrl
      ? `<div class="q-img-wrap"><img src="${q.imageDataUrl}" alt="Soru ${i + 1}"></div>`
      : `<div class="q-text-fallback">${esc(q.summary || q.solution || 'Metin sorusu')}</div>`}
      ${!isTwoCol ? '<div class="q-scratch-space">Çözüm Alanı</div>' : ''}
    </article>
  `).join('');

  const solutionsHtml = includeSolutions ? `
    <section class="sol-page">
      <h2>🔑 Çözüm & Püf Noktası Rehberi</h2>
      ${qs.map((q, i) => `
        <div class="sol-item">
          <div class="sol-head"><strong>${i + 1}. ${esc(q.exam)} ${esc(q.subject)} — ${esc(q.topic)}</strong> (${esc(q.difficulty)})</div>
          ${q.summary ? `<div class="sol-tip">💡 <b>Püf Noktası:</b> ${esc(q.summary)}</div>` : ''}
          ${q.note ? `<div class="sol-note">📝 <b>Kişisel Not:</b> ${esc(q.note)}</div>` : ''}
          ${q.solution ? `<div class="sol-body">${esc(q.solution)}</div>` : ''}
        </div>
      `).join('')}
    </section>
  ` : '';

  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8">
<title>${esc(exam.title)}</title>
<style>
  @page { size: A4; margin: 12mm; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif; color: #111827; margin: 0; padding: 0; background: #f8fafc; }
  .toolbar {
    position: sticky; top: 0; z-index: 10;
    background: #1e293b; color: #fff; padding: 12px 18px;
    display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  }
  .toolbar button {
    background: #ec4899; color: #fff; border: none; padding: 9px 18px;
    border-radius: 10px; font-weight: 700; font-size: 14px; cursor: pointer;
  }
  .page {
    max-width: 210mm; margin: 16px auto; background: #fff;
    padding: 16mm 14mm; box-shadow: 0 8px 30px rgba(0,0,0,0.08);
  }
  .booklet-head {
    border: 2px solid #1e293b; border-radius: 10px; padding: 12px 16px;
    margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;
  }
  .booklet-head h1 { margin: 0; font-size: 18px; }
  .booklet-meta { font-size: 12px; color: #475569; margin-top: 3px; }
  .q-container {
    ${isTwoCol ? 'column-count: 2; column-gap: 8mm; column-rule: 1px solid #cbd5e1;' : 'display: flex; flex-direction: column; gap: 10mm;'}
  }
  .q-block {
    break-inside: avoid; page-break-inside: avoid;
    border-bottom: 1px dashed #cbd5e1; padding-bottom: 10px; margin-bottom: 12px;
  }
  .q-head { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 7px; font-size: 11.5px; }
  .q-no { font-weight: 900; font-size: 14px; background: #1e293b; color: #fff; padding: 1px 7px; border-radius: 5px; }
  .q-tag { color: #334155; font-weight: 700; }
  .q-diff { margin-left: auto; font-weight: 800; padding: 1px 6px; border-radius: 4px; border: 1px solid #cbd5e1; font-size: 10.5px; }
  .q-diff-zor { color: #b91c1c; border-color: #fca5a5; }
  .q-diff-orta { color: #b45309; border-color: #fcd34d; }
  .q-diff-kolay { color: #047857; border-color: #6ee7b7; }
  .q-img-wrap { text-align: center; }
  .q-img-wrap img { max-width: 100%; height: auto; max-height: ${isTwoCol ? '115mm' : '155mm'}; object-fit: contain; border-radius: 4px; }
  .q-text-fallback { font-size: 12.5px; line-height: 1.5; padding: 8px; background: #f8fafc; border-radius: 6px; white-space: pre-line; }
  .q-scratch-space {
    margin-top: 8px; height: 55mm; border: 1px dashed #cbd5e1; border-radius: 8px;
    padding: 6px 10px; font-size: 10.5px; color: #94a3b8;
  }
  .sol-page { page-break-before: always; break-before: page; padding-top: 6mm; }
  .sol-page h2 { font-size: 16px; border-bottom: 2px solid #1e293b; padding-bottom: 6px; margin-top: 0; }
  .sol-item { break-inside: avoid; margin-bottom: 10px; padding: 8px 10px; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 12px; }
  .sol-tip { margin-top: 4px; color: #0f172a; }
  .sol-note { margin-top: 3px; color: #475569; }
  .sol-body { margin-top: 5px; white-space: pre-line; line-height: 1.48; color: #1e293b; }
  @media print {
    body { background: #fff; }
    .toolbar { display: none !important; }
    .page { max-width: none; margin: 0; padding: 0; box-shadow: none; }
  }
</style>
</head>
<body>
  <div class="toolbar">
    <div><strong>📄 ${esc(exam.title)}</strong> — Yazdırma ekranında hedef olarak <b>"PDF olarak kaydet"</b> seçebilirsin.</div>
    <button onclick="window.print()">🖨️ PDF Olarak Kaydet / Yazdır</button>
  </div>
  <main class="page">
    <header class="booklet-head">
      <div>
        <h1>${esc(exam.title)}</h1>
        <div class="booklet-meta">Tarih: ${dateDisp} • Toplam ${qs.length} Soru • Önerilen Süre: ${estMin} dk</div>
      </div>
      <div class="booklet-meta" style="text-align:right;">
        Doğru: ____ &nbsp; Yanlış: ____ &nbsp; Boş: ____ &nbsp; Net: ____
      </div>
    </header>
    <section class="q-container">${qCardsHtml}</section>
    ${solutionsHtml}
  </main>
  <script>
    window.addEventListener('load', function() {
      setTimeout(function() { try { window.print(); } catch(e) {} }, 350);
    });
  <\/script>
</body>
</html>`;
}

function exportActiveExamPDF(customExam = null) {
  const exam = customExam || currentPreparedExam;
  if (!exam || !exam.questions || exam.questions.length === 0) return;

  if (!customExam) {
    exam.title = document.getElementById('exPreviewTitle')?.value.trim() || exam.title;
  }
  const layoutMode = document.getElementById('exPdfLayout')?.value || '2col';
  const includeSol = document.getElementById('exPdfIncludeSol') ? document.getElementById('exPdfIncludeSol').checked : true;

  recordExamHistory(exam.questions.map(q => q.id));
  if (typeof markPdfExamQuestionsUsed === 'function') markPdfExamQuestionsUsed(currentPreparedExam)
  const printHtml = buildExamPrintHTML(exam, layoutMode, includeSol);

  const win = window.open('', '_blank');
  if (win) {
    win.document.open();
    win.document.write(printHtml);
    win.document.close();
    showToast('PDF kitapçığı hazırlandı! Yazdırma ekranından "PDF olarak kaydet" seç 📄');
    return;
  }

  let frame = document.getElementById('examPrintFallbackFrame');
  if (frame) frame.remove();
  frame = document.createElement('iframe');
  frame.id = 'examPrintFallbackFrame';
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  document.body.appendChild(frame);
  frame.contentDocument.open();
  frame.contentDocument.write(printHtml);
  frame.contentDocument.close();
  showToast('PDF yazdırma penceresi açılıyor... 📄');
}
const EXAM_CODE_SEQ_KEY = 'yks_studyo_exam_code_seq_v1';

function ensureExamCode(exam) {
  if (exam && exam.examCode) return exam.examCode;
  let nextNum = 1;
  try {
    nextNum = (Number(localStorage.getItem(EXAM_CODE_SEQ_KEY)) || 0) + 1;
    localStorage.setItem(EXAM_CODE_SEQ_KEY, String(nextNum));
  } catch (e) {}
  const code = 'DNM-' + String(nextNum).padStart(3, '0');
  if (exam) exam.examCode = code;
  return code;
}

function isRealSummaryTip(q) {
  const s = String(q?.summary || '').trim();
  if (!s) return false;
  if (q.source === 'pdf' && /•\s*PDF\s*s\.\d+/i.test(s)) return false;
  return true;
}

function buildExamPrintHTML(exam, opts = {}) {
  const layoutMode = opts.layoutMode || '2col';
  const spaceMm = Math.max(0, Number(opts.spaceMm ?? 80));
  const includeOptic = opts.includeOptic !== false;
  const includeSolutions = !!opts.includeSolutions;
  const isTwoCol = layoutMode === '2col';
  const dateDisp = toLocalDateStr(new Date()).split('-').reverse().join('.');
  const qs = exam.questions || [];
  const estMin = Math.max(5, Math.round(qs.length * 1.8));
  const examCode = ensureExamCode(exam);

  const qCardsHtml = qs.map((q, i) => `
    <article class="q-block">
      <div class="q-head">
        <span class="q-no">${i + 1}.</span>
        <span class="q-tag">${esc(q.exam || 'TYT')} • ${esc(q.subject || 'Genel')} • ${esc(q.topic || '')}</span>
        <span class="q-diff q-diff-${trNorm(q.difficulty || 'Orta')}">${esc(q.difficulty || 'Orta')}</span>
      </div>
      ${q.imageDataUrl
        ? `<div class="q-img-wrap"><img src="${q.imageDataUrl}" alt="Soru ${i + 1}"></div>`
        : `<div class="q-text-fallback">${esc(q.summary || q.solution || 'Metin sorusu')}</div>`}
      ${spaceMm > 0 ? `<div class="q-scratch-space" style="height:${spaceMm}mm;">Çözüm Alanı</div>` : ''}
    </article>
  `).join('');

  const opticRowsHtml = qs.map((q, i) => `
    <div class="omr-row">
      <span class="omr-qno">${String(i + 1).padStart(2, '0')}</span>
      <div class="omr-bubbles">
        <span class="omr-b">A</span>
        <span class="omr-b">B</span>
        <span class="omr-b">C</span>
        <span class="omr-b">D</span>
        <span class="omr-b">E</span>
      </div>
    </div>
  `).join('');

  const opticPageHtml = includeOptic ? `
    <section class="omr-page">
      <div class="omr-frame">
        <div class="omr-corner tl"></div>
        <div class="omr-corner tr"></div>
        <div class="omr-corner bl"></div>
        <div class="omr-corner br"></div>

        <div class="omr-header">
          <div>
            <div class="omr-kicker">YKS ODAK STÜDYO • OPTİK CEVAP FORMU</div>
            <h2 class="omr-title">${esc(exam.title)}</h2>
            <div class="omr-sub">Tarih: ${dateDisp} • Toplam ${qs.length} Soru • Baloncukları koyu kalemle doldurup fotoğrafını uygulamaya yükle.</div>
          </div>
          <div class="omr-code-box">
            <div class="omr-code-lbl">DENEME KODU</div>
            <div class="omr-code-val">${esc(examCode)}</div>
          </div>
        </div>

        <div class="omr-grid">
          ${opticRowsHtml}
        </div>
      </div>
    </section>
  ` : '';

  let solutionsHtml = '';
  if (includeSolutions) {
    const keyItems = qs.map((q, i) => {
      const k = (typeof resolveQuestionAnswerKey === 'function')
        ? resolveQuestionAnswerKey(q)
        : (q.correctAnswer || '');
      return `<span class="ans-chip"><b>${i + 1}.</b> ${k || '—'}</span>`;
    }).join('');

    const realSolCards = qs
      .map((q, i) => ({ q, i }))
      .filter(({ q }) => (q.solution && q.solution.trim()) || isRealSummaryTip(q) || (q.note && q.note.trim()))
      .map(({ q, i }) => `
        <div class="sol-item">
          <div class="sol-head"><strong>${i + 1}. ${esc(q.exam)} ${esc(q.subject)} — ${esc(q.topic)}</strong> (${esc(q.difficulty)})</div>
          ${isRealSummaryTip(q) ? `<div class="sol-tip">💡 <b>Püf Noktası:</b> ${esc(q.summary)}</div>` : ''}
          ${q.note ? `<div class="sol-note">📝 <b>Kişisel Not:</b> ${esc(q.note)}</div>` : ''}
          ${q.solution ? `<div class="sol-body">${esc(q.solution)}</div>` : ''}
        </div>
      `).join('');

    solutionsHtml = `
      <section class="sol-page">
        <h2>🔑 Cevap Anahtarı & Kayıtlı Çözümler (${esc(examCode)})</h2>
        <div class="ans-key-grid">${keyItems}</div>
        ${realSolCards || '<div style="font-size:12px; color:#64748b; margin-top:10px;">Henüz kayıtlı yazılı çözüm yok; yanlış soruların çözümünü uygulamadan tek tıkla AI ile çıkarabilirsin.</div>'}
      </section>
    `;
  }

  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8">
<title>${esc(examCode)} — ${esc(exam.title)}</title>
<style>
  @page { size: A4; margin: 11mm; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif; color: #111827; margin: 0; padding: 0; background: #f8fafc; }
  .toolbar {
    position: sticky; top: 0; z-index: 10;
    background: #1e293b; color: #fff; padding: 12px 18px;
    display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  }
  .toolbar button {
    background: #ec4899; color: #fff; border: none; padding: 9px 18px;
    border-radius: 10px; font-weight: 700; font-size: 14px; cursor: pointer;
  }
  .page {
    max-width: 210mm; margin: 16px auto; background: #fff;
    padding: 14mm 12mm; box-shadow: 0 8px 30px rgba(0,0,0,0.08);
  }
  .booklet-head {
    border: 2px solid #1e293b; border-radius: 10px; padding: 10px 14px;
    margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;
  }
  .booklet-head h1 { margin: 0; font-size: 17px; }
  .booklet-meta { font-size: 11.5px; color: #475569; margin-top: 3px; }
  .code-pill { display:inline-block; background:#1e293b; color:#fff; font-weight:900; padding:2px 8px; border-radius:6px; font-size:12px; margin-right:6px; letter-spacing:0.5px; }
  .q-container {
    ${isTwoCol ? 'column-count: 2; column-gap: 7mm; column-rule: 1px solid #cbd5e1;' : 'display: flex; flex-direction: column; gap: 8mm;'}
  }
  .q-block {
    break-inside: avoid; page-break-inside: avoid;
    border-bottom: 1px dashed #cbd5e1; padding-bottom: 8px; margin-bottom: 10px;
  }
  .q-head { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 6px; font-size: 11px; }
  .q-no { font-weight: 900; font-size: 13px; background: #1e293b; color: #fff; padding: 1px 7px; border-radius: 5px; }
  .q-tag { color: #334155; font-weight: 700; }
  .q-diff { margin-left: auto; font-weight: 800; padding: 1px 6px; border-radius: 4px; border: 1px solid #cbd5e1; font-size: 10px; }
  .q-diff-zor { color: #b91c1c; border-color: #fca5a5; }
  .q-diff-orta { color: #b45309; border-color: #fcd34d; }
  .q-diff-kolay { color: #047857; border-color: #6ee7b7; }
  .q-img-wrap { text-align: center; }
  .q-img-wrap img { max-width: 100%; height: auto; max-height: ${isTwoCol ? '110mm' : '150mm'}; object-fit: contain; border-radius: 4px; }
  .q-text-fallback { font-size: 12px; line-height: 1.5; padding: 8px; background: #f8fafc; border-radius: 6px; white-space: pre-line; }
  .q-scratch-space {
    margin-top: 6px; border: 1px dashed #cbd5e1; border-radius: 8px;
    padding: 5px 8px; font-size: 9.5px; color: #94a3b8;
    background-image: radial-gradient(#e2e8f0 0.8px, transparent 0.8px);
    background-size: 5mm 5mm;
  }
  .omr-page { page-break-before: always; break-before: page; padding-top: 2mm; }
  .omr-frame {
    position: relative; border: 2.5px solid #0f172a; border-radius: 12px; padding: 14mm 12mm;
    min-height: 245mm;
  }
  .omr-corner { position: absolute; width: 9mm; height: 9mm; background: #0f172a; }
  .omr-corner.tl { top: 3mm; left: 3mm; }
  .omr-corner.tr { top: 3mm; right: 3mm; }
  .omr-corner.bl { bottom: 3mm; left: 3mm; }
  .omr-corner.br { bottom: 3mm; right: 3mm; }
  .omr-header {
    display: flex; justify-content: space-between; align-items: center; gap: 12px;
    border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 14px;
  }
  .omr-kicker { font-size: 10px; font-weight: 800; letter-spacing: 1px; color: #475569; }
  .omr-title { margin: 3px 0 4px; font-size: 18px; color: #0f172a; }
  .omr-sub { font-size: 11px; color: #475569; }
  .omr-code-box {
    border: 2.5px solid #0f172a; border-radius: 10px; padding: 7px 14px; text-align: center;
    background: #f8fafc; flex-shrink: 0;
  }
  .omr-code-lbl { font-size: 9px; font-weight: 800; letter-spacing: 0.8px; color: #475569; }
  .omr-code-val { font-size: 20px; font-weight: 900; letter-spacing: 1px; color: #0f172a; }
  .omr-grid {
    display: grid; grid-template-columns: repeat(2, 1fr); column-gap: 14mm; row-gap: 4.5mm;
  }
  .omr-row {
    display: flex; align-items: center; gap: 10px;
    padding: 4px 8px; border-bottom: 1px solid #e2e8f0;
  }
  .omr-qno {
    width: 26px; font-weight: 900; font-size: 13px; color: #0f172a;
    font-variant-numeric: tabular-nums;
  }
  .omr-bubbles { display: flex; align-items: center; gap: 8px; }
  .omr-b {
    width: 24px; height: 24px; border-radius: 50%;
    border: 1.8px solid #0f172a; display: inline-flex;
    align-items: center; justify-content: center;
    font-size: 11px; font-weight: 800; color: #334155;
  }
  .sol-page { page-break-before: always; break-before: page; padding-top: 4mm; }
  .sol-page h2 { font-size: 16px; border-bottom: 2px solid #1e293b; padding-bottom: 6px; margin-top: 0; }
  .ans-key-grid { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
  .ans-chip { border: 1px solid #cbd5e1; border-radius: 6px; padding: 4px 9px; font-size: 12px; background: #f8fafc; }
  .sol-item { break-inside: avoid; margin-bottom: 10px; padding: 8px 10px; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 12px; }
  .sol-tip { margin-top: 4px; color: #0f172a; }
  .sol-note { margin-top: 3px; color: #475569; }
  .sol-body { margin-top: 5px; white-space: pre-line; line-height: 1.48; color: #1e293b; }
  @media print {
    body { background: #fff; }
    .toolbar { display: none !important; }
    .page { max-width: none; margin: 0; padding: 0; box-shadow: none; }
    .omr-frame { min-height: 255mm; }
  }
</style>
</head>
<body>
  <div class="toolbar">
    <div><span class="code-pill">${esc(examCode)}</span> <strong>${esc(exam.title)}</strong> — Hedef olarak <b>"PDF olarak kaydet"</b> seç.</div>
    <button onclick="window.print()">🖨️ PDF Olarak Kaydet / Yazdır</button>
  </div>
  <main class="page">
    <header class="booklet-head">
      <div>
        <h1><span class="code-pill">${esc(examCode)}</span>${esc(exam.title)}</h1>
        <div class="booklet-meta">Tarih: ${dateDisp} • Toplam ${qs.length} Soru • Önerilen Süre: ${estMin} dk</div>
      </div>
      <div class="booklet-meta" style="text-align:right;">
        Doğru: ____ &nbsp; Yanlış: ____ &nbsp; Boş: ____ &nbsp; Net: ____
      </div>
    </header>
    <section class="q-container">${qCardsHtml}</section>
    ${opticPageHtml}
    ${solutionsHtml}
  </main>
  <script>
    window.addEventListener('load', function() {
      setTimeout(function() { try { window.print(); } catch(e) {} }, 350);
    });
  <\/script>
</body>
</html>`;
}

function exportActiveExamPDF(customExam = null) {
  const exam = customExam || currentPreparedExam;
  if (!exam || !exam.questions || exam.questions.length === 0) return;

  if (!customExam) {
    exam.title = document.getElementById('exPreviewTitle')?.value.trim() || exam.title;
  }
  const layoutMode = document.getElementById('exPdfLayout')?.value || '2col';
  const spaceMm = document.getElementById('exPdfSpace') ? Number(document.getElementById('exPdfSpace').value) : 80;
  const includeOptic = document.getElementById('exPdfIncludeOptic') ? document.getElementById('exPdfIncludeOptic').checked : true;
  const includeSolutions = document.getElementById('exPdfIncludeSol') ? document.getElementById('exPdfIncludeSol').checked : false;

  ensureExamCode(exam);
  recordExamHistory(exam.questions.map(q => q.id));
  if (typeof markPdfExamQuestionsUsed === 'function') markPdfExamQuestionsUsed(exam);
  if (typeof archiveGeneratedExam === 'function') archiveGeneratedExam(exam);

  const printHtml = buildExamPrintHTML(exam, { layoutMode, spaceMm, includeOptic, includeSolutions });

  const win = window.open('', '_blank');
  if (win) {
    win.document.open();
    win.document.write(printHtml);
    win.document.close();
    showToast(`PDF + Optik Form hazır (${exam.examCode})! 📄`);
    return;
  }

  let frame = document.getElementById('examPrintFallbackFrame');
  if (frame) frame.remove();
  frame = document.createElement('iframe');
  frame.id = 'examPrintFallbackFrame';
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  document.body.appendChild(frame);
  frame.contentDocument.open();
  frame.contentDocument.write(printHtml);
  frame.contentDocument.close();
  showToast(`PDF yazdırma penceresi açılıyor (${exam.examCode})... 📄`);
}

// === [BITIS: DENEME_MODULU] ===
