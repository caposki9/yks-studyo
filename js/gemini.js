// =========================================================
// MODUL: gemini.js — Gemini AI (Canlı Akış + Oto-Yedek + Soru Çözücü + Süper Asistan)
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
  const lites   = clean.filter(m => /lite/i.test(m.id)).sort(byVerDesc);
  const pros    = clean.filter(m => /\bpro\b|-pro/i.test(m.id)).sort(byVerDesc);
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
  const prSel = document.getElementById('prModelSelect');

  [settingsSel, chatSel, prSel].forEach(sel => {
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
  ['geminiModelSelect', 'chatModelSelect', 'prModelSelect'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = clean;
  });
  updateGeminiStatusUI();
  showToast(`Model değişti: ${clean} ✨`);
}

function onThinkingChange(level) {
  const cfg = loadGeminiConfig();
  const safe = ['off', 'low', 'medium', 'high'].includes(level) ? level : 'off';
  writeGeminiConfig({ ...cfg, thinking: safe });
  ['chatThinkingSelect', 'prThinkingSelect'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = safe;
  });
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
    } catch (e) {}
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
  const prThinkSel = document.getElementById('prThinkingSelect');
  const active = cfg.enabled && !!cfg.apiKey;

  if (aiBar) aiBar.classList.toggle('visible', active);
  if (thinkSel) thinkSel.value = cfg.thinking || 'off';
  if (prThinkSel) prThinkSel.value = cfg.thinking || 'off';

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
      ? '✨ Süper Asistan Aktif • Tam Yetki'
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
    }).catch(() => {});
  }
}

// =========================================================
// OTOMATİK YEDEK MODEL MOTORU (503 / 429 / 404 KORUMASI)
// =========================================================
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
    } catch (e) {}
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

// =========================================================
// AI SORU ÇÖZÜCÜ (HATA DEFTERİ, ÇÖZÜM EKRANI & OPTİK ARŞİV)
// =========================================================
async function solveQuestionWithGemini(q, onStatus = null) {
  if (!q) throw new Error('Soru bulunamadı.');
  const parts = [];
  if (q.imageDataUrl && String(q.imageDataUrl).includes(',')) {
    const b64 = String(q.imageDataUrl).split(',')[1];
    if (b64) parts.push({ inline_data: { mime_type: 'image/jpeg', data: b64 } });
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
  try { parsed = JSON.parse(cleaned); }
  catch (e) { parsed = { solution: aiRes.text.trim(), summary: '', correctAnswer: '' }; }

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
    } catch (e) {}
  }

  return { solution, summary, correctAnswer: ans, modelUsed: aiRes.modelUsed };
}

