// =========================================================
// MODUL: notebooks.js — Not Defterleri, Zihin Haritası Motoru & AI Görsel Stüdyosu
// Unity karşılığı: NotebookManager / VisualGenerator
// =========================================================

// === [BASLA: NOT_DEFTERI_MODULU] ===
const NB_STORAGE_KEY = 'yks_studyo_notebooks_v1';
const NB_BRANCH_PALETTE = ['#e15b91', '#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#14b8a6'];

let nbData = loadNotebookData();
let activeNotebookId = nbData.notebooks[0]?.id || null;
let activeNoteId = null;

function getDefaultNotebookData() {
  return {
    notebooks: [
      {
        id: 'nb_general',
        icon: '📓',
        title: 'Genel Not Defterim',
        subject: 'Genel',
        createdAt: Date.now(),
        notes: [
          {
            id: 'note_welcome',
            title: 'Not Defterine Hoş Geldin!',
            content: 'Burada ders özetlerini, kelime notlarını, zihin haritalarını ve AI görsellerini saklayabilirsin.\n\nİpucu: Sohbette asistana "Not defterime mitoz özetini yaz", "Fotosentez zihin haritası çıkar" veya "Bunun görselini oluştur" diyebilirsin!',
            tags: ['Rehber'],
            mindMap: null,
            visual: null,
            updatedAt: Date.now()
          }
        ]
      }
    ]
  };
}

function loadNotebookData() {
  try {
    const raw = localStorage.getItem(NB_STORAGE_KEY);
    if (!raw) return getDefaultNotebookData();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.notebooks) || parsed.notebooks.length === 0) {
      return getDefaultNotebookData();
    }
    return parsed;
  } catch (e) {
    return getDefaultNotebookData();
  }
}

function saveNotebookData() {
  try {
    localStorage.setItem(NB_STORAGE_KEY, JSON.stringify(nbData));
  } catch (e) {
    showToast('Not defteri kaydedilirken depolama uyarısı oluştu (görselleri küçültmeyi deneyebilirsin).');
  }
}

function findNotebookFuzzy(query) {
  if (!nbData || !Array.isArray(nbData.notebooks) || nbData.notebooks.length === 0) return null;
  const raw = String(query || '').trim();
  if (!raw) {
    return nbData.notebooks.find(n => n.id === activeNotebookId) || nbData.notebooks[0];
  }
  const byId = nbData.notebooks.find(n => n.id === raw);
  if (byId) return byId;
  const q = trNorm(raw).replace(/\b(not|defteri|defterim|defterime|defterine)\b/g, '').trim();
  const qFull = trNorm(raw);
  return nbData.notebooks.find(n => trNorm(n.title) === qFull || (q && trNorm(n.title) === q))
    || nbData.notebooks.find(n => {
      const tn = trNorm(n.title);
      const sn = trNorm(n.subject || '');
      return (qFull && (tn.includes(qFull) || sn.includes(qFull))) || (q && (tn.includes(q) || q.includes(tn) || sn.includes(q)));
    })
    || nbData.notebooks[0];
}

