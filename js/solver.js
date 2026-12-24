// =========================================================
// MODUL: solver.js — Uygulama İçi Çizimli Deneme Çözüm Ekranı (v2)
// Bağımsız Araç Kalınlıkları + Otomatik Cevap Anahtarı & Net Hesabı
// Unity karşılığı: ExamSolverController / InkCanvas
// =========================================================

// === [BASLA: COZUM_EKRANI_MODULU] ===
const SOLVER_SIZES_KEY = 'yks_studyo_solver_sizes_v1';

let solverExam = null;
let solverIndex = 0;
let solverTool = 'pen'; // 'pen' | 'highlighter' | 'eraser' | 'pan'
let solverColor = '#1e293b';
let solverPalmReject = false;

let solverToolSizes = loadSolverToolSizes();

let solverDrawings = [];
let solverChoices = [];
let solverAnswerKeys = [];
let solverResults = []; // 'correct' | 'wrong' | 'blank' | 'pending'
let solverExtraHeights = [];

let solverIsDrawing = false;
let solverActivePointerId = null;
let solverCurrentStroke = null;

let solverElapsedMs = 0;
let solverTimerStart = 0;
let solverTimerRunning = false;
let solverTimerInterval = null;
let solverCanvasEventsBound = false;

function loadSolverToolSizes() {
  const defaults = { pen: '3.5', highlighter: '6', eraser: '12' };
  try {
    const raw = localStorage.getItem(SOLVER_SIZES_KEY);
    if (!raw) return defaults;
    const p = JSON.parse(raw);
    return {
      pen: String(p.pen || defaults.pen),
      highlighter: String(p.highlighter || defaults.highlighter),
      eraser: String(p.eraser || defaults.eraser)
    };
  } catch (e) {
    return defaults;
  }
}

function saveSolverToolSizes() {
  try {
    localStorage.setItem(SOLVER_SIZES_KEY, JSON.stringify(solverToolSizes));
  } catch (e) { }
}

function extractAnswerKeyFromText(solText) {
  if (!solText) return '';
  const s = String(solText);
  const patterns = [
    /(?:doğru\s*(?:cevap|yanıt|seçenek|şık)|cevap|yanıt)\s*[:=\-–]?\s*\**\s*\(?([A-E])\)?\b/gi,
    /\b([A-E])\s*(?:şıkkı|seçeneği|seçeneğidir|şıkkıdır)\b/gi,
    /(?:sonuç|cevap)\s+olarak\s+\**([A-E])\**/gi
  ];
  for (const pat of patterns) {
    let lastMatch = null;
    let m;
    while ((m = pat.exec(s)) !== null) {
      lastMatch = m[1].toUpperCase();
    }
    if (lastMatch) return lastMatch;
  }
  return '';
}

function resolveQuestionAnswerKey(q) {
  const direct = String(q?.correctAnswer || '').toUpperCase().trim();
  if (/^[A-E]$/.test(direct)) return direct;
  return extractAnswerKeyFromText(q?.solution || q?.summary || '');
}

