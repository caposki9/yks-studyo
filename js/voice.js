// =========================================================
// MODUL: voice.js — Düşük Gecikmeli Studio-Grade Sesli Sohbet Motoru
// • Cümle-Parçalı Paralel Pre-Fetch Gemini Neural TTS (anında konuşmaya başlar!)
// • 16 Resmi Gemini Stüdyo Sesi + Tarayıcı Neural Yedek + Canlı Ses Seviyesi (Volume) + Hız
// • Gerçek Zamanlı Dudak & Nefes Senkronizasyonu (AudioContext Analyser)
// • Çift Ses Girişi: Canlı Yazıya Dökme (STT) + Direkt Ham Ses (MediaRecorder -> Gemini inline_data) + Sesli Komutlar
// Unity karşılığı: VoiceChatController
// =========================================================

// === [BASLA: SESLI_SOHBET_MODULU] ===
const GEMINI_TTS_MODEL = 'gemini-2.5-flash-preview-tts';
const VOICE_SPEED_STEPS = [0.75, 0.9, 1.0, 1.15, 1.3];

const VOICE_PROFILES = [
  // Kadın / Anime / Sıcak Sesler
  { id: 'gemini:Aoede',        engine: 'gemini',  voiceName: 'Aoede',        label: '✨ Aoede — Doğal & Ferah (EN/TR)' },
  { id: 'gemini:Leda',         engine: 'gemini',  voiceName: 'Leda',         label: '🌸 Leda — Genç Anime Kız' },
  { id: 'gemini:Kore',         engine: 'gemini',  voiceName: 'Kore',         label: '💎 Kore — Net & Özgüvenli' },
  { id: 'gemini:Sulafat',      engine: 'gemini',  voiceName: 'Sulafat',      label: '💖 Sulafat — Çok Sıcak & Samimi' },
  { id: 'gemini:Vindemiatrix', engine: 'gemini',  voiceName: 'Vindemiatrix', label: '🌙 Vindemiatrix — Yumuşak & Nazik' },
  { id: 'gemini:Despina',      engine: 'gemini',  voiceName: 'Despina',      label: '🎀 Despina — İpeksi & Akıcı' },
  { id: 'gemini:Callirrhoe',   engine: 'gemini',  voiceName: 'Callirrhoe',   label: '☕ Callirrhoe — Rahat & Doğal' },
  { id: 'gemini:Zephyr',       engine: 'gemini',  voiceName: 'Zephyr',       label: '⚡ Zephyr — Parlak & Enerjik' },
  { id: 'gemini:Autonoe',      engine: 'gemini',  voiceName: 'Autonoe',      label: '☀️ Autonoe — Canlı & Neşeli' },
  { id: 'gemini:Laomedeia',    engine: 'gemini',  voiceName: 'Laomedeia',    label: '🎵 Laomedeia — Kıvrak & Neşeli' },
  { id: 'gemini:Erinome',      engine: 'gemini',  voiceName: 'Erinome',      label: '📖 Erinome — Berrak & Sade' },
  { id: 'gemini:Achernar',     engine: 'gemini',  voiceName: 'Achernar',     label: '🍃 Achernar — Fısıltılı & Sakin' },
  // Erkek / RP Karakter Sesleri
  { id: 'gemini:Puck',         engine: 'gemini',  voiceName: 'Puck',         label: '😄 Puck — Dinamik & Şakacı' },
  { id: 'gemini:Charon',       engine: 'gemini',  voiceName: 'Charon',       label: '🕵️ Charon — Olgun & Gizemli RP' },
  { id: 'gemini:Fenrir',       engine: 'gemini',  voiceName: 'Fenrir',       label: '🔥 Fenrir — Güçlü Erkek RP' },
  { id: 'gemini:Orus',         engine: 'gemini',  voiceName: 'Orus',         label: '🎙️ Orus — Karizmatik Erkek RP' },
  // Tarayıcı Yerel Yedek
  { id: 'browser:auto',        engine: 'browser', voiceName: 'auto',         label: '🌐 Tarayıcı Sesi (Anında / Ücretsiz)' }
];

let activeVoiceAudio = null;
let activeVoiceBlobUrl = '';
let voiceLipSyncRaf = 0;
let voiceAudioCtx = null;
let voiceSpeaking = false;
let voiceLoading = false;
let voiceRunToken = 0;

