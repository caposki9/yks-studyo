// =========================================================
// MODUL: voice.js — Studio-Grade Sesli Sohbet + Çok Bantlı FFT Lip-Sync + Canlı Kayıt İptal Çubuğu
// • 429 Korumalı Sıralı TTS (Max 2 blok: 1. kısa cümle + max 1 devam bloğu, ASLA 5 paralel istek yok!)
// • speechSessionId + AbortController ile sıfır ses çakışması
// • 2 Net Motor: ✨ Gemini Stüdyo (429/hata anında sisteme düşer) & ⚡ Anında Sistem Sesi (0 Gecikme)
// • Çok Bantlı FFT (120–750 Hz çene / 800–3200 Hz A-E-O-U dudak) + SpeechSynthesis onboundary Lip-Sync
// • Zorunlu Canlı Kayıt İptal Çubuğu (hem 🎙️ STT hem 🔴 MediaRecorder + Escape tuşu + track.stop())
// =========================================================

// === [BASLA: SESLI_SOHBET_MODULU] ===
const GEMINI_TTS_MODEL = 'gemini-2.5-flash-preview-tts';
const VOICE_SPEED_STEPS = [0.75, 0.9, 1.0, 1.15, 1.3];

const VOICE_PROFILES = [
  // Kadın / Doğal / Anime Stüdyo Sesleri
  { id: 'Aoede',        label: '✨ Aoede — Doğal & Ferah (EN/TR)' },
  { id: 'Sulafat',      label: '💖 Sulafat — Çok Sıcak & Samimi' },
  { id: 'Leda',         label: '🌸 Leda — Genç Anime Kız' },
  { id: 'Despina',      label: '🎀 Despina — İpeksi & Akıcı' },
  { id: 'Kore',         label: '💎 Kore — Net & Özgüvenli' },
  { id: 'Vindemiatrix', label: '🌙 Vindemiatrix — Yumuşak & Nazik' },
  { id: 'Callirrhoe',   label: '☕ Callirrhoe — Rahat & Doğal' },
  { id: 'Zephyr',       label: '⚡ Zephyr — Parlak & Enerjik' },
  { id: 'Autonoe',      label: '☀️ Autonoe — Canlı & Neşeli' },
  { id: 'Laomedeia',    label: '🎵 Laomedeia — Kıvrak & Neşeli' },
  { id: 'Erinome',      label: '📖 Erinome — Berrak & Sade' },
  { id: 'Achernar',     label: '🍃 Achernar — Fısıltılı & Sakin' },
  // Erkek / RP Karakter Sesleri
  { id: 'Orus',         label: '🎙️ Orus — Karizmatik Erkek Mentor' },
  { id: 'Puck',         label: '😄 Puck — Dinamik & Şakacı' },
  { id: 'Charon',       label: '🕵️ Charon — Olgun & Gizemli RP' },
  { id: 'Fenrir',       label: '🔥 Fenrir — Güçlü Erkek RP' }
];

// Oturum, çakışma koruması & ses akışı durumu
let speechSessionId = 0;
let activeTtsAbort = null;
let activeVoiceAudio = null;
let activeVoiceBlobUrl = '';
let voiceAudioCtx = null;
let voiceLipSyncRaf = 0;
let sysLipSyncRaf = 0;
let voiceSpeaking = false;
let voiceLoading = false;
let geminiTtsCooldownUntil = 0;

// Canlı stream TTS (ilk kısa cümle erken başlar, kalan max 1 devam bloğu olarak sırayla çekilir)
let streamSessionId = 0;
let streamFirstDispatched = false;
let streamFirstSentLen = 0;
let streamFirstPromise = null;
let streamFirstText = '';
let streamVoiceName = 'Aoede';

// Canlı Kayıt Çubuğu & İptal Bayrakları (ZORUNLU!)
let activeRecMode = null; // null | 'stt' | 'direct'
let recTimerHandle = null;
let recStartTs = 0;

let sttRecognition = null;
let sttListening = false;
let sttRecCancelled = false;
let sttBaseText = '';
let sttFinalBuffer = '';
let sttAutoSendOnConfirm = false;

let directMediaRecorder = null;
let directAudioStream = null;
let directAudioChunks = [];
let directRecording = false;
let directRecCancelled = false;

// SpeechSynthesis hece lip-sync durumu
let sysSyllablePulse = 0;
let sysVowelWide = 0.1;

function getVoiceCfg() {
  if (!state || !state.companion) {
    return { autoSpeak: false, engine: 'gemini', voiceName: 'Aoede', speed: 1.0, volume: 0.9, sttLang: 'tr-TR' };
  }
  if (!state.companion.voice || typeof state.companion.voice !== 'object') {
    state.companion.voice = { autoSpeak: false, engine: 'gemini', voiceName: 'Aoede', speed: 1.0, volume: 0.9, sttLang: 'tr-TR' };
  }
  if (typeof state.companion.voice.volume !== 'number') state.companion.voice.volume = 0.9;
  if (!['gemini', 'browser'].includes(state.companion.voice.engine)) state.companion.voice.engine = 'gemini';
  return state.companion.voice;
}

function saveVoiceCfg(patch = {}) {
  const vc = getVoiceCfg();
  Object.assign(vc, patch);
  if (typeof saveState === 'function') saveState();
  syncVoiceBarUI();
}

// Kullanıcı etkileşiminde (Gönder, Mikrofon, 🔊) AudioContext uyandırma (iOS/Chrome Autoplay kilidi)
function unlockVoiceAudio() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!voiceAudioCtx) voiceAudioCtx = new AC();
    if (voiceAudioCtx.state === 'suspended') {
      voiceAudioCtx.resume().catch(() => {});
    }
    const buf = voiceAudioCtx.createBuffer(1, 1, 22050);
    const src = voiceAudioCtx.createBufferSource();
    src.buffer = buf;
    src.connect(voiceAudioCtx.destination);
    src.start(0);
  } catch (e) {}
}