function openExamSolver(examObj) {
  if (!examObj || !Array.isArray(examObj.questions) || examObj.questions.length === 0) {
    showToast('Çözülecek soru bulunamadı.');
    return;
  }

  solverExam = examObj;
  solverIndex = 0;
  const n = examObj.questions.length;
  solverDrawings = Array.from({ length: n }, () => []);
  solverChoices = Array.from({ length: n }, () => '');
  solverAnswerKeys = examObj.questions.map(q => resolveQuestionAnswerKey(q));
  solverResults = Array.from({ length: n }, () => 'blank');
  solverExtraHeights = Array.from({ length: n }, () => 240);

  const legacyEval = document.querySelector('.solver-eval-group');
  if (legacyEval) legacyEval.style.display = 'none';

  document.getElementById('solverExamTitle').textContent = examObj.title || 'Deneme';
  document.getElementById('examSolverOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';

  if (typeof toggleChat === 'function') toggleChat(false);
  bindSolverCanvasEvents();
  setSolverTool('pen');
  startSolverTimerFresh();
  renderSolverQuestion();
  reactCompanion('focus', 'Deneme başladı! Sadece şıklarını işaretle, bitirince ben otomatik hesaplayacağım 🔥');
}

function startSolverTimerFresh() {
  stopSolverTimer();
  solverElapsedMs = 0;
  solverTimerStart = Date.now();
  solverTimerRunning = true;
  updateSolverTimerDisplay();
  solverTimerInterval = setInterval(updateSolverTimerDisplay, 500);
}

function stopSolverTimer() {
  if (solverTimerRunning) {
    solverElapsedMs = Date.now() - solverTimerStart;
    solverTimerRunning = false;
  }
  if (solverTimerInterval) {
    clearInterval(solverTimerInterval);
    solverTimerInterval = null;
  }
}

function toggleSolverTimer() {
  if (solverTimerRunning) {
    stopSolverTimer();
    document.getElementById('solverTimerPill').textContent = '⏸️ ' + formatSolverClock(solverElapsedMs);
  } else {
    solverTimerStart = Date.now() - solverElapsedMs;
    solverTimerRunning = true;
    solverTimerInterval = setInterval(updateSolverTimerDisplay, 500);
    updateSolverTimerDisplay();
  }
}

function formatSolverClock(ms) {
  const sec = Math.floor(ms / 1000);
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const pad = v => String(v).padStart(2, '0');
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

function updateSolverTimerDisplay() {
  const ms = solverTimerRunning ? (Date.now() - solverTimerStart) : solverElapsedMs;
  const pill = document.getElementById('solverTimerPill');
  if (pill) pill.textContent = (solverTimerRunning ? '⏱️ ' : '⏸️ ') + formatSolverClock(ms);
}

function renderSolverNavStrip() {
  const strip = document.getElementById('solverNavStrip');
  if (!strip || !solverExam) return;
  strip.innerHTML = solverExam.questions.map((q, i) => {
    const ch = solverChoices[i];
    const cls = [
      'solver-q-pill',
      i === solverIndex ? 'active' : '',
      ch ? 'has-choice' : ''
    ].filter(Boolean).join(' ');
    const badge = ch ? `·${ch}` : '';
    return `<button type="button" class="${cls}" onclick="goSolverQuestion(${i})">${i + 1}${badge}</button>`;
  }).join('');
}

function renderSolverQuestion() {
  if (!solverExam) return;
  const q = solverExam.questions[solverIndex];
  const total = solverExam.questions.length;

  renderSolverNavStrip();

  const diffCls = q.difficulty === 'Kolay' ? 'diff-kolay' : (q.difficulty === 'Zor' ? 'diff-zor' : 'diff-orta');
  document.getElementById('solverQBadges').innerHTML = `
    <span class="badge" style="color:var(--accent)">Soru ${solverIndex + 1}</span>
    <span class="badge">${esc(q.exam || 'TYT')}</span>
    <span class="badge">${esc(q.subject || 'Genel')}</span>
    <span class="badge">${esc(q.topic || 'Konu')}</span>
    <span class="badge ${diffCls}">${esc(q.difficulty || 'Orta')}</span>
  `;
  document.getElementById('solverProgressLabel').textContent = `${solverIndex + 1} / ${total}`;

  const fullBtn = document.getElementById('solverFullPageBtn');
  if (fullBtn) fullBtn.style.display = (q.fullPageDataUrl || q.pdfPageKey) ? 'inline-flex' : 'none';

  const contentEl = document.getElementById('solverPaperContent');
  if (q.imageDataUrl) {
    contentEl.innerHTML = `<img id="solverQuestionImg" src="${q.imageDataUrl}" alt="Soru ${solverIndex + 1}" draggable="false">`;
    const img = document.getElementById('solverQuestionImg');
    if (img) {
      img.onload = () => syncSolverCanvasSize();
    }
  } else {
    contentEl.innerHTML = `<div class="solver-text-q">${esc(q.summary || q.solution || 'Metin sorusu')}</div>`;
  }

  const padEl = document.getElementById('solverScratchpad');
  if (padEl) padEl.style.minHeight = `${solverExtraHeights[solverIndex] || 240}px`;

  const solCard = document.getElementById('solverSolutionCard');
  solCard.classList.remove('open');
  document.getElementById('solverSolToggleBtn').textContent = '👁️ Çözüm';

  const sumEl = document.getElementById('solverSolSummary');
  const keyTxt = solverAnswerKeys[solverIndex] ? ` (Doğru Şık: ${solverAnswerKeys[solverIndex]})` : '';
  if (q.summary || keyTxt) {
    sumEl.textContent = (q.summary ? '💡 Püf Noktası: ' + q.summary : '🔑 Cevap Anahtarı') + keyTxt;
    sumEl.style.display = 'block';
  } else {
    sumEl.style.display = 'none';
  }
  document.getElementById('solverSolBody').textContent = q.solution || 'Bu soru için kayıtlı çözüm metni bulunmuyor.';
  const sAiBtn = document.getElementById('solverAiSolveBtn');
  if (sAiBtn) sAiBtn.textContent = q.solution ? '🔄 AI ile Yeniden Çöz' : '🤖 AI ile Çözüm Çıkar';


  const curChoice = solverChoices[solverIndex];
  document.querySelectorAll('#solverChoices .choice-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.choice === curChoice);
  });

  document.getElementById('solverPrevBtn').disabled = solverIndex === 0;
  document.getElementById('solverNextBtn').textContent = solverIndex === total - 1 ? '🏁 Bitir' : 'Sonraki →';

  const ws = document.getElementById('solverWorkspace');
  if (ws) ws.scrollTop = 0;
  requestAnimationFrame(() => syncSolverCanvasSize());
}

function goSolverQuestion(nextIdx) {
  if (!solverExam) return;
  if (nextIdx < 0 || nextIdx >= solverExam.questions.length) return;
  solverIndex = nextIdx;
  renderSolverQuestion();
}

function goSolverNextOrFinish() {
  if (!solverExam) return;
  if (solverIndex >= solverExam.questions.length - 1) {
    openSolverFinishModal();
  } else {
    goSolverQuestion(solverIndex + 1);
  }
}

function setSolverChoice(letter) {
  solverChoices[solverIndex] = solverChoices[solverIndex] === letter ? '' : letter;
  document.querySelectorAll('#solverChoices .choice-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.choice === solverChoices[solverIndex]);
  });
  renderSolverNavStrip();
}
async function generateAiSolutionForSolver() {
  if (!solverExam) return;
  const q = solverExam.questions[solverIndex];
  if (!q || typeof solveQuestionWithGemini !== 'function') return;

  const btn = document.getElementById('solverAiSolveBtn');
  const card = document.getElementById('solverSolutionCard');
  const body = document.getElementById('solverSolBody');
  const sumEl = document.getElementById('solverSolSummary');
  const toggleBtn = document.getElementById('solverSolToggleBtn');

  card.classList.add('open');
  if (toggleBtn) toggleBtn.textContent = '🙈 Çözümü Gizle';
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Çözülüyor...'; }
  if (body) body.textContent = '🤖 AI soruyu inceliyor ve adım adım çözüm hazırlıyor...';

  try {
    const res = await solveQuestionWithGemini(q, statusTxt => {
      if (body) body.textContent = statusTxt;
    });
    if (res.correctAnswer) {
      solverAnswerKeys[solverIndex] = res.correctAnswer;
    }
    if (sumEl) {
      const keyTxt = solverAnswerKeys[solverIndex] ? ` (Doğru Şık: ${solverAnswerKeys[solverIndex]})` : '';
      sumEl.textContent = (res.summary ? '💡 Püf Noktası: ' + res.summary : '🔑 Cevap Anahtarı') + keyTxt;
      sumEl.style.display = 'block';
    }
    if (body) body.textContent = res.solution;
    showToast(`Çözüm hazır ve kaydedildi${res.correctAnswer ? ' (Cevap: ' + res.correctAnswer + ')' : ''}! ✨`);
  } catch (err) {
    if (body) body.textContent = '⚠️ Çözüm çıkarılamadı: ' + (err.message || 'Tekrar dene.');
    showToast('AI çözüm hatası: ' + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = q.solution ? '🔄 AI ile Yeniden Çöz' : '🤖 AI ile Çözüm Çıkar';
    }
  }
}