// =========================================================
// 1. ZİHİN HARİTASI (MIND MAP) VEKTÖR MOTORU
// =========================================================
function normalizeMindMapData(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const root = String(raw.root || raw.title || 'Ana Konu').trim();
  const rawBranches = Array.isArray(raw.branches) ? raw.branches : [];
  const branches = rawBranches.slice(0, 10).map((b, idx) => {
    const title = typeof b === 'string' ? b.trim() : String((b && (b.title || b.name || b.label)) || `Dal ${idx + 1}`).trim();
    const color = (b && b.color && /^#[0-9a-f]{3,6}$/i.test(b.color)) ? b.color : NB_BRANCH_PALETTE[idx % NB_BRANCH_PALETTE.length];
    const children = Array.isArray(b && b.children)
      ? b.children.slice(0, 6).map(c => typeof c === 'string' ? c.trim() : String((c && (c.title || c.text)) || '').trim()).filter(Boolean)
      : [];
    return { title, color, children };
  }).filter(b => b.title);

  if (branches.length === 0) return null;
  return { root, branches };
}

function truncLabel(txt, maxLen = 28) {
  const s = String(txt || '').trim();
  return s.length > maxLen ? s.slice(0, maxLen - 1) + '…' : s;
}

function renderMindMapSVG(rawData) {
  const data = normalizeMindMapData(rawData);
  if (!data) return '';

  const leftBranches = [];
  const rightBranches = [];
  data.branches.forEach((b, i) => {
    if (i % 2 === 0) rightBranches.push(b);
    else leftBranches.push(b);
  });

  const calcSideHeight = list => list.reduce((sum, b) => sum + Math.max(1, b.children.length) * 34 + 34, 24);
  const h = Math.max(360, calcSideHeight(leftBranches), calcSideHeight(rightBranches)) + 40;
  const w = 920;
  const cx = w / 2;
  const cy = h / 2;

  let paths = '';
  let nodes = '';

  const drawSide = (list, dir) => {
    const totalH = calcSideHeight(list);
    let curY = Math.max(30, (h - totalH) / 2 + 16);

    for (const br of list) {
      const childCount = Math.max(1, br.children.length);
      const blockH = childCount * 34 + 16;
      const by = curY + blockH / 2;
      const bx = cx + dir * 205;
      const ctrlX = cx + dir * 105;

      paths += `<path d="M${cx},${cy} C${ctrlX},${cy} ${ctrlX},${by} ${bx},${by}" fill="none" stroke="${br.color}" stroke-width="3.2" stroke-linecap="round" opacity="0.88"/>`;

      const bLabel = truncLabel(br.title, 22);
      const bw = Math.max(118, Math.min(182, bLabel.length * 7.8 + 26));
      const bRectX = dir > 0 ? bx - 10 : bx - bw + 10;
      const bTextX = bRectX + bw / 2;

      const childStartX = dir > 0 ? bRectX + bw : bRectX;
      const childTargetX = dir > 0 ? Math.min(w - 178, childStartX + 46) : Math.max(178, childStartX - 46);

      if (br.children.length > 0) {
        const span = (br.children.length - 1) * 32;
        const firstCy = by - span / 2;
        br.children.forEach((ch, ci) => {
          const ly = firstCy + ci * 32;
          const midX = (childStartX + childTargetX) / 2;
          paths += `<path d="M${childStartX},${by} C${midX},${by} ${midX},${ly} ${childTargetX},${ly}" fill="none" stroke="${br.color}" stroke-width="2" opacity="0.65"/>`;

          const cLabel = truncLabel(ch, 24);
          const cw = Math.max(96, Math.min(168, cLabel.length * 6.8 + 20));
          const cRectX = dir > 0 ? childTargetX : childTargetX - cw;
          const cTextX = cRectX + cw / 2;

          nodes += `
            <rect x="${cRectX}" y="${ly - 12}" width="${cw}" height="24" rx="12" fill="#ffffff" stroke="${br.color}" stroke-width="1.6"/>
            <text x="${cTextX}" y="${ly + 4}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e293b">${esc(cLabel)}</text>
          `;
        });
      }

      nodes += `
        <rect x="${bRectX}" y="${by - 16}" width="${bw}" height="32" rx="14" fill="${br.color}" stroke="#ffffff" stroke-width="2"/>
        <text x="${bTextX}" y="${by + 4.5}" text-anchor="middle" font-size="12.5" font-weight="800" fill="#ffffff">${esc(bLabel)}</text>
      `;

      curY += blockH + 16;
    }
  };

  drawSide(rightBranches, 1);
  drawSide(leftBranches, -1);

  const rLabel = truncLabel(data.root, 24);
  const rw = Math.max(150, Math.min(220, rLabel.length * 8.6 + 34));

  return `
    <svg class="mm-svg" viewBox="0 0 ${w} ${h}" width="100%" xmlns="http://www.w3.org/2000/svg" style="background:linear-gradient(135deg,#fff9fc,#f4f7ff); border-radius:14px;">
      ${paths}
      ${nodes}
      <rect x="${cx - rw / 2}" y="${cy - 24}" width="${rw}" height="48" rx="22" fill="#1e293b" stroke="#f472b6" stroke-width="3"/>
      <text x="${cx}" y="${cy + 5}" text-anchor="middle" font-size="14" font-weight="900" fill="#ffffff">${esc(rLabel)}</text>
    </svg>
  `;
}

// =========================================================
// 2. AI GÖRSEL & ZİHİN HARİTASI ÜRETİCİ (İKİ KATMANLI MOTOR)
// =========================================================
function sanitizeVisualSvg(rawSvg) {
  let s = String(rawSvg || '').trim();
  const start = s.indexOf('<svg');
  const end = s.lastIndexOf('</svg>');
  if (start === -1 || end === -1) return '';
  s = s.slice(start, end + 6);
  s = s
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '');
  if (!/viewBox=/i.test(s)) {
    s = s.replace('<svg', '<svg viewBox="0 0 800 500"');
  }
  return s;
}

let geminiImgSkipUntil = 0;
let geminiDiscoveredImgModels = null;
let geminiDiscoveredKey = '';
const VISUAL_TOKEN_KEY = 'yks_studyo_visual_token_v1';

function getSavedVisualToken() {
  try { return String(localStorage.getItem(VISUAL_TOKEN_KEY) || '').trim(); } catch (e) { return ''; }
}

function saveVisualToken(token) {
  const clean = String(token || '').trim();
  try {
    if (clean) localStorage.setItem(VISUAL_TOKEN_KEY, clean);
    else localStorage.removeItem(VISUAL_TOKEN_KEY);
  } catch (e) {}
  return clean;
}

function enhanceVisualPrompt(rawPrompt, style = 'auto') {
  const clean = String(rawPrompt || '').trim();
  const s = String(style || 'auto').toLowerCase();
  if (s === 'anime') {
    return `${clean}, masterpiece modern anime illustration, luminous cel shading, crisp lineart, vibrant atmospheric lighting, high detail`;
  }
  if (s === 'photo') {
    return `${clean}, realistic professional DSLR photography, sharp focus, natural cinematic lighting, rich textures, 8k detailed`;
  }
  if (s === 'art') {
    return `${clean}, breathtaking digital concept art illustration, dramatic lighting, painterly depth, high detail`;
  }
  return `${clean}, high quality, detailed, aesthetic lighting, sharp focus`;
}

