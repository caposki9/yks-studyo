// =========================================================
// MODUL: gemini.js — Gemini AI (Canlı Akış + Soru Fotoğrafı + Oto Kategorileme)
// Unity karşılığı: AIService
// =========================================================

// === [BASLA: GEMINI_MODULU] ===
const GEMINI_STORAGE_KEY = 'yks_studyo_gemini_cfg_v1';
let geminiBusy = false;

function loadGeminiConfig() {
  try {
    const raw = localStorage.getItem(GEMINI_STORAGE_KEY);
    if (!raw) return { apiKey: '', model: '', thinking: 'off', enabled: false, cachedModels: [] };
    const p = JSON.parse(raw);
    return {
      apiKey: String(p.apiKey || '').trim(),
      model: String(p.model || '').replace(/^models\//, '').trim(),
      thinking: ['off', 'low', 'medium', 'high'].includes(p.thinking) ? p.thinking : 'off',
      enabled: !!p.enabled,
      cachedModels: Array.isArray(p.cachedModels) ? p.cachedModels : []
    };
  } catch (e) {
    return { apiKey: '', model: '', thinking: 'off', enabled: false, cachedModels: [] };
  }
}

function writeGeminiConfig(cfg) {
  localStorage.setItem(GEMINI_STORAGE_KEY, JSON.stringify({
    apiKey: String(cfg.apiKey || '').trim(),
    model: String(cfg.model || '').replace(/^models\//, '').trim(),
    thinking: ['off', 'low', 'medium', 'high'].includes(cfg.thinking) ? cfg.thinking : 'off',
    enabled: !!cfg.enabled,
    cachedModels: Array.isArray(cfg.cachedModels) ? cfg.cachedModels : []
  }));
}

function getModelVersionNum(id) {
  const m = String(id || '').match(/gemini-(\d+(?:\.\d+)?)/i);
  return m ? parseFloat(m[1]) : 0;
}

function curateGeminiModels(rawList) {
  if (!Array.isArray(rawList) || rawList.length === 0) return [];
  let clean = rawList.filter(m => !/(customtools|latest|-00\d|-exp)/i.test(m.id));
  if (clean.length === 0) clean = [...rawList];

  const stableIds = new Set(clean.filter(m => !/-preview$/i.test(m.id)).map(m => m.id));
  clean = clean.filter(m => !(/-preview$/i.test(m.id) && stableIds.has(m.id.replace(/-preview$/i, ''))));

  const byVerDesc = (a, b) => getModelVersionNum(b.id) - getModelVersionNum(a.id) || b.id.localeCompare(a.id);

  const flashes = clean.filter(m => /flash/i.test(m.id) && !/lite/i.test(m.id)).sort(byVerDesc);
  const lites = clean.filter(m => /lite/i.test(m.id)).sort(byVerDesc);
  const pros = clean.filter(m => /\bpro\b|-pro/i.test(m.id)).sort(byVerDesc);
  const special = clean.filter(m => !flashes.includes(m) && !lites.includes(m) && !pros.includes(m)).sort(byVerDesc);

  const picked = [];
  const seen = new Set();
  const take = (arr, maxCount) => {
    let n = 0;
    for (const item of arr) {
      if (!seen.has(item.id) && n < maxCount) {
        picked.push(item);
        seen.add(item.id);
        n++;
      }
    }
  };

  take(flashes, 1);
  take(lites, 1);
  take(pros, 1);
  take(special, 2);
  take(flashes, 2);

  return picked.slice(0, 6);
}

function populateModelSelects(models, preferredModel = '') {
  const curated = curateGeminiModels(models);
  const list = curated.length > 0 ? curated : models;
  if (!Array.isArray(list) || list.length === 0) return '';

  const cleanPref = String(preferredModel || '').replace(/^models\//, '').trim();
  const chosen = list.some(m => m.id === cleanPref) ? cleanPref : list[0].id;

  const settingsSel = document.getElementById('geminiModelSelect');
  const chatSel = document.getElementById('chatModelSelect');

  [settingsSel, chatSel].forEach(sel => {
    if (!sel) return;
    sel.innerHTML = '';
    for (const m of list) {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = m.shortLabel || m.label || m.id;
      sel.appendChild(opt);
    }
    sel.value = chosen;
  });

  return chosen;
}

async function fetchAvailableGeminiModels(apiKey) {
  const key = String(apiKey || '').trim();
  if (!key) return { ok: false, error: 'API anahtarı boş.' };

  const url = `https://generativelanguage.googleapis.com/v1beta/models?pageSize=100&key=${encodeURIComponent(key)}`;
  const res = await fetch(url);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    return { ok: false, status: res.status, error: err?.error?.message || `HTTP ${res.status}` };
  }

  const data = await res.json();
  const rawModels = Array.isArray(data.models) ? data.models : [];

  const canGenerate = rawModels
    .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
    .map(m => {
      const id = String(m.name || '').replace(/^models\//, '').trim();
      const disp = String(m.displayName || id).replace(/\s+Preview$/i, ' (Preview)').trim();
      return { id, shortLabel: disp, label: disp };
    })
    .filter(m => m.id);

  const excludeRe = /(embedding|tts|imagen|veo|lyria|aqa|robotics|computer-use|native-audio|live|transcribe|deep-research|image-generation|-image$|-image-)/i;
  let chatModels = canGenerate.filter(m => /gemini/i.test(m.id) && !excludeRe.test(m.id));
  if (chatModels.length === 0) chatModels = canGenerate.filter(m => /gemini/i.test(m.id));
  if (chatModels.length === 0) chatModels = canGenerate;

  return { ok: true, models: curateGeminiModels(chatModels) };
}

function onChatModelChange(modelId) {
  const cfg = loadGeminiConfig();
  const clean = String(modelId || '').replace(/^models\//, '').trim();
  if (!clean) return;
  writeGeminiConfig({ ...cfg, model: clean });
  const settingsSel = document.getElementById('geminiModelSelect');
  if (settingsSel) settingsSel.value = clean;
  updateGeminiStatusUI();
  showToast(`Model değişti: ${clean} ✨`);
}

function onThinkingChange(level) {
  const cfg = loadGeminiConfig();
  const safe = ['off', 'low', 'medium', 'high'].includes(level) ? level : 'off';
  writeGeminiConfig({ ...cfg, thinking: safe });
  const names = { off: '⚡ Hızlı (Düşünmesiz)', low: '💡 Düşük Düşünme', medium: '🧠 Orta Düşünme', high: '🔬 Derin Düşünme' };
  showToast(`Mod: ${names[safe]}`);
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
        model = populateModelSelects(cachedModels, model);
      }
    } catch (e) { }
  } else if (cachedModels.length > 0) {
    model = populateModelSelects(cachedModels, model);
  }

  writeGeminiConfig({ ...prev, apiKey, model, enabled, cachedModels });
  updateGeminiStatusUI();
  if (showFeedback) {
    showToast(apiKey ? `Gemini kaydedildi (${model || 'hazır'}) ✨` : 'API anahtarı boş bırakıldı.');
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
  const aiBar = document.getElementById('chatAiBar');
  const thinkSel = document.getElementById('chatThinkingSelect');
  const active = cfg.enabled && !!cfg.apiKey;

  if (aiBar) aiBar.classList.toggle('visible', active);
  if (thinkSel) thinkSel.value = cfg.thinking || 'off';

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
      ? '✨ Gemini AI Bağlı • Sohbet, Soru & Program'
      : 'Çalışma Arkadaşın & Çevrimdışı Bot';
  }
}

function initGeminiUI() {
  const cfg = loadGeminiConfig();
  const keyEl = document.getElementById('geminiApiKeyInput');
  const enEl = document.getElementById('geminiEnabledToggle');

  if (keyEl) keyEl.value = cfg.apiKey;
  if (enEl) enEl.checked = cfg.enabled;

  if (cfg.cachedModels.length > 0) {
    const chosen = populateModelSelects(cfg.cachedModels, cfg.model);
    if (chosen && chosen !== cfg.model) {
      writeGeminiConfig({ ...cfg, model: chosen });
    }
  }
  updateGeminiStatusUI();

  if (cfg.apiKey && (cfg.cachedModels.length === 0 || cfg.cachedModels.length > 6) && navigator.onLine) {
    fetchAvailableGeminiModels(cfg.apiKey).then(listRes => {
      if (listRes.ok && listRes.models.length > 0) {
        const chosen = populateModelSelects(listRes.models, cfg.model);
        writeGeminiConfig({ ...loadGeminiConfig(), model: chosen, cachedModels: listRes.models });
        updateGeminiStatusUI();
      }
    }).catch(() => { });
  }
}

function buildSystemPrompt(hasImage = false) {
  const name = state.companion.name || 'Hana';
  const personaMap = {
    cheerful: 'Neşeli, samimi ve destekleyici bir arkadaş gibi konuş.',
    tsundere: 'Hafif tsundere bir anime asistanı gibi konuş (hafif sitemkâr ama içten içe destekleyici; ders anlatırken net ol).',
    sensei: 'Sakin, bilge ve net bir sensei gibi konuş.'
  };
  const personaDesc = personaMap[state.companion.personality] || personaMap.cheerful;

  const scheduleSummary = DAYS.map((dayName, idx) => {
    const list = state.schedule[idx];
    const items = list.length
      ? list.map(t => `${t.done ? '[OK]' : ''}${t.title}(${t.duration}dk)`).join(', ')
      : 'Boş';
    return `${idx}=${dayName}: ${items}`;
  }).join('\n');

  const todayIdx = getTodayIndex();
  const todayStr = toLocalDateStr(new Date());

  const todayStudy = state.logs
    .filter(l => l.dateStr === todayStr)
    .reduce((sum, l) => sum + (Number(l.minutes) || 0), 0);

  const weakInfo = typeof getWeakTopicsPromptSummary === 'function' ? getWeakTopicsPromptSummary() : '';
  const currInfo = typeof getCurriculumPromptSummary === 'function' ? getCurriculumPromptSummary() : '';



  const imageExtra = hasImage
    ? `\nFOTOĞRAF ANALİZİ:
- Kullanıcı sana bir fotoğraf gönderdi. Önce fotoğrafın ne olduğunu anla:
  1) Eğer bu bir YKS/ders sorusu, test veya çözüm gerektiren bir ders görseliyse: soruyu dikkatle oku, adım adım ve sade Türkçe ile çöz; sondaki [[CMD:...]] içine "question_meta" ekle:
     "question_meta":{"exam":"TYT|AYT","subject":"Matematik|Geometri|Fizik|Kimya|Biyoloji|Türkçe|Diğer","topic":"Kısa Konu Adı","difficulty":"Kolay|Orta|Zor","correct_answer":"A|B|C|D|E|","summary":"1 cümlelik kritik çözüm püf noktası"}
     Kullanıcı "hata defterine kaydet / ekle" dediyse actions içine {"type":"save_mistake"} ekle.
  2) Eğer bu bir ders sorusu DEĞİLSE (kendi karakter resmin, çalışma masası, sohbet görseli, ekran görüntüsü, gündelik bir fotoğraf vb.): görsel hakkında tamamen doğal, samimi sohbet et ve "question_meta" EKLEME.`
    : '';


  return `Sen YKS öğrencisinin uygulamasındaki "${name}" adlı anime asistanısın.
Ton: ${personaDesc}
Kurallar:
- Doğal Türkçe yaz. YKS sorularını/konularını net, sade ve doğrudan anlat; retorik soru sorma.
- Cevabını normal metin olarak yaz (JSON içine sarma).
- Yalnızca cevabın EN SONUNA tek satır olarak gizli durum/komut etiketi ekle:
  [[CMD:{"mood":"happy","actions":[]}]]
- Geçerli mood: "normal","happy","excited","focus","shy","sleepy".
- Kullanıcı program/sayaç/tema değişikliği istemediyse actions boş [] kalsın.${imageExtra}

Güncel Bağlam:
Bugün: ${DAYS[todayIdx]} (day=${todayIdx}), Bugünkü çalışma: ${todayStudy} dk
Program:
${scheduleSummary}
${weakInfo ? '\nDeneme & Konu Eksik Analizi:\n' + weakInfo : ''}
${currInfo ? '\nMüfredat & Kaynak Durumu:\n' + currInfo : ''}



Kullanabileceğin action türleri (day: 0=Pzt..6=Paz; category: Rutin|Matematik|Fen|Deneme|Diğer):
- {"type":"add_task","day":0,"title":"Fizik","duration":45,"category":"Fen","note":""}
- {"type":"delete_task","day":0,"title":"Fizik"}
- {"type":"move_task","from_day":0,"to_day":2,"title":"Fizik"}
- {"type":"complete_task","day":0,"title":"Paragraf"}
- {"type":"start_timer","minutes":40,"title":"Paragraf","category":"Rutin"}
- {"type":"start_stopwatch","title":"Çalışma"}
- {"type":"stop_timer"}
- {"type":"set_theme","theme":"sakura|kyoto|matcha|lavanta|okyanus|lofi|siber|minimal"}
- {"type":"save_mistake"}`;
  - { "type": "curr_add_resource", "subject": "TYT Matematik", "resource": "345 TYT Mat", "topic": "" }
    - { "type": "curr_remove_resource", "subject": "TYT Matematik", "resource": "1. Kaynak", "topic": "" }
    - { "type": "curr_toggle_resource", "subject": "TYT Matematik", "topic": "Üslü Sayılar", "resource": "345 TYT Mat", "done": true }
    - { "type": "curr_set_importance", "subject": "TYT Matematik", "topic": "Problemler", "importance": "critical", "osymFreq": "Yılda 10-12 soru" }
    - { "type": "curr_log_stats", "subject": "TYT Matematik", "topic": "Köklü Sayılar", "correct": 18, "wrong": 2, "mode": "add" }
    - { "type": "curr_add_topic", "subject": "TYT Matematik", "topic": "Yeni Konu", "importance": "high", "osymFreq": "" }
    - { "type": "curr_delete_topic", "subject": "TYT Matematik", "topic": "Konu Adı" }

}

function buildGeminiContents(currentUserText, imagePayload = null) {
  const prior = state.chatHistory.slice(-9, -1);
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

  const currentParts = [];
  if (imagePayload && imagePayload.fullDataUrl) {
    const base64Data = imagePayload.fullDataUrl.split(',')[1] || '';
    if (base64Data) {
      currentParts.push({
        inline_data: {
          mime_type: imagePayload.mimeType || 'image/jpeg',
          data: base64Data
        }
      });
    }
  }
  currentParts.push({ text: currentUserText });

  if (contents.length > 0 && contents[contents.length - 1].role === 'user') {
    contents[contents.length - 1].parts.push(...currentParts);
  } else {
    contents.push({ role: 'user', parts: currentParts });
  }
  return contents;
}

function buildThinkingConfig(modelId, level) {
  const id = String(modelId || '').toLowerCase();
  const ver = getModelVersionNum(id);
  const isPro = id.includes('pro');

  if (ver >= 3) {
    if (level === 'off') return { thinkingLevel: isPro ? 'low' : 'minimal' };
    if (level === 'low') return { thinkingLevel: 'low' };
    if (level === 'medium') return { thinkingLevel: isPro ? 'high' : 'medium' };
    return { thinkingLevel: 'high' };
  }
  if (ver >= 2.5) {
    if (level === 'off') return { thinkingBudget: isPro ? 128 : 0 };
    if (level === 'low') return { thinkingBudget: 1024 };
    if (level === 'medium') return { thinkingBudget: 4096 };
    return { thinkingBudget: 10240 };
  }
  return null;
}

function splitVisibleAndCmd(fullText) {
  const text = String(fullText || '');
  const idx = text.indexOf('[[CMD:');
  if (idx !== -1) {
    const visible = text.slice(0, idx).trimEnd();
    const rest = text.slice(idx + 6);
    const endIdx = rest.lastIndexOf(']]');
    const cmdRaw = (endIdx !== -1 ? rest.slice(0, endIdx) : rest).trim();
    let cmd = null;
    try {
      cmd = JSON.parse(cmdRaw);
    } catch (e) {
      const fb = cmdRaw.indexOf('{');
      const lb = cmdRaw.lastIndexOf('}');
      if (fb !== -1 && lb > fb) {
        try { cmd = JSON.parse(cmdRaw.slice(fb, lb + 1)); } catch (e2) { }
      }
    }
    return { visible, cmd };
  }
  const visible = text.replace(/\[(?:\[(?:C(?:M(?:D(?::[\s\S]*)?)?)?)?)?$/, '');
  return { visible, cmd: null };
}

async function executeGeminiActions(actions, context = {}) {
  if (!Array.isArray(actions) || actions.length === 0) return { autoSaved: false };
  let scheduleChanged = false;
  let autoSaved = false;

  for (const act of actions) {
    if (!act || !act.type) continue;
    if (act.type.startsWith('curr_') && typeof executeCurriculumAction === 'function') {
      executeCurriculumAction(act);
      continue;
    }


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
    } else if (act.type === 'save_mistake') {
      if (typeof saveMistakeEntry === 'function') {
        const qm = context.questionMeta || act;
        const ok = await saveMistakeEntry({
          exam: qm.exam || 'TYT',
          subject: qm.subject || 'Matematik',
          topic: qm.topic || 'Genel',
          difficulty: qm.difficulty || 'Orta',
          summary: qm.summary || '',
          solution: context.replyText || '',
          correctAnswer: qm.correct_answer || qm.correctAnswer || '',
          imageDataUrl: context.imageDataUrl || ''
        });
        if (ok) autoSaved = true;
      }
    }
  }

  if (scheduleChanged) {
    saveState();
    renderProgram();
  }
  return { autoSaved };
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
    const streamEl = document.getElementById('aiStreamBubble');
    if (streamEl) streamEl.remove();
  }
}

function updateLiveStreamBubble(visibleText) {
  const box = document.getElementById('chatMessages');
  if (!box || !visibleText.trim()) return;
  const typing = document.getElementById('aiTypingBubble');
  if (typing) typing.remove();

  let bubble = document.getElementById('aiStreamBubble');
  if (!bubble) {
    bubble = document.createElement('div');
    bubble.id = 'aiStreamBubble';
    bubble.className = 'msg msg-bot';
    box.appendChild(bubble);
  }
  bubble.textContent = visibleText;
  box.scrollTop = box.scrollHeight;
}

async function openGeminiStream(apiKey, modelId, userText, thinkingLevel, useThinking, imagePayload = null) {
  const cleanModel = String(modelId || '').replace(/^models\//, '').trim();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cleanModel)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`;

  const generationConfig = { temperature: imagePayload ? 0.4 : 0.7 };
  if (useThinking) {
    const tc = buildThinkingConfig(cleanModel, thinkingLevel);
    if (tc) generationConfig.thinkingConfig = tc;
  }

  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: buildSystemPrompt(!!imagePayload) }] },
      contents: buildGeminiContents(userText, imagePayload),
      generationConfig
    })
  });
}

