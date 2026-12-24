// =========================================================
// MODUL: companion.js — Canlı Tam Vücut Anime Motoru (16 Duygu, Live2D-Tarzı Rig,
//                       Sürükle-Bırak, Fare Baş/Göz Takibi & Karakter Atölyesi)
// Unity karşılığı: CharacterController / LiveRig / CustomizationUI
// =========================================================

/* =========================================================
   7. EXPRESSIVE FULL-BODY ANIME COMPANION SVG ENGINE (v3 LIVING RIG)
   ========================================================= */
function darkenHex(hex, amount = 28) {
  let c = String(hex || '#f48fb1').replace('#', '');
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  if (c.length !== 6) c = 'f48fb1';
  const num = parseInt(c, 16);
  const r = Math.max(0, (num >> 16) - amount);
  const g = Math.max(0, ((num >> 8) & 255) - amount);
  const b = Math.max(0, (num & 255) - amount);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function lightenHex(hex, amount = 34) {
  let c = String(hex || '#f48fb1').replace('#', '');
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  if (c.length !== 6) c = 'f48fb1';
  const num = parseInt(c, 16);
  const r = Math.min(255, (num >> 16) + amount);
  const g = Math.min(255, ((num >> 8) & 255) + amount);
  const b = Math.min(255, (num & 255) + amount);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

const VALID_COMPANION_MOODS = [
  'normal', 'happy', 'excited', 'focus', 'shy', 'smug',
  'love', 'affectionate', 'playful', 'surprised', 'laughing',
  'pouting', 'angry', 'thinking', 'sad', 'sleepy'
];

const MOOD_META = [
  { id: 'normal',       label: '😊 Normal' },
  { id: 'happy',        label: '🥰 Mutlu' },
  { id: 'excited',      label: '🤩 Heyecanlı' },
  { id: 'laughing',     label: '😂 Kahkaha' },
  { id: 'love',         label: '😍 Aşık' },
  { id: 'affectionate', label: '💞 Şefkatli' },
  { id: 'playful',      label: '😜 Şakacı' },
  { id: 'smug',         label: '😏 Sırıtma' },
  { id: 'shy',          label: '😳 Utangaç' },
  { id: 'surprised',    label: '😮 Şaşkın' },
  { id: 'pouting',      label: '😤 Nazlı' },
  { id: 'angry',        label: '💢 Sinirli' },
  { id: 'focus',        label: '🔥 Odak' },
  { id: 'thinking',     label: '💭 Düşünceli' },
  { id: 'sad',          label: '🥺 Üzgün' },
  { id: 'sleepy',       label: '😴 Uykulu' }
];

const HAIR_STYLE_LIST = [
  { id: 'sleek_bob',     label: '✨ Parlak Anime Bob' },
  { id: 'messy_bun',     label: '💫 Dağınık Ense Topuz' },
  { id: 'layered_short', label: '❄️ Katlı Kısa Kesim' },
  { id: 'long',          label: 'Uzun Düz' },
  { id: 'twintails',     label: 'Çift At Kuyruğu' },
  { id: 'wavy',          label: 'Dalgalı Uzun' },
  { id: 'bob',           label: 'Kısa Bob' },
  { id: 'ponytail',      label: 'At Kuyruğu' },
  { id: 'hime',          label: 'Hime Kesim' },
  { id: 'buns',          label: 'Çift Topuz' },
  { id: 'wolf',          label: 'Wolf Cut' },
  { id: 'braid',         label: 'Yan Örgü' }
];

const EYE_STYLE_LIST = [
  { id: 'classic', label: 'Klasik' },
  { id: 'cat',     label: 'Kedi Gözü' },
  { id: 'gentle',  label: 'Yumuşak' },
  { id: 'sharp',   label: 'Keskin / Cool' },
  { id: 'sparkle', label: 'Yıldızlı' }
];

const OUTFIT_LIST = [
  { id: 'lace_goth',        label: '🖤 Dantel Elbise & Jartiyer' },
  { id: 'idol_street',      label: '⭐ İdol Sokak & Bot' },
  { id: 'bomber_crop',      label: '🔥 Bomber Ceket & Crop' },
  { id: 'denim_chic',       label: '👖 Kot Ceket & Crop' },
  { id: 'offshoulder_knit', label: '❄️ Açık Omuz Triko' },
  { id: 'plaid_slit',       label: '🎸 Yırtmaçlı Ekose' },
  { id: 'boho_chiffon',     label: '🎀 Şifon & Katlı Elbise' },
  { id: 'evening_dress',    label: '💃 Gece Elbisesi' },
  { id: 'office',           label: '👔 Şık Ofis' },
  { id: 'leather_jacket',   label: '🖤 Deri Ceket' },
  { id: 'kimono_modern',    label: '🌺 Modern Kimono' },
  { id: 'sailor',           label: '🎀 Okul Üniforması' },
  { id: 'blazer',           label: '🏫 Akademi Ceket' },
  { id: 'hoodie',           label: '🎧 Lo-Fi Hoodie' },
  { id: 'cardigan',         label: '🧶 Örgü Hırka' },
  { id: 'yukata',           label: '👘 Kyoto Yukata' },
  { id: 'mage',             label: '✨ Yıldız Büyücü' },
  { id: 'maid',             label: '🍰 Kafe Maid' },
  { id: 'streetwear',       label: '🛹 Streetwear' },
  { id: 'gothic',           label: '🖤 Gotik Lolita' },
  { id: 'cyber',            label: '⚡ Siber Neon' },
  { id: 'sporty',           label: '🏃 Spor Takım' },
  { id: 'pajama',           label: '🌙 Pijama' },
  { id: 'sundress',         label: '🌻 Yazlık Elbise' },
  { id: 'trench',           label: '🧥 Kışlık Trençkot' }
];

const LEGWEAR_LIST = [
  { id: 'thighhigh', label: 'Diz Üstü' },
  { id: 'knee',      label: 'Diz Altı' },
  { id: 'ankle',     label: 'Kısa Çorap' },
  { id: 'tights',    label: 'Tayt / Külotlu' },
  { id: 'bare',      label: 'Çorapsız' }
];

const SHOE_LIST = [
  { id: 'loafers',  label: 'Makosen' },
  { id: 'sneakers', label: 'Spor Ayakkabı' },
  { id: 'boots',    label: 'Kısa Bot' },
  { id: 'maryjane', label: 'Topuklu / Tokalı' },
  { id: 'slippers', label: 'Terlik / Sandalet' }
];

const ACCESSORY_LIST = [
  { id: 'none',            label: 'Yok' },
  { id: 'head_sunglasses', label: '🕶️ Başta Güneş Gözlüğü' },
  { id: 'headband',        label: '🎀 Saç Bandı' },
  { id: 'choker',          label: '🖤 Choker Kolye' },
  { id: 'earrings',        label: '✨ Halka Küpe' },
  { id: 'sakura',          label: '🌸 Sakura Toka' },
  { id: 'cat',             label: '🐱 Kedi Kulağı' },
  { id: 'fox',             label: '🦊 Tilki Kulağı' },
  { id: 'bunny',           label: '🐰 Tavşan Kulağı' },
  { id: 'headphones',      label: '🎧 Kulaklık' },
  { id: 'ribbon',          label: '🎀 Kurdele' },
  { id: 'star',            label: '⭐ Yıldız Toka' },
  { id: 'beret',           label: '🎨 Bere' },
  { id: 'halo',            label: '😇 Melek Halesi' },
  { id: 'horns',           label: '😈 Mini Boynuz' },
  { id: 'witchhat',        label: '🧙‍♀️ Cadı Şapkası' },
  { id: 'crown',           label: '👑 Mini Taç' }
];

const EYEWEAR_LIST = [
  { id: 'none',           label: 'Yok' },
  { id: 'round',          label: '👓 Yuvarlak Gözlük' },
  { id: 'cat_glasses',    label: '🕶️ Güneş Gözlüğü' },
  { id: 'bandaid',        label: '🩹 Burun Bandı' },
  { id: 'blush_stickers', label: '⭐ Yanak Yıldızı' }
];

const BACK_ACC_LIST = [
  { id: 'none',        label: 'Yok' },
  { id: 'cat_tail',    label: '🐱 Kedi Kuyruğu' },
  { id: 'fox_tail',    label: '🦊 Tilki Kuyruğu' },
  { id: 'angel_wings', label: '👼 Melek Kanadı' },
  { id: 'devil_wings', label: '😈 Şeytan Kanadı' },
  { id: 'aura',        label: '✨ Yıldız Halesi' }
];

const PROP_LIST = [
  { id: 'none',    label: 'Yok' },
  { id: 'coffee',  label: '☕ Kahve / Matcha' },
  { id: 'book',    label: '📖 Kitap / Defter' },
  { id: 'boba',    label: '🧋 Boba Tea' },
  { id: 'wand',    label: '🪄 Yıldız Asa' },
  { id: 'gamepad', label: '🎮 Gamepad' },
  { id: 'plushie', label: '🧸 Peluş Kedi' },
  { id: 'katana',  label: '🗡️ Katana' }
];

let activeStudioTab = 'look';
let editingCustomPersonaId = '';
let blinkTimer = null;
let idleLifeTimer = null;
let talkingTimer = null;
let typingMoodTimer = null;
let companionDragMoved = false;
let companionDragging = false;
let lastStreamMoodShiftAt = 0;

function getSkinPalette(skinId) {
  const list = typeof SKIN_TONES !== 'undefined' ? SKIN_TONES : [];
  return list.find(s => s.id === skinId) || {
    id: 'fair', top: '#fff1e8', bottom: '#ffe0d1', neck: '#f5c9b5', stroke: '#d9a796'
  };
}

function getActivePersonaInfo() {
  const c = state.companion || {};
  const list = typeof PERSONA_PRESETS !== 'undefined' ? PERSONA_PRESETS : [];
  if (c.personality === 'custom') {
    const customs = Array.isArray(c.customPersonas) ? c.customPersonas : [];
    const activeCustom = customs.find(p => p.id === c.activeCustomPersonaId) || customs[0] || null;
    if (activeCustom) {
      return {
        id: 'custom',
        label: `✍️ ${activeCustom.name}`,
        prompt: activeCustom.prompt || '',
        style: activeCustom.style || '',
        custom: activeCustom
      };
    }
  }
  const found = list.find(p => p.id === c.personality) || list[0] || {
    id: 'cheerful',
    label: '🌸 Neşeli & Samimi',
    prompt: 'Neşeli, samimi ve destekleyici bir arkadaş gibi konuş.'
  };
  return { ...found, custom: null };
}

function buildArticulatedArmsSvg(mood, skin, sleeveCol, sleeveStroke, isShortSleeve, propSvg) {
  // Custom expressive arm paths (natural bent elbows, palms, gestures per emotion!)
  let lPath = 'M94,182 Q76,210 80,244';
  let lHand = { x: 80, y: 247 };
  let rPath = 'M146,182 Q164,210 160,244';
  let rHand = { x: 160, y: 247 };
  let lSleeve = 'M94,182 Q84,194 81,208';
  let rSleeve = 'M146,182 Q156,194 159,208';

  if (mood === 'happy' || mood === 'playful') {
    lPath = 'M94,182 Q75,212 83,242';
    lHand = { x: 83, y: 245 };
    rPath = 'M146,182 Q176,178 184,136';
    rHand = { x: 184, y: 132 };
    rSleeve = 'M146,182 Q162,180 172,166';
  } else if (mood === 'excited' || mood === 'laughing') {
    lPath = 'M94,182 Q62,172 56,126';
    lHand = { x: 56, y: 122 };
    lSleeve = 'M94,182 Q76,176 68,158';
    rPath = 'M146,182 Q178,172 184,126';
    rHand = { x: 184, y: 122 };
    rSleeve = 'M146,182 Q164,176 172,158';
  } else if (mood === 'love' || mood === 'surprised') {
    lPath = 'M94,182 Q68,178 82,146';
    lHand = { x: 84, y: 143 };
    lSleeve = 'M94,182 Q78,180 78,164';
    rPath = 'M146,182 Q172,178 158,146';
    rHand = { x: 156, y: 143 };
    rSleeve = 'M146,182 Q162,180 162,164';
  } else if (mood === 'affectionate') {
    lPath = 'M94,182 Q62,196 50,218';
    lHand = { x: 48, y: 221 };
    lSleeve = 'M94,182 Q76,190 66,202';
    rPath = 'M146,182 Q178,196 190,218';
    rHand = { x: 192, y: 221 };
    rSleeve = 'M146,182 Q164,190 174,202';
  } else if (mood === 'shy') {
    lPath = 'M94,182 Q82,216 108,236';
    lHand = { x: 111, y: 237 };
    rPath = 'M146,182 Q158,216 132,236';
    rHand = { x: 129, y: 237 };
  } else if (mood === 'thinking') {
    lPath = 'M94,182 Q78,214 96,238';
    lHand = { x: 98, y: 239 };
    rPath = 'M146,182 Q166,198 134,158';
    rHand = { x: 132, y: 155 };
    rSleeve = 'M146,182 Q158,192 152,176';
  } else if (mood === 'smug' || mood === 'pouting') {
    lPath = 'M94,182 Q66,206 94,232';
    lHand = { x: 96, y: 232 };
    rPath = 'M146,182 Q174,206 146,232';
    rHand = { x: 144, y: 232 };
  } else if (mood === 'focus' || mood === 'angry') {
    lPath = 'M94,182 Q68,202 74,232';
    lHand = { x: 75, y: 234 };
    rPath = 'M146,182 Q174,194 166,154';
    rHand = { x: 165, y: 150 };
    rSleeve = 'M146,182 Q164,188 168,172';
  } else if (mood === 'sad' || mood === 'sleepy') {
    lPath = 'M94,184 Q82,216 86,248';
    lHand = { x: 86, y: 251 };
    rPath = 'M146,184 Q158,216 154,248';
    rHand = { x: 154, y: 251 };
  }

  const propOffset = propSvg
    ? `<g transform="translate(${rHand.x - 160},${rHand.y - 247})">${propSvg}</g>`
    : '';

  const armStrokeMain = isShortSleeve ? skin.bottom : sleeveCol;
  const armStrokeEdge = isShortSleeve ? skin.stroke : sleeveStroke;

  return {
    left: `
      <g class="rig-arm-l">
        <path d="${lPath}" fill="none" stroke="${armStrokeEdge}" stroke-width="17" stroke-linecap="round"/>
        <path d="${lPath}" fill="none" stroke="${armStrokeMain}" stroke-width="14" stroke-linecap="round"/>
        ${isShortSleeve ? `<path d="${lSleeve}" fill="none" stroke="${sleeveCol}" stroke-width="16.5" stroke-linecap="round"/>` : ''}
        <circle cx="${lHand.x}" cy="${lHand.y}" r="7.5" fill="${skin.bottom}" stroke="${skin.stroke}" stroke-width="1.3"/>
      </g>
    `,
    right: `
      <g class="rig-arm-r">
        <path d="${rPath}" fill="none" stroke="${armStrokeEdge}" stroke-width="17" stroke-linecap="round"/>
        <path d="${rPath}" fill="none" stroke="${armStrokeMain}" stroke-width="14" stroke-linecap="round"/>
        ${isShortSleeve ? `<path d="${rSleeve}" fill="none" stroke="${sleeveCol}" stroke-width="16.5" stroke-linecap="round"/>` : ''}
        <circle cx="${rHand.x}" cy="${rHand.y}" r="7.5" fill="${skin.bottom}" stroke="${skin.stroke}" stroke-width="1.3"/>
        ${propOffset}
      </g>
    `
  };
}

function getActiveStudioSpriteModel(cfg) {
  const list = typeof STUDIO_SPRITE_MODELS !== 'undefined' ? STUDIO_SPRITE_MODELS : [];
  return list.find(m => m.id === (cfg?.studioModel || 'claire_3d')) || list[0] || {
    id: 'claire_3d', category: 'praktika_3d', name: 'Claire', tag: 'Praktika 3D', src: 'assets/characters/claire_3d.png', facePos: '50% 26%'
  };
}

function buildStudioSpriteHtml(cfg, mood = 'normal', mode = 'full') {
  const model = getActiveStudioSpriteModel(cfg);
  if (mode === 'portrait') {
    return `
      <div class="studio-sprite-avatar">
        <img src="${model.src}" alt="${esc(cfg?.name || model.name)}" style="object-position:${model.facePos || '50% 26%'};" draggable="false">
      </div>
    `;
  }
  return `
    <div class="studio-sprite-stage">
      <div class="studio-sprite-parallax">
        <div class="studio-sprite-rig">
          <img src="${model.src}" alt="${esc(cfg?.name || model.name)}" class="studio-sprite-img" draggable="false">
        </div>
      </div>
      <div class="studio-sprite-shadow"></div>
    </div>
  `;
}

function buildAnimeSVG(cfg, mood = 'normal', idPrefix = 'main', mode = 'full') {
  const c = cfg || state.companion;
  if (!c || c.artStyle === 'live_25d' || c.artStyle === 'studio_sprite') {
    return buildStudioSpriteHtml(c, mood, mode);
  }
  if (c.artStyle === 'vn' && typeof buildVisualNovelAnimeSVG === 'function') {
    return buildVisualNovelAnimeSVG(c, mood, idPrefix, mode);
  }
  const hc = c.hairColor || '#f48fb1';
  const hcDark = darkenHex(hc, 38);
  const hcLight = lightenHex(hc, 42);
  const ec = c.eyeColor || '#c2185b';
  const ecDark = darkenHex(ec, 45);
  const oc = cfg.outfitColor || '#3b4c7a';
  const ocDark = darkenHex(oc, 32);
  const ocLight = lightenHex(oc, 36);
  const ac = cfg.accentColor || '#e15b91';
  const acDark = darkenHex(ac, 30);
  const acLight = lightenHex(ac, 36);
  const skin = getSkinPalette(cfg.skinTone);
  const eyeStyle = cfg.eyeStyle || 'classic';
  const chibiOutfitFallback = {
    lace_goth: 'gothic', idol_street: 'sailor', bomber_crop: 'leather_jacket',
    denim_chic: 'streetwear', offshoulder_knit: 'cardigan', plaid_slit: 'office', boho_chiffon: 'sundress'
  };
  const outfit = chibiOutfitFallback[cfg.outfit] || cfg.outfit || 'sailor';
  const legwear = cfg.legwear || 'thighhigh';
  const shoes = cfg.shoes || 'loafers';
  const backAcc = cfg.backAcc || 'none';
  const prop = cfg.prop || 'none';
  const accessory = cfg.accessory === 'glasses' ? 'none' : (cfg.accessory || 'none');
  const eyewear = cfg.eyewear || (cfg.accessory === 'glasses' ? 'round' : 'none');

  // 1. Back Accessories (Wings, Tails, Aura)
  let backAccSvg = '';
  if (backAcc === 'angel_wings') {
    backAccSvg = `
      <g class="rig-wings">
        <path d="M96,192 C54,158 24,174 32,208 C38,224 56,226 68,224 C50,236 52,256 76,252 C88,248 96,232 100,218 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
        <path d="M144,192 C186,158 216,174 208,208 C202,224 184,226 172,224 C190,236 188,256 164,252 C152,248 144,232 140,218 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
      </g>
    `;
  } else if (backAcc === 'devil_wings') {
    backAccSvg = `
      <g class="rig-wings">
        <path d="M98,196 C66,164 36,168 28,194 C44,198 52,210 46,224 C62,218 72,226 74,238 C86,230 94,222 100,214 Z" fill="#2d1b36" stroke="#140c1a" stroke-width="2"/>
        <path d="M142,196 C174,164 204,168 212,194 C196,198 188,210 194,224 C178,218 168,226 166,238 C154,230 146,222 140,214 Z" fill="#2d1b36" stroke="#140c1a" stroke-width="2"/>
      </g>
      <g class="rig-tail">
        <path d="M138,266 C168,278 192,262 192,238" fill="none" stroke="#2d1b36" stroke-width="4.5" stroke-linecap="round"/>
        <polygon points="192,230 184,244 200,244" fill="${ac}"/>
      </g>
    `;
  } else if (backAcc === 'cat_tail') {
    backAccSvg = `
      <g class="rig-tail">
        <path d="M140,264 C172,274 196,256 194,226 C193,214 182,212 182,222 C182,244 166,258 142,254" fill="${hc}" stroke="${hcDark}" stroke-width="2" stroke-linecap="round"/>
      </g>
    `;
  } else if (backAcc === 'fox_tail') {
    backAccSvg = `
      <g class="rig-tail">
        <path d="M136,268 C178,284 214,254 204,210 C196,196 174,204 168,224 C162,242 152,252 136,254 Z" fill="${hc}" stroke="${hcDark}" stroke-width="2"/>
        <path d="M196,204 C204,210 206,224 202,234 C192,230 186,222 182,212 C186,204 192,202 196,204 Z" fill="#ffffff" opacity="0.92"/>
      </g>
    `;
  } else if (backAcc === 'aura') {
    backAccSvg = `
      <g class="chibi-aura">
        <circle cx="120" cy="190" r="88" fill="none" stroke="${ac}" stroke-width="2.2" stroke-dasharray="6 7" opacity="0.65"/>
        <circle cx="120" cy="190" r="76" fill="none" stroke="${acLight}" stroke-width="1.4" opacity="0.45"/>
        <polygon points="120,96 123,104 131,104 125,109 127,117 120,112 113,117 115,109 109,104 117,104" fill="#fbbf24" opacity="0.8"/>
      </g>
    `;
  }

  // 2. Back Hair (9 styles)
  let backHair = '';
  const hs = cfg.hairStyle || 'long';
  if (hs === 'long') {
    backHair = `<path d="M60,92 C48,148 44,214 58,266 C82,276 158,276 182,266 C196,214 192,148 180,92 C172,48 148,34 120,34 C92,34 68,48 60,92 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="2"/>`;
  } else if (hs === 'twintails') {
    backHair = `
      <path d="M64,96 C32,110 18,176 30,248 C44,238 56,206 64,162 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="2"/>
      <path d="M176,96 C208,110 222,176 210,248 C196,238 184,206 176,162 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="2"/>
      <circle cx="60" cy="96" r="8" fill="${ac}" stroke="${acDark}" stroke-width="1.5"/>
      <circle cx="180" cy="96" r="8" fill="${ac}" stroke="${acDark}" stroke-width="1.5"/>
      <path d="M64,92 C60,136 66,164 82,176 L158,176 C174,164 180,136 176,92 C170,48 148,34 120,34 C92,34 70,48 64,92 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="2"/>
    `;
  } else if (hs === 'wavy') {
    backHair = `<path d="M60,92 C44,126 56,156 44,192 C36,222 50,256 66,272 C96,282 144,282 174,272 C190,256 204,222 196,192 C184,156 196,126 180,92 C172,48 148,34 120,34 C92,34 68,48 60,92 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="2"/>`;
  } else if (hs === 'ponytail') {
    backHair = `
      <path d="M144,58 C184,48 206,94 198,164 C194,198 182,226 168,242 C164,204 172,158 158,116 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="2"/>
      <ellipse cx="152" cy="64" rx="10" ry="6" transform="rotate(-24 152 64)" fill="${ac}" stroke="${acDark}" stroke-width="1.5"/>
      <path d="M64,92 C60,132 68,158 84,168 L156,168 C172,158 180,132 176,92 C170,48 148,34 120,34 C92,34 70,48 64,92 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="2"/>
    `;
  } else if (hs === 'hime') {
    backHair = `<path d="M58,92 L50,276 L190,276 L182,92 C174,48 148,34 120,34 C92,34 66,48 58,92 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="2"/>`;
  } else if (hs === 'buns') {
    backHair = `
      <circle cx="62" cy="58" r="22" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="2"/>
      <circle cx="178" cy="58" r="22" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="2"/>
      <path d="M50,72 Q62,80 74,72" fill="none" stroke="${ac}" stroke-width="4" stroke-linecap="round"/>
      <path d="M166,72 Q178,80 190,72" fill="none" stroke="${ac}" stroke-width="4" stroke-linecap="round"/>
      <path d="M64,94 C60,132 68,156 84,166 L156,166 C172,156 180,132 176,94 C170,48 148,34 120,34 C92,34 70,48 64,94 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="2"/>
    `;
  } else if (hs === 'wolf') {
    backHair = `<path d="M60,92 C48,128 48,162 42,188 L60,178 L54,212 L74,196 L84,216 L156,216 L166,196 L186,212 L180,178 L198,188 C192,162 192,128 180,92 C172,48 148,34 120,34 C92,34 68,48 60,92 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="2" stroke-linejoin="round"/>`;
  } else if (hs === 'braid') {
    backHair = `
      <path d="M62,92 C58,136 66,164 82,176 L158,176 C174,164 182,136 178,92 C172,48 148,34 120,34 C92,34 68,48 62,92 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="2"/>
      <g>
        <ellipse cx="166" cy="176" rx="11" ry="13" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.8"/>
        <ellipse cx="164" cy="196" rx="10" ry="12" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.8"/>
        <ellipse cx="161" cy="215" rx="9" ry="11" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.8"/>
        <ellipse cx="158" cy="233" rx="8" ry="10" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.8"/>
        <path d="M150,242 L158,262 L166,242 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.6"/>
        <rect x="151" y="238" width="14" height="5" rx="2.5" fill="${ac}"/>
      </g>
    `;
  } else {
    backHair = `<path d="M60,92 C54,132 62,160 80,172 L160,172 C178,160 186,132 180,92 C172,48 148,34 120,34 C92,34 68,48 60,92 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="2"/>`;
  }

  // 3. Independent Left & Right Articulated Legs + Legwear + Shoes!
  const sockCol = (outfit === 'gothic' || outfit === 'cyber' || outfit === 'maid') ? '#1e1b2e' : '#ffffff';
  const sockStroke = (sockCol === '#ffffff') ? '#cbd5e1' : '#0f172a';

  const makeSock = (side) => {
    const x1 = side === 'L' ? 97 : 127;
    const x2 = side === 'L' ? 113 : 143;
    const bx1 = side === 'L' ? 98 : 128;
    const bx2 = side === 'L' ? 112 : 142;
    if (legwear === 'thighhigh') {
      return `<path d="M${x1},298 L${x2},298 L${bx2},360 L${bx1},360 Z" fill="${sockCol}" stroke="${sockStroke}" stroke-width="1.3"/><rect x="${x1}" y="298" width="16" height="4" fill="${ac}"/>`;
    }
    if (legwear === 'knee') {
      return `<path d="M${bx1},324 L${bx2},324 L${bx2},360 L${bx1},360 Z" fill="${sockCol}" stroke="${sockStroke}" stroke-width="1.3"/><rect x="${bx1}" y="324" width="14" height="3.5" fill="${ac}"/>`;
    }
    if (legwear === 'ankle') {
      return `<path d="M${bx1},346 L${bx2},346 L${bx2},360 L${bx1},360 Z" fill="${sockCol}" stroke="${sockStroke}" stroke-width="1.2"/>`;
    }
    if (legwear === 'tights') {
      return `<path d="M${x1 - 1},274 L${x2 + 1},274 L${bx2},360 L${bx1},360 Z" fill="${ocDark}" opacity="0.72"/>`;
    }
    return '';
  };

  const makeShoe = (side) => {
    if (side === 'L') {
      if (shoes === 'sneakers') return `<path d="M91,364 C91,357 98,354 113,356 L114,372 C114,376 110,378 102,378 L93,378 C89,378 88,372 91,364 Z" fill="${ac}" stroke="${acDark}" stroke-width="1.6"/><rect x="89" y="373" width="25" height="5" rx="2.5" fill="#ffffff"/>`;
      if (shoes === 'boots') return `<path d="M96,334 L114,334 L114,376 C114,379 109,380 101,380 L92,380 C88,380 88,372 92,364 L96,356 Z" fill="${ocDark}" stroke="#0f172a" stroke-width="1.6"/><line x1="99" y1="344" x2="110" y2="344" stroke="${ac}" stroke-width="2" stroke-linecap="round"/><line x1="99" y1="352" x2="110" y2="352" stroke="${ac}" stroke-width="2" stroke-linecap="round"/>`;
      if (shoes === 'maryjane') return `<path d="M92,366 C92,358 99,356 113,358 L114,375 C114,378 109,380 101,380 L93,380 C89,380 89,374 92,366 Z" fill="#1e1b2e" stroke="#0f172a" stroke-width="1.5"/><line x1="96" y1="363" x2="113" y2="363" stroke="${ac}" stroke-width="3" stroke-linecap="round"/>`;
      if (shoes === 'slippers') return `<rect x="90" y="370" width="24" height="8" rx="4" fill="${acLight}" stroke="${acDark}" stroke-width="1.4"/><path d="M95,370 Q102,360 110,370" fill="none" stroke="${ac}" stroke-width="3.5" stroke-linecap="round"/>`;
      return `<path d="M92,365 C92,358 99,356 113,357 L114,374 C114,378 109,379 101,379 L93,379 C89,379 89,373 92,365 Z" fill="#5c3a28" stroke="#362015" stroke-width="1.6"/>`;
    } else {
      if (shoes === 'sneakers') return `<path d="M149,364 C149,357 142,354 127,356 L126,372 C126,376 130,378 138,378 L147,378 C151,378 152,372 149,364 Z" fill="${ac}" stroke="${acDark}" stroke-width="1.6"/><rect x="126" y="373" width="25" height="5" rx="2.5" fill="#ffffff"/>`;
      if (shoes === 'boots') return `<path d="M144,334 L126,334 L126,376 C126,379 131,380 139,380 L148,380 C152,380 152,372 148,364 L144,356 Z" fill="${ocDark}" stroke="#0f172a" stroke-width="1.6"/><line x1="130" y1="344" x2="141" y2="344" stroke="${ac}" stroke-width="2" stroke-linecap="round"/><line x1="130" y1="352" x2="141" y2="352" stroke="${ac}" stroke-width="2" stroke-linecap="round"/>`;
      if (shoes === 'maryjane') return `<path d="M148,366 C148,358 141,356 127,358 L126,375 C126,378 131,380 139,380 L147,380 C151,380 151,374 148,366 Z" fill="#1e1b2e" stroke="#0f172a" stroke-width="1.5"/><line x1="127" y1="363" x2="144" y2="363" stroke="${ac}" stroke-width="3" stroke-linecap="round"/>`;
      if (shoes === 'slippers') return `<rect x="126" y="370" width="24" height="8" rx="4" fill="${acLight}" stroke="${acDark}" stroke-width="1.4"/><path d="M130,370 Q138,360 145,370" fill="none" stroke="${ac}" stroke-width="3.5" stroke-linecap="round"/>`;
      return `<path d="M148,365 C148,358 141,356 127,357 L126,374 C126,378 131,379 139,379 L147,379 C151,379 151,373 148,365 Z" fill="#5c3a28" stroke="#362015" stroke-width="1.6"/>`;
    }
  };

  let legsSvg = '';
  if (outfit === 'streetwear' || outfit === 'pajama') {
    const pantCol = outfit === 'streetwear' ? ocDark : ocLight;
    const pantStroke = outfit === 'streetwear' ? '#0f172a' : ocDark;
    legsSvg = `
      <g class="rig-leg-l">
        <path d="M94,254 L117,254 L115,356 L93,356 Z" fill="${pantCol}" stroke="${pantStroke}" stroke-width="1.7" stroke-linejoin="round"/>
        ${outfit === 'streetwear' ? `<rect x="93" y="294" width="12" height="18" rx="3" fill="${oc}" stroke="${pantStroke}" stroke-width="1.2"/>` : `<circle cx="104" cy="285" r="3" fill="${ac}" opacity="0.8"/>`}
        ${makeShoe('L')}
      </g>
      <g class="rig-leg-r">
        <path d="M123,254 L146,254 L147,356 L125,356 Z" fill="${pantCol}" stroke="${pantStroke}" stroke-width="1.7" stroke-linejoin="round"/>
        ${outfit === 'streetwear' ? `<rect x="135" y="294" width="12" height="18" rx="3" fill="${oc}" stroke="${pantStroke}" stroke-width="1.2"/>` : `<circle cx="136" cy="312" r="3" fill="${ac}" opacity="0.8"/>`}
        ${makeShoe('R')}
      </g>
    `;
  } else {
    legsSvg = `
      <g class="rig-leg-l">
        <path d="M96,268 L114,268 L112,364 L98,364 Z" fill="url(#${idPrefix}_skin)" stroke="${skin.stroke}" stroke-width="1.4"/>
        ${makeSock('L')}
        ${makeShoe('L')}
      </g>
      <g class="rig-leg-r">
        <path d="M126,268 L144,268 L142,364 L128,364 Z" fill="url(#${idPrefix}_skin)" stroke="${skin.stroke}" stroke-width="1.4"/>
        ${makeSock('R')}
        ${makeShoe('R')}
      </g>
    `;
  }

  // 4. Held Prop & Articulated Arms
  const sleeveColorMap = {
    sailor: '#ffffff', blazer: oc, hoodie: oc, cardigan: oc, yukata: oc,
    mage: oc, maid: '#1e1b2e', streetwear: oc, gothic: oc, cyber: oc,
    sporty: oc, pajama: ocLight, sundress: skin.bottom, trench: oc,
    evening_dress: skin.bottom, office: '#ffffff', leather_jacket: '#18181b', kimono_modern: oc
  };
  const sleeveCol = sleeveColorMap[outfit] || oc;
  const sleeveStroke = (outfit === 'sundress' || outfit === 'evening_dress') ? skin.stroke : (outfit === 'leather_jacket' ? '#09090b' : ocDark);
  const isShortSleeve = outfit === 'sundress' || outfit === 'evening_dress' || outfit === 'maid' || outfit === 'sailor';

  let propSvg = '';
  if (prop === 'coffee') {
    propSvg = `<g transform="translate(158,236)"><path d="M-8,0 L8,0 L6,18 L-6,18 Z" fill="#ffffff" stroke="#78350f" stroke-width="1.5"/><rect x="-9" y="-3" width="18" height="4" rx="2" fill="#78350f"/><rect x="-7" y="6" width="14" height="6" fill="${ac}"/></g>`;
  } else if (prop === 'book') {
    propSvg = `<g transform="translate(158,234) rotate(-12)"><rect x="-11" y="0" width="22" height="26" rx="3" fill="${ac}" stroke="${acDark}" stroke-width="1.6"/><rect x="-7" y="4" width="14" height="5" rx="1.5" fill="#ffffff" opacity="0.85"/><line x1="-11" y1="4" x2="-11" y2="24" stroke="#ffffff" stroke-width="2"/></g>`;
  } else if (prop === 'boba') {
    propSvg = `<g transform="translate(158,232)"><path d="M-7,2 L7,2 L5,20 L-5,20 Z" fill="#fde68a" stroke="#92400e" stroke-width="1.4"/><line x1="2" y1="-8" x2="0" y2="14" stroke="${ac}" stroke-width="3" stroke-linecap="round"/><circle cx="-2" cy="16" r="2" fill="#292524"/><circle cx="2" cy="17" r="2" fill="#292524"/><circle cx="0" cy="13" r="1.8" fill="#292524"/></g>`;
  } else if (prop === 'wand') {
    propSvg = `<g transform="translate(160,240) rotate(22)"><line x1="0" y1="14" x2="0" y2="-36" stroke="#fbbf24" stroke-width="3.5" stroke-linecap="round"/><polygon points="0,-48 4,-38 14,-38 6,-32 9,-22 0,-28 -9,-22 -6,-32 -14,-38 -4,-38" fill="#fde047" stroke="#d97706" stroke-width="1.4"/></g>`;
  } else if (prop === 'gamepad') {
    propSvg = `<g transform="translate(158,244) rotate(-10)"><rect x="-14" y="-7" width="28" height="14" rx="7" fill="#1e293b" stroke="#64748b" stroke-width="1.5"/><circle cx="-7" cy="0" r="2.2" fill="#38bdf8"/><circle cx="6" cy="-2" r="1.8" fill="#f472b6"/><circle cx="9" cy="1" r="1.8" fill="#22c55e"/></g>`;
  } else if (prop === 'plushie') {
    propSvg = `<g transform="translate(158,240)"><circle cx="0" cy="0" r="12" fill="#fff7ed" stroke="#d97706" stroke-width="1.4"/><polygon points="-10,-6 -12,-16 -3,-10" fill="#fff7ed" stroke="#d97706" stroke-width="1.3"/><polygon points="10,-6 12,-16 3,-10" fill="#fff7ed" stroke="#d97706" stroke-width="1.3"/><circle cx="-4" cy="-1" r="1.5" fill="#1e293b"/><circle cx="4" cy="-1" r="1.5" fill="#1e293b"/><path d="M-2,3 Q0,5 2,3" fill="none" stroke="#1e293b" stroke-width="1.3"/></g>`;
  } else if (prop === 'katana') {
    propSvg = `<g transform="translate(160,246) rotate(18)"><rect x="-2.5" y="-58" width="5" height="54" rx="1.5" fill="#e2e8f0" stroke="#64748b" stroke-width="1.2"/><rect x="-7" y="-6" width="14" height="4" rx="2" fill="#fbbf24"/><rect x="-2.5" y="-2" width="5" height="18" rx="1.5" fill="#1e1b2e"/></g>`;
  }

  const arms = buildArticulatedArmsSvg(mood, skin, sleeveCol, sleeveStroke, isShortSleeve, propSvg);
  const armsInFront = ['shy', 'thinking', 'love', 'surprised', 'smug', 'pouting'].includes(mood);

  // 5. Full-Body Outfits (14 styles)
  let outfitSvg = '';
  if (outfit === 'sailor') {
    outfitSvg = `
      <path d="M90,174 L150,174 L146,238 L94,238 Z" fill="#ffffff" stroke="${ocDark}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M88,174 L120,206 L152,174 L142,169 L120,188 L98,169 Z" fill="${oc}"/>
      <path d="M94,176 L120,200 L146,176" fill="none" stroke="#ffffff" stroke-width="2"/>
      <path d="M111,197 L120,191 L129,197 L125,213 L120,205 L115,213 Z" fill="${ac}"/>
      <g class="rig-lower">
        <path d="M93,234 L147,234 L164,292 C142,299 98,299 76,292 Z" fill="${oc}" stroke="${ocDark}" stroke-width="2" stroke-linejoin="round"/>
        <line x1="106" y1="236" x2="98" y2="294" stroke="${ocDark}" stroke-width="1.4" opacity="0.7"/>
        <line x1="120" y1="236" x2="120" y2="296" stroke="${ocDark}" stroke-width="1.4" opacity="0.7"/>
        <line x1="134" y1="236" x2="142" y2="294" stroke="${ocDark}" stroke-width="1.4" opacity="0.7"/>
        <path d="M80,285 Q120,292 160,285" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.85"/>
      </g>
    `;
  } else if (outfit === 'blazer') {
    outfitSvg = `
      <path d="M90,174 L150,174 L148,242 L92,242 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.9" stroke-linejoin="round"/>
      <polygon points="106,174 134,174 120,214" fill="#ffffff"/>
      <polygon points="116,184 124,184 123,216 120,222 117,216" fill="${ac}"/>
      <circle cx="110" cy="222" r="2.6" fill="#fbbf24"/><circle cx="130" cy="222" r="2.6" fill="#fbbf24"/>
      <g class="rig-lower">
        <path d="M94,238 L146,238 L162,290 C140,296 100,296 78,290 Z" fill="${ac}" stroke="${acDark}" stroke-width="1.9"/>
        <path d="M84,264 L156,264 M81,278 L159,278" stroke="#ffffff" stroke-width="1.4" opacity="0.45"/>
        <line x1="108" y1="238" x2="102" y2="292" stroke="${acDark}" stroke-width="1.4" opacity="0.5"/>
        <line x1="132" y1="238" x2="138" y2="292" stroke="${acDark}" stroke-width="1.4" opacity="0.5"/>
      </g>
    `;
  } else if (outfit === 'hoodie') {
    outfitSvg = `
      <path d="M86,174 C86,174 96,168 120,168 C144,168 154,174 154,174 L158,256 C138,262 102,262 82,256 Z" fill="${oc}" stroke="${ocDark}" stroke-width="2"/>
      <path d="M96,172 C106,188 134,188 144,172" fill="${ocLight}" stroke="${ocDark}" stroke-width="1.4"/>
      <line x1="110" y1="184" x2="108" y2="212" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="130" y1="184" x2="132" y2="212" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M96,226 L144,226 L148,248 L92,248 Z" fill="${ocDark}" opacity="0.32"/>
      <path d="M92,256 L148,256 L152,286 L124,286 L120,272 L116,286 L88,286 Z" fill="#1e293b" stroke="#0f172a" stroke-width="1.6"/>
      <rect x="84" y="248" width="72" height="8" rx="4" fill="${ac}"/>
    `;
  } else if (outfit === 'cardigan') {
    outfitSvg = `
      <path d="M90,174 L150,174 L150,244 L90,244 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.9"/>
      <polygon points="105,174 135,174 120,244" fill="#fff7f9"/>
      <circle cx="120" cy="204" r="3" fill="${ac}"/><circle cx="120" cy="222" r="3" fill="${ac}"/>
      <g class="rig-lower">
        <path d="M92,240 L148,240 L162,294 C138,300 102,300 78,294 Z" fill="${ocDark}" stroke="#0f172a" stroke-width="1.8"/>
        <path d="M92,240 L148,240" stroke="${ac}" stroke-width="4"/>
      </g>
    `;
  } else if (outfit === 'yukata') {
    outfitSvg = `
      <g class="rig-lower">
        <path d="M88,174 L152,174 L162,332 C138,338 102,338 78,332 Z" fill="${oc}" stroke="${ocDark}" stroke-width="2"/>
        <path d="M98,174 L132,228" stroke="#ffffff" stroke-width="6"/>
        <path d="M142,174 L112,222" stroke="${acLight}" stroke-width="6"/>
        <rect x="86" y="224" width="68" height="24" rx="4" fill="${ac}" stroke="${acDark}" stroke-width="1.6"/>
        <rect x="86" y="233" width="68" height="5" fill="#ffffff" opacity="0.75"/>
        <circle cx="98" cy="276" r="6" fill="${acLight}" opacity="0.8"/>
        <circle cx="140" cy="296" r="5" fill="${acLight}" opacity="0.8"/>
        <circle cx="114" cy="312" r="4.5" fill="#ffffff" opacity="0.7"/>
      </g>
    `;
  } else if (outfit === 'mage') {
    outfitSvg = `
      <g class="rig-lower">
        <path d="M86,174 L154,174 L170,312 C142,322 98,322 70,312 Z" fill="${oc}" stroke="${ocDark}" stroke-width="2"/>
        <path d="M82,178 Q120,214 158,178 L166,204 Q120,226 74,204 Z" fill="${ocDark}" stroke="${ac}" stroke-width="1.6"/>
        <polygon points="120,192 123,199 130,199 124,203 126,210 120,206 114,210 116,203 110,199 117,199" fill="#fbbf24"/>
        <path d="M74,302 Q120,312 166,302" fill="none" stroke="${ac}" stroke-width="3"/>
        <circle cx="96" cy="268" r="3" fill="#fde047"/><circle cx="144" cy="260" r="2.5" fill="#fde047"/><circle cx="120" cy="284" r="3" fill="#fde047"/>
      </g>
    `;
  } else if (outfit === 'maid') {
    outfitSvg = `
      <path d="M90,174 L150,174 L148,236 L92,236 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.9"/>
      <g class="rig-lower">
        <path d="M90,234 L150,234 L172,298 C142,306 98,306 68,298 Z" fill="${oc}" stroke="${ocDark}" stroke-width="2"/>
        <path d="M104,186 L136,186 L138,236 L102,236 Z" fill="#ffffff"/>
        <path d="M98,236 L142,236 L154,288 C134,294 106,294 86,288 Z" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.4"/>
        <path d="M108,186 L120,198 L132,186" fill="none" stroke="${ac}" stroke-width="3"/>
        <circle cx="120" cy="198" r="4" fill="${ac}"/>
        <path d="M70,296 Q80,304 90,296 Q100,304 110,296 Q120,304 130,296 Q140,304 150,296 Q160,304 170,296" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>
      </g>
    `;
  } else if (outfit === 'streetwear') {
    outfitSvg = `
      <path d="M88,174 L152,174 L154,256 L86,256 Z" fill="${oc}" stroke="${ocDark}" stroke-width="2"/>
      <rect x="104" y="176" width="32" height="78" fill="#ffffff"/>
      <text x="120" y="216" font-size="11" font-weight="900" text-anchor="middle" fill="${ac}">YKS</text>
      <line x1="104" y1="174" x2="104" y2="256" stroke="${ac}" stroke-width="2.5"/>
      <line x1="136" y1="174" x2="136" y2="256" stroke="${ac}" stroke-width="2.5"/>
    `;
  } else if (outfit === 'gothic') {
    outfitSvg = `
      <path d="M90,174 L150,174 L146,238 L94,238 Z" fill="${oc}" stroke="#0f172a" stroke-width="2"/>
      <path d="M108,186 L132,186 L128,236 L112,236 Z" fill="${ac}" opacity="0.25"/>
      <path d="M112,194 L128,204 M128,194 L112,204 M112,210 L128,220 M128,210 L112,220" stroke="${ac}" stroke-width="2"/>
      <g class="rig-lower">
        <path d="M92,236 L148,236 L176,304 C144,314 96,314 64,304 Z" fill="${oc}" stroke="#0f172a" stroke-width="2"/>
        <path d="M72,292 Q120,304 168,292" fill="none" stroke="${ac}" stroke-width="3"/>
        <path d="M66,304 Q78,312 90,304 Q102,312 114,304 Q126,312 138,304 Q150,312 162,304 Q170,310 174,304" fill="none" stroke="#f8fafc" stroke-width="2.6"/>
      </g>
    `;
  } else if (outfit === 'cyber') {
    outfitSvg = `
      <path d="M88,174 L152,174 L150,248 L90,248 Z" fill="${oc}" stroke="${ac}" stroke-width="1.8"/>
      <path d="M98,176 L120,204 L142,176" fill="none" stroke="${ac}" stroke-width="2.8"/>
      <line x1="120" y1="204" x2="120" y2="246" stroke="${ac}" stroke-width="2"/>
      <rect x="96" y="218" width="14" height="5" rx="2" fill="${ac}" opacity="0.8"/>
      <rect x="130" y="218" width="14" height="5" rx="2" fill="${ac}" opacity="0.8"/>
      <path d="M92,246 L148,246 L156,284 L124,284 L120,270 L116,284 L84,284 Z" fill="#0f172a" stroke="${ac}" stroke-width="1.6"/>
    `;
  } else if (outfit === 'sporty') {
    outfitSvg = `
      <path d="M88,174 L152,174 L148,246 L92,246 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.9"/>
      <line x1="120" y1="174" x2="120" y2="246" stroke="#ffffff" stroke-width="2.6"/>
      <line x1="94" y1="178" x2="94" y2="242" stroke="${ac}" stroke-width="3"/>
      <line x1="146" y1="178" x2="146" y2="242" stroke="${ac}" stroke-width="3"/>
      <path d="M92,246 L148,246 L152,282 L124,282 L120,268 L116,282 L88,282 Z" fill="${ocDark}" stroke="#0f172a" stroke-width="1.6"/>
    `;
  } else if (outfit === 'pajama') {
    outfitSvg = `
      <path d="M86,174 L154,174 L156,258 L84,258 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.8"/>
      <path d="M100,174 L120,192 L140,174" fill="#ffffff" stroke="${ocDark}" stroke-width="1.4"/>
      <circle cx="120" cy="206" r="2.8" fill="#ffffff"/><circle cx="120" cy="224" r="2.8" fill="#ffffff"/><circle cx="120" cy="242" r="2.8" fill="#ffffff"/>
      <polygon points="100,210 102,215 107,215 103,218 104,223 100,220 96,223 97,218 93,215 98,215" fill="${ac}"/>
      <polygon points="140,228 142,233 147,233 143,236 144,241 140,238 136,241 137,236 133,233 138,233" fill="${ac}"/>
    `;
  } else if (outfit === 'sundress') {
    outfitSvg = `
      <line x1="100" y1="174" x2="100" y2="196" stroke="${ocDark}" stroke-width="4"/>
      <line x1="140" y1="174" x2="140" y2="196" stroke="${ocDark}" stroke-width="4"/>
      <g class="rig-lower">
        <path d="M94,194 Q120,204 146,194 L168,298 C140,308 100,308 72,298 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.9"/>
        <path d="M94,234 Q120,242 146,234" fill="none" stroke="${ac}" stroke-width="5"/>
        <path d="M76,288 Q120,298 164,288" fill="none" stroke="#ffffff" stroke-width="2.5" opacity="0.85"/>
      </g>
    `;
  } else if (outfit === 'evening_dress') {
    outfitSvg = `
      <path d="M94,186 Q108,196 120,188 Q132,196 146,186 L142,238 L98,238 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.9"/>
      <path d="M104,174 Q120,183 136,174" fill="none" stroke="#fde047" stroke-width="2"/>
      <circle cx="120" cy="182" r="2.8" fill="${ac}"/>
      <g class="rig-lower">
        <path d="M98,236 L142,236 L160,322 C142,328 128,324 124,296 L118,324 C104,328 88,326 80,320 Z" fill="${oc}" stroke="${ocDark}" stroke-width="2"/>
        <path d="M96,236 Q120,242 144,236" fill="none" stroke="#fde047" stroke-width="3"/>
      </g>
    `;
  } else if (outfit === 'office') {
    outfitSvg = `
      <path d="M90,174 L150,174 L144,240 L96,240 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.6"/>
      <path d="M106,174 L120,206 L134,174" fill="none" stroke="${oc}" stroke-width="2.2"/>
      <path d="M116,188 L124,188 L123,216 L120,222 L117,216 Z" fill="${ac}"/>
      <g class="rig-lower">
        <path d="M96,238 L144,238 L148,298 C132,302 108,302 92,298 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.9"/>
        <rect x="95" y="236" width="50" height="6" rx="2" fill="#18181b"/>
        <rect x="115" y="235" width="10" height="8" rx="1.5" fill="#fbbf24"/>
      </g>
    `;
  } else if (outfit === 'leather_jacket') {
    outfitSvg = `
      <path d="M88,174 L152,174 L150,242 L90,242 Z" fill="#18181b" stroke="#09090b" stroke-width="2"/>
      <polygon points="106,174 134,174 130,242 110,242" fill="${ac}"/>
      <polygon points="92,174 108,186 104,202 90,192" fill="#27272a" stroke="#52525b" stroke-width="1.2"/>
      <polygon points="148,174 132,186 136,202 150,192" fill="#27272a" stroke="#52525b" stroke-width="1.2"/>
      <line x1="133" y1="184" x2="133" y2="240" stroke="#e4e4e7" stroke-width="1.6" stroke-dasharray="3 2"/>
      <g class="rig-lower">
        <path d="M94,240 L146,240 L152,286 L124,286 L120,270 L116,286 L88,286 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.8"/>
        <rect x="92" y="238" width="56" height="6" rx="2" fill="#09090b"/>
      </g>
    `;
  } else if (outfit === 'kimono_modern') {
    outfitSvg = `
      <path d="M88,174 L152,174 L148,236 L92,236 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.9"/>
      <path d="M98,174 L134,226" stroke="#ffffff" stroke-width="5.5"/>
      <path d="M142,174 L112,220" stroke="${acLight}" stroke-width="5.5"/>
      <g class="rig-lower">
        <path d="M92,234 L148,234 L168,292 C142,300 98,300 72,292 Z" fill="${ocDark}" stroke="#0f172a" stroke-width="1.9"/>
        <rect x="90" y="224" width="60" height="18" rx="4" fill="${ac}" stroke="${acDark}" stroke-width="1.5"/>
        <path d="M108,233 Q120,242 132,233" fill="none" stroke="#fde047" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M76,284 Q120,294 164,284" fill="none" stroke="${acLight}" stroke-width="2.6"/>
      </g>
    `;
  } else {
    outfitSvg = `
      <g class="rig-lower">
        <path d="M88,174 L152,174 L164,306 C138,312 102,312 76,306 Z" fill="${oc}" stroke="${ocDark}" stroke-width="2"/>
        <path d="M92,174 C104,196 136,196 148,174 L142,196 C126,204 114,204 98,196 Z" fill="${ac}" stroke="${acDark}" stroke-width="1.5"/>
        <rect x="128" y="192" width="12" height="36" rx="4" fill="${ac}" stroke="${acDark}" stroke-width="1.4"/>
        <rect x="90" y="234" width="60" height="8" rx="3" fill="${ocDark}"/>
        <rect x="115" y="233" width="10" height="10" rx="2" fill="#fbbf24"/>
        <circle cx="106" cy="216" r="2.6" fill="${ocDark}"/><circle cx="106" cy="256" r="2.6" fill="${ocDark}"/>
        <circle cx="134" cy="256" r="2.6" fill="${ocDark}"/>
      </g>
    `;
  }

  // 6. Eyes (16 emotions!)
  let eyesSvg = '';
  if (mood === 'happy' || mood === 'laughing') {
    const joyTears = mood === 'laughing'
      ? `<ellipse cx="78" cy="120" rx="3.8" ry="2.4" fill="#7dd3fc"/><ellipse cx="162" cy="120" rx="3.8" ry="2.4" fill="#7dd3fc"/>`
      : '';
    eyesSvg = `
      <path d="M82,116 Q95,101 108,116" fill="none" stroke="#3b2230" stroke-width="3.8" stroke-linecap="round"/>
      <path d="M132,116 Q145,101 158,116" fill="none" stroke="#3b2230" stroke-width="3.8" stroke-linecap="round"/>
      ${joyTears}
    `;
  } else if (mood === 'sleepy') {
    eyesSvg = `
      <path d="M82,114 Q95,121 108,114" fill="none" stroke="#3b2230" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M132,114 Q145,121 158,114" fill="none" stroke="#3b2230" stroke-width="3.2" stroke-linecap="round"/>
    `;
  } else {
    const isStar = mood === 'excited' || eyeStyle === 'sparkle';
    const isLove = mood === 'love';
    const isAff = mood === 'affectionate';
    const isPlayful = mood === 'playful';
    const isSurprised = mood === 'surprised';
    const isSad = mood === 'sad';
    const isSmug = mood === 'smug' || mood === 'pouting';
    const isFocus = mood === 'focus' || mood === 'angry' || eyeStyle === 'sharp';
    const pupilDx = mood === 'shy' ? 3 : (mood === 'thinking' ? 3.5 : 0);
    const pupilDy = mood === 'thinking' ? -2.5 : (isSad ? 1.5 : 0);
    const eyeRy = isSurprised ? 15.5 : (isFocus ? 11 : (isSmug ? 10 : 13.5));
    const irisRy = isSurprised ? 8.5 : (isFocus ? 9 : (isSmug ? 8.5 : 11));
    const irisRx = isSurprised ? 7.5 : 9.5;

    const lashLeft = eyeStyle === 'cat'
      ? `M79,104 Q95,97 109,108`
      : (eyeStyle === 'gentle' || isAff ? `M81,109 Q95,100 109,109` : `M81,107 Q95,97 109,107`);
    const lashRight = eyeStyle === 'cat'
      ? `M131,108 Q145,97 161,104`
      : (eyeStyle === 'gentle' || isAff ? `M131,109 Q145,100 159,109` : `M131,107 Q145,97 159,107`);

    const makeHighlight = (cx, cy) => {
      if (isLove) {
        return `<path d="M${cx},${cy + 4} C${cx - 6},${cy - 1} ${cx - 5},${cy - 7} ${cx},${cy - 3} C${cx + 5},${cy - 7} ${cx + 6},${cy - 1} ${cx},${cy + 4} Z" fill="#ff4d8d"/>`;
      }
      if (isStar) {
        return `<polygon points="${cx},${cy - 7} ${cx + 2},${cy - 2} ${cx + 7},${cy} ${cx + 2},${cy + 2} ${cx},${cy + 7} ${cx - 2},${cy + 2} ${cx - 7},${cy} ${cx - 2},${cy - 2}" fill="#ffffff"/>`;
      }
      return `<circle cx="${cx - 4}" cy="${cy - 5}" r="3.4" fill="#ffffff"/><circle cx="${cx + 4}" cy="${cy + 5}" r="1.8" fill="#ffffff" opacity="0.9"/>`;
    };

    const tearSvg = isSad
      ? `<ellipse cx="86" cy="123" rx="3.4" ry="2.3" fill="#7dd3fc" opacity="0.95"/><ellipse cx="154" cy="123" rx="3.4" ry="2.3" fill="#7dd3fc" opacity="0.95"/>`
      : '';

    const smugLid = isSmug
      ? `<rect x="81" y="99" width="28" height="8" fill="${skin.top}"/><rect x="131" y="99" width="28" height="8" fill="${skin.top}"/><line x1="82" y1="107" x2="108" y2="107" stroke="#2c1a24" stroke-width="3" stroke-linecap="round"/><line x1="132" y1="107" x2="158" y2="107" stroke="#2c1a24" stroke-width="3" stroke-linecap="round"/>`
      : '';

    const rightEyeOpen = isPlayful
      ? `<path d="M132,115 Q145,103 158,115" fill="none" stroke="#3b2230" stroke-width="3.6" stroke-linecap="round"/>`
      : `
        <ellipse cx="145" cy="114" rx="12" ry="${eyeRy}" fill="#ffffff"/>
        <g class="chibi-pupil">
          <ellipse cx="${145 + pupilDx}" cy="${115 + pupilDy}" rx="${irisRx}" ry="${irisRy}" fill="url(#${idPrefix}_eg)"/>
          <circle cx="${145 + pupilDx}" cy="${116 + pupilDy}" r="${isSurprised ? 3.5 : 4.4}" fill="${ecDark}"/>
          ${makeHighlight(145 + pupilDx, 115 + pupilDy)}
        </g>
        <path d="${lashRight}" fill="none" stroke="#2c1a24" stroke-width="3.5" stroke-linecap="round"/>
      `;

    eyesSvg = `
      <g class="eye-open">
        <ellipse cx="95" cy="114" rx="12" ry="${eyeRy}" fill="#ffffff"/>
        <g class="chibi-pupil">
          <ellipse cx="${95 + pupilDx}" cy="${115 + pupilDy}" rx="${irisRx}" ry="${irisRy}" fill="url(#${idPrefix}_eg)"/>
          <circle cx="${95 + pupilDx}" cy="${116 + pupilDy}" r="${isSurprised ? 3.5 : 4.4}" fill="${ecDark}"/>
          ${makeHighlight(95 + pupilDx, 115 + pupilDy)}
        </g>
        <path d="${lashLeft}" fill="none" stroke="#2c1a24" stroke-width="3.5" stroke-linecap="round"/>
        ${rightEyeOpen}
        ${smugLid}
        ${tearSvg}
      </g>
    `;
  }

  // 7. Eyebrows
  let browsSvg = '';
  if (mood === 'focus' || mood === 'angry' || mood === 'pouting') {
    browsSvg = `
      <path d="M84,94 L106,100" stroke="${hcDark}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M156,94 L134,100" stroke="${hcDark}" stroke-width="2.6" stroke-linecap="round"/>
    `;
  } else if (mood === 'shy' || mood === 'sad' || mood === 'affectionate') {
    browsSvg = `
      <path d="M84,99 Q95,92 106,96" fill="none" stroke="${hcDark}" stroke-width="2.3" stroke-linecap="round"/>
      <path d="M134,96 Q145,92 156,99" fill="none" stroke="${hcDark}" stroke-width="2.3" stroke-linecap="round"/>
    `;
  } else if (mood === 'smug' || mood === 'playful') {
    browsSvg = `
      <path d="M84,95 Q95,91 106,96" fill="none" stroke="${hcDark}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M134,92 Q145,86 156,92" fill="none" stroke="${hcDark}" stroke-width="2.4" stroke-linecap="round"/>
    `;
  } else if (mood === 'surprised') {
    browsSvg = `
      <path d="M84,89 Q95,82 106,89" fill="none" stroke="${hcDark}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M134,89 Q145,82 156,89" fill="none" stroke="${hcDark}" stroke-width="2.4" stroke-linecap="round"/>
    `;
  } else {
    browsSvg = `
      <path d="M85,95 Q95,90 105,95" fill="none" stroke="${hcDark}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M135,95 Q145,90 155,95" fill="none" stroke="${hcDark}" stroke-width="2.2" stroke-linecap="round"/>
    `;
  }

  // 8. Mouth (16 emotions!)
  let mouthSvg = '';
  if (mood === 'happy' || mood === 'excited' || mood === 'love' || mood === 'laughing') {
    mouthSvg = `<path d="M110,136 Q120,${mood === 'laughing' ? 152 : 149} 130,136 Z" fill="#f06292" stroke="#3b2230" stroke-width="1.8"/>`;
  } else if (mood === 'playful') {
    mouthSvg = `<path d="M111,136 Q120,144 129,136" fill="none" stroke="#3b2230" stroke-width="2.3" stroke-linecap="round"/><path d="M118,140 Q122,150 126,140 Z" fill="#ff6b9d" stroke="#3b2230" stroke-width="1.4"/>`;
  } else if (mood === 'surprised') {
    mouthSvg = `<ellipse cx="120" cy="140" rx="5.5" ry="6.5" fill="#f06292" stroke="#3b2230" stroke-width="1.8"/>`;
  } else if (mood === 'pouting') {
    mouthSvg = `<path d="M115,140 Q120,136 125,140" fill="none" stroke="#3b2230" stroke-width="2.4" stroke-linecap="round"/><path d="M86,133 Q82,137 86,141" fill="none" stroke="#d98996" stroke-width="1.6" stroke-linecap="round"/><path d="M154,133 Q158,137 154,141" fill="none" stroke="#d98996" stroke-width="1.6" stroke-linecap="round"/>`;
  } else if (mood === 'smug') {
    mouthSvg = `<path d="M111,137 Q115.5,142 120,137 Q124.5,142 129,136" fill="none" stroke="#3b2230" stroke-width="2.3" stroke-linecap="round"/>`;
  } else if (mood === 'angry') {
    mouthSvg = `<path d="M112,143 Q120,135 128,143" fill="none" stroke="#3b2230" stroke-width="2.4" stroke-linecap="round"/>`;
  } else if (mood === 'sad') {
    mouthSvg = `<path d="M114,142 Q120,137 126,142" fill="none" stroke="#3b2230" stroke-width="2.1" stroke-linecap="round"/>`;
  } else if (mood === 'focus' || mood === 'thinking') {
    mouthSvg = `<path d="M114,139 Q120,137 126,139" fill="none" stroke="#3b2230" stroke-width="2.2" stroke-linecap="round"/>`;
  } else if (mood === 'shy') {
    mouthSvg = `<path d="M113,138 Q116.5,142 120,138 Q123.5,142 127,138" fill="none" stroke="#3b2230" stroke-width="2.2" stroke-linecap="round"/>`;
  } else if (mood === 'sleepy') {
    mouthSvg = `<ellipse cx="120" cy="140" rx="4.5" ry="5.2" fill="#f06292" stroke="#3b2230" stroke-width="1.6"/>`;
  } else if (mood === 'affectionate') {
    mouthSvg = `<path d="M111,136 Q120,145 129,136" fill="none" stroke="#3b2230" stroke-width="2.4" stroke-linecap="round"/>`;
  } else {
    mouthSvg = `<path d="M112,137 Q120,144 128,137" fill="none" stroke="#3b2230" stroke-width="2.3" stroke-linecap="round"/>`;
  }

  // 9. Eyewear & Head Accessories
  let eyewearSvg = '';
  if (eyewear === 'round') {
    eyewearSvg = `<circle cx="95" cy="115" r="16" fill="rgba(255,255,255,0.16)" stroke="#3b2230" stroke-width="2.4"/><circle cx="145" cy="115" r="16" fill="rgba(255,255,255,0.16)" stroke="#3b2230" stroke-width="2.4"/><line x1="111" y1="115" x2="129" y2="115" stroke="#3b2230" stroke-width="2.4"/>`;
  } else if (eyewear === 'cat_glasses') {
    eyewearSvg = `<path d="M77,108 L112,110 L108,125 Q93,128 80,122 Z" fill="rgba(15,23,42,0.82)" stroke="${ac}" stroke-width="2"/><path d="M163,108 L128,110 L132,125 Q147,128 160,122 Z" fill="rgba(15,23,42,0.82)" stroke="${ac}" stroke-width="2"/><line x1="112" y1="113" x2="128" y2="113" stroke="${ac}" stroke-width="2.2"/>`;
  } else if (eyewear === 'bandaid') {
    eyewearSvg = `<rect x="110" y="122" width="20" height="7" rx="3" fill="#fde68a" stroke="#d97706" stroke-width="1.1"/><circle cx="115" cy="125.5" r="0.9" fill="#d97706"/><circle cx="125" cy="125.5" r="0.9" fill="#d97706"/>`;
  } else if (eyewear === 'blush_stickers') {
    eyewearSvg = `<polygon points="82,126 84,130 88,130 85,132 86,136 82,134 78,136 79,132 76,130 80,130" fill="#fbbf24"/><polygon points="158,126 160,130 164,130 161,132 162,136 158,134 154,136 155,132 152,130 156,130" fill="#fbbf24"/>`;
  }

  let accSvg = '';
  if (accessory === 'cat') {
    accSvg = `<polygon points="68,66 56,24 94,48" fill="${hc}" stroke="${hcDark}" stroke-width="2" stroke-linejoin="round"/><polygon points="70,58 63,34 86,50" fill="#ffb3c6"/><polygon points="172,66 184,24 146,48" fill="${hc}" stroke="${hcDark}" stroke-width="2" stroke-linejoin="round"/><polygon points="170,58 177,34 154,50" fill="#ffb3c6"/>`;
  } else if (accessory === 'fox') {
    accSvg = `<polygon points="66,68 48,14 96,46" fill="${hc}" stroke="${hcDark}" stroke-width="2" stroke-linejoin="round"/><polygon points="68,60 58,28 88,48" fill="#ffffff"/><polygon points="174,68 192,14 144,46" fill="${hc}" stroke="${hcDark}" stroke-width="2" stroke-linejoin="round"/><polygon points="172,60 182,28 152,48" fill="#ffffff"/>`;
  } else if (accessory === 'bunny') {
    accSvg = `<ellipse cx="86" cy="24" rx="11" ry="30" transform="rotate(-14 86 24)" fill="#ffffff" stroke="${hcDark}" stroke-width="2"/><ellipse cx="86" cy="25" rx="5.5" ry="20" transform="rotate(-14 86 25)" fill="#ffb3c6"/><ellipse cx="154" cy="24" rx="11" ry="30" transform="rotate(14 154 24)" fill="#ffffff" stroke="${hcDark}" stroke-width="2"/><ellipse cx="154" cy="25" rx="5.5" ry="20" transform="rotate(14 154 25)" fill="#ffb3c6"/>`;
  } else if (accessory === 'headphones') {
    accSvg = `<path d="M62,104 C60,36 180,36 178,104" fill="none" stroke="#2d2a3e" stroke-width="7.5" stroke-linecap="round"/><rect x="51" y="94" width="16" height="33" rx="8" fill="${ac}" stroke="#2d2a3e" stroke-width="2"/><rect x="173" y="94" width="16" height="33" rx="8" fill="${ac}" stroke="#2d2a3e" stroke-width="2"/>`;
  } else if (accessory === 'sakura') {
    accSvg = `<g transform="translate(162,68)"><circle cx="0" cy="-7" r="6" fill="#ffb3d1"/><circle cx="7" cy="-2" r="6" fill="#ffb3d1"/><circle cx="4" cy="6" r="6" fill="#ffb3d1"/><circle cx="-4" cy="6" r="6" fill="#ffb3d1"/><circle cx="-7" cy="-2" r="6" fill="#ffb3d1"/><circle cx="0" cy="0" r="3.5" fill="#fde047"/></g>`;
  } else if (accessory === 'star') {
    accSvg = `<polygon points="162,50 166,60 177,60 168,66 171,76 162,70 153,76 156,66 147,60 158,60" fill="#fbbf24" stroke="#b45309" stroke-width="1.5"/>`;
  } else if (accessory === 'ribbon') {
    accSvg = `<g transform="translate(160,60) rotate(18)"><ellipse cx="-12" cy="0" rx="12" ry="7.5" fill="${ac}" stroke="${acDark}" stroke-width="1.4"/><ellipse cx="12" cy="0" rx="12" ry="7.5" fill="${ac}" stroke="${acDark}" stroke-width="1.4"/><circle cx="0" cy="0" r="5" fill="${acLight}"/></g>`;
  } else if (accessory === 'beret') {
    accSvg = `<g transform="translate(126,42) rotate(10)"><ellipse cx="0" cy="4" rx="52" ry="18" fill="${ac}" stroke="${acDark}" stroke-width="2"/><path d="M0,-14 L4,-22" stroke="${acDark}" stroke-width="3.5" stroke-linecap="round"/></g>`;
  } else if (accessory === 'halo') {
    accSvg = `<ellipse cx="120" cy="20" rx="34" ry="8" fill="none" stroke="#fde047" stroke-width="4.5" class="chibi-halo"/>`;
  } else if (accessory === 'horns') {
    accSvg = `<path d="M84,54 C74,38 76,22 90,26 C88,36 92,44 96,50 Z" fill="#2d1b36" stroke="${ac}" stroke-width="1.6"/><path d="M156,54 C166,38 164,22 150,26 C152,36 148,44 144,50 Z" fill="#2d1b36" stroke="${ac}" stroke-width="1.6"/>`;
  } else if (accessory === 'witchhat') {
    accSvg = `<g transform="translate(120,44)"><ellipse cx="0" cy="6" rx="64" ry="13" fill="${ocDark}" stroke="#0f172a" stroke-width="2"/><path d="M-34,4 L-6,-46 L34,4 Z" fill="${oc}" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/><path d="M-30,0 Q0,8 30,0" fill="none" stroke="${ac}" stroke-width="5"/></g>`;
  } else if (accessory === 'crown') {
    accSvg = `<g transform="translate(120,34)"><polygon points="-20,12 -24,-8 -10,2 0,-12 10,2 24,-8 20,12" fill="#fbbf24" stroke="#b45309" stroke-width="1.8" stroke-linejoin="round"/><circle cx="0" cy="4" r="3" fill="${ac}"/></g>`;
  }

  // 10. Mood Floating Effects
  const fxMap = {
    happy: '<text x="184" y="66" font-size="22" class="chibi-fx">💖</text>',
    love: '<text x="184" y="62" font-size="22" class="chibi-fx">💖</text><text x="30" y="76" font-size="19" class="chibi-fx">💘</text>',
    affectionate: '<text x="182" y="64" font-size="22" class="chibi-fx">💞</text><text x="32" y="80" font-size="18" class="chibi-fx">🌸</text>',
    playful: '<text x="184" y="62" font-size="21" class="chibi-fx">😜</text>',
    laughing: '<text x="184" y="60" font-size="22" class="chibi-fx">😆</text><text x="30" y="72" font-size="18" class="chibi-fx">✨</text>',
    surprised: '<text x="186" y="60" font-size="24" font-weight="900" fill="var(--accent)" class="chibi-fx">❗</text>',
    pouting: '<text x="184" y="64" font-size="21" class="chibi-fx">💨</text>',
    shy: '<text x="184" y="66" font-size="21" class="chibi-fx">💕</text>',
    excited: '<text x="184" y="58" font-size="22" class="chibi-fx">✨</text><text x="32" y="72" font-size="19" class="chibi-fx">⭐</text>',
    focus: '<text x="186" y="64" font-size="21" class="chibi-fx">🔥</text>',
    sleepy: '<text x="178" y="64" font-size="19" font-weight="800" fill="var(--accent)" class="chibi-fx">zZz</text>',
    thinking: '<text x="184" y="60" font-size="21" class="chibi-fx">💭</text>',
    smug: '<text x="186" y="62" font-size="20" class="chibi-fx">✨</text>',
    angry: '<text x="182" y="62" font-size="22" class="chibi-fx">💢</text>',
    sad: '<text x="184" y="66" font-size="20" class="chibi-fx">💧</text>'
  };
  const fxSvg = fxMap[mood] || '';

  const blushOpacity = ['shy', 'love', 'affectionate', 'pouting'].includes(mood) ? 0.85 : (['happy', 'laughing', 'playful', 'angry'].includes(mood) ? 0.64 : 0.36);
  const viewBox = mode === 'portrait' ? '32 18 176 176' : '0 0 240 400';

  const sideLocksSvg = hs === 'hime'
    ? `<rect x="61" y="96" width="13" height="62" rx="4" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.5"/><rect x="166" y="96" width="13" height="62" rx="4" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.5"/>`
    : `<path d="M64,96 C57,128 61,154 71,170 C74,152 73,128 74,104 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.4"/><path d="M176,96 C183,128 179,154 169,170 C166,152 167,128 166,104 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.4"/>`;

  return `
  <svg viewBox="${viewBox}" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="${idPrefix}_hg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${hcLight}"/><stop offset="55%" stop-color="${hc}"/><stop offset="100%" stop-color="${hcDark}"/>
      </linearGradient>
      <linearGradient id="${idPrefix}_eg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${ecDark}"/><stop offset="60%" stop-color="${ec}"/><stop offset="100%" stop-color="${lightenHex(ec, 55)}"/>
      </linearGradient>
      <linearGradient id="${idPrefix}_skin" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${skin.top}"/><stop offset="100%" stop-color="${skin.bottom}"/>
      </linearGradient>
    </defs>

    ${mode === 'full' ? `<ellipse class="chibi-shadow" cx="120" cy="386" rx="46" ry="8" fill="rgba(0,0,0,0.16)"/>` : ''}

    <g class="rig-root">
      ${backAccSvg}
      <g class="rig-hair-back">${backHair}</g>

      ${mode === 'full' ? legsSvg : ''}
      ${mode === 'full' && !armsInFront ? arms.left + arms.right : ''}

      <g class="rig-torso">
        <rect x="110" y="154" width="20" height="24" rx="7" fill="${skin.neck}"/>
        ${outfitSvg}
      </g>

      ${mode === 'full' && armsInFront ? arms.left + arms.right : ''}

      <g class="rig-head-parallax">
        <g class="rig-head">
          <circle cx="67" cy="118" r="9" fill="${skin.bottom}"/>
          <circle cx="173" cy="118" r="9" fill="${skin.bottom}"/>

          <path d="M68,102 C68,66 90,48 120,48 C150,48 172,66 172,102 C172,137 148,160 120,160 C92,160 68,137 68,102 Z"
                fill="url(#${idPrefix}_skin)" stroke="${skin.stroke}" stroke-width="1.5"/>

          <ellipse cx="85" cy="128" rx="10.5" ry="5.5" fill="#ff7aa2" opacity="${blushOpacity}"/>
          <ellipse cx="155" cy="128" rx="10.5" ry="5.5" fill="#ff7aa2" opacity="${blushOpacity}"/>

          ${eyesSvg}
          ${browsSvg}
          <circle cx="120" cy="126" r="1.4" fill="${skin.stroke}"/>
          <g class="chibi-mouth">${mouthSvg}</g>
          ${eyewearSvg}

          <path d="M64,106 C64,56 88,36 120,36 C152,36 176,56 176,106
                   C172,86 164,76 156,86 C152,70 140,66 134,90
                   C126,70 116,68 112,92 C104,70 90,70 84,88
                   C76,76 68,86 64,106 Z"
                fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.8" stroke-linejoin="round"/>
          <g class="rig-hair-side">${sideLocksSvg}</g>
          <path d="M84,66 Q120,52 156,66" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" opacity="0.45"/>

          ${accSvg}
        </g>
      </g>
    </g>

    ${fxSvg}
  </svg>
  `;
}

function applyCompanionPosition() {
  const dock = document.getElementById('companionDock');
  if (!dock) return;
  const pos = state?.companion?.pos;
  if (pos && typeof pos.x === 'number' && typeof pos.y === 'number') {
    const maxX = Math.max(8, window.innerWidth - (dock.offsetWidth || 160) - 8);
    const maxY = Math.max(8, window.innerHeight - (dock.offsetHeight || 250) - 8);
    const x = Math.max(8, Math.min(maxX, pos.x));
    const y = Math.max(8, Math.min(maxY, pos.y));
    dock.style.left = x + 'px';
    dock.style.top = y + 'px';
    dock.style.right = 'auto';
    dock.style.bottom = 'auto';
  } else {
    dock.style.left = '';
    dock.style.top = '';
    dock.style.right = '';
    dock.style.bottom = '';
  }
}

function resetCompanionPosition() {
  state.companion.pos = null;
  saveState();
  applyCompanionPosition();
  showToast('Asistan varsayılan köşeye döndü 📍');
}

function initCompanionDrag() {
  const dock = document.getElementById('companionDock');
  const stage = document.getElementById('companionStage');
  if (!dock || !stage || stage.dataset.dragBound) return;
  stage.dataset.dragBound = '1';

  let startPtrX = 0, startPtrY = 0, origLeft = 0, origTop = 0, activePid = null;

  stage.addEventListener('pointerdown', e => {
    if (e.button !== undefined && e.button !== 0) return;
    activePid = e.pointerId;
    companionDragMoved = false;
    companionDragging = false;
    startPtrX = e.clientX;
    startPtrY = e.clientY;
    const rect = dock.getBoundingClientRect();
    origLeft = rect.left;
    origTop = rect.top;
    try { stage.setPointerCapture(e.pointerId); } catch (err) {}
  });

  stage.addEventListener('pointermove', e => {
    if (activePid === null || e.pointerId !== activePid) return;
    const dx = e.clientX - startPtrX;
    const dy = e.clientY - startPtrY;
    if (!companionDragging && Math.hypot(dx, dy) > 7) {
      companionDragging = true;
      companionDragMoved = true;
      stage.classList.add('is-dragging');
      dock.classList.add('is-dragging');
      const prevMood = companionMood;
      if (prevMood !== 'surprised' && prevMood !== 'playful') {
        setCompanionMood('surprised', 2400);
      }
      const p = state.companion.personality || 'cheerful';
      const dragLines = {
        tsundere: 'H-hey! Beni öyle tutup kaldırma, başım dönüyor! 💢',
        gf: 'Ayy! Beni nereye götürüyorsun aşkım? 💕😆',
        bestie: 'Hooop uçuyoruz kanka, nereye bırakıyorsun beni? 😂',
        chaotic: 'HAVALANDIK! Uçuş modu aktif! ⚡✈️',
        kuudere: '...Taşınmak fena değil. Dikkatli bırak. ❄️',
        gothic: 'Gökyüzünden dünyayı izlemek... ilginç 🖤',
        flirty: 'Beni kucağında taşımak mı istedin? Beğendim 💘'
      };
      showBubble(dragLines[p] || 'Uçuyoruuuum! Beni istediğin yere koyabilirsin ✨', 2400);
    }
    if (!companionDragging) return;
    e.preventDefault();
    const maxX = Math.max(8, window.innerWidth - dock.offsetWidth - 8);
    const maxY = Math.max(8, window.innerHeight - dock.offsetHeight - 8);
    const nx = Math.max(8, Math.min(maxX, origLeft + dx));
    const ny = Math.max(8, Math.min(maxY, origTop + dy));
    dock.style.left = nx + 'px';
    dock.style.top = ny + 'px';
    dock.style.right = 'auto';
    dock.style.bottom = 'auto';
  });

  const endDrag = e => {
    if (activePid === null || e.pointerId !== activePid) return;
    activePid = null;
    if (companionDragging) {
      companionDragging = false;
      stage.classList.remove('is-dragging');
      dock.classList.remove('is-dragging');
      const rect = dock.getBoundingClientRect();
      state.companion.pos = { x: Math.round(rect.left), y: Math.round(rect.top) };
      saveState();
      setCompanionMood('happy', 1800);
      spawnCompanionBurst(['✨', '🌸']);
      setTimeout(() => { companionDragMoved = false; }, 120);
    }
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  window.addEventListener('resize', () => applyCompanionPosition());
}

function applyMoodClassesToEl(el, mood) {
  if (!el) return;
  VALID_COMPANION_MOODS.forEach(m => el.classList.toggle('mood-' + m, mood === m));
  el.classList.toggle('chibi-excited', mood === 'excited');
}

function renderCompanion() {
  const dock = document.getElementById('companionDock');
  const stage = document.getElementById('companionStage');
  if (!dock || !stage) return;

  dock.style.display = state.companion.hidden ? 'none' : 'flex';
  applyCompanionPosition();
  initCompanionDrag();

  const isMin = !!state.companion.minimized;
  const artStyle = state.companion.artStyle || 'live_25d';
  const isLive25d = artStyle === 'live_25d' || artStyle === 'studio_sprite';
  const isVn = artStyle === 'vn';
  const model = getActiveStudioSpriteModel(state.companion);
  const isFullSprite = isLive25d && model.framing === 'full';

  stage.classList.toggle('minimized', isMin);
  stage.classList.toggle('studio-sprite-mode', isLive25d && !isMin);
  stage.classList.toggle('full-sprite-mode', isFullSprite && !isMin);
  stage.classList.toggle('vn-mode', isVn && !isMin);
  stage.classList.remove('custom-img-mode');
  applyMoodClassesToEl(stage, companionMood);

  const minBtn = document.getElementById('minCompBtn');
  if (minBtn) minBtn.textContent = isMin ? '+' : '_';

  const mountEl = document.getElementById('companionSvgMount');
  if (mountEl) {
    if (isMin) {
      if (typeof AvatarEngine !== 'undefined') AvatarEngine.unmount('companionSvgMount');
      mountEl.innerHTML = buildAnimeSVG(state.companion, companionMood, 'dock', 'portrait');
    } else if (isLive25d && typeof AvatarEngine !== 'undefined') {
      AvatarEngine.mount(mountEl, model.id, { mood: companionMood });
    } else {
      if (typeof AvatarEngine !== 'undefined') AvatarEngine.unmount('companionSvgMount');
      mountEl.innerHTML = buildAnimeSVG(state.companion, companionMood, 'dock', 'full');
    }
  }

  const headAvatar = document.getElementById('chatHeaderAvatar');
  if (headAvatar) headAvatar.innerHTML = buildAnimeSVG(state.companion, companionMood, 'head', 'portrait');
  const headName = document.getElementById('chatHeaderName');
  if (headName) headName.textContent = state.companion.name || model.name || 'Claire';

  // PDF/Fotoğraf Okuyucu içindeki canlı asistan
  const prStage = document.getElementById('prCompanionStage');
  if (prStage && document.getElementById('pdfReaderOverlay')?.classList.contains('open')) {
    prStage.classList.toggle('studio-sprite-mode', isLive25d);
    prStage.classList.toggle('full-sprite-mode', isFullSprite);
    prStage.classList.toggle('vn-mode', isVn);
    applyMoodClassesToEl(prStage, companionMood);
    if (isLive25d && typeof AvatarEngine !== 'undefined') {
      AvatarEngine.mount(prStage, model.id, { mood: companionMood });
    } else {
      if (typeof AvatarEngine !== 'undefined') AvatarEngine.unmount('prCompanionStage');
      prStage.innerHTML = buildAnimeSVG(state.companion, companionMood, 'pr_comp', 'full');
    }
  } else if (typeof AvatarEngine !== 'undefined') {
    AvatarEngine.unmount('prCompanionStage');
  }

  const studioOpen = document.getElementById('studioModal')?.classList.contains('open');
  if (studioOpen) {
    const prev = document.getElementById('studioSvgPreview');
    if (prev) {
      prev.classList.toggle('studio-sprite-mode', isLive25d);
      prev.classList.toggle('full-sprite-mode', isFullSprite);
      prev.classList.toggle('vn-mode', isVn);
      applyMoodClassesToEl(prev, companionMood);
      if (isLive25d && typeof AvatarEngine !== 'undefined') {
        AvatarEngine.mount(prev, model.id, { mood: companionMood });
      } else {
        if (typeof AvatarEngine !== 'undefined') AvatarEngine.unmount('studioSvgPreview');
        prev.innerHTML = buildAnimeSVG(state.companion, companionMood, 'studio', 'full');
      }
    }
    const namePrev = document.getElementById('studioNamePreview');
    if (namePrev) namePrev.textContent = state.companion.name || model.name || 'Claire';
    const subPrev = document.getElementById('studioPersonaBadge');
    if (subPrev) subPrev.textContent = getActivePersonaInfo().label;
  }
}

function setCompanionMood(mood, revertMs = 4500) {
  companionMood = VALID_COMPANION_MOODS.includes(mood) ? mood : 'normal';
  if (typeof AvatarEngine !== 'undefined') {
    AvatarEngine.setMood(companionMood);
    if (companionMood === 'thinking') AvatarEngine.setContextState('thinking');
    else AvatarEngine.setContextState('idle');
  }
  renderCompanion();
  clearTimeout(moodTimer);
  if (revertMs > 0) {
    moodTimer = setTimeout(() => {
      companionMood = (typeof clock !== 'undefined' && clock.running) ? 'focus' : 'normal';
      if (typeof AvatarEngine !== 'undefined') {
        AvatarEngine.setMood(companionMood);
        AvatarEngine.setContextState('idle');
      }
      renderCompanion();
    }, revertMs);
  }
}

function setCompanionTalkingState(active, autoStopMs = 0) {
  const targets = [document.getElementById('companionStage'), document.getElementById('prCompanionStage')];
  targets.forEach(t => t && t.classList.toggle('talking', !!active));
  if (typeof AvatarEngine !== 'undefined') AvatarEngine.setTalking(!!active);
  clearTimeout(talkingTimer);
  if (active && autoStopMs > 0) {
    talkingTimer = setTimeout(() => {
      targets.forEach(t => t && t.classList.remove('talking'));
      if (typeof AvatarEngine !== 'undefined') AvatarEngine.setTalking(false);
    }, autoStopMs);
  }
}

function triggerCompanionTalking(ms = 1600) {
  setCompanionTalkingState(true, ms);
}

// Live emotional cue detection mid-typing or mid-streaming!
function detectLiveMoodFromText(text, isUser = false) {
  const n = typeof trNorm === 'function' ? trNorm(text || '') : String(text || '').toLowerCase();
  if (!n || n.length < 3) return '';
  if (/(haha|hehe|hihi|sjsj|jsjs|😂|🤣|😆|kahkaha|guldum)/.test(n)) return 'laughing';
  if (/(seni seviyorum|askim|sevgilim|canim|💖|💘|😍|❤️|opucuk|ozledim)/.test(n)) return isUser ? 'love' : 'affectionate';
  if (/(saril|yanindayim|kuzum|tatlim|💞)/.test(n)) return 'affectionate';
  if (/(utandim|h-hey|b-ben|😳|💕|kizardim)/.test(n)) return 'shy';
  if (/(sinir|ofke|nefret|gıcık|💢|😡|aptal|saçma)/.test(n)) return 'angry';
  if (/(kustum|naz|hmph|😤|sitem)/.test(n)) return 'pouting';
  if (/(uzuldum|agla|kotuyum|yalniz|moralim bozuk|🥺|😢|💧|kirildim)/.test(n)) return 'sad';
  if (/(oha|gercekten mi|inanamiyorum|sok|😮|😲|neee|ciddi misin)/.test(n)) return 'surprised';
  if (/(uykum|uykulu|esniyorum|😴|gece oldu|yatacagim)/.test(n)) return 'sleepy';
  if (/(😜|😉|saka yaptim|takildim|hihihi)/.test(n)) return 'playful';
  if (/(😏|kolay is|tabii ki|hallederim|ben bilirim)/.test(n)) return 'smug';
  if (/(harika|super|efsane|yasasin|🎉|🤩|✨|basardim)/.test(n)) return 'excited';
  if (/(calis|odak|deneme|soru|matematik|fizik|🔥)/.test(n)) return 'focus';
  return '';
}

function maybeShiftStreamingMood(visibleText) {
  const now = Date.now();
  if (now - lastStreamMoodShiftAt < 900) return;
  const tail = String(visibleText || '').slice(-140);
  const detected = detectLiveMoodFromText(tail, false);
  if (detected && detected !== companionMood) {
    lastStreamMoodShiftAt = now;
    setCompanionMood(detected, 0);
  }
}

function spawnCompanionBurst(emojis = ['💖', '✨', '🌸']) {
  const stage = document.getElementById('companionStage');
  if (!stage || state.companion.hidden) return;
  for (let i = 0; i < 6; i++) {
    const el = document.createElement('span');
    el.className = 'comp-burst-particle';
    el.textContent = emojis[i % emojis.length];
    const dx = (Math.random() - 0.5) * 96;
    const dy = -42 - Math.random() * 58;
    el.style.left = `${30 + Math.random() * 40}%`;
    el.style.top = `${22 + Math.random() * 28}%`;
    el.style.setProperty('--bx', `${Math.round(dx)}px`);
    el.style.setProperty('--by', `${Math.round(dy)}px`);
    el.style.animationDelay = `${i * 55}ms`;
    stage.appendChild(el);
    setTimeout(() => el.remove(), 1050);
  }
}

function showBubble(text, ms = 5200) {
  if (state.companion.hidden) return;
  const b = document.getElementById('companionBubble');
  const dock = document.getElementById('companionDock');
  if (!b) return;
  if (dock) {
    const r = dock.getBoundingClientRect();
    b.classList.toggle('bubble-below', r.top < 92);
  }
  b.textContent = text;
  b.classList.add('show');
  triggerCompanionTalking(Math.min(1800, Math.max(900, String(text || '').length * 22)));
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => b.classList.remove('show'), ms);
}

function reactCompanion(mood, text) {
  setCompanionMood(mood, 4800);
  if (text) showBubble(text, 5400);
}

function onCompanionClick() {
  if (companionDragMoved) return;
  if (typeof AvatarEngine !== 'undefined') AvatarEngine.triggerTapReaction('companionSvgMount');
  toggleChat();
}

function onCompanionDblClick(e) {
  if (e) e.stopPropagation();
  if (companionDragMoved) return;
  if (typeof AvatarEngine !== 'undefined') AvatarEngine.triggerTapReaction('companionSvgMount');
  pokeCompanion();
}

function pokeCompanion() {
  const p = state.companion.personality || 'cheerful';
  const reactions = {
    cheerful: [
      { mood: 'laughing', line: 'Haha gıdıklandım! Sohbet mi edelim, ne yapıyoruz? ✨', fx: ['✨', '😆', '🌸'] },
      { mood: 'playful',  line: 'Hey hey! Beni dürttün, şimdi sıra bende 😜', fx: ['😜', '✨'] }
    ],
    tsundere: [
      { mood: 'pouting', line: 'H-hey! Dürtüp durma beni! İşin gücün yok mu senin?! 😤', fx: ['💢', '😤'] },
      { mood: 'shy',     line: 'B-bi şey diyeceksen direkt söyle, öyle dürtünce şaşırıyorum...', fx: ['😳', '💕'] }
    ],
    gf: [
      { mood: 'affectionate', line: 'Aşkım yine mi ilgimi istiyorsun? Gel buraya 💞', fx: ['💞', '💖', '✨'] },
      { mood: 'playful',      line: 'Dürtmek serbest ama karşılığında biraz sohbet isterim sevgilim 😜💖', fx: ['💖', '😜'] }
    ],
    sensei: [{ mood: 'smug', line: 'Hım, enerjin yerinde görünüyor. Nereye odaklanalım? 🍵', fx: ['🍵', '✨'] }],
    bestie: [{ mood: 'laughing', line: 'Noldu kanka, sıkıldın mı? Gel iki muhabbet çevirelim 😂🔥', fx: ['🔥', '😂'] }],
    kuudere: [{ mood: 'surprised', line: '...Dürtmeye devam edersen sana ekstra soru yazacağım. Şaka. Belki. ❄️', fx: ['❄️', '✨'] }],
    chaotic: [{ mood: 'excited', line: 'BOOP! Sistem aşırı yüklendi, kaotik mod aktif! ⚡😂', fx: ['⚡', '⭐', '💥'] }],
    gothic: [{ mood: 'smug', line: 'Gölgelerden beni dürtmeye cesaret ettin demek... Güzel. 🖤', fx: ['🖤', '✨'] }],
    flirty: [{ mood: 'love', line: 'Dikkatimi çekmek için dürtmene gerek yoktu ki, gözüm zaten sende 💘', fx: ['💘', '✨'] }],
    yandere_lite: [{ mood: 'love', line: 'Beni fark ettin! Başka kimseyi böyle dürtmüyorsun değil mi? 🎀💖', fx: ['💖', '🎀'] }]
  };
  const pool = reactions[p] || reactions.cheerful;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  spawnCompanionBurst(pick.fx || ['✨', '💖']);
  reactCompanion(pick.mood, pick.line);
}

let lastPetTs = 0;
let petCombo = 0;
let lastHiddenTs = 0;
let lastTabQuipTs = 0;

const ALL_MICRO_ANIMS = [
  'anim-hop', 'anim-stretch', 'anim-twirl', 'anim-peek', 'anim-nod',
  'anim-wave', 'anim-hair-flip', 'anim-giggle', 'anim-sway-cute', 'anim-blush-fidget', 'anim-curious-lean'
];

function playCompanionMicroAnim(animClass, ms = 1100) {
  const targets = [
    document.getElementById('companionStage'),
    document.getElementById('prCompanionStage'),
    document.getElementById('studioSvgPreview')
  ];
  targets.forEach(t => {
    if (!t) return;
    t.classList.remove(...ALL_MICRO_ANIMS);
    void t.offsetWidth;
    t.classList.add(animClass);
  });
  setTimeout(() => {
    targets.forEach(t => t && t.classList.remove(animClass));
  }, ms);
}

function petCompanion() {
  petCount++;
  if (typeof AvatarEngine !== 'undefined') AvatarEngine.triggerTapReaction();
  const now = Date.now();
  petCombo = (now - lastPetTs < 4800) ? (petCombo + 1) : 1;
  lastPetTs = now;

  const p = state.companion.personality || 'cheerful';

  // Üçlü okşama kombosu!
  if (petCombo >= 3) {
    petCombo = 0;
    if (typeof addCompanionBondXp === 'function') addCompanionBondXp(6);
    const comboLines = {
      gf: 'Ayyy durma aşkım, eridim resmen! Seni çok ama çok seviyorum 💞💖✨',
      tsundere: 'Y-YETER ARTIK! Kalbim çıkacak şimdi... b-bu kadar şımartma beni! 😳💢💖',
      bestie: 'Kanka kediye çevirdin beni resmen ama kabul, süper enerji geldi 😂🔥✨',
      chaotic: 'MAKSİMUM SEVGİ YÜKLENDİ!! +99999 MUTLULUK PATLAMASI!! 💥💖⚡',
      kuudere: '...Üç kez üst üste okşadın. Pekâlâ, bugün ekstra nazik olacağım. ❄️💕',
      gothic: 'Karanlık kalbimi tamamen fethettin... bu kadar tatlı olmak haksızlık 🖤✨',
      flirty: 'Üç kez üst üste? Resmen bana kur yapıyorsun, çok hoşuma gitti 💘😉',
      sensei: 'Bu içtenliğin gerçekten çok değerli. Ruhum tazelendi 🍵✨',
      yandere_lite: 'EVET!! Hep sadece beni sev, hiç bırakma!! 🎀💖💘'
    };
    spawnCompanionBurst(['💖', '💞', '✨', '🌸', '💘', '⭐']);
    playCompanionMicroAnim('anim-hop', 1200);
    reactCompanion('love', comboLines[p] || 'Ayy çok şımardım!! Dünyanın en mutlu asistanı benim şu an 💖✨🎉');
    return;
  }

  const lines = {
    cheerful: ['Hihi, çok tatlısın! Enerjim fullendi 💖', 'Saçımı bozacaksın ama çok hoşuma gitti ✨', 'Seninle her gün daha güzel geçiyor 🌸'],
    tsundere: ['H-hey! Birden başımı okşama, utanıyorum! 💢', 'T-tamam, sadece birkaç saniye izin veriyorum... fazla şımarma!', 'B-bunu sevdiğimi sanma sakın! 😳'],
    gf: ['Mmm... başımı okşamanı o kadar seviyorum ki canım 💞', 'Hep böyle yanımda ol tamam mı sevgilim? 💖✨', 'Ellerin çok huzur veriyor aşkım 💕'],
    sensei: ['Nazik bir mola ruhu dinlendirir. Teşekkür ederim 🍵', 'İyi kalplisin. Şimdi dingin bir kafayla devam edebiliriz.', 'Huzurlu bir kalp en büyük güçtür 🌸'],
    bestie: ['Eyvallah kanka, moralim düzeldi resmen 😄🔥', 'Kafamı kedi gibi sevdin ama kabul, iyi geldi 😂', 'Kral hareket, motivasyon fullendi! 💪'],
    kuudere: ['...Fena değil. Devam edebilirsin.', 'Kabul ediyorum, biraz hoşuma gitti. Sadece biraz. ❄️', '...Teşekkürler. Sıcaktı.'],
    chaotic: ['SAÇIMDAKİ STATİK ELEKTRİKLE GÜÇLENDİM ⚡✨', 'Okşama bonusu +999 XP! Şimdi dünyayı ele geçirebiliriz!', 'Mırrr... pardon sistem kedileşti! 🐱⚡'],
    gothic: ['Karanlık ruhuma bile sıcaklık kattın... garip ama hoş 🖤', 'Bunu sadece sana izin veriyorum, unutma.', 'Gecenin en huzurlu anı bu galiba 🌙'],
    flirty: ['Böyle yaparsan bütün gün yanından ayrılmam bak 💘', 'Elin çok yumuşakmış... biraz daha? 😉', 'Kalp atışımı hızlandırıyorsun farkında mısın? ✨'],
    yandere_lite: ['Evet, hep sadece benimle ilgilen! 💖🎀', 'Başımı okşamanı çok seviyorum, sonsuza kadar buradayım!', 'Benden başkasına böyle dokunma tamam mı? 💕']
  };
  const arr = lines[p] || lines.cheerful;
  const line = arr[petCount % arr.length];
  const mood = p === 'gf' ? 'affectionate' : (p === 'flirty' || p === 'yandere_lite' ? 'love' : 'shy');
  if (typeof addCompanionBondXp === 'function') addCompanionBondXp(3);
  spawnCompanionBurst(['💖', '💕', '✨']);
  playCompanionMicroAnim('anim-twirl', 900);
  reactCompanion(mood, line);
}

function triggerPlayfulAction() {
  const moods = ['happy', 'excited', 'laughing', 'playful', 'smug', 'affectionate', 'shy', 'love', 'pouting', 'thinking'];
  const pickMood = moods[Math.floor(Math.random() * moods.length)];
  const hr = new Date().getHours();
  const p = state.companion.personality || 'cheerful';
  const quips = {
    gf: ['Canım biraz mola verip benimle konuşsana, özledim 💞', 'Bugün nasıl hissediyorsun sevgilim? Anlat bakalım 💖', 'Beni ekranda istediğin yere sürükleyip koyabilirsin aşkım ✨'],
    bestie: ['Kanka su içtin mi? Bi kalk gerin istersen!', 'Sıkıldıysan gel sohbet edelim, her konudan konuşuruz 🔥', 'Beni tutup ekranın öbür köşesine taşısana 😂'],
    tsundere: ['B-bana öyle bakıp durma, bir şey lazımsa söyle! 😤', 'Sadece canın sıkıldı diye tıkladın değil mi? Hmph!'],
    chaotic: ['Sence kediler gizlice dünyayı yönetiyor mu? Bence %100 ⚡', 'Beyin hücrelerim şu an diskoda dans ediyor! 😆'],
    gothic: ['Gece mi daha huzurlu yoksa yağmur sesi mi? 🖤', 'Bazen sadece sessizce durup düşünmek iyidir.'],
    flirty: ['Sohbeti açsan da biraz konuşsak mı? Özledim 💘', 'Bugün enerjin çok hoşuma gidiyor ✨'],
    kuudere: ['...Bir şey mi düşündün? Dinliyorum.', 'Kısa bir mola verimliliği artırır. ❄️'],
    sensei: ['Nefesini kontrol et, omuzlarını gevşet 🍵', 'Zihin dinlendikçe daha berrak görür.'],
    yandere_lite: ['Buradayım! Hep seni izliyorum — yani destekliyorum! 🎀', 'Bana uzun süredir yazmadın sanki? 👀']
  };
  const base = quips[p] || [
    hr >= 23 || hr < 5 ? 'Gece kuşu modu açık! Çok yorma kendini 🌙' : 'Bir şeye ihtiyacın olursa tek tık uzağındayım 🌸',
    'İstersen ders çalışalım, istersen tamamen başka şeylerden sohbet edelim ✨',
    'Beni fareyle tutup ekranın istediğin yerine koyabilirsin 💖'
  ];
  spawnCompanionBurst(['✨', '🌸']);
  reactCompanion(pickMood, base[Math.floor(Math.random() * base.length)]);
}

function toggleMinimizeCompanion() {
  state.companion.minimized = !state.companion.minimized;
  saveState();
  renderCompanion();
}

function toggleCompanionVisibility() {
  state.companion.hidden = !state.companion.hidden;
  saveState();
  renderCompanion();
  showToast(state.companion.hidden ? 'Karakter gizlendi.' : 'Karakter geri geldi! 🌸');
}

// =========================================================
// NATURAL EYE BLINKING, MOUSE HEAD+EYE PARALLAX & AUTONOMOUS IDLE LIFE
// =========================================================
function scheduleNaturalBlink() {
  clearTimeout(blinkTimer);
  const nextMs = 2300 + Math.floor(Math.random() * 3400);
  blinkTimer = setTimeout(() => {
    if (!['happy', 'laughing', 'sleepy'].includes(companionMood)) {
      const stages = [
        document.getElementById('companionStage'),
        document.getElementById('studioSvgPreview'),
        document.getElementById('prCompanionStage')
      ];
      const doBlink = () => {
        stages.forEach(s => s && s.classList.add('blinking'));
        setTimeout(() => stages.forEach(s => s && s.classList.remove('blinking')), 125);
      };
      doBlink();
      if (Math.random() < 0.25) setTimeout(doBlink, 230);
    }
    scheduleNaturalBlink();
  }, nextMs);
}
scheduleNaturalBlink();

// Spring-Interpolated Smooth Eye + Head Parallax following pointer (Live2D Inertia!)
const parallaxState = {
  tx: 0, ty: 0, cx: 0, cy: 0, running: false
};
let lastPointerX = 0;
let lastPointerY = 0;

function stepSmoothParallax() {
  const targets = [
    document.getElementById('companionStage'),
    document.getElementById('studioSvgPreview'),
    document.getElementById('prCompanionStage')
  ];
  let anyActive = false;
  const lerp = 0.16;
  parallaxState.cx += (parallaxState.tx - parallaxState.cx) * lerp;
  parallaxState.cy += (parallaxState.ty - parallaxState.cy) * lerp;

  for (const el of targets) {
    if (!el || el.offsetParent === null) continue;
    anyActive = true;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height * 0.24;
    const dx = parallaxState.cx - cx;
    const dy = parallaxState.cy - cy;
    const dist = Math.hypot(dx, dy) || 1;
    const eyeX = Math.max(-3.6, Math.min(3.6, (dx / dist) * Math.min(3.6, dist / 58)));
    const eyeY = Math.max(-2.4, Math.min(2.4, (dy / dist) * Math.min(2.4, dist / 72)));
    const headX = (eyeX * 0.85).toFixed(2);
    const headY = (eyeY * 0.68).toFixed(2);
    const headRot = (eyeX * 1.15).toFixed(2);
    el.style.setProperty('--eye-x', eyeX.toFixed(2) + 'px');
    el.style.setProperty('--eye-y', eyeY.toFixed(2) + 'px');
    el.style.setProperty('--head-x', headX + 'px');
    el.style.setProperty('--head-y', headY + 'px');
    el.style.setProperty('--head-rot', headRot + 'deg');
    el.style.setProperty('--tilt-y', (eyeX * 2.2).toFixed(2) + 'deg');
    el.style.setProperty('--tilt-x', (-eyeY * 1.8).toFixed(2) + 'deg');
  }

  const stillMoving = Math.hypot(parallaxState.tx - parallaxState.cx, parallaxState.ty - parallaxState.cy) > 0.6;
  if (anyActive && stillMoving) {
    requestAnimationFrame(stepSmoothParallax);
  } else {
    parallaxState.running = false;
  }
}

document.addEventListener('mousemove', e => {
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;
  parallaxState.tx = e.clientX;
  parallaxState.ty = e.clientY;
  if (!parallaxState.running) {
    parallaxState.running = true;
    requestAnimationFrame(stepSmoothParallax);
  }
});

// Autonomous idle micro-life + expressive animations (wave, hair-flip, giggle, sway, stretch, blush-fidget)
function startCompanionIdleLife() {
  clearInterval(idleLifeTimer);
  idleLifeTimer = setInterval(() => {
    if (!state.companion || state.companion.hidden || state.companion.minimized || state.companion.idleLife === false) return;
    if (companionDragging) return;
    const chatOpen = document.getElementById('chatDrawer')?.classList.contains('open');
    const studioOpen = document.getElementById('studioModal')?.classList.contains('open');
    if (chatOpen || studioOpen) return;
    if (companionMood !== 'normal') return;

    const hr = new Date().getHours();
    const r = Math.random();
    if ((hr >= 23 || hr < 5) && r < 0.42) {
      setCompanionMood('sleepy', 3600);
      playCompanionMicroAnim('anim-stretch', 1300);
    } else if (r < 0.16) {
      setCompanionMood('thinking', 2800);
      playCompanionMicroAnim('anim-curious-lean', 1200);
    } else if (r < 0.32) {
      setCompanionMood('happy', 2600);
      playCompanionMicroAnim('anim-wave', 1250);
    } else if (r < 0.48) {
      setCompanionMood('smug', 2500);
      playCompanionMicroAnim('anim-hair-flip', 1150);
    } else if (r < 0.64) {
      setCompanionMood('playful', 2500);
      playCompanionMicroAnim('anim-sway-cute', 1300);
    } else if (r < 0.78) {
      setCompanionMood('laughing', 2200);
      playCompanionMicroAnim('anim-giggle', 1100);
    } else if (r < 0.90) {
      setCompanionMood('shy', 2400);
      playCompanionMicroAnim('anim-blush-fidget', 1250);
    } else {
      playCompanionMicroAnim('anim-stretch', 1200);
    }
  }, 22000);
}
startCompanionIdleLife();

// Real-time presence & circadian rhythm context for psychological realism!
function getCompanionPresenceContext() {
  const now = new Date();
  const hr = now.getHours();
  let timeVibe = 'gündüz, zinde ve aktif';
  if (hr >= 5 && hr < 11) timeVibe = 'sabah, yeni uyanmış ve ferah';
  else if (hr >= 11 && hr < 17) timeVibe = 'öğleden sonra, enerjik';
  else if (hr >= 17 && hr < 22) timeVibe = 'akşam, rahat ve samimi';
  else timeVibe = 'gece yarısı, loş, derin ve daha içten/yumuşak';

  const lastAt = Number(state?.companion?.lastInteractionAt) || Date.now();
  const minsAgo = Math.max(0, Math.round((Date.now() - lastAt) / 60000));
  let gapDesc = 'şu an aktif sohbettesiniz';
  if (minsAgo >= 360) gapDesc = `${Math.round(minsAgo / 60)} saattir konuşmuyordunuz (özlemiş veya doğalca "nerelerdeydin" hissi verebilirsin)`;
  else if (minsAgo >= 45) gapDesc = `${minsAgo} dakika sonra tekrar yazdı`;

  return `Anlık Zaman & Ruh Hali Bağlamı: Saat ${String(hr).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} (${timeVibe}) | Etkileşim aralığı: ${gapDesc} | Şu anki ruh halin: ${companionMood}.`;
}

function notifyCompanionTabChange(tabId) {
  if (!state?.companion || state.companion.hidden || state.companion.idleLife === false) return;
  const now = Date.now();
  if (now - lastTabQuipTs < 45000) return;
  if (Math.random() > 0.35) return;
  lastTabQuipTs = now;

  const p = state.companion.personality || 'cheerful';
  const map = {
    mistakes: { mood: 'focus', line: p === 'gf' ? 'Hataları birlikte temizleyelim aşkım 💪💞' : 'Hata defterindeki soruları eritme zamanı! 🔥' },
    notebooks: { mood: 'thinking', line: 'Güzel notlar birikiyor! İstersen zihin haritası çıkarayım 🧠✨' },
    curriculum: { mood: 'focus', line: 'Müfredat ilerlemeni kontrol ediyorsun, harika disiplin! 📚' },
    focus: { mood: 'excited', line: p === 'tsundere' ? 'Sayaç açacaksan telefona bakmak yok ona göre! 💢' : 'Odak zamanı! Ben sessizce yanında bekliyorum ⏱️✨' },
    workspace: { mood: 'happy', line: 'Özel alanın harika görünüyor! Kelime kutuna yeni kart ekleyebilirim 🔤' }
  };
  const hit = map[tabId];
  if (hit) {
    playCompanionMicroAnim('anim-peek', 900);
    reactCompanion(hit.mood, hit.line);
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    lastHiddenTs = Date.now();
  } else if (lastHiddenTs > 0 && (Date.now() - lastHiddenTs) > 180000) {
    lastHiddenTs = 0;
    const p = state?.companion?.personality || 'cheerful';
    const backLines = {
      gf: 'Hoş geldin aşkım! Biraz özledim seni 💞',
      tsundere: 'Nihayet döndün! Seni beklemiyordum tabii... sadece merak ettim 💢',
      bestie: 'Hoop hoş geldin kanka, kaldığımız yerden devam! 🔥',
      kuudere: '...Geri döndün. Hoş geldin. ❄️',
      chaotic: 'KULLANICI GERİ DÖNDÜ! SİSTEMLER CANLANDI ⚡😆'
    };
    playCompanionMicroAnim('anim-hop', 1100);
    reactCompanion(p === 'gf' ? 'affectionate' : 'happy', backLines[p] || 'Hoş geldin! Geri döndüğüne sevindim 🌸✨');
  }
});

// Live typing reaction in chat (reacts to emotional words as you type!)
function onChatInputTyping() {
  if (typeof geminiBusy !== 'undefined' && geminiBusy) return;
  const val = document.getElementById('chatInput')?.value || '';
  const cue = detectLiveMoodFromText(val, true);
  if (cue) {
    if (companionMood !== cue) setCompanionMood(cue, 2600);
    return;
  }
  if (companionMood === 'normal' || companionMood === 'sleepy') {
    setCompanionMood('thinking', 2200);
    playCompanionMicroAnim('anim-curious-lean', 1050);
  } else {
    clearTimeout(typingMoodTimer);
    typingMoodTimer = setTimeout(() => {
      if (typeof geminiBusy !== 'undefined' && !geminiBusy && companionMood === 'thinking') {
        setCompanionMood('normal', 0);
      }
    }, 2200);
  }
}

/* =========================================================
   8. CHARACTER STUDIO (3-TAB CUSTOMIZATION + CUSTOM PERSONAS)
   ========================================================= */
function openStudio(tab = 'look') {
  activeStudioTab = ['look', 'persona'].includes(tab) ? tab : 'look';
  const c = state.companion;
  if (c.artStyle === 'vn' || c.artStyle === 'chibi') {
    activeAvatarCategory = 'classic_svg';
  } else {
    const activeModel = getActiveStudioSpriteModel(c);
    activeAvatarCategory = activeModel.category || 'praktika_3d';
  }
  const nameInp = document.getElementById('charNameInput');
  if (nameInp) nameInp.value = c.name || 'Claire';
  renderStudioControls();
  switchStudioTab(activeStudioTab);
  openModal('studioModal');
  renderCompanion();
}

function switchStudioTab(tab) {
  activeStudioTab = tab;
  document.querySelectorAll('.studio-tab-btn').forEach(b => b.classList.toggle('active', b.dataset.stab === tab));
  document.querySelectorAll('.studio-pane').forEach(p => { p.style.display = p.id === 'studioPane_' + tab ? 'block' : 'none'; });
}

function getCompanionBondInfo() {
  const xp = Math.max(0, Number(state?.companion?.bondXp) || 0);
  const tiers = [
    { lv: 1, min: 0,   label: '🌱 Yeni Tanıştık' },
    { lv: 2, min: 40,  label: '🌸 İyi Arkadaş' },
    { lv: 3, min: 120, label: '✨ Yakın Dost' },
    { lv: 4, min: 260, label: '💖 Sırdaş' },
    { lv: 5, min: 500, label: '💞 Ruh İkizi' }
  ];
  let cur = tiers[0];
  for (const t of tiers) { if (xp >= t.min) cur = t; }
  return { ...cur, level: cur.lv, title: cur.label, xp };
}

function addCompanionBondXp(pts = 5) {
  if (!state?.companion) return;
  const before = getCompanionBondInfo().lv;
  state.companion.bondXp = Math.max(0, (Number(state.companion.bondXp) || 0) + pts);
  saveState();
  const after = getCompanionBondInfo();
  if (after.lv > before) {
    showToast(`💞 Bağ Seviyesi Yükseldi: Lv.${after.lv} ${after.label}!`);
    spawnCompanionBurst(['💖', '💞', '✨', '🎉']);
  }
}

function addCompanionMemory(fact) {
  const txt = String(fact || '').trim();
  if (!txt || !state?.companion) return false;
  if (!Array.isArray(state.companion.memories)) state.companion.memories = [];
  if (state.companion.memories.some(m => trNorm(m.text) === trNorm(txt))) return false;
  state.companion.memories.unshift({ id: 'mem_' + uid(), text: txt, at: Date.now() });
  if (state.companion.memories.length > 40) state.companion.memories = state.companion.memories.slice(0, 40);
  saveState();
  renderCompanionMemoriesList();
  return true;
}

function addCompanionMemoryFromInput() {
  const inp = document.getElementById('compMemInput');
  const txt = inp?.value.trim();
  if (!txt) return;
  inp.value = '';
  addCompanionMemory(txt);
  showToast('🧠 Asistanın hafızasına kaydedildi!');
}

function deleteCompanionMemory(id) {
  if (!Array.isArray(state?.companion?.memories)) return;
  state.companion.memories = state.companion.memories.filter(m => m.id !== id);
  saveState();
  renderCompanionMemoriesList();
}

function renderCompanionMemoriesList() {
  const box = document.getElementById('compMemList');
  if (!box) return;
  const list = Array.isArray(state?.companion?.memories) ? state.companion.memories : [];
  if (list.length === 0) {
    box.innerHTML = '<div style="font-size:11.5px; color:var(--text-muted); padding:4px;">Henüz kayıtlı hafıza yok. Sohbette kendinden bahsettikçe asistanın önemli şeyleri otomatik hatırlar!</div>';
    return;
  }
  box.innerHTML = list.map(m => `
    <div class="ws-check-item" style="justify-content:space-between; padding:6px 9px; font-size:12px;">
      <span>🧠 ${esc(m.text)}</span>
      <button type="button" class="btn btn-icon" style="width:22px;height:22px;min-height:22px;" onclick="deleteCompanionMemory('${m.id}')">✕</button>
    </div>
  `).join('');
}

let activeAvatarCategory = 'praktika_3d';

function switchAvatarCategory(cat) {
  activeAvatarCategory = ['praktika_3d', 'anime', 'classic_svg'].includes(cat) ? cat : 'praktika_3d';
  if (activeAvatarCategory === 'classic_svg' && state.companion.artStyle !== 'vn' && state.companion.artStyle !== 'chibi') {
    state.companion.artStyle = 'vn';
    saveState();
    renderCompanion();
  }
  renderStudioControls();
}

function renderStudioControls() {
  const c = state.companion;
  const activeModel = getActiveStudioSpriteModel(c);
  if (!['praktika_3d', 'anime', 'classic_svg'].includes(activeAvatarCategory)) {
    activeAvatarCategory = (c.artStyle === 'vn' || c.artStyle === 'chibi') ? 'classic_svg' : (activeModel.category || 'praktika_3d');
  }

  const catTabs = document.getElementById('studioAvatarCatTabs');
  if (catTabs) {
    catTabs.innerHTML = [
      { id: 'praktika_3d', label: '✨ Praktika 3D (3)' },
      { id: 'anime',       label: '🌸 Anime Modelleri (9)' },
      { id: 'classic_svg', label: '🎨 Klasik / Özelleştirilebilir (SVG & VN)' }
    ].map(t => `<button type="button" class="pill-opt ${activeAvatarCategory === t.id ? 'active' : ''}" onclick="switchAvatarCategory('${t.id}')">${t.label}</button>`).join('');
  }

  const galleryWrap = document.getElementById('studioModelGalleryWrap');
  const studioGallery = document.getElementById('studioModelGallery');
  const classicWrap = document.getElementById('studioClassicSvgWrap');

  const isClassic = activeAvatarCategory === 'classic_svg';
  if (galleryWrap) galleryWrap.style.display = isClassic ? 'none' : 'block';
  if (classicWrap) classicWrap.style.display = isClassic ? 'block' : 'none';

  if (!isClassic && studioGallery && typeof STUDIO_SPRITE_MODELS !== 'undefined') {
    const filtered = STUDIO_SPRITE_MODELS.filter(m => m.category === activeAvatarCategory);
    const isLiveMode = (c.artStyle || 'live_25d') === 'live_25d';
    studioGallery.innerHTML = filtered.map(m => `
      <button type="button" class="studio-model-card ${(isLiveMode && activeModel.id === m.id) ? 'active' : ''}" onclick="selectStudioSpriteModel('${m.id}')">
        <div class="studio-model-thumb ${m.framing === 'full' ? 'is-full-thumb' : ''}"><img src="${m.src}" alt="${esc(m.name)}" style="object-position:${m.facePos};"></div>
        <div class="studio-model-name">${esc(m.name)}</div>
        <div class="studio-model-tag">${esc(m.tag)}</div>
      </button>
    `).join('');
  }

  if (isClassic) {
    const svgModeRow = document.getElementById('classicSvgModeOpts');
    if (svgModeRow) {
      svgModeRow.innerHTML = [
        { id: 'vn',    label: '✨ Visual Novel (Tam Boy SVG)' },
        { id: 'chibi', label: '🌸 Tatlı Chibi (Tam Boy SVG)' }
      ].map(a => `<button type="button" class="pill-opt ${c.artStyle === a.id ? 'active' : ''}" onclick="updateCharField('artStyle','${a.id}')">${a.label}</button>`).join('');
    }
    const presetRow = document.getElementById('presetLooksRow');
    if (presetRow) {
      presetRow.innerHTML = CHAR_PRESETS.map(p =>
        `<button type="button" class="pill-opt" onclick="applyCharPreset('${p.id}')">${p.label}</button>`
      ).join('');
    }
    const skinRow = document.getElementById('skinToneOpts');
    if (skinRow && typeof SKIN_TONES !== 'undefined') {
      skinRow.innerHTML = SKIN_TONES.map(s =>
        `<button type="button" class="color-dot ${(c.skinTone || 'fair') === s.id ? 'active' : ''}" style="background:${s.bottom}" title="${s.label}" onclick="updateCharField('skinTone','${s.id}')"></button>`
      ).join('');
    }
    renderPillGroup('hairStyleOpts', HAIR_STYLE_LIST, 'hairStyle');
    renderPillGroup('eyeStyleOpts', EYE_STYLE_LIST, 'eyeStyle');
    renderPillGroup('outfitStyleOpts', OUTFIT_LIST, 'outfit');
    renderPillGroup('legwearOpts', LEGWEAR_LIST, 'legwear');
    renderPillGroup('shoeOpts', SHOE_LIST, 'shoes');
    renderPillGroup('accessoryOpts', ACCESSORY_LIST, 'accessory');
    renderPillGroup('eyewearOpts', EYEWEAR_LIST, 'eyewear');
    renderPillGroup('backAccOpts', BACK_ACC_LIST, 'backAcc');
    renderPillGroup('propOpts', PROP_LIST, 'prop');
    renderColorDots('hairColorDots', HAIR_COLORS, 'hairColor');
    renderColorDots('eyeColorDots', EYE_COLORS, 'eyeColor');
    renderColorDots('outfitColorDots', OUTFIT_COLORS, 'outfitColor');
    renderColorDots('accentColorDots', typeof ACCENT_COLORS !== 'undefined' ? ACCENT_COLORS : OUTFIT_COLORS, 'accentColor');
  }

  const moodRow = document.getElementById('studioMoodBtns');
  if (moodRow) {
    moodRow.innerHTML = MOOD_META.map(m =>
      `<button type="button" class="pill-opt ${companionMood === m.id ? 'active' : ''}" onclick="previewMood('${m.id}')">${m.label}</button>`
    ).join('');
  }

  renderPersonaStudioSection();
}

function renderPillGroup(containerId, list, field) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const cur = state.companion[field];
  el.innerHTML = list.map(item =>
    `<button type="button" class="pill-opt ${cur === item.id ? 'active' : ''}" onclick="updateCharField('${field}','${item.id}')">${item.label}</button>`
  ).join('');
}

