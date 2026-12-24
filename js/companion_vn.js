// =========================================================
// MODUL: companion_vn.js — Studio-Grade Modern Anime (Visual Novel) Tam Vücut SVG Rig
// 280x560 Kanvas • Zarif Anatomi • Oshi no Ko / CSM Stili Mücevher Gözler
// 25 Kıyafet (7 Referans Kombin Dahil), 12 Saç Stili, 16 Duygu, Live2D Eklem Pivotları
// Unity karşılığı: StudioAnimeVisualNovelRig
// =========================================================

function buildStudioAnimeEyesSvg(idPrefix, mood, eyeStyle, ec, ecDark, ecLight, isWinking = false) {
  const ink = '#241326';
  const lidShade = darkenHex(ecDark, 15);

  if (mood === 'happy' || mood === 'laughing') {
    const joyTears = mood === 'laughing'
      ? `<ellipse cx="104" cy="96" rx="3.4" ry="2.0" fill="#7dd3fc" opacity="0.9"/><ellipse cx="176" cy="96" rx="3.4" ry="2.0" fill="#7dd3fc" opacity="0.9"/>`
      : '';
    return `
      <g class="eye-open">
        <path d="M107,92 Q121,79 133,91" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M106,89 L103,86" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M147,91 Q159,79 173,92" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M174,89 L177,86" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M111,80 Q121,75 130,80" fill="none" stroke="#8c5a6c" stroke-width="1" opacity="0.5"/>
        <path d="M150,80 Q159,75 169,80" fill="none" stroke="#8c5a6c" stroke-width="1" opacity="0.5"/>
        ${joyTears}
      </g>
    `;
  }

  if (mood === 'sleepy') {
    return `
      <g class="eye-open">
        <path d="M108,91 Q120,97 132,91" fill="none" stroke="${ink}" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M148,91 Q160,97 172,91" fill="none" stroke="${ink}" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M110,83 Q120,80 130,83" fill="none" stroke="#8c5a6c" stroke-width="1" opacity="0.55"/>
        <path d="M150,83 Q160,80 170,83" fill="none" stroke="#8c5a6c" stroke-width="1" opacity="0.55"/>
      </g>
    `;
  }

  const isStar = mood === 'excited' || eyeStyle === 'sparkle';
  const isLove = mood === 'love';
  const isAff = mood === 'affectionate';
  const isPlayful = mood === 'playful' || isWinking;
  const isSurprised = mood === 'surprised';
  const isSad = mood === 'sad';
  const isSmug = mood === 'smug' || mood === 'pouting';
  const isSharp = mood === 'focus' || mood === 'angry' || eyeStyle === 'sharp' || eyeStyle === 'cat';

  const pupilDx = mood === 'shy' ? 2.6 : (mood === 'thinking' ? 2.8 : 0);
  const pupilDy = mood === 'thinking' ? -2.0 : (isSad ? 1.4 : 0);
  const scleraRy = isSurprised ? 11.4 : (isSmug ? 8.2 : (isSharp ? 9.0 : 10.2));
  const irisRx = isSurprised ? 6.2 : 7.6;
  const irisRy = isSurprised ? 7.0 : (isSmug ? 7.2 : 8.6);
  const pupilR = isSurprised ? 2.4 : (isLove || isAff ? 4.0 : 3.4);

  const renderSingleEye = (side) => {
    const L = side === 'L';
    const cx = L ? 120 : 160;
    const cy = 91;
    const clipId = `${idPrefix}_eyeclip_${side}`;

    if (!L && isPlayful) {
      return `
        <path d="M148,91 Q160,81 173,90" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M172,89 L177,85" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>
        <path d="M151,80 Q160,76 169,80" fill="none" stroke="#8c5a6c" stroke-width="1" opacity="0.45"/>
      `;
    }

    const lashTopPath = L
      ? (isSharp
          ? `M104,84 C112,77 125,79 133,87 C125,83 114,82 106,87 Z`
          : `M105,86 C112,77 126,77 133,86 C125,82 114,82 107,88 Z`)
      : (isSharp
          ? `M176,84 C168,77 155,79 147,87 C155,83 166,82 174,87 Z`
          : `M175,86 C168,77 154,77 147,86 C155,82 166,82 173,88 Z`);

    const wingFlick = L
      ? `<path d="M106,86 L101,82 M108,84 L104,79" stroke="${ink}" stroke-width="1.6" stroke-linecap="round"/>`
      : `<path d="M174,86 L179,82 M172,84 L176,79" stroke="${ink}" stroke-width="1.6" stroke-linecap="round"/>`;

    const lidCrease = L
      ? `<path d="M108,77 Q120,72 132,78" fill="none" stroke="#8c5a6c" stroke-width="1.1" stroke-linecap="round" opacity="0.62"/>`
      : `<path d="M148,78 Q160,72 172,77" fill="none" stroke="#8c5a6c" stroke-width="1.1" stroke-linecap="round" opacity="0.62"/>`;

    const lowerLash = L
      ? `<path d="M111,99 Q120,101.8 129,99.5" fill="none" stroke="${ink}" stroke-width="1.15" stroke-linecap="round" opacity="0.68"/>`
      : `<path d="M151,99.5 Q160,101.8 169,99" fill="none" stroke="${ink}" stroke-width="1.15" stroke-linecap="round" opacity="0.68"/>`;

    const px = cx + pupilDx;
    const py = cy + 0.6 + pupilDy;

    let catchlights = `
      <ellipse cx="${px - 3.0}" cy="${py - 3.6}" rx="2.7" ry="2.2" transform="rotate(-18 ${px - 3.0} ${py - 3.6})" fill="#ffffff"/>
      <circle cx="${px + 3.2}" cy="${py + 3.0}" r="1.4" fill="#ffffff" opacity="0.92"/>
      <circle cx="${px + 3.0}" cy="${py - 2.6}" r="0.9" fill="#ffffff" opacity="0.75"/>
    `;
    if (isLove) {
      catchlights = `
        <path d="M${px},${py + 3.8} C${px - 5.2},${py - 0.5} ${px - 3.8},${py - 5.5} ${px},${py - 2.0} C${px + 3.8},${py - 5.5} ${px + 5.2},${py - 0.5} ${px},${py + 3.8} Z" fill="#ff5e9c"/>
        <circle cx="${px - 2.8}" cy="${py - 3.4}" r="1.8" fill="#ffffff"/>
      `;
    } else if (isStar) {
      catchlights = `
        <polygon points="${px},${py - 5.2} ${px + 1.4},${py - 1.4} ${px + 5.2},${py} ${px + 1.4},${py + 1.4} ${px},${py + 5.2} ${px - 1.4},${py + 1.4} ${px - 5.2},${py} ${px - 1.4},${py - 1.4}" fill="#ffffff" opacity="0.94"/>
        <circle cx="${px - 3.1}" cy="${py - 3.6}" r="1.9" fill="#ffffff"/>
      `;
    } else if (isAff) {
      catchlights += `<circle cx="${px}" cy="${py + 4.4}" r="1.7" fill="#ffe4f0" opacity="0.85"/>`;
    }

    const smugLid = isSmug
      ? `<path d="M${cx - 13},${cy - 11} L${cx + 13},${cy - 11} L${cx + 13},${cy - 4.5} Q${cx},${cy - 2.5} ${cx - 13},${cy - 4.5} Z" fill="url(#${idPrefix}_skin)"/>`
      : '';

    return `
      <defs>
        <clipPath id="${clipId}">
          <ellipse cx="${cx}" cy="${cy}" rx="11.4" ry="${scleraRy}"/>
        </clipPath>
      </defs>
      <!-- Sclera with soft upper lash cast shadow -->
      <ellipse cx="${cx}" cy="${cy}" rx="11.4" ry="${scleraRy}" fill="#fffdfd"/>
      <g clip-path="url(#${clipId})">
        <!-- Subtle top sclera shadow -->
        <rect x="${cx - 13}" y="${cy - 12}" width="26" height="6.5" fill="#d8c8dc" opacity="0.45"/>
        <!-- Jewel Iris & Pupil (tracks mouse!) -->
        <g class="chibi-pupil">
          <ellipse cx="${px}" cy="${py}" rx="${irisRx}" ry="${irisRy}" fill="url(#${idPrefix}_eg)" stroke="${ecDark}" stroke-width="0.9"/>
          <!-- Deep upper iris hood shadow -->
          <path d="M${px - irisRx},${py - irisRy} L${px + irisRx},${py - irisRy} L${px + irisRx},${py - 1.2} Q${px},${py + 1.4} ${px - irisRx},${py - 1.2} Z" fill="${lidShade}" opacity="0.58"/>
          <!-- Luminous lower iris crescent glow (Oshi no Ko style!) -->
          <path d="M${px - irisRx + 1.4},${py + 2.4} Q${px},${py + irisRy + 1.8} ${px + irisRx - 1.4},${py + 2.4} Q${px},${py + irisRy - 2.6} ${px - irisRx + 1.4},${py + 2.4} Z" fill="${ecLight}" opacity="0.82"/>
          <!-- Rich dark pupil -->
          <ellipse cx="${px}" cy="${py + 0.4}" rx="${pupilR * 0.9}" ry="${pupilR * 1.05}" fill="#1a0d1c"/>
          <!-- Subtle inner ring -->
          <ellipse cx="${px}" cy="${py}" rx="${irisRx - 1.2}" ry="${irisRy - 1.2}" fill="none" stroke="${ecLight}" stroke-width="0.6" opacity="0.35"/>
          ${catchlights}
        </g>
        ${smugLid}
      </g>
      <path d="${lashTopPath}" fill="${ink}"/>
      ${wingFlick}
      ${lidCrease}
      ${lowerLash}
    `;
  };

  return `
    <g class="eye-open">
      ${renderSingleEye('L')}
      ${renderSingleEye('R')}
      ${isSad ? `<ellipse cx="111" cy="99" rx="2.6" ry="1.8" fill="#7dd3fc" opacity="0.9"/><ellipse cx="169" cy="99" rx="2.6" ry="1.8" fill="#7dd3fc" opacity="0.9"/>` : ''}
    </g>
  `;
}

