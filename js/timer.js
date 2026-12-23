// =========================================================
// MODUL: timer.js — Kronometre, Zamanlayıcı & Odak Ortam Sesleri
// Unity karşılığı: TimerController / AudioManager
// =========================================================

/* =========================================================
   4. FOCUS CLOCK ENGINE (DRIFT-FREE STOPWATCH & COUNTDOWN)
   ========================================================= */
const RING_CIRC = 2 * Math.PI * 112; // ~703.7
const clock = {
  mode: 'countdown', // 'countdown' | 'stopwatch'
  running: false,
  intervalId: null,
  // Countdown state
  cdTotalMs: 40 * 60 * 1000,
  cdRemainingMs: 40 * 60 * 1000,
  cdEndTime: 0,
  // Stopwatch state
  swElapsedMs: 0,
  swStartTime: 0
};

function setClockMode(mode) {
  if (clock.running) {
    if (!confirm('Sayaç çalışıyor. Mod değiştirmek sayacı durdurur, devam edilsin mi?')) return;
    stopClockInternal();
  }
  clock.mode = mode;
  document.getElementById('modeCountdownBtn').classList.toggle('active', mode === 'countdown');
  document.getElementById('modeStopwatchBtn').classList.toggle('active', mode === 'stopwatch');
  document.getElementById('countdownPresets').style.display = mode === 'countdown' ? 'flex' : 'none';
  document.getElementById('customMinWrap').style.display = mode === 'countdown' ? 'flex' : 'none';
  updateClockUI();
}

function setCountdownPreset(mins) {
  if (clock.running) stopClockInternal();
  const safeMins = Math.max(1, Math.min(360, Number(mins) || 40));
  clock.cdTotalMs = safeMins * 60 * 1000;
  clock.cdRemainingMs = clock.cdTotalMs;
  document.getElementById('customMinInput').value = safeMins;
  document.querySelectorAll('.preset-chip').forEach(c => {
    c.classList.toggle('active', c.textContent.startsWith(safeMins + ' dk'));
  });
  updateClockUI();
}

function applyCustomMinutes() {
  const val = Number(document.getElementById('customMinInput').value);
  if (!val || val < 1 || val > 360) {
    showToast('1 ile 360 dakika arasında bir değer gir.');
    return;
  }
  setCountdownPreset(val);
}

function toggleClockRun() {
  if (clock.running) {
    // Pause
    if (clock.mode === 'countdown') {
      clock.cdRemainingMs = Math.max(0, clock.cdEndTime - Date.now());
    } else {
      clock.swElapsedMs = Date.now() - clock.swStartTime;
    }
    stopClockInternal();
    document.getElementById('clockStatus').textContent = 'Duraklatıldı';
    reactCompanion('normal', 'Kısa bir nefes! Devam etmek istediğinde buradayım.');
  } else {
    // Start / Resume
    if (clock.mode === 'countdown') {
      if (clock.cdRemainingMs <= 0) clock.cdRemainingMs = clock.cdTotalMs;
      clock.cdEndTime = Date.now() + clock.cdRemainingMs;
    } else {
      clock.swStartTime = Date.now() - clock.swElapsedMs;
    }
    clock.running = true;
    document.getElementById('clockStartBtn').textContent = '⏸ Duraklat';
    document.getElementById('clockStatus').textContent = clock.mode === 'countdown' ? 'Odaklanılıyor...' : 'Kronometre akıyor...';
    setCompanionMood('focus', 0); // stay focused while running
    showBubble(getPersonaLine('timerStart'));
    clock.intervalId = setInterval(tickClock, 250);
    tickClock();
  }
}

function stopClockInternal() {
  clock.running = false;
  if (clock.intervalId) {
    clearInterval(clock.intervalId);
    clock.intervalId = null;
  }
  document.getElementById('clockStartBtn').textContent = '▶ Başlat';
  if (companionMood === 'focus') setCompanionMood('normal', 0);
}

function resetClock() {
  stopClockInternal();
  if (clock.mode === 'countdown') {
    clock.cdRemainingMs = clock.cdTotalMs;
  } else {
    clock.swElapsedMs = 0;
  }
  document.getElementById('clockStatus').textContent = 'Hazır';
  updateClockUI();
}

function tickClock() {
  if (!clock.running) return;
  if (clock.mode === 'countdown') {
    clock.cdRemainingMs = Math.max(0, clock.cdEndTime - Date.now());
    updateClockUI();
    if (clock.cdRemainingMs <= 0) {
      stopClockInternal();
      document.getElementById('clockStatus').textContent = 'Süre Doldu! 🎉';
      playChime();
      const mins = Math.max(1, Math.round(clock.cdTotalMs / 60000));
      addLogEntry('Zamanlayıcı', mins);
      reactCompanion('excited', getPersonaLine('timerFinish', mins));
      showToast(`Harika! ${mins} dakikalık oturum geçmişe kaydedildi 🎉`);
      clock.cdRemainingMs = clock.cdTotalMs;
    }
  } else {
    clock.swElapsedMs = Date.now() - clock.swStartTime;
    updateClockUI();
  }
}