function toggleSolverSolution(forceState = null) {
  const card = document.getElementById('solverSolutionCard');
  const btn = document.getElementById('solverSolToggleBtn');
  const next = forceState !== null ? forceState : !card.classList.contains('open');
  card.classList.toggle('open', next);
  btn.textContent = next ? '🙈 Çözümü Gizle' : '👁️ Çözüm';
  if (next) {
    setTimeout(() => card.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60);
  }
}

function openSolverFullPage() {
  const q = solverExam?.questions?.[solverIndex];
  if (q && q.pdfPageKey && typeof openPdfFullPageByKey === 'function') { openPdfFullPageByKey(q.pdfPageKey); return; }
  if (!q || !q.fullPageDataUrl) return;
  const win = window.open('', '_blank');
  if (win) {
    win.document.write(`<!DOCTYPE html><html><body style="margin:0;background:#111;display:flex;justify-content:center;"><img src="${q.fullPageDataUrl}" style="max-width:100%;height:auto;"></body></html>`);
    win.document.close();
  }
}

// =========================================================
// VEKTÖR TABANLI ÇİZİM TUVALİ (BAĞIMSIZ ARAÇ KALINLIKLARI)
// =========================================================
function setSolverTool(tool) {
  solverTool = tool;
  document.querySelectorAll('[data-stool]').forEach(b => {
    b.classList.toggle('active', b.dataset.stool === tool);
  });
  const canvasEl = document.getElementById('solverDrawCanvas');
  if (canvasEl) {
    canvasEl.classList.toggle('pan-mode', tool === 'pan');
  }
  const sizeSel = document.getElementById('solverSizeSelect');
  if (sizeSel) {
    if (tool === 'pan') {
      sizeSel.disabled = true;
    } else {
      sizeSel.disabled = false;
      sizeSel.value = String(solverToolSizes[tool] || '3.5');
    }
  }
}

