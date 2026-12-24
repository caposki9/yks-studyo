// =========================================================
// MODUL: avatar_engine.js — 60 FPS Live-Puppet Yüz & Vücut Animasyon Motoru
// • WebGL 2D Üçgen Izgara Deformasyonu (28x34 = 1.904 üçgen) + Otomatik Canvas 2D + Kesin Görünür <img> Yedeği
// • Tüm 12 HD Karakter (3 Praktika 3D Büst + 3 Yeni Anime Büst + 6 Klasik Tam Boy Anime/Webtoon/Manga)
// • Organik Asimetrik Göz Kırpma + Mikro-Sakkad + Bağlam Farkındalıklı Bakış + Konuşma Dudak Animasyonu
// • 4.2 sn Doğal Nefes + Yay-Sönümleyici (Spring-Damper) Saç & Omuz Fiziği + 16 Duygu Mikro-İfadesi
// • document.hidden CPU Tasarrufu & devicePixelRatio Yüksek Keskinlik & 0x0 Boyut Koruması
// =========================================================

// === [BASLA: LIVE_AVATAR_ENGINE] ===
(function (global) {
  'use strict';

  const FULL_BODY_DEFAULT_LM = {
    leftEye:   { x: 0.435, y: 0.118, rx: 0.036, ry: 0.011 },
    rightEye:  { x: 0.565, y: 0.118, rx: 0.036, ry: 0.011 },
    leftBrow:  { x: 0.435, y: 0.100, w: 0.068 },
    rightBrow: { x: 0.565, y: 0.100, w: 0.068 },
    mouth:     { x: 0.500, y: 0.155, w: 0.062, h: 0.008 },
    chin:      { x: 0.500, y: 0.180 },
    neck:      { x: 0.500, y: 0.205 },
    shoulders: { y: 0.245, leftX: 0.28, rightX: 0.72 },
    hairTips:  [
      { x: 0.30, y: 0.21, r: 0.10 },
      { x: 0.70, y: 0.21, r: 0.10 },
      { x: 0.28, y: 0.52, r: 0.14 },
      { x: 0.72, y: 0.52, r: 0.14 }
    ]
  };

  // Tüm görsel yolları kesinlikle göreceli ("assets/characters/...") -> GitHub Pages alt klasöründe 404 vermez!
  const AVATAR_CATALOG = [
    // --- KATEGORİ 1: PRAKTİKA 3D (Büst / Göğüs Üstü) ---
    {
      id: 'maya_3d',
      category: 'praktika_3d',
      framing: 'bust',
      name: 'Maya',
      tag: 'Praktika 3D • Sıcak & Samimi',
      src: 'assets/characters/maya_3d.png',
      facePos: '50% 24%',
      width: 690,
      height: 860,
      styleType: '3d',
      landmarks: {
        leftEye:   { x: 0.432, y: 0.259, rx: 0.044, ry: 0.017 },
        rightEye:  { x: 0.568, y: 0.259, rx: 0.044, ry: 0.017 },
        leftBrow:  { x: 0.425, y: 0.229, w: 0.095 },
        rightBrow: { x: 0.575, y: 0.229, w: 0.095 },
        mouth:     { x: 0.500, y: 0.363, w: 0.114, h: 0.022 },
        chin:      { x: 0.500, y: 0.422 },
        neck:      { x: 0.500, y: 0.478 },
        shoulders: { y: 0.555, leftX: 0.220, rightX: 0.780 },
        hairTips:  [
          { x: 0.305, y: 0.475, r: 0.11 },
          { x: 0.695, y: 0.475, r: 0.11 },
          { x: 0.310, y: 0.350, r: 0.09 },
          { x: 0.690, y: 0.350, r: 0.09 }
        ]
      },
      fallbackPalette: { lid: [222, 174, 152], lidShadow: [176, 126, 108], lash: [48, 28, 22], lip: [194, 118, 108], blush: [232, 115, 118] }
    },
    {
      id: 'claire_3d',
      category: 'praktika_3d',
      framing: 'bust',
      name: 'Claire',
      tag: 'Praktika 3D • Zarif & Özgüvenli',
      src: 'assets/characters/claire_3d.png',
      facePos: '50% 26%',
      width: 636,
      height: 860,
      styleType: '3d',
      landmarks: {
        leftEye:   { x: 0.418, y: 0.276, rx: 0.050, ry: 0.022 },
        rightEye:  { x: 0.582, y: 0.276, rx: 0.050, ry: 0.022 },
        leftBrow:  { x: 0.414, y: 0.239, w: 0.104 },
        rightBrow: { x: 0.586, y: 0.239, w: 0.104 },
        mouth:     { x: 0.500, y: 0.386, w: 0.124, h: 0.024 },
        chin:      { x: 0.500, y: 0.442 },
        neck:      { x: 0.500, y: 0.502 },
        shoulders: { y: 0.558, leftX: 0.195, rightX: 0.805 },
        hairTips:  [
          { x: 0.315, y: 0.460, r: 0.11 },
          { x: 0.685, y: 0.455, r: 0.11 },
          { x: 0.280, y: 0.365, r: 0.09 },
          { x: 0.710, y: 0.365, r: 0.09 }
        ]
      },
      fallbackPalette: { lid: [228, 184, 165], lidShadow: [178, 132, 115], lash: [40, 26, 22], lip: [204, 120, 108], blush: [235, 118, 124] }
    },
    {
      id: 'leo_3d',
      category: 'praktika_3d',
      framing: 'bust',
      name: 'Leo',
      tag: 'Praktika 3D • Enerjik Mentor',
      src: 'assets/characters/leo_3d.png',
      facePos: '50% 26%',
      width: 704,
      height: 860,
      styleType: '3d',
      landmarks: {
        leftEye:   { x: 0.434, y: 0.281, rx: 0.043, ry: 0.019 },
        rightEye:  { x: 0.566, y: 0.281, rx: 0.043, ry: 0.019 },
        leftBrow:  { x: 0.430, y: 0.244, w: 0.098 },
        rightBrow: { x: 0.570, y: 0.244, w: 0.098 },
        mouth:     { x: 0.500, y: 0.383, w: 0.124, h: 0.022 },
        chin:      { x: 0.500, y: 0.448 },
        neck:      { x: 0.500, y: 0.500 },
        shoulders: { y: 0.570, leftX: 0.195, rightX: 0.805 },
        hairTips:  [
          { x: 0.450, y: 0.115, r: 0.10 },
          { x: 0.575, y: 0.125, r: 0.10 },
          { x: 0.355, y: 0.180, r: 0.08 },
          { x: 0.645, y: 0.180, r: 0.08 }
        ]
      },
      fallbackPalette: { lid: [224, 179, 152], lidShadow: [174, 128, 104], lash: [44, 30, 22], lip: [192, 128, 114], blush: [226, 120, 112] }
    },

    // --- KATEGORİ 2A: YENİ MODERN ANİME (Büst / Yakın Kadraj) ---
    {
      id: 'hana_anime',
      category: 'anime',
      framing: 'bust',
      name: 'Hana',
      tag: 'Anime Büst • Kızıl Bob & Yakut',
      src: 'assets/characters/hana_anime.png',
      facePos: '50% 30%',
      width: 572,
      height: 860,
      styleType: 'anime',
      landmarks: {
        leftEye:   { x: 0.395, y: 0.326, rx: 0.068, ry: 0.032 },
        rightEye:  { x: 0.605, y: 0.326, rx: 0.068, ry: 0.032 },
        leftBrow:  { x: 0.395, y: 0.282, w: 0.110 },
        rightBrow: { x: 0.605, y: 0.282, w: 0.110 },
        mouth:     { x: 0.500, y: 0.427, w: 0.088, h: 0.018 },
        chin:      { x: 0.500, y: 0.476 },
        neck:      { x: 0.500, y: 0.525 },
        shoulders: { y: 0.585, leftX: 0.220, rightX: 0.780 },
        hairTips:  [
          { x: 0.235, y: 0.455, r: 0.12 },
          { x: 0.765, y: 0.455, r: 0.12 },
          { x: 0.215, y: 0.360, r: 0.10 },
          { x: 0.785, y: 0.360, r: 0.10 }
        ]
      },
      fallbackPalette: { lid: [252, 234, 224], lidShadow: [224, 184, 174], lash: [62, 24, 34], lip: [224, 146, 140], blush: [255, 130, 152] }
    },
    {
      id: 'sora_anime',
      category: 'anime',
      framing: 'bust',
      name: 'Sora',
      tag: 'Anime Büst • Denim & Safir',
      src: 'assets/characters/sora_anime.png',
      facePos: '50% 27%',
      width: 654,
      height: 860,
      styleType: 'anime',
      landmarks: {
        leftEye:   { x: 0.422, y: 0.295, rx: 0.056, ry: 0.023 },
        rightEye:  { x: 0.578, y: 0.295, rx: 0.056, ry: 0.023 },
        leftBrow:  { x: 0.420, y: 0.256, w: 0.095 },
        rightBrow: { x: 0.580, y: 0.256, w: 0.095 },
        mouth:     { x: 0.500, y: 0.390, w: 0.102, h: 0.022 },
        chin:      { x: 0.500, y: 0.444 },
        neck:      { x: 0.500, y: 0.495 },
        shoulders: { y: 0.565, leftX: 0.210, rightX: 0.790 },
        hairTips:  [
          { x: 0.340, y: 0.395, r: 0.10 },
          { x: 0.660, y: 0.395, r: 0.10 },
          { x: 0.320, y: 0.255, r: 0.09 },
          { x: 0.680, y: 0.255, r: 0.09 }
        ]
      },
      fallbackPalette: { lid: [250, 224, 212], lidShadow: [216, 174, 162], lash: [48, 34, 42], lip: [224, 134, 130], blush: [252, 126, 136] }
    },
    {
      id: 'vera_anime',
      category: 'anime',
      framing: 'bust',
      name: 'Vera',
      tag: 'Anime Büst • Gümüş Saç & Kızıl',
      src: 'assets/characters/vera_anime.png',
      facePos: '50% 29%',
      width: 640,
      height: 860,
      styleType: 'anime',
      landmarks: {
        leftEye:   { x: 0.410, y: 0.318, rx: 0.058, ry: 0.024 },
        rightEye:  { x: 0.590, y: 0.318, rx: 0.058, ry: 0.024 },
        leftBrow:  { x: 0.408, y: 0.280, w: 0.098 },
        rightBrow: { x: 0.592, y: 0.280, w: 0.098 },
        mouth:     { x: 0.500, y: 0.416, w: 0.090, h: 0.018 },
        chin:      { x: 0.500, y: 0.470 },
        neck:      { x: 0.500, y: 0.520 },
        shoulders: { y: 0.605, leftX: 0.200, rightX: 0.800 },
        hairTips:  [
          { x: 0.265, y: 0.415, r: 0.12 },
          { x: 0.735, y: 0.415, r: 0.12 },
          { x: 0.255, y: 0.295, r: 0.10 },
          { x: 0.745, y: 0.295, r: 0.10 }
        ]
      },
      fallbackPalette: { lid: [252, 236, 228], lidShadow: [218, 186, 178], lash: [56, 30, 36], lip: [224, 148, 138], blush: [250, 128, 146] }
    },

    // --- KATEGORİ 2B: GERİ GETİRİLEN KLASİK TAM BOY ANİME / WEBTOON / MANGA MODELLERİ ---
    {
      id: 'hana_classic_full',
      category: 'anime',
      framing: 'full',
      name: 'Hana (Tam)',
      tag: 'Tam Boy Anime • Dantel & Yakut',
      src: 'assets/characters/hana_classic_full.png',
      facePos: '50% 10%',
      width: 244,
      height: 760,
      styleType: 'anime',
      landmarks: FULL_BODY_DEFAULT_LM,
      fallbackPalette: { lid: [252, 232, 224], lidShadow: [222, 184, 174], lash: [58, 22, 34], lip: [220, 140, 138], blush: [255, 130, 152] }
    },
    {
      id: 'sora_webtoon',
      category: 'anime',
      framing: 'full',
      name: 'Sora (Tam)',
      tag: 'Tam Boy Webtoon • Kot & Zümrüt',
      src: 'assets/characters/sora_webtoon.png',
      facePos: '50% 9%',
      width: 240,
      height: 760,
      styleType: 'anime',
      landmarks: FULL_BODY_DEFAULT_LM,
      fallbackPalette: { lid: [250, 224, 214], lidShadow: [216, 174, 164], lash: [46, 34, 42], lip: [220, 134, 130], blush: [252, 126, 136] }
    },
    {
      id: 'akari_street',
      category: 'anime',
      framing: 'full',
      name: 'Akari',
      tag: 'Tam Boy Anime • Kırmızı Bomber',
      src: 'assets/characters/akari_street.png',
      facePos: '50% 9%',
      width: 288,
      height: 760,
      styleType: 'anime',
      landmarks: FULL_BODY_DEFAULT_LM,
      fallbackPalette: { lid: [252, 226, 212], lidShadow: [218, 176, 162], lash: [54, 32, 28], lip: [222, 138, 132], blush: [252, 130, 140] }
    },
    {
      id: 'yuki_manga',
      category: 'anime',
      framing: 'full',
      name: 'Yuki',
      tag: 'Tam Boy Manga • Açık Omuz Triko',
      src: 'assets/characters/yuki_manga.png',
      facePos: '50% 9%',
      width: 224,
      height: 760,
      styleType: 'anime',
      landmarks: FULL_BODY_DEFAULT_LM,
      fallbackPalette: { lid: [252, 238, 232], lidShadow: [220, 190, 184], lash: [52, 34, 42], lip: [224, 148, 142], blush: [250, 132, 148] }
    },
    {
      id: 'reina_idol',
      category: 'anime',
      framing: 'full',
      name: 'Reina',
      tag: 'Tam Boy İdol • Sahne & Bot',
      src: 'assets/characters/reina_idol.png',
      facePos: '50% 10%',
      width: 336,
      height: 760,
      styleType: 'anime',
      landmarks: FULL_BODY_DEFAULT_LM,
      fallbackPalette: { lid: [252, 232, 224], lidShadow: [222, 184, 174], lash: [60, 26, 38], lip: [228, 138, 146], blush: [255, 130, 156] }
    },
    {
      id: 'vera_noir',
      category: 'anime',
      framing: 'full',
      name: 'Vera Noir',
      tag: 'Tam Boy Webtoon • Bordo Ekose',
      src: 'assets/characters/vera_noir.png',
      facePos: '50% 9%',
      width: 240,
      height: 760,
      styleType: 'anime',
      landmarks: FULL_BODY_DEFAULT_LM,
      fallbackPalette: { lid: [250, 232, 224], lidShadow: [216, 182, 174], lash: [42, 28, 36], lip: [216, 128, 128], blush: [248, 124, 140] }
    }
  ];

  const MOOD_PROFILES = {
    normal:       { browL:  0.00, browR:  0.00, browPinch:  0.00, cheek: 0.10, blush: 0.06, squint: 0.00, tilt:  0.00, pitch:  0.00, lean: 0.00, smileWide: 0.05 },
    happy:        { browL:  0.32, browR:  0.32, browPinch:  0.00, cheek: 0.75, blush: 0.34, squint: 0.20, tilt:  0.04, pitch: -0.04, lean: 0.18, smileWide: 0.42 },
    excited:      { browL:  0.65, browR:  0.65, browPinch:  0.00, cheek: 0.85, blush: 0.42, squint: 0.08, tilt: -0.05, pitch: -0.08, lean: 0.40, smileWide: 0.55 },
    laughing:     { browL:  0.48, browR:  0.48, browPinch:  0.00, cheek: 0.95, blush: 0.48, squint: 0.42, tilt:  0.07, pitch: -0.10, lean: 0.25, smileWide: 0.65 },
    love:         { browL:  0.22, browR:  0.22, browPinch:  0.00, cheek: 0.70, blush: 0.72, squint: 0.26, tilt:  0.09, pitch:  0.04, lean: 0.32, smileWide: 0.35 },
    affectionate: { browL:  0.18, browR:  0.18, browPinch:  0.00, cheek: 0.62, blush: 0.62, squint: 0.24, tilt:  0.08, pitch:  0.03, lean: 0.28, smileWide: 0.32 },
    playful:      { browL:  0.45, browR: -0.08, browPinch:  0.00, cheek: 0.60, blush: 0.28, squint: 0.12, tilt: -0.08, pitch: -0.03, lean: 0.24, smileWide: 0.38 },
    smug:         { browL:  0.42, browR: -0.18, browPinch:  0.12, cheek: 0.38, blush: 0.10, squint: 0.30, tilt: -0.07, pitch: -0.06, lean: 0.10, smileWide: 0.28 },
    shy:          { browL:  0.36, browR:  0.36, browPinch:  0.28, cheek: 0.32, blush: 0.82, squint: 0.16, tilt:  0.10, pitch:  0.14, lean: -0.08, smileWide: -0.10 },
    surprised:    { browL:  0.95, browR:  0.95, browPinch:  0.00, cheek: 0.05, blush: 0.18, squint: -0.15, tilt: -0.03, pitch: -0.10, lean: -0.15, smileWide: -0.25 },
    pouting:      { browL: -0.35, browR: -0.35, browPinch:  0.45, cheek: 0.15, blush: 0.45, squint: 0.15, tilt: -0.06, pitch:  0.08, lean: -0.05, smileWide: -0.35 },
    angry:        { browL: -0.58, browR: -0.58, browPinch:  0.75, cheek: 0.00, blush: 0.25, squint: 0.26, tilt: -0.04, pitch:  0.06, lean: 0.22, smileWide: -0.30 },
    focus:        { browL: -0.24, browR: -0.24, browPinch:  0.42, cheek: 0.05, blush: 0.04, squint: 0.20, tilt: -0.02, pitch:  0.05, lean: 0.35, smileWide: -0.08 },
    thinking:     { browL:  0.38, browR: -0.12, browPinch:  0.15, cheek: 0.04, blush: 0.05, squint: 0.12, tilt:  0.11, pitch: -0.08, lean: 0.05, smileWide: -0.12 },
    sad:          { browL:  0.42, browR:  0.42, browPinch:  0.55, cheek: 0.00, blush: 0.12, squint: 0.22, tilt:  0.09, pitch:  0.18, lean: -0.16, smileWide: -0.22 },
    sleepy:       { browL: -0.18, browR: -0.18, browPinch:  0.00, cheek: 0.08, blush: 0.14, squint: 0.52, tilt:  0.12, pitch:  0.14, lean: -0.12, smileWide: -0.05 }
  };

  const GRID_COLS = 28;
  const GRID_ROWS = 34;
  const imageCache = new Map();

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0 || 1e-6), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function expSmooth(cur, target, speed, dt) {
    return cur + (target - cur) * (1 - Math.exp(-speed * dt));
  }

  function getModelMeta(modelId) {
    return AVATAR_CATALOG.find(m => m.id === modelId) || AVATAR_CATALOG.find(m => m.id === 'claire_3d') || AVATAR_CATALOG[0];
  }

  function samplePaletteFromImage(img, meta) {
    const fb = meta.fallbackPalette;
    try {
      const c = document.createElement('canvas');
      const sw = 256;
      const sh = Math.max(64, Math.round((img.naturalHeight || meta.height) / Math.max(1, img.naturalWidth || meta.width) * sw));
      c.width = sw;
      c.height = sh;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      if (!ctx) return fb;
      ctx.drawImage(img, 0, 0, sw, sh);
      const lm = meta.landmarks;

      const avgPatch = (nx, ny, radPx = 2) => {
        const cx = clamp(Math.round(nx * sw), radPx, sw - 1 - radPx);
        const cy = clamp(Math.round(ny * sh), radPx, sh - 1 - radPx);
        const d = ctx.getImageData(cx - radPx, cy - radPx, radPx * 2 + 1, radPx * 2 + 1).data;
        let r = 0, g = 0, b = 0, n = 0;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] > 200) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
        }
        return n > 0 ? [Math.round(r / n), Math.round(g / n), Math.round(b / n)] : null;
      };

      const lidL = avgPatch(lm.leftEye.x, lm.leftEye.y - lm.leftEye.ry * 1.45, 2);
      const lidR = avgPatch(lm.rightEye.x, lm.rightEye.y - lm.rightEye.ry * 1.45, 2);
      const lid = (lidL && lidR)
        ? [Math.round((lidL[0] + lidR[0]) / 2), Math.round((lidL[1] + lidR[1]) / 2), Math.round((lidL[2] + lidR[2]) / 2)]
        : (lidL || lidR || fb.lid);
      const lidShadow = [Math.round(lid[0] * 0.80), Math.round(lid[1] * 0.74), Math.round(lid[2] * 0.72)];
      const lip = avgPatch(lm.mouth.x, lm.mouth.y + lm.mouth.h * 0.15, 2) || fb.lip;
      return { lid, lidShadow, lash: fb.lash, lip, blush: fb.blush };
    } catch (e) {
      return fb;
    }
  }

  function loadAvatarAsset(modelId) {
    const meta = getModelMeta(modelId);
    if (imageCache.has(meta.id)) return imageCache.get(meta.id);
    const entry = { meta, img: null, loaded: false, failed: false, palette: meta.fallbackPalette, listeners: [] };
    imageCache.set(meta.id, entry);

    if (typeof Image !== 'undefined') {
      const img = new Image();
      img.decoding = 'async';
      const finishLoad = () => {
        if (entry.loaded) return;
        if (!img.naturalWidth || !img.naturalHeight) return;
        entry.img = img;
        entry.loaded = true;
        entry.failed = false;
        entry.palette = samplePaletteFromImage(img, meta);
        entry.listeners.forEach(fn => { try { fn(entry); } catch (e) {} });
        entry.listeners = [];
      };
      img.onload = finishLoad;
      img.onerror = () => { entry.failed = true; };
      img.src = meta.src;
      if (img.complete && img.naturalWidth > 0) finishLoad();
    }
    return entry;
  }

  function createWebGLMeshRenderer(canvas) {
    let gl = null;
    try {
      gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false })
        || canvas.getContext('experimental-webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
    } catch (e) {}
    if (!gl) return null;

    const vsSrc = `
      attribute vec2 aPos;
      attribute vec2 aUv;
      varying vec2 vUv;
      void main() {
        gl_Position = vec4(aPos.x * 2.0 - 1.0, 1.0 - aPos.y * 2.0, 0.0, 1.0);
        vUv = aUv;
      }
    `;
    const fsSrc = `
      precision mediump float;
      uniform sampler2D uTex;
      varying vec2 vUv;
      void main() {
        vec4 c = texture2D(uTex, vUv);
        gl_FragColor = vec4(c.rgb * c.a, c.a);
      }
    `;

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { gl.deleteShader(sh); return null; }
      return sh;
    };
    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);

    const vCount = (GRID_COLS + 1) * (GRID_ROWS + 1);
    const baseUvs = new Float32Array(vCount * 2);
    let ptr = 0;
    for (let r = 0; r <= GRID_ROWS; r++) {
      const v = r / GRID_ROWS;
      for (let c = 0; c <= GRID_COLS; c++) {
        baseUvs[ptr++] = c / GRID_COLS;
        baseUvs[ptr++] = v;
      }
    }

    const indices = new Uint16Array(GRID_COLS * GRID_ROWS * 6);
    let ip = 0;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const i0 = r * (GRID_COLS + 1) + c;
        const i1 = i0 + 1;
        const i2 = i0 + (GRID_COLS + 1);
        const i3 = i2 + 1;
        indices[ip++] = i0; indices[ip++] = i2; indices[ip++] = i1;
        indices[ip++] = i1; indices[ip++] = i2; indices[ip++] = i3;
      }
    }

    const posBuf = gl.createBuffer();
    const uvBuf = gl.createBuffer();
    const idxBuf = gl.createBuffer();

    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, baseUvs, gl.STATIC_DRAW);
    const aUv = gl.getAttribLocation(prog, 'aUv');
    gl.enableVertexAttribArray(aUv);
    gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, baseUvs, gl.DYNAMIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    let texReady = false;

    return {
      isWebGL: true,
      uploadTexture(img) {
        try {
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          texReady = true;
          return true;
        } catch (e) {
          texReady = false;
          return false;
        }
      },
      render(positions, width, height) {
        if (!texReady || width < 10 || height < 10) return false;
        try {
          gl.viewport(0, 0, width, height);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, positions);
          gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
          return true;
        } catch (e) {
          return false;
        }
      },
      destroy() {
        try {
          gl.deleteTexture(tex);
          gl.deleteBuffer(posBuf);
          gl.deleteBuffer(uvBuf);
          gl.deleteBuffer(idxBuf);
          gl.deleteProgram(prog);
          const ext = gl.getExtension('WEBGL_lose_context');
          if (ext) ext.loseContext();
        } catch (e) {}
      }
    };
  }

  class LiveAvatarPuppet {
    constructor(containerEl, modelId, opts = {}) {
      this.containerEl = containerEl;
      this.id = containerEl.id || ('av_' + Math.random().toString(36).slice(2, 7));
      this.opts = opts;
      this.mood = opts.mood || 'normal';
      this.contextState = 'idle'; // 'idle' | 'user_typing' | 'thinking' | 'talking'
      this.destroyed = false;
      this.active = true;
      this.canvasPainted = false;

      // Smooth rig state
      this.t = Math.random() * 12;
      this.curMood = { ...MOOD_PROFILES.normal };

      // Eye blink state (asymmetric organic curve + occasional double blink)
      this.blinkL = 0;
      this.blinkR = 0;
      this.blinkPhase = -1;
      this.blinkDur = 0.195;
      this.blinkNextAt = 1.6 + Math.random() * 2.4;
      this.pendingDoubleBlink = false;
      this.winkTimer = 0;

      // Gaze & micro-saccades
      this.gazeX = 0;
      this.gazeY = 0;
      this.saccadeX = 0;
      this.saccadeY = 0;
      this.saccadeNextAt = 0.8 + Math.random() * 1.4;

      // Head & body 3D rig
      this.headYaw = 0;
      this.headPitch = 0;
      this.headTilt = 0;
      this.lean = 0;

      // Secondary spring-damper physics (hair & clothing sway)
      this.hairSpringX = 0;
      this.hairVelX = 0;
      this.hairSpringY = 0;
      this.hairVelY = 0;
      this.tapBounce = 0;
      this.tapBounceVel = 0;
      this.prevHeadYaw = 0;
      this.prevHeadPitch = 0;

      // Visual talking mouth animation (when character chats/streams text)
      this.isTalking = false;
      this.mouthOpen = 0;
      this.mouthWide = 0;
      this.talkNod = 0;
      this.talkPhase = 0;

      this.vCount = (GRID_COLS + 1) * (GRID_ROWS + 1);
      this.positions = new Float32Array(this.vCount * 2);

      // Build DOM stage with GUARANTEED-VISIBLE <img> fallback layer underneath the live GPU canvases!
      // Karakter WebGL/Canvas başarısız olsa bile <img> + CSS 2.5D nefes animasyonuyla ANINDA görünür!
      const initMeta = getModelMeta(modelId);
      this.containerEl.innerHTML = '';
      this.stage = document.createElement('div');
      this.stage.className = 'live-avatar-stage';
      this.stage.innerHTML = `
        <div class="live-avatar-aura"></div>
        <img class="live-avatar-fallback-img" src="${initMeta.src}" alt="${initMeta.name}" draggable="false">
        <canvas class="live-avatar-mesh-canvas"></canvas>
        <canvas class="live-avatar-fx-canvas"></canvas>
        <div class="live-avatar-shadow"></div>
        <div class="live-avatar-mood-badge" aria-hidden="true"></div>
      `;
      this.containerEl.appendChild(this.stage);

      this.fallbackImg = this.stage.querySelector('.live-avatar-fallback-img');
      this.meshCanvas = this.stage.querySelector('.live-avatar-mesh-canvas');
      this.fxCanvas = this.stage.querySelector('.live-avatar-fx-canvas');
      this.moodBadge = this.stage.querySelector('.live-avatar-mood-badge');
      this.fxCtx = this.fxCanvas.getContext('2d');

      this.glRenderer = createWebGLMeshRenderer(this.meshCanvas);
      this.fallback2dCtx = this.glRenderer ? null : this.meshCanvas.getContext('2d');

      this.pixelW = 320;
      this.pixelH = 420;
      this.drawRect = { x: 0, y: 0, w: 320, h: 420 };

      this.setModel(modelId);
      this.resize();
    }

    setModel(modelId) {
      const meta = getModelMeta(modelId);
      if (this.meta && this.meta.id === meta.id && this.asset && this.asset.loaded) return;
      this.meta = meta;
      this.canvasPainted = false;
      this.stage.classList.remove('canvas-ready');
      if (this.fallbackImg) {
        this.fallbackImg.src = meta.src;
        this.fallbackImg.alt = meta.name;
      }

      this.asset = loadAvatarAsset(meta.id);
      this.tapBounceVel = 2.6;

      const onReady = entry => {
        if (this.destroyed || this.meta.id !== entry.meta.id || !entry.img) return;
        if (this.glRenderer) {
          const ok = this.glRenderer.uploadTexture(entry.img);
          if (!ok) {
            this.glRenderer.destroy();
            this.glRenderer = null;
            this.fallback2dCtx = this.meshCanvas.getContext('2d');
          }
        }
        this.resize();
        // İlk kareyi beklemeden hemen çiz!
        this.step(0.016, pointerTarget);
      };
      if (this.asset.loaded && this.asset.img) {
        onReady(this.asset);
      } else {
        this.asset.listeners.push(onReady);
      }
    }

    setMood(mood) {
      this.mood = MOOD_PROFILES[mood] ? mood : 'normal';
      if (this.moodBadge) {
        const iconMap = {
          happy: '✨', excited: '⭐', laughing: '😆', love: '💖', affectionate: '💞',
          playful: '😉', smug: '😏', shy: '🌸', surprised: '❗', pouting: '💨',
          angry: '💢', focus: '🔥', thinking: '💭', sad: '💧', sleepy: 'zZz'
        };
        const ic = iconMap[this.mood] || '';
        this.moodBadge.textContent = ic;
        this.moodBadge.classList.toggle('visible', !!ic);
      }
    }

    triggerTapReaction() {
      this.tapBounceVel = 4.6;
      this.winkTimer = 0.34;
      this.hairVelX += (Math.random() > 0.5 ? 1 : -1) * 0.65;
    }

    getMeasuredSize() {
      let rect = this.stage ? this.stage.getBoundingClientRect() : { width: 0, height: 0 };
      if ((rect.width < 20 || rect.height < 20) && this.containerEl) {
        rect = this.containerEl.getBoundingClientRect();
      }
      if ((rect.width < 20 || rect.height < 20) && this.containerEl && this.containerEl.parentElement) {
        rect = this.containerEl.parentElement.getBoundingClientRect();
      }
      return rect;
    }

    resize() {
      if (this.destroyed || !this.stage) return;
      const rect = this.getMeasuredSize();
      const cssW = Math.max(110, Math.round(rect.width || 214));
      const cssH = Math.max(140, Math.round(rect.height || 274));
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      const pw = Math.round(cssW * dpr);
      const ph = Math.round(cssH * dpr);

      if (this.meshCanvas.width !== pw || this.meshCanvas.height !== ph) {
        this.meshCanvas.width = pw;
        this.meshCanvas.height = ph;
        this.fxCanvas.width = pw;
        this.fxCanvas.height = ph;
      }
      this.pixelW = pw;
      this.pixelH = ph;

      const imgW = (this.asset && this.asset.img && this.asset.img.naturalWidth) || this.meta.width || 640;
      const imgH = (this.asset && this.asset.img && this.asset.img.naturalHeight) || this.meta.height || 860;
      const imgAspect = imgW / Math.max(1, imgH);
      const boxAspect = pw / Math.max(1, ph);

      let dw, dh;
      if (boxAspect > imgAspect) {
        dh = ph * 0.985;
        dw = dh * imgAspect;
      } else {
        dw = pw * 0.985;
        dh = dw / imgAspect;
      }
      this.drawRect = {
        x: (pw - dw) * 0.5,
        y: ph - dh,
        w: dw,
        h: dh
      };
    }

    deformUV(u, v, state) {
      const lm = this.meta.landmarks;
      const isFull = this.meta.framing === 'full';
      let x = u;
      let y = v;

      // 1) 4.2s Doğal Nefes Döngüsü
      const torsoMask = smoothstep(lm.neck.y - 0.03, lm.shoulders.y + 0.05, v) * (isFull ? (1 - smoothstep(0.60, 0.92, v)) : 1);
      const chestMask = smoothstep(lm.neck.y, lm.shoulders.y + 0.07, v) * (1 - smoothstep(isFull ? 0.56 : 0.84, isFull ? 0.82 : 0.99, v));
      y -= state.breath * (isFull ? 0.0055 : 0.0085) * torsoMask;
      x += state.breath * (isFull ? 0.0040 : 0.0050) * chestMask * (u - 0.5) * 2.0;

      const shoulderEdge = chestMask * Math.min(1, Math.abs(u - 0.5) * 2.2);
      x += state.hairSpringX * 0.009 * shoulderEdge;
      y += state.hairSpringY * 0.006 * shoulderEdge;

      // 2) Kafa Bölgesi Maskesi
      const headMask = 1 - smoothstep(lm.chin.y - 0.01, lm.shoulders.y + 0.015, v);
      const headCenterX = 0.5;
      const headCenterY = (lm.leftEye.y + lm.chin.y) * 0.5;

      const headVertical = (-state.breathDelayed * (isFull ? 0.0045 : 0.0068) + state.talkNod * (isFull ? 0.008 : 0.013) - state.tapBounce * (isFull ? 0.012 : 0.016)) * headMask;
      y += headVertical;

      // 3) 3D Perspektif Kafa Dönüşü
      if (headMask > 0.001) {
        const dx = u - headCenterX;
        const dy = v - headCenterY;
        const rFace = Math.hypot(dx / 0.24, dy / (isFull ? 0.09 : 0.21));
        const depthFactor = 0.55 + 0.65 * Math.exp(-rFace * rFace * 1.15);

        x += state.headYaw * (isFull ? 0.018 : 0.028) * depthFactor * headMask;
        y += state.headPitch * (isFull ? 0.010 : 0.022) * depthFactor * headMask;

        const pivotX = lm.neck.x;
        const pivotY = lm.neck.y + 0.02;
        const ang = state.headTilt * headMask;
        const cosA = Math.cos(ang), sinA = Math.sin(ang);
        const rx = x - pivotX;
        const ry = y - pivotY;
        x = pivotX + rx * cosA - ry * sinA;
        y = pivotY + rx * sinA + ry * cosA;
      }

      if (Math.abs(state.lean) > 0.001) {
        const leanWeight = 0.35 + 0.65 * headMask;
        const sc = 1 + state.lean * 0.040 * leanWeight;
        x = 0.5 + (x - 0.5) * sc;
        y = 0.94 + (y - 0.94) * sc + state.lean * 0.005 * headMask;
      }

      // 4) Saç Uçları & Etek Yay-Sönümleyici Fiziği
      for (let i = 0; i < lm.hairTips.length; i++) {
        const ht = lm.hairTips[i];
        const d2 = ((u - ht.x) * (u - ht.x) + (v - ht.y) * (v - ht.y)) / (ht.r * ht.r);
        if (d2 < 3.2) {
          const w = Math.exp(-d2 * 1.6);
          x += state.hairSpringX * 0.022 * w;
          y += state.hairSpringY * 0.014 * w;
        }
      }

      // 5) Göz Kırpma & Bakış Mesh Deformasyonu
      const eyes = [
        { e: lm.leftEye, blink: state.blinkL },
        { e: lm.rightEye, blink: state.blinkR }
      ];
      for (let i = 0; i < 2; i++) {
        const e = eyes[i].e;
        const bl = eyes[i].blink;
        const ex = (u - e.x) / (e.rx * 1.35);
        const ey = (v - e.y) / (e.ry * 1.75);
        const ed2 = ex * ex + ey * ey;
        if (ed2 < 2.8) {
          const ew = Math.exp(-ed2 * 1.45);
          const irisW = Math.exp(-(((u - e.x) / (e.rx * 0.78)) ** 2 + ((v - e.y) / (e.ry * 0.85)) ** 2) * 2.2);
          x += state.gazeX * e.rx * 0.24 * irisW * (1 - bl * 0.8);
          y += state.gazeY * e.ry * 0.26 * irisW * (1 - bl * 0.8);

          const totalClose = clamp(bl + state.squint * 0.24, -0.15, 1.0);
          if (v < e.y) y += totalClose * e.ry * 0.72 * ew;
          else y -= totalClose * e.ry * 0.22 * ew;
        }
      }

      // 6) Kaş İfade Bükümü
      const brows = [
        { b: lm.leftBrow, lift: state.browL, side: -1 },
        { b: lm.rightBrow, lift: state.browR, side: 1 }
      ];
      for (let i = 0; i < 2; i++) {
        const b = brows[i].b;
        const bx = (u - b.x) / (b.w * 0.78);
        const by = (v - b.y) / (isFull ? 0.016 : 0.032);
        const bd2 = bx * bx + by * by;
        if (bd2 < 3.0) {
          const bw = Math.exp(-bd2 * 1.5);
          y -= brows[i].lift * (isFull ? 0.007 : 0.0135) * bw;
          const innerMask = smoothstep(0.0, 0.7, -bx * brows[i].side);
          x -= brows[i].side * state.browPinch * 0.007 * bw * innerMask;
          y += state.browPinch * 0.004 * bw * innerMask;
        }
      }

      // 7) Gülümseme Yanak Yükselmesi
      if (state.cheek > 0.01 && !isFull) {
        const lcx = (u - (lm.leftEye.x - 0.02)) / 0.095;
        const lcy = (v - (lm.leftEye.y + 0.072)) / 0.062;
        const rcx = (u - (lm.rightEye.x + 0.02)) / 0.095;
        const rcy = (v - (lm.rightEye.y + 0.072)) / 0.062;
        const cwL = Math.exp(-(lcx * lcx + lcy * lcy) * 1.5);
        const cwR = Math.exp(-(rcx * rcx + rcy * rcy) * 1.5);
        y -= state.cheek * 0.0085 * (cwL + cwR);
        x += state.cheek * 0.0045 * (cwR - cwL);
      }

      // 8) Ağız & Çene Hareketi (sohbet yanıtı yazarken / gülerken / şaşırırken)
      const m = lm.mouth;
      if (!isFull && (state.mouthOpen > 0.004 || Math.abs(state.mouthWide) > 0.01)) {
        const jx = (u - m.x) / (m.w * 1.15);
        const jy = (v - (m.y + 0.026)) / ((lm.chin.y - m.y) * 1.25);
        if (v > m.y - 0.006 && v < lm.neck.y + 0.02) {
          const jd2 = jx * jx + jy * jy;
          if (jd2 < 3.5) {
            const jw = Math.exp(-jd2 * 1.25) * smoothstep(m.y - 0.006, m.y + 0.012, v);
            y += state.mouthOpen * 0.030 * jw;
          }
        }
        const mx = (u - m.x) / (m.w * 0.92);
        const my = (v - m.y) / 0.032;
        const md2 = mx * mx + my * my;
        if (md2 < 3.0) {
          const mw = Math.exp(-md2 * 1.45);
          x += Math.sign(u - m.x) * Math.min(1, Math.abs(mx)) * state.mouthWide * 0.013 * mw;
          if (state.cheek > 0.1) y -= Math.min(1, Math.abs(mx)) * state.cheek * 0.0055 * mw;
        }
      }

      return { x, y };
    }

    uvToCanvasPx(deformedUV) {
      return {
        x: this.drawRect.x + deformedUV.x * this.drawRect.w,
        y: this.drawRect.y + deformedUV.y * this.drawRect.h
      };
    }

    step(dt, pointerNorm) {
      if (this.destroyed || !this.active) return;
      this.t += dt;

      const targetMood = MOOD_PROFILES[this.mood] || MOOD_PROFILES.normal;
      for (const k in targetMood) {
        this.curMood[k] = expSmooth(this.curMood[k], targetMood[k], 5.2, dt);
      }

      const breathFreq = (Math.PI * 2) / 4.2;
      const breath = Math.sin(this.t * breathFreq) * 0.72 + Math.sin(this.t * breathFreq * 2 - 0.7) * 0.18;
      const breathDelayed = Math.sin((this.t - 0.28) * breathFreq) * 0.72 + Math.sin((this.t - 0.28) * breathFreq * 2 - 0.7) * 0.18;

      if (this.winkTimer > 0) this.winkTimer = Math.max(0, this.winkTimer - dt);
      if (this.blinkPhase >= 0) {
        this.blinkPhase += dt / this.blinkDur;
        if (this.blinkPhase >= 1) {
          this.blinkPhase = -1;
          this.blinkL = 0;
          this.blinkR = 0;
          if (this.pendingDoubleBlink) {
            this.pendingDoubleBlink = false;
            this.blinkNextAt = 0.14;
          } else {
            this.blinkNextAt = (2.5 + Math.random() * 3.0) * (this.mood === 'sleepy' ? 0.65 : 1.0);
          }
        } else {
          let bv = 0;
          const p = this.blinkPhase;
          if (p < 0.28) bv = Math.pow(p / 0.28, 1.5);
          else if (p < 0.41) bv = 1.0;
          else bv = 1.0 - smoothstep(0.41, 1.0, p);
          this.blinkL = bv;
          this.blinkR = bv;
        }
      } else {
        this.blinkNextAt -= dt;
        if (this.blinkNextAt <= 0) {
          this.blinkPhase = 0;
          this.blinkDur = this.mood === 'sleepy' ? 0.34 : (0.175 + Math.random() * 0.05);
          this.pendingDoubleBlink = Math.random() < 0.16;
        }
        if (this.winkTimer > 0) {
          this.blinkR = Math.max(this.blinkR, Math.sin((this.winkTimer / 0.34) * Math.PI));
        }
      }

      this.saccadeNextAt -= dt;
      if (this.saccadeNextAt <= 0) {
        this.saccadeNextAt = 0.85 + Math.random() * 1.65;
        this.saccadeX = (Math.random() - 0.5) * 0.32;
        this.saccadeY = (Math.random() - 0.5) * 0.22;
      }

      let tgtGazeX = pointerNorm.x * 0.72 + this.saccadeX;
      let tgtGazeY = pointerNorm.y * 0.58 + this.saccadeY;
      let tgtYaw = pointerNorm.x * 0.52 + Math.sin(this.t * 0.55) * 0.08;
      let tgtPitch = pointerNorm.y * 0.42 + this.curMood.pitch + Math.cos(this.t * 0.43) * 0.06;
      let tgtTilt = this.curMood.tilt + pointerNorm.x * 0.032 + Math.sin(this.t * 0.71) * 0.016;
      let tgtLean = this.curMood.lean;

      if (this.contextState === 'user_typing') {
        tgtGazeX = -0.22 + this.saccadeX * 0.4;
        tgtGazeY = 0.45 + this.saccadeY * 0.3;
        tgtYaw = -0.18;
        tgtPitch = 0.22;
        tgtTilt = 0.045;
        tgtLean = Math.max(tgtLean, 0.34);
      } else if (this.contextState === 'thinking' || this.mood === 'thinking') {
        tgtGazeX = 0.52 + Math.sin(this.t * 1.2) * 0.14;
        tgtGazeY = -0.48 + Math.cos(this.t * 0.9) * 0.10;
        tgtYaw = 0.26;
        tgtPitch = -0.24;
        tgtTilt = 0.10;
      } else if (this.isTalking || this.contextState === 'talking') {
        tgtGazeX = pointerNorm.x * 0.28 + this.saccadeX * 0.35;
        tgtGazeY = pointerNorm.y * 0.20 + this.saccadeY * 0.25;
        tgtYaw = pointerNorm.x * 0.25 + Math.sin(this.t * 1.7) * 0.14;
        tgtPitch = pointerNorm.y * 0.18 + Math.sin(this.t * 2.1) * 0.08;
        tgtLean = Math.max(tgtLean, 0.22);
      }

      this.gazeX = expSmooth(this.gazeX, clamp(tgtGazeX, -1, 1), 11.0, dt);
      this.gazeY = expSmooth(this.gazeY, clamp(tgtGazeY, -1, 1), 11.0, dt);
      this.headYaw = expSmooth(this.headYaw, clamp(tgtYaw, -1, 1), 4.6, dt);
      this.headPitch = expSmooth(this.headPitch, clamp(tgtPitch, -1, 1), 4.6, dt);
      this.headTilt = expSmooth(this.headTilt, clamp(tgtTilt, -0.22, 0.22), 4.2, dt);
      this.lean = expSmooth(this.lean, clamp(tgtLean, -0.35, 0.65), 4.5, dt);

      // Metin akışı / konuşma balonu sırasında canlı doğal dudak & baş hareketi (ses modülü olmadan!)
      let tgtOpen = 0;
      let tgtWide = this.curMood.smileWide;
      if (this.isTalking) {
        this.talkPhase += dt * 7.8;
        tgtOpen = 0.16 + 0.36 * Math.abs(Math.sin(this.talkPhase)) + 0.14 * Math.sin(this.talkPhase * 2.3);
        tgtWide = Math.sin(this.talkPhase * 0.7) * 0.38;
        this.talkNod = expSmooth(this.talkNod, Math.sin(this.talkPhase * 0.45) * 0.36, 9.0, dt);
      } else {
        if (this.mood === 'surprised') tgtOpen = 0.34;
        else if (this.mood === 'laughing') tgtOpen = 0.36 + Math.sin(this.t * 9.5) * 0.14;
        this.talkNod = expSmooth(this.talkNod, 0, 5.5, dt);
      }
      this.mouthOpen = expSmooth(this.mouthOpen, tgtOpen, tgtOpen > this.mouthOpen ? 22.0 : 14.0, dt);
      this.mouthWide = expSmooth(this.mouthWide, tgtWide, 12.0, dt);

      const headAccX = (this.headYaw - this.prevHeadYaw) / Math.max(0.008, dt);
      const headAccY = (this.headPitch - this.prevHeadPitch) / Math.max(0.008, dt);
      this.prevHeadYaw = this.headYaw;
      this.prevHeadPitch = this.headPitch;

      const kHair = 58.0, dHair = 7.4;
      const windX = Math.sin(this.t * 1.15) * 0.12 + Math.cos(this.t * 2.05) * 0.05;
      const fX = -kHair * this.hairSpringX - dHair * this.hairVelX - headAccX * 0.38 + windX;
      const fY = -kHair * this.hairSpringY - dHair * this.hairVelY - headAccY * 0.28 - (breath - breathDelayed) * 1.4;
      this.hairVelX += fX * dt;
      this.hairVelY += fY * dt;
      this.hairSpringX = clamp(this.hairSpringX + this.hairVelX * dt, -1.2, 1.2);
      this.hairSpringY = clamp(this.hairSpringY + this.hairVelY * dt, -1.0, 1.0);

      const fTap = -135.0 * this.tapBounce - 12.0 * this.tapBounceVel;
      this.tapBounceVel += fTap * dt;
      this.tapBounce = clamp(this.tapBounce + this.tapBounceVel * dt, -0.8, 1.2);

      this.renderFrame({
        breath, breathDelayed,
        headYaw: this.headYaw, headPitch: this.headPitch, headTilt: this.headTilt, lean: this.lean,
        hairSpringX: this.hairSpringX, hairSpringY: this.hairSpringY, tapBounce: this.tapBounce,
        blinkL: this.blinkL, blinkR: this.blinkR, gazeX: this.gazeX, gazeY: this.gazeY,
        squint: this.curMood.squint, browL: this.curMood.browL, browR: this.curMood.browR,
        browPinch: this.curMood.browPinch, cheek: this.curMood.cheek, blush: this.curMood.blush,
        mouthOpen: this.mouthOpen, mouthWide: this.mouthWide, talkNod: this.talkNod
      });
    }

    renderFrame(st) {
      if (!this.asset || !this.asset.loaded || !this.asset.img) return;
      if (this.pixelW < 40 || this.pixelH < 40) return;
      const dr = this.drawRect;
      const invW = 1 / this.pixelW;
      const invH = 1 / this.pixelH;
      let drewOk = false;

      if (this.glRenderer) {
        let p = 0;
        for (let r = 0; r <= GRID_ROWS; r++) {
          const v = r / GRID_ROWS;
          for (let c = 0; c <= GRID_COLS; c++) {
            const u = c / GRID_COLS;
            const d = this.deformUV(u, v, st);
            this.positions[p++] = (dr.x + d.x * dr.w) * invW;
            this.positions[p++] = (dr.y + d.y * dr.h) * invH;
          }
        }
        drewOk = this.glRenderer.render(this.positions, this.pixelW, this.pixelH);
      } else if (this.fallback2dCtx) {
        const ctx = this.fallback2dCtx;
        ctx.clearRect(0, 0, this.pixelW, this.pixelH);
        ctx.save();
        const cx = dr.x + dr.w * 0.5;
        const cy = dr.y + dr.h * 0.65;
        ctx.translate(cx + st.headYaw * dr.w * 0.02, cy - st.breath * dr.h * 0.008 - st.tapBounce * dr.h * 0.014);
        ctx.rotate(st.headTilt * 0.5);
        const sc = 1 + st.lean * 0.035;
        ctx.scale(sc, sc);
        ctx.drawImage(this.asset.img, -dr.w * 0.5, -(dr.h * 0.65), dr.w, dr.h);
        ctx.restore();
        drewOk = true;
      }

      if (drewOk) {
        if (!this.canvasPainted) {
          this.canvasPainted = true;
          this.stage.classList.add('canvas-ready');
        }
        this.renderFacialOverlay(st);
      }
    }

    renderFacialOverlay(st) {
      const ctx = this.fxCtx;
      if (!ctx) return;
      ctx.clearRect(0, 0, this.pixelW, this.pixelH);

      const lm = this.meta.landmarks;
      const isFull = this.meta.framing === 'full';
      const pal = this.asset.palette || this.meta.fallbackPalette;
      const dr = this.drawRect;
      const pt = (u, v) => this.uvToCanvasPx(this.deformUV(u, v, st));

      // Yanak kızarması (yalnızca yakın kadraj büstlerde belirgin)
      if (!isFull && st.blush > 0.08) {
        const [br, bg, bb] = pal.blush;
        const cheeks = [
          pt(lm.leftEye.x - 0.012, lm.leftEye.y + 0.068),
          pt(lm.rightEye.x + 0.012, lm.rightEye.y + 0.068)
        ];
        const rx = dr.w * 0.072;
        const ry = dr.h * 0.030;
        for (const ch of cheeks) {
          ctx.save();
          ctx.translate(ch.x, ch.y);
          ctx.scale(1, ry / rx);
          const gr = ctx.createRadialGradient(0, 0, 1, 0, 0, rx);
          gr.addColorStop(0, `rgba(${br},${bg},${bb},${(st.blush * 0.34).toFixed(3)})`);
          gr.addColorStop(0.65, `rgba(${br},${bg},${bb},${(st.blush * 0.14).toFixed(3)})`);
          gr.addColorStop(1, `rgba(${br},${bg},${bb},0)`);
          ctx.fillStyle = gr;
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Büst karakterlerde milimetrik ten-uyumlu göz kırpma kapağı + ağız içi animasyonu
      if (!isFull) {
        const eyeDefs = [
          { e: lm.leftEye, blink: clamp(st.blinkL + Math.max(0, st.squint) * 0.24, 0, 1) },
          { e: lm.rightEye, blink: clamp(st.blinkR + Math.max(0, st.squint) * 0.24, 0, 1) }
        ];
        const [lr, lg, lb] = pal.lid;
        const [sr, sg, sb] = pal.lidShadow;
        const [kr, kg, kb] = pal.lash;

        for (const item of eyeDefs) {
          const e = item.e;
          const center = pt(e.x, e.y);
          const rx = e.rx * dr.w * 1.12;
          const ry = e.ry * dr.h * 1.18;

          if (item.blink < 0.45) {
            const specX = center.x + (st.gazeX * 0.24 - 0.16) * rx;
            const specY = center.y + (st.gazeY * 0.22 - 0.22) * ry;
            ctx.save();
            ctx.fillStyle = `rgba(255,255,255,${((1 - item.blink * 2.1) * 0.38).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(specX, specY, Math.max(1.2, rx * 0.11), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          if (item.blink > 0.04) {
            const bl = item.blink;
            const topY = center.y - ry * 1.15;
            const botY = center.y + ry * 0.95;
            const lidEdgeY = lerp(topY + ry * 0.18, center.y + ry * 0.62, bl);
            const archCurve = lerp(-ry * 0.65, ry * 0.42, bl);

            ctx.save();
            ctx.beginPath();
            ctx.ellipse(center.x, center.y - ry * 0.05, rx * 1.12, ry * 1.22, 0, 0, Math.PI * 2);
            ctx.clip();

            const lidGrad = ctx.createLinearGradient(center.x, topY, center.x, lidEdgeY + 4);
            lidGrad.addColorStop(0, `rgba(${lr},${lg},${lb},${Math.min(0.98, 0.72 + bl * 0.28).toFixed(3)})`);
            lidGrad.addColorStop(0.75, `rgba(${lr},${lg},${lb},${Math.min(0.99, 0.82 + bl * 0.18).toFixed(3)})`);
            lidGrad.addColorStop(1, `rgba(${sr},${sg},${sb},${Math.min(0.96, 0.78 + bl * 0.20).toFixed(3)})`);

            ctx.fillStyle = lidGrad;
            ctx.beginPath();
            ctx.moveTo(center.x - rx * 1.25, topY - 4);
            ctx.lineTo(center.x + rx * 1.25, topY - 4);
            ctx.lineTo(center.x + rx * 1.18, lidEdgeY);
            ctx.quadraticCurveTo(center.x, lidEdgeY + archCurve, center.x - rx * 1.18, lidEdgeY);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = `rgba(${kr},${kg},${kb},${Math.min(0.95, 0.45 + bl * 0.55).toFixed(3)})`;
            ctx.lineWidth = Math.max(1.6, dr.w * (this.meta.styleType === 'anime' ? 0.0068 : 0.0046));
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(center.x - rx * 0.98, lidEdgeY - ry * 0.04);
            ctx.quadraticCurveTo(center.x, lidEdgeY + archCurve, center.x + rx * 0.98, lidEdgeY - ry * 0.04);
            ctx.stroke();

            if (bl > 0.65) {
              const sub = (bl - 0.65) / 0.35;
              ctx.fillStyle = `rgba(${lr},${lg},${lb},${(sub * 0.85).toFixed(3)})`;
              ctx.beginPath();
              ctx.moveTo(center.x - rx * 1.15, botY + 4);
              ctx.lineTo(center.x + rx * 1.15, botY + 4);
              ctx.lineTo(center.x + rx * 1.05, lidEdgeY + 1);
              ctx.quadraticCurveTo(center.x, lidEdgeY + archCurve + 1, center.x - rx * 1.05, lidEdgeY + 1);
              ctx.closePath();
              ctx.fill();
            }
            ctx.restore();
          }
        }

        if (st.mouthOpen > 0.045) {
          const m = lm.mouth;
          const mCenter = pt(m.x, m.y + st.mouthOpen * 0.008);
          const vowelRound = clamp(1 - st.mouthWide * 0.38, 0.62, 1.32);
          const halfW = m.w * dr.w * (0.42 + st.mouthOpen * 0.14) * clamp(1 + st.mouthWide * 0.24, 0.72, 1.24);
          const halfH = Math.max(1.5, m.h * dr.h * (0.25 + st.mouthOpen * 1.15) * vowelRound);
          const [pr, pg, pb] = pal.lip;

          ctx.save();
          ctx.translate(mCenter.x, mCenter.y);
          ctx.rotate(st.headTilt * 0.9);
          const traceMouthPath = (sx = 1, sy = 1) => {
            const hw = halfW * sx, hh = halfH * sy;
            ctx.beginPath();
            ctx.moveTo(-hw, -hh * 0.08);
            ctx.bezierCurveTo(-hw * 0.45, -hh * 0.95, hw * 0.45, -hh * 0.95, hw, -hh * 0.08);
            ctx.bezierCurveTo(hw * 0.62, hh * 1.18, -hw * 0.62, hh * 1.18, -hw, -hh * 0.08);
            ctx.closePath();
          };
          ctx.fillStyle = `rgba(${Math.max(0, pr - 36)},${Math.max(0, pg - 32)},${Math.max(0, pb - 28)},${Math.min(0.88, st.mouthOpen * 1.1).toFixed(3)})`;
          traceMouthPath(1.09, 1.18);
          ctx.fill();
          traceMouthPath(1, 1);
          ctx.save();
          ctx.clip();
          const cavGrad = ctx.createLinearGradient(0, -halfH, 0, halfH * 1.15);
          cavGrad.addColorStop(0, '#290c14');
          cavGrad.addColorStop(0.55, '#4d1826');
          cavGrad.addColorStop(1, '#7c2b3c');
          ctx.fillStyle = cavGrad;
          ctx.fillRect(-halfW * 1.2, -halfH * 1.3, halfW * 2.4, halfH * 2.6);
          if (st.mouthOpen > 0.16 && st.mouthWide > -0.35) {
            ctx.fillStyle = `rgba(255,249,246,${clamp((st.mouthOpen - 0.14) * 1.6, 0, 0.86).toFixed(3)})`;
            ctx.beginPath();
            ctx.ellipse(0, -halfH * 0.62, halfW * 0.72, Math.max(1.5, halfH * 0.42), 0, 0, Math.PI * 2);
            ctx.fill();
          }
          if (st.mouthOpen > 0.24) {
            ctx.fillStyle = `rgba(210,104,116,${clamp((st.mouthOpen - 0.22) * 1.4, 0, 0.72).toFixed(3)})`;
            ctx.beginPath();
            ctx.ellipse(0, halfH * 0.82, halfW * 0.62, halfH * 0.56, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
          ctx.restore();
        }
      }
    }

    destroy() {
      this.destroyed = true;
      if (this.glRenderer) {
        this.glRenderer.destroy();
        this.glRenderer = null;
      }
    }
  }

  const puppets = new Map();
  let rafId = 0;
  let lastTs = 0;
  let fpsAvg = 60;
  let pointerTarget = { x: 0, y: 0 };
  let currentContext = 'idle';
  let currentTalking = false;
  let listenersBound = false;

  function tick(ts) {
    if (typeof document !== 'undefined' && document.hidden) {
      rafId = 0;
      lastTs = 0;
      return;
    }
    if (!lastTs) lastTs = ts;
    const rawDt = (ts - lastTs) / 1000;
    lastTs = ts;
    const dt = clamp(rawDt, 0.004, 0.05);
    if (rawDt > 0.001) fpsAvg = fpsAvg * 0.92 + (1 / rawDt) * 0.08;

    puppets.forEach(p => {
      if (p.destroyed || !p.containerEl || !p.containerEl.isConnected) {
        p.destroy();
        puppets.delete(p.id);
        return;
      }
      const rect = p.getMeasuredSize();
      if (rect.width < 16 || rect.height < 16) return;

      p.contextState = currentContext;
      p.isTalking = currentTalking;

      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      if (Math.abs(rect.width * dpr - p.pixelW) > 6 || Math.abs(rect.height * dpr - p.pixelH) > 6) {
        p.resize();
      }
      p.step(dt, pointerTarget);
    });

    if (puppets.size > 0) rafId = global.requestAnimationFrame(tick);
    else rafId = 0;
  }

  function ensureRunning() {
    if (rafId || puppets.size === 0) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    lastTs = 0;
    rafId = global.requestAnimationFrame(tick);
  }

  function bindGlobalListeners() {
    if (listenersBound || typeof window === 'undefined' || typeof document === 'undefined') return;
    listenersBound = true;

    window.addEventListener('pointermove', e => {
      const w = window.innerWidth || 1280;
      const h = window.innerHeight || 800;
      pointerTarget.x = clamp((e.clientX / w - 0.5) * 2, -1, 1);
      pointerTarget.y = clamp((e.clientY / h - 0.5) * 2, -1, 1);
    }, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        lastTs = 0;
      } else if (puppets.size > 0) {
        ensureRunning();
      }
    });

    window.addEventListener('resize', () => {
      puppets.forEach(p => p.resize());
    }, { passive: true });

    let typingResetTimer = null;
    document.addEventListener('focusin', e => {
      if (e.target && (e.target.id === 'chatInput' || e.target.id === 'prChatInput')) {
        if (currentContext === 'idle') currentContext = 'user_typing';
      }
    });
    document.addEventListener('input', e => {
      if (e.target && (e.target.id === 'chatInput' || e.target.id === 'prChatInput')) {
        if (!currentTalking && currentContext !== 'thinking') {
          currentContext = 'user_typing';
          clearTimeout(typingResetTimer);
          typingResetTimer = setTimeout(() => {
            if (currentContext === 'user_typing') currentContext = 'idle';
          }, 3200);
        }
      }
    });
    document.addEventListener('focusout', e => {
      if (e.target && (e.target.id === 'chatInput' || e.target.id === 'prChatInput')) {
        if (currentContext === 'user_typing') currentContext = 'idle';
      }
    });
  }

  const AvatarEngine = {
    CATALOG: AVATAR_CATALOG,
    MOOD_PROFILES,
    getModelMeta,
    getByCategory(cat) {
      return AVATAR_CATALOG.filter(m => m.category === cat);
    },
    mount(containerOrId, modelId, opts = {}) {
      bindGlobalListeners();
      const el = typeof containerOrId === 'string' ? document.getElementById(containerOrId) : containerOrId;
      if (!el) return null;
      const cid = el.id || ('av_' + Math.random().toString(36).slice(2, 7));
      if (!el.id) el.id = cid;

      let puppet = puppets.get(cid);
      if (puppet && puppet.containerEl === el && !puppet.destroyed && el.querySelector('.live-avatar-stage')) {
        puppet.setModel(modelId);
        if (opts.mood) puppet.setMood(opts.mood);
        puppet.resize();
        ensureRunning();
        return puppet;
      }

      if (puppet) {
        puppet.destroy();
        puppets.delete(cid);
      }
      puppet = new LiveAvatarPuppet(el, modelId, opts);
      if (opts.mood) puppet.setMood(opts.mood);
      puppets.set(cid, puppet);
      ensureRunning();
      return puppet;
    },
    unmount(containerId) {
      const p = puppets.get(containerId);
      if (p) {
        p.destroy();
        puppets.delete(containerId);
      }
    },
    setModel(modelId) {
      puppets.forEach(p => p.setModel(modelId));
    },
    setMood(mood) {
      puppets.forEach(p => p.setMood(mood));
    },
    setContextState(ctx) {
      currentContext = ctx || 'idle';
    },
    setTalking(active) {
      currentTalking = !!active;
      if (currentTalking) currentContext = 'talking';
      else if (currentContext === 'talking') currentContext = 'idle';
    },
    triggerTapReaction(containerId) {
      if (containerId && puppets.has(containerId)) {
        puppets.get(containerId).triggerTapReaction();
      } else {
        puppets.forEach(p => p.triggerTapReaction());
      }
    },
    getDiagnostics() {
      const activeList = [];
      puppets.forEach(p => activeList.push({
        id: p.id, model: p.meta.id, category: p.meta.category, framing: p.meta.framing,
        webgl: !!p.glRenderer, canvasPainted: p.canvasPainted, mood: p.mood
      }));
      return {
        catalogCount: AVATAR_CATALOG.length,
        activeInstances: activeList.length,
        instances: activeList,
        fps: Math.round(fpsAvg)
      };
    }
  };

  global.AvatarEngine = AvatarEngine;
})(typeof window !== 'undefined' ? window : globalThis);
// === [BITIS: LIVE_AVATAR_ENGINE] ===