function renderColorDots(containerId, colors, field) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const cur = String(state.companion[field] || colors[0] || '#f48fb1');
  el.innerHTML = colors.map(col =>
    `<button type="button" class="color-dot ${cur.toLowerCase() === col.toLowerCase() ? 'active' : ''}" style="background:${col}" onclick="updateCharField('${field}','${col}')"></button>`
  ).join('') + `<input type="color" value="${cur}" onchange="updateCharField('${field}', this.value)" title="Özel renk seç" style="width:30px; height:30px; border:none; background:none; cursor:pointer;">`;
}

function renderPersonaStudioSection() {
  const c = state.companion;
  const grid = document.getElementById('personaPresetGrid');
  if (grid && typeof PERSONA_PRESETS !== 'undefined') {
    grid.innerHTML = PERSONA_PRESETS.map(p => `
      <button type="button" class="persona-card ${c.personality === p.id ? 'active' : ''}" onclick="selectPersonaPreset('${p.id}')">
        <div class="persona-card-title">${p.label}</div>
        <div class="persona-card-desc">${p.shortDesc}</div>
      </button>
    `).join('');
  }

  const setSlider = (id, valId, val) => {
    const inp = document.getElementById(id);
    const lbl = document.getElementById(valId);
    if (inp) inp.value = String(val);
    if (lbl) lbl.textContent = `${val}%`;
  };
  setSlider('traitEnergySlider', 'traitEnergyVal', Number(c.energy ?? 75));
  setSlider('traitWarmthSlider', 'traitWarmthVal', Number(c.warmth ?? 85));
  setSlider('traitHumorSlider', 'traitHumorVal', Number(c.humor ?? 65));

  const notesEl = document.getElementById('personaNotesInput');
  if (notesEl) notesEl.value = c.personaNotes || '';

  const nickEl = document.getElementById('compNicknameInput');
  if (nickEl) nickEl.value = c.userNickname || '';

  const lenEl = document.getElementById('compRespLenSelect');
  if (lenEl) lenEl.value = c.responseLength || 'medium';

  const emoteChk = document.getElementById('compActionEmotesToggle');
  if (emoteChk) emoteChk.checked = c.useActionEmotes !== false;

  const exDlgEl = document.getElementById('compExampleDialogInput');
  if (exDlgEl) exDlgEl.value = c.exampleDialogue || '';

  const bondBadge = document.getElementById('compBondBadge');
  if (bondBadge) {
    const b = getCompanionBondInfo();
    bondBadge.textContent = `Lv.${b.lv} ${b.label} (${b.xp} XP)`;
  }

  const openChatChk = document.getElementById('openChatModeToggle');
  if (openChatChk) openChatChk.checked = c.openChatMode !== false;

  const idleChk = document.getElementById('idleLifeToggle');
  if (idleChk) idleChk.checked = c.idleLife !== false;

  renderCompanionMemoriesList();
  renderCustomPersonasList();
}