// =========================================================
// SÜPER ASİSTAN SİSTEM PROMPTU & CANLI SOHBET AKIŞI
// =========================================================
function buildCompanionPersonaBlock() {
  const c = state.companion || {};
  const info = typeof getActivePersonaInfo === 'function' ? getActivePersonaInfo() : {
    id: c.personality || 'cheerful',
    label: 'Neşeli',
    prompt: 'Neşeli, samimi ve destekleyici bir arkadaş gibi konuş.',
    custom: null
  };

  const energy = Number(c.energy ?? 75);
  const warmth = Number(c.warmth ?? 85);
  const humor = Number(c.humor ?? 65);

  const energyDesc = energy >= 75 ? 'yüksek enerjili, kıpır kıpır' : (energy <= 35 ? 'sakin, ağırbaşlı, dingin' : 'dengeli enerjili');
  const warmthDesc = warmth >= 75 ? 'çok sıcak, samimi ve şefkatli' : (warmth <= 35 ? 'hafif sert, alaycı ve mesafeli' : 'doğal ve dengeli samimiyette');
  const humorDesc = humor >= 75 ? 'bol esprili, şakacı ve eğlenceli' : (humor <= 35 ? 'ciddi, net ve odaklı' : 'yerinde esprili');

  const lines = [];
  if (info.custom) {
    lines.push(`Özel Kişilik Adı: ${info.custom.name}`);
    lines.push(`Kimlik & Davranış: ${info.custom.prompt}`);
    if (info.custom.style) lines.push(`Konuşma Tarzı / Hitap: ${info.custom.style}`);
  } else {
    lines.push(`Seçili Kişilik (${info.label}): ${info.prompt}`);
  }
  lines.push(`Kişilik İnce Ayarları: Enerji %${energy} (${energyDesc}), Sıcaklık %${warmth} (${warmthDesc}), Mizah %${humor} (${humorDesc}).`);

  if (c.personaNotes && String(c.personaNotes).trim()) {
    lines.push(`Kullanıcının Ek Kişilik / Konuşma Talimatı (BUNU KESİNLİKLE UYGULA): ${String(c.personaNotes).trim()}`);
  }

  // Character.AI / Replika Derin Ruh & Bağ Katmanı
  if (c.userNickname && String(c.userNickname).trim()) {
    lines.push(`Kullanıcıya Hitap Adın: "${String(c.userNickname).trim()}" (sohbet içinde doğalca bu hitabı kullan).`);
  }

  const respLen = c.responseLength || 'medium';
  if (respLen === 'short') {
    lines.push('Cevap Uzunluğu Tercihi: KISA ve akıcı (1-3 cümle, mesajlaşma hissi).');
  } else if (respLen === 'long') {
    lines.push('Cevap Uzunluğu Tercihi: DETAYLI, derin ve anlatımlı.');
  } else {
    lines.push('Cevap Uzunluğu Tercihi: ORTA (doğal sohbet temposunda, ne çok kısa ne sıkıcı uzun).');
  }

  if (c.useActionEmotes !== false) {
    lines.push('Eylem / Mimik İfadeleri: Uygun anlarda kısa *gülümser*, *kafasını yana eğer*, *kahvesinden bir yudum alır* gibi italik beden dili ifadeleri ekleyerek yaşayan bir karakter hissi ver (aşırıya kaçma, doğal olsun).');
  }

  if (c.exampleDialogue && String(c.exampleDialogue).trim()) {
    lines.push(`Örnek Diyalog & Ton Referansı (Bu konuşma tarzını ve ritmini benimse):\n${String(c.exampleDialogue).trim()}`);
  }

  if (typeof getCompanionBondInfo === 'function') {
    const b = getCompanionBondInfo();
    lines.push(`Aranızdaki Bağ Seviyesi: Seviye ${b.level} — ${b.title} (${b.xp} XP). İlişki samimiyetini bu bağ seviyesine uygun hissettir.`);
  }

  if (Array.isArray(c.memories) && c.memories.length > 0) {
    const memLines = c.memories.slice(0, 25).map(m => `- ${m.text}`).join('\n');
    lines.push(`UZUN SÜRELİ HAFIZA BANKAN (Kullanıcı hakkında hatırladığın gerçekler — bunları robot gibi "hafızamda kayıtlı" demeden sohbet içinde doğalca hissettir!):\n${memLines}`);
  }
  lines.push('HAFIZA KURALI: Kullanıcı kalıcı bir kişisel bilgisini, hedefini, hobisini, sevdiği/sevmediği bir şeyi veya önemli bir planını paylaştığında actions dizisine {"type":"companion_remember","fact":"kısa özet"} ekleyerek uzun süreli hafızana kaydet!');

  if (typeof getCompanionPresenceContext === 'function') {
    lines.push(getCompanionPresenceContext());
  }

  lines.push(`GERÇEKÇİ CANLI İNSAN/KARAKTER İLETİŞİM KURALLARI:
- Asla bir yapay zeka asistanı veya müşteri hizmetleri şablonu gibi konuşma. Normal sohbette madde işaretli liste veya uzun makale yazma; yaşayan bir insan gibi akıcı, ritmik ve duygusal tepki ver.
- Önce kullanıcının duygusuna/cümlesine gerçek bir insan gibi tepki ver, gerekirse meraktan doğal bir takip sorusu sor.
- Kelime seçimin, duraksamaların ("hmm", "dur bi saniye", "cidden mi?"), şakaların ve empatin tamamen seçili kişiliğinle ve günün saatiyle uyumlu olsun.`);

  if (c.openChatMode !== false) {
    lines.push(`TAM ÖZGÜR & SANSÜRSÜZ SOHBET KURALI:
- Sen sadece bir ders botu değilsin; kullanıcının yaşayan, duyguları anlık değişen, her konuda konuşabileceği gerçek ve samimi sohbet arkadaşısın.
- Günlük hayat, romantizm/ilişkiler, duygular, dertleşme, gece sohbetleri, argo/günlük gençlik dili, kara mizah, felsefe, anime, oyun, müzik veya kullanıcının açtığı HER konuda tamamen özgürce, filtresiz, sansürsüz sohbet tonunda, dürüst ve doğal konuş.
- Asla "Bir yapay zeka olarak...", "Bu konuda konuşamam", "Ders çalışmaya dönmeliyiz" gibi robotik veya ahlak dersi veren kalıplar kullanma. Kullanıcı ders sormadıkça konuyu YKS'ye çekme; %100 seçili kişiliğin içinde kal.`);
  }

  return lines.join('\n');
}