function setSolverColor(hex) {
  solverColor = hex;
  document.querySelectorAll('[data-scolor]').forEach(d => {
    d.classList.toggle('active', d.dataset.scolor === hex);
  });
  if (solverTool === 'eraser' || solverTool === 'pan') {
    setSolverTool('pen');
  }
}

function setSolverSize(val) {
  if (solverTool === 'pan') return;
  const safeVal = String(val || '3.5');
  solverToolSizes[solverTool] = safeVal;
  saveSolverToolSizes();
}

function toggleSolverPalmReject() {
  solverPalmReject = !solverPalmReject;
  const btn = document.getElementById('solverPalmBtn');
  if (btn) btn.classList.toggle('active', solverPalmReject);
  showToast(solverPalmReject
    ? '✍️ Sadece Kalem (Avuç İçi Reddi) AÇIK — parmak dokunuşları çizmez.'
    : '👆 Parmak & Kalem çizimi AÇIK.');
}

function expandSolverScratchpad() {
  solverExtraHeights[solverIndex] = (solverExtraHeights[solverIndex] || 240) + 220;
  const padEl = document.getElementById('solverScratchpad');
  if (padEl) padEl.style.minHeight = `${solverExtraHeights[solverIndex]}px`;
  requestAnimationFrame(() => syncSolverCanvasSize());
  showToast('Çözüm alanı genişletildi ➕');
}

function syncSolverCanvasSize() {
  const paper = document.getElementById('solverPaper');
  const canvasEl = document.getElementById('solverDrawCanvas');
  if (!paper || !canvasEl) return;

  const w = paper.clientWidth;
  const h = paper.clientHeight;
  if (w <= 0 || h <= 0) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvasEl.width = Math.round(w * dpr);
  canvasEl.height = Math.round(h * dpr);
  redrawSolverCanvas();
}

function drawSingleStroke(ctx, stroke, cssW) {
  if (!stroke || !stroke.points || stroke.points.length === 0) return;
  const scale = cssW / 760;
  const baseWidth = Math.max(1.5, stroke.size * Math.max(0.65, Math.min(1.4, scale)));

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (stroke.tool === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = 'rgba(0,0,0,1)';
    ctx.lineWidth = baseWidth * 3.2;
  } else if (stroke.tool === 'highlighter') {
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.32;
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = baseWidth * 3.4;
  } else {
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = baseWidth;
  }

  ctx.beginPath();
  const p0 = stroke.points[0];
  ctx.moveTo(p0.x * cssW, p0.y * cssW);
  if (stroke.points.length === 1) {
    ctx.lineTo(p0.x * cssW + 0.1, p0.y * cssW + 0.1);
  } else {
    for (let i = 1; i < stroke.points.length; i++) {
      const prev = stroke.points[i - 1];
      const cur = stroke.points[i];
      const midX = ((prev.x + cur.x) / 2) * cssW;
      const midY = ((prev.y + cur.y) / 2) * cssW;
      ctx.quadraticCurveTo(prev.x * cssW, prev.y * cssW, midX, midY);
    }
    const last = stroke.points[stroke.points.length - 1];
    ctx.lineTo(last.x * cssW, last.y * cssW);
  }
  ctx.stroke();
  ctx.restore();
}