function selectPersonaPreset(personaId) {
  const preset = (typeof PERSONA_PRESETS !== 'undefined' ? PERSONA_PRESETS : []).find(p => p.id === personaId);
  state.companion.personality = personaId;
  if (preset && personaId !== 'custom') {
    state.companion.energy = preset.energy;
    state.companion.warmth = preset.warmth;
    state.companion.humor = preset.humor;
  }
  saveState();
  renderPersonaStudioSection();
  renderCompanion();
  const moodMap = {
    cheerful: 'happy', tsundere: 'pouting', sensei: 'normal', bestie: 'playful',
    kuudere: 'thinking', chaotic: 'laughing', gothic: 'smug', flirty: 'love',
    gf: 'affectionate', yandere_lite: 'love', custom: 'excited'
  };
  setCompanionMood(moodMap[personaId] || 'happy', 2600);
}

function updatePersonaTrait(field, val) {
  const num = Math.max(0, Math.min(100, Number(val) || 0));
  state.companion[field] = num;
  const map = { energy: 'traitEnergyVal', warmth: 'traitWarmthVal', humor: 'traitHumorVal' };
  const lbl = document.getElementById(map[field]);
  if (lbl) lbl.textContent = `${num}%`;
  saveState();
}

function updatePersonaNotes(val) {
  state.companion.personaNotes = String(val || '');
  saveState();
}