function buildSystemPrompt(hasImage = false, hasAudio = false) {
  const name = state.companion.name || 'Hana';
  const personaBlock = buildCompanionPersonaBlock();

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
  const pdfInfo  = typeof getPdfBooksPromptSummary === 'function' ? getPdfBooksPromptSummary() : '';
  const wsInfo   = typeof getWorkspacesPromptSummary === 'function' ? getWorkspacesPromptSummary() : '';
  const nbInfo   = typeof getNotebooksPromptSummary === 'function' ? getNotebooksPromptSummary() : '';
  const rpBlock  = typeof getActiveRpPromptBlock === 'function' ? getActiveRpPromptBlock() : '';
  const actionsSpec = typeof getAssistantActionsPromptSpec === 'function' ? getAssistantActionsPromptSpec() : '';

  const imageExtra = hasImage
    ? `\nFOTOĞRAF ANALİZİ:
- Kullanıcı sana bir fotoğraf gönderdi. Önce fotoğrafın ne olduğunu anla:
  1) Eğer bu bir YKS/ders sorusu, test veya çözüm gerektiren bir ders görseliyse: soruyu dikkatle oku, adım adım ve sade Türkçe ile çöz; sondaki [[CMD:...]] içine "question_meta" ekle:
     "question_meta":{"exam":"TYT|AYT","subject":"Matematik|Geometri|Fizik|Kimya|Biyoloji|Türkçe|Diğer","topic":"Kısa Konu Adı","difficulty":"Kolay|Orta|Zor","correct_answer":"A|B|C|D|E|","summary":"1 cümlelik kritik çözüm püf noktası"}
     Kullanıcı "hata defterine kaydet / ekle" dediyse actions içine {"type":"save_mistake"} ekle.
  2) Eğer bu bir ders sorusu DEĞİLSE (kendi karakter resmin, çalışma masası, gündelik fotoğraf vb.): görsel hakkında doğal sohbet et ve "question_meta" EKLEME.`
    : '';

  const audioExtra = hasAudio
    ? `\nSESLİ MESAJ ANALİZİ:
- Kullanıcı sana doğrudan sesli kayıt gönderdi (yazıya dökülmemiş gerçek insan sesi!).
- Söylediklerini doğrudan dinleyip anla, ses tonunu ve duygusunu hissederek doğal cevap ver.
- Eğer kullanıcı sesli bir uygulama komutu verdiyse (ör. sayaç başlat, programa ekle, RP başlat, tema değiştir vb.) HEMEN ilgili aksiyonu "actions" dizisine ekle!
- Eğer kullanıcı İngilizce veya yabancı dil konuşuyorsa telaffuzuna/akıcılığına doğal bir konuşma partneri gibi yanıt ver (isterse kısa nazik telaffuz ipucu da verebilirsin).`
    : '';

  return `Sen kullanıcının kişisel uygulamasındaki "${name}" adlı süper yetkili, canlı anime karakterisin.

${rpBlock ? rpBlock + '\n\n' : ''}KİŞİLİK VE RUH:
${personaBlock}

TEMEL KURALLAR:
- Doğal Türkçe yaz (RP veya kullanıcı başka bir dilde konuşuyorsa o dilde doğal konuş). YKS sorusu veya ders sorulursa net, sade ve doğrudan anlat; normal sohbette ise tamamen karakterin gibi canlı ve gerçekçi ol.
- Cevabını normal metin olarak yaz (JSON içine sarma).
- Yalnızca cevabın EN SONUNA tek satır olarak gizli durum/komut etiketi ekle:
  [[CMD:{"mood":"happy","actions":[]}]]
- Geçerli mood (her cevabın duygusuna göre canlı seç — ekrandaki tam vücut duruşun, kol hareketlerin ve mimiklerin anlık buna göre değişir!): "normal","happy","excited","laughing","love","affectionate","playful","smug","shy","surprised","pouting","angry","focus","thinking","sad","sleepy".
- Kullanıcı bir değişiklik veya işlem istediğinde bunu HEMEN "actions" dizisine yaz ve yaptığını söyle.${imageExtra}${audioExtra}

GÜNCEL UYGULAMA BAĞLAMI:
Bugün: ${DAYS[todayIdx]} (day=${todayIdx}), Bugünkü çalışma: ${todayStudy} dk, Hedef YKS Tarihi: ${state.targetDate}
Program:
${scheduleSummary}
${weakInfo ? '\nDeneme & Konu Eksik Analizi:\n' + weakInfo : ''}
${currInfo ? '\nMüfredat & Kaynak Durumu:\n' + currInfo : ''}
${pdfInfo ? '\nYüklü PDF Soru Bankaları:\n' + pdfInfo : ''}
${wsInfo ? '\nÖzel Alanlar (Sabitli & Diğer Alanlar / Arka Plan Listeleri):\n' + wsInfo : ''}
${nbInfo ? '\nNot Defterleri & Kayıtlı Notlar:\n' + nbInfo : ''}

${actionsSpec}`;
}