// Sculpted tapered anime arm & graceful hand builder (NOT flat stroke tubes!)
function buildVnArticulatedArmsSvg(mood, skin, skinShade, sleeveCol, sleeveStroke, armMode, propSvg, outfit, ac) {
  // armMode: 'long' | 'short' | 'bare' | 'puff_lace' | 'arm_warmer' | 'chiffon_bell' | 'bomber' | 'denim' | 'offshoulder'
  const ink = '#2a1b2e';
  const bare = armMode === 'bare' || armMode === 'short' || armMode === 'puff_lace' || armMode === 'arm_warmer';
  const skinFill = `url(#${skin._gradId})`;

  // Helper to build a tapered sculpted arm polygon along shoulder -> elbow -> wrist + graceful anime hand!
  const makeSculptedArm = (side, sh, el, wr, handStyle = 'relaxed') => {
    const isL = side === 'L';
    const d1x = el.x - sh.x, d1y = el.y - sh.y;
    const l1 = Math.hypot(d1x, d1y) || 1;
    const n1x = -d1y / l1, n1y = d1x / l1;

    const d2x = wr.x - el.x, d2y = wr.y - el.y;
    const l2 = Math.hypot(d2x, d2y) || 1;
    const n2x = -d2y / l2, n2y = d2x / l2;

    const wSh = armMode === 'bomber' || armMode === 'denim' ? 9.6 : (armMode === 'offshoulder' ? 8.8 : 6.4);
    const wEl = armMode === 'bomber' || armMode === 'denim' ? 8.8 : (armMode === 'offshoulder' ? 8.4 : 5.1);
    const wWr = armMode === 'bomber' ? 6.0 : (armMode === 'offshoulder' ? 6.8 : 3.9);

    const p1a = { x: sh.x + n1x * wSh, y: sh.y + n1y * wSh };
    const p1b = { x: sh.x - n1x * wSh, y: sh.y - n1y * wSh };
    const p2a = { x: el.x + (n1x + n2x) * 0.5 * wEl, y: el.y + (n1y + n2y) * 0.5 * wEl };
    const p2b = { x: el.x - (n1x + n2x) * 0.5 * wEl, y: el.y - (n1y + n2y) * 0.5 * wEl };
    const p3a = { x: wr.x + n2x * wWr, y: wr.y + n2y * wWr };
    const p3b = { x: wr.x - n2x * wWr, y: wr.y - n2y * wWr };

    const armPath = `M${p1a.x.toFixed(1)},${p1a.y.toFixed(1)} Q${p2a.x.toFixed(1)},${p2a.y.toFixed(1)} ${p3a.x.toFixed(1)},${p3a.y.toFixed(1)} L${p3b.x.toFixed(1)},${p3b.y.toFixed(1)} Q${p2b.x.toFixed(1)},${p2b.y.toFixed(1)} ${p1b.x.toFixed(1)},${p1b.y.toFixed(1)} Z`;

    // Graceful anime hand rotated along forearm direction!
    const angle = Math.atan2(d2y, d2x) * (180 / Math.PI) - 90;
    const flipX = isL ? 1 : -1;
    let handInner = '';
    if (handStyle === 'idol') {
      // Img 10 elegant pointed/open idol fingers
      handInner = `
        <path d="M-3.4,0 C-4.8,4 -5.4,9 -3.2,13 C-1.8,14.5 -0.6,12 -0.6,9 L0.2,16.5 C0.8,17.4 2.0,17.2 2.2,15.5 L2.4,10 L4.8,12.5 C5.8,12.8 6.2,11.6 5.2,9.8 L3.6,3.5 C3.4,1 3.0,0 3.0,0 Z"
              fill="${skin.bottom}" stroke="${skin.stroke}" stroke-width="1.05" stroke-linejoin="round"/>
      `;
    } else if (handStyle === 'chin' || handStyle === 'peace') {
      handInner = `
        <path d="M-3.5,0 C-5.0,4 -4.5,11 -2.5,15 C-1.5,16 -0.2,15 0.0,11 L1.8,15.5 C2.8,16 3.8,14.5 3.4,11 L4.4,5 C4.2,2 3.2,0 3.2,0 Z"
              fill="${skin.bottom}" stroke="${skin.stroke}" stroke-width="1.05" stroke-linejoin="round"/>
      `;
    } else {
      // Img 9 delicate relaxed feminine fingers
      handInner = `
        <path d="M-3.4,0 C-4.8,4.2 -5.0,10.5 -2.6,14.8 C-1.6,15.8 -0.6,14.6 -0.6,11.8 L0.6,15.6 C1.6,16.2 2.5,15.0 2.4,11.6 L3.6,13.6 C4.5,13.6 4.8,12.0 4.0,8.2 L3.4,0 Z"
              fill="${skin.bottom}" stroke="${skin.stroke}" stroke-width="1.05" stroke-linejoin="round"/>
      `;
    }
    const handSvg = `<g transform="translate(${wr.x.toFixed(1)},${wr.y.toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${flipX},1)">${handInner}</g>`;

    // Special sleeve overlays!
    let sleeveExtra = '';
    const mid1 = { x: sh.x + d1x * 0.56, y: sh.y + d1y * 0.56 };
    if (armMode === 'puff_lace') {
      // Img 9 sheer black floral lace puff sleeves with ribbon bows!
      const puffW = 14.5;
      sleeveExtra = `
        <path d="M${(sh.x + n1x * 7).toFixed(1)},${(sh.y + n1y * 7).toFixed(1)}
                 C${(mid1.x + n1x * puffW).toFixed(1)},${(mid1.y + n1y * puffW).toFixed(1)}
                  ${(mid1.x + n1x * puffW * 0.9).toFixed(1)},${(mid1.y + n1y * puffW * 0.9).toFixed(1)}
                  ${(el.x + n1x * 9).toFixed(1)},${(el.y + n1y * 9).toFixed(1)}
                 L${(el.x - n1x * 9).toFixed(1)},${(el.y - n1y * 9).toFixed(1)}
                 C${(mid1.x - n1x * puffW * 0.9).toFixed(1)},${(mid1.y - n1y * puffW * 0.9).toFixed(1)}
                  ${(mid1.x - n1x * puffW).toFixed(1)},${(mid1.y - n1y * puffW).toFixed(1)}
                  ${(sh.x - n1x * 7).toFixed(1)},${(sh.y - n1y * 7).toFixed(1)} Z"
              fill="rgba(22, 18, 28, 0.52)" stroke="#18121f" stroke-width="1.2"/>
        <circle cx="${mid1.x.toFixed(1)}" cy="${mid1.y.toFixed(1)}" r="3.4" fill="#18121f" opacity="0.5"/>
        <circle cx="${(mid1.x + n1x * 5).toFixed(1)}" cy="${(mid1.y - 8).toFixed(1)}" r="2.6" fill="#18121f" opacity="0.45"/>
        <path d="M${(el.x - n1x * 7).toFixed(1)},${(el.y - n1y * 7).toFixed(1)} L${(el.x + n1x * 7).toFixed(1)},${(el.y + n1y * 7).toFixed(1)}" stroke="#14101a" stroke-width="2.6" stroke-linecap="round"/>
      `;
    } else if (armMode === 'arm_warmer') {
      // Img 10 sleek black fingerless arm-warmers + cyan wrist bangles!
      const startW = { x: sh.x + d1x * 0.65, y: sh.y + d1y * 0.65 };
      const pSa = { x: startW.x + n1x * 5.8, y: startW.y + n1y * 5.8 };
      const pSb = { x: startW.x - n1x * 5.8, y: startW.y - n1y * 5.8 };
      sleeveExtra = `
        <path d="M${pSa.x.toFixed(1)},${pSa.y.toFixed(1)} Q${p2a.x.toFixed(1)},${p2a.y.toFixed(1)} ${p3a.x.toFixed(1)},${p3a.y.toFixed(1)} L${p3b.x.toFixed(1)},${p3b.y.toFixed(1)} Q${p2b.x.toFixed(1)},${p2b.y.toFixed(1)} ${pSb.x.toFixed(1)},${pSb.y.toFixed(1)} Z"
              fill="#1c1c24" stroke="#0b0b10" stroke-width="1.2"/>
        <line x1="${p3a.x.toFixed(1)}" y1="${p3a.y.toFixed(1)}" x2="${p3b.x.toFixed(1)}" y2="${p3b.y.toFixed(1)}" stroke="#38bdf8" stroke-width="3.6" stroke-linecap="round"/>
      `;
    } else if (armMode === 'chiffon_bell') {
      // Img 2 flowing translucent burgundy bell-sleeves!
      sleeveExtra = `
        <path d="M${(sh.x + n1x * 8).toFixed(1)},${(sh.y + n1y * 8).toFixed(1)}
                 Q${(el.x + n1x * 16).toFixed(1)},${(el.y + n1y * 16).toFixed(1)}
                  ${(wr.x + n2x * 18).toFixed(1)},${(wr.y + n2y * 18).toFixed(1)}
                 L${(wr.x - n2x * 14).toFixed(1)},${(wr.y - n2y * 14).toFixed(1)}
                 Q${(el.x - n1x * 12).toFixed(1)},${(el.y - n1y * 12).toFixed(1)}
                  ${(sh.x - n1x * 8).toFixed(1)},${(sh.y - n1y * 8).toFixed(1)} Z"
              fill="${sleeveCol}" fill-opacity="0.62" stroke="${sleeveStroke}" stroke-width="1.2"/>
      `;
    } else if (armMode === 'short') {
      const pMa = { x: mid1.x + n1x * 7.2, y: mid1.y + n1y * 7.2 };
      const pMb = { x: mid1.x - n1x * 7.2, y: mid1.y - n1y * 7.2 };
      sleeveExtra = `
        <path d="M${(sh.x + n1x * 7.2).toFixed(1)},${(sh.y + n1y * 7.2).toFixed(1)} L${pMa.x.toFixed(1)},${pMa.y.toFixed(1)} L${pMb.x.toFixed(1)},${pMb.y.toFixed(1)} L${(sh.x - n1x * 7.2).toFixed(1)},${(sh.y - n1y * 7.2).toFixed(1)} Z"
              fill="${sleeveCol}" stroke="${sleeveStroke}" stroke-width="1.2"/>
      `;
    } else if (armMode === 'bomber' || armMode === 'denim') {
      // Cuffed stylish jacket wrist trim
      sleeveExtra = `
        <line x1="${p3a.x.toFixed(1)}" y1="${p3a.y.toFixed(1)}" x2="${p3b.x.toFixed(1)}" y2="${p3b.y.toFixed(1)}" stroke="${armMode === 'bomber' ? '#1c1917' : sleeveStroke}" stroke-width="4.5" stroke-linecap="round"/>
      `;
    }

    const baseFill = bare ? skinFill : sleeveCol;
    const baseStroke = bare ? skin.stroke : (sleeveStroke || ink);

    return `
      <path d="${armPath}" fill="${baseFill}" stroke="${baseStroke}" stroke-width="1.25" stroke-linejoin="round"/>
      ${sleeveExtra}
      ${handSvg}
    `;
  };

  // Expressive anime poses for all 16 moods!
  let lSh = { x: 108, y: 166 }, lEl = { x: 93, y: 222 }, lWr = { x: 88, y: 278 }, lHs = 'relaxed';
  let rSh = { x: 172, y: 166 }, rEl = { x: 189, y: 218 }, rWr = { x: 196, y: 274 }, rHs = 'relaxed';

  if (mood === 'normal') {
    // Graceful anime contrapposto stance: left relaxed gently out, right subtly posed near hip / idol poise
    lEl = { x: 92, y: 222 }; lWr = { x: 87, y: 278 }; lHs = 'relaxed';
    rEl = { x: 191, y: 214 }; rWr = { x: 178, y: 256 }; rHs = 'relaxed';
    if (outfit === 'idol_street') {
      // Iconic Img 10 graceful outstretched idol hand!
      rEl = { x: 198, y: 204 }; rWr = { x: 226, y: 176 }; rHs = 'idol';
    }
  } else if (mood === 'happy' || mood === 'playful') {
    lEl = { x: 92, y: 222 }; lWr = { x: 96, y: 274 }; lHs = 'relaxed';
    rEl = { x: 202, y: 186 }; rWr = { x: 218, y: 122 }; rHs = 'peace';
  } else if (mood === 'excited' || mood === 'laughing') {
    lEl = { x: 76, y: 176 }; lWr = { x: 64, y: 112 }; lHs = 'idol';
    rEl = { x: 204, y: 176 }; rWr = { x: 216, y: 112 }; rHs = 'idol';
  } else if (mood === 'love' || mood === 'surprised') {
    lEl = { x: 86, y: 198 }; lWr = { x: 114, y: 140 }; lHs = 'chin';
    rEl = { x: 194, y: 198 }; rWr = { x: 166, y: 140 }; rHs = 'chin';
  } else if (mood === 'affectionate') {
    lEl = { x: 82, y: 204 }; lWr = { x: 60, y: 238 }; lHs = 'idol';
    rEl = { x: 198, y: 204 }; rWr = { x: 220, y: 238 }; rHs = 'idol';
  } else if (mood === 'shy') {
    lEl = { x: 96, y: 218 }; lWr = { x: 128, y: 248 }; lHs = 'relaxed';
    rEl = { x: 184, y: 218 }; rWr = { x: 152, y: 248 }; rHs = 'relaxed';
  } else if (mood === 'thinking') {
    // Iconic Reze/Kana finger delicately resting near chin!
    lEl = { x: 94, y: 220 }; lWr = { x: 116, y: 254 }; lHs = 'relaxed';
    rEl = { x: 192, y: 196 }; rWr = { x: 152, y: 132 }; rHs = 'chin';
  } else if (mood === 'smug' || mood === 'pouting') {
    // Confident hands on hips!
    lEl = { x: 78, y: 208 }; lWr = { x: 112, y: 244 }; lHs = 'relaxed';
    rEl = { x: 202, y: 208 }; rWr = { x: 168, y: 244 }; rHs = 'relaxed';
  } else if (mood === 'focus' || mood === 'angry') {
    lEl = { x: 86, y: 214 }; lWr = { x: 102, y: 254 }; lHs = 'relaxed';
    rEl = { x: 198, y: 192 }; rWr = { x: 186, y: 138 }; rHs = 'chin';
  } else if (mood === 'sad' || mood === 'sleepy') {
    lEl = { x: 98, y: 224 }; lWr = { x: 104, y: 280 }; lHs = 'relaxed';
    rEl = { x: 182, y: 224 }; rWr = { x: 176, y: 280 }; rHs = 'relaxed';
  }

  const propOffset = propSvg
    ? `<g transform="translate(${(rWr.x - 160).toFixed(1)},${(rWr.y - 238).toFixed(1)})">${propSvg}</g>`
    : '';

  return {
    left: `<g class="rig-arm-l">${makeSculptedArm('L', lSh, lEl, lWr, lHs)}</g>`,
    right: `<g class="rig-arm-r">${makeSculptedArm('R', rSh, rEl, rWr, rHs)}${propOffset}</g>`
  };
}