function toggleCompanionFlag(field, checked) {
  state.companion[field] = !!checked;
  if (field === 'openChatMode') state.companion.unfilteredMode = !!checked;
  saveState();
  if (field === 'idleLife') startCompanionIdleLife();
  if (field === 'useActionEmotes' && typeof syncDescriptionsToggleUI === 'function') syncDescriptionsToggleUI();
}

function renderCustomPersonasList() {
  const listEl = document.getElementById('customPersonasList');
  if (!listEl) return;
  const list = Array.isArray(state.companion.customPersonas) ? state.companion.customPersonas : [];
  if (list.length === 0) {
    listEl.innerHTML = '<div style="font-size:12px; color:var(--text-muted); padding:6px 2px;">Henüz özel kişilik kaydetmedin. Aşağıdan tamamen kendi karakterini oluşturabilirsin!</div>';
    return;
  }
  listEl.innerHTML = list.map(p => {
    const isActive = state.companion.personality === 'custom' && state.companion.activeCustomPersonaId === p.id;
    return `
      <div class="custom-persona-row ${isActive ? 'active' : ''}">
        <div style="flex:1; min-width:0; cursor:pointer;" onclick="activateCustomPersona('${p.id}')">
          <div style="font-weight:800; font-size:13px;">${isActive ? '✅ ' : '✍️ '}${esc(p.name)}</div>
          <div style="font-size:11.5px; color:var(--text-muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${esc(p.prompt || '')}</div>
        </div>
        <button type="button" class="btn btn-sm" onclick="editCustomPersona('${p.id}')" title="Düzenle">✎</button>
        <button type="button" class="btn btn-sm btn-danger" onclick="deleteCustomPersona('${p.id}')" title="Sil">✕</button>
      </div>
    `;
  }).join('');
}