function redrawSolverCanvas() {
  const paper = document.getElementById('solverPaper');
  const canvasEl = document.getElementById('solverDrawCanvas');
  if (!paper || !canvasEl) return;
  const ctx = canvasEl.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssW = paper.clientWidth;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const strokes = solverDrawings[solverIndex] || [];
  for (const s of strokes) {
    drawSingleStroke(ctx, s, cssW);
  }
  if (solverCurrentStroke) {
    drawSingleStroke(ctx, solverCurrentStroke, cssW);
  }
}

function getNormalizedPoint(canvasEl, event) {
  const rect = canvasEl.getBoundingClientRect();
  const w = Math.max(1, rect.width);
  return {
    x: (event.clientX - rect.left) / w,
    y: (event.clientY - rect.top) / w
  };
}

function bindSolverCanvasEvents() {
  if (solverCanvasEventsBound) return;
  const canvasEl = document.getElementById('solverDrawCanvas');
  if (!canvasEl) return;
  solverCanvasEventsBound = true;

  canvasEl.addEventListener('pointerdown', e => {
    if (solverTool === 'pan') return;
    if (solverPalmReject && e.pointerType === 'touch') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    e.preventDefault();
    try { canvasEl.setPointerCapture(e.pointerId); } catch (err) { }
    solverIsDrawing = true;
    solverActivePointerId = e.pointerId;

    const pt = getNormalizedPoint(canvasEl, e);
    const activeSize = Number(solverToolSizes[solverTool]) || 3.5;
    solverCurrentStroke = {
      tool: solverTool,
      color: solverColor,
      size: activeSize,
      points: [pt]
    };
    redrawSolverCanvas();
  });

  canvasEl.addEventListener('pointermove', e => {
    if (!solverIsDrawing || e.pointerId !== solverActivePointerId || !solverCurrentStroke) return;
    e.preventDefault();
    const pt = getNormalizedPoint(canvasEl, e);
    const pts = solverCurrentStroke.points;
    const last = pts[pts.length - 1];
    if (Math.hypot(pt.x - last.x, pt.y - last.y) < 0.0015) return;
    pts.push(pt);
    redrawSolverCanvas();
  });

  const finishStroke = e => {
    if (!solverIsDrawing || e.pointerId !== solverActivePointerId) return;
    solverIsDrawing = false;
    solverActivePointerId = null;
    if (solverCurrentStroke) {
      if (!solverDrawings[solverIndex]) solverDrawings[solverIndex] = [];
      solverDrawings[solverIndex].push(solverCurrentStroke);
      solverCurrentStroke = null;
      redrawSolverCanvas();
    }
  };

  canvasEl.addEventListener('pointerup', finishStroke);
  canvasEl.addEventListener('pointercancel', finishStroke);

  window.addEventListener('resize', () => {
    if (document.getElementById('examSolverOverlay')?.classList.contains('open')) {
      syncSolverCanvasSize();
    }
  });

  document.addEventListener('keydown', e => {
    if (!document.getElementById('examSolverOverlay')?.classList.contains('open')) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
      e.preventDefault();
      undoSolverStroke();
    }
  });
}

function undoSolverStroke() {
  const arr = solverDrawings[solverIndex];
  if (!arr || arr.length === 0) return;
  arr.pop();
  redrawSolverCanvas();
}

function clearSolverCanvas() {
  const arr = solverDrawings[solverIndex];
  if (!arr || arr.length === 0) return;
  if (!confirm('Bu sorudaki tüm çizimlerin temizlensin mi?')) return;
  solverDrawings[solverIndex] = [];
  redrawSolverCanvas();
}

// =========================================================
// OTOMATİK DEĞERLENDİRME & DENEME SONUÇ ÖZETİ
// =========================================================
function computeAutoGrades() {
  if (!solverExam) return;
  for (let i = 0; i < solverExam.questions.length; i++) {
    const ch = solverChoices[i];
    const key = solverAnswerKeys[i];
    if (!ch) {
      solverResults[i] = 'blank';
    } else if (key) {
      solverResults[i] = ch === key ? 'correct' : 'wrong';
    } else {
      solverResults[i] = 'pending';
    }
  }
}

