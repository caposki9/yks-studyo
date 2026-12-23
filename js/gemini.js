// =========================================================
// MODUL: gemini.js — Gemini AI Bağlantısı (Canlı Model Listesi + Sohbet + YKS + Program)
// Unity karşılığı: AIService
// =========================================================

// === [BASLA: GEMINI_MODULU] ===
const GEMINI_STORAGE_KEY = 'yks_studyo_gemini_cfg_v1';
let geminiBusy = false;

function loadGeminiConfig() {
  try {
    const raw = localStorage.getItem(GEMINI_STORAGE_KEY);
    if (!raw) return { apiKey: '', model: '', enabled: false, cachedModels: [] };
    const p = JSON.parse(raw);
    return {
      apiKey: String(p.apiKey || '').trim(),
      model: String(p.model || '').replace(/^models\//, '').trim(),
      enabled: !!p.enabled,
      cachedModels: Array.isArray(p.cachedModels) ? p.cachedModels : []
    };
  } catch (e) {
    return { apiKey: '', model: '', enabled: false, cachedModels: [] };
  }
}

function writeGeminiConfig(cfg) {
  localStorage.setItem(GEMINI_STORAGE_KEY, JSON.stringify({
    apiKey: String(cfg.apiKey || '').trim(),
    model: String(cfg.model || '').replace(/^models\//, '').trim(),
    enabled: !!cfg.enabled,
    cachedModels: Array.isArray(cfg.cachedModels) ? cfg.cachedModels : []
  }));
}

function scoreGeminiModel(id) {
  const s = id.toLowerCase();
  let score = 0;
  const ver = s.match(/gemini-(\d+(?:\.\d+)?)/);
  if (ver) score += parseFloat(ver[1]) * 100;
  if (s.includes('flash') && !s.includes('lite')) score += 40;
  else if (s.includes('flash-lite') || s.includes('lite')) score += 32;
  else if (s.includes('pro')) score += 20;
  if (s.includes('latest')) score += 8;
  if (s.includes('exp') || s.includes('001') || s.includes('002')) score -= 12;
  if (s.includes('preview')) score -= 4;
  return score;
}

function populateModelSelect(models, preferredModel = '') {
  const sel = document.getElementById('geminiModelSelect');
  if (!sel || !Array.isArray(models) || models.length === 0) return '';

  sel.innerHTML = '';
  for (const m of models) {
    const opt = document.createElement('option');
    opt.value = m.id;
    opt.textContent = m.label || m.id;
    sel.appendChild(opt);
  }

  const cleanPref = String(preferredModel || '').replace(/^models\//, '').trim();
  const hasPref = models.some(m => m.id === cleanPref);
  const chosen = hasPref ? cleanPref : models[0].id;
  sel.value = chosen;
  return chosen;
}

async function fetchAvailableGeminiModels(apiKey) {
  const key = String(apiKey || '').trim();
  if (!key) return { ok: false, error: 'API anahtarı boş.' };

  const url = `https://generativelanguage.googleapis.com/v1beta/models?pageSize=100&key=${encodeURIComponent(key)}`;
  const res = await fetch(url);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    return {
      ok: false,
      status: res.status,
      error: err?.error?.message || `HTTP ${res.status}`
    };
  }

  const data = await res.json();
  const rawModels = Array.isArray(data.models) ? data.models : [];

  const canGenerate = rawModels
    .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
    .map(m => {
      const id = String(m.name || '').replace(/^models\//, '').trim();
      const disp = String(m.displayName || id).trim();
      return { id, label: disp === id ? id : `${disp} (${id})` };
    })
    .filter(m => m.id);

  const excludeRe = /(embedding|tts|imagen|veo|lyria|aqa|robotics|computer-use|native-audio|live|transcribe|deep-research|image-generation|-image$|-image-)/i;
  let chatModels = canGenerate.filter(m => /gemini/i.test(m.id) && !excludeRe.test(m.id));
  if (chatModels.length === 0) {
    chatModels = canGenerate.filter(m => /gemini/i.test(m.id));
  }
  if (chatModels.length === 0) {
    chatModels = canGenerate;
  }

  chatModels.sort((a, b) => scoreGeminiModel(b.id) - scoreGeminiModel(a.id));
  return { ok: true, models: chatModels };
}

async function saveGeminiConfig(showFeedback = false) {
  const keyEl = document.getElementById('geminiApiKeyInput');
  const modelEl = document.getElementById('geminiModelSelect');
  const enEl = document.getElementById('geminiEnabledToggle');
  if (!keyEl || !modelEl || !enEl) return;

  const prev = loadGeminiConfig();
  const apiKey = keyEl.value.trim();
  let model = (modelEl.value || prev.model || '').replace(/^models\//, '').trim();
  let enabled = enEl.checked;
  let cachedModels = prev.cachedModels || [];

  if (showFeedback && apiKey && !enabled) {
    enabled = true;
    enEl.checked = true;
  }

  if (showFeedback && apiKey && (apiKey !== prev.apiKey || cachedModels.length === 0)) {
    try {
      const listRes = await fetchAvailableGeminiModels(apiKey);
      if (listRes.ok && listRes.models.length > 0) {
        cachedModels = listRes.models;
        model = populateModelSelect(cachedModels, model);
      }
    } catch (e) {}
  }

  writeGeminiConfig({ apiKey, model, enabled, cachedModels });
  updateGeminiStatusUI();
  if (showFeedback) {
    showToast(apiKey ? `Gemini ayarları kaydedildi (${model || 'hazır'}) ✨` : 'API anahtarı boş bırakıldı.');
  }
}

function clearGeminiKey() {
  localStorage.removeItem(GEMINI_STORAGE_KEY);
  const keyEl = document.getElementById('geminiApiKeyInput');
  const enEl = document.getElementById('geminiEnabledToggle');
  if (keyEl) keyEl.value = '';
  if (enEl) enEl.checked = false;
  updateGeminiStatusUI();
  showToast('API anahtarı bu cihazdan silindi.');
}

function isGeminiReady() {
  const cfg = loadGeminiConfig();
  return !!(cfg.enabled && cfg.apiKey);
}

function updateGeminiStatusUI() {
  const cfg = loadGeminiConfig();
  const badge = document.getElementById('geminiStatusBadge');
  const moodSub = document.getElementById('chatHeaderMood');
  const active = cfg.enabled && !!cfg.apiKey;

  if (badge) {
    if (active) {
      badge.textContent = `🟢 Aktif (${cfg.model || 'seçiliyor'})`;
      badge.style.color = 'var(--success)';
    } else if (cfg.apiKey) {
      badge.textContent = '🟡 Anahtar Kayıtlı (Kapalı)';
      badge.style.color = 'var(--warning)';
    } else {
      badge.textContent = '⚪ Kapalı (Çevrimdışı Mod)';
      badge.style.color = 'var(--text-muted)';
    }
  }
  if (moodSub) {
    moodSub.textContent = active
      ? '✨ Gemini AI Bağlı • Sohbet, YKS & Program'
      : 'Çalışma Arkadaşın & Çevrimdışı Bot';
  }
}

function initGeminiUI() {
  const cfg = loadGeminiConfig();
  const keyEl = document.getElementById('geminiApiKeyInput');
  const modelEl = document.getElementById('geminiModelSelect');
  const enEl = document.getElementById('geminiEnabledToggle');

  if (keyEl) keyEl.value = cfg.apiKey;
  if (cfg.cachedModels.length > 0) {
    populateModelSelect(cfg.cachedModels, cfg.model);
  } else if (modelEl && cfg.model) {
    modelEl.value = cfg.model;
  }
  if (enEl) enEl.checked = cfg.enabled;
  updateGeminiStatusUI();

  if (cfg.apiKey && cfg.cachedModels.length === 0 && navigator.onLine) {
    fetchAvailableGeminiModels(cfg.apiKey).then(listRes => {
      if (listRes.ok && listRes.models.length > 0) {
        const chosen = populateModelSelect(listRes.models, cfg.model);
        writeGeminiConfig({ ...cfg, model: chosen, cachedModels: listRes.models });
        updateGeminiStatusUI();
      }
    }).catch(() => {});
  }
}

function buildSystemPrompt() {
  const name = state.companion.name || 'Hana';
  const personaMap = {
    cheerful: 'Neşeli, samimi, destekleyici ve enerjik bir arkadaş gibi konuş.',
    tsundere: 'Hafif tsundere bir anime asistanı gibi konuş (dışarıdan hafif sitemkâr ama içten içe çok destekleyici; ders anlatırken net ve anlaşılır ol).',
    sensei: 'Sakin, bilge, motive edici bir öğretmen (sensei) gibi dengeli ve net konuş.'
  };
  const personaDesc = personaMap[state.companion.personality] || personaMap.cheerful;

  const scheduleSummary = DAYS.map((dayName, idx) => {
    const list = state.schedule[idx];
    const items = list.length
      ? list.map(t => `${t.done ? '[BİTTİ] ' : ''}${t.title} (${t.duration}dk, ${t.category})`).join('; ')
      : 'Boş';
    return `${idx}=${dayName}: ${items}`;
  }).join('\n');

  const todayIdx = getTodayIndex();
  const todayStr = toLocalDateStr(new Date());
  const todayStudy = state.logs
    .filter(l => l.dateStr === todayStr)
    .reduce((sum, l) => sum + (Number(l.minutes) || 0), 0);

  return `Sen YKS'ye hazırlanan bir öğrencinin kişisel çalışma uygulamasındaki "${name}" adlı anime asistanısın.
Kişilik tonu: ${personaDesc}

GÖREVLERİN:
1) Öğrenciyle doğal, samimi Türkçe sohbet et.
2) YKS (TYT/AYT Matematik, Geometri, Fizik, Kimya, Biyoloji, Türkçe) sorularını ve konu mantıklarını sade, doğrudan ve anlaşılır anlat. Gereksiz uzatma yapma, retorik soru sorma.
3) Kullanıcı programda değişiklik, sayaç kontrolü veya tema değişikliği isterse JSON içindeki "actions" dizisine uygun aksiyonları ekle. İstemiyorsa "actions": [] bırak.

GÜNCEL BAĞLAM:
- Bugün: ${DAYS[todayIdx]} (day=${todayIdx})
- Bugünkü kayıtlı çalışma süresi: ${todayStudy} dk
- Haftalık Program:
${scheduleSummary}

SADECE GEÇERLİ BİR JSON NESNESİ DÖNDÜR (başka metin veya markdown kod bloğu ekleme):
{
  "reply": "Kullanıcıya vereceğin Türkçe cevap (satır sonu için \\n kullanabilirsin)",
  "mood": "normal | happy | excited | focus | shy | sleepy",
  "actions": []
}

KULLANABİLECEĞİN ACTION TİPLERİ:
- Görev ekle: {"type":"add_task","day":0,"title":"TYT Fizik","duration":45,"category":"Fen","note":""}
  (day: 0=Pazartesi ... 6=Pazar; category: "Rutin"|"Matematik"|"Fen"|"Deneme"|"Diğer")
- Görev sil: {"type":"delete_task","day":0,"title":"Fizik"}
- Görev taşı: {"type":"move_task","from_day":0,"to_day":2,"title":"Fizik"}
- Görev tamamla: {"type":"complete_task","day":0,"title":"Paragraf"}
- Zamanlayıcı başlat: {"type":"start_timer","minutes":40,"title":"Paragraf","category":"Rutin"}
- Kronometre başlat: {"type":"start_stopwatch","title":"Genel Çalışma"}
- Sayacı durdur: {"type":"stop_timer"}
- Tema değiştir: {"type":"set_theme","theme":"sakura|kyoto|matcha|lavanta|okyanus|lofi|siber|minimal"}`;
}

function buildGeminiContents(currentUserText) {
  const prior = state.chatHistory.slice(-13, -1);
  const contents = [];

  for (const m of prior) {
    const role = m.sender === 'user' ? 'user' : 'model';
    const txt = String(m.text || '').trim();
    if (!txt) continue;
    if (contents.length === 0 && role !== 'user') continue;
    if (contents.length > 0 && contents[contents.length - 1].role === role) {
      contents[contents.length - 1].parts[0].text += '\n' + txt;
    } else {
      contents.push({ role, parts: [{ text: txt }] });
    }
  }

  if (contents.length > 0 && contents[contents.length - 1].role === 'user') {
    contents[contents.length - 1].parts[0].text += '\n' + currentUserText;
  } else {
    contents.push({ role: 'user', parts: [{ text: currentUserText }] });
  }
  return contents;
}

function extractGeminiJson(rawText) {
  let cleaned = String(rawText || '').trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch (e) {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch (e2) {}
    }
    return { reply: cleaned, mood: 'normal', actions: [] };
  }
}

function executeGeminiActions(actions) {
  if (!Array.isArray(actions) || actions.length === 0) return;
  let scheduleChanged = false;

  for (const act of actions) {
    if (!act || !act.type) continue;

    if (act.type === 'add_task') {
      const dayIdx = Number.isInteger(act.day) && act.day >= 0 && act.day <= 6 ? act.day : selectedDayIndex;
      const title = String(act.title || '').trim();
      if (!title) continue;
      const duration = Math.max(5, Math.min(360, Number(act.duration) || 45));
      const cat = CAT_COLORS[act.category] ? act.category : detectCategory(trNorm(title));
      const note = String(act.note || 'Asistan ile eklendi').trim();
      state.schedule[dayIdx].push({ id: uid(), title, duration, category: cat, note, done: false });
      selectedDayIndex = dayIdx;
      scheduleChanged = true;
    } else if (act.type === 'delete_task') {
      const dayIdx = Number.isInteger(act.day) && act.day >= 0 && act.day <= 6 ? act.day : selectedDayIndex;
      const q = trNorm(act.title || '');
      const list = state.schedule[dayIdx];
      const idx = list.findIndex(t => matchTaskFuzzy(t.title, q));
      if (idx !== -1) {
        list.splice(idx, 1);
        selectedDayIndex = dayIdx;
        scheduleChanged = true;
      }
    } else if (act.type === 'move_task') {
      const fromIdx = Number.isInteger(act.from_day) && act.from_day >= 0 && act.from_day <= 6 ? act.from_day : selectedDayIndex;
      const toIdx = Number.isInteger(act.to_day) && act.to_day >= 0 && act.to_day <= 6 ? act.to_day : selectedDayIndex;
      const q = trNorm(act.title || '');
      const fromList = state.schedule[fromIdx];
      const idx = fromList.findIndex(t => matchTaskFuzzy(t.title, q));
      if (idx !== -1 && fromIdx !== toIdx) {
        const [moved] = fromList.splice(idx, 1);
        state.schedule[toIdx].push(moved);
        selectedDayIndex = toIdx;
        scheduleChanged = true;
      }
    } else if (act.type === 'complete_task') {
      const dayIdx = Number.isInteger(act.day) && act.day >= 0 && act.day <= 6 ? act.day : getTodayIndex();
      const q = trNorm(act.title || '');
      const list = state.schedule[dayIdx];
      const t = q ? list.find(x => matchTaskFuzzy(x.title, q)) : list.find(x => !x.done);
      if (t) {
        t.done = true;
        selectedDayIndex = dayIdx;
        scheduleChanged = true;
      }
    } else if (act.type === 'start_timer') {
      const mins = Math.max(1, Math.min(360, Number(act.minutes) || 40));
      stopClockInternal();
      setClockMode('countdown');
      setCountdownPreset(mins);
      if (act.title) document.getElementById('sessionTitleInput').value = String(act.title);
      if (act.category && CAT_COLORS[act.category]) document.getElementById('sessionCatInput').value = act.category;
      switchTab('focus');
      toggleClockRun();
    } else if (act.type === 'start_stopwatch') {
      stopClockInternal();
      setClockMode('stopwatch');
      if (act.title) document.getElementById('sessionTitleInput').value = String(act.title);
      switchTab('focus');
      toggleClockRun();
    } else if (act.type === 'stop_timer') {
      if (clock.running) toggleClockRun();
    } else if (act.type === 'set_theme') {
      const th = THEMES.find(t => t.id === act.theme);
      if (th) applyTheme(th.id);
    }
  }

  if (scheduleChanged) {
    saveState();
    renderProgram();
  }
}

function setChatLoadingUI(loading) {
  const box = document.getElementById('chatMessages');
  const inp = document.getElementById('chatInput');
  const existing = document.getElementById('aiTypingBubble');

  if (loading) {
    if (inp) inp.disabled = true;
    if (box && !existing) {
      const div = document.createElement('div');
      div.id = 'aiTypingBubble';
      div.className = 'msg msg-bot msg-typing';
      div.innerHTML = '<span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span>';
      box.appendChild(div);
      box.scrollTop = box.scrollHeight;
    }
    setCompanionMood('thinking', 0);
  } else {
    if (inp) { inp.disabled = false; inp.focus(); }
    if (existing) existing.remove();
  }
}

async function sendGeminiRequest(apiKey, modelId, userText) {
  const cleanModel = String(modelId || '').replace(/^models\//, '').trim();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cleanModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const body = {
    system_instruction: { parts: [{ text: buildSystemPrompt() }] },
    contents: buildGeminiContents(userText),
    generationConfig: {
      temperature: 0.7,
      responseMimeType: 'application/json'
    }
  };
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
}

async function askGeminiAssistant(userText) {
  let cfg = loadGeminiConfig();
  if (!cfg.enabled || !cfg.apiKey) return null;

  if (geminiBusy) {
    return 'Bir saniye, önceki mesajına cevap yazıyorum... 💭';
  }
  if (!navigator.onLine) {
    showToast('İnternet yok — çevrimdışı komut modu kullanıldı.');
    return null;
  }

  geminiBusy = true;
  setChatLoadingUI(true);

  try {
    if (!cfg.model) {
      const listRes = await fetchAvailableGeminiModels(cfg.apiKey);
      if (listRes.ok && listRes.models.length > 0) {
        const chosen = populateModelSelect(listRes.models, '');
        cfg = { ...cfg, model: chosen, cachedModels: listRes.models };
        writeGeminiConfig(cfg);
        updateGeminiStatusUI();
      }
    }

    let res = await sendGeminiRequest(cfg.apiKey, cfg.model, userText);

    if (res.status === 404) {
      const listRes = await fetchAvailableGeminiModels(cfg.apiKey);
      if (listRes.ok && listRes.models.length > 0) {
        const fallbackModel = listRes.models.find(m => m.id !== cfg.model)?.id || listRes.models[0].id;
        const chosen = populateModelSelect(listRes.models, fallbackModel);
        cfg = { ...cfg, model: chosen, cachedModels: listRes.models };
        writeGeminiConfig(cfg);
        updateGeminiStatusUI();
        res = await sendGeminiRequest(cfg.apiKey, cfg.model, userText);
      }
    }

    if (!res.ok) {
      let errMsg = '';
      try {
        const errJson = await res.json();
        errMsg = errJson?.error?.message || '';
      } catch (e) {}

      if (res.status === 400 || res.status === 403) {
        return `⚠️ API anahtarında veya istekte sorun var (${res.status}). Ayarlardan anahtarını kontrol eder misin?${errMsg ? '\nDetay: ' + errMsg : ''}`;
      }
      if (res.status === 404) {
        return `⚠️ Seçili model (${cfg.model}) bulunamadı.${errMsg ? '\nDetay: ' + errMsg : ''}\nAyarlardan "Bağlantıyı Test Et" butonuna basıp güncel model listesini çekebilirsin.`;
      }
      if (res.status === 429) {
        return '⏳ Ücretsiz kullanım hız sınırına ulaştık. 20–30 saniye bekleyip tekrar yazabilir veya Ayarlardan Flash-Lite modelini seçebilirsin.';
      }
      return `⚠️ Gemini yanıt veremedi (Hata ${res.status}).${errMsg ? '\nDetay: ' + errMsg : ''}`;
    }

    const data = await res.json();
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const textPart = parts.find(p => !p.thought && typeof p.text === 'string') || parts.find(p => typeof p.text === 'string');
    if (!textPart || !textPart.text) {
      return 'Yanıt boş döndü, tekrar deneyebilir misin? 😅';
    }

    const parsed = extractGeminiJson(textPart.text);
    executeGeminiActions(parsed.actions);

    const validMoods = ['normal', 'happy', 'excited', 'focus', 'shy', 'sleepy'];
    const nextMood = validMoods.includes(parsed.mood) ? parsed.mood : 'happy';
    setCompanionMood(nextMood, 4500);

    return String(parsed.reply || 'İşlemi yaptım! ✨').trim();
  } catch (err) {
    showToast('Bağlantı kurulamadı — çevrimdışı komut modu devrede.');
    setCompanionMood('normal', 2000);
    return null;
  } finally {
    geminiBusy = false;
    setChatLoadingUI(false);
  }
}

async function testGeminiConnection() {
  const keyEl = document.getElementById('geminiApiKeyInput');
  const apiKey = keyEl ? keyEl.value.trim() : loadGeminiConfig().apiKey;
  if (!apiKey) {
    showToast('Önce Google AI Studio API anahtarını yapıştır.');
    return;
  }

  showToast('Anahtarın için aktif modeller çekiliyor...');
  try {
    const listRes = await fetchAvailableGeminiModels(apiKey);
    if (!listRes.ok) {
      showToast(`Model listesi alınamadı (${listRes.status || 'Hata'}): ${listRes.error}`);
      return;
    }
    if (listRes.models.length === 0) {
      showToast('Bu API anahtarına açık sohbet modeli bulunamadı.');
      return;
    }

    const prev = loadGeminiConfig();
    const currentVal = document.getElementById('geminiModelSelect')?.value || prev.model;
    const chosenModel = populateModelSelect(listRes.models, currentVal);

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(chosenModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: 'Sadece "OK" yaz.' }] }]
      })
    });

    if (res.ok) {
      document.getElementById('geminiEnabledToggle').checked = true;
      writeGeminiConfig({ apiKey, model: chosenModel, enabled: true, cachedModels: listRes.models });
      updateGeminiStatusUI();
      showToast(`Bağlantı başarılı! ${listRes.models.length} aktif model yüklendi (${chosenModel}) 🎉`);
      reactCompanion('excited', `Yaşasın! ${chosenModel} ile bağlandım, artık her şeyi konuşabiliriz ✨`);
    } else {
      const err = await res.json().catch(() => ({}));
      writeGeminiConfig({ apiKey, model: chosenModel, enabled: false, cachedModels: listRes.models });
      updateGeminiStatusUI();
      showToast(`Hata ${res.status} (${chosenModel}): ${err?.error?.message || 'Başka bir model seçip tekrar test et.'}`);
    }
  } catch (e) {
    showToast('Ağ hatası: İnternet bağlantını kontrol et.');
  }
}

initGeminiUI();
// === [BITIS: GEMINI_MODULU] ===