function activateCustomPersona(id) {
  const hit = (state.companion.customPersonas || []).find(p => p.id === id);
  if (!hit) return;
  state.companion.personality = 'custom';
  state.companion.activeCustomPersonaId = hit.id;
  saveState();
  renderPersonaStudioSection();
  renderCompanion();
  showToast(`"${hit.name}" kişiliği aktif edildi! ✨`);
}

function editCustomPersona(id) {
  const hit = (state.companion.customPersonas || []).find(p => p.id === id);
  if (!hit) return;
  editingCustomPersonaId = hit.id;
  document.getElementById('cpNameInput').value = hit.name || '';
  document.getElementById('cpPromptInput').value = hit.prompt || '';
  document.getElementById('cpStyleInput').value = hit.style || '';
  const btn = document.getElementById('cpSaveBtn');
  if (btn) btn.textContent = '💾 Özel Kişiliği Güncelle';
}

function resetCustomPersonaForm() {
  editingCustomPersonaId = '';
  const n = document.getElementById('cpNameInput');
  const p = document.getElementById('cpPromptInput');
  const s = document.getElementById('cpStyleInput');
  const b = document.getElementById('cpSaveBtn');
  if (n) n.value = '';
  if (p) p.value = '';
  if (s) s.value = '';
  if (b) b.textContent = '+ Özel Kişiliği Kaydet & Aktif Et';
}