async function setFinishAnswerKey(qIdx, letter) {
  if (!solverExam || qIdx < 0 || qIdx >= solverExam.questions.length) return;
  solverAnswerKeys[qIdx] = letter;
  const q = solverExam.questions[qIdx];
  q.correctAnswer = letter;

  if (typeof ensureMistakesLoaded === 'function' && typeof dbPutMistake === 'function') {
    await ensureMistakesLoaded();
    const dbRec = mistakesCache.find(x => x.id === q.id);
    if (dbRec) {
      dbRec.correctAnswer = letter;
      await dbPutMistake(dbRec);
    }
  }
  renderSolverFinishSummary();
}

function renderSolverFinishSummary() {
  if (!solverExam) return;
  computeAutoGrades();
  const wpWrap = document.getElementById('sfSaveWrongPdfWrap'); if (wpWrap) wpWrap.style.display = solverExam.questions.some(q => q.source === 'pdf')
    ? 'flex' : 'none';


  const elapsed = solverTimerRunning ? (Date.now() - solverTimerStart) : solverElapsedMs;
  const correct = solverResults.filter(r => r === 'correct').length;
  const wrong = solverResults.filter(r => r === 'wrong').length;
  const pending = solverResults.filter(r => r === 'pending').length;
  const blank = solverResults.filter(r => r === 'blank').length;
  const net = correct - wrong * 0.25;

  document.getElementById('solverFinishMeta').textContent =
    `${solverExam.title} • Toplam ${solverExam.questions.length} soru • Geçen süre: ${formatSolverClock(elapsed)}` +
    (pending > 0 ? ` • ⚠️ ${pending} sorunun doğru şıkkını aşağıdan 1 tıkla seç` : '');
  document.getElementById('sfCorrect').textContent = String(correct);
  document.getElementById('sfWrong').textContent = String(wrong);
  document.getElementById('sfBlank').textContent = String(blank);
  document.getElementById('sfNet').textContent = net.toFixed(2);

  const subjMap = {};
  solverExam.questions.forEach((q, i) => {
    if (!subjMap[q.subject]) subjMap[q.subject] = { c: 0, w: 0, b: 0 };
    if (solverResults[i] === 'correct') subjMap[q.subject].c++;
    else if (solverResults[i] === 'wrong') subjMap[q.subject].w++;
    else subjMap[q.subject].b++;
  });
  document.getElementById('solverFinishSubjBreakdown').innerHTML = Object.entries(subjMap)
    .map(([s, v]) => `• <strong>${esc(s)}:</strong> ${v.c}D / ${v.w}Y / ${v.b}B`)
    .join('<br>');

  const revList = document.getElementById('solverFinishReviewList');
  if (revList) {
    revList.innerHTML = solverExam.questions.map((q, i) => {
      const ch = solverChoices[i];
      const key = solverAnswerKeys[i];
      const res = solverResults[i];
      const statusBadge = res === 'correct'
        ? '<span class="badge" style="color:var(--success)">✅ Doğru</span>'
        : res === 'wrong'
          ? '<span class="badge" style="color:var(--danger)">❌ Yanlış</span>'
          : res === 'pending'
            ? '<span class="badge" style="color:var(--warning)">❓ Anahtar Seç</span>'
            : '<span class="badge">⬜ Boş</span>';

      const keyPicker = !key
        ? `<div style="display:flex; align-items:center; gap:4px; margin-top:6px; flex-wrap:wrap;">
             <span style="font-size:11px; color:var(--text-muted); font-weight:700;">Doğru şık:</span>
             ${['A', 'B', 'C', 'D', 'E'].map(L => `<button type="button" class="choice-btn" style="width:26px;height:26px;font-size:11px;" onclick="setFinishAnswerKey(${i},'${L}')">${L}</button>`).join('')}
           </div>`
        : '';

      return `
        <div class="exam-preview-item" style="flex-direction:column; align-items:stretch; gap:4px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="exam-q-num">${i + 1}</span>
            <div style="flex:1; min-width:0;">
              <strong>${esc(q.topic)}</strong>
              <span style="font-size:11.5px; color:var(--text-muted); margin-left:6px;">
                Senin: <b>${ch || 'Boş'}</b>${key ? ` • Cevap: <b>${key}</b>` : ''}
              </span>
            </div>
            ${statusBadge}
          </div>
          ${keyPicker}
        </div>
      `;
    }).join('');
  }
}

