// =========================================================
// MODUL: companion_vn.js — Gerçekçi Anime / Visual Novel (6-Head Proportions)
//                          Tam Vücut SVG Rig Motoru (18 Kıyafet, 9 Saç, 16 Duygu)
// Unity karşılığı: RealisticVisualNovelSpriteRig
// =========================================================

function buildVnArticulatedArmsSvg(mood, skin, sleeveCol, sleeveStroke, isBareArm, isShortSleeve, propSvg) {
  let lPath = 'M98,154 Q82,202 88,256';
  let lHand = { x: 88, y: 260 };
  let rPath = 'M162,154 Q178,202 172,256';
  let rHand = { x: 172, y: 260 };
  let lSleeve = 'M98,154 Q89,174 86,192';
  let rSleeve = 'M162,154 Q171,174 174,192';

  if (mood === 'happy' || mood === 'playful') {
    lPath = 'M98,154 Q84,202 92,252'; lHand = { x: 92, y: 256 };
    rPath = 'M162,154 Q194,148 202,98'; rHand = { x: 202, y: 94 };
    rSleeve = 'M162,154 Q178,152 188,136';
  } else if (mood === 'excited' || mood === 'laughing') {
    lPath = 'M98,154 Q66,144 58,92'; lHand = { x: 58, y: 88 }; lSleeve = 'M98,154 Q80,148 72,130';
    rPath = 'M162,154 Q194,144 202,92'; rHand = { x: 202, y: 88 }; rSleeve = 'M162,154 Q180,148 188,130';
  } else if (mood === 'love' || mood === 'surprised') {
    lPath = 'M98,154 Q76,162 96,120'; lHand = { x: 98, y: 117 }; lSleeve = 'M98,154 Q86,158 88,140';
    rPath = 'M162,154 Q184,162 164,120'; rHand = { x: 162, y: 117 }; rSleeve = 'M162,154 Q174,158 172,140';
  } else if (mood === 'affectionate') {
    lPath = 'M98,154 Q66,178 52,216'; lHand = { x: 50, y: 220 }; lSleeve = 'M98,154 Q80,168 70,186';
    rPath = 'M162,154 Q194,178 208,216'; rHand = { x: 210, y: 220 }; rSleeve = 'M162,154 Q180,168 190,186';
  } else if (mood === 'shy') {
    lPath = 'M98,154 Q88,202 120,234'; lHand = { x: 123, y: 236 };
    rPath = 'M162,154 Q172,202 140,234'; rHand = { x: 137, y: 236 };
  } else if (mood === 'thinking') {
    lPath = 'M98,154 Q84,200 108,236'; lHand = { x: 110, y: 238 };
    rPath = 'M162,154 Q180,174 142,126'; rHand = { x: 140, y: 123 }; rSleeve = 'M162,154 Q172,164 164,148';
  } else if (mood === 'smug' || mood === 'pouting') {
    lPath = 'M98,154 Q70,192 104,228'; lHand = { x: 106, y: 228 };
    rPath = 'M162,154 Q190,192 156,228'; rHand = { x: 154, y: 228 };
  } else if (mood === 'focus' || mood === 'angry') {
    lPath = 'M98,154 Q76,192 84,236'; lHand = { x: 85, y: 239 };
    rPath = 'M162,154 Q190,170 178,124'; rHand = { x: 177, y: 120 }; rSleeve = 'M162,154 Q178,164 182,144';
  } else if (mood === 'sad' || mood === 'sleepy') {
    lPath = 'M98,156 Q88,204 94,258'; lHand = { x: 94, y: 262 };
    rPath = 'M162,156 Q172,204 166,258'; rHand = { x: 166, y: 262 };
  }

  const propOffset = propSvg
    ? `<g transform="translate(${rHand.x - 160},${rHand.y - 247})">${propSvg}</g>`
    : '';
  const mainStroke = (isBareArm || isShortSleeve) ? skin.bottom : sleeveCol;
  const edgeStroke = (isBareArm || isShortSleeve) ? skin.stroke : sleeveStroke;

  return {
    left: `
      <g class="rig-arm-l">
        <path d="${lPath}" fill="none" stroke="${edgeStroke}" stroke-width="14.5" stroke-linecap="round"/>
        <path d="${lPath}" fill="none" stroke="${mainStroke}" stroke-width="11.5" stroke-linecap="round"/>
        ${isShortSleeve && !isBareArm ? `<path d="${lSleeve}" fill="none" stroke="${sleeveCol}" stroke-width="14.5" stroke-linecap="round"/>` : ''}
        <ellipse cx="${lHand.x}" cy="${lHand.y}" rx="6.2" ry="7.2" fill="${skin.bottom}" stroke="${skin.stroke}" stroke-width="1.2"/>
      </g>
    `,
    right: `
      <g class="rig-arm-r">
        <path d="${rPath}" fill="none" stroke="${edgeStroke}" stroke-width="14.5" stroke-linecap="round"/>
        <path d="${rPath}" fill="none" stroke="${mainStroke}" stroke-width="11.5" stroke-linecap="round"/>
        ${isShortSleeve && !isBareArm ? `<path d="${rSleeve}" fill="none" stroke="${sleeveCol}" stroke-width="14.5" stroke-linecap="round"/>` : ''}
        <ellipse cx="${rHand.x}" cy="${rHand.y}" rx="6.2" ry="7.2" fill="${skin.bottom}" stroke="${skin.stroke}" stroke-width="1.2"/>
        ${propOffset}
      </g>
    `
  };
}