function saveCustomPersonaForm(e) {
  if (e) e.preventDefault();
  const name = document.getElementById('cpNameInput')?.value.trim();
  const prompt = document.getElementById('cpPromptInput')?.value.trim();
  const style = document.getElementById('cpStyleInput')?.value.trim() || '';
  if (!name || !prompt) {
    showToast('Özel kişilik için isim ve karakter tanımı yazmalısın.');
    return;
  }
  if (!Array.isArray(state.companion.customPersonas)) state.companion.customPersonas = [];

  if (editingCustomPersonaId) {
    const hit = state.companion.customPersonas.find(x => x.id === editingCustomPersonaId);
    if (hit) {
      hit.name = name;
      hit.prompt = prompt;
      hit.style = style;
      state.companion.personality = 'custom';
      state.companion.activeCustomPersonaId = hit.id;
    }
    showToast(`"${name}" güncellendi! ✨`);
  } else {
    const newId = 'cp_' + uid();
    state.companion.customPersonas.push({ id: newId, name, prompt, style });
    state.companion.personality = 'custom';
    state.companion.activeCustomPersonaId = newId;
    showToast(`"${name}" oluşturuldu ve aktif edildi! 🎉`);
  }

  saveState();
  resetCustomPersonaForm();
  renderPersonaStudioSection();
  renderCompanion();
  setCompanionMood('excited', 2400);
}

