// =========================================================
// MODUL: companion.js — Anime Asistan Çizimi, Tepkiler & Karakter Atölyesi
// Unity karşılığı: CharacterController / CustomizationUI
// =========================================================

/* =========================================================
   7. EXPRESSIVE & CUSTOMIZABLE ANIME COMPANION SVG ENGINE
   ========================================================= */
function darkenHex(hex, amount = 28) {
  let c = (hex || '#f48fb1').replace('#', '');
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const num = parseInt(c, 16);
  const r = Math.max(0, (num >> 16) - amount);
  const g = Math.max(0, ((num >> 8) & 255) - amount);
  const b = Math.max(0, (num & 255) - amount);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function lightenHex(hex, amount = 34) {
  let c = (hex || '#f48fb1').replace('#', '');
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const num = parseInt(c, 16);
  const r = Math.min(255, (num >> 16) + amount);
  const g = Math.min(255, ((num >> 8) & 255) + amount);
  const b = Math.min(255, (num & 255) + amount);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function buildAnimeSVG(cfg, mood = 'normal', idPrefix = 'main') {
  const hc = cfg.hairColor || '#f48fb1';
  const hcDark = darkenHex(hc, 38);
  const hcLight = lightenHex(hc, 42);
  const ec = cfg.eyeColor || '#c2185b';
  const ecDark = darkenHex(ec, 45);
  const oc = cfg.outfitColor || '#3b4c7a';
  const ocDark = darkenHex(oc, 30);
  const ocLight = lightenHex(oc, 35);

  // Back Hair styles
  let backHair = '';
  if (cfg.hairStyle === 'long') {
    backHair = `
      <path d="M52,88 C42,135 40,185 52,218 L168,218 C180,185 178,135 168,88 C162,48 138,34 110,34 C82,34 58,48 52,88 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="2"/>
    `;
  } else if (cfg.hairStyle === 'twintails') {
    backHair = `
      <path d="M56,95 C30,105 16,150 26,202 C38,195 50,175 56,145 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="2"/>
      <path d="M164,95 C190,105 204,150 194,202 C182,195 170,175 164,145 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="2"/>
      <circle cx="52" cy="96" r="7" fill="${ocLight}"/>
      <circle cx="168" cy="96" r="7" fill="${ocLight}"/>
      <path d="M56,88 C52,130 58,158 72,172 L148,172 C162,158 168,130 164,88 C160,48 138,34 110,34 C82,34 60,48 56,88 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="2"/>
    `;
  } else if (cfg.hairStyle === 'wavy') {
    backHair = `
      <path d="M52,88 C38,120 48,145 38,175 C32,194 44,214 58,220 L162,220 C176,214 188,194 182,175 C172,145 182,120 168,88 C162,46 138,34 110,34 C82,34 58,46 52,88 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="2"/>
    `;
  } else {
    // bob
    backHair = `
      <path d="M52,90 C46,125 52,152 68,164 L152,164 C168,152 174,125 168,90 C162,48 138,34 110,34 C82,34 58,48 52,90 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="2"/>
    `;
  }

  // Outfits
  let outfitSvg = '';
  if (cfg.outfit === 'sailor') {
    outfitSvg = `
      <path d="M62,224 C64,185 82,168 110,168 C138,168 156,185 158,224 Z" fill="#ffffff" stroke="${ocDark}" stroke-width="2"/>
      <path d="M74,174 L110,204 L146,174 L138,167 L110,185 L82,167 Z" fill="${oc}"/>
      <path d="M80,175 L110,198 L140,175" fill="none" stroke="#ffffff" stroke-width="2"/>
      <path d="M100,196 L110,190 L120,196 L115,212 L110,204 L105,212 Z" fill="#e15b91"/>
    `;
  } else if (cfg.outfit === 'hoodie') {
    outfitSvg = `
      <path d="M56,224 C60,182 80,166 110,166 C140,166 160,182 164,224 Z" fill="${oc}" stroke="${ocDark}" stroke-width="2"/>
      <path d="M84,168 C94,184 126,184 136,168" fill="${ocLight}" stroke="${ocDark}" stroke-width="1.5"/>
      <line x1="99" y1="180" x2="97" y2="206" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="121" y1="180" x2="123" y2="206" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/>
    `;
  } else if (cfg.outfit === 'yukata') {
    outfitSvg = `
      <path d="M58,224 C62,184 82,168 110,168 C138,168 158,184 162,224 Z" fill="${oc}" stroke="${ocDark}" stroke-width="2"/>
      <path d="M88,168 L122,224" stroke="#ffffff" stroke-width="6"/>
      <path d="M132,168 L104,212" stroke="#ffd1e1" stroke-width="6"/>
      <circle cx="80" cy="202" r="5" fill="#ffd1e1" opacity="0.8"/>
      <circle cx="142" cy="206" r="4" fill="#ffd1e1" opacity="0.8"/>
    `;
  } else if (cfg.outfit === 'mage') {
    outfitSvg = `
      <path d="M56,224 C60,182 80,166 110,166 C140,166 160,182 164,224 Z" fill="${oc}" stroke="${ocDark}" stroke-width="2"/>
      <path d="M72,175 Q110,204 148,175 L154,195 Q110,214 66,195 Z" fill="${ocDark}"/>
      <polygon points="110,184 113,191 120,191 114,195 116,202 110,198 104,202 106,195 100,191 107,191" fill="#fbbf24"/>
    `;
  } else {
    // cardigan
    outfitSvg = `
      <path d="M60,224 C62,184 82,168 110,168 C138,168 158,184 160,224 Z" fill="${oc}" stroke="${ocDark}" stroke-width="2"/>
      <path d="M96,168 L110,224 L124,168 Z" fill="#fff7f9"/>
      <circle cx="110" cy="195" r="3" fill="${ocDark}"/>
      <circle cx="110" cy="210" r="3" fill="${ocDark}"/>
    `;
  }

  // Eyes by mood
  let eyesSvg = '';
  if (mood === 'happy') {
    eyesSvg = `
      <path d="M74,114 Q86,101 98,114" fill="none" stroke="#3b2230" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M122,114 Q134,101 146,114" fill="none" stroke="#3b2230" stroke-width="3.6" stroke-linecap="round"/>
    `;
  } else if (mood === 'sleepy') {
    eyesSvg = `
      <path d="M74,112 Q86,118 98,112" fill="none" stroke="#3b2230" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M122,112 Q134,118 146,112" fill="none" stroke="#3b2230" stroke-width="3.2" stroke-linecap="round"/>
    `;
  } else {
    const isStar = mood === 'excited';
    const isFocus = mood === 'focus';
    const pupilDx = mood === 'shy' ? 3 : 0;
    eyesSvg = `
      <g class="eye-open">
        <!-- Left Eye -->
        <ellipse cx="86" cy="112" rx="12" ry="${isFocus ? 11 : 13.5}" fill="#ffffff"/>
        <ellipse cx="${86 + pupilDx}" cy="113" rx="9.5" ry="${isFocus ? 9 : 11}" fill="url(#${idPrefix}_eg)"/>
        <circle cx="${86 + pupilDx}" cy="114" r="4.5" fill="${ecDark}"/>
        ${isStar
          ? `<polygon points="86,105 88,111 94,113 88,115 86,121 84,115 78,113 84,111" fill="#ffffff"/>`
          : `<circle cx="${82 + pupilDx}" cy="107" r="3.4" fill="#ffffff"/><circle cx="${90 + pupilDx}" cy="118" r="1.8" fill="#ffffff" opacity="0.9"/>`
        }
        <path d="M72,106 Q86,96 100,106" fill="none" stroke="#2c1a24" stroke-width="3.4" stroke-linecap="round"/>

        <!-- Right Eye -->
        <ellipse cx="134" cy="112" rx="12" ry="${isFocus ? 11 : 13.5}" fill="#ffffff"/>
        <ellipse cx="${134 + pupilDx}" cy="113" rx="9.5" ry="${isFocus ? 9 : 11}" fill="url(#${idPrefix}_eg)"/>
        <circle cx="${134 + pupilDx}" cy="114" r="4.5" fill="${ecDark}"/>
        ${isStar
          ? `<polygon points="134,105 136,111 142,113 136,115 134,121 132,115 126,113 132,111" fill="#ffffff"/>`
          : `<circle cx="${130 + pupilDx}" cy="107" r="3.4" fill="#ffffff"/><circle cx="${138 + pupilDx}" cy="118" r="1.8" fill="#ffffff" opacity="0.9"/>`
        }
        <path d="M120,106 Q134,96 148,106" fill="none" stroke="#2c1a24" stroke-width="3.4" stroke-linecap="round"/>
      </g>
    `;
  }

  // Eyebrows
  let browsSvg = '';
  if (mood === 'focus') {
    browsSvg = `
      <path d="M75,93 L96,98" stroke="${hcDark}" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M145,93 L124,98" stroke="${hcDark}" stroke-width="2.5" stroke-linecap="round"/>
    `;
  } else if (mood === 'shy') {
    browsSvg = `
      <path d="M75,97 Q86,91 96,95" fill="none" stroke="${hcDark}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M124,95 Q134,91 145,97" fill="none" stroke="${hcDark}" stroke-width="2.2" stroke-linecap="round"/>
    `;
  } else {
    browsSvg = `
      <path d="M76,94 Q86,89 96,94" fill="none" stroke="${hcDark}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M124,94 Q134,89 144,94" fill="none" stroke="${hcDark}" stroke-width="2.2" stroke-linecap="round"/>
    `;
  }

  // Mouth
  let mouthSvg = '';
  if (mood === 'happy' || mood === 'excited') {
    mouthSvg = `<path d="M101,134 Q110,147 119,134 Z" fill="#f06292" stroke="#3b2230" stroke-width="1.8"/>`;
  } else if (mood === 'focus') {
    mouthSvg = `<path d="M104,137 Q110,135 116,137" fill="none" stroke="#3b2230" stroke-width="2.2" stroke-linecap="round"/>`;
  } else if (mood === 'shy') {
    mouthSvg = `<path d="M103,136 Q106.5,140 110,136 Q113.5,140 117,136" fill="none" stroke="#3b2230" stroke-width="2.2" stroke-linecap="round"/>`;
  } else if (mood === 'sleepy') {
    mouthSvg = `<ellipse cx="110" cy="138" rx="4.5" ry="5" fill="#f06292" stroke="#3b2230" stroke-width="1.6"/>`;
  } else {
    mouthSvg = `<path d="M102,135 Q110,142 118,135" fill="none" stroke="#3b2230" stroke-width="2.3" stroke-linecap="round"/>`;
  }

  // Accessories
  let accSvg = '';
  if (cfg.accessory === 'cat') {
    accSvg = `
      <polygon points="58,64 46,24 84,46" fill="${hc}" stroke="${hcDark}" stroke-width="2" stroke-linejoin="round"/>
      <polygon points="60,57 53,34 76,48" fill="#ffb3c6"/>
      <polygon points="162,64 174,24 136,46" fill="${hc}" stroke="${hcDark}" stroke-width="2" stroke-linejoin="round"/>
      <polygon points="160,57 167,34 144,48" fill="#ffb3c6"/>
    `;
  } else if (cfg.accessory === 'headphones') {
    accSvg = `
      <path d="M52,102 C50,36 170,36 168,102" fill="none" stroke="#2d2a3e" stroke-width="7" stroke-linecap="round"/>
      <rect x="42" y="92" width="15" height="32" rx="7" fill="${ocLight}" stroke="#2d2a3e" stroke-width="2"/>
      <rect x="163" y="92" width="15" height="32" rx="7" fill="${ocLight}" stroke="#2d2a3e" stroke-width="2"/>
    `;
  } else if (cfg.accessory === 'glasses') {
    accSvg = `
      <circle cx="86" cy="113" r="16" fill="rgba(255,255,255,0.16)" stroke="#3b2230" stroke-width="2.4"/>
      <circle cx="134" cy="113" r="16" fill="rgba(255,255,255,0.16)" stroke="#3b2230" stroke-width="2.4"/>
      <line x1="102" y1="113" x2="118" y2="113" stroke="#3b2230" stroke-width="2.4"/>
    `;
  } else if (cfg.accessory === 'sakura') {
    accSvg = `
      <g transform="translate(152,66)">
        <circle cx="0" cy="-7" r="6" fill="#ffb3d1"/>
        <circle cx="7" cy="-2" r="6" fill="#ffb3d1"/>
        <circle cx="4" cy="6" r="6" fill="#ffb3d1"/>
        <circle cx="-4" cy="6" r="6" fill="#ffb3d1"/>
        <circle cx="-7" cy="-2" r="6" fill="#ffb3d1"/>
        <circle cx="0" cy="0" r="3.5" fill="#fde047"/>
      </g>
    `;
  } else if (cfg.accessory === 'star') {
    accSvg = `
      <polygon points="152,48 156,58 167,58 158,64 161,74 152,68 143,74 146,64 137,58 148,58" fill="#fbbf24" stroke="#b45309" stroke-width="1.5"/>
    `;
  } else if (cfg.accessory === 'ribbon') {
    accSvg = `
      <g transform="translate(150,58) rotate(18)">
        <ellipse cx="-11" cy="0" rx="11" ry="7" fill="#e15b91"/>
        <ellipse cx="11" cy="0" rx="11" ry="7" fill="#e15b91"/>
        <circle cx="0" cy="0" r="4.5" fill="#ffd1e1"/>
      </g>
    `;
  }

  // Mood Floating Effects
  let fxSvg = '';
  if (mood === 'happy' || mood === 'shy') {
    fxSvg = `<text x="174" y="54" font-size="22" class="chibi-fx">💖</text>`;
  } else if (mood === 'excited') {
    fxSvg = `<text x="170" y="50" font-size="22" class="chibi-fx">✨</text><text x="26" y="66" font-size="18" class="chibi-fx">⭐</text>`;
  } else if (mood === 'focus') {
    fxSvg = `<text x="172" y="54" font-size="20" class="chibi-fx">🔥</text>`;
  } else if (mood === 'sleepy') {
    fxSvg = `<text x="166" y="56" font-size="18" font-weight="800" fill="var(--accent)" class="chibi-fx">zZz</text>`;
  } else if (mood === 'thinking') {
    fxSvg = `<text x="170" y="52" font-size="20" class="chibi-fx">💭</text>`;
  }

  const blushOpacity = (mood === 'shy' || mood === 'happy') ? 0.72 : 0.38;

  return `
  <svg viewBox="0 0 220 230" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="${idPrefix}_hg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${hcLight}"/>
        <stop offset="55%" stop-color="${hc}"/>
        <stop offset="100%" stop-color="${hcDark}"/>
      </linearGradient>
      <linearGradient id="${idPrefix}_eg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${ecDark}"/>
        <stop offset="60%" stop-color="${ec}"/>
        <stop offset="100%" stop-color="${lightenHex(ec, 55)}"/>
      </linearGradient>
      <linearGradient id="${idPrefix}_skin" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#fff1e8"/>
        <stop offset="100%" stop-color="#ffe0d1"/>
      </linearGradient>
    </defs>

    <!-- Soft Backdrop Aura -->
    <circle cx="110" cy="126" r="88" fill="var(--accent-soft)" opacity="0.65"/>

    <g class="chibi-body-anim">
      <!-- Back Hair -->
      <g class="chibi-hair-back">${backHair}</g>

      <!-- Neck & Outfit -->
      <rect x="98" y="150" width="24" height="24" rx="8" fill="#f7cdb9"/>
      ${outfitSvg}

      <!-- Ears -->
      <circle cx="57" cy="116" r="9" fill="#ffe0d1"/>
      <circle cx="163" cy="116" r="9" fill="#ffe0d1"/>

      <!-- Head / Face -->
      <path d="M58,100 C58,64 80,46 110,46 C140,46 162,64 162,100 C162,135 138,158 110,158 C82,158 58,135 58,100 Z"
            fill="url(#${idPrefix}_skin)" stroke="#d9a796" stroke-width="1.5"/>

      <!-- Blush -->
      <ellipse cx="76" cy="126" rx="10" ry="5.5" fill="#ff7aa2" opacity="${blushOpacity}"/>
      <ellipse cx="144" cy="126" rx="10" ry="5.5" fill="#ff7aa2" opacity="${blushOpacity}"/>

      <!-- Eyes, Brows, Nose, Mouth -->
      ${eyesSvg}
      ${browsSvg}
      <circle cx="110" cy="124" r="1.4" fill="#d99a89"/>
      ${mouthSvg}

      <!-- Front Bangs & Side Framing Hair -->
      <path d="M54,104 C54,54 78,34 110,34 C142,34 166,54 166,104
               C162,84 154,74 146,84 C142,68 130,64 124,88
               C116,68 106,66 102,90 C94,68 80,68 74,86
               C66,74 58,84 54,104 Z"
            fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.8" stroke-linejoin="round"/>
      <!-- Side hair locks -->
      <path d="M54,94 C48,125 52,150 62,166 C65,148 64,126 65,102 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.4"/>
      <path d="M166,94 C172,125 168,150 158,166 C155,148 156,126 155,102 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.4"/>
      <!-- Hair Gloss Highlight -->
      <path d="M74,64 Q110,50 146,64" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" opacity="0.45"/>

      <!-- Accessory -->
      ${accSvg}
    </g>

    ${fxSvg}
  </svg>
  `;
}

function renderCompanion() {
  const dock = document.getElementById('companionDock');
  const stage = document.getElementById('companionStage');
  dock.style.display = state.companion.hidden ? 'none' : 'flex';
  stage.classList.toggle('minimized', !!state.companion.minimized);
  stage.classList.toggle('chibi-excited', companionMood === 'excited');
  document.getElementById('minCompBtn').textContent = state.companion.minimized ? '+' : '_';

  document.getElementById('companionSvgMount').innerHTML = buildAnimeSVG(state.companion, companionMood, 'dock');
  document.getElementById('chatHeaderAvatar').innerHTML = buildAnimeSVG(state.companion, companionMood, 'head');
  document.getElementById('chatHeaderName').textContent = state.companion.name || 'Hana';

  const studioOpen = document.getElementById('studioModal').classList.contains('open');
  if (studioOpen) {
    document.getElementById('studioSvgPreview').innerHTML = buildAnimeSVG(state.companion, companionMood, 'studio');
    document.getElementById('studioNamePreview').textContent = state.companion.name || 'Hana';
  }
}

function setCompanionMood(mood, revertMs = 4500) {
  companionMood = mood;
  renderCompanion();
  clearTimeout(moodTimer);
  if (revertMs > 0) {
    moodTimer = setTimeout(() => {
      companionMood = clock.running ? 'focus' : 'normal';
      renderCompanion();
    }, revertMs);
  }
}

function showBubble(text, ms = 5200) {
  if (state.companion.hidden) return;
  const b = document.getElementById('companionBubble');
  b.textContent = text;
  b.classList.add('show');
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => b.classList.remove('show'), ms);
}

function reactCompanion(mood, text) {
  setCompanionMood(mood, 4800);
  if (text) showBubble(text, 5400);
}

function onCompanionClick() {
  toggleChat();
}

function petCompanion() {
  petCount++;
  const p = state.companion.personality;
  let line = 'Hihi, teşekkürler! Birlikte YKS\'yi halledeceğiz 💖';
  if (p === 'tsundere') {
    line = petCount % 2 === 1 ? 'H-hey! Birden başımı okşama, utanıyorum! 💢' : 'T-tamam, sadece dersine odaklanacaksan izin veriyorum...';
  } else if (p === 'sensei') {
    line = 'Nazik bir mola zihni tazeler. Şimdi yeniden odaklanalım 🍵';
  } else if (petCount % 2 === 0) {
    line = 'Çok tatlısın! Enerjim fullendi, haydi devam ✨';
  }
  reactCompanion('shy', line);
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

// Natural periodic eye blinking
setInterval(() => {
  if (companionMood === 'happy' || companionMood === 'sleepy') return;
  const stage = document.getElementById('companionStage');
  if (!stage) return;
  stage.classList.add('blinking');
  setTimeout(() => stage.classList.remove('blinking'), 150);
}, 4200);

/* =========================================================
   8. CHARACTER STUDIO (CUSTOMIZATION UI)
   ========================================================= */
function openStudio() {
  document.getElementById('charNameInput').value = state.companion.name;
  document.getElementById('charPersonaInput').value = state.companion.personality;
  renderStudioControls();
  openModal('studioModal');
  renderCompanion();
}

function renderStudioControls() {
  document.getElementById('presetLooksRow').innerHTML = CHAR_PRESETS.map(p =>
    `<button type="button" class="pill-opt" onclick="applyCharPreset('${p.id}')">${p.label}</button>`
  ).join('');

  const hairStyles = [
    { id: 'long', label: 'Uzun Düz' },
    { id: 'twintails', label: 'Çift At Kuyruğu' },
    { id: 'wavy', label: 'Dalgalı' },
    { id: 'bob', label: 'Kısa Bob' }
  ];
  document.getElementById('hairStyleOpts').innerHTML = hairStyles.map(s =>
    `<button type="button" class="pill-opt ${state.companion.hairStyle === s.id ? 'active' : ''}" onclick="updateCharField('hairStyle','${s.id}')">${s.label}</button>`
  ).join('');

  const outfits = [
    { id: 'sailor', label: 'Okul Üniforması' },
    { id: 'hoodie', label: 'Lo-Fi Hoodie' },
    { id: 'cardigan', label: 'Hırka' },
    { id: 'yukata', label: 'Yukata' },
    { id: 'mage', label: 'Yıldız Pelerini' }
  ];
  document.getElementById('outfitStyleOpts').innerHTML = outfits.map(o =>
    `<button type="button" class="pill-opt ${state.companion.outfit === o.id ? 'active' : ''}" onclick="updateCharField('outfit','${o.id}')">${o.label}</button>`
  ).join('');

  const accs = [
    { id: 'none', label: 'Yok' },
    { id: 'sakura', label: '🌸 Sakura Toka' },
    { id: 'cat', label: '🐱 Kedi Kulağı' },
    { id: 'headphones', label: '🎧 Kulaklık' },
    { id: 'glasses', label: '👓 Gözlük' },
    { id: 'ribbon', label: '🎀 Kurdele' },
    { id: 'star', label: '⭐ Yıldız' }
  ];
  document.getElementById('accessoryOpts').innerHTML = accs.map(a =>
    `<button type="button" class="pill-opt ${state.companion.accessory === a.id ? 'active' : ''}" onclick="updateCharField('accessory','${a.id}')">${a.label}</button>`
  ).join('');

  renderColorDots('hairColorDots', HAIR_COLORS, 'hairColor');
  renderColorDots('eyeColorDots', EYE_COLORS, 'eyeColor');
  renderColorDots('outfitColorDots', OUTFIT_COLORS, 'outfitColor');
}

function renderColorDots(containerId, colors, field) {
  const cur = state.companion[field];
  document.getElementById(containerId).innerHTML = colors.map(c =>
    `<button type="button" class="color-dot ${cur.toLowerCase() === c.toLowerCase() ? 'active' : ''}" style="background:${c}" onclick="updateCharField('${field}','${c}')"></button>`
  ).join('') + `<input type="color" value="${cur}" onchange="updateCharField('${field}', this.value)" title="Özel renk seç" style="width:30px; height:30px; border:none; background:none; cursor:pointer;">`;
}

function updateCharField(field, val) {
  state.companion[field] = val || (field === 'name' ? 'Hana' : state.companion[field]);
  saveState();
  renderCompanion();
  if (document.getElementById('studioModal').classList.contains('open')) {
    if (field !== 'name' && field !== 'personality') renderStudioControls();
  }
}

function applyCharPreset(presetId) {
  const p = CHAR_PRESETS.find(x => x.id === presetId);
  if (!p) return;
  state.companion = {
    ...state.companion,
    hairStyle: p.hairStyle,
    hairColor: p.hairColor,
    eyeColor: p.eyeColor,
    outfit: p.outfit,
    outfitColor: p.outfitColor,
    accessory: p.accessory
  };
  saveState();
  renderStudioControls();
  setCompanionMood('excited', 2200);
}

function previewMood(m) {
  setCompanionMood(m, 0);
}