function formatClockMs(ms) {
  const totalSec = Math.ceil(ms / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = n => String(n).padStart(2, '0');
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

function updateClockUI() {
  const disp = document.getElementById('clockDisplay');
  const ring = document.getElementById('clockRing');
  if (clock.mode === 'countdown') {
    disp.textContent = formatClockMs(clock.cdRemainingMs);
    const ratio = clock.cdTotalMs > 0 ? (clock.cdRemainingMs / clock.cdTotalMs) : 0;
    ring.style.strokeDashoffset = String(RING_CIRC * (1 - ratio));
  } else {
    const totalSec = Math.floor(clock.swElapsedMs / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = n => String(n).padStart(2, '0');
    disp.textContent = hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
    const secProgress = (clock.swElapsedMs % 60000) / 60000;
    ring.style.strokeDashoffset = String(RING_CIRC * (1 - secProgress));
  }
  if (clock.running) {
    document.title = `${disp.textContent} — YKS Stüdyo`;
  } else {
    document.title = 'YKS Odak Stüdyo — Kişisel Çalışma Asistanı';
  }
}

function saveCurrentSession() {
  let elapsedMs = 0;
  if (clock.mode === 'countdown') {
    const rem = clock.running ? Math.max(0, clock.cdEndTime - Date.now()) : clock.cdRemainingMs;
    elapsedMs = clock.cdTotalMs - rem;
  } else {
    elapsedMs = clock.running ? (Date.now() - clock.swStartTime) : clock.swElapsedMs;
  }

  const mins = Math.round(elapsedMs / 60000);
  if (elapsedMs < 30000) {
    showToast('Kaydetmek için en az 30 saniye çalışmış olmalısın.');
    return;
  }
  const finalMins = Math.max(1, mins);
  stopClockInternal();
  addLogEntry(clock.mode === 'countdown' ? 'Zamanlayıcı' : 'Kronometre', finalMins);
  resetClock();
  showToast(`${finalMins} dk oturum başarıyla kaydedildi! 💾`);
  reactCompanion('happy', getPersonaLine('sessionSaved', finalMins));
}

function addLogEntry(type, minutes, customTitle, customCat, customNote) {
  const title = (customTitle ?? document.getElementById('sessionTitleInput').value).trim() || 'Genel Çalışma';
  const category = customCat ?? document.getElementById('sessionCatInput').value;
  const note = (customNote ?? document.getElementById('sessionNoteInput').value).trim();

  state.logs.unshift({
    id: uid(),
    timestamp: Date.now(),
    dateStr: toLocalDateStr(new Date()),
    type,
    title,
    category,
    minutes: Math.max(1, Math.round(minutes)),
    note
  });
  saveState();
  if (document.getElementById('tab-history').classList.contains('active')) {
    renderHistory();
  }
}



/* Gentle Web Audio Chime + Offline Ambient Noise Synthesizer */
let audioCtx = null;
let ambientNode = null;
let ambientGain = null;
let currentAmbient = null;

function ensureAudioCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function playChime() {
  try {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t0 = ctx.currentTime + i * 0.14;
      g.gain.setValueAtTime(0.001, t0);
      g.gain.exponentialRampToValueAtTime(0.14, t0 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.65);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.7);
    });
  } catch (e) {}
}

function stopAmbient() {
  if (ambientNode) {
    try { ambientNode.stop(); ambientNode.disconnect(); } catch (e) {}
    ambientNode = null;
  }
  currentAmbient = null;
  document.querySelectorAll('.ambient-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('ambientStatus').textContent = 'Kapalı';
}

function toggleAmbient(type) {
  if (currentAmbient === type) {
    stopAmbient();
    return;
  }
  stopAmbient();
  try {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      if (type === 'brown') {
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.2;
      } else if (type === 'rain') {
        data[i] = (lastOut + 0.12 * white) / 1.12;
        lastOut = data[i];
        data[i] *= 1.4;
      } else {
        data[i] = (lastOut + 0.05 * white) / 1.05;
        lastOut = data[i];
        data[i] *= 2.0;
      }
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    if (type === 'rain') { filter.type = 'bandpass'; filter.frequency.value = 1100; filter.Q.value = 0.5; }
    else if (type === 'brown') { filter.type = 'lowpass'; filter.frequency.value = 420; }
    else { filter.type = 'bandpass'; filter.frequency.value = 340; filter.Q.value = 1.4; }

    ambientGain = ctx.createGain();
    const vol = Number(document.getElementById('ambientVol').value) / 100;
    ambientGain.gain.value = vol * 0.25;

    src.connect(filter);
    filter.connect(ambientGain);
    ambientGain.connect(ctx.destination);
    src.start();

    ambientNode = src;
    currentAmbient = type;
    document.querySelector(`.ambient-btn[data-sound="${type}"]`).classList.add('active');
    const names = { rain: 'Yağmur Açık', brown: 'Lo-Fi Kafe Açık', wind: 'Rüzgar Açık' };
    document.getElementById('ambientStatus').textContent = names[type];
  } catch (e) {
    showToast('Ses başlatılamadı.');
  }
}

function updateAmbientVol(val) {
  if (ambientGain) ambientGain.gain.value = (Number(val) / 100) * 0.25;
}