function populateVoiceProfileSelect() {
  const sel = document.getElementById('voiceProfileSelect');
  if (!sel || sel.dataset.populated) return;
  sel.dataset.populated = '1';
  sel.innerHTML = VOICE_PROFILES.map(v => `<option value="${v.id}">${v.label}</option>`).join('');
}

function syncVoiceBarUI() {
  populateVoiceProfileSelect();
  const vc = getVoiceCfg();

  const autoBtn = document.getElementById('voiceAutoToggleBtn');
  if (autoBtn) {
    autoBtn.classList.toggle('active', !!vc.autoSpeak);
    autoBtn.textContent = vc.autoSpeak ? '🔊 Oto Ses' : '🔇 Sessiz';
  }

  const engSel = document.getElementById('voiceEngineSelect');
  if (engSel) engSel.value = vc.engine === 'browser' ? 'browser' : 'gemini';

  const profSel = document.getElementById('voiceProfileSelect');
  if (profSel) {
    profSel.style.display = vc.engine === 'browser' ? 'none' : '';
    const vName = vc.voiceName || 'Aoede';
    if (Array.from(profSel.options).some(o => o.value === vName)) profSel.value = vName;
  }

  const spdBtn = document.getElementById('voiceSpeedBtn');
  if (spdBtn) spdBtn.textContent = `${Number(vc.speed || 1).toFixed(2).replace(/\.00$/, '.0')}x`;

  const volSlider = document.getElementById('voiceVolumeSlider');
  if (volSlider) volSlider.value = String(Math.round((vc.volume ?? 0.9) * 100));
  const volLbl = document.getElementById('voiceVolumeVal');
  if (volLbl) volLbl.textContent = `${Math.round((vc.volume ?? 0.9) * 100)}%`;

  const langBtn = document.getElementById('voiceSttLangBtn');
  if (langBtn) langBtn.textContent = vc.sttLang === 'en-US' ? '🇬🇧 EN' : '🇹🇷 TR';

  const stopBtn = document.getElementById('voiceStopBtn');
  if (stopBtn) {
    stopBtn.style.display = (voiceSpeaking || voiceLoading) ? 'inline-flex' : 'none';
    stopBtn.textContent = voiceLoading && !voiceSpeaking ? '⏳' : '⏹️';
  }
}

function toggleVoiceAutoSpeak() {
  unlockVoiceAudio();
  const vc = getVoiceCfg();
  saveVoiceCfg({ autoSpeak: !vc.autoSpeak });
  showToast(vc.autoSpeak ? '🔊 Otomatik sesli cevap açıldı!' : '🔇 Otomatik sesli cevap kapatıldı.');
}

function onVoiceEngineChange(val) {
  unlockVoiceAudio();
  const eng = val === 'browser' ? 'browser' : 'gemini';
  saveVoiceCfg({ engine: eng });
  showToast(eng === 'browser' ? '⚡ Anında Sistem Sesi (0 gecikme) seçildi!' : '✨ Gemini Stüdyo Sesi seçildi!');
}

function onVoiceProfileChange(val) {
  unlockVoiceAudio();
  const clean = String(val || 'Aoede').replace(/^gemini:/, '');
  if (clean === 'browser:auto' || clean === 'browser') {
    saveVoiceCfg({ engine: 'browser' });
    return;
  }
  saveVoiceCfg({ engine: 'gemini', voiceName: clean || 'Aoede' });
  showToast(`Stüdyo sesi: ${clean} 🎙️`);
}

function onVoiceVolumeChange(percentVal) {
  const vol = Math.max(0, Math.min(1, (Number(percentVal) || 0) / 100));
  saveVoiceCfg({ volume: vol });
  if (activeVoiceAudio) {
    try { activeVoiceAudio.volume = vol; } catch (e) {}
  }
}

function cycleVoiceSpeed() {
  const vc = getVoiceCfg();
  const cur = Number(vc.speed) || 1.0;
  const idx = VOICE_SPEED_STEPS.findIndex(s => Math.abs(s - cur) < 0.03);
  const next = VOICE_SPEED_STEPS[(idx + 1) % VOICE_SPEED_STEPS.length];
  saveVoiceCfg({ speed: next });
  if (activeVoiceAudio) {
    try { activeVoiceAudio.playbackRate = next; } catch (e) {}
  }
  showToast(`Konuşma hızı: ${next}x ⚡`);
}

function toggleVoiceSttLang() {
  const vc = getVoiceCfg();
  const next = vc.sttLang === 'en-US' ? 'tr-TR' : 'en-US';
  saveVoiceCfg({ sttLang: next });
  showToast(next === 'en-US' ? 'Mikrofon dili: İngilizce (EN) 🇬🇧' : 'Mikrofon dili: Türkçe (TR) 🇹🇷');
}