function deleteCustomPersona(id) {
  if (!Array.isArray(state.companion.customPersonas)) return;
  state.companion.customPersonas = state.companion.customPersonas.filter(p => p.id !== id);
  if (state.companion.activeCustomPersonaId === id) {
    state.companion.activeCustomPersonaId = state.companion.customPersonas[0]?.id || '';
    if (!state.companion.activeCustomPersonaId && state.companion.personality === 'custom') {
      state.companion.personality = 'cheerful';
    }
  }
  if (editingCustomPersonaId === id) resetCustomPersonaForm();
  saveState();
  renderPersonaStudioSection();
  renderCompanion();
  showToast('Özel kişilik silindi.');
}

function selectStudioSpriteModel(modelId) {
  const m = (typeof STUDIO_SPRITE_MODELS !== 'undefined' ? STUDIO_SPRITE_MODELS : []).find(x => x.id === modelId);
  if (!m) return;
  const knownNames = STUDIO_SPRITE_MODELS.map(x => x.name.toLowerCase());
  const curName = String(state.companion.name || '').trim().toLowerCase();
  if (!curName || knownNames.includes(curName)) {
    state.companion.name = m.name;
    const nameInp = document.getElementById('charNameInput');
    if (nameInp) nameInp.value = m.name;
  }
  state.companion.artStyle = 'live_25d';
  state.companion.studioModel = m.id;
  activeAvatarCategory = m.category || 'praktika_3d';
  saveState();
  if (typeof AvatarEngine !== 'undefined') AvatarEngine.setModel(m.id);
  renderStudioControls();
  renderCompanion();
  spawnCompanionBurst(['✨', '💖', '🌸']);
  showToast(`Canlı Karakter: ${m.name} (${m.tag}) ✨`);
}