function buildVisualNovelAnimeSVG(cfg, mood = 'normal', idPrefix = 'vn', mode = 'full') {
  const hc = cfg.hairColor || '#f48fb1';
  const hcDark = darkenHex(hc, 40);
  const hcLight = lightenHex(hc, 44);
  const ec = cfg.eyeColor || '#c2185b';
  const ecDark = darkenHex(ec, 48);
  const oc = cfg.outfitColor || '#3b4c7a';
  const ocDark = darkenHex(oc, 34);
  const ocLight = lightenHex(oc, 36);
  const ac = cfg.accentColor || '#e15b91';
  const acDark = darkenHex(ac, 30);
  const acLight = lightenHex(ac, 38);
  const skin = getSkinPalette(cfg.skinTone);
  const skinShade = darkenHex(skin.bottom, 16);
  const eyeStyle = cfg.eyeStyle || 'classic';
  const outfit = cfg.outfit || 'sailor';
  const legwear = cfg.legwear || 'thighhigh';
  const shoes = cfg.shoes || 'loafers';
  const backAcc = cfg.backAcc || 'none';
  const prop = cfg.prop || 'none';
  const accessory = cfg.accessory === 'glasses' ? 'none' : (cfg.accessory || 'none');
  const eyewear = cfg.eyewear || (cfg.accessory === 'glasses' ? 'round' : 'none');
  const hs = cfg.hairStyle || 'long';

  // 1. Back Accessories (Wings, Tails, Aura)
  let backAccSvg = '';
  if (backAcc === 'angel_wings') {
    backAccSvg = `
      <g class="rig-wings">
        <path d="M104,166 C52,126 14,154 24,200 C32,224 58,224 72,220 C48,240 52,268 82,260 C96,254 104,228 108,206 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.8"/>
        <path d="M156,166 C208,126 246,154 236,200 C228,224 202,224 188,220 C212,240 208,268 178,260 C164,254 156,228 152,206 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.8"/>
      </g>
    `;
  } else if (backAcc === 'devil_wings') {
    backAccSvg = `
      <g class="rig-wings">
        <path d="M106,170 C68,134 32,140 22,174 C42,178 52,194 44,212 C62,204 76,214 78,230 C92,218 100,206 108,196 Z" fill="#271430" stroke="#0f0714" stroke-width="1.8"/>
        <path d="M154,170 C192,134 228,140 238,174 C218,178 208,194 216,212 C198,204 184,214 182,230 C168,218 160,206 152,196 Z" fill="#271430" stroke="#0f0714" stroke-width="1.8"/>
      </g>
      <g class="rig-tail">
        <path d="M154,268 C194,288 220,262 218,224" fill="none" stroke="#271430" stroke-width="4.2" stroke-linecap="round"/>
        <polygon points="218,214 210,230 226,230" fill="${ac}"/>
      </g>
    `;
  } else if (backAcc === 'cat_tail') {
    backAccSvg = `<g class="rig-tail"><path d="M154,268 C194,284 220,256 218,214 C216,200 206,200 206,212 C206,242 186,262 156,256" fill="${hc}" stroke="${hcDark}" stroke-width="1.8" stroke-linecap="round"/></g>`;
  } else if (backAcc === 'fox_tail') {
    backAccSvg = `<g class="rig-tail"><path d="M150,270 C200,294 238,256 226,200 C216,184 192,196 184,220 C176,242 164,254 150,256 Z" fill="${hc}" stroke="${hcDark}" stroke-width="1.8"/><path d="M216,194 C226,202 228,220 222,232 C210,226 202,216 198,204 C204,196 212,192 216,194 Z" fill="#ffffff" opacity="0.92"/></g>`;
  } else if (backAcc === 'aura') {
    backAccSvg = `<g class="chibi-aura"><circle cx="130" cy="210" r="102" fill="none" stroke="${ac}" stroke-width="2" stroke-dasharray="7 8" opacity="0.6"/><circle cx="130" cy="210" r="88" fill="none" stroke="${acLight}" stroke-width="1.3" opacity="0.4"/></g>`;
  }

  // 2. Back Hair (Sculpted Visual-Novel flowing hair — 9 styles)
  let backHair = '';
  if (hs === 'long') {
    backHair = `<path d="M84,68 C68,140 62,238 78,318 C104,330 156,330 182,318 C198,238 192,140 176,68 C168,36 150,26 130,26 C110,26 92,36 84,68 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.8"/>`;
  } else if (hs === 'twintails') {
    backHair = `
      <path d="M86,74 C52,92 34,180 48,292 C66,276 76,226 84,162 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.8"/>
      <path d="M174,74 C208,92 226,180 212,292 C194,276 184,226 176,162 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.8"/>
      <circle cx="84" cy="74" r="7" fill="${ac}" stroke="${acDark}" stroke-width="1.4"/>
      <circle cx="176" cy="74" r="7" fill="${ac}" stroke="${acDark}" stroke-width="1.4"/>
      <path d="M86,72 C84,110 92,134 106,144 L154,144 C168,134 176,110 174,72 C168,36 150,26 130,26 C110,26 92,36 86,72 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.8"/>
    `;
  } else if (hs === 'wavy') {
    backHair = `<path d="M84,68 C64,116 78,160 64,212 C54,258 68,304 86,326 C110,338 150,338 174,326 C192,304 206,258 196,212 C182,160 196,116 176,68 C168,36 150,26 130,26 C110,26 92,36 84,68 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.8"/>`;
  } else if (hs === 'ponytail') {
    backHair = `
      <path d="M150,48 C194,44 218,104 208,202 C202,248 188,284 174,300 C172,246 182,184 166,120 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.8"/>
      <ellipse cx="158" cy="54" rx="9" ry="5.5" transform="rotate(-24 158 54)" fill="${ac}" stroke="${acDark}" stroke-width="1.4"/>
      <path d="M86,72 C84,108 94,130 108,138 L152,138 C166,130 176,108 174,72 C168,36 150,26 130,26 C110,26 92,36 86,72 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.8"/>
    `;
  } else if (hs === 'hime') {
    backHair = `<path d="M82,70 L68,334 L192,334 L178,70 C170,36 150,26 130,26 C110,26 90,36 82,70 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.8"/>`;
  } else if (hs === 'buns') {
    backHair = `
      <circle cx="82" cy="46" r="18" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.8"/>
      <circle cx="178" cy="46" r="18" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.8"/>
      <path d="M72,58 Q82,66 92,58" fill="none" stroke="${ac}" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M168,58 Q178,66 188,58" fill="none" stroke="${ac}" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M86,74 C84,108 94,130 108,138 L152,138 C166,130 176,108 174,74 C168,36 150,26 130,26 C110,26 92,36 86,74 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.8"/>
    `;
  } else if (hs === 'wolf') {
    backHair = `<path d="M84,70 C72,110 70,150 62,184 L82,172 L76,216 L96,196 L104,220 L156,220 L164,196 L184,216 L178,172 L198,184 C190,150 188,110 176,70 C168,36 150,26 130,26 C110,26 92,36 84,70 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.8" stroke-linejoin="round"/>`;
  } else if (hs === 'braid') {
    backHair = `
      <path d="M84,70 C82,112 92,136 106,146 L154,146 C168,136 178,112 176,70 C168,36 150,26 130,26 C110,26 92,36 84,70 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.8"/>
      <g>
        <ellipse cx="168" cy="154" rx="10" ry="13" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.6"/>
        <ellipse cx="166" cy="176" rx="9.5" ry="12" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.6"/>
        <ellipse cx="163" cy="197" rx="8.5" ry="11" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.6"/>
        <ellipse cx="160" cy="218" rx="8" ry="10" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.6"/>
        <ellipse cx="157" cy="238" rx="7" ry="9" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.6"/>
        <path d="M150,246 L157,270 L164,246 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.5"/>
        <rect x="150" y="242" width="14" height="5" rx="2.5" fill="${ac}"/>
      </g>
    `;
  } else {
    backHair = `<path d="M84,70 C76,108 82,136 98,148 L162,148 C178,136 184,108 176,70 C168,36 150,26 130,26 C110,26 92,36 84,70 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.8"/>`;
  }

  // 3. Slender Proportioned Visual-Novel Legs + Legwear + Shoes (y: 266..500)
  const sockCol = (['gothic', 'cyber', 'maid', 'evening_dress', 'office', 'leather_jacket'].includes(outfit)) ? '#1e1b2e' : '#ffffff';
  const sockStroke = sockCol === '#ffffff' ? '#cbd5e1' : '#0f172a';

  const makeVnSock = (side) => {
    const L = side === 'L';
    if (legwear === 'thighhigh') {
      return L
        ? `<path d="M98,322 Q100,384 104,468 L119,468 Q122,384 123,322 Z" fill="${sockCol}" stroke="${sockStroke}" stroke-width="1.2"/><rect x="98" y="322" width="25" height="5" fill="${ac}"/>`
        : `<path d="M137,322 Q138,384 141,468 L156,468 Q160,384 162,322 Z" fill="${sockCol}" stroke="${sockStroke}" stroke-width="1.2"/><rect x="137" y="322" width="25" height="5" fill="${ac}"/>`;
    }
    if (legwear === 'knee') {
      return L
        ? `<path d="M101,378 L120,378 L119,468 L104,468 Z" fill="${sockCol}" stroke="${sockStroke}" stroke-width="1.2"/><rect x="101" y="378" width="19" height="4" fill="${ac}"/>`
        : `<path d="M140,378 L159,378 L156,468 L141,468 Z" fill="${sockCol}" stroke="${sockStroke}" stroke-width="1.2"/><rect x="140" y="378" width="19" height="4" fill="${ac}"/>`;
    }
    if (legwear === 'ankle') {
      return L
        ? `<path d="M104,442 L119,442 L119,468 L104,468 Z" fill="${sockCol}" stroke="${sockStroke}" stroke-width="1.1"/>`
        : `<path d="M141,442 L156,442 L156,468 L141,468 Z" fill="${sockCol}" stroke="${sockStroke}" stroke-width="1.1"/>`;
    }
    if (legwear === 'tights') {
      return L
        ? `<path d="M94,264 Q96,356 104,468 L119,468 Q124,356 127,264 Z" fill="${ocDark}" opacity="0.68"/>`
        : `<path d="M133,264 Q136,356 141,468 L156,468 Q164,356 166,264 Z" fill="${ocDark}" opacity="0.68"/>`;
    }
    return '';
  };

  const makeVnShoe = (side) => {
    const L = side === 'L';
    if (shoes === 'boots') {
      return L
        ? `<path d="M101,416 L120,416 L120,494 C120,499 114,500 105,500 L96,500 C92,500 92,492 98,480 L102,462 Z" fill="${ocDark}" stroke="#0f172a" stroke-width="1.5"/><line x1="104" y1="432" x2="117" y2="432" stroke="${ac}" stroke-width="2"/><line x1="104" y1="444" x2="117" y2="444" stroke="${ac}" stroke-width="2"/>`
        : `<path d="M159,416 L140,416 L140,494 C140,499 146,500 155,500 L164,500 C168,500 168,492 162,480 L158,462 Z" fill="${ocDark}" stroke="#0f172a" stroke-width="1.5"/><line x1="143" y1="432" x2="156" y2="432" stroke="${ac}" stroke-width="2"/><line x1="143" y1="444" x2="156" y2="444" stroke="${ac}" stroke-width="2"/>`;
    }
    if (shoes === 'sneakers') {
      return L
        ? `<path d="M97,474 C98,466 104,464 119,466 L120,492 C120,497 114,499 106,499 L96,499 C92,499 92,488 97,474 Z" fill="${ac}" stroke="${acDark}" stroke-width="1.5"/><rect x="93" y="493" width="27" height="5" rx="2.5" fill="#ffffff"/>`
        : `<path d="M163,474 C162,466 156,464 141,466 L140,492 C140,497 146,499 154,499 L164,499 C168,499 168,488 163,474 Z" fill="${ac}" stroke="${acDark}" stroke-width="1.5"/><rect x="140" y="493" width="27" height="5" rx="2.5" fill="#ffffff"/>`;
    }
    if (shoes === 'maryjane') {
      // Sleek ankle-strap heels in VN mode!
      return L
        ? `<path d="M101,472 C102,466 112,466 119,470 L120,495 C120,499 114,500 105,500 L97,500 C93,500 94,492 101,472 Z" fill="#18181b" stroke="#09090b" stroke-width="1.4"/><line x1="103" y1="468" x2="119" y2="468" stroke="${ac}" stroke-width="2.8"/>`
        : `<path d="M159,472 C158,466 148,466 141,470 L140,495 C140,499 146,500 155,500 L163,500 C167,500 166,492 159,472 Z" fill="#18181b" stroke="#09090b" stroke-width="1.4"/><line x1="141" y1="468" x2="157" y2="468" stroke="${ac}" stroke-width="2.8"/>`;
    }
    if (shoes === 'slippers') {
      return L
        ? `<rect x="96" y="490" width="24" height="8" rx="4" fill="${acLight}" stroke="${acDark}" stroke-width="1.3"/><path d="M101,490 Q108,480 116,490" fill="none" stroke="${ac}" stroke-width="3"/>`
        : `<rect x="140" y="490" width="24" height="8" rx="4" fill="${acLight}" stroke="${acDark}" stroke-width="1.3"/><path d="M144,490 Q152,480 159,490" fill="none" stroke="${ac}" stroke-width="3"/>`;
    }
    return L
      ? `<path d="M98,476 C99,468 106,466 119,468 L120,494 C120,498 114,499 105,499 L97,499 C93,499 94,488 98,476 Z" fill="#5c3a28" stroke="#362015" stroke-width="1.5"/>`
      : `<path d="M162,476 C161,468 154,466 141,468 L140,494 C140,498 146,499 155,499 L163,499 C167,499 166,488 162,476 Z" fill="#5c3a28" stroke="#362015" stroke-width="1.5"/>`;
  };

  let legsSvg = '';
  if (outfit === 'streetwear' || outfit === 'pajama' || outfit === 'leather_jacket') {
    const pantCol = outfit === 'leather_jacket' ? '#18181b' : (outfit === 'streetwear' ? ocDark : ocLight);
    const pantStroke = outfit === 'pajama' ? ocDark : '#09090b';
    legsSvg = `
      <g class="rig-leg-l">
        <path d="M94,254 Q93,356 100,468 L121,468 Q125,356 128,254 Z" fill="${pantCol}" stroke="${pantStroke}" stroke-width="1.6"/>
        ${makeVnShoe('L')}
      </g>
      <g class="rig-leg-r">
        <path d="M132,254 Q135,356 139,468 L160,468 Q167,356 166,254 Z" fill="${pantCol}" stroke="${pantStroke}" stroke-width="1.6"/>
        ${makeVnShoe('R')}
      </g>
    `;
  } else {
    legsSvg = `
      <g class="rig-leg-l">
        <path d="M94,264 Q94,352 104,470 L119,470 Q124,356 127,264 Z" fill="url(#${idPrefix}_skin)" stroke="${skin.stroke}" stroke-width="1.3"/>
        <ellipse cx="112" cy="368" rx="4.5" ry="2.2" fill="${skinShade}" opacity="0.45"/>
        ${makeVnSock('L')}
        ${makeVnShoe('L')}
      </g>
      <g class="rig-leg-r">
        <path d="M133,264 Q136,356 141,470 L156,470 Q166,352 166,264 Z" fill="url(#${idPrefix}_skin)" stroke="${skin.stroke}" stroke-width="1.3"/>
        <ellipse cx="148" cy="368" rx="4.5" ry="2.2" fill="${skinShade}" opacity="0.45"/>
        ${makeVnSock('R')}
        ${makeVnShoe('R')}
      </g>
    `;
  }

  // 4. Held Prop & Articulated VN Arms
  const sleeveColorMap = {
    sailor: '#ffffff', blazer: oc, hoodie: oc, cardigan: oc, yukata: oc, kimono_modern: oc,
    mage: oc, maid: '#1e1b2e', streetwear: oc, gothic: oc, cyber: oc, sporty: oc,
    pajama: ocLight, sundress: skin.bottom, evening_dress: skin.bottom,
    office: '#ffffff', leather_jacket: '#18181b', trench: oc
  };
  const sleeveCol = sleeveColorMap[outfit] || oc;
  const isBareArm = outfit === 'sundress' || outfit === 'evening_dress';
  const isShortSleeve = outfit === 'maid' || outfit === 'sailor';

  let propSvg = '';
  if (prop === 'coffee') propSvg = `<g transform="translate(158,236)"><path d="M-8,0 L8,0 L6,18 L-6,18 Z" fill="#ffffff" stroke="#78350f" stroke-width="1.5"/><rect x="-9" y="-3" width="18" height="4" rx="2" fill="#78350f"/><rect x="-7" y="6" width="14" height="6" fill="${ac}"/></g>`;
  else if (prop === 'book') propSvg = `<g transform="translate(158,234) rotate(-12)"><rect x="-11" y="0" width="22" height="26" rx="3" fill="${ac}" stroke="${acDark}" stroke-width="1.6"/><rect x="-7" y="4" width="14" height="5" rx="1.5" fill="#ffffff" opacity="0.85"/></g>`;
  else if (prop === 'boba') propSvg = `<g transform="translate(158,232)"><path d="M-7,2 L7,2 L5,20 L-5,20 Z" fill="#fde68a" stroke="#92400e" stroke-width="1.4"/><line x1="2" y1="-8" x2="0" y2="14" stroke="${ac}" stroke-width="3" stroke-linecap="round"/></g>`;
  else if (prop === 'wand') propSvg = `<g transform="translate(160,240) rotate(22)"><line x1="0" y1="14" x2="0" y2="-38" stroke="#fbbf24" stroke-width="3.2" stroke-linecap="round"/><polygon points="0,-50 4,-40 14,-40 6,-34 9,-24 0,-30 -9,-24 -6,-34 -14,-40 -4,-40" fill="#fde047" stroke="#d97706" stroke-width="1.4"/></g>`;
  else if (prop === 'gamepad') propSvg = `<g transform="translate(158,244) rotate(-10)"><rect x="-14" y="-7" width="28" height="14" rx="7" fill="#1e293b" stroke="#64748b" stroke-width="1.5"/><circle cx="-7" cy="0" r="2.2" fill="#38bdf8"/><circle cx="7" cy="0" r="2" fill="#f472b6"/></g>`;
  else if (prop === 'plushie') propSvg = `<g transform="translate(158,240)"><circle cx="0" cy="0" r="12" fill="#fff7ed" stroke="#d97706" stroke-width="1.4"/><circle cx="-4" cy="-1" r="1.5" fill="#1e293b"/><circle cx="4" cy="-1" r="1.5" fill="#1e293b"/></g>`;
  else if (prop === 'katana') propSvg = `<g transform="translate(160,246) rotate(18)"><rect x="-2.5" y="-64" width="5" height="60" rx="1.5" fill="#e2e8f0" stroke="#64748b" stroke-width="1.2"/><rect x="-7" y="-6" width="14" height="4" rx="2" fill="#fbbf24"/><rect x="-2.5" y="-2" width="5" height="18" rx="1.5" fill="#1e1b2e"/></g>`;

  const arms = buildVnArticulatedArmsSvg(mood, skin, sleeveCol, ocDark, isBareArm, isShortSleeve, propSvg);
  const armsInFront = ['shy', 'thinking', 'love', 'surprised', 'smug', 'pouting'].includes(mood);

  // 5. All 18 Visual-Novel Outfits (graceful waist & tailored silhouette!)
  let outfitSvg = '';
  if (outfit === 'evening_dress') {
    outfitSvg = `
      <path d="M103,164 Q130,178 157,164 L152,226 Q130,234 108,226 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.8"/>
      <path d="M108,224 Q130,232 152,224 L178,420 Q154,434 136,426 L132,336 L118,428 Q94,432 82,418 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.9"/>
      <path d="M106,224 Q130,232 154,224" fill="none" stroke="${ac}" stroke-width="4"/>
      <circle cx="130" cy="154" r="3.5" fill="${ac}"/>
      <path d="M114,146 Q130,158 146,146" fill="none" stroke="${ac}" stroke-width="1.6"/>
    `;
  } else if (outfit === 'office') {
    outfitSvg = `
      <path d="M98,150 L162,150 L154,230 L106,230 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.6"/>
      <path d="M116,150 L130,176 L144,150" fill="none" stroke="#94a3b8" stroke-width="1.6"/>
      <polygon points="127,172 133,172 132,216 130,222 128,216" fill="${ac}"/>
      <g class="rig-lower">
        <path d="M104,226 L156,226 L166,326 Q130,334 94,326 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.8"/>
        <rect x="103" y="224" width="54" height="7" rx="2" fill="${ocDark}"/>
      </g>
    `;
  } else if (outfit === 'leather_jacket') {
    outfitSvg = `
      <path d="M96,150 L164,150 L158,236 L102,236 Z" fill="#18181b" stroke="#09090b" stroke-width="1.9"/>
      <path d="M112,154 L148,154 L144,230 L116,230 Z" fill="${ac}"/>
      <line x1="112" y1="150" x2="116" y2="236" stroke="#71717a" stroke-width="2.2"/>
      <line x1="148" y1="150" x2="144" y2="236" stroke="#71717a" stroke-width="2.2"/>
      <rect x="100" y="232" width="60" height="8" rx="2" fill="#27272a"/>
      <rect x="124" y="231" width="12" height="10" rx="2" fill="#e4e4e7"/>
    `;
  } else if (outfit === 'kimono_modern' || outfit === 'yukata') {
    const isMod = outfit === 'kimono_modern';
    outfitSvg = `
      <g class="rig-lower">
        <path d="M96,150 L164,150 L174,${isMod ? 336 : 436} Q130,${isMod ? 348 : 448} 86,${isMod ? 336 : 436} Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.9"/>
        <path d="M106,150 L142,216" stroke="#ffffff" stroke-width="5.5"/>
        <path d="M154,150 L122,212" stroke="${acLight}" stroke-width="5.5"/>
        <rect x="96" y="214" width="68" height="28" rx="4" fill="${ac}" stroke="${acDark}" stroke-width="1.6"/>
        <rect x="96" y="225" width="68" height="6" fill="#ffffff" opacity="0.78"/>
        <circle cx="110" cy="284" r="6" fill="${acLight}" opacity="0.78"/>
        <circle cx="150" cy="306" r="5" fill="${acLight}" opacity="0.78"/>
      </g>
    `;
  } else if (outfit === 'sailor') {
    outfitSvg = `
      <path d="M98,150 L162,150 L154,232 L106,232 Z" fill="#ffffff" stroke="${ocDark}" stroke-width="1.7"/>
      <path d="M96,150 L130,188 L164,150 L152,145 L130,168 L108,145 Z" fill="${oc}"/>
      <path d="M102,152 L130,180 L158,152" fill="none" stroke="#ffffff" stroke-width="1.8"/>
      <path d="M120,178 L130,171 L140,178 L136,198 L130,188 L124,198 Z" fill="${ac}"/>
      <g class="rig-lower">
        <path d="M104,228 L156,228 L174,312 Q130,322 86,312 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.9"/>
        <line x1="118" y1="230" x2="108" y2="314" stroke="${ocDark}" stroke-width="1.3" opacity="0.65"/>
        <line x1="130" y1="230" x2="130" y2="316" stroke="${ocDark}" stroke-width="1.3" opacity="0.65"/>
        <line x1="142" y1="230" x2="152" y2="314" stroke="${ocDark}" stroke-width="1.3" opacity="0.65"/>
        <path d="M90,304 Q130,313 170,304" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.85"/>
      </g>
    `;
  } else if (outfit === 'blazer') {
    outfitSvg = `
      <path d="M96,150 L164,150 L156,236 L104,236 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.8"/>
      <polygon points="114,150 146,150 130,198" fill="#ffffff"/>
      <polygon points="126,162 134,162 133,204 130,210 127,204" fill="${ac}"/>
      <g class="rig-lower">
        <path d="M104,232 L156,232 L172,310 Q130,318 88,310 Z" fill="${ac}" stroke="${acDark}" stroke-width="1.8"/>
        <path d="M94,274 L166,274 M90,294 L170,294" stroke="#ffffff" stroke-width="1.3" opacity="0.45"/>
      </g>
    `;
  } else if (outfit === 'hoodie') {
    outfitSvg = `
      <path d="M92,150 Q130,142 168,150 L170,258 Q130,266 90,258 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.9"/>
      <path d="M108,150 Q130,170 152,150" fill="${ocLight}" stroke="${ocDark}" stroke-width="1.3"/>
      <line x1="120" y1="162" x2="118" y2="196" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
      <line x1="140" y1="162" x2="142" y2="196" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M100,256 L160,256 L166,296 L134,296 L130,278 L126,296 L94,296 Z" fill="#1e293b" stroke="#0f172a" stroke-width="1.5"/>
      <rect x="92" y="248" width="76" height="8" rx="4" fill="${ac}"/>
    `;
  } else if (outfit === 'gothic') {
    outfitSvg = `
      <path d="M98,152 L162,152 L154,230 L106,230 Z" fill="${oc}" stroke="#09090b" stroke-width="1.9"/>
      <path d="M118,166 L142,166 L138,226 L122,226 Z" fill="${ac}" opacity="0.28"/>
      <path d="M122,174 L138,186 M138,174 L122,186 M122,194 L138,206 M138,194 L122,206" stroke="${ac}" stroke-width="1.8"/>
      <g class="rig-lower">
        <path d="M104,228 L156,228 L188,334 Q130,348 72,334 Z" fill="${oc}" stroke="#09090b" stroke-width="1.9"/>
        <path d="M80,320 Q130,334 180,320" fill="none" stroke="${ac}" stroke-width="3"/>
        <path d="M74,334 Q88,342 102,334 Q116,342 130,334 Q144,342 158,334 Q172,342 186,334" fill="none" stroke="#f8fafc" stroke-width="2.5"/>
      </g>
    `;
  } else if (outfit === 'maid') {
    outfitSvg = `
      <path d="M98,152 L162,152 L154,230 L106,230 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.8"/>
      <g class="rig-lower">
        <path d="M104,228 L156,228 L184,326 Q130,338 76,326 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.9"/>
        <path d="M114,164 L146,164 L148,228 L112,228 Z" fill="#ffffff"/>
        <path d="M108,228 L152,228 L166,314 Q130,322 94,314 Z" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.3"/>
        <circle cx="130" cy="176" r="4.5" fill="${ac}"/>
      </g>
    `;
  } else if (outfit === 'cyber') {
    outfitSvg = `
      <path d="M96,150 L164,150 L156,238 L104,238 Z" fill="${oc}" stroke="${ac}" stroke-width="1.8"/>
      <path d="M108,154 L130,188 L152,154" fill="none" stroke="${ac}" stroke-width="2.6"/>
      <line x1="130" y1="188" x2="130" y2="236" stroke="${ac}" stroke-width="2"/>
      <path d="M100,238 L160,238 L168,292 L134,292 L130,274 L126,292 L92,292 Z" fill="#0f172a" stroke="${ac}" stroke-width="1.6"/>
    `;
  } else if (outfit === 'mage') {
    outfitSvg = `
      <g class="rig-lower">
        <path d="M94,150 L166,150 L184,344 Q130,356 76,344 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.9"/>
        <path d="M90,154 Q130,196 170,154 L178,188 Q130,214 82,188 Z" fill="${ocDark}" stroke="${ac}" stroke-width="1.5"/>
        <polygon points="130,174 133,181 140,181 134,185 136,192 130,188 124,192 126,185 120,181 127,181" fill="#fbbf24"/>
        <path d="M82,334 Q130,346 178,334" fill="none" stroke="${ac}" stroke-width="3"/>
      </g>
    `;
  } else if (outfit === 'sundress') {
    outfitSvg = `
      <line x1="108" y1="150" x2="108" y2="176" stroke="${ocDark}" stroke-width="3.2"/>
      <line x1="152" y1="150" x2="152" y2="176" stroke="${ocDark}" stroke-width="3.2"/>
      <g class="rig-lower">
        <path d="M102,174 Q130,184 158,174 L180,330 Q130,344 80,330 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.8"/>
        <path d="M104,228 Q130,236 156,228" fill="none" stroke="${ac}" stroke-width="5"/>
        <path d="M84,320 Q130,332 176,320" fill="none" stroke="#ffffff" stroke-width="2.2" opacity="0.85"/>
      </g>
    `;
  } else if (outfit === 'trench') {
    outfitSvg = `
      <g class="rig-lower">
        <path d="M96,150 L164,150 L176,356 Q130,366 84,356 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.9"/>
        <path d="M100,150 Q130,178 160,150 L154,176 Q130,186 106,176 Z" fill="${ac}" stroke="${acDark}" stroke-width="1.4"/>
        <rect x="138" y="170" width="12" height="44" rx="4" fill="${ac}" stroke="${acDark}" stroke-width="1.3"/>
        <rect x="102" y="224" width="56" height="8" rx="3" fill="${ocDark}"/>
        <rect x="125" y="223" width="10" height="10" rx="2" fill="#fbbf24"/>
      </g>
    `;
  } else if (outfit === 'streetwear' || outfit === 'pajama' || outfit === 'sporty') {
    outfitSvg = `
      <path d="M96,150 L164,150 L160,248 L100,248 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.8"/>
      ${outfit === 'streetwear'
        ? `<rect x="114" y="152" width="32" height="94" fill="#ffffff"/><text x="130" y="200" font-size="11" font-weight="900" text-anchor="middle" fill="${ac}">YKS</text>`
        : (outfit === 'sporty'
          ? `<line x1="130" y1="150" x2="130" y2="248" stroke="#ffffff" stroke-width="2.5"/><path d="M100,246 L160,246 L166,294 L134,294 L130,276 L126,294 L94,294 Z" fill="${ocDark}"/>`
          : `<path d="M110,150 L130,170 L150,150" fill="#ffffff" stroke="${ocDark}" stroke-width="1.3"/><circle cx="130" cy="190" r="2.6" fill="#ffffff"/><circle cx="130" cy="214" r="2.6" fill="#ffffff"/>`)
      }
    `;
  } else {
    // cardigan
    outfitSvg = `
      <path d="M96,150 L164,150 L158,236 L102,236 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.8"/>
      <polygon points="114,150 146,150 130,236" fill="#fff7f9"/>
      <g class="rig-lower">
        <path d="M104,232 L156,232 L172,314 Q130,322 88,314 Z" fill="${ocDark}" stroke="#0f172a" stroke-width="1.7"/>
        <path d="M104,232 L156,232" stroke="${ac}" stroke-width="4"/>
      </g>
    `;
  }

  // 6. Refined Visual-Novel Face (head cx=130, y=42..126)
  let eyesSvg = '';
  if (mood === 'happy' || mood === 'laughing') {
    const joyTears = mood === 'laughing'
      ? `<ellipse cx="98" cy="95" rx="3" ry="1.8" fill="#7dd3fc"/><ellipse cx="162" cy="95" rx="3" ry="1.8" fill="#7dd3fc"/>`
      : '';
    eyesSvg = `
      <path d="M102,91 Q112,80 122,91" fill="none" stroke="#2c1a24" stroke-width="3" stroke-linecap="round"/>
      <path d="M138,91 Q148,80 158,91" fill="none" stroke="#2c1a24" stroke-width="3" stroke-linecap="round"/>
      ${joyTears}
    `;
  } else if (mood === 'sleepy') {
    eyesSvg = `
      <path d="M102,90 Q112,96 122,90" fill="none" stroke="#2c1a24" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M138,90 Q148,96 158,90" fill="none" stroke="#2c1a24" stroke-width="2.6" stroke-linecap="round"/>
    `;
  } else {
    const isStar = mood === 'excited' || eyeStyle === 'sparkle';
    const isLove = mood === 'love';
    const isPlayful = mood === 'playful';
    const isSurprised = mood === 'surprised';
    const isSad = mood === 'sad';
    const isSmug = mood === 'smug' || mood === 'pouting';
    const isFocus = mood === 'focus' || mood === 'angry' || eyeStyle === 'sharp';
    const pupilDx = mood === 'shy' ? 2.4 : (mood === 'thinking' ? 2.8 : 0);
    const pupilDy = mood === 'thinking' ? -2 : (isSad ? 1.2 : 0);
    const eyeRy = isSurprised ? 11 : (isFocus || isSmug ? 7.6 : 9.2);
    const irisRy = isSurprised ? 6.2 : (isFocus || isSmug ? 6.4 : 7.8);
    const irisRx = isSurprised ? 5.6 : 6.8;

    const makeHl = (cx, cy) => {
      if (isLove) return `<path d="M${cx},${cy + 3} C${cx - 4.5},${cy - 0.5} ${cx - 3.5},${cy - 5} ${cx},${cy - 2} C${cx + 3.5},${cy - 5} ${cx + 4.5},${cy - 0.5} ${cx},${cy + 3} Z" fill="#ff4d8d"/>`;
      if (isStar) return `<polygon points="${cx},${cy - 5} ${cx + 1.5},${cy - 1.5} ${cx + 5},${cy} ${cx + 1.5},${cy + 1.5} ${cx},${cy + 5} ${cx - 1.5},${cy + 1.5} ${cx - 5},${cy} ${cx - 1.5},${cy - 1.5}" fill="#ffffff"/>`;
      return `<circle cx="${cx - 2.6}" cy="${cy - 3.2}" r="2.4" fill="#ffffff"/><circle cx="${cx + 2.8}" cy="${cy + 3.2}" r="1.3" fill="#ffffff" opacity="0.9"/>`;
    };

    const rEye = isPlayful
      ? `<path d="M138,91 Q148,82 158,91" fill="none" stroke="#2c1a24" stroke-width="3" stroke-linecap="round"/>`
      : `
        <ellipse cx="148" cy="90" rx="9.5" ry="${eyeRy}" fill="#ffffff"/>
        <g class="chibi-pupil">
          <ellipse cx="${148 + pupilDx}" cy="${90.5 + pupilDy}" rx="${irisRx}" ry="${irisRy}" fill="url(#${idPrefix}_eg)"/>
          <circle cx="${148 + pupilDx}" cy="${91 + pupilDy}" r="${isSurprised ? 2.6 : 3.3}" fill="${ecDark}"/>
          ${makeHl(148 + pupilDx, 90.5 + pupilDy)}
        </g>
        <path d="M137,86 Q148,79 160,84" fill="none" stroke="#1e121a" stroke-width="3" stroke-linecap="round"/>
        <path d="M140,98 Q148,100 156,97" fill="none" stroke="#3b2230" stroke-width="1.1" opacity="0.5"/>
      `;

    eyesSvg = `
      <g class="eye-open">
        <ellipse cx="112" cy="90" rx="9.5" ry="${eyeRy}" fill="#ffffff"/>
        <g class="chibi-pupil">
          <ellipse cx="${112 + pupilDx}" cy="${90.5 + pupilDy}" rx="${irisRx}" ry="${irisRy}" fill="url(#${idPrefix}_eg)"/>
          <circle cx="${112 + pupilDx}" cy="${91 + pupilDy}" r="${isSurprised ? 2.6 : 3.3}" fill="${ecDark}"/>
          ${makeHl(112 + pupilDx, 90.5 + pupilDy)}
        </g>
        <path d="M100,84 Q112,79 123,86" fill="none" stroke="#1e121a" stroke-width="3" stroke-linecap="round"/>
        <path d="M104,97 Q112,100 120,98" fill="none" stroke="#3b2230" stroke-width="1.1" opacity="0.5"/>
        ${rEye}
        ${isSad ? `<ellipse cx="105" cy="97" rx="2.6" ry="1.8" fill="#7dd3fc"/><ellipse cx="155" cy="97" rx="2.6" ry="1.8" fill="#7dd3fc"/>` : ''}
      </g>
    `;
  }

  let browsSvg = '';
  if (mood === 'focus' || mood === 'angry' || mood === 'pouting') {
    browsSvg = `<path d="M102,75 L120,80" stroke="${hcDark}" stroke-width="2" stroke-linecap="round"/><path d="M158,75 L140,80" stroke="${hcDark}" stroke-width="2" stroke-linecap="round"/>`;
  } else if (mood === 'shy' || mood === 'sad' || mood === 'affectionate') {
    browsSvg = `<path d="M102,79 Q111,74 120,77" fill="none" stroke="${hcDark}" stroke-width="1.9" stroke-linecap="round"/><path d="M140,77 Q149,74 158,79" fill="none" stroke="${hcDark}" stroke-width="1.9" stroke-linecap="round"/>`;
  } else if (mood === 'smug' || mood === 'playful') {
    browsSvg = `<path d="M102,77 Q111,74 120,78" fill="none" stroke="${hcDark}" stroke-width="2" stroke-linecap="round"/><path d="M140,74 Q149,70 158,75" fill="none" stroke="${hcDark}" stroke-width="2" stroke-linecap="round"/>`;
  } else {
    browsSvg = `<path d="M102,76 Q111,72 120,76" fill="none" stroke="${hcDark}" stroke-width="1.8" stroke-linecap="round"/><path d="M140,76 Q149,72 158,76" fill="none" stroke="${hcDark}" stroke-width="1.8" stroke-linecap="round"/>`;
  }

  // Glossy tinted visual-novel lips
  let mouthSvg = '';
  if (mood === 'happy' || mood === 'excited' || mood === 'love' || mood === 'laughing') {
    mouthSvg = `<path d="M122,110 Q130,${mood === 'laughing' ? 121 : 119} 138,110 Z" fill="#e85d8a" stroke="#5c2438" stroke-width="1.3"/>`;
  } else if (mood === 'playful') {
    mouthSvg = `<path d="M123,110 Q130,116 137,110" fill="none" stroke="#5c2438" stroke-width="1.8" stroke-linecap="round"/><path d="M128,113 Q131,120 134,113 Z" fill="#ff6b9d" stroke="#5c2438" stroke-width="1.1"/>`;
  } else if (mood === 'surprised' || mood === 'sleepy') {
    mouthSvg = `<ellipse cx="130" cy="113" rx="4" ry="4.8" fill="#e85d8a" stroke="#5c2438" stroke-width="1.3"/>`;
  } else if (mood === 'angry' || mood === 'sad' || mood === 'pouting') {
    mouthSvg = `<path d="M124,114 Q130,109 136,114" fill="none" stroke="#5c2438" stroke-width="1.8" stroke-linecap="round"/>`;
  } else if (mood === 'smug') {
    mouthSvg = `<path d="M123,112 Q130,116 138,109" fill="none" stroke="#c84b76" stroke-width="2.2" stroke-linecap="round"/>`;
  } else {
    mouthSvg = `<path d="M123,111 Q130,116 137,111" fill="none" stroke="#c84b76" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="130" cy="113" rx="3.2" ry="1" fill="#ffffff" opacity="0.55"/>`;
  }

  // Eyewear & Head Accessories (positioned for VN head cx=130, cy=88)
  let eyewearSvg = '';
  if (eyewear === 'round') {
    eyewearSvg = `<circle cx="112" cy="90" r="12" fill="rgba(255,255,255,0.14)" stroke="#3b2230" stroke-width="1.8"/><circle cx="148" cy="90" r="12" fill="rgba(255,255,255,0.14)" stroke="#3b2230" stroke-width="1.8"/><line x1="124" y1="90" x2="136" y2="90" stroke="#3b2230" stroke-width="1.8"/>`;
  } else if (eyewear === 'cat_glasses') {
    eyewearSvg = `<path d="M98,85 L124,87 L121,98 Q109,101 100,96 Z" fill="rgba(15,23,42,0.82)" stroke="${ac}" stroke-width="1.7"/><path d="M162,85 L136,87 L139,98 Q151,101 160,96 Z" fill="rgba(15,23,42,0.82)" stroke="${ac}" stroke-width="1.7"/><line x1="124" y1="89" x2="136" y2="89" stroke="${ac}" stroke-width="1.8"/>`;
  } else if (eyewear === 'bandaid') {
    eyewearSvg = `<rect x="122" y="98" width="16" height="5.5" rx="2.5" fill="#fde68a" stroke="#d97706" stroke-width="1"/>`;
  } else if (eyewear === 'blush_stickers') {
    eyewearSvg = `<polygon points="103,101 105,104 108,104 106,106 107,109 103,107 99,109 100,106 98,104 101,104" fill="#fbbf24"/><polygon points="157,101 159,104 162,104 160,106 161,109 157,107 153,109 154,106 152,104 155,104" fill="#fbbf24"/>`;
  }

  let accSvg = '';
  if (accessory === 'cat') {
    accSvg = `<polygon points="94,52 86,20 112,38" fill="${hc}" stroke="${hcDark}" stroke-width="1.7"/><polygon points="96,46 91,28 106,40" fill="#ffb3c6"/><polygon points="166,52 174,20 148,38" fill="${hc}" stroke="${hcDark}" stroke-width="1.7"/><polygon points="164,46 169,28 154,40" fill="#ffb3c6"/>`;
  } else if (accessory === 'fox') {
    accSvg = `<polygon points="92,54 78,12 114,36" fill="${hc}" stroke="${hcDark}" stroke-width="1.7"/><polygon points="94,48 86,24 108,38" fill="#ffffff"/><polygon points="168,54 182,12 146,36" fill="${hc}" stroke="${hcDark}" stroke-width="1.7"/><polygon points="166,48 174,24 152,38" fill="#ffffff"/>`;
  } else if (accessory === 'bunny') {
    accSvg = `<ellipse cx="106" cy="18" rx="8.5" ry="24" transform="rotate(-12 106 18)" fill="#ffffff" stroke="${hcDark}" stroke-width="1.6"/><ellipse cx="106" cy="19" rx="4" ry="15" transform="rotate(-12 106 19)" fill="#ffb3c6"/><ellipse cx="154" cy="18" rx="8.5" ry="24" transform="rotate(12 154 18)" fill="#ffffff" stroke="${hcDark}" stroke-width="1.6"/><ellipse cx="154" cy="19" rx="4" ry="15" transform="rotate(12 154 19)" fill="#ffb3c6"/>`;
  } else if (accessory === 'headphones') {
    accSvg = `<path d="M88,82 C86,26 174,26 172,82" fill="none" stroke="#2d2a3e" stroke-width="6"/><rect x="80" y="74" width="12" height="26" rx="6" fill="${ac}" stroke="#2d2a3e" stroke-width="1.8"/><rect x="168" y="74" width="12" height="26" rx="6" fill="${ac}" stroke="#2d2a3e" stroke-width="1.8"/>`;
  } else if (accessory === 'sakura') {
    accSvg = `<g transform="translate(160,54)"><circle cx="0" cy="-5" r="4.8" fill="#ffb3d1"/><circle cx="5" cy="-1.5" r="4.8" fill="#ffb3d1"/><circle cx="3" cy="5" r="4.8" fill="#ffb3d1"/><circle cx="-3" cy="5" r="4.8" fill="#ffb3d1"/><circle cx="-5" cy="-1.5" r="4.8" fill="#ffb3d1"/><circle cx="0" cy="0" r="2.8" fill="#fde047"/></g>`;
  } else if (accessory === 'star') {
    accSvg = `<polygon points="160,40 163,48 172,48 165,53 167,61 160,56 153,61 155,53 148,48 157,48" fill="#fbbf24" stroke="#b45309" stroke-width="1.3"/>`;
  } else if (accessory === 'ribbon') {
    accSvg = `<g transform="translate(158,48) rotate(18)"><ellipse cx="-10" cy="0" rx="10" ry="6" fill="${ac}" stroke="${acDark}" stroke-width="1.2"/><ellipse cx="10" cy="0" rx="10" ry="6" fill="${ac}" stroke="${acDark}" stroke-width="1.2"/><circle cx="0" cy="0" r="4" fill="${acLight}"/></g>`;
  } else if (accessory === 'beret') {
    accSvg = `<g transform="translate(134,34) rotate(10)"><ellipse cx="0" cy="3" rx="40" ry="14" fill="${ac}" stroke="${acDark}" stroke-width="1.8"/><path d="M0,-11 L3,-17" stroke="${acDark}" stroke-width="3" stroke-linecap="round"/></g>`;
  } else if (accessory === 'halo') {
    accSvg = `<ellipse cx="130" cy="14" rx="28" ry="6.5" fill="none" stroke="#fde047" stroke-width="3.8" class="chibi-halo"/>`;
  } else if (accessory === 'horns') {
    accSvg = `<path d="M104,42 C96,30 98,18 109,22 C107,30 110,36 113,40 Z" fill="#2d1b36" stroke="${ac}" stroke-width="1.4"/><path d="M156,42 C164,30 162,18 151,22 C153,30 150,36 147,40 Z" fill="#2d1b36" stroke="${ac}" stroke-width="1.4"/>`;
  } else if (accessory === 'witchhat') {
    accSvg = `<g transform="translate(130,36)"><ellipse cx="0" cy="4" rx="52" ry="10" fill="${ocDark}" stroke="#0f172a" stroke-width="1.8"/><path d="M-28,3 L-4,-38 L28,3 Z" fill="${oc}" stroke="#0f172a" stroke-width="1.8"/><path d="M-24,0 Q0,6 24,0" fill="none" stroke="${ac}" stroke-width="4"/></g>`;
  } else if (accessory === 'crown') {
    accSvg = `<g transform="translate(130,26)"><polygon points="-16,10 -19,-6 -8,2 0,-10 8,2 19,-6 16,10" fill="#fbbf24" stroke="#b45309" stroke-width="1.5"/><circle cx="0" cy="3" r="2.5" fill="${ac}"/></g>`;
  }

  const fxMap = {
    happy: '<text x="194" y="58" font-size="24" class="chibi-fx">💖</text>',
    love: '<text x="194" y="54" font-size="24" class="chibi-fx">💖</text><text x="42" y="68" font-size="20" class="chibi-fx">💘</text>',
    affectionate: '<text x="192" y="56" font-size="24" class="chibi-fx">💞</text><text x="44" y="72" font-size="19" class="chibi-fx">🌸</text>',
    playful: '<text x="194" y="54" font-size="22" class="chibi-fx">😜</text>',
    laughing: '<text x="194" y="52" font-size="24" class="chibi-fx">😆</text>',
    surprised: '<text x="196" y="52" font-size="26" font-weight="900" fill="var(--accent)" class="chibi-fx">❗</text>',
    pouting: '<text x="194" y="56" font-size="22" class="chibi-fx">💨</text>',
    shy: '<text x="194" y="58" font-size="22" class="chibi-fx">💕</text>',
    excited: '<text x="194" y="50" font-size="24" class="chibi-fx">✨</text><text x="42" y="66" font-size="20" class="chibi-fx">⭐</text>',
    focus: '<text x="196" y="56" font-size="22" class="chibi-fx">🔥</text>',
    sleepy: '<text x="188" y="56" font-size="20" font-weight="800" fill="var(--accent)" class="chibi-fx">zZz</text>',
    thinking: '<text x="194" y="52" font-size="22" class="chibi-fx">💭</text>',
    smug: '<text x="196" y="54" font-size="21" class="chibi-fx">✨</text>',
    angry: '<text x="192" y="54" font-size="24" class="chibi-fx">💢</text>',
    sad: '<text x="194" y="58" font-size="22" class="chibi-fx">💧</text>'
  };

  const blushOpacity = ['shy', 'love', 'affectionate', 'pouting'].includes(mood) ? 0.72 : (['happy', 'laughing', 'playful'].includes(mood) ? 0.48 : 0.25);
  const viewBox = mode === 'portrait' ? '55 12 150 150' : '0 0 260 520';

  const sideLocks = hs === 'hime'
    ? `<rect x="86" y="76" width="11" height="62" rx="3" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.3"/><rect x="163" y="76" width="11" height="62" rx="3" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.3"/>`
    : `<path d="M89,76 C82,110 85,138 96,154 C98,136 96,112 97,86 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.3"/><path d="M171,76 C178,110 175,138 164,154 C162,136 164,112 163,86 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.3"/>`;

  return `
  <svg viewBox="${viewBox}" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="${idPrefix}_hg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${hcLight}"/><stop offset="52%" stop-color="${hc}"/><stop offset="100%" stop-color="${hcDark}"/>
      </linearGradient>
      <linearGradient id="${idPrefix}_eg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${ecDark}"/><stop offset="58%" stop-color="${ec}"/><stop offset="100%" stop-color="${lightenHex(ec, 58)}"/>
      </linearGradient>
      <linearGradient id="${idPrefix}_skin" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${skin.top}"/><stop offset="100%" stop-color="${skin.bottom}"/>
      </linearGradient>
    </defs>

    ${mode === 'full' ? `<ellipse class="chibi-shadow" cx="130" cy="504" rx="52" ry="8" fill="rgba(0,0,0,0.16)"/>` : ''}

    <g class="rig-root">
      ${backAccSvg}
      <g class="rig-hair-back">${backHair}</g>

      ${mode === 'full' ? legsSvg : ''}
      ${mode === 'full' && !armsInFront ? arms.left + arms.right : ''}

      <g class="rig-torso">
        <!-- Slender Neck & Collarbone -->
        <path d="M121,120 L139,120 L141,152 Q130,158 119,152 Z" fill="${skin.neck}"/>
        <path d="M100,152 Q130,144 160,152 L156,174 L104,174 Z" fill="url(#${idPrefix}_skin)"/>
        <path d="M112,158 Q121,162 127,160 M148,158 Q139,162 133,160" fill="none" stroke="${skinShade}" stroke-width="1.3" stroke-linecap="round" opacity="0.65"/>
        ${outfitSvg}
      </g>

      ${mode === 'full' && armsInFront ? arms.left + arms.right : ''}

      <g class="rig-head-parallax">
        <g class="rig-head">
          <ellipse cx="90" cy="94" rx="6" ry="9" fill="${skin.bottom}"/>
          <ellipse cx="170" cy="94" rx="6" ry="9" fill="${skin.bottom}"/>

          <!-- Sculpted Visual-Novel Head / Chin -->
          <path d="M91,78 C91,48 108,36 130,36 C152,36 169,48 169,78 C169,106 150,126 130,129 C110,126 91,106 91,78 Z"
                fill="url(#${idPrefix}_skin)" stroke="${skin.stroke}" stroke-width="1.3"/>

          <ellipse cx="105" cy="101" rx="8.5" ry="4" fill="#ff7aa2" opacity="${blushOpacity}"/>
          <ellipse cx="155" cy="101" rx="8.5" ry="4" fill="#ff7aa2" opacity="${blushOpacity}"/>

          ${eyesSvg}
          ${browsSvg}
          <!-- Delicate Nose Shadow -->
          <path d="M130,97 L128.8,102 L130.6,102.5" fill="none" stroke="${skinShade}" stroke-width="1.2" stroke-linecap="round"/>
          <g class="chibi-mouth">${mouthSvg}</g>
          ${eyewearSvg}

          <!-- Layered Front Bangs -->
          <path d="M88,82 C88,42 106,26 130,26 C154,26 172,42 172,82
                   C168,66 161,58 155,68 C151,54 142,50 137,72
                   C131,54 123,52 120,74 C114,54 103,54 98,69
                   C93,58 90,68 88,82 Z"
                fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.6" stroke-linejoin="round"/>
          <g class="rig-hair-side">${sideLocks}</g>
          <!-- Specular Anime Hair Ribbon Highlight -->
          <path d="M103,50 Q130,38 157,50" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.5"/>
          <path d="M110,55 Q130,46 150,55" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" opacity="0.35"/>

          ${accSvg}
        </g>
      </g>
    </g>

    ${fxMap[mood] || ''}
  </svg>
  `;
}