// Cümle bazlı canlı akış kuyruğu
let ttsQueue = []; // [{ text, promise }]
let ttsQueuePlaying = false;
let streamSpokenOffset = 0;
let streamTtsActiveToken = 0;

let sttRecognition = null;
let sttListening = false;

let directMediaRecorder = null;
let directAudioStream = null;
let directAudioChunks = [];
let directRecording = false;
let directRecStartTs = 0;
let directRecTimer = null;

function getVoiceCfg() {
  if (!state || !state.companion) {
    return { autoSpeak: false, engine: 'gemini', voiceName: 'Aoede', speed: 1.0, volume: 0.9, sttLang: 'tr-TR' };
  }
  if (!state.companion.voice || typeof state.companion.voice !== 'object') {
    state.companion.voice = { autoSpeak: false, engine: 'gemini', voiceName: 'Aoede', speed: 1.0, volume: 0.9, sttLang: 'tr-TR' };
  }
  if (typeof state.companion.voice.volume !== 'number') state.companion.voice.volume = 0.9;
  return state.companion.voice;
}

function saveVoiceCfg(patch = {}) {
  const vc = getVoiceCfg();
  Object.assign(vc, patch);
  if (typeof saveState === 'function') saveState();
  syncVoiceBarUI();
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
  const profSel = document.getElementById('voiceProfileSelect');
  if (profSel) {
    const val = vc.engine === 'browser' ? 'browser:auto' : `gemini:${vc.voiceName || 'Aoede'}`;
    if (Array.from(profSel.options).some(o => o.value === val)) profSel.value = val;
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
  const vc = getVoiceCfg();
  saveVoiceCfg({ autoSpeak: !vc.autoSpeak });
  showToast(vc.autoSpeak ? '🔊 Otomatik sesli cevap açıldı!' : '🔇 Otomatik sesli cevap kapatıldı.');
}

function onVoiceProfileChange(val) {
  const [eng, name] = String(val || 'gemini:Aoede').split(':');
  saveVoiceCfg({ engine: eng === 'browser' ? 'browser' : 'gemini', voiceName: name || 'Aoede' });
  showToast(`Ses değişti: ${name || 'Tarayıcı'} 🎙️`);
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
// 1. METİN TEMİZLEME, CÜMLE PARÇALAMA & DİL ALGILAMA
// =========================================================
function cleanTextForSpeech(rawText) {
  let s = String(rawText || '');
  // Strip any stray JSON or action syntax
  s = s.replace(/\{\s*"type"\s*:[^}]+\}/g, ' ');
  // Strip *action emotes* in narration so TTS reads pure spoken dialogue cleanly!
  s = s.replace(/\*[^*\n]{1,120}\*/g, ' ');
  s = s.replace(/https?:\/\/\S+/g, ' ');
  s = s.replace(/[`#_~>\[\]]/g, ' ');
  s = s.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ');
  s = s.replace(/\s+/g, ' ').trim();
  return s.slice(0, 1100);
}

// İlk parçayı kısa tutup (~95 karakter) anında ses başlatır, kalanı akıcı parçalara böler!
function splitSpeechChunks(cleanText) {
  const text = String(cleanText || '').trim();
  if (!text) return [];
  const sentences = text.match(/[^.!?…]+[.!?…]*\s*/g) || [text];
  const chunks = [];
  let buf = '';
  for (const rawSent of sentences) {
    const sent = rawSent.trim();
    if (!sent) continue;
    const limit = chunks.length === 0 ? 95 : 220;
    if (!buf) {
      buf = sent;
    } else if ((buf.length + 1 + sent.length) <= limit) {
      buf += ' ' + sent;
    } else {
      chunks.push(buf);
      buf = sent;
    }
  }
  if (buf) chunks.push(buf);
  return chunks.slice(0, 8);
}

function detectSpeechLang(text) {
  const s = String(text || '');
  if (!s) return 'tr-TR';
  const trChars = (s.match(/[çğıöşüÇĞİÖŞÜ]/g) || []).length;
  const trWords = (s.match(/\b(ve|bir|bu|için|ama|çok|ben|sen|değil|nasıl|evet|hayır|merhaba|tamam|şimdi|bugün)\b/gi) || []).length;
  const enWords = (s.match(/\b(the|and|you|that|have|with|this|from|your|what|about|really|would|please|hello|good|great|let|can|are|is|to|in|of|where|mate|thanks)\b/gi) || []).length;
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
// 3. DÜŞÜK GECİKMELİ PARALEL PRE-FETCH TTS + DUDAK SENKRONU
// =========================================================
function setVoiceLipSyncLevel(level) {
  const scaleY = (1 + Math.min(0.65, level * 0.85)).toFixed(2);
  const glow = Math.min(1, level * 1.4).toFixed(2);
  ['companionStage', 'prCompanionStage', 'studioSvgPreview'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.setProperty('--mouth-open', scaleY);
    el.style.setProperty('--voice-energy', glow);
  });
}

function stopVoiceSpeech() {
  voiceRunToken++;
  voiceSpeaking = false;
  voiceLoading = false;
  ttsQueue = [];
  ttsQueuePlaying = false;
  streamSpokenOffset = 0;
  streamTtsActiveToken = 0;
  if (voiceLipSyncRaf) { cancelAnimationFrame(voiceLipSyncRaf); voiceLipSyncRaf = 0; }
  setVoiceLipSyncLevel(0);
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

function startAudioLipSync(audioEl) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!voiceAudioCtx) voiceAudioCtx = new AC();
    if (voiceAudioCtx.state === 'suspended') voiceAudioCtx.resume().catch(() => {});
    const src = voiceAudioCtx.createMediaElementSource(audioEl);
    const analyser = voiceAudioCtx.createAnalyser();
    analyser.fftSize = 128;
    src.connect(analyser);
    analyser.connect(voiceAudioCtx.destination);

    const data = new Uint8Array(analyser.frequencyBinCount);
    const loop = () => {
      if (!voiceSpeaking || !activeVoiceAudio || activeVoiceAudio.paused) {
        setVoiceLipSyncLevel(0);
        return;
      }
      analyser.getByteFrequencyData(data);
      let sum = 0;
      for (let i = 1; i < 18; i++) sum += data[i];
      const avg = sum / (17 * 255);
      setVoiceLipSyncLevel(avg * 1.45);
      voiceLipSyncRaf = requestAnimationFrame(loop);
    };
    voiceLipSyncRaf = requestAnimationFrame(loop);
  } catch (e) {}
}

function speakWithBrowserNeural(cleanText, speed = 1.0, volume = 0.9) {
  if (!window.speechSynthesis) {
    showToast('Tarayıcı ses sentezleyici desteklemiyor.');
    return Promise.resolve();
  }
  return new Promise(resolve => {
    const lang = detectSpeechLang(cleanText);
    const utter = new SpeechSynthesisUtterance(cleanText);
    utter.lang = lang;
    utter.rate = Math.max(0.6, Math.min(1.6, Number(speed) || 1.0));
    utter.volume = Math.max(0, Math.min(1, Number(volume ?? 0.9)));
    utter.pitch = 1.04;

    const voices = window.speechSynthesis.getVoices() || [];
    const prefix = lang.slice(0, 2).toLowerCase();
    const matching = voices.filter(v => String(v.lang || '').toLowerCase().startsWith(prefix));
    const best = matching.find(v => /natural|neural|google|samantha|aria|jenny|emel/i.test(v.name)) || matching[0];
    if (best) utter.voice = best;

    voiceSpeaking = true;
    voiceLoading = false;
    syncVoiceBarUI();
    if (typeof setCompanionTalkingState === 'function') setCompanionTalkingState(true, 0);

    utter.onend = () => { resolve(); };
    utter.onerror = () => { resolve(); };
    window.speechSynthesis.speak(utter);
  });
}

async function fetchGeminiTtsBlob(chunkText, voiceName) {
  const cfg = typeof loadGeminiConfig === 'function' ? loadGeminiConfig() : null;
  if (!cfg || !cfg.apiKey) throw new Error('API key yok');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_TTS_MODEL}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: chunkText }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName } }
        }
      }
    })
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const audioPart = parts.find(p => p.inlineData && p.inlineData.data);
  if (!audioPart) throw new Error('Ses verisi boş');

  const mime = String(audioPart.inlineData.mimeType || 'audio/L16;rate=24000');
  const rateMatch = mime.match(/rate=(\d+)/i);
  const sampleRate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
  const rawBytes = base64ToUint8(audioPart.inlineData.data);
  return /pcm|L16|wav/i.test(mime)
    ? wrapPcm16AsWavBlob(rawBytes, sampleRate, 1)
    : new Blob([rawBytes], { type: mime });
}

function playWavBlobAsync(blob, runToken) {
  return new Promise((resolve, reject) => {
    if (runToken !== voiceRunToken) { resolve(); return; }
    const vc = getVoiceCfg();
    if (activeVoiceBlobUrl) {
      try { URL.revokeObjectURL(activeVoiceBlobUrl); } catch (e) {}
    }
    activeVoiceBlobUrl = URL.createObjectURL(blob);
    const audio = new Audio(activeVoiceBlobUrl);
    audio.playbackRate = Math.max(0.6, Math.min(1.6, Number(vc.speed) || 1.0));
    audio.volume = Math.max(0, Math.min(1, Number(vc.volume ?? 0.9)));
    activeVoiceAudio = audio;

    voiceLoading = false;
    voiceSpeaking = true;
    syncVoiceBarUI();
    if (typeof setCompanionTalkingState === 'function') setCompanionTalkingState(true, 0);

    audio.onended = () => resolve();
    audio.onerror = err => reject(err);
    startAudioLipSync(audio);
    audio.play().catch(reject);
  });
}

function getEffectiveVoiceName(opts = {}) {
  const vc = getVoiceCfg();
  const rpVoice = (typeof activeRpSession !== 'undefined' && activeRpSession && activeRpSession.voice) ? activeRpSession.voice : '';
  return opts.voiceName || rpVoice || vc.voiceName || 'Aoede';
}

function canUseGeminiTts() {
  const vc = getVoiceCfg();
  return (vc.engine !== 'browser') && typeof loadGeminiConfig === 'function' && !!loadGeminiConfig().apiKey && navigator.onLine;
}

async function pumpTtsQueue(runToken) {
  if (ttsQueuePlaying) return;
  ttsQueuePlaying = true;
  const useGemini = canUseGeminiTts();

  try {
    while (ttsQueue.length > 0 && runToken === voiceRunToken) {
      const item = ttsQueue.shift();
      // Sıradaki parçayı şimdiden paralel ön-yüklemeye başlat (sıfır bekleme!)
      if (useGemini && ttsQueue.length > 0 && !ttsQueue[0].promise) {
        const nextItem = ttsQueue[0];
        nextItem.promise = fetchGeminiTtsBlob(nextItem.text, nextItem.voiceName).catch(() => null);
      }

      if (useGemini) {
        voiceLoading = !voiceSpeaking;
        syncVoiceBarUI();
        const blob = await (item.promise || fetchGeminiTtsBlob(item.text, item.voiceName).catch(() => null));
        if (runToken !== voiceRunToken) break;
        if (blob) {
          try {
            await playWavBlobAsync(blob, runToken);
          } catch (e) {
            const vc = getVoiceCfg();
            await speakWithBrowserNeural(item.text, vc.speed, vc.volume);
          }
        } else {
          const vc = getVoiceCfg();
          await speakWithBrowserNeural(item.text, vc.speed, vc.volume);
        }
      } else {
        const vc = getVoiceCfg();
        await speakWithBrowserNeural(item.text, vc.speed, vc.volume);
      }
    }
  } finally {
    ttsQueuePlaying = false;
    if (runToken === voiceRunToken && ttsQueue.length === 0) {
      voiceSpeaking = false;
      voiceLoading = false;
      if (voiceLipSyncRaf) { cancelAnimationFrame(voiceLipSyncRaf); voiceLipSyncRaf = 0; }
      setVoiceLipSyncLevel(0);
      if (typeof setCompanionTalkingState === 'function') setCompanionTalkingState(false, 0);
      syncVoiceBarUI();
    }
  }
}

// CANLI AKIŞ SIRASINDA ERKEN TTS BAŞLATICI (Gemini daha yazarken 1. cümleyi hemen sentezler!)
function beginStreamingTtsSession() {
  stopVoiceSpeech();
  streamSpokenOffset = 0;
  streamTtsActiveToken = voiceRunToken;
}

function feedStreamingTtsText(visibleFullText) {
  if (!getVoiceCfg().autoSpeak) return;
  if (streamTtsActiveToken !== voiceRunToken) return;
  const unseen = String(visibleFullText || '').slice(streamSpokenOffset);
  // Tamamlanmış ilk cümleyi yakala (. ! ? … + boşluk veya yeni satır)
  const m = unseen.match(/^([\s\S]{18,160}?[.!?…])(?:\s+|\n)/);
  if (!m) return;

  const rawSegment = m[1];
  streamSpokenOffset += m[0].length;
  const clean = cleanTextForSpeech(rawSegment);
  if (clean.length < 3) return;

  const voiceName = getEffectiveVoiceName();
  const useGemini = canUseGeminiTts();
  const entry = {
    text: clean,
    voiceName,
    promise: useGemini ? fetchGeminiTtsBlob(clean, voiceName).catch(() => null) : null
  };
  ttsQueue.push(entry);
  pumpTtsQueue(streamTtsActiveToken);
}

function finishStreamingTtsText(finalFullText, forceSpeak = false) {
  if (!forceSpeak && !getVoiceCfg().autoSpeak) return;
  if (forceSpeak && streamTtsActiveToken !== voiceRunToken) {
    speakTextWithVoice(finalFullText);
    return;
  }
  const rest = String(finalFullText || '').slice(streamSpokenOffset);
  const clean = cleanTextForSpeech(rest);
  if (!clean) return;
  const chunks = splitSpeechChunks(clean);
  const voiceName = getEffectiveVoiceName();
  const useGemini = canUseGeminiTts();
  const token = streamTtsActiveToken || voiceRunToken;

  chunks.forEach((c, idx) => {
    ttsQueue.push({
      text: c,
      voiceName,
      promise: (useGemini && idx === 0 && !ttsQueuePlaying)
        ? fetchGeminiTtsBlob(c, voiceName).catch(() => null)
        : null
    });
  });
  pumpTtsQueue(token);
}

async function speakTextWithVoice(rawText, opts = {}) {
  const clean = cleanTextForSpeech(rawText);
  if (!clean) return;

  stopVoiceSpeech();
  const runToken = voiceRunToken;
  const chunks = splitSpeechChunks(clean);
  if (chunks.length === 0) return;

  const voiceName = getEffectiveVoiceName(opts);
  const useGemini = canUseGeminiTts();

  voiceLoading = true;
  syncVoiceBarUI();

  // İlk 2 parçayı aynı anda paralel başlat -> 1. cümle ~1 sn içinde başlar, 2. cümle kesintisiz devam eder!
  chunks.forEach((c, idx) => {
    ttsQueue.push({
      text: c,
      voiceName,
      promise: (useGemini && idx < 2) ? fetchGeminiTtsBlob(c, voiceName).catch(() => null) : null
    });
  });
  pumpTtsQueue(runToken);
}

function replayChatMessageVoice(msgIdx) {
  const m = state?.chatHistory?.[msgIdx];
  if (!m || !m.text) return;
  speakTextWithVoice(m.text);
}

// =========================================================
// 4. ANINDA SESLİ KOMUT MOTORU (ÇEVRİMDIŞI + HIZLI KONTROL)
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
// 5. SES GİRİŞİ A — CANLI YAZIYA DÖKME (WEB SPEECH STT)
// =========================================================
function toggleSttDictation() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    showToast('Bu tarayıcı canlı yazıya dökme desteklemiyor — yandaki 🔴 Direkt Ses butonunu kullanabilirsin!');
    return;
  }

  const btn = document.getElementById('chatSttBtn');
  if (sttListening && sttRecognition) {
    try { sttRecognition.stop(); } catch (e) {}
    return;
  }

  stopVoiceSpeech();
  const vc = getVoiceCfg();
  const rec = new SR();
  rec.lang = vc.sttLang || 'tr-TR';
  rec.interimResults = true;
  rec.continuous = false;

  const inp = document.getElementById('chatInput');
  const baseText = inp ? inp.value.trim() : '';
  let finalChunk = '';

  sttRecognition = rec;
  sttListening = true;
  if (btn) btn.classList.add('is-recording');
  showToast(`🎙️ Dinliyorum (${rec.lang === 'en-US' ? 'EN' : 'TR'})... Konuşabilirsin!`);

  rec.onresult = e => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript;
      if (e.results[i].isFinal) finalChunk += t + ' ';
      else interim += t;
    }
    if (inp) {
      inp.value = [baseText, finalChunk.trim(), interim.trim()].filter(Boolean).join(' ');
      if (typeof onChatInputTyping === 'function') onChatInputTyping();
    }
  };

  rec.onerror = err => {
    sttListening = false;
    if (btn) btn.classList.remove('is-recording');
    if (err && err.error !== 'no-speech' && err.error !== 'aborted') {
      showToast('Mikrofon hatası: ' + err.error);
    }
  };

  rec.onend = () => {
    sttListening = false;
    if (btn) btn.classList.remove('is-recording');
    const spoken = finalChunk.trim();
    if (!spoken) return;

    if (!baseText && tryRunInstantVoiceCommand(spoken)) {
      if (inp) inp.value = '';
      return;
    }
    const compName = typeof trNorm === 'function' ? trNorm(state?.companion?.name || 'hana') : 'hana';
    const normSpoken = typeof trNorm === 'function' ? trNorm(spoken) : spoken.toLowerCase();
    if (!baseText && (normSpoken.startsWith(compName + ' ') || normSpoken.startsWith('hey ' + compName))) {
      if (inp) inp.value = '';
      if (typeof sendQuickChat === 'function') sendQuickChat(spoken);
    }
  };

  try { rec.start(); } catch (e) {
    sttListening = false;
    if (btn) btn.classList.remove('is-recording');
  }
}

// =========================================================
// 6. SES GİRİŞİ B — YAZIYA DÖKMEDEN DİREKT SESLİ GÖNDER (GEMINI NATIVE AUDIO!)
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
  const btn = document.getElementById('chatDirectRecBtn');
  const pill = document.getElementById('chatVoiceRecPill');

  if (directRecording && directMediaRecorder) {
    try { directMediaRecorder.stop(); } catch (e) {}
    return;
  }

  if (typeof isGeminiReady !== 'function' || !isGeminiReady()) {
    showToast('Direkt sesli mesaj (yazısız) için Ayarlar\'dan Gemini API anahtarını aktif etmelisin.');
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
    directRecording = true;
    directRecStartTs = Date.now();

    if (btn) btn.classList.add('is-recording');
    if (pill) {
      pill.style.display = 'flex';
      pill.textContent = '🔴 Kaydediliyor 0:00 — Bitirmek için tekrar tıkla';
    }
    if (typeof setCompanionMood === 'function') setCompanionMood('thinking', 0);

    directRecTimer = setInterval(() => {
      const sec = Math.floor((Date.now() - directRecStartTs) / 1000);
      if (pill) pill.textContent = `🔴 Kaydediliyor 0:${String(sec).padStart(2, '0')} — Göndermek için 🔴 tıkla`;
      if (sec >= 60 && directMediaRecorder && directRecording) directMediaRecorder.stop();
    }, 500);

    directMediaRecorder.ondataavailable = e => {
      if (e.data && e.data.size > 0) directAudioChunks.push(e.data);
    };

    directMediaRecorder.onstop = async () => {
      directRecording = false;
      clearInterval(directRecTimer);
      if (btn) btn.classList.remove('is-recording');
      if (pill) pill.style.display = 'none';
      if (directAudioStream) {
        directAudioStream.getTracks().forEach(t => t.stop());
        directAudioStream = null;
      }

      const durSec = Math.max(1, Math.round((Date.now() - directRecStartTs) / 1000));
      const cleanMime = (directMediaRecorder.mimeType || chosenMime || 'audio/webm').split(';')[0];
      const blob = new Blob(directAudioChunks, { type: cleanMime });
      directAudioChunks = [];
      if (blob.size < 400) {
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
    if (btn) btn.classList.remove('is-recording');
    if (pill) pill.style.display = 'none';
    showToast('Mikrofon izni alınamadı: ' + (err.message || err));
  }
}

setTimeout(syncVoiceBarUI, 50);
// === [BITIS: SESLI_SOHBET_MODULU] ===