// Kullanıcının Gemini API anahtarının /v1beta/models listesinden gerçekten erişebildiği görsel modelini dinamik keşfet
async function discoverGeminiImageModels(apiKey) {
  if (!apiKey) return [];
  if (geminiDiscoveredImgModels && geminiDiscoveredKey === apiKey) return geminiDiscoveredImgModels;
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`);
    if (!res.ok) return [];
    const data = await res.json();
    const list = Array.isArray(data.models) ? data.models : [];
    const found = [];
    for (const m of list) {
      const name = String(m.name || '').replace(/^models\//, '');
      const methods = Array.isArray(m.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
      if (/image/i.test(name) && methods.includes('generateContent')) {
        found.push({ name, mode: 'generateContent' });
      } else if (/^imagen/i.test(name) && methods.includes('predict')) {
        found.push({ name, mode: 'predict' });
      }
    }
    geminiDiscoveredKey = apiKey;
    geminiDiscoveredImgModels = found;
    return found;
  } catch (e) {
    return [];
  }
}

async function tryGeminiNativeImageGen(prompt, aspectRatio = '1:1') {
  if (Date.now() < geminiImgSkipUntil) return { dataUrl: null, reason: 'cooldown' };
  if (typeof loadGeminiConfig !== 'function') return { dataUrl: null, reason: 'no_config' };
  const cfg = loadGeminiConfig();
  if (!cfg || !cfg.apiKey) return { dataUrl: null, reason: 'no_key' };

  const validRatio = ['1:1', '16:9', '3:4', '4:3'].includes(aspectRatio) ? aspectRatio : '1:1';
  const discovered = await discoverGeminiImageModels(cfg.apiKey);
  if (!discovered.length) return { dataUrl: null, reason: 'no_gemini_img_model' };

  for (const model of discovered.slice(0, 2)) {
    try {
      if (model.mode === 'generateContent') {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model.name)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: validRatio } }
          })
        });
        if (res.status === 429 || res.status === 403) {
          geminiImgSkipUntil = Date.now() + 10 * 60 * 1000;
          return { dataUrl: null, reason: 'gemini_quota' };
        }
        if (!res.ok) continue;
        const data = await res.json();
        const parts = data?.candidates?.[0]?.content?.parts || [];
        const imgPart = parts.find(p => (p.inlineData && p.inlineData.data) || (p.inline_data && p.inline_data.data));
        if (imgPart) {
          const inline = imgPart.inlineData || imgPart.inline_data;
          const mime = inline.mimeType || inline.mime_type || 'image/png';
          return { dataUrl: `data:${mime};base64,${inline.data}`, reason: 'ok', provider: model.name };
        }
      } else if (model.mode === 'predict') {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model.name)}:predict?key=${encodeURIComponent(cfg.apiKey)}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            instances: [{ prompt }],
            parameters: { sampleCount: 1, aspectRatio: validRatio }
          })
        });
        if (res.status === 429 || res.status === 403) {
          geminiImgSkipUntil = Date.now() + 10 * 60 * 1000;
          return { dataUrl: null, reason: 'gemini_quota' };
        }
        if (!res.ok) continue;
        const data = await res.json();
        const b64 = data?.predictions?.[0]?.bytesBase64Encoded;
        if (b64) return { dataUrl: `data:image/png;base64,${b64}`, reason: 'ok', provider: model.name };
      }
    } catch (e) {}
  }
  return { dataUrl: null, reason: 'gemini_unavailable' };
}

// Opsiyonel Hugging Face (hf_...) veya Pollinations Token ile Ultra-Hızlı HD FLUX Üretimi
async function tryTokenFluxImageGen(prompt, aspectRatio = '1:1') {
  const token = getSavedVisualToken();
  if (!token) return null;
  const dims = aspectRatio === '16:9' ? { w: 1024, h: 576 } : (aspectRatio === '3:4' ? { w: 768, h: 1024 } : { w: 896, h: 896 });

  if (token.startsWith('hf_')) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 18000);
      const res = await fetch('https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell', {
        method: 'POST',
        signal: ctrl.signal,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ inputs: prompt, parameters: { width: dims.w, height: dims.h } })
      });
      clearTimeout(t);
      if (res.ok && (res.headers.get('content-type') || '').includes('image/')) {
        const blob = await res.blob();
        if (blob.size > 2000) {
          const dataUrl = await new Promise((resolve, reject) => {
            const fr = new FileReader();
            fr.onloadend = () => resolve(fr.result);
            fr.onerror = reject;
            fr.readAsDataURL(blob);
          });
          return { dataUrl, provider: 'HuggingFace FLUX.1-schnell' };
        }
      }
    } catch (e) {}
    return null;
  }

  // Pollinations enter.pollinations.ai anahtarı
  try {
    const seed = Math.floor(Math.random() * 999999);
    const url = `https://gen.pollinations.ai/image/${encodeURIComponent(prompt)}?width=${dims.w}&height=${dims.h}&model=flux&nologo=true&seed=${seed}&key=${encodeURIComponent(token)}`;
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 16000);
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(t);
    if (res.ok && (res.headers.get('content-type') || '').includes('image/')) {
      const blob = await res.blob();
      if (blob.size > 2000) {
        const dataUrl = await new Promise((resolve, reject) => {
          const fr = new FileReader();
          fr.onloadend = () => resolve(fr.result);
          fr.onerror = reject;
          fr.readAsDataURL(blob);
        });
        return { dataUrl, provider: 'Pollinations Pro FLUX' };
      }
    }
  } catch (e) {}
  return null;
}