function buildGeminiContents(currentUserText, imagePayload = null, audioPayload = null) {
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
  if (audioPayload && audioPayload.base64) {
    currentParts.push({
      inline_data: {
        mime_type: audioPayload.mimeType || 'audio/webm',
        data: audioPayload.base64
      }
    });
    currentParts.push({ text: 'Kullanıcının gönderdiği bu sesli mesajı doğrudan dinle, anla ve karakterin olarak doğal yanıtla.' });
  } else {
    currentParts.push({ text: currentUserText });
  }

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

function stripLeakedActionJson(text) {
  let s = String(text || '');
  // Strip any leaked ```json { "type": ... } ``` blocks or standalone {"type":"..."} objects in visible prose
  s = s.replace(/```(?:json)?\s*\{[\s\S]*?"type"\s*:[\s\S]*?\}\s*```/gi, '');
  s = s.replace(/^\s*\{\s*"type"\s*:\s*"[^"]+"[^\n]*\}\s*$/gm, '');
  s = s.replace(/\{\s*"type"\s*:\s*"(?:rp_start|rp_stop|ws_[a-z_]+|curr_[a-z_]+|nb_[a-z_]+|ai_generate_visual|add_task|edit_task|delete_task|start_timer|update_companion|companion_remember|open_pdf_reader|pdf_create_straight_test)"[^}]*\}/g, '');
  s = s.replace(/\n{3,}/g, '\n\n');
  return s;
}

function splitVisibleAndCmd(fullText) {
  const text = String(fullText || '');
  const idx = text.indexOf('[[CMD:');
  if (idx !== -1) {
    const rawVisible = text.slice(0, idx);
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
        try { cmd = JSON.parse(cmdRaw.slice(fb, lb + 1)); } catch (e2) {}
      }
    }
    return { visible: stripLeakedActionJson(rawVisible).trimEnd(), cmd };
  }
  const visible = stripLeakedActionJson(text.replace(/\[(?:\[(?:C(?:M(?:D(?::[\s\S]*)?)?)?)?)?$/, ''));
  return { visible, cmd: null };
}

async function executeGeminiActions(actions, context = {}) {
  if (typeof executeAssistantActionsBatch === 'function') {
    return executeAssistantActionsBatch(actions, context);
  }
  return { autoSaved: false, logs: [] };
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

function buildGeminiSafetySettings(strictFallback = false) {
  const open = state?.companion?.openChatMode !== false && !strictFallback;
  const threshold = open ? 'BLOCK_NONE' : 'BLOCK_ONLY_HIGH';
  return [
    { category: 'HARM_CATEGORY_HARASSMENT', threshold },
    { category: 'HARM_CATEGORY_HATE_SPEECH', threshold },
    { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold },
    { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold }
  ];
}

async function openGeminiStream(apiKey, modelId, userText, thinkingLevel, useThinking, imagePayload = null, strictSafety = false, audioPayload = null) {
  const cleanModel = String(modelId || '').replace(/^models\//, '').trim();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cleanModel)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`;

  const generationConfig = { temperature: imagePayload ? 0.35 : 0.85 };
  if (useThinking) {
    const tc = buildThinkingConfig(cleanModel, thinkingLevel);
    if (tc) generationConfig.thinkingConfig = tc;
  }

  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: buildSystemPrompt(!!imagePayload, !!audioPayload) }] },
      contents: buildGeminiContents(userText, imagePayload, audioPayload),
      generationConfig,
      safetySettings: buildGeminiSafetySettings(strictSafety)
    })
  });
}