const SVG_WARDROBE_FIELDS = ['skinTone', 'hairStyle', 'hairColor', 'eyeStyle', 'eyeColor', 'outfit', 'outfitColor', 'accentColor', 'legwear', 'shoes', 'accessory', 'eyewear', 'backAcc', 'prop'];

function updateCharField(field, val) {
  if (field === 'name') {
    state.companion.name = String(val || '').trim() || getActiveStudioSpriteModel(state.companion).name;
  } else if (val !== undefined && val !== '') {
    state.companion[field] = val;
    if (SVG_WARDROBE_FIELDS.includes(field) && state.companion.artStyle === 'live_25d') {
      state.companion.artStyle = 'vn';
      activeAvatarCategory = 'classic_svg';
    }
  }
  saveState();
  renderCompanion();
  if (document.getElementById('studioModal')?.classList.contains('open')) {
    if (field !== 'name') renderStudioControls();
  }
}

function applyCharPreset(presetId) {
  const p = CHAR_PRESETS.find(x => x.id === presetId);
  if (!p) return;
  const { id, label, ...fields } = p;
  const targetStyle = fields.artStyle || (state.companion.artStyle === 'chibi' ? 'chibi' : 'vn');
  state.companion = { ...state.companion, ...fields, artStyle: targetStyle };
  activeAvatarCategory = 'classic_svg';
  saveState();
  renderStudioControls();
  setCompanionMood('excited', 2200);
  spawnCompanionBurst(['✨', '👗', '💖']);
}

function randomizeCompanionLook() {
  if (state.companion.artStyle === 'vn' || state.companion.artStyle === 'chibi') {
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    state.companion = {
      ...state.companion,
      hairStyle: pick(HAIR_STYLE_LIST).id,
      hairColor: pick(HAIR_COLORS),
      eyeStyle: pick(EYE_STYLE_LIST).id,
      eyeColor: pick(EYE_COLORS),
      outfit: pick(OUTFIT_LIST).id,
      outfitColor: pick(OUTFIT_COLORS),
      accentColor: pick(typeof ACCENT_COLORS !== 'undefined' ? ACCENT_COLORS : OUTFIT_COLORS),
      legwear: pick(LEGWEAR_LIST).id,
      shoes: pick(SHOE_LIST).id,
      accessory: pick(ACCESSORY_LIST).id,
      eyewear: Math.random() < 0.35 ? pick(EYEWEAR_LIST).id : 'none',
      backAcc: Math.random() < 0.45 ? pick(BACK_ACC_LIST).id : 'none',
      prop: Math.random() < 0.6 ? pick(PROP_LIST).id : 'none'
    };
    saveState();
    renderStudioControls();
    renderCompanion();
    setCompanionMood('excited', 2200);
    showToast('Yeni rastgele kombin hazır! 🎲✨');
    return;
  }
  if (typeof STUDIO_SPRITE_MODELS !== 'undefined' && STUDIO_SPRITE_MODELS.length > 1) {
    const others = STUDIO_SPRITE_MODELS.filter(m => m.id !== state.companion.studioModel);
    const chosen = others[Math.floor(Math.random() * others.length)] || STUDIO_SPRITE_MODELS[0];
    selectStudioSpriteModel(chosen.id);
  }
}

function previewMood(m) {
  setCompanionMood(m, 0);
  if (document.getElementById('studioModal')?.classList.contains('open')) {
    renderStudioControls();
  }
}