// Canlı Terminal HTTP 200 image/jpeg Doğrulanmış Ücretsiz Açık FLUX/Turbo Ucu
function tryFastFluxDiffusionImage(prompt, aspectRatio = '1:1') {
  const dims = aspectRatio === '16:9' ? { w: 896, h: 512 } : (aspectRatio === '3:4' ? { w: 640, h: 896 } : { w: 768, h: 768 });
  const tryModel = (modelName, timeoutMs) => new Promise(resolve => {
    const seed = Math.floor(Math.random() * 999999);
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${dims.w}&height=${dims.h}&model=${modelName}&nologo=true&seed=${seed}`;
    if (typeof Image === 'undefined') {
      resolve(url);
      return;
    }
    let settled = false;
    const img = new Image();
    const timer = setTimeout(() => {
      if (!settled) { settled = true; resolve(null); }
    }, timeoutMs);
    img.onload = () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve(img.naturalWidth > 64 && img.naturalHeight > 64 ? url : null);
      }
    };
    img.onerror = () => {
      if (!settled) { settled = true; clearTimeout(timer); resolve(null); }
    };
    img.src = url;
  });

  return tryModel('flux', 12000).then(res => res || tryModel('turbo', 9000));
}

// Kırık <img> koruması: Ekranda asla bozuk resim ikonu bırakmaz!
function handleBrokenVisualImg(imgEl) {
  if (!imgEl || imgEl.dataset.fallbackApplied) return;
  imgEl.dataset.fallbackApplied = '1';
  const box = document.createElement('div');
  box.className = 'broken-img-fallback';
  box.innerHTML = `
    <div style="font-size:20px; margin-bottom:4px;">🖼️</div>
    <div style="font-weight:800; font-size:12.5px;">Görsel sunucusundan yüklenemedi</div>
    <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">Ücretsiz görsel sunucusu geçici olarak meşgul olabilir.</div>
    <div style="display:flex; gap:6px; justify-content:center; margin-top:8px; flex-wrap:wrap;">
      <button type="button" class="btn btn-sm btn-soft" onclick="if(typeof openVisualGenTokenSetup==='function') openVisualGenTokenSetup()">🔑 Token Ekle</button>
      <button type="button" class="btn btn-sm" onclick="if(typeof promptQuickChatImageGen==='function') promptQuickChatImageGen()">🔄 Tekrar Dene</button>
    </div>
  `;
  imgEl.replaceWith(box);
}

async function generateVisualWithGemini(prompt, opts = {}) {
  const cleanPrompt = String(prompt || '').trim();
  if (!cleanPrompt) throw new Error('Görsel açıklaması boş.');
  const title = String(opts.title || cleanPrompt.slice(0, 48)).trim();
  const style = String(opts.style || 'auto').toLowerCase();
  const aspectRatio = String(opts.aspectRatio || '1:1');

  // Şema / Diyagram hariç gerçek HD görsel üretim hattı (3 doğrulanmış katman!)
  if (style !== 'diagram' && style !== 'svg') {
    const styledPrompt = enhanceVisualPrompt(cleanPrompt, style);

    // Katman 1: Kullanıcının Gemini API anahtarında gerçekten aktif olan görsel modeli
    const gemRes = await tryGeminiNativeImageGen(styledPrompt, aspectRatio);
    if (gemRes && gemRes.dataUrl) {
      return { kind: 'image', dataUrl: gemRes.dataUrl, prompt: cleanPrompt, title, provider: gemRes.provider || 'Gemini Image' };
    }

    // Katman 2: Kullanıcının girdiği opsiyonel ücretsiz Hugging Face / Pollinations Token
    const tokRes = await tryTokenFluxImageGen(styledPrompt, aspectRatio);
    if (tokRes && tokRes.dataUrl) {
      return { kind: 'image', dataUrl: tokRes.dataUrl, prompt: cleanPrompt, title, provider: tokRes.provider };
    }

    // Katman 3: Canlı HTTP 200 image/jpeg doğrulanmış ücretsiz açık FLUX/Turbo ucu
    if (typeof navigator === 'undefined' || navigator.onLine) {
      const fluxUrl = await tryFastFluxDiffusionImage(styledPrompt, aspectRatio);
      if (fluxUrl) {
        return { kind: 'image', dataUrl: fluxUrl, prompt: cleanPrompt, title, provider: 'Pollinations FLUX' };
      }
    }

    // Dış API kotası/erişimi yoksa sahte kötü SVG çizme — dürüst Türkçe sebep döndür!
    const err = new Error('Ücretsiz görsel sunucusu şu an yanıt vermedi veya Gemini anahtarında görsel üretim kotası kapalı.');
    err.isVisualProviderError = true;
    err.originalPrompt = cleanPrompt;
    throw err;
  }

  // Katman 2: Yüksek Detaylı Vektör İllüstrasyon / Şema / İnfografik SVG
  if (typeof geminiGenerateJsonWithFallback !== 'function') {
    throw new Error('Gemini AI bağlantısı aktif değil.');
  }
  const aiRes = await geminiGenerateJsonWithFallback([{
    text: `Sen yaratıcı bir illüstratör, grafik tasarımcı ve eğitim şeması uzmanısın.
Kullanıcı şu görseli istedi: "${cleanPrompt}"

Çok estetik, renkli, detaylı, temiz tipografili bir SVG görseli tasarla:
- viewBox="0 0 800 500" kullan.
- Zengin arka plan gradyanı (<defs><linearGradient...>), yumuşak gölgeler, net şekiller, illüstratif çizimler ve okunaklı Türkçe etiketler ekle.
- Eğer bu bir ders/bilim/kavram konusuysa görsel şema/infografik çiz; eğer sanatsal/sahne/karakter isteğiyse zengin renkli vektör illüstrasyon çiz.
- <script> veya dış URL kullanma.

SADECE geçerli JSON döndür:
{"title":"Kısa Başlık","svg":"<svg viewBox=\\"0 0 800 500\\" xmlns=\\"http://www.w3.org/2000/svg\\">...</svg>"}`
  }], { temperature: 0.45 });

  let cleaned = String(aiRes.text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  const fb = cleaned.indexOf('{');
  const lb = cleaned.lastIndexOf('}');
  if (fb !== -1 && lb > fb) cleaned = cleaned.slice(fb, lb + 1);
  const parsed = JSON.parse(cleaned);
  const safeSvg = sanitizeVisualSvg(parsed.svg || '');
  if (!safeSvg) throw new Error('Görsel SVG üretilemedi.');
  return { kind: 'svg', svg: safeSvg, prompt: cleanPrompt, title: String(parsed.title || title).trim() };
}

async function generateMindMapWithGemini(topicOrText, extraContext = '') {
  if (typeof geminiGenerateJsonWithFallback !== 'function') {
    throw new Error('Gemini AI bağlantısı aktif değil.');
  }
  const aiRes = await geminiGenerateJsonWithFallback([{
    text: `Aşağıdaki konu/metin için net, ders çalışmaya çok uygun, akılda kalıcı bir Zihin Haritası (Mind Map) çıkar.
Konu / İstek: ${topicOrText}
${extraContext ? 'Kaynak Metin:\n' + extraContext.slice(0, 6000) : ''}

Kurallar:
- root: Kısa ana başlık (max 3-4 kelime)
- branches: 4 ila 7 ana dal; her dalın kısa bir başlığı ("title"), canlı hex rengi ("color") ve 2 ila 5 kısa alt maddesi ("children") olsun.
- Tüm metinler sade, kısa ve Türkçe olsun.

SADECE geçerli JSON döndür:
{"root":"Ana Konu","branches":[{"title":"Dal 1","color":"#e15b91","children":["Madde 1","Madde 2"]}]}`
  }], { temperature: 0.25 });

  let cleaned = String(aiRes.text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  const fb = cleaned.indexOf('{');
  const lb = cleaned.lastIndexOf('}');
  if (fb !== -1 && lb > fb) cleaned = cleaned.slice(fb, lb + 1);
  const parsed = JSON.parse(cleaned);
  const norm = normalizeMindMapData(parsed);
  if (!norm) throw new Error('Zihin haritası verisi oluşturulamadı.');
  return norm;
}

function downloadSvgStringAsPng(svgString, filename = 'gorsel.png') {
  try {
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth || 1200;
      c.height = img.naturalHeight || 750;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      const a = document.createElement('a');
      a.href = c.toDataURL('image/png');
      a.download = filename;
      a.click();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename.replace(/\.png$/i, '.svg');
      a.click();
    };
    img.src = url;
  } catch (e) {
    showToast('İndirme başarısız.');
  }
}

function openVisualLightbox(kind, payload, title = 'Görsel Önizleme') {
  const modal = document.getElementById('visualLightboxModal');
  const tEl = document.getElementById('visualLightboxTitle');
  const body = document.getElementById('visualLightboxBody');
  const dlBtn = document.getElementById('visualLightboxDlBtn');
  if (!modal || !body) return;

  if (tEl) tEl.textContent = title || 'Görsel Önizleme';
  if (kind === 'image') {
    body.innerHTML = `<img src="${payload}" alt="${esc(title)}" onerror="handleBrokenVisualImg(this)" style="max-width:100%; max-height:74vh; border-radius:14px; display:block; margin:0 auto;">`;
    if (dlBtn) dlBtn.onclick = async () => {
      const fname = (title || 'gorsel').replace(/[^\wçğıöşüÇĞİÖŞÜ-]+/g, '_') + '.png';
      if (String(payload).startsWith('http')) {
        try {
          const resp = await fetch(payload);
          const blob = await resp.blob();
          const objUrl = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = objUrl;
          a.download = fname;
          a.click();
          setTimeout(() => URL.revokeObjectURL(objUrl), 5000);
          return;
        } catch (e) {
          window.open(payload, '_blank', 'noopener');
          return;
        }
      }
      const a = document.createElement('a');
      a.href = payload;
      a.download = fname;
      a.click();
    };
  } else {
    body.innerHTML = `<div style="width:100%; overflow:auto;">${payload}</div>`;
    if (dlBtn) dlBtn.onclick = () => downloadSvgStringAsPng(payload, (title || 'sema').replace(/[^\wçğıöşüÇĞİÖŞÜ-]+/g, '_') + '.png');
  }
  openModal('visualLightboxModal');
}

// =========================================================
// 3. PROGRAMATİK KAYIT YARDIMCILARI (ASİSTAN + PDF STÜDYO)
// =========================================================
function createNotebookObject({ icon = '📓', title = 'Yeni Not Defteri', subject = 'Genel' }) {
  const nb = {
    id: 'nb_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
    icon: String(icon || '📓').trim(),
    title: String(title || 'Yeni Not Defteri').trim(),
    subject: String(subject || 'Genel').trim(),
    createdAt: Date.now(),
    notes: []
  };
  nbData.notebooks.push(nb);
  activeNotebookId = nb.id;
  activeNoteId = null;
  saveNotebookData();
  if (document.getElementById('tab-notebooks')?.classList.contains('active')) renderNotebooks();
  return nb;
}

function saveStructuredNoteToNotebook({ notebook = '', title = 'Yeni Not', content = '', tags = [], mindMap = null, visual = null }) {
  let nb = findNotebookFuzzy(notebook);
  if (!nb) nb = createNotebookObject({ title: notebook || 'Genel Not Defterim' });
  if (!Array.isArray(nb.notes)) nb.notes = [];

  const note = {
    id: 'note_' + uid(),
    title: String(title || 'Yeni Not').trim(),
    content: String(content || '').trim(),
    tags: Array.isArray(tags) ? tags.map(t => String(t).trim()).filter(Boolean) : [],
    mindMap: mindMap ? normalizeMindMapData(mindMap) : null,
    visual: visual || null,
    updatedAt: Date.now()
  };
  nb.notes.unshift(note);
  activeNotebookId = nb.id;
  activeNoteId = note.id;
  saveNotebookData();
  if (document.getElementById('tab-notebooks')?.classList.contains('active')) renderNotebooks();
  return { nb, note };
}

function getNotebooksPromptSummary() {
  if (!nbData || !Array.isArray(nbData.notebooks) || nbData.notebooks.length === 0) return '';
  return nbData.notebooks.map(nb => {
    const notes = Array.isArray(nb.notes) ? nb.notes : [];
    const nList = notes.slice(0, 12).map(n => {
      const extras = [];
      if (n.mindMap) extras.push('Zihin Haritası');
      if (n.visual) extras.push('Görsel');
      const snippet = String(n.content || '').replace(/\s+/g, ' ').trim().slice(0, 80);
      return `"${n.title}"${extras.length ? ` [${extras.join('+')}]` : ''}${snippet ? `: ${snippet}` : ''}`;
    }).join(' | ');
    return `• ${nb.icon || '📓'} "${nb.title}" (${nb.subject || 'Genel'}, ${notes.length} not): ${nList || 'boş'}`;
  }).join('\n');
}

// =========================================================
// 4. NOT DEFTERİ SEKMESİ ARAYÜZÜ
// =========================================================
function renderNotebooks() {
  const listEl = document.getElementById('nbShelfList');
  const notesEl = document.getElementById('nbNotesList');
  const editorEl = document.getElementById('nbNoteDetail');
  if (!listEl || !notesEl || !editorEl) return;

  if (!nbData.notebooks.some(n => n.id === activeNotebookId)) {
    activeNotebookId = nbData.notebooks[0]?.id || null;
  }
  const activeNb = nbData.notebooks.find(n => n.id === activeNotebookId);

  listEl.innerHTML = nbData.notebooks.map(nb => `
    <button type="button" class="nb-shelf-btn ${nb.id === activeNotebookId ? 'active' : ''}" onclick="selectNotebook('${nb.id}')">
      <span>${esc(nb.icon || '📓')}</span>
      <span style="flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${esc(nb.title)}</span>
      <span class="badge">${(nb.notes || []).length}</span>
    </button>
  `).join('');

  if (!activeNb) {
    notesEl.innerHTML = '<div style="padding:20px; text-align:center; color:var(--text-muted);">Önce bir not defteri oluştur.</div>';
    editorEl.innerHTML = '';
    return;
  }

  const headTitle = document.getElementById('nbActiveTitle');
  if (headTitle) headTitle.textContent = `${activeNb.icon || '📓'} ${activeNb.title}`;

  const q = trNorm(document.getElementById('nbSearchInput')?.value || '');
  const filteredNotes = (activeNb.notes || []).filter(n =>
    !q || trNorm(n.title).includes(q) || trNorm(n.content).includes(q) || (n.tags || []).some(t => trNorm(t).includes(q))
  );

  if (!filteredNotes.some(n => n.id === activeNoteId)) {
    activeNoteId = filteredNotes[0]?.id || null;
  }

  notesEl.innerHTML = filteredNotes.map(n => `
    <div class="nb-note-pill ${n.id === activeNoteId ? 'active' : ''}" onclick="selectNote('${n.id}')">
      <div style="font-weight:800; font-size:13.5px;">${esc(n.title)}</div>
      <div style="font-size:11.5px; color:var(--text-muted); margin-top:3px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
        ${n.mindMap ? '🧠 ' : ''}${n.visual ? '🎨 ' : ''}${esc(n.content || 'İçerik yok')}
      </div>
    </div>
  `).join('') || '<div style="padding:18px; text-align:center; color:var(--text-muted); font-size:12.5px;">Bu defterde henüz not yok. "+ Yeni Not" ile başla!</div>';

  const note = (activeNb.notes || []).find(n => n.id === activeNoteId);
  if (!note) {
    editorEl.innerHTML = `
      <div style="text-align:center; padding:42px 18px; color:var(--text-muted);">
        <div style="font-size:36px; margin-bottom:8px;">📓</div>
        <strong style="color:var(--text-main);">Bir not seç veya yeni not oluştur</strong>
        <div style="font-size:13px; margin-top:6px;">Notlarından tek tıkla <b>Zihin Haritası</b> ve <b>AI Görsel / Şema</b> üretebilirsin.</div>
      </div>
    `;
    return;
  }

  const mmSvg = note.mindMap ? renderMindMapSVG(note.mindMap) : '';
  const visHtml = note.visual
    ? (note.visual.kind === 'image'
      ? `<img src="${note.visual.dataUrl}" alt="${esc(note.visual.title || 'Görsel')}" onerror="handleBrokenVisualImg(this)" style="max-width:100%; max-height:360px; border-radius:12px; display:block; margin:0 auto; cursor:zoom-in;" onclick="openActiveNoteVisualLightbox()">`
      : `<div class="nb-svg-wrap" onclick="openActiveNoteVisualLightbox()" title="Büyütmek için tıkla">${note.visual.svg}</div>`)
    : '';

  editorEl.innerHTML = `
    <div class="nb-editor-head">
      <input type="text" id="nbEditTitle" class="input" value="${esc(note.title)}" placeholder="Not başlığı..." style="font-weight:800; font-size:16px;" oninput="autosaveActiveNote()">
      <button type="button" class="btn btn-danger btn-sm" onclick="deleteActiveNote()" title="Notu sil">🗑️</button>
    </div>
    <div style="display:flex; gap:7px; flex-wrap:wrap; margin-bottom:10px;">
      <button type="button" class="btn btn-soft btn-sm" id="nbGenMmBtn" onclick="generateMindMapForActiveNote()">🧠 AI Zihin Haritası</button>
      <button type="button" class="btn btn-soft btn-sm" id="nbGenVisBtn" onclick="generateVisualForActiveNote()">🎨 AI Görsel / Şema</button>
      <button type="button" class="btn btn-sm" onclick="askAssistantAboutActiveNote()">💬 Asistana Sor</button>
    </div>
    <textarea id="nbEditContent" class="textarea" rows="8" placeholder="Notlarını buraya yaz..." oninput="autosaveActiveNote()">${esc(note.content || '')}</textarea>
    ${mmSvg ? `
      <div class="nb-rich-card">
        <div class="nb-rich-head">
          <strong>🧠 Zihin Haritası: ${esc(note.mindMap.root)}</strong>
          <div style="display:flex; gap:6px;">
            <button type="button" class="btn btn-sm" onclick="openActiveNoteMindMapLightbox()">🔍 Büyüt</button>
            <button type="button" class="btn btn-sm btn-soft" onclick="downloadActiveNoteMindMap()">⬇️ PNG</button>
            <button type="button" class="btn btn-sm btn-danger" onclick="clearActiveNoteMedia('mindMap')">✕</button>
          </div>
        </div>
        <div class="nb-svg-wrap" onclick="openActiveNoteMindMapLightbox()">${mmSvg}</div>
      </div>
    ` : ''}
    ${visHtml ? `
      <div class="nb-rich-card">
        <div class="nb-rich-head">
          <strong>🎨 AI Görsel: ${esc(note.visual.title || 'Görsel')}</strong>
          <div style="display:flex; gap:6px;">
            <button type="button" class="btn btn-sm" onclick="openActiveNoteVisualLightbox()">🔍 Büyüt</button>
            <button type="button" class="btn btn-sm btn-danger" onclick="clearActiveNoteMedia('visual')">✕</button>
          </div>
        </div>
        ${visHtml}
      </div>
    ` : ''}
  `;
}

function getActiveNotebookAndNote() {
  const nb = nbData.notebooks.find(n => n.id === activeNotebookId);
  const note = nb?.notes?.find(x => x.id === activeNoteId) || null;
  return { nb, note };
}

function selectNotebook(id) {
  activeNotebookId = id;
  activeNoteId = null;
  renderNotebooks();
}

function selectNote(id) {
  activeNoteId = id;
  renderNotebooks();
}

function openCreateNotebookModal() {
  document.getElementById('nbNewIcon').value = '📓';
  document.getElementById('nbNewTitle').value = '';
  document.getElementById('nbNewSubject').value = 'Genel';
  openModal('nbCreateModal');
  setTimeout(() => document.getElementById('nbNewTitle')?.focus(), 80);
}

function saveNewNotebookForm(e) {
  e.preventDefault();
  const icon = document.getElementById('nbNewIcon').value.trim() || '📓';
  const title = document.getElementById('nbNewTitle').value.trim();
  const subject = document.getElementById('nbNewSubject').value.trim() || 'Genel';
  if (!title) return;
  createNotebookObject({ icon, title, subject });
  closeModal('nbCreateModal');
  renderNotebooks();
  showToast(`"${title}" not defteri oluşturuldu! 📓`);
}

function deleteActiveNotebook() {
  const nb = nbData.notebooks.find(n => n.id === activeNotebookId);
  if (!nb) return;
  if (nbData.notebooks.length <= 1) {
    showToast('En az bir not defteri kalmalıdır.');
    return;
  }
  if (!confirm(`"${nb.title}" defteri ve içindeki tüm notlar silinsin mi?`)) return;
  nbData.notebooks = nbData.notebooks.filter(x => x.id !== nb.id);
  activeNotebookId = nbData.notebooks[0]?.id || null;
  activeNoteId = null;
  saveNotebookData();
  renderNotebooks();
  showToast('Not defteri silindi.');
}

function createNewNoteInActiveNotebook() {
  const nb = nbData.notebooks.find(n => n.id === activeNotebookId);
  if (!nb) return;
  const note = {
    id: 'note_' + uid(),
    title: 'Yeni Not',
    content: '',
    tags: [],
    mindMap: null,
    visual: null,
    updatedAt: Date.now()
  };
  nb.notes.unshift(note);
  activeNoteId = note.id;
  saveNotebookData();
  renderNotebooks();
  setTimeout(() => document.getElementById('nbEditTitle')?.focus(), 60);
}

function autosaveActiveNote() {
  const { note } = getActiveNotebookAndNote();
  if (!note) return;
  const tEl = document.getElementById('nbEditTitle');
  const cEl = document.getElementById('nbEditContent');
  if (tEl) note.title = tEl.value;
  if (cEl) note.content = cEl.value;
  note.updatedAt = Date.now();
  saveNotebookData();
  const activePill = document.querySelector('.nb-note-pill.active div');
  if (activePill) activePill.textContent = note.title || 'Adsız Not';
}

function deleteActiveNote() {
  const { nb, note } = getActiveNotebookAndNote();
  if (!nb || !note) return;
  if (!confirm(`"${note.title}" notu silinsin mi?`)) return;
  nb.notes = nb.notes.filter(x => x.id !== note.id);
  activeNoteId = nb.notes[0]?.id || null;
  saveNotebookData();
  renderNotebooks();
}

function clearActiveNoteMedia(field) {
  const { note } = getActiveNotebookAndNote();
  if (!note) return;
  note[field] = null;
  saveNotebookData();
  renderNotebooks();
}

function openActiveNoteMindMapLightbox() {
  const { note } = getActiveNotebookAndNote();
  if (!note || !note.mindMap) return;
  openVisualLightbox('svg', renderMindMapSVG(note.mindMap), `Zihin Haritası — ${note.mindMap.root}`);
}

function downloadActiveNoteMindMap() {
  const { note } = getActiveNotebookAndNote();
  if (!note || !note.mindMap) return;
  downloadSvgStringAsPng(renderMindMapSVG(note.mindMap), `${note.mindMap.root || 'zihin_haritasi'}.png`);
}

function openActiveNoteVisualLightbox() {
  const { note } = getActiveNotebookAndNote();
  if (!note || !note.visual) return;
  openVisualLightbox(
    note.visual.kind === 'image' ? 'image' : 'svg',
    note.visual.kind === 'image' ? note.visual.dataUrl : note.visual.svg,
    note.visual.title || note.title
  );
}

async function generateMindMapForActiveNote() {
  const { note } = getActiveNotebookAndNote();
  if (!note) return;
  const topic = note.title || prompt('Zihin haritası çıkarılacak konu nedir?');
  if (!topic) return;
  const btn = document.getElementById('nbGenMmBtn');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Oluşturuluyor...'; }
  try {
    const mm = await generateMindMapWithGemini(topic, note.content || '');
    note.mindMap = mm;
    note.updatedAt = Date.now();
    saveNotebookData();
    renderNotebooks();
    showToast('Zihin haritası oluşturuldu! 🧠✨');
  } catch (err) {
    showToast('Zihin haritası hatası: ' + err.message);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '🧠 AI Zihin Haritası'; }
  }
}

async function generateVisualForActiveNote() {
  const { note } = getActiveNotebookAndNote();
  if (!note) return;
  const customPrompt = prompt('Nasıl bir görsel veya ders şeması oluşturulsun?', `${note.title} konusunda açıklayıcı, estetik eğitim görseli ve şeması`);
  if (!customPrompt || !customPrompt.trim()) return;
  const btn = document.getElementById('nbGenVisBtn');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Çiziliyor...'; }
  try {
    const vis = await generateVisualWithGemini(customPrompt.trim(), { title: note.title });
    note.visual = vis;
    note.updatedAt = Date.now();
    saveNotebookData();
    renderNotebooks();
    showToast('AI görseli oluşturuldu! 🎨✨');
  } catch (err) {
    showToast('Görsel oluşturulamadı: ' + err.message);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '🎨 AI Görsel / Şema'; }
  }
}

function askAssistantAboutActiveNote() {
  const { note } = getActiveNotebookAndNote();
  if (!note) return;
  toggleChat(true);
  sendQuickChat(`Not defterimdeki "${note.title}" notumu inceleyip eksiklerini tamamlar veya bana 3 hızlı soru sorar mısın?`);
}
// === [BITIS: NOT_DEFTERI_MODULU] ===