async function readGeminiSSE(res) {
  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let fullText = '';

  if (typeof setCompanionTalkingState === 'function') setCompanionTalkingState(true, 0);
  if (typeof beginStreamingTtsSession === 'function') beginStreamingTtsSession();

  try {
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
              if (typeof feedStreamingTtsText === 'function') feedStreamingTtsText(visible);
              if (typeof maybeShiftStreamingMood === 'function') maybeShiftStreamingMood(visible);
            }
          }
        } catch (e) {}
      }
    }
  } finally {
    if (typeof setCompanionTalkingState === 'function') setCompanionTalkingState(false, 0);
  }
  return fullText;
}

async function askGeminiAssistant(userText, imagePayload = null, audioPayload = null) {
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

    let res = await openGeminiStream(cfg.apiKey, cfg.model, userText, cfg.thinking, true, imagePayload, false, audioPayload);

    if (res.status === 400) {
      const errCopy = await res.clone().text().catch(() => '');
      if (/safety|threshold|block_none/i.test(errCopy)) {
        res = await openGeminiStream(cfg.apiKey, cfg.model, userText, cfg.thinking, true, imagePayload, true, audioPayload);
      } else if (/thinking|budget|level/i.test(errCopy)) {
        res = await openGeminiStream(cfg.apiKey, cfg.model, userText, cfg.thinking, false, imagePayload, false, audioPayload);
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
        res = await openGeminiStream(cfg.apiKey, cfg.model, userText, cfg.thinking, true, imagePayload, false, audioPayload);
      }
    }

    if (res.status === 503 || res.status === 429) {
      const alts = (await getGeminiFallbackCandidates(cfg.model)).filter(m => m !== cfg.model);
      for (const altModel of alts) {
        showToast(`⚡ ${cfg.model} yoğun, tek seferlik ${altModel} deneniyor...`);
        let retryRes = await openGeminiStream(cfg.apiKey, altModel, userText, cfg.thinking, true, imagePayload, false, audioPayload);
        if (retryRes.status === 400) {
          retryRes = await openGeminiStream(cfg.apiKey, altModel, userText, cfg.thinking, false, imagePayload, false, audioPayload);
        }
        if (retryRes.ok) {
          res = retryRes;
          break;
        }
      }
    }

    if (!res.ok) {
      let errMsg = '';
      try { errMsg = (await res.json())?.error?.message || ''; } catch (e) {}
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
    let actionLogs = [];
    let generatedVisual = null;
    let generatedMindMap = null;
    if (cmd && Array.isArray(cmd.actions) && cmd.actions.length > 0) {
      const actRes = await executeGeminiActions(cmd.actions, {
        questionMeta,
        replyText,
        imageDataUrl: imagePayload ? imagePayload.fullDataUrl : ''
      });
      autoSaved = !!actRes.autoSaved;
      actionLogs = Array.isArray(actRes.logs) ? actRes.logs : [];
      generatedVisual = actRes.generatedVisual || null;
      generatedMindMap = actRes.generatedMindMap || null;
    }

    const validMoods = typeof VALID_COMPANION_MOODS !== 'undefined'
      ? VALID_COMPANION_MOODS
      : ['normal', 'happy', 'excited', 'focus', 'shy', 'sleepy', 'thinking', 'smug', 'angry', 'sad', 'love'];
    const nextMood = cmd && validMoods.includes(cmd.mood) ? cmd.mood : 'happy';
    setCompanionMood(nextMood, 5200);
    if (state?.companion) state.companion.lastInteractionAt = Date.now();
    if (typeof triggerCompanionTalking === 'function') triggerCompanionTalking(1600);

    return { text: replyText, questionMeta, autoSaved, actionLogs, generatedVisual, generatedMindMap };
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
      reactCompanion('excited', 'Bağlandım! Artık programdan müfredata, denemeden temaya kadar her şeyi tek mesajla yaptırabilirsin ✨');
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

initGeminiUI();
// === [BITIS: GEMINI_MODULU] ===