function buildVisualNovelAnimeSVG(cfg, mood = 'normal', idPrefix = 'vn', mode = 'full') {
  const hc = cfg.hairColor || '#9e1938';
  const hcDark = darkenHex(hc, 44);
  const hcMid = darkenHex(hc, 18);
  const hcLight = lightenHex(hc, 46);
  const ec = cfg.eyeColor || '#c2185b';
  const ecDark = darkenHex(ec, 52);
  const ecLight = lightenHex(ec, 64);
  const oc = cfg.outfitColor || '#1e1b2e';
  const ocDark = darkenHex(oc, 34);
  const ocLight = lightenHex(oc, 36);
  const ac = cfg.accentColor || '#e15b91';
  const acDark = darkenHex(ac, 32);
  const acLight = lightenHex(ac, 40);
  const skin = { ...getSkinPalette(cfg.skinTone), _gradId: `${idPrefix}_skin` };
  const skinShade = darkenHex(skin.bottom, 17);
  const ink = '#28182d';

  const eyeStyle = cfg.eyeStyle || 'classic';
  const outfit = cfg.outfit || 'lace_goth';
  const legwear = cfg.legwear || 'thighhigh';
  const shoes = cfg.shoes || 'boots';
  const backAcc = cfg.backAcc || 'none';
  const prop = cfg.prop || 'none';
  const accessory = cfg.accessory === 'glasses' ? 'none' : (cfg.accessory || 'none');
  const eyewear = cfg.eyewear || (cfg.accessory === 'glasses' ? 'round' : 'none');
  const hs = cfg.hairStyle || 'sleek_bob';

  // 1. Back Accessories (Wings, Tails, Aura)
  let backAccSvg = '';
  if (backAcc === 'angel_wings') {
    backAccSvg = `
      <g class="rig-wings">
        <path d="M112,174 C56,126 14,160 26,214 C36,242 64,242 80,236 C54,258 58,292 92,282 C108,274 114,244 118,220 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.6"/>
        <path d="M168,174 C224,126 266,160 254,214 C244,242 216,242 200,236 C226,258 222,292 188,282 C172,274 166,244 162,220 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.6"/>
      </g>
    `;
  } else if (backAcc === 'devil_wings') {
    backAccSvg = `
      <g class="rig-wings">
        <path d="M114,178 C72,138 32,146 22,186 C44,190 56,208 48,228 C68,218 82,230 86,248 C100,236 108,222 116,210 Z" fill="#23122b" stroke="#0d0611" stroke-width="1.6"/>
        <path d="M166,178 C208,138 248,146 258,186 C236,190 224,208 232,228 C212,218 198,230 194,248 C180,236 172,222 164,210 Z" fill="#23122b" stroke="#0d0611" stroke-width="1.6"/>
      </g>
      <g class="rig-tail">
        <path d="M166,286 C210,308 236,276 232,234" fill="none" stroke="#23122b" stroke-width="4" stroke-linecap="round"/>
        <polygon points="232,224 224,240 240,240" fill="${ac}"/>
      </g>
    `;
  } else if (backAcc === 'cat_tail') {
    backAccSvg = `<g class="rig-tail"><path d="M166,284 C208,302 234,270 232,226 C230,212 220,212 220,224 C220,258 198,278 168,272" fill="${hc}" stroke="${hcDark}" stroke-width="1.6" stroke-linecap="round"/></g>`;
  } else if (backAcc === 'fox_tail') {
    backAccSvg = `<g class="rig-tail"><path d="M162,286 C214,312 256,272 242,210 C232,194 206,208 196,234 C188,258 176,270 162,272 Z" fill="${hc}" stroke="${hcDark}" stroke-width="1.6"/><path d="M232,204 C242,212 244,232 238,244 C226,238 218,228 214,214 C220,206 228,202 232,204 Z" fill="#ffffff" opacity="0.92"/></g>`;
  } else if (backAcc === 'aura') {
    backAccSvg = `<g class="chibi-aura"><circle cx="140" cy="220" r="110" fill="none" stroke="${ac}" stroke-width="1.8" stroke-dasharray="7 8" opacity="0.55"/><circle cx="140" cy="220" r="95" fill="none" stroke="${acLight}" stroke-width="1.2" opacity="0.38"/></g>`;
  }

  // 2. Back Hair (12 Studio Anime Hairstyles — including Kana Sleek Bob, Reze Messy Bun, Rei Layered Short!)
  let backHair = '';
  if (hs === 'sleek_bob') {
    // Img 9 & 10 glossy tucked anime bob!
    backHair = `
      <path d="M92,72 C84,102 88,132 106,144 L174,144 C192,132 196,102 188,72 C180,34 162,22 140,22 C118,22 100,34 92,72 Z"
            fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.5"/>
      <path d="M104,138 C118,148 162,148 176,138 C166,144 114,144 104,138 Z" fill="${hcDark}" opacity="0.45"/>
    `;
  } else if (hs === 'messy_bun') {
    // Img 7 & 8 Reze nape messy low bun with wispy strands!
    backHair = `
      <ellipse cx="174" cy="118" rx="16" ry="14" transform="rotate(14 174 118)" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.5"/>
      <path d="M180,128 C190,136 188,146 182,150" fill="none" stroke="${hcDark}" stroke-width="2" stroke-linecap="round"/>
      <path d="M94,72 C90,104 98,128 114,138 L166,138 C182,128 190,104 186,72 C178,34 160,22 140,22 C120,22 102,34 94,72 Z"
            fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.5"/>
      <path d="M114,136 L108,154 L120,140 M162,136 L172,152 L166,134" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.2"/>
    `;
  } else if (hs === 'layered_short') {
    // Img 5 Rei airy feathered short cut with fine long nape wisps!
    backHair = `
      <path d="M90,72 C80,100 84,126 76,142 L94,136 L88,154 L106,144 L118,158 L162,158 L174,144 L192,154 L186,136 L204,142 C196,126 200,100 190,72 C180,34 162,22 140,22 C118,22 100,34 90,72 Z"
            fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M116,144 C112,174 118,200 124,218" fill="none" stroke="${hcLight}" stroke-width="2.2" stroke-linecap="round" opacity="0.85"/>
    `;
  } else if (hs === 'long') {
    backHair = `
      <path d="M92,70 C74,144 68,256 84,344 C110,358 170,358 196,344 C212,256 206,144 188,70 C180,34 162,22 140,22 C118,22 100,34 92,70 Z"
            fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.6"/>
      <path d="M84,210 L76,274 L92,248 M196,210 L204,274 L188,248" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.2"/>
    `;
  } else if (hs === 'twintails') {
    // Img 1 Asuka-inspired high flared twin tails / clip locks!
    backHair = `
      <path d="M96,74 C60,96 42,192 56,312 C74,294 86,242 94,172 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.6"/>
      <path d="M184,74 C220,96 238,192 224,312 C206,294 194,242 186,172 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.6"/>
      <rect x="86" y="64" width="14" height="10" rx="4" transform="rotate(-18 93 69)" fill="${ac}" stroke="${acDark}" stroke-width="1.3"/>
      <rect x="180" y="64" width="14" height="10" rx="4" transform="rotate(18 187 69)" fill="${ac}" stroke="${acDark}" stroke-width="1.3"/>
      <path d="M96,72 C92,116 102,140 116,150 L164,150 C178,140 188,116 184,72 C178,34 160,22 140,22 C120,22 102,34 96,72 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.6"/>
    `;
  } else if (hs === 'wavy') {
    backHair = `<path d="M92,70 C72,122 86,168 70,224 C60,274 74,324 94,348 C118,360 162,360 186,348 C206,324 220,274 210,224 C194,168 208,122 188,70 C180,34 162,22 140,22 C118,22 100,34 92,70 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.6"/>`;
  } else if (hs === 'ponytail') {
    backHair = `
      <path d="M162,48 C208,44 234,110 222,218 C216,268 200,304 186,322 C184,264 194,196 178,128 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.6"/>
      <ellipse cx="170" cy="54" rx="9" ry="5.5" transform="rotate(-24 170 54)" fill="${ac}" stroke="${acDark}" stroke-width="1.3"/>
      <path d="M96,72 C94,110 104,132 118,140 L162,140 C176,132 186,110 184,72 C178,34 160,22 140,22 C120,22 102,34 96,72 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.6"/>
    `;
  } else if (hs === 'hime') {
    backHair = `<path d="M92,70 L76,356 L204,356 L188,70 C180,34 162,22 140,22 C118,22 100,34 92,70 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.6"/>`;
  } else if (hs === 'buns') {
    // Img 2 twin low buns with streaming ribbons!
    backHair = `
      <circle cx="96" cy="116" r="17" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.5"/>
      <circle cx="184" cy="116" r="17" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.5"/>
      <path d="M92,130 L84,158 M98,132 L94,162 M182,132 L186,162 M188,130 L196,158" stroke="${ac}" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M94,72 C92,108 102,132 116,140 L164,140 C178,132 188,108 186,72 C178,34 160,22 140,22 C120,22 102,34 94,72 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.5"/>
    `;
  } else if (hs === 'wolf') {
    backHair = `<path d="M92,70 C80,114 78,158 68,196 L90,182 L84,230 L106,208 L114,234 L166,234 L174,208 L196,230 L190,182 L212,196 C202,158 200,114 188,70 C180,34 162,22 140,22 C118,22 100,34 92,70 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.6" stroke-linejoin="round"/>`;
  } else if (hs === 'braid') {
    backHair = `
      <path d="M94,70 C92,114 102,138 116,148 L164,148 C178,138 188,114 186,70 C178,34 160,22 140,22 C120,22 102,34 94,70 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.6"/>
      <g>
        <ellipse cx="180" cy="160" rx="10" ry="13" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.5"/>
        <ellipse cx="177" cy="183" rx="9.5" ry="12" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.5"/>
        <ellipse cx="174" cy="206" rx="8.5" ry="11" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.5"/>
        <ellipse cx="171" cy="228" rx="8" ry="10" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.5"/>
        <path d="M164,236 L171,264 L178,236 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.4"/>
        <rect x="164" y="232" width="14" height="5" rx="2.5" fill="${ac}"/>
      </g>
    `;
  } else {
    // classic bob
    backHair = `<path d="M92,72 C84,108 90,136 108,148 L172,148 C190,136 196,108 188,72 C180,34 162,22 140,22 C118,22 100,34 92,72 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.5"/>`;
  }

  // 3. Anatomically Sculpted Modern Anime Legs (Curved outer thigh -> tapered knee -> shapely calf -> slender ankle!)
  const legLPath = 'M105,274 C98,314 102,354 111,390 C106,422 108,464 114,504 L126,504 C130,464 132,422 128,390 C134,354 136,314 137,274 Z';
  const legRPath = 'M143,274 C144,314 146,354 152,390 C148,422 150,464 154,504 L166,504 C172,464 174,422 169,390 C178,354 182,314 175,274 Z';

  const darkSockOutfits = ['gothic', 'cyber', 'maid', 'evening_dress', 'office', 'leather_jacket', 'lace_goth', 'idol_street', 'plaid_slit', 'bomber_crop'];
  const sockCol = darkSockOutfits.includes(outfit) ? '#1b1824' : '#ffffff';
  const sockOp = (outfit === 'idol_street' || outfit === 'lace_goth' || outfit === 'office') ? '0.86' : '0.96';
  const sockStroke = sockCol === '#ffffff' ? '#cbd5e1' : '#09090b';

  const effectiveLegwear = outfit === 'idol_street' ? 'thighhigh' : (outfit === 'lace_goth' || outfit === 'plaid_slit' ? 'bare' : legwear);
  const effectiveShoes = outfit === 'idol_street' ? 'idol_boots' : (outfit === 'plaid_slit' ? 'knee_platform' : (outfit === 'denim_chic' ? 'white_sneakers' : (outfit === 'boho_chiffon' ? 'white_heels' : shoes)));

  const makeVnSock = (side) => {
    const L = side === 'L';
    const clip = `${idPrefix}_legclip_${side}`;
    if (effectiveLegwear === 'thighhigh') {
      const yTop = 342;
      return `
        <g clip-path="url(#${clip})">
          <rect x="92" y="${yTop}" width="96" height="175" fill="${sockCol}" fill-opacity="${sockOp}"/>
          <rect x="92" y="${yTop}" width="96" height="6" fill="${outfit === 'idol_street' ? '#0f0e14' : ac}" opacity="0.92"/>
        </g>
      `;
    }
    if (effectiveLegwear === 'knee') {
      return `
        <g clip-path="url(#${clip})">
          <rect x="92" y="402" width="96" height="115" fill="${sockCol}" fill-opacity="${sockOp}"/>
          <rect x="92" y="402" width="96" height="4.5" fill="${ac}"/>
        </g>
      `;
    }
    if (effectiveLegwear === 'ankle') {
      return `<g clip-path="url(#${clip})"><rect x="92" y="476" width="96" height="40" fill="${sockCol}"/></g>`;
    }
    if (effectiveLegwear === 'tights') {
      return `<g clip-path="url(#${clip})"><rect x="92" y="270" width="96" height="245" fill="${ocDark}" fill-opacity="0.62"/></g>`;
    }
    return '';
  };

  // Signature thigh garters for Img 9 (lace_goth) and Img 10 (idol_street)!
  const makeThighGarter = (side) => {
    if (outfit === 'lace_goth' && side === 'R') {
      return `
        <path d="M148,334 Q163,339 178,332 L177,339 Q163,346 148,341 Z" fill="#18151d" stroke="#09070c" stroke-width="1.1"/>
        <rect x="160" y="334" width="7" height="8" rx="1.4" fill="none" stroke="#d4d4d8" stroke-width="1.4"/>
      `;
    }
    if (outfit === 'idol_street' && side === 'L') {
      return `
        <path d="M101,324 Q118,330 135,324 L135,330 Q118,336 102,330 Z" fill="#18151d" stroke="#09070c" stroke-width="1"/>
        <rect x="96" y="314" width="11" height="19" rx="3" fill="#1c1922" stroke="#09070c" stroke-width="1.1"/>
        <rect x="115" y="324" width="6" height="6.5" rx="1.2" fill="none" stroke="#fbbf24" stroke-width="1.3"/>
      `;
    }
    return '';
  };

  const makeVnShoe = (side) => {
    const L = side === 'L';
    if (effectiveShoes === 'idol_boots') {
      // Img 10 black combat boots with pink criss-cross laces & pink soles!
      return L
        ? `<path d="M108,430 L130,430 L129,528 C129,534 122,535 113,535 L103,535 C98,535 98,524 106,508 L109,482 Z" fill="#16141c" stroke="#09080c" stroke-width="1.4"/>
           <path d="M100,531 L129,531 L129,536 L101,536 Z" fill="#f472b6"/>
           <path d="M113,440 L125,450 M125,440 L113,450 M113,455 L125,465 M125,455 L113,465 M113,470 L125,480 M125,470 L113,480 M113,485 L125,495 M125,485 L113,495" stroke="#f472b6" stroke-width="1.7" stroke-linecap="round"/>`
        : `<path d="M172,430 L150,430 L151,528 C151,534 158,535 167,535 L177,535 C182,535 182,524 174,508 L171,482 Z" fill="#16141c" stroke="#09080c" stroke-width="1.4"/>
           <path d="M151,531 L180,531 L179,536 L151,536 Z" fill="#f472b6"/>
           <path d="M155,440 L167,450 M167,440 L155,450 M155,455 L167,465 M167,455 L155,465 M155,470 L167,480 M167,470 L155,480 M155,485 L167,495 M167,485 L155,495" stroke="#f472b6" stroke-width="1.7" stroke-linecap="round"/>`;
    }
    if (effectiveShoes === 'knee_platform') {
      // Img 8 sleek black knee-high platform boots!
      return L
        ? `<path d="M108,402 L130,402 L129,528 C129,535 121,536 112,536 L102,536 C97,536 97,522 105,506 L109,468 Z" fill="#17161c" stroke="#070709" stroke-width="1.4"/>
           <path d="M113,418 L115,486" stroke="#ffffff" stroke-width="2" opacity="0.18" stroke-linecap="round"/>
           <rect x="99" y="527" width="30" height="9" rx="2.5" fill="#09090b"/>`
        : `<path d="M172,402 L150,402 L151,528 C151,535 159,536 168,536 L178,536 C183,536 183,522 175,506 L171,468 Z" fill="#17161c" stroke="#070709" stroke-width="1.4"/>
           <path d="M167,418 L165,486" stroke="#ffffff" stroke-width="2" opacity="0.18" stroke-linecap="round"/>
           <rect x="151" y="527" width="30" height="9" rx="2.5" fill="#09090b"/>`;
    }
    if (effectiveShoes === 'white_sneakers') {
      // Img 7 crisp chunky white Air Force sneakers!
      return L
        ? `<path d="M104,506 C106,498 113,496 128,498 L129,526 C129,533 122,535 112,535 L102,535 C97,535 97,522 104,506 Z" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.3"/>
           <rect x="99" y="527" width="30" height="7" rx="3" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>`
        : `<path d="M176,506 C174,498 167,496 152,498 L151,526 C151,533 158,535 168,535 L178,535 C183,535 183,522 176,506 Z" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.3"/>
           <rect x="151" y="527" width="30" height="7" rx="3" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>`;
    }
    if (effectiveShoes === 'white_heels') {
      // Img 2 white ankle-strap bow heels!
      return L
        ? `<path d="M111,506 C113,502 121,502 127,506 L128,530 C128,534 122,535 114,535 L107,535 C104,535 105,526 111,506 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.3"/>
           <line x1="112" y1="499" x2="127" y2="499" stroke="#cbd5e1" stroke-width="2.4"/>
           <circle cx="117" cy="524" r="2.6" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="0.9"/>`
        : `<path d="M169,506 C167,502 159,502 153,506 L152,530 C152,534 158,535 166,535 L173,535 C176,535 175,526 169,506 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.3"/>
           <line x1="153" y1="499" x2="168" y2="499" stroke="#cbd5e1" stroke-width="2.4"/>
           <circle cx="163" cy="524" r="2.6" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="0.9"/>`;
    }
    if (effectiveShoes === 'boots') {
      return L
        ? `<path d="M108,438 L129,438 L129,528 C129,534 122,535 113,535 L103,535 C98,535 98,524 106,508 L109,486 Z" fill="${ocDark}" stroke="#0b0b10" stroke-width="1.4"/><line x1="112" y1="454" x2="126" y2="454" stroke="${ac}" stroke-width="2"/><line x1="112" y1="468" x2="126" y2="468" stroke="${ac}" stroke-width="2"/>`
        : `<path d="M172,438 L151,438 L151,528 C151,534 158,535 167,535 L177,535 C182,535 182,524 174,508 L171,486 Z" fill="${ocDark}" stroke="#0b0b10" stroke-width="1.4"/><line x1="154" y1="454" x2="168" y2="454" stroke="${ac}" stroke-width="2"/><line x1="154" y1="468" x2="168" y2="468" stroke="${ac}" stroke-width="2"/>`;
    }
    if (effectiveShoes === 'sneakers') {
      return L
        ? `<path d="M104,508 C106,500 113,498 128,500 L129,528 C129,533 122,535 113,535 L103,535 C98,535 98,522 104,508 Z" fill="${ac}" stroke="${acDark}" stroke-width="1.4"/><rect x="100" y="528" width="29" height="6" rx="2.5" fill="#ffffff"/>`
        : `<path d="M176,508 C174,500 167,498 152,500 L151,528 C151,533 158,535 167,535 L177,535 C182,535 182,522 176,508 Z" fill="${ac}" stroke="${acDark}" stroke-width="1.4"/><rect x="151" y="528" width="29" height="6" rx="2.5" fill="#ffffff"/>`;
    }
    if (effectiveShoes === 'maryjane') {
      return L
        ? `<path d="M110,506 C112,500 120,500 128,504 L129,530 C129,534 122,535 113,535 L105,535 C101,535 102,526 110,506 Z" fill="#18181b" stroke="#09090b" stroke-width="1.3"/><line x1="112" y1="500" x2="128" y2="500" stroke="${ac}" stroke-width="2.6"/>`
        : `<path d="M170,506 C168,500 160,500 152,504 L151,530 C151,534 158,535 167,535 L175,535 C179,535 178,526 170,506 Z" fill="#18181b" stroke="#09090b" stroke-width="1.3"/><line x1="152" y1="500" x2="168" y2="500" stroke="${ac}" stroke-width="2.6"/>`;
    }
    if (effectiveShoes === 'slippers') {
      return L
        ? `<rect x="104" y="524" width="24" height="9" rx="4.5" fill="${acLight}" stroke="${acDark}" stroke-width="1.2"/><path d="M108,524 Q116,514 124,524" fill="none" stroke="${ac}" stroke-width="2.8"/>`
        : `<rect x="152" y="524" width="24" height="9" rx="4.5" fill="${acLight}" stroke="${acDark}" stroke-width="1.2"/><path d="M156,524 Q164,514 172,524" fill="none" stroke="${ac}" stroke-width="2.8"/>`;
    }
    return L
      ? `<path d="M107,508 C109,500 116,498 128,500 L129,528 C129,533 122,535 113,535 L104,535 C100,535 101,524 107,508 Z" fill="#5c3a28" stroke="#362015" stroke-width="1.4"/>`
      : `<path d="M173,508 C171,500 164,498 152,500 L151,528 C151,533 158,535 167,535 L176,535 C180,535 179,524 173,508 Z" fill="#5c3a28" stroke="#362015" stroke-width="1.4"/>`;
  };

  let legsSvg = '';
  if (outfit === 'denim_chic') {
    // Img 7 baggy light-wash denim wide-leg jeans!
    legsSvg = `
      <g class="rig-leg-l">
        <path d="M102,256 C96,318 92,412 96,506 L133,506 C137,412 138,322 140,264 Z" fill="#89a8c8" stroke="#47607a" stroke-width="1.5"/>
        <path d="M103,490 L132,490" stroke="#47607a" stroke-width="1.2" opacity="0.6"/>
        <path d="M116,334 Q112,380 118,412" fill="none" stroke="#5b7a99" stroke-width="1.2" opacity="0.45"/>
        ${makeVnShoe('L')}
      </g>
      <g class="rig-leg-r">
        <path d="M140,264 C142,322 143,412 147,506 L184,506 C188,412 184,318 178,256 Z" fill="#89a8c8" stroke="#47607a" stroke-width="1.5"/>
        <path d="M148,490 L177,490" stroke="#47607a" stroke-width="1.2" opacity="0.6"/>
        <path d="M164,334 Q168,380 162,412" fill="none" stroke="#5b7a99" stroke-width="1.2" opacity="0.45"/>
        ${makeVnShoe('R')}
      </g>
      <path d="M102,254 L178,254 L178,284 Q140,290 102,284 Z" fill="#89a8c8" stroke="#47607a" stroke-width="1.4"/>
      <line x1="140" y1="256" x2="140" y2="282" stroke="#47607a" stroke-width="1.2"/>
      <circle cx="140" cy="260" r="2.2" fill="#e2e8f0" stroke="#47607a" stroke-width="0.9"/>
    `;
  } else if (outfit === 'streetwear' || outfit === 'pajama' || outfit === 'leather_jacket') {
    const pantCol = outfit === 'leather_jacket' ? '#18181b' : (outfit === 'streetwear' ? ocDark : ocLight);
    const pantStroke = outfit === 'pajama' ? ocDark : '#09090b';
    legsSvg = `
      <g class="rig-leg-l">
        <path d="${legLPath}" fill="${pantCol}" stroke="${pantStroke}" stroke-width="1.5"/>
        ${makeVnShoe('L')}
      </g>
      <g class="rig-leg-r">
        <path d="${legRPath}" fill="${pantCol}" stroke="${pantStroke}" stroke-width="1.5"/>
        ${makeVnShoe('R')}
      </g>
    `;
  } else {
    legsSvg = `
      <defs>
        <clipPath id="${idPrefix}_legclip_L"><path d="${legLPath}"/></clipPath>
        <clipPath id="${idPrefix}_legclip_R"><path d="${legRPath}"/></clipPath>
      </defs>
      <g class="rig-leg-l">
        <path d="${legLPath}" fill="url(#${idPrefix}_skin)" stroke="${skin.stroke}" stroke-width="1.25"/>
        <!-- Inner thigh cel shadow & knee contour -->
        <path d="M131,284 C128,322 127,358 124,388" fill="none" stroke="${skinShade}" stroke-width="2.4" opacity="0.32" stroke-linecap="round"/>
        <path d="M115,388 Q120,391 124,388" fill="none" stroke="${skinShade}" stroke-width="1.2" opacity="0.55" stroke-linecap="round"/>
        ${makeVnSock('L')}
        ${makeThighGarter('L')}
        ${makeVnShoe('L')}
      </g>
      <g class="rig-leg-r">
        <path d="${legRPath}" fill="url(#${idPrefix}_skin)" stroke="${skin.stroke}" stroke-width="1.25"/>
        <path d="M149,284 C152,322 153,358 156,388" fill="none" stroke="${skinShade}" stroke-width="2.4" opacity="0.32" stroke-linecap="round"/>
        <path d="M156,388 Q160,391 165,388" fill="none" stroke="${skinShade}" stroke-width="1.2" opacity="0.55" stroke-linecap="round"/>
        ${makeVnSock('R')}
        ${makeThighGarter('R')}
        ${makeVnShoe('R')}
      </g>
    `;
  }

  // 4. Held Prop & Sculpted Arms
  const armModeMap = {
    lace_goth: 'puff_lace',
    idol_street: 'arm_warmer',
    bomber_crop: 'bomber',
    denim_chic: 'denim',
    offshoulder_knit: 'offshoulder',
    plaid_slit: 'short',
    boho_chiffon: 'chiffon_bell',
    sundress: 'bare',
    evening_dress: 'bare',
    maid: 'short',
    sailor: 'short'
  };
  const sleeveColorMap = {
    lace_goth: '#18141f', idol_street: '#1c1c24', bomber_crop: oc, denim_chic: '#7ca0c4',
    offshoulder_knit: oc, plaid_slit: '#17171d', boho_chiffon: ac,
    sailor: '#ffffff', blazer: oc, hoodie: oc, cardigan: oc, yukata: oc, kimono_modern: oc,
    mage: oc, maid: '#1e1b2e', streetwear: oc, gothic: oc, cyber: oc, sporty: oc,
    pajama: ocLight, sundress: skin.bottom, evening_dress: skin.bottom,
    office: '#ffffff', leather_jacket: '#18181b', trench: oc
  };
  const armMode = armModeMap[outfit] || 'long';
  const sleeveCol = sleeveColorMap[outfit] || oc;

  let propSvg = '';
  if (prop === 'coffee') propSvg = `<g transform="translate(158,236)"><path d="M-8,0 L8,0 L6,18 L-6,18 Z" fill="#ffffff" stroke="#78350f" stroke-width="1.4"/><rect x="-9" y="-3" width="18" height="4" rx="2" fill="#78350f"/><rect x="-7" y="6" width="14" height="6" fill="${ac}"/></g>`;
  else if (prop === 'book') propSvg = `<g transform="translate(158,234) rotate(-12)"><rect x="-11" y="0" width="22" height="26" rx="3" fill="${ac}" stroke="${acDark}" stroke-width="1.5"/><rect x="-7" y="4" width="14" height="5" rx="1.5" fill="#ffffff" opacity="0.85"/></g>`;
  else if (prop === 'boba') propSvg = `<g transform="translate(158,232)"><path d="M-7,2 L7,2 L5,20 L-5,20 Z" fill="#fde68a" stroke="#92400e" stroke-width="1.3"/><line x1="2" y1="-8" x2="0" y2="14" stroke="${ac}" stroke-width="2.8" stroke-linecap="round"/></g>`;
  else if (prop === 'wand') propSvg = `<g transform="translate(160,240) rotate(22)"><line x1="0" y1="14" x2="0" y2="-40" stroke="#fbbf24" stroke-width="3" stroke-linecap="round"/><polygon points="0,-52 4,-42 14,-42 6,-36 9,-26 0,-32 -9,-26 -6,-36 -14,-42 -4,-42" fill="#fde047" stroke="#d97706" stroke-width="1.3"/></g>`;
  else if (prop === 'gamepad') propSvg = `<g transform="translate(158,244) rotate(-10)"><rect x="-14" y="-7" width="28" height="14" rx="7" fill="#1e293b" stroke="#64748b" stroke-width="1.4"/><circle cx="-7" cy="0" r="2.1" fill="#38bdf8"/><circle cx="7" cy="0" r="1.9" fill="#f472b6"/></g>`;
  else if (prop === 'plushie') propSvg = `<g transform="translate(158,240)"><circle cx="0" cy="0" r="12" fill="#fff7ed" stroke="#d97706" stroke-width="1.3"/><circle cx="-4" cy="-1" r="1.5" fill="#1e293b"/><circle cx="4" cy="-1" r="1.5" fill="#1e293b"/></g>`;
  else if (prop === 'katana') propSvg = `<g transform="translate(160,246) rotate(18)"><rect x="-2.4" y="-66" width="4.8" height="62" rx="1.5" fill="#e2e8f0" stroke="#64748b" stroke-width="1.1"/><rect x="-7" y="-6" width="14" height="4" rx="2" fill="#fbbf24"/><rect x="-2.4" y="-2" width="4.8" height="18" rx="1.5" fill="#1e1b2e"/></g>`;

  const arms = buildVnArticulatedArmsSvg(mood, skin, skinShade, sleeveCol, ocDark, armMode, propSvg, outfit, ac);
  const armsInFront = ['shy', 'thinking', 'love', 'surprised', 'smug', 'pouting'].includes(mood);

  // 5. All 25 Tailored Feminine Hourglass Outfits (cx=140, shoulders 106..174, bust y=194, cinched waist 118..162 y=242, hips y=276)
  let outfitSvg = '';

  if (outfit === 'lace_goth') {
    // IMG 9 SIGNATURE: Kana Black Sweetheart Floral Lace Dress + Ruby Pendant + Belt!
    outfitSvg = `
      <!-- Sheer floral lace yoke & high lace collar -->
      <path d="M126,144 L154,144 L156,162 Q140,166 124,162 Z" fill="#17121e" stroke="#09070d" stroke-width="1.3"/>
      <path d="M107,162 Q140,152 173,162 L166,184 Q140,174 114,184 Z" fill="rgba(22,18,28,0.48)" stroke="#17121e" stroke-width="1.1"/>
      <!-- Delicate gold chain & ruby teardrop pendant -->
      <path d="M127,156 Q140,172 153,156" fill="none" stroke="#e5c88c" stroke-width="1.2"/>
      <path d="M140,168 C137,173 137,179 140,180 C143,179 143,173 140,168 Z" fill="#e11d48" stroke="#fda4af" stroke-width="0.7"/>
      <!-- Fitted sweetheart corset bodice with subtle bust shading -->
      <path d="M112,182 Q126,174 140,186 Q154,174 168,182 C169,204 163,224 160,244 L120,244 C117,224 111,204 112,182 Z"
            fill="#191620" stroke="#09070c" stroke-width="1.5"/>
      <path d="M118,204 Q129,213 139,205 M141,205 Q151,213 162,204" fill="none" stroke="#000000" stroke-width="1.8" opacity="0.45"/>
      <path d="M120,188 Q128,184 134,190" fill="none" stroke="#ffffff" stroke-width="1.2" opacity="0.16" stroke-linecap="round"/>
      <!-- Flared skater mini skirt -->
      <g class="rig-lower">
        <path d="M119,242 L161,242 C172,272 188,308 198,332 Q140,344 82,332 C92,308 108,272 119,242 Z"
              fill="#191620" stroke="#09070c" stroke-width="1.6"/>
        <path d="M128,248 L112,334 M152,248 L168,334" stroke="#09070c" stroke-width="1.3" opacity="0.65"/>
        <path d="M140,252 L144,336" stroke="#ffffff" stroke-width="1.2" opacity="0.1"/>
      </g>
      <!-- Waist belt & silver buckle -->
      <rect x="118" y="236" width="44" height="9" rx="2" fill="#121016" stroke="#000000" stroke-width="1"/>
      <rect x="135" y="235" width="10" height="11" rx="1.6" fill="none" stroke="#e4e4e7" stroke-width="1.7"/>
    `;
  } else if (outfit === 'idol_street') {
    // IMG 10 SIGNATURE: Black Ribbed Sleeveless Mock-Neck + Star Pendant + White Pleated Skirt w/ Straps!
    outfitSvg = `
      <!-- Sleeveless black ribbed turtleneck showing sleek bare shoulders -->
      <path d="M128,144 L152,144 L154,160 L166,166 C168,194 162,222 159,244 L121,244 C118,222 112,194 114,166 L126,160 Z"
            fill="#1e1e26" stroke="#0b0b10" stroke-width="1.5"/>
      <!-- Ribbing texture & bust shading -->
      <path d="M124,164 L124,240 M132,162 L132,240 M140,162 L140,240 M148,162 L148,240 M156,164 L156,240" stroke="#ffffff" stroke-width="0.7" opacity="0.1"/>
      <path d="M119,204 Q130,213 139,206 M141,206 Q150,213 161,204" fill="none" stroke="#000000" stroke-width="2" opacity="0.4"/>
      <!-- Gold double chain + star pendant -->
      <path d="M127,156 Q140,174 153,156 M129,158 Q140,184 151,158" fill="none" stroke="#fbbf24" stroke-width="1.15"/>
      <polygon points="140,174 142.2,179.5 148,179.5 143.3,183 145,188.5 140,185 135,188.5 136.7,183 132,179.5 137.8,179.5" fill="#fde047" stroke="#b45309" stroke-width="0.8"/>
      <!-- Crisp white pleated mini skirt + belt & harness straps -->
      <g class="rig-lower">
        <path d="M119,242 L161,242 L188,314 Q140,326 92,314 Z" fill="#f4f6fa" stroke="#94a3b8" stroke-width="1.5"/>
        <line x1="128" y1="246" x2="112" y2="316" stroke="#cbd5e1" stroke-width="1.4"/>
        <line x1="140" y1="246" x2="140" y2="320" stroke="#cbd5e1" stroke-width="1.4"/>
        <line x1="152" y1="246" x2="168" y2="316" stroke="#cbd5e1" stroke-width="1.4"/>
        <!-- Side black harness straps -->
        <path d="M119,248 L104,274 M161,248 L176,274" stroke="#18181b" stroke-width="3.6" stroke-linecap="round"/>
      </g>
      <rect x="118" y="237" width="44" height="8" rx="2" fill="#18181b"/>
      <rect x="135" y="236" width="10" height="10" rx="1.5" fill="none" stroke="#fbbf24" stroke-width="1.6"/>
    `;
  } else if (outfit === 'bomber_crop') {
    // IMG 1 SIGNATURE: Asuka Oversized Bomber Jacket + Sweetheart Black Crop Top + Dark Mini Skirt!
    outfitSvg = `
      <!-- Bare slender midriff & navel hint -->
      <path d="M120,218 L160,218 L158,248 L122,248 Z" fill="url(#${idPrefix}_skin)"/>
      <circle cx="140" cy="236" r="1.2" fill="${skinShade}" opacity="0.65"/>
      <!-- Sweetheart black crop top -->
      <path d="M116,178 Q128,172 140,184 Q152,172 164,178 L161,222 L119,222 Z" fill="#1e2028" stroke="#0c0d12" stroke-width="1.4"/>
      <path d="M122,202 Q132,210 140,204 Q148,210 158,202" fill="none" stroke="#000000" stroke-width="1.6" opacity="0.4"/>
      <!-- High-waisted dark pleated mini skirt -->
      <g class="rig-lower">
        <path d="M119,244 L161,244 L188,322 Q140,334 92,322 Z" fill="#232931" stroke="#10141a" stroke-width="1.5"/>
        <line x1="129" y1="246" x2="114" y2="324" stroke="#10141a" stroke-width="1.3"/>
        <line x1="140" y1="246" x2="140" y2="328" stroke="#10141a" stroke-width="1.3"/>
        <line x1="151" y1="246" x2="166" y2="324" stroke="#10141a" stroke-width="1.3"/>
      </g>
      <!-- Open Oversized Bomber Jacket Panels (uses oc color, default crimson red!) -->
      <path d="M104,160 L124,154 L120,256 L96,252 C94,218 96,184 104,160 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.6"/>
      <path d="M176,160 L156,154 L160,256 L184,252 C186,218 184,184 176,160 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.6"/>
      <path d="M119,154 L124,166 L116,170 M161,154 L156,166 L164,170" fill="none" stroke="#1c1917" stroke-width="3.2" stroke-linecap="round"/>
      <rect x="163" y="184" width="12" height="4" rx="1.5" fill="#fbbf24" opacity="0.9"/>
      <line x1="121" y1="164" x2="119" y2="254" stroke="#e2e8f0" stroke-width="1.3" stroke-dasharray="3 2"/>
      <line x1="159" y1="164" x2="161" y2="254" stroke="#e2e8f0" stroke-width="1.3" stroke-dasharray="3 2"/>
    `;
  } else if (outfit === 'denim_chic') {
    // IMG 7 SIGNATURE: Reze Off-Shoulder Open Denim Jacket + White Crop Cami + Pendant!
    outfitSvg = `
      <!-- Bare midriff & waist -->
      <path d="M119,220 L161,220 L159,258 L121,258 Z" fill="url(#${idPrefix}_skin)"/>
      <circle cx="140" cy="240" r="1.2" fill="${skinShade}" opacity="0.6"/>
      <!-- Spaghetti straps & crisp white crop cami -->
      <line x1="120" y1="156" x2="118" y2="178" stroke="#ffffff" stroke-width="2.2"/>
      <line x1="160" y1="156" x2="162" y2="178" stroke="#ffffff" stroke-width="2.2"/>
      <path d="M115,176 Q140,180 165,176 L161,226 Q140,230 119,226 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.4"/>
      <path d="M122,202 Q132,209 140,203 Q148,209 158,202" fill="none" stroke="#cbd5e1" stroke-width="1.4"/>
      <!-- Silver pendant necklace -->
      <path d="M128,150 Q140,168 152,150" fill="none" stroke="#94a3b8" stroke-width="1.1"/>
      <polygon points="140,165 138,171 142,171" fill="#e2e8f0" stroke="#64748b" stroke-width="0.7"/>
      <!-- Slipped off-shoulder open denim jacket panels -->
      <path d="M100,174 L117,172 L114,254 L94,248 Z" fill="#7ca0c4" stroke="#47607a" stroke-width="1.5"/>
      <path d="M180,174 L163,172 L166,254 L186,248 Z" fill="#7ca0c4" stroke="#47607a" stroke-width="1.5"/>
      <line x1="106" y1="184" x2="104" y2="244" stroke="#5b7a99" stroke-width="1.1" stroke-dasharray="3 2"/>
      <line x1="174" y1="184" x2="176" y2="244" stroke="#5b7a99" stroke-width="1.1" stroke-dasharray="3 2"/>
    `;
  } else if (outfit === 'offshoulder_knit') {
    // IMG 5 SIGNATURE: Rei Off-Shoulder Cobalt Knit Sweater + Sheer Black Floral Lace Turtleneck + Ribbed Midi Skirt!
    outfitSvg = `
      <!-- Sheer black floral lace turtleneck under-layer -->
      <path d="M127,140 L153,140 L156,162 L168,172 L164,192 L116,192 L112,172 L124,162 Z" fill="rgba(20,18,28,0.58)" stroke="#181522" stroke-width="1.2"/>
      <path d="M127,140 L153,140 L154,158 L126,158 Z" fill="${ocDark}" stroke="#181522" stroke-width="1.2"/>
      <circle cx="132" cy="174" r="4" fill="#181522" opacity="0.45"/><circle cx="149" cy="172" r="3.5" fill="#181522" opacity="0.45"/>
      <!-- Slouchy off-shoulder ribbed crop sweater -->
      <path d="M100,174 Q140,192 180,174 L174,244 Q140,252 106,244 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.6"/>
      <path d="M106,184 Q140,198 174,184" fill="none" stroke="${ocDark}" stroke-width="1.5" opacity="0.5"/>
      <path d="M108,236 Q140,244 172,236" fill="none" stroke="${ocDark}" stroke-width="2.2" opacity="0.65"/>
      <!-- Sculpted ribbed midi bodycon skirt -->
      <g class="rig-lower">
        <path d="M117,244 L163,244 C178,278 182,316 172,388 L166,434 Q140,444 114,434 L108,388 C98,316 102,278 117,244 Z"
              fill="${ocLight}" stroke="${ocDark}" stroke-width="1.6"/>
        <path d="M124,248 C118,312 118,376 122,434 M134,248 C132,312 132,376 134,436 M146,248 C148,312 148,376 146,436 M156,248 C162,312 162,376 158,434"
              fill="none" stroke="${ocDark}" stroke-width="0.9" opacity="0.35"/>
      </g>
    `;
  } else if (outfit === 'plaid_slit') {
    // IMG 8 SIGNATURE: Reze Choker + Tucked Graphic Black Tee + Burgundy Plaid Asymmetric High-Slit Skirt!
    outfitSvg = `
      <!-- Sleek black choker -->
      <rect x="129" y="139" width="22" height="6" rx="2" fill="#141218"/>
      <!-- Tucked black graphic tee -->
      <path d="M106,162 Q140,154 174,162 L166,244 L114,244 Z" fill="#18181f" stroke="#09090d" stroke-width="1.5"/>
      <rect x="126" y="184" width="28" height="18" rx="1.5" fill="#7f1d1d" stroke="#f8fafc" stroke-width="0.9" opacity="0.9"/>
      <line x1="130" y1="194" x2="150" y2="191" stroke="#fecdd3" stroke-width="1.2"/>
      <!-- Asymmetric Burgundy Plaid High-Slit Midi Skirt showing sculpted right leg! -->
      <g class="rig-lower">
        <path d="M116,240 L164,240 C176,266 180,290 180,312 L148,316 L132,424 Q112,428 96,418 C98,354 102,292 116,240 Z"
              fill="${oc === '#1e1b2e' ? '#7a1f32' : oc}" stroke="#2b0912" stroke-width="1.6"/>
        <!-- Crisp plaid tartan pattern lines -->
        <path d="M108,266 L174,262 M104,288 L178,284 M102,312 L152,308 M100,340 L142,336 M98,370 L138,366 M97,400 L134,396"
              stroke="#1f080d" stroke-width="1.2" opacity="0.55"/>
        <path d="M124,242 L114,420 M142,242 L134,390 M158,242 L164,312"
              stroke="#1f080d" stroke-width="1.2" opacity="0.55"/>
      </g>
    `;
  } else if (outfit === 'boho_chiffon') {
    // IMG 2 SIGNATURE: White Sweetheart Tiered Ruffle Maxi Dress + Black Belt + Sheer Burgundy Chiffon Cardigan!
    outfitSvg = `
      <!-- White spaghetti straps & sweetheart bodice -->
      <line x1="120" y1="154" x2="118" y2="174" stroke="#ffffff" stroke-width="2"/>
      <line x1="160" y1="154" x2="162" y2="174" stroke="#ffffff" stroke-width="2"/>
      <path d="M114,174 L166,174 L160,242 L120,242 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.4"/>
      <path d="M120,202 Q130,210 140,204 Q150,210 160,202" fill="none" stroke="#cbd5e1" stroke-width="1.5"/>
      <!-- Tiered ruffle white maxi skirt -->
      <g class="rig-lower">
        <path d="M119,242 L161,242 L202,462 Q140,482 78,462 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
        <path d="M104,300 Q140,316 176,300 M94,354 Q140,372 186,354 M86,408 Q140,428 194,408"
              fill="none" stroke="#cbd5e1" stroke-width="1.6"/>
      </g>
      <!-- Black buckled waist belt -->
      <rect x="118" y="236" width="44" height="9" rx="2" fill="#18181b"/>
      <rect x="135" y="235" width="10" height="11" rx="1.6" fill="none" stroke="#e4e4e7" stroke-width="1.6"/>
      <!-- Flowing sheer chiffon cardigan panels -->
      <path d="M104,162 L124,160 L114,352 L74,336 C82,276 92,216 104,162 Z" fill="${ac}" fill-opacity="0.56" stroke="${acDark}" stroke-width="1.3"/>
      <path d="M176,162 L156,160 L166,352 L206,336 C198,276 188,216 176,162 Z" fill="${ac}" fill-opacity="0.56" stroke="${acDark}" stroke-width="1.3"/>
    `;
  } else if (outfit === 'evening_dress') {
    outfitSvg = `
      <path d="M112,174 Q126,166 140,178 Q154,166 168,174 L160,242 L120,242 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.6"/>
      <path d="M120,204 Q130,212 140,205 Q150,212 160,204" fill="none" stroke="${ocDark}" stroke-width="1.6" opacity="0.5"/>
      <g class="rig-lower">
        <path d="M120,240 L160,240 L192,456 Q164,470 148,460 L142,350 L126,462 Q100,468 88,452 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.7"/>
      </g>
      <path d="M118,238 Q140,246 162,238" fill="none" stroke="#fde047" stroke-width="3.2"/>
      <path d="M124,152 Q140,166 156,152" fill="none" stroke="#fde047" stroke-width="1.5"/>
      <circle cx="140" cy="164" r="3.4" fill="${ac}"/>
    `;
  } else if (outfit === 'office') {
    outfitSvg = `
      <path d="M107,160 L173,160 L161,244 L119,244 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.4"/>
      <path d="M126,160 L140,188 L154,160" fill="none" stroke="#94a3b8" stroke-width="1.5"/>
      <polygon points="137,184 143,184 142,226 140,232 138,226" fill="${ac}"/>
      <g class="rig-lower">
        <path d="M118,240 L162,240 C175,274 176,312 170,350 Q140,358 110,350 C104,312 105,274 118,240 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.6"/>
        <rect x="117" y="238" width="46" height="7" rx="2" fill="#18181b"/>
        <rect x="135" y="237" width="10" height="9" rx="1.5" fill="#fbbf24"/>
      </g>
    `;
  } else if (outfit === 'leather_jacket') {
    outfitSvg = `
      <path d="M104,160 L176,160 L166,248 L114,248 Z" fill="#18181b" stroke="#09090b" stroke-width="1.7"/>
      <path d="M122,164 L158,164 L154,242 L126,242 Z" fill="${ac}"/>
      <line x1="122" y1="160" x2="126" y2="248" stroke="#a1a1aa" stroke-width="1.8" stroke-dasharray="3 2"/>
      <line x1="158" y1="160" x2="154" y2="248" stroke="#a1a1aa" stroke-width="1.8" stroke-dasharray="3 2"/>
      <rect x="112" y="244" width="56" height="8" rx="2" fill="#27272a"/>
      <rect x="134" y="243" width="12" height="10" rx="1.8" fill="#e4e4e7"/>
    `;
  } else if (outfit === 'kimono_modern' || outfit === 'yukata') {
    const isMod = outfit === 'kimono_modern';
    outfitSvg = `
      <g class="rig-lower">
        <path d="M106,160 L174,160 L186,${isMod ? 344 : 464} Q140,${isMod ? 358 : 478} 94,${isMod ? 344 : 464} Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.7"/>
        <path d="M116,160 L152,226" stroke="#ffffff" stroke-width="5.2"/>
        <path d="M164,160 L132,222" stroke="${acLight}" stroke-width="5.2"/>
        <rect x="110" y="224" width="60" height="28" rx="4" fill="${ac}" stroke="${acDark}" stroke-width="1.5"/>
        <rect x="110" y="235" width="60" height="5.5" fill="#ffffff" opacity="0.78"/>
        <circle cx="120" cy="296" r="6" fill="${acLight}" opacity="0.78"/>
        <circle cx="160" cy="316" r="5" fill="${acLight}" opacity="0.78"/>
      </g>
    `;
  } else if (outfit === 'sailor') {
    outfitSvg = `
      <path d="M107,160 L173,160 L161,242 L119,242 Z" fill="#ffffff" stroke="${ocDark}" stroke-width="1.5"/>
      <path d="M105,160 L140,198 L175,160 L162,155 L140,178 L118,155 Z" fill="${oc}"/>
      <path d="M111,162 L140,190 L169,162" fill="none" stroke="#ffffff" stroke-width="1.8"/>
      <path d="M130,188 L140,181 L150,188 L146,208 L140,198 L134,208 Z" fill="${ac}"/>
      <g class="rig-lower">
        <path d="M118,238 L162,238 L188,324 Q140,336 92,324 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.7"/>
        <line x1="128" y1="240" x2="114" y2="326" stroke="${ocDark}" stroke-width="1.3" opacity="0.65"/>
        <line x1="140" y1="240" x2="140" y2="330" stroke="${ocDark}" stroke-width="1.3" opacity="0.65"/>
        <line x1="152" y1="240" x2="166" y2="326" stroke="${ocDark}" stroke-width="1.3" opacity="0.65"/>
        <path d="M96,316 Q140,326 184,316" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.85"/>
      </g>
    `;
  } else if (outfit === 'blazer') {
    outfitSvg = `
      <path d="M105,160 L175,160 L163,246 L117,246 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.6"/>
      <polygon points="124,160 156,160 140,208" fill="#ffffff"/>
      <polygon points="136,172 144,172 143,214 140,220 137,214" fill="${ac}"/>
      <g class="rig-lower">
        <path d="M118,242 L162,242 L186,322 Q140,332 94,322 Z" fill="${ac}" stroke="${acDark}" stroke-width="1.6"/>
        <path d="M102,286 L178,286 M98,306 L182,306" stroke="#ffffff" stroke-width="1.2" opacity="0.45"/>
      </g>
    `;
  } else if (outfit === 'hoodie') {
    outfitSvg = `
      <path d="M102,160 Q140,152 178,160 L180,268 Q140,276 100,268 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.7"/>
      <path d="M118,160 Q140,180 162,160" fill="${ocLight}" stroke="${ocDark}" stroke-width="1.3"/>
      <line x1="130" y1="172" x2="128" y2="206" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
      <line x1="150" y1="172" x2="152" y2="206" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M108,266 L172,266 L178,308 L144,308 L140,290 L136,308 L102,308 Z" fill="#1e293b" stroke="#0f172a" stroke-width="1.4"/>
      <rect x="102" y="258" width="76" height="8" rx="4" fill="${ac}"/>
    `;
  } else if (outfit === 'gothic') {
    outfitSvg = `
      <path d="M108,162 L172,162 L161,242 L119,242 Z" fill="${oc}" stroke="#09090b" stroke-width="1.7"/>
      <path d="M128,176 L152,176 L148,238 L132,238 Z" fill="${ac}" opacity="0.28"/>
      <path d="M132,186 L148,198 M148,186 L132,198 M132,206 L148,218 M148,206 L132,218" stroke="${ac}" stroke-width="1.7"/>
      <g class="rig-lower">
        <path d="M118,240 L162,240 L198,348 Q140,362 82,348 Z" fill="${oc}" stroke="#09090b" stroke-width="1.7"/>
        <path d="M88,334 Q140,348 192,334" fill="none" stroke="${ac}" stroke-width="2.8"/>
        <path d="M84,348 Q98,356 112,348 Q126,356 140,348 Q154,356 168,348 Q182,356 196,348" fill="none" stroke="#f8fafc" stroke-width="2.4"/>
      </g>
    `;
  } else if (outfit === 'maid') {
    outfitSvg = `
      <path d="M108,162 L172,162 L161,242 L119,242 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.6"/>
      <g class="rig-lower">
        <path d="M118,240 L162,240 L194,340 Q140,352 86,340 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.7"/>
        <path d="M124,174 L156,174 L158,240 L122,240 Z" fill="#ffffff"/>
        <path d="M120,240 L160,240 L176,328 Q140,336 104,328 Z" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.2"/>
        <circle cx="140" cy="186" r="4.5" fill="${ac}"/>
      </g>
    `;
  } else if (outfit === 'cyber') {
    outfitSvg = `
      <path d="M106,160 L174,160 L163,248 L117,248 Z" fill="${oc}" stroke="${ac}" stroke-width="1.6"/>
      <path d="M118,164 L140,198 L162,164" fill="none" stroke="${ac}" stroke-width="2.4"/>
      <line x1="140" y1="198" x2="140" y2="246" stroke="${ac}" stroke-width="1.9"/>
      <path d="M112,248 L168,248 L176,304 L144,304 L140,286 L136,304 L104,304 Z" fill="#0f172a" stroke="${ac}" stroke-width="1.5"/>
    `;
  } else if (outfit === 'mage') {
    outfitSvg = `
      <g class="rig-lower">
        <path d="M104,160 L176,160 L196,360 Q140,372 84,360 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.7"/>
        <path d="M100,164 Q140,206 180,164 L188,198 Q140,224 92,198 Z" fill="${ocDark}" stroke="${ac}" stroke-width="1.4"/>
        <polygon points="140,184 143,191 150,191 144,195 146,202 140,198 134,202 136,195 130,191 137,191" fill="#fbbf24"/>
        <path d="M90,348 Q140,360 190,348" fill="none" stroke="${ac}" stroke-width="2.8"/>
      </g>
    `;
  } else if (outfit === 'sundress') {
    outfitSvg = `
      <line x1="120" y1="156" x2="118" y2="180" stroke="${ocDark}" stroke-width="2.8"/>
      <line x1="160" y1="156" x2="162" y2="180" stroke="${ocDark}" stroke-width="2.8"/>
      <g class="rig-lower">
        <path d="M114,180 Q140,190 166,180 L192,344 Q140,358 88,344 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.6"/>
        <path d="M118,238 Q140,246 162,238" fill="none" stroke="${ac}" stroke-width="4.5"/>
        <path d="M92,334 Q140,346 188,334" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.85"/>
      </g>
    `;
  } else if (outfit === 'trench') {
    outfitSvg = `
      <g class="rig-lower">
        <path d="M106,160 L174,160 L188,372 Q140,382 92,372 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.7"/>
        <path d="M110,160 Q140,188 170,160 L164,186 Q140,196 116,186 Z" fill="${ac}" stroke="${acDark}" stroke-width="1.3"/>
        <rect x="148" y="180" width="12" height="44" rx="4" fill="${ac}" stroke="${acDark}" stroke-width="1.2"/>
        <rect x="114" y="236" width="52" height="8" rx="3" fill="${ocDark}"/>
        <rect x="135" y="235" width="10" height="10" rx="2" fill="#fbbf24"/>
      </g>
    `;
  } else if (outfit === 'streetwear' || outfit === 'pajama' || outfit === 'sporty') {
    outfitSvg = `
      <path d="M106,160 L174,160 L166,258 L114,258 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.6"/>
      ${outfit === 'streetwear'
        ? `<rect x="124" y="162" width="32" height="94" fill="#ffffff"/><text x="140" y="210" font-size="11" font-weight="900" text-anchor="middle" fill="${ac}">YKS</text>`
        : (outfit === 'sporty'
          ? `<line x1="140" y1="160" x2="140" y2="258" stroke="#ffffff" stroke-width="2.4"/><path d="M112,256 L168,256 L174,306 L144,306 L140,288 L136,306 L106,306 Z" fill="${ocDark}"/>`
          : `<path d="M120,160 L140,180 L160,160" fill="#ffffff" stroke="${ocDark}" stroke-width="1.2"/><circle cx="140" cy="200" r="2.5" fill="#ffffff"/><circle cx="140" cy="224" r="2.5" fill="#ffffff"/>`)
      }
    `;
  } else {
    // cardigan
    outfitSvg = `
      <path d="M106,160 L174,160 L164,246 L116,246 Z" fill="${oc}" stroke="${ocDark}" stroke-width="1.6"/>
      <polygon points="124,160 156,160 140,246" fill="#fff7f9"/>
      <g class="rig-lower">
        <path d="M118,242 L162,242 L184,328 Q140,336 96,328 Z" fill="${ocDark}" stroke="#0f172a" stroke-width="1.6"/>
        <path d="M118,242 L162,242" stroke="${ac}" stroke-width="4"/>
      </g>
    `;
  }

  // 6. Studio Anime Face (cx=140, y=36..130)
  const eyesSvg = buildStudioAnimeEyesSvg(idPrefix, mood, eyeStyle, ec, ecDark, ecLight, false);

  let browsSvg = '';
  if (mood === 'focus' || mood === 'angry' || mood === 'pouting') {
    browsSvg = `<path d="M108,73 L129,78" stroke="${hcDark}" stroke-width="1.8" stroke-linecap="round"/><path d="M172,73 L151,78" stroke="${hcDark}" stroke-width="1.8" stroke-linecap="round"/>`;
  } else if (mood === 'shy' || mood === 'sad' || mood === 'affectionate') {
    browsSvg = `<path d="M109,77 Q119,72 129,75" fill="none" stroke="${hcDark}" stroke-width="1.7" stroke-linecap="round"/><path d="M151,75 Q161,72 171,77" fill="none" stroke="${hcDark}" stroke-width="1.7" stroke-linecap="round"/>`;
  } else if (mood === 'smug' || mood === 'playful') {
    browsSvg = `<path d="M109,75 Q119,72 129,76" fill="none" stroke="${hcDark}" stroke-width="1.8" stroke-linecap="round"/><path d="M151,72 Q161,68 171,73" fill="none" stroke="${hcDark}" stroke-width="1.8" stroke-linecap="round"/>`;
  } else {
    browsSvg = `<path d="M109,74 Q119,70 129,74" fill="none" stroke="${hcDark}" stroke-width="1.6" stroke-linecap="round"/><path d="M151,74 Q161,70 171,74" fill="none" stroke="${hcDark}" stroke-width="1.6" stroke-linecap="round"/>`;
  }

  // Delicate anime tinted lips
  let mouthSvg = '';
  if (mood === 'happy' || mood === 'excited' || mood === 'love' || mood === 'laughing') {
    mouthSvg = `
      <path d="M132,111 Q140,${mood === 'laughing' ? 122 : 119} 148,111 Q140,113 132,111 Z" fill="#e5628e" stroke="#61253a" stroke-width="1.2"/>
      <path d="M135,112 Q140,113.5 145,112" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round"/>
    `;
  } else if (mood === 'playful') {
    mouthSvg = `<path d="M133,111 Q140,116 147,111" fill="none" stroke="#61253a" stroke-width="1.6" stroke-linecap="round"/><path d="M138,114 Q141,120 144,114 Z" fill="#ff74a4" stroke="#61253a" stroke-width="1"/>`;
  } else if (mood === 'surprised' || mood === 'sleepy') {
    mouthSvg = `<ellipse cx="140" cy="114" rx="3.4" ry="4.2" fill="#e5628e" stroke="#61253a" stroke-width="1.15"/>`;
  } else if (mood === 'angry' || mood === 'sad' || mood === 'pouting') {
    mouthSvg = `<path d="M135,115 Q140,111 145,115" fill="none" stroke="#61253a" stroke-width="1.6" stroke-linecap="round"/>`;
  } else if (mood === 'smug') {
    mouthSvg = `<path d="M133,113 Q140,116 148,109.5" fill="none" stroke="#b8446c" stroke-width="1.9" stroke-linecap="round"/>`;
  } else {
    mouthSvg = `
      <path d="M134,112 Q140,115.5 146,112" fill="none" stroke="#b8446c" stroke-width="1.8" stroke-linecap="round"/>
      <ellipse cx="140" cy="114.2" rx="3.2" ry="1.1" fill="#f9a8c4" opacity="0.72"/>
    `;
  }

  // Eyewear & Earrings
  let eyewearSvg = '';
  if (eyewear === 'round') {
    eyewearSvg = `<circle cx="120" cy="91" r="12.5" fill="rgba(255,255,255,0.12)" stroke="${ink}" stroke-width="1.6"/><circle cx="160" cy="91" r="12.5" fill="rgba(255,255,255,0.12)" stroke="${ink}" stroke-width="1.6"/><line x1="132.5" y1="91" x2="147.5" y2="91" stroke="${ink}" stroke-width="1.6"/>`;
  } else if (eyewear === 'cat_glasses') {
    eyewearSvg = `<path d="M105,86 L133,88 L130,99 Q118,102 108,97 Z" fill="rgba(15,23,42,0.82)" stroke="${ac}" stroke-width="1.5"/><path d="M175,86 L147,88 L150,99 Q162,102 172,97 Z" fill="rgba(15,23,42,0.82)" stroke="${ac}" stroke-width="1.5"/><line x1="133" y1="90" x2="147" y2="90" stroke="${ac}" stroke-width="1.6"/>`;
  } else if (eyewear === 'bandaid') {
    eyewearSvg = `<rect x="132" y="99" width="16" height="5.2" rx="2.2" fill="#fde68a" stroke="#d97706" stroke-width="0.9"/>`;
  } else if (eyewear === 'blush_stickers') {
    eyewearSvg = `<polygon points="111,103 113,106 116,106 114,108 115,111 111,109 107,111 108,108 106,106 109,106" fill="#fbbf24"/><polygon points="169,103 171,106 174,106 172,108 173,111 169,109 165,111 166,108 164,106 167,106" fill="#fbbf24"/>`;
  }

  // Head Accessories (including Img 3/6 Head Sunglasses, Img 10 Headband, Img 3/4 Earrings, Img 8/9 Choker!)
  let accSvg = '';
  let neckAccSvg = '';
  if (accessory === 'head_sunglasses') {
    // Img 3 & 6 iconic sunglasses pushed up on hair!
    accSvg = `
      <g transform="translate(140,42) rotate(-3)">
        <ellipse cx="-16" cy="0" rx="13" ry="9.5" fill="rgba(15,23,42,0.78)" stroke="${ac}" stroke-width="2"/>
        <ellipse cx="16" cy="0" rx="13" ry="9.5" fill="rgba(15,23,42,0.78)" stroke="${ac}" stroke-width="2"/>
        <path d="M-3,-1 Q0,-4 3,-1" fill="none" stroke="${ac}" stroke-width="2"/>
        <path d="M-22,-4 Q-16,-7 -10,-3 M10,-4 Q16,-7 22,-3" fill="none" stroke="#ffffff" stroke-width="1.4" opacity="0.55" stroke-linecap="round"/>
      </g>
    `;
  } else if (accessory === 'headband') {
    // Img 10 Idol Hairband!
    accSvg = `<path d="M104,54 Q140,26 176,54" fill="none" stroke="${ac}" stroke-width="5.5" stroke-linecap="round"/>`;
  } else if (accessory === 'earrings') {
    // Img 3 & 4 Stylish Hoop Earrings!
    accSvg = `
      <circle cx="101" cy="112" r="7.5" fill="none" stroke="#fde047" stroke-width="2"/>
      <circle cx="179" cy="112" r="7.5" fill="none" stroke="#fde047" stroke-width="2"/>
    `;
  } else if (accessory === 'choker') {
    neckAccSvg = `
      <rect x="129" y="139" width="22" height="6" rx="2" fill="#18141e"/>
      <circle cx="140" cy="142" r="2.8" fill="${ac}" stroke="#fde047" stroke-width="0.8"/>
    `;
  } else if (accessory === 'cat') {
    accSvg = `<polygon points="104,50 96,18 122,36" fill="${hc}" stroke="${hcDark}" stroke-width="1.6"/><polygon points="106,44 101,26 116,38" fill="#ffb3c6"/><polygon points="176,50 184,18 158,36" fill="${hc}" stroke="${hcDark}" stroke-width="1.6"/><polygon points="174,44 179,26 164,38" fill="#ffb3c6"/>`;
  } else if (accessory === 'fox') {
    accSvg = `<polygon points="102,52 88,10 124,34" fill="${hc}" stroke="${hcDark}" stroke-width="1.6"/><polygon points="104,46 96,22 118,36" fill="#ffffff"/><polygon points="178,52 192,10 156,34" fill="${hc}" stroke="${hcDark}" stroke-width="1.6"/><polygon points="176,46 184,22 162,36" fill="#ffffff"/>`;
  } else if (accessory === 'bunny') {
    accSvg = `<ellipse cx="116" cy="16" rx="8" ry="23" transform="rotate(-12 116 16)" fill="#ffffff" stroke="${hcDark}" stroke-width="1.5"/><ellipse cx="116" cy="17" rx="3.8" ry="14" transform="rotate(-12 116 17)" fill="#ffb3c6"/><ellipse cx="164" cy="16" rx="8" ry="23" transform="rotate(12 164 16)" fill="#ffffff" stroke="${hcDark}" stroke-width="1.5"/><ellipse cx="164" cy="17" rx="3.8" ry="14" transform="rotate(12 164 17)" fill="#ffb3c6"/>`;
  } else if (accessory === 'headphones') {
    accSvg = `<path d="M98,82 C96,22 184,22 182,82" fill="none" stroke="#262436" stroke-width="5.5"/><rect x="90" y="74" width="12" height="26" rx="6" fill="${ac}" stroke="#262436" stroke-width="1.6"/><rect x="178" y="74" width="12" height="26" rx="6" fill="${ac}" stroke="#262436" stroke-width="1.6"/>`;
  } else if (accessory === 'sakura') {
    accSvg = `<g transform="translate(170,54)"><circle cx="0" cy="-5" r="4.6" fill="#ffb3d1"/><circle cx="5" cy="-1.5" r="4.6" fill="#ffb3d1"/><circle cx="3" cy="5" r="4.6" fill="#ffb3d1"/><circle cx="-3" cy="5" r="4.6" fill="#ffb3d1"/><circle cx="-5" cy="-1.5" r="4.6" fill="#ffb3d1"/><circle cx="0" cy="0" r="2.6" fill="#fde047"/></g>`;
  } else if (accessory === 'star') {
    accSvg = `<polygon points="170,38 173,46 182,46 175,51 177,59 170,54 163,59 165,51 158,46 167,46" fill="#fbbf24" stroke="#b45309" stroke-width="1.2"/>`;
  } else if (accessory === 'ribbon') {
    accSvg = `<g transform="translate(168,46) rotate(18)"><ellipse cx="-10" cy="0" rx="10" ry="6" fill="${ac}" stroke="${acDark}" stroke-width="1.1"/><ellipse cx="10" cy="0" rx="10" ry="6" fill="${ac}" stroke="${acDark}" stroke-width="1.1"/><circle cx="0" cy="0" r="3.8" fill="${acLight}"/></g>`;
  } else if (accessory === 'beret') {
    accSvg = `<g transform="translate(144,32) rotate(10)"><ellipse cx="0" cy="3" rx="40" ry="13.5" fill="${ac}" stroke="${acDark}" stroke-width="1.6"/><path d="M0,-10 L3,-16" stroke="${acDark}" stroke-width="2.8" stroke-linecap="round"/></g>`;
  } else if (accessory === 'halo') {
    accSvg = `<ellipse cx="140" cy="12" rx="28" ry="6" fill="none" stroke="#fde047" stroke-width="3.6" class="chibi-halo"/>`;
  } else if (accessory === 'horns') {
    accSvg = `<path d="M114,40 C106,28 108,16 119,20 C117,28 120,34 123,38 Z" fill="#2d1b36" stroke="${ac}" stroke-width="1.4"/><path d="M166,40 C174,28 172,16 161,20 C163,28 160,34 157,38 Z" fill="#2d1b36" stroke="${ac}" stroke-width="1.4"/>`;
  } else if (accessory === 'witchhat') {
    accSvg = `<g transform="translate(140,34)"><ellipse cx="0" cy="4" rx="52" ry="10" fill="${ocDark}" stroke="#0f172a" stroke-width="1.6"/><path d="M-28,3 L-4,-38 L28,3 Z" fill="${oc}" stroke="#0f172a" stroke-width="1.6"/><path d="M-24,0 Q0,6 24,0" fill="none" stroke="${ac}" stroke-width="3.8"/></g>`;
  } else if (accessory === 'crown') {
    accSvg = `<g transform="translate(140,24)"><polygon points="-16,10 -19,-6 -8,2 0,-10 8,2 19,-6 16,10" fill="#fbbf24" stroke="#b45309" stroke-width="1.4"/><circle cx="0" cy="3" r="2.4" fill="${ac}"/></g>`;
  }

  const fxMap = {
    happy: '<text x="206" y="58" font-size="24" class="chibi-fx">💖</text>',
    love: '<text x="206" y="54" font-size="24" class="chibi-fx">💖</text><text x="48" y="68" font-size="20" class="chibi-fx">💘</text>',
    affectionate: '<text x="204" y="56" font-size="24" class="chibi-fx">💞</text><text x="50" y="72" font-size="19" class="chibi-fx">🌸</text>',
    playful: '<text x="206" y="54" font-size="22" class="chibi-fx">😜</text>',
    laughing: '<text x="206" y="52" font-size="24" class="chibi-fx">😆</text>',
    surprised: '<text x="208" y="52" font-size="26" font-weight="900" fill="var(--accent)" class="chibi-fx">❗</text>',
    pouting: '<text x="206" y="56" font-size="22" class="chibi-fx">💨</text>',
    shy: '<text x="206" y="58" font-size="22" class="chibi-fx">💕</text>',
    excited: '<text x="206" y="50" font-size="24" class="chibi-fx">✨</text><text x="48" y="66" font-size="20" class="chibi-fx">⭐</text>',
    focus: '<text x="208" y="56" font-size="22" class="chibi-fx">🔥</text>',
    sleepy: '<text x="200" y="56" font-size="20" font-weight="800" fill="var(--accent)" class="chibi-fx">zZz</text>',
    thinking: '<text x="206" y="52" font-size="22" class="chibi-fx">💭</text>',
    smug: '<text x="208" y="54" font-size="21" class="chibi-fx">✨</text>',
    angry: '<text x="204" y="54" font-size="24" class="chibi-fx">💢</text>',
    sad: '<text x="206" y="58" font-size="22" class="chibi-fx">💧</text>'
  };

  const strongBlush = ['shy', 'love', 'affectionate', 'pouting', 'happy', 'laughing'].includes(mood);
  const blushOpacity = ['shy', 'love', 'affectionate'].includes(mood) ? 0.78 : (strongBlush ? 0.56 : 0.34);
  const blushLines = strongBlush
    ? `<g stroke="#ff5c93" stroke-width="1" opacity="0.52" stroke-linecap="round">
         <line x1="108" y1="101" x2="106" y2="105"/><line x1="113" y1="101" x2="111" y2="105"/><line x1="118" y1="101" x2="116" y2="105"/>
         <line x1="162" y1="101" x2="160" y2="105"/><line x1="167" y1="101" x2="165" y2="105"/><line x1="172" y1="101" x2="170" y2="105"/>
       </g>`
    : '';

  // Cheek-framing locks sculpted for modern anime appeal!
  const sideLocks = hs === 'hime'
    ? `<rect x="96" y="76" width="11" height="68" rx="3" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.2"/><rect x="173" y="76" width="11" height="68" rx="3" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.2"/>`
    : (hs === 'sleek_bob'
      ? `<path d="M97,74 C90,104 94,126 112,140 C106,122 104,104 106,82 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.2"/>
         <path d="M183,74 C190,104 186,126 168,140 C174,122 176,104 174,82 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.2"/>`
      : `<path d="M98,74 C90,110 95,142 108,162 C108,140 105,112 107,84 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.2"/>
         <path d="M182,74 C190,110 185,142 172,162 C172,140 175,112 173,84 Z" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.2"/>`);

  const viewBox = mode === 'portrait' ? '64 12 152 152' : '0 0 280 560';

  return `
  <svg viewBox="${viewBox}" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="${idPrefix}_hg" x1="0" y1="0" x2="0.15" y2="1">
        <stop offset="0%" stop-color="${hcLight}"/>
        <stop offset="42%" stop-color="${hc}"/>
        <stop offset="85%" stop-color="${hcMid}"/>
        <stop offset="100%" stop-color="${hcDark}"/>
      </linearGradient>
      <linearGradient id="${idPrefix}_eg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${ecDark}"/>
        <stop offset="52%" stop-color="${ec}"/>
        <stop offset="100%" stop-color="${ecLight}"/>
      </linearGradient>
      <linearGradient id="${idPrefix}_skin" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${skin.top}"/>
        <stop offset="100%" stop-color="${skin.bottom}"/>
      </linearGradient>
      <radialGradient id="${idPrefix}_blush" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#ff6b9d" stop-opacity="0.9"/>
        <stop offset="100%" stop-color="#ff6b9d" stop-opacity="0"/>
      </radialGradient>
    </defs>

    ${mode === 'full' ? `<ellipse class="chibi-shadow" cx="140" cy="542" rx="56" ry="8" fill="rgba(0,0,0,0.16)"/>` : ''}

    <g class="rig-root">
      ${backAccSvg}
      <g class="rig-hair-back">${backHair}</g>

      ${mode === 'full' ? legsSvg : ''}
      ${mode === 'full' && !armsInFront ? arms.left + arms.right : ''}

      <g class="rig-torso">
        <!-- Graceful Neck, Chin Cast Shadow & Delicate Clavicles -->
        <path d="M132,122 L148,122 L151,158 Q140,165 129,158 Z" fill="${skin.neck}"/>
        <path d="M132,122 L148,122 L145,137 Q140,141 135,137 Z" fill="${skinShade}" opacity="0.58"/>
        <!-- Feminine Shoulders & Upper Chest Skin Base -->
        <path d="M107,162 Q122,152 140,152 Q158,152 173,162 L166,194 L114,194 Z" fill="url(#${idPrefix}_skin)" stroke="${skin.stroke}" stroke-width="1.1"/>
        <!-- Delicate Collarbone / Clavicle Highlights -->
        <path d="M119,165 Q129,169 136,166 M161,165 Q151,169 144,166" fill="none" stroke="${skinShade}" stroke-width="1.25" stroke-linecap="round" opacity="0.7"/>
        ${neckAccSvg}
        ${outfitSvg}
      </g>

      ${mode === 'full' && armsInFront ? arms.left + arms.right : ''}

      <g class="rig-head-parallax">
        <g class="rig-head">
          <!-- Delicate Anime Ears -->
          <path d="M102,88 C97,90 97,104 103,106" fill="${skin.bottom}" stroke="${skin.stroke}" stroke-width="1.15"/>
          <path d="M178,88 C183,90 183,104 177,106" fill="${skin.bottom}" stroke="${skin.stroke}" stroke-width="1.15"/>

          <!-- Refined Sculpted V-Chin Modern Anime Face -->
          <path d="M102,78 C102,47 119,35 140,35 C161,35 178,47 178,78 C178,103 161,123 140,128 C119,123 102,103 102,78 Z"
                fill="url(#${idPrefix}_skin)" stroke="${skin.stroke}" stroke-width="1.2"/>

          <!-- Soft Airbrush Radial Blush + Oshi no Ko Cheek Lines -->
          <ellipse cx="114" cy="103" rx="11" ry="5.5" fill="url(#${idPrefix}_blush)" opacity="${blushOpacity}"/>
          <ellipse cx="166" cy="103" rx="11" ry="5.5" fill="url(#${idPrefix}_blush)" opacity="${blushOpacity}"/>
          ${blushLines}

          <!-- Subtle Bangs Cast Shadow onto Forehead -->
          <path d="M104,70 Q116,80 124,69 Q134,82 142,72 Q152,82 162,70 Q170,78 176,70 L176,58 L104,58 Z"
                fill="${skinShade}" opacity="0.28"/>

          ${eyesSvg}
          ${browsSvg}
          <!-- Minimalist Anime Nose Dot & Shadow -->
          <path d="M140,97.5 L139,102 L140.5,102.5" fill="none" stroke="${skinShade}" stroke-width="1.15" stroke-linecap="round"/>
          <g class="chibi-mouth">${mouthSvg}</g>
          ${eyewearSvg}

          <!-- Multi-Strand Feathered Anime Front Bangs -->
          <path d="M97,84 C96,42 115,22 140,22 C165,22 184,42 183,84
                   C179,66 172,56 165,71 C162,53 153,48 148,74
                   C144,54 139,52 135,76 C130,52 122,52 117,73
                   C112,56 105,60 97,84 Z"
                fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.45" stroke-linejoin="round"/>
          <!-- Fine Center Accent Bang Wisps -->
          <path d="M126,56 L122,78 L131,64 M154,56 L158,77 L149,64" fill="url(#${idPrefix}_hg)" stroke="${hcDark}" stroke-width="1.05" opacity="0.9"/>
          <!-- Playful Ahoge / Crown Wisp -->
          <path d="M140,22 C144,12 156,12 152,21" fill="none" stroke="${hcDark}" stroke-width="2" stroke-linecap="round"/>

          <g class="rig-hair-side">${sideLocks}</g>

          <!-- Faceted Studio Anime Gloss Highlight Ribbon (Img 9/10 style!) -->
          <path d="M108,52 Q122,42 136,46 M144,46 Q158,42 172,52" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" opacity="0.58"/>
          <path d="M114,57 Q124,51 132,53 M148,53 Q156,51 166,57" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" opacity="0.4"/>

          ${accSvg}
        </g>
      </g>
    </g>

    ${fxMap[mood] || ''}
  </svg>
  `;
}