async function readGeminiSSE(res) {
  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() || '';

    for (const line of lines) {
      if (!line.startsWith('data:')) continue;
      const jsonStr = line.slice(5).trim();
      if (!jsonStr || jsonStr === '[DONE]') continue;
      try {
        const chunk = JSON.parse(jsonStr);
        const parts = chunk?.candidates?.[0]?.content?.parts || [];
        for (const p of parts) {
          if (!p.thought && typeof p.text === 'string' && p.text) {
            fullText += p.text;
            const { visible } = splitVisibleAndCmd(fullText);
            updateLiveStreamBubble(visible);
          }
        }
      } catch (e) { }
    }
  }
  return fullText;
}

async function askGeminiAssistant(userText, imagePayload = null) {
  let cfg = loadGeminiConfig();
  if (!cfg.enabled || !cfg.apiKey) return null;

  if (geminiBusy) return 'Bir saniye, önceki mesajına cevap yazıyorum... 💭';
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
        const chosen = populateModelSelects(listRes.models, '');
        cfg = { ...cfg, model: chosen, cachedModels: listRes.models };
        writeGeminiConfig(cfg);
        updateGeminiStatusUI();
      }
    }

    let res = await openGeminiStream(cfg.apiKey, cfg.model, userText, cfg.thinking, true, imagePayload);

    if (res.status === 400) {
      const errCopy = await res.clone().text().catch(() => '');
      if (/thinking|budget|level/i.test(errCopy)) {
        res = await openGeminiStream(cfg.apiKey, cfg.model, userText, cfg.thinking, false, imagePayload);
      }
    }

    if (res.status === 404) {
      const listRes = await fetchAvailableGeminiModels(cfg.apiKey);
      if (listRes.ok && listRes.models.length > 0) {
        const fallbackModel = listRes.models.find(m => m.id !== cfg.model)?.id || listRes.models[0].id;
        const chosen = populateModelSelects(listRes.models, fallbackModel);
        cfg = { ...cfg, model: chosen, cachedModels: listRes.models };
        writeGeminiConfig(cfg);
        updateGeminiStatusUI();
        res = await openGeminiStream(cfg.apiKey, cfg.model, userText, cfg.thinking, true, imagePayload);
      }
    }

    if (res.status === 503 || res.status === 429) {
      const alts = (await getGeminiFallbackCandidates(cfg.model)).filter(m => m !== cfg.model);
      for (const altModel of alts) {
        showToast(`⚡ ${cfg.model} yoğun, tek seferlik ${altModel} deneniyor...`);
        let retryRes = await openGeminiStream(cfg.apiKey, altModel, userText, cfg.thinking, true, imagePayload);
        if (retryRes.status === 400) {
          retryRes = await openGeminiStream(cfg.apiKey, altModel, userText, cfg.thinking, false, imagePayload);
        }
        if (retryRes.ok) {
          res = retryRes;
          break;
        }
      }
    }

    if (!res.ok) {
      let errMsg = '';
      try { errMsg = (await res.json())?.error?.message || ''; } catch (e) { }

      if (res.status === 400 || res.status === 403) {
        return `⚠️ İstek veya API anahtarı hatası (${res.status}).${errMsg ? '\nDetay: ' + errMsg : ''}`;
      }
      if (res.status === 404) {
        return `⚠️ Model (${cfg.model}) bulunamadı. Sohbet altındaki kutudan başka bir model seçebilirsin.`;
      }
      if (res.status === 429) {
        return '⏳ Ücretsiz kullanım hız sınırına ulaştık. 20 saniye bekleyebilir veya sohbet altından Flash-Lite modeline geçebilirsin.';
      }
      return `⚠️ Gemini yanıt veremedi (Hata ${res.status}).${errMsg ? '\nDetay: ' + errMsg : ''}`;
    }

    const rawFull = await readGeminiSSE(res);
    const { visible, cmd } = splitVisibleAndCmd(rawFull);
    const replyText = visible.trim() || 'İşlemi tamamladım! ✨';

    const questionMeta = (cmd && cmd.question_meta && typeof cmd.question_meta === 'object' && cmd.question_meta.subject)
      ? cmd.question_meta
      : null;
    let autoSaved = false;
    if (cmd && Array.isArray(cmd.actions)) {
      const actRes = await executeGeminiActions(cmd.actions, {
        questionMeta,
        replyText,
        imageDataUrl: imagePayload ? imagePayload.fullDataUrl : ''
      });
      autoSaved = !!actRes.autoSaved;
    }

    const validMoods = ['normal', 'happy', 'excited', 'focus', 'shy', 'sleepy'];
    const nextMood = cmd && validMoods.includes(cmd.mood) ? cmd.mood : 'happy';
    setCompanionMood(nextMood, 4500);

    return { text: replyText, questionMeta, autoSaved };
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

  showToast('En iyi aktif modeller seçiliyor...');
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
    const chosenModel = populateModelSelects(listRes.models, currentVal);

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(chosenModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Sadece OK yaz.' }] }] })
    });

    if (res.ok) {
      document.getElementById('geminiEnabledToggle').checked = true;
      writeGeminiConfig({ ...prev, apiKey, model: chosenModel, enabled: true, cachedModels: listRes.models });
      updateGeminiStatusUI();
      showToast(`Bağlandı! En iyi ${listRes.models.length} model sohbete eklendi (${chosenModel}) 🎉`);
      reactCompanion('excited', 'Bağlandım! Artık sohbetin altından model ve düşünme hızını değiştirebilir, soru fotoğrafı atabilirsin ✨');
    } else {
      const err = await res.json().catch(() => ({}));
      writeGeminiConfig({ ...prev, apiKey, model: chosenModel, enabled: false, cachedModels: listRes.models });
      updateGeminiStatusUI();
      showToast(`Hata ${res.status} (${chosenModel}): ${err?.error?.message || 'Diğer modeli seçip dene.'}`);
    }
  } catch (e) {
    showToast('Ağ hatası: İnternet bağlantını kontrol et.');
  }
}
// === [BASLA: GEMINI_AUTO_FALLBACK] ===
async function getGeminiFallbackCandidates(preferredModel = '') {
  const cfg = loadGeminiConfig();
  const clean = s => String(s || '').replace(/^models\//, '').trim();
  const list = [];
  const pushUnique = id => {
    const c = clean(id);
    if (c && !list.includes(c)) list.push(c);
  };

  if (preferredModel && preferredModel !== 'AUTO') pushUnique(preferredModel);
  pushUnique(cfg.model);

  let cached = Array.isArray(cfg.cachedModels) ? cfg.cachedModels : [];
  if (cached.length === 0 && cfg.apiKey && typeof fetchAvailableGeminiModels === 'function') {
    try {
      const lr = await fetchAvailableGeminiModels(cfg.apiKey);
      if (lr.ok && lr.models.length > 0) {
        cached = lr.models;
        writeGeminiConfig({ ...cfg, cachedModels: cached, model: cfg.model || cached[0].id });
      }
    } catch (e) { }
  }
  for (const m of cached) pushUnique(m.id);
  return list.slice(0, 5);
}

function isRetryableGeminiError(status, errMsg = '') {
  if (status === 503 || status === 429 || status === 404 || status === 500) return true;
  return /high demand|overloaded|unavailable|rate limit|quota|resource exhausted|try again/i.test(String(errMsg || ''));
}

async function geminiGenerateJsonWithFallback(parts, opts = {}) {
  const cfg = loadGeminiConfig();
  if (!cfg || !cfg.apiKey) {
    throw new Error('Temalar & Ayarlar sekmesinden Gemini API anahtarını aktif etmelisin.');
  }
  const candidates = await getGeminiFallbackCandidates(opts.preferredModel || '');
  if (candidates.length === 0) {
    throw new Error('Aktif Gemini modeli bulunamadı. Ayarlardan bağlantıyı test et.');
  }

  let lastError = 'Gemini yanıt veremedi.';
  for (let i = 0; i < candidates.length; i++) {
    const modelId = candidates[i];
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: opts.temperature ?? 0.1,
          responseMimeType: 'application/json'
        }
      })
    });

    if (res.ok) {
      const data = await res.json();
      const outParts = data?.candidates?.[0]?.content?.parts || [];
      const txtPart = outParts.find(p => !p.thought && typeof p.text === 'string') || outParts.find(p => typeof p.text === 'string');
      if (txtPart && txtPart.text) {
        return { text: txtPart.text, modelUsed: modelId, switched: i > 0 };
      }
      lastError = 'Boş yanıt döndü.';
      continue;
    }

    const errJson = await res.json().catch(() => ({}));
    const errMsg = errJson?.error?.message || `HTTP ${res.status}`;
    lastError = `${modelId}: ${errMsg}`;

    if (isRetryableGeminiError(res.status, errMsg) && i < candidates.length - 1) {
      const nextModel = candidates[i + 1];
      if (typeof opts.onFallback === 'function') opts.onFallback(modelId, nextModel, res.status);
      continue;
    }
    throw new Error(errMsg);
  }
  throw new Error(lastError);
}
// === [BITIS: GEMINI_AUTO_FALLBACK] ===