// =========================================================
// 1. METİN TEMİZLEME, MAX-2 BLOK BÖLÜCÜ & DİL ALGILAMA
// =========================================================
function cleanTextForSpeech(rawText) {
  let s = String(rawText || '');
  // Gizli [[CMD:...]] ve sızan JSON bloklarını temizle
  s = s.replace(/\[\[CMD:[\s\S]*?\]\]/g, ' ');
  s = s.replace(/```[\s\S]*?```/g, ' ');
  s = s.replace(/\{\s*"type"\s*:[^}]+\}/g, ' ');
  // Markdown bağlantıları [metin](url) -> metin
  s = s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
  // *eylem betimlemeleri* ve **kalın** markdown temizliği
  s = s.replace(/\*[^*\n]{1,120}\*/g, ' ');
  s = s.replace(/https?:\/\/\S+/g, ' ');
  s = s.replace(/[`#_~>*\[\]]/g, ' ');
  s = s.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ');
  s = s.replace(/\s+/g, ' ').trim();
  return s.slice(0, 950);
}

// 429 Koruması: Cevabı EN FAZLA 2 bloğa böler (Blok 1: kısa ilk cümle <= 115 krk, Blok 2: tek devam bloğu)!
function splitSpeechChunks(cleanText) {
  const text = String(cleanText || '').trim();
  if (!text) return [];
  if (text.length <= 130) return [text];

  const m = text.match(/^(.{18,118}?[.!?…])(?:\s+|$)/);
  if (m && m[1]) {
    const first = m[1].trim();
    const rest = text.slice(m[0].length).trim();
    return rest ? [first, rest.slice(0, 780)] : [first];
  }

  // Noktalama yoksa virgülden veya boşluktan dengeli böl
  const cutIdx = text.lastIndexOf(' ', 112);
  if (cutIdx > 24) {
    const first = text.slice(0, cutIdx).trim();
    const rest = text.slice(cutIdx).trim();
    return rest ? [first, rest.slice(0, 780)] : [first];
  }
  return [text.slice(0, 780)];
}

function detectSpeechLang(text) {
  const s = String(text || '');
  if (!s) return 'tr-TR';
  const trChars = (s.match(/[çğıöşüÇĞİÖŞÜ]/g) || []).length;
  const trWords = (s.match(/\b(ve|bir|bu|için|ama|çok|ben|sen|değil|nasıl|evet|hayır|merhaba|tamam|şimdi|bugün|güzel|harika)\b/gi) || []).length;
  const enWords = (s.match(/\b(the|and|you|that|have|with|this|from|your|what|about|really|would|please|hello|good|great|let|can|are|is|to|in|of|where|thanks|sure|today)\b/gi) || []).length;
  if (trChars >= 2 || trWords > enWords) return 'tr-TR';
  if (enWords >= 2) return 'en-US';
  return getVoiceCfg().sttLang || 'tr-TR';
}

// =========================================================
// 2. GEMINI PCM -> 44-BYTE RIFF WAV HEADER WRAPPER
// =========================================================
function base64ToUint8(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function wrapPcm16AsWavBlob(pcmBytes, sampleRate = 24000, numChannels = 1) {
  if (pcmBytes.length >= 12 && pcmBytes[0] === 0x52 && pcmBytes[1] === 0x49 && pcmBytes[2] === 0x46 && pcmBytes[3] === 0x46) {
    return new Blob([pcmBytes], { type: 'audio/wav' });
  }
  const buffer = new ArrayBuffer(44 + pcmBytes.length);
  const view = new DataView(buffer);
  const writeStr = (off, str) => { for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i)); };
  const byteRate = sampleRate * numChannels * 2;
  const blockAlign = numChannels * 2;

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + pcmBytes.length, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, pcmBytes.length, true);
  new Uint8Array(buffer, 44).set(pcmBytes);

  return new Blob([buffer], { type: 'audio/wav' });
}

// =========================================================
// 3. ÇOK BANTLI FFT & SPEECHSYNTHESIS LIP-SYNC BESLEYİCİ
// =========================================================
function pushLipSyncToAvatar(open, wide, energy, speaking) {
  if (typeof AvatarEngine !== 'undefined' && typeof AvatarEngine.setAudioLipSync === 'function') {
    AvatarEngine.setAudioLipSync({ open, wide, energy, speaking });
  }
  const scaleY = (1 + Math.min(0.65, open * 0.8)).toFixed(2);
  const glow = Math.min(1, energy * 1.4).toFixed(2);
  ['companionStage', 'prCompanionStage', 'studioSvgPreview'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.setProperty('--mouth-open', scaleY);
    el.style.setProperty('--voice-energy', glow);
  });
}

function stopVoiceSpeech() {
  speechSessionId++;
  streamSessionId = 0;
  streamFirstDispatched = false;
  streamFirstSentLen = 0;
  streamFirstPromise = null;
  streamFirstText = '';

  // Bekleyen tüm Gemini TTS fetch isteklerini anında iptal et!
  if (activeTtsAbort) {
    try { activeTtsAbort.abort(); } catch (e) {}
    activeTtsAbort = null;
  }

  voiceSpeaking = false;
  voiceLoading = false;

  if (voiceLipSyncRaf) { cancelAnimationFrame(voiceLipSyncRaf); voiceLipSyncRaf = 0; }
  if (sysLipSyncRaf) { cancelAnimationFrame(sysLipSyncRaf); sysLipSyncRaf = 0; }
  pushLipSyncToAvatar(0, 0, 0, false);

  if (activeVoiceAudio) {
    try { activeVoiceAudio.pause(); activeVoiceAudio.currentTime = 0; } catch (e) {}
    activeVoiceAudio = null;
  }
  if (activeVoiceBlobUrl) {
    try { URL.revokeObjectURL(activeVoiceBlobUrl); } catch (e) {}
    activeVoiceBlobUrl = '';
  }
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    try { window.speechSynthesis.cancel(); } catch (e) {}
  }
  if (typeof setCompanionTalkingState === 'function') setCompanionTalkingState(false, 0);
  syncVoiceBarUI();
}

// Çok Bantlı FFT Lip-Sync: Düşük frekans (120–750 Hz) = çene/ağız açıklığı, Orta-yüksek (800–3200 Hz) = A-E-O-U genişliği!
function startAudioLipSync(audioEl, mySession) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!voiceAudioCtx) voiceAudioCtx = new AC();
    if (voiceAudioCtx.state === 'suspended') voiceAudioCtx.resume().catch(() => {});

    const src = voiceAudioCtx.createMediaElementSource(audioEl);
    const analyser = voiceAudioCtx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.45;
    src.connect(analyser);
    analyser.connect(voiceAudioCtx.destination);

    const bins = new Uint8Array(analyser.frequencyBinCount);
    const nyquist = (voiceAudioCtx.sampleRate || 48000) / 2;
    const hzPerBin = nyquist / analyser.frequencyBinCount;
    const lowStart = Math.max(1, Math.floor(120 / hzPerBin));
    const lowEnd = Math.min(bins.length - 1, Math.ceil(750 / hzPerBin));
    const midStart = Math.min(bins.length - 1, Math.floor(800 / hzPerBin));
    const midEnd = Math.min(bins.length - 1, Math.ceil(3200 / hzPerBin));

    const loop = () => {
      if (mySession !== speechSessionId || !voiceSpeaking || !activeVoiceAudio || activeVoiceAudio.paused) {
        pushLipSyncToAvatar(0, 0, 0, false);
        voiceLipSyncRaf = 0;
        return;
      }
      analyser.getByteFrequencyData(bins);

      let lowSum = 0;
      for (let i = lowStart; i <= lowEnd; i++) lowSum += bins[i];
      const lowAvg = lowSum / Math.max(1, (lowEnd - lowStart + 1) * 255);

      let midSum = 0;
      for (let i = midStart; i <= midEnd; i++) midSum += bins[i];
      const midAvg = midSum / Math.max(1, (midEnd - midStart + 1) * 255);

      const energy = Math.min(1, (lowAvg * 0.65 + midAvg * 0.35) * 2.2);
      // Gürültü eşiği üstünde canlı çene açılımı
      const open = lowAvg > 0.04 ? Math.min(1, Math.pow((lowAvg - 0.03) * 2.5, 0.88)) : 0;
      // Orta/yüksek oran yüksekse 'E/İ' (geniş), düşük oran + güçlü alt frekanssa 'O/U' (yuvarlak)!
      const ratio = midAvg / Math.max(0.035, lowAvg);
      const wide = Math.max(-0.65, Math.min(0.85, (ratio - 0.72) * 1.45));

      pushLipSyncToAvatar(open, wide, energy, true);
      voiceLipSyncRaf = requestAnimationFrame(loop);
    };
    voiceLipSyncRaf = requestAnimationFrame(loop);
  } catch (e) {}
}

// Sistem sesi (SpeechSynthesis) için onboundary + doğal hece zarfı Lip-Sync!
function startSystemVoiceLipSyncLoop(mySession) {
  if (sysLipSyncRaf) cancelAnimationFrame(sysLipSyncRaf);
  let lastT = performance.now();
  const loop = now => {
    if (mySession !== speechSessionId || !voiceSpeaking) {
      pushLipSyncToAvatar(0, 0, 0, false);
      sysLipSyncRaf = 0;
      return;
    }
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    sysSyllablePulse = Math.max(0, sysSyllablePulse - dt * 3.8);
    // Doğal konuşma ritmi + onboundary kelime vurgusu
    const rhythmic = 0.24 + 0.32 * Math.abs(Math.sin(now * 0.015)) + 0.14 * Math.sin(now * 0.031);
    const open = Math.min(0.92, rhythmic * (0.55 + sysSyllablePulse * 0.75));
    const wide = sysVowelWide + Math.sin(now * 0.009) * 0.16;
    const energy = Math.min(1, open * 0.95);
    pushLipSyncToAvatar(open, wide, energy, true);
    sysLipSyncRaf = requestAnimationFrame(loop);
  };
  sysLipSyncRaf = requestAnimationFrame(loop);
}

// =========================================================
// 4. GEMINI TTS (ABORTCONTROLLER + 429 GUARD) & SİSTEM SESİ
// =========================================================
function canUseGeminiTts() {
  const vc = getVoiceCfg();
  if (vc.engine === 'browser') return false;
  if (Date.now() < geminiTtsCooldownUntil) return false;
  if (typeof isGeminiReady !== 'function' || !isGeminiReady()) return false;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
  return true;
}

function getEffectiveVoiceName(opts = {}) {
  if (opts && opts.voiceName) return opts.voiceName;
  if (typeof activeRpSession !== 'undefined' && activeRpSession && activeRpSession.voice) {
    return activeRpSession.voice;
  }
  const vc = getVoiceCfg();
  return vc.voiceName || 'Aoede';
}

async function fetchGeminiTtsBlob(text, voiceName, signal) {
  const cfg = typeof loadGeminiConfig === 'function' ? loadGeminiConfig() : null;
  if (!cfg || !cfg.apiKey) return { blob: null, reason: 'no_key' };

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_TTS_MODEL}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voiceName || 'Aoede' }
          }
        }
      }
    })
  });

  if (res.status === 429) {
    geminiTtsCooldownUntil = Date.now() + 90 * 1000;
    return { blob: null, reason: 'rate_limit' };
  }
  if (!res.ok) {
    return { blob: null, reason: 'http_' + res.status };
  }

  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const audioPart = parts.find(p => (p.inlineData && p.inlineData.data) || (p.inline_data && p.inline_data.data));
  if (!audioPart) return { blob: null, reason: 'empty_audio' };

  const inline = audioPart.inlineData || audioPart.inline_data;
  const mime = String(inline.mimeType || inline.mime_type || 'audio/L16;rate=24000');
  const bytes = base64ToUint8(inline.data);
  if (/audio\/(mp3|mpeg|ogg|webm|wav)/i.test(mime)) {
    return { blob: new Blob([bytes], { type: mime }), reason: 'ok' };
  }
  const rateM = mime.match(/rate=(\d+)/i);
  const sampleRate = rateM ? parseInt(rateM[1], 10) : 24000;
  return { blob: wrapPcm16AsWavBlob(bytes, sampleRate, 1), reason: 'ok' };
}

function playBlobPromise(blob, mySession) {
  return new Promise(resolve => {
    if (mySession !== speechSessionId || !blob) { resolve(false); return; }
    const vc = getVoiceCfg();
    const blobUrl = URL.createObjectURL(blob);
    activeVoiceBlobUrl = blobUrl;
    const audio = new Audio(blobUrl);
    audio.playbackRate = Number(vc.speed) || 1.0;
    audio.volume = typeof vc.volume === 'number' ? Math.max(0, Math.min(1, vc.volume)) : 0.9;
    activeVoiceAudio = audio;

    const finish = ok => {
      if (activeVoiceAudio === audio) activeVoiceAudio = null;
      if (activeVoiceBlobUrl === blobUrl) {
        try { URL.revokeObjectURL(blobUrl); } catch (e) {}
        activeVoiceBlobUrl = '';
      }
      resolve(ok);
    };

    audio.onplay = () => {
      if (mySession !== speechSessionId) { try { audio.pause(); } catch (e) {} finish(false); return; }
      voiceLoading = false;
      voiceSpeaking = true;
      if (typeof setCompanionTalkingState === 'function') setCompanionTalkingState(true, 0);
      syncVoiceBarUI();
      startAudioLipSync(audio, mySession);
    };
    audio.onended = () => finish(true);
    audio.onerror = () => finish(false);

    audio.play().catch(() => finish(false));
  });
}

function pickBestBrowserVoice(langCode) {
  if (typeof window === 'undefined' || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;
  const prefix = langCode.slice(0, 2).toLowerCase();
  const pool = voices.filter(v => (v.lang || '').toLowerCase().startsWith(prefix));
  if (!pool.length) return voices[0];
  return pool.find(v => /Natural|Neural|Online|Google|Aria|Jenny|Emel|Yelda|Sonia/i.test(v.name)) || pool[0];
}

function speakWithBrowserVoice(cleanText, mySession) {
  return new Promise(resolve => {
    if (mySession !== speechSessionId || typeof window === 'undefined' || !window.speechSynthesis || !cleanText) {
      resolve(false);
      return;
    }
    const vc = getVoiceCfg();
    const lang = detectSpeechLang(cleanText);
    const utter = new SpeechSynthesisUtterance(cleanText);
    utter.lang = lang;
    utter.rate = Math.max(0.65, Math.min(1.5, Number(vc.speed) || 1.0));
    utter.volume = typeof vc.volume === 'number' ? Math.max(0, Math.min(1, vc.volume)) : 0.9;
    const picked = pickBestBrowserVoice(lang);
    if (picked) utter.voice = picked;

    utter.onstart = () => {
      if (mySession !== speechSessionId) { try { window.speechSynthesis.cancel(); } catch (e) {} resolve(false); return; }
      voiceLoading = false;
      voiceSpeaking = true;
      sysSyllablePulse = 1.0;
      if (typeof setCompanionTalkingState === 'function') setCompanionTalkingState(true, 0);
      syncVoiceBarUI();
      startSystemVoiceLipSyncLoop(mySession);
    };

    // Gerçek kelime sınırlarından vokal şekli ('A-E-O-U') ve hece vurgusu çıkar!
    utter.onboundary = ev => {
      if (mySession !== speechSessionId) return;
      sysSyllablePulse = 1.0;
      const idx = typeof ev.charIndex === 'number' ? ev.charIndex : 0;
      const word = cleanText.slice(idx, idx + 8).toLowerCase();
      if (/[ouöü]/.test(word)) sysVowelWide = -0.45;
      else if (/[eiİ]/.test(word)) sysVowelWide = 0.58;
      else if (/[a]/.test(word)) sysVowelWide = 0.18;
      else sysVowelWide = 0.05;
    };

    utter.onend = () => resolve(true);
    utter.onerror = () => resolve(false);

    try { window.speechSynthesis.speak(utter); } catch (e) { resolve(false); }
  });
}

// =========================================================
// 5. SIRALI MAX-2 BLOK SESLENDİRME + CANLI AKIŞ KANCA SİSTEMİ
// =========================================================
async function playTwoBlockPipeline(firstText, restText, voiceName, mySession, preStartedFirstPromise = null) {
  if (mySession !== speechSessionId) return;
  const abortCtrl = activeTtsAbort || new AbortController();
  activeTtsAbort = abortCtrl;

  const useGemini = canUseGeminiTts();

  if (!useGemini) {
    const full = [firstText, restText].filter(Boolean).join(' ').trim();
    await speakWithBrowserVoice(full, mySession);
    if (mySession === speechSessionId) {
      voiceSpeaking = false;
      voiceLoading = false;
      pushLipSyncToAvatar(0, 0, 0, false);
      if (typeof setCompanionTalkingState === 'function') setCompanionTalkingState(false, 0);
      syncVoiceBarUI();
    }
    return;
  }

  voiceLoading = true;
  syncVoiceBarUI();

  // Adım 1: YALNIZCA ilk kısa cümleyi çek (0 paralel yığılma!)
  let res1 = { blob: null, reason: 'error' };
  try {
    res1 = await (preStartedFirstPromise || fetchGeminiTtsBlob(firstText, voiceName, abortCtrl.signal));
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  if (mySession !== speechSessionId) return;

  if (!res1 || !res1.blob) {
    if (res1 && res1.reason === 'rate_limit') {
      showToast('⚡ Gemini ses kotası dolu — Anında Sistem Sesine geçildi.');
    }
    const full = [firstText, restText].filter(Boolean).join(' ').trim();
    await speakWithBrowserVoice(full, mySession);
    if (mySession === speechSessionId) {
      voiceSpeaking = false;
      voiceLoading = false;
      pushLipSyncToAvatar(0, 0, 0, false);
      if (typeof setCompanionTalkingState === 'function') setCompanionTalkingState(false, 0);
      syncVoiceBarUI();
    }
    return;
  }

  // Adım 2: İlk cümle oynarken EN FAZLA 1 devam bloğunu sıralı hazırla (ASLA 5 istek yok!)
  let restPromise = null;
  if (restText && canUseGeminiTts()) {
    restPromise = fetchGeminiTtsBlob(restText, voiceName, abortCtrl.signal).catch(() => ({ blob: null, reason: 'error' }));
  }

  await playBlobPromise(res1.blob, mySession);
  if (mySession !== speechSessionId) return;

  if (restText) {
    let res2 = null;
    if (restPromise) {
      try { res2 = await restPromise; } catch (e) {}
    }
    if (mySession !== speechSessionId) return;
    if (res2 && res2.blob) {
      await playBlobPromise(res2.blob, mySession);
    } else {
      if (res2 && res2.reason === 'rate_limit') {
        showToast('⚡ Devamı Anında Sistem Sesi ile tamamlanıyor.');
      }
      await speakWithBrowserVoice(restText, mySession);
    }
  }

  if (mySession === speechSessionId) {
    voiceSpeaking = false;
    voiceLoading = false;
    pushLipSyncToAvatar(0, 0, 0, false);
    if (typeof setCompanionTalkingState === 'function') setCompanionTalkingState(false, 0);
    syncVoiceBarUI();
  }
}

// Gemini metin akışı başlarken çağrılır
function beginStreamingTtsSession(opts = {}) {
  const vc = getVoiceCfg();
  if (!vc.autoSpeak && !opts.force) return;
  stopVoiceSpeech();
  streamSessionId = speechSessionId;
  streamFirstDispatched = false;
  streamFirstSentLen = 0;
  streamFirstPromise = null;
  streamFirstText = '';
  streamVoiceName = getEffectiveVoiceName(opts);
  activeTtsAbort = new AbortController();
}

// Akış sırasında ilk kısa cümle biter bitmez SADECE 1 tek erken TTS isteği başlatır!
function feedStreamingTtsText(fullVisibleText) {
  if (!streamSessionId || streamSessionId !== speechSessionId || streamFirstDispatched) return;
  if (!canUseGeminiTts()) return;

  const clean = cleanTextForSpeech(fullVisibleText);
  if (clean.length < 22) return;
  const m = clean.match(/^(.{18,118}?[.!?…])(?:\s+|$)/);
  if (!m || !m[1]) return;

  streamFirstDispatched = true;
  streamFirstText = m[1].trim();
  streamFirstSentLen = m[0].length;
  voiceLoading = true;
  syncVoiceBarUI();

  const signal = activeTtsAbort ? activeTtsAbort.signal : undefined;
  streamFirstPromise = fetchGeminiTtsBlob(streamFirstText, streamVoiceName, signal).catch(() => ({ blob: null, reason: 'error' }));
}

function finishStreamingTtsText(finalFullText, forceSpeak = false) {
  const vc = getVoiceCfg();
  if (!vc.autoSpeak && !forceSpeak) return;

  const clean = cleanTextForSpeech(finalFullText);
  if (!clean) return;

  // Eğer akış sırasında 1. cümle zaten başlatıldıysa, kalan tüm metni EN FAZLA 1 devam bloğu olarak ekle!
  if (streamSessionId && streamSessionId === speechSessionId && streamFirstDispatched && streamFirstText) {
    const mySession = speechSessionId;
    const prePromise = streamFirstPromise;
    const first = streamFirstText;
    const rest = clean.length > streamFirstSentLen ? clean.slice(streamFirstSentLen).trim().slice(0, 780) : '';
    streamSessionId = 0;
    streamFirstDispatched = false;
    playTwoBlockPipeline(first, rest, streamVoiceName, mySession, prePromise);
    return;
  }

  speakTextWithVoice(clean);
}

async function speakTextWithVoice(rawText, opts = {}) {
  unlockVoiceAudio();
  const clean = cleanTextForSpeech(rawText);
  if (!clean) return;

  stopVoiceSpeech();
  const mySession = speechSessionId;
  activeTtsAbort = new AbortController();

  const blocks = splitSpeechChunks(clean);
  if (blocks.length === 0) return;

  const first = blocks[0];
  const rest = blocks[1] || '';
  const voiceName = getEffectiveVoiceName(opts);

  playTwoBlockPipeline(first, rest, voiceName, mySession, null);
}

function replayChatMessageVoice(msgIdx) {
  unlockVoiceAudio();
  const m = state?.chatHistory?.[msgIdx];
  if (!m || !m.text) return;
  speakTextWithVoice(m.text);
}

// =========================================================
// 6. ANINDA SESLİ KOMUT MOTORU (ÇEVRİMDIŞI + HIZLI KONTROL)
// =========================================================
function tryRunInstantVoiceCommand(rawText) {
  const n = typeof trNorm === 'function' ? trNorm(rawText) : String(rawText || '').toLowerCase();
  if (!n) return false;

  if (/^(sus|sessiz ol|konusmayi durdur|sesi kes|stop speaking|be quiet)\b/.test(n)) {
    stopVoiceSpeech();
    showToast('🔇 Sustum.');
    return true;
  }

  const timerM = n.match(/(\d+)\s*(?:dakika|dk|minute|min)\s*(?:sayac|zamanlayici|odak|pomodoro|timer)?\s*(?:baslat|ac|kur|start)/);
  if (timerM && typeof setClockMode === 'function' && typeof toggleClockRun === 'function') {
    const mins = Math.max(1, Math.min(360, parseInt(timerM[1], 10)));
    if (typeof stopClockInternal === 'function') stopClockInternal();
    setClockMode('countdown');
    if (typeof setCountdownPreset === 'function') setCountdownPreset(mins);
    switchTab('focus');
    toggleClockRun();
    showToast(`🎙️ Sesli Komut: ${mins} dk sayaç başlatıldı!`);
    if (typeof reactCompanion === 'function') reactCompanion('focus', `${mins} dakikalık odak sayacını başlattım! 🔥`);
    return true;
  }

  if (/(sayaci|kronometreyi)\s*(durdur|duraklat)/.test(n) && typeof clock !== 'undefined' && clock.running) {
    toggleClockRun();
    showToast('🎙️ Sesli Komut: Sayaç durduruldu');
    return true;
  }

  if (/(yagmur|rain)\s*sesi\s*(ac|baslat)/.test(n) && typeof toggleAmbient === 'function') {
    if (currentAmbient !== 'rain') toggleAmbient('rain');
    showToast('🎙️ Yağmur sesi açıldı 🌧️');
    return true;
  }
  if (/(kafe|kahve|brown)\s*sesi\s*(ac|baslat)/.test(n) && typeof toggleAmbient === 'function') {
    if (currentAmbient !== 'brown') toggleAmbient('brown');
    showToast('🎙️ Kafe sesi açıldı ☕');
    return true;
  }
  if (/(ortam|arka plan)\s*sesini\s*(kapat|durdur)/.test(n) && typeof stopAmbient === 'function') {
    stopAmbient();
    showToast('🎙️ Ortam sesi kapatıldı');
    return true;
  }

  if (/^(rp|roleplay)\s*(kapat|bitir|durdur)$/.test(n) && typeof stopRpMode === 'function') {
    stopRpMode();
    return true;
  }

  if (/^(programi|haftalik programi)\s*ac$/.test(n)) {
    switchTab('program');
    showToast('🎙️ Program açıldı 📅');
    return true;
  }
  if (/^(yks|yks hazirlik)\s*(sayfasini|alanini)?\s*ac$/.test(n) && typeof openWorkspace === 'function') {
    openWorkspace('ws_yks');
    showToast('🎙️ YKS Hazırlık açıldı 🎯');
    return true;
  }
  if (/^(not defterini|notlari)\s*ac$/.test(n)) {
    switchTab('notebooks');
    showToast('🎙️ Not Defteri açıldı 📓');
    return true;
  }

  return false;
}

// =========================================================
// 7. CANLI KAYIT ÇUBUĞU (ZORUNLU: ❌ İPTAL + ✅ GÖNDER + ESCAPE)
// =========================================================
function formatRecElapsed(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function showLiveRecBar(mode, labelText) {
  activeRecMode = mode;
  recStartTs = Date.now();
  const bar = document.getElementById('liveRecBar');
  const lbl = document.getElementById('liveRecStatusText');
  if (lbl) lbl.textContent = `00:00 • ${labelText}`;
  if (bar) bar.style.display = 'flex';

  clearInterval(recTimerHandle);
  recTimerHandle = setInterval(() => {
    const elapsed = Date.now() - recStartTs;
    const tStr = formatRecElapsed(elapsed);
    if (lbl) lbl.textContent = `${tStr} • ${labelText}`;
    if (mode === 'direct' && elapsed >= 60000 && directRecording && directMediaRecorder) {
      confirmActiveRecording();
    }
  }, 250);
}

function hideLiveRecBar() {
  activeRecMode = null;
  clearInterval(recTimerHandle);
  recTimerHandle = null;
  const bar = document.getElementById('liveRecBar');
  if (bar) bar.style.display = 'none';
  document.getElementById('chatSttBtn')?.classList.remove('is-recording');
  document.getElementById('chatDirectRecBtn')?.classList.remove('is-recording');
}

function stopDirectMicTracks() {
  if (directAudioStream) {
    try { directAudioStream.getTracks().forEach(t => t.stop()); } catch (e) {}
    directAudioStream = null;
  }
}

// ❌ İPTAL (veya Escape): Mikrofonu anında kapatır, cancelled=true yapar, ASLA mesaj göndermez!
function cancelActiveRecording() {
  if (!activeRecMode && !sttListening && !directRecording) return false;

  if (activeRecMode === 'direct' || directRecording) {
    directRecCancelled = true;
    directRecording = false;
    directAudioChunks = [];
    stopDirectMicTracks();
    if (directMediaRecorder && directMediaRecorder.state !== 'inactive') {
      try { directMediaRecorder.stop(); } catch (e) {}
    }
  }

  if (activeRecMode === 'stt' || sttListening) {
    sttRecCancelled = true;
    sttListening = false;
    sttFinalBuffer = '';
    sttAutoSendOnConfirm = false;
    if (sttRecognition) {
      try { sttRecognition.abort(); } catch (e) {}
    }
    const inp = document.getElementById('chatInput');
    if (inp) inp.value = sttBaseText;
  }

  hideLiveRecBar();
  if (typeof setCompanionMood === 'function') setCompanionMood('normal', 0);
  showToast('❌ Ses kaydı iptal edildi.');
  return true;
}

// ✅ GÖNDER: Kaydı güvenle sonlandırıp gönderir
function confirmActiveRecording() {
  if (activeRecMode === 'direct' && directRecording && directMediaRecorder) {
    directRecCancelled = false;
    try { directMediaRecorder.stop(); } catch (e) {}
    return true;
  }
  if (activeRecMode === 'stt' && sttListening && sttRecognition) {
    sttRecCancelled = false;
    sttAutoSendOnConfirm = true;
    try { sttRecognition.stop(); } catch (e) {}
    return true;
  }
  return false;
}

// Escape tuşu aktif kaydı anında iptal eder!
if (typeof document !== 'undefined') {
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && (activeRecMode || sttListening || directRecording)) {
      e.preventDefault();
      cancelActiveRecording();
    }
  });
}

// =========================================================
// 8. SES GİRİŞİ A — CANLI YAZIYA DÖKME (WEB SPEECH STT)
// =========================================================
function toggleSttDictation() {
  unlockVoiceAudio();
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    showToast('Bu tarayıcı canlı yazıya dökme desteklemiyor — yandaki 🔴 Direkt Ses butonunu kullanabilirsin!');
    return;
  }

  if (directRecording) cancelActiveRecording();

  if (sttListening && sttRecognition) {
    confirmActiveRecording();
    return;
  }

  stopVoiceSpeech();
  const vc = getVoiceCfg();
  const rec = new SR();
  rec.lang = vc.sttLang || 'tr-TR';
  rec.interimResults = true;
  rec.continuous = true;

  const inp = document.getElementById('chatInput');
  sttBaseText = inp ? inp.value.trim() : '';
  sttFinalBuffer = '';
  sttRecCancelled = false;
  sttAutoSendOnConfirm = false;
  sttRecognition = rec;
  sttListening = true;

  document.getElementById('chatSttBtn')?.classList.add('is-recording');
  showLiveRecBar('stt', `Dinleniyor (${rec.lang === 'en-US' ? 'EN' : 'TR'})...`);
  if (typeof setCompanionMood === 'function') setCompanionMood('thinking', 0);

  rec.onresult = e => {
    if (sttRecCancelled) return; // İptal edildiyse ASLA input'a yazma!
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript;
      if (e.results[i].isFinal) sttFinalBuffer += t + ' ';
      else interim += t;
    }
    if (inp) {
      inp.value = [sttBaseText, sttFinalBuffer.trim(), interim.trim()].filter(Boolean).join(' ');
      if (typeof onChatInputTyping === 'function') onChatInputTyping();
    }
  };

  rec.onerror = err => {
    sttListening = false;
    hideLiveRecBar();
    if (!sttRecCancelled && err && err.error !== 'no-speech' && err.error !== 'aborted') {
      showToast('Mikrofon hatası: ' + err.error);
    }
  };

  rec.onend = () => {
    sttListening = false;
    hideLiveRecBar();
    if (sttRecCancelled) {
      sttFinalBuffer = '';
      sttAutoSendOnConfirm = false;
      return; // ZORUNLU KORUMA: İptal edildiyse ASLA gönderme!
    }

    const spoken = (sttFinalBuffer || (inp ? inp.value : '')).trim();
    const shouldSend = sttAutoSendOnConfirm;
    sttAutoSendOnConfirm = false;
    if (!spoken) return;

    if (!sttBaseText && tryRunInstantVoiceCommand(spoken)) {
      if (inp) inp.value = '';
      return;
    }
    const compName = typeof trNorm === 'function' ? trNorm(state?.companion?.name || 'claire') : 'claire';
    const normSpoken = typeof trNorm === 'function' ? trNorm(spoken) : spoken.toLowerCase();
    if (shouldSend || (!sttBaseText && (normSpoken.startsWith(compName + ' ') || normSpoken.startsWith('hey ' + compName)))) {
      const fullMsg = inp ? inp.value.trim() : spoken;
      if (inp) inp.value = '';
      if (fullMsg && typeof sendQuickChat === 'function') sendQuickChat(fullMsg);
    }
  };

  try { rec.start(); } catch (e) {
    sttListening = false;
    hideLiveRecBar();
  }
}

// =========================================================
// 9. SES GİRİŞİ B — DİREKT HAM SES GÖNDER (MEDIARECORDER -> GEMINI)
// =========================================================
function blobToBase64Raw(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const str = String(reader.result || '');
      const idx = str.indexOf(',');
      resolve(idx !== -1 ? str.slice(idx + 1) : str);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function toggleDirectVoiceRecord() {
  unlockVoiceAudio();

  if (sttListening) cancelActiveRecording();

  if (directRecording && directMediaRecorder) {
    confirmActiveRecording();
    return;
  }

  if (typeof isGeminiReady !== 'function' || !isGeminiReady()) {
    showToast('Direkt sesli mesaj için Ayarlar\'dan Gemini API anahtarını aktif etmelisin.');
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
    showToast('Bu cihaz ses kaydı desteklemiyor.');
    return;
  }

  stopVoiceSpeech();

  try {
    directAudioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
    const chosenMime = mimeCandidates.find(m => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
    directMediaRecorder = chosenMime
      ? new MediaRecorder(directAudioStream, { mimeType: chosenMime })
      : new MediaRecorder(directAudioStream);
    directAudioChunks = [];
    directRecCancelled = false;
    directRecording = true;

    document.getElementById('chatDirectRecBtn')?.classList.add('is-recording');
    showLiveRecBar('direct', 'Kaydediliyor...');
    if (typeof setCompanionMood === 'function') setCompanionMood('thinking', 0);

    directMediaRecorder.ondataavailable = e => {
      if (!directRecCancelled && e.data && e.data.size > 0) directAudioChunks.push(e.data);
    };

    directMediaRecorder.onstop = async () => {
      const wasCancelled = directRecCancelled;
      directRecording = false;
      hideLiveRecBar();
      stopDirectMicTracks();

      if (wasCancelled) {
        directAudioChunks = [];
        return; // ZORUNLU KORUMA: İptal edildiyse KESİNLİKLE mesaj gönderilmez!
      }

      const durSec = Math.max(1, Math.round((Date.now() - recStartTs) / 1000));
      const cleanMime = (directMediaRecorder.mimeType || chosenMime || 'audio/webm').split(';')[0];
      const blob = new Blob(directAudioChunks, { type: cleanMime });
      directAudioChunks = [];
      if (blob.size < 350) {
        showToast('Ses kaydı çok kısaydı.');
        return;
      }

      const base64 = await blobToBase64Raw(blob);
      const audioPayload = { mimeType: cleanMime, base64, durationSec: durSec };
      if (typeof sendQuickChat === 'function') {
        sendQuickChat(`🎙️ Sesli mesaj (${durSec} sn)`, null, audioPayload);
      }
    };

    directMediaRecorder.start();
  } catch (err) {
    directRecording = false;
    stopDirectMicTracks();
    hideLiveRecBar();
    showToast('Mikrofon izni alınamadı: ' + (err.message || err));
  }
}

setTimeout(syncVoiceBarUI, 50);
// === [BITIS: SESLI_SOHBET_MODULU] ===