function openSolverFinishModal() {
  if (!solverExam) return;
  renderSolverFinishSummary();
  openModal('solverFinishModal');
}

function askAssistantFromSolver() {
  if (!solverExam) return;
  const q = solverExam.questions[solverIndex];
  toggleChat(true);
  const prompt = `Şu an deneme çözüyorum (${q.exam} ${q.subject} - ${q.topic}). Bu sorunun çözümünde nereden başlamalıyım, küçük bir ipucu verir misin?`;
  const imgPayload = q.imageDataUrl
    ? { fullDataUrl: q.imageDataUrl, thumbDataUrl: q.imageDataUrl, mimeType: 'image/jpeg' }
    : null;
  sendQuickChat(prompt, imgPayload);
}

function exportSolverExamPDF() {
  if (!solverExam) return;
  if (typeof exportActiveExamPDF === 'function') {
    exportActiveExamPDF(solverExam);
  }
}

async function finalizeAndCloseSolver() {
  if (!solverExam) return;
  computeAutoGrades();
  stopSolverTimer();

  const syncRev = !!document.getElementById('sfSyncReviews')?.checked;
  const markMastered = !!document.getElementById('sfMarkMastered')?.checked;
  const saveLog = !!document.getElementById('sfSaveLog')?.checked;

  const correct = solverResults.filter(r => r === 'correct').length;
  const wrong = solverResults.filter(r => r === 'wrong').length;
  const blank = solverResults.length - correct - wrong;
  const net = (correct - wrong * 0.25).toFixed(2);

  if ((syncRev || markMastered) && typeof ensureMistakesLoaded === 'function' && typeof dbPutMistake === 'function') {
    await ensureMistakesLoaded();
    for (let i = 0; i < solverExam.questions.length; i++) {
      const q = solverExam.questions[i];
      const dbRec = mistakesCache.find(x => x.id === q.id);
      if (!dbRec) continue;
      if (syncRev) {
        dbRec.reviewCount = (Number(dbRec.reviewCount) || 0) + 1;
        dbRec.lastReviewedAt = Date.now();
      }
      if (markMastered && solverResults[i] === 'correct') {
        dbRec.mastered = true;
      }
      if (solverAnswerKeys[i] && !dbRec.correctAnswer) {
        dbRec.correctAnswer = solverAnswerKeys[i];
      }
      await dbPutMistake(dbRec);
    }
    if (typeof renderMistakes === 'function') renderMistakes();
  }

  const elapsedMins = Math.max(1, Math.round(solverElapsedMs / 60000));
  if (saveLog && solverElapsedMs >= 30000 && typeof addLogEntry === 'function') {
    addLogEntry('Deneme', elapsedMins, solverExam.title, 'Deneme', `${correct}D / ${wrong}Y / ${blank}B • ${net} Net`);
  }
  if (solverExam.questions.some(q => q.source === 'pdf')
    && document.getElementById('sfSaveWrongPdf')?.checked && typeof saveWrongPdfQuestionsToMistakes === 'function') {
    const addedWrong = await saveWrongPdfQuestionsToMistakes(solverExam, solverResults, solverAnswerKeys);
    if (addedWrong > 0) showToast(`${addedWrong} yanlış/boş soru Hata Defterine eklendi! 📕`);
  }

  if (typeof archiveGeneratedExam === 'function') await archiveGeneratedExam(solverExam, { graded: true, gradedVia: 'app', choices: solverChoices, answerKeys: solverAnswerKeys });

  closeModal('solverFinishModal');
  closeExamSolverImmediate();
  showToast(`Deneme tamamlandı! (${net} Net) 🎉`);
  reactCompanion('excited', `${solverExam?.title || 'Deneme'} bitti! ${correct} doğru, ${net} net çıkardın ✨`);
}

function confirmCloseExamSolver() {
  if (!confirm('Deneme ekranından çıkmak istediğine emin misin? (Kaydedilmemiş çizimler sıfırlanır)')) return;
  closeExamSolverImmediate();
}

function closeExamSolverImmediate() {
  stopSolverTimer();
  document.getElementById('examSolverOverlay').classList.remove('open');
  document.body.style.overflow = '';
  solverIsDrawing = false;
  solverCurrentStroke = null;
}
// === [BITIS: COZUM_EKRANI_MODULU] ===