// === [BASLA: AI_SORU_COZUCU] ===
async function solveQuestionWithGemini(q, onStatus = null) {
  if (!q) throw new Error('Soru bulunamadı.');
  const parts = [];
  if (q.imageDataUrl && String(q.imageDataUrl).includes(',')) {
    const b64 = String(q.imageDataUrl).split(',')[1];
    if (b64) {
      parts.push({ inline_data: { mime_type: 'image/jpeg', data: b64 } });
    }
  }

  const contextInfo = `${q.exam || 'TYT'} ${q.subject || 'Genel'} — ${q.topic || 'Konu'}`;
  const fallbackText = !parts.length ? `\nSoru metni/notu: ${q.summary || q.note || ''}` : '';

  parts.push({
    text: `Sen deneyimli bir YKS (${contextInfo}) öğretmenisin.
Bu soruyu dikkatle incele ve öğrencinin tek okuyuşta anlayacağı şekilde adım adım, net ve doğru Türkçe ile çöz.${fallbackText}

Kurallar:
- Çözümü kısa, anlaşılır adımlarla yaz (gereksiz uzatma yapma, retorik soru sorma).
- "summary" alanına öğrencinin bu soruda aklında tutması gereken 1 cümlelik gerçek püf noktasını yaz (kitap adı veya sayfa numarası yazma).
- "correctAnswer" alanına sorunun doğru şıkkını sadece tek harf olarak ("A", "B", "C", "D" veya "E") yaz; şık yoksa "" bırak.

SADECE geçerli JSON döndür:
{"solution":"1) ...\\n2) ...\\nDoğru cevap: C","summary":"Tek cümlelik çözüm püf noktası","correctAnswer":"C"}`
  });

  if (typeof onStatus === 'function') onStatus('🤖 AI soruyu inceliyor ve çözüyor...');

  const aiRes = await geminiGenerateJsonWithFallback(parts, {
    temperature: 0.2,
    onFallback: (fromM, toM) => {
      if (typeof onStatus === 'function') onStatus(`⚡ ${fromM} yoğun — ${toM} ile çözülüyor...`);
    }
  });

  let cleaned = String(aiRes.text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  const fb = cleaned.indexOf('{');
  const lb = cleaned.lastIndexOf('}');
  if (fb !== -1 && lb > fb) cleaned = cleaned.slice(fb, lb + 1);

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (e) {
    parsed = { solution: aiRes.text.trim(), summary: '', correctAnswer: '' };
  }

  const solution = String(parsed.solution || aiRes.text || '').trim();
  const summary = String(parsed.summary || '').trim();
  let ans = String(parsed.correctAnswer || '').toUpperCase().trim();
  if (!/^[A-E]$/.test(ans) && typeof extractAnswerKeyFromText === 'function') {
    ans = extractAnswerKeyFromText(solution);
  }
  if (!/^[A-E]$/.test(ans)) ans = '';

  q.solution = solution;
  if (summary) q.summary = summary;
  if (ans) q.correctAnswer = ans;

  if (typeof ensureMistakesLoaded === 'function' && typeof dbPutMistake === 'function') {
    await ensureMistakesLoaded();
    const mRec = mistakesCache.find(x => x.id === q.id);
    if (mRec) {
      mRec.solution = solution;
      if (summary) mRec.summary = summary;
      if (ans) mRec.correctAnswer = ans;
      await dbPutMistake(mRec);
    }
  }

  if (q.source === 'pdf' && typeof pdfDbGet === 'function' && typeof pdfDbPut === 'function') {
    try {
      const cRec = await pdfDbGet(PDF_STORE_CROPS, q.id);
      if (cRec) {
        cRec.solution = solution;
        if (summary) cRec.summary = summary;
        if (ans) cRec.correctAnswer = ans;
        await pdfDbPut(PDF_STORE_CROPS, cRec);
      }
    } catch (e) { }
  }

  return { solution, summary, correctAnswer: ans, modelUsed: aiRes.modelUsed };
}
// === [BITIS: AI_SORU_COZUCU] ===


initGeminiUI();
// === [BITIS: GEMINI_MODULU] ===
