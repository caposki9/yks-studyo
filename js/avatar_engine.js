// =========================================================
// MODUL: avatar_engine.js — 60 FPS Live-Puppet Yüz & Vücut Animasyon Motoru
// • WebGL 2D Üçgen Izgara Deformasyonu (28x34 = 1.904 üçgen) + Otomatik Canvas 2D Yedek
// • Piksel Hassasiyetinde Kalibre Edilmiş Yüz Landmark Haritası (6 Karakter: 3 Praktika 3D + 3 Anime)
// • Organik Asimetrik Göz Kırpma + Mikro-Sakkad + Bağlam Farkındalıklı Bakış (yazarken/düşünürken/konuşurken)
// • Çok Bantlı FFT Ses-Dudak & Çene Senkronizasyonu (Gemini TTS + SpeechSynthesis onboundary)
// • 4.2 sn Doğal Nefes + Yay-Sönümleyici (Spring-Damper) Saç & Omuz Fiziği + Duygu Mikro-İfadeleri
// • document.hidden CPU Tasarrufu & devicePixelRatio Yüksek Keskinlik
// =========================================================

// === [BASLA: LIVE_AVATAR_ENGINE] ===
(function (global) {
  'use strict';

  // Piksel koordinat gridinden milimetrik ölçülüp görsel olarak doğrulanmış landmark haritası (0.0–1.0 normalize)
  const AVATAR_CATALOG = [
    // --- KATEGORİ 1: PRAKTİKA 3D (Stilize Yarı-Gerçekçi 3D Stüdyo Avatarları) ---
    {
      id: 'maya_3d',
      category: 'praktika_3d',
      name: 'Maya',
      tag: 'Praktika 3D • Sıcak & Samimi Eğitmen',
      src: 'assets/characters/maya_3d.png',
      facePos: '50% 24%',
      defaultVoice: 'Sulafat',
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
      fallbackPalette: {
        lid: [222, 174, 152],
        lidShadow: [176, 126, 108],
        lash: [48, 28, 22],
        lip: [194, 118, 108],
        blush: [232, 115, 118]
      }
    },
    {
      id: 'claire_3d',
      category: 'praktika_3d',
      name: 'Claire',
      tag: 'Praktika 3D • Zarif & Özgüvenli Koç',
      src: 'assets/characters/claire_3d.png',
      facePos: '50% 26%',
      defaultVoice: 'Aoede',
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
      fallbackPalette: {
        lid: [228, 184, 165],
        lidShadow: [178, 132, 115],
        lash: [40, 26, 22],
        lip: [204, 120, 108],
        blush: [235, 118, 124]
      }
    },
    {
      id: 'leo_3d',
      category: 'praktika_3d',
      name: 'Leo',
      tag: 'Praktika 3D • Enerjik Erkek Mentor',
      src: 'assets/characters/leo_3d.png',
      facePos: '50% 26%',
      defaultVoice: 'Orus',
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
      fallbackPalette: {
        lid: [224, 179, 152],
        lidShadow: [174, 128, 104],
        lash: [44, 30, 22],
        lip: [192, 128, 114],
        blush: [226, 120, 112]
      }
    },

    // --- KATEGORİ 2: MODERN ANİME (Keskin Live2D / Webtoon Stüdyo İllüstrasyonu) ---
    {
      id: 'hana_anime',
      category: 'anime',
      name: 'Hana',
      tag: 'Anime • Kızıl Bob & Yakut Gözler',
      src: 'assets/characters/hana_anime.png',
      facePos: '50% 30%',
      defaultVoice: 'Leda',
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
      fallbackPalette: {
        lid: [252, 234, 224],
        lidShadow: [224, 184, 174],
        lash: [62, 24, 34],
        lip: [224, 146, 140],
        blush: [255, 130, 152]
      }
    },
    {
      id: 'sora_anime',
      category: 'anime',
      name: 'Sora',
      tag: 'Anime • Webtoon Denim & Safir Gözler',
      src: 'assets/characters/sora_anime.png',
      facePos: '50% 27%',
      defaultVoice: 'Despina',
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
      fallbackPalette: {
        lid: [250, 224, 212],
        lidShadow: [216, 174, 162],
        lash: [48, 34, 42],
        lip: [224, 134, 130],
        blush: [252, 126, 136]
      }
    },
    {
      id: 'vera_anime',
      category: 'anime',
      name: 'Vera',
      tag: 'Anime • Gümüş Saç & Kızıl Gözler',
      src: 'assets/characters/vera_anime.png',
      facePos: '50% 29%',
      defaultVoice: 'Vindemiatrix',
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
      fallbackPalette: {
        lid: [252, 236, 228],
        lidShadow: [218, 186, 178],
        lash: [56, 30, 36],
        lip: [224, 148, 138],
        blush: [250, 128, 146]
      }
    }
  ];

  // Duygu profil tablosu (kaş, yanak gülümseme yükselmesi, kızarma, göz kısma, kafa eğimi, canlılık)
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

  // Paylaşımlı görsel & renk örnekleme önbelleği (her PNG 1 kez yüklenir)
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
    return AVATAR_CATALOG.find(m => m.id === modelId) || AVATAR_CATALOG[0];
  }

  // Karakterin gerçek PNG piksellerinden göz kapağı, kirpik ve dudak rengini otomatik örnekle
  function samplePaletteFromImage(img, meta) {
    const fb = meta.fallbackPalette;
    try {
      const c = document.createElement('canvas');
      const sw = 256;
      const sh = Math.round((img.naturalHeight || meta.height) / (img.naturalWidth || meta.width) * sw);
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

      // Göz üstü kapağı derisi: sol ve sağ gözün hemen üstünden örnekle
      const lidL = avgPatch(lm.leftEye.x, lm.leftEye.y - lm.leftEye.ry * 1.45, 2);
      const lidR = avgPatch(lm.rightEye.x, lm.rightEye.y - lm.rightEye.ry * 1.45, 2);
      const lid = (lidL && lidR)
        ? [Math.round((lidL[0] + lidR[0]) / 2), Math.round((lidL[1] + lidR[1]) / 2), Math.round((lidL[2] + lidR[2]) / 2)]
        : (lidL || lidR || fb.lid);

      const lidShadow = [
        Math.max(0, Math.round(lid[0] * 0.80)),
        Math.max(0, Math.round(lid[1] * 0.74)),
        Math.max(0, Math.round(lid[2] * 0.72))
      ];

      // Dudak ortası rengi
      const lip = avgPatch(lm.mouth.x, lm.mouth.y + lm.mouth.h * 0.15, 2) || fb.lip;

      return {
        lid,
        lidShadow,
        lash: fb.lash,
        lip,
        blush: fb.blush
      };
    } catch (e) {
      return fb;
    }
  }

  function loadAvatarAsset(modelId) {
    const meta = getModelMeta(modelId);
    if (imageCache.has(meta.id)) return imageCache.get(meta.id);
    const entry = {
      meta,
      img: null,
      loaded: false,
      palette: meta.fallbackPalette,
      listeners: []
    };
    imageCache.set(meta.id, entry);

    if (typeof Image !== 'undefined') {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        entry.img = img;
        entry.loaded = true;
        entry.palette = samplePaletteFromImage(img, meta);
        entry.listeners.forEach(fn => { try { fn(entry); } catch (e) {} });
        entry.listeners = [];
      };
      img.onerror = () => {
        entry.loaded = false;
      };
      img.src = meta.src;
    }
    return entry;
  }

  // =========================================================
  // WEBGL 2D TRIANGLE MESH RENDERER (ZERO SEAMS, 60 FPS GPU)
  // =========================================================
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
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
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
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        texReady = true;
      },
      render(positions, width, height) {
        if (!texReady) return;
        gl.viewport(0, 0, width, height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, positions);
        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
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

  // =========================================================
  // LIVE PUPPET INSTANCE (60 FPS PHYSICS + DEFORMATION + 2D OVERLAY)
  // =========================================================
  class LiveAvatarPuppet {
    constructor(containerEl, modelId, opts = {}) {
      this.containerEl = containerEl;
      this.id = containerEl.id || ('av_' + Math.random().toString(36).slice(2, 7));
      this.opts = opts;
      this.mood = opts.mood || 'normal';
      this.contextState = 'idle'; // 'idle' | 'user_typing' | 'thinking' | 'speaking'
      this.destroyed = false;
      this.active = true;

      // Global audio lip-sync targets
      this.audioOpen = 0;
      this.audioWide = 0;
      this.audioEnergy = 0;
      this.audioSpeaking = false;

      // Smoothed real-time rig state
      this.t = Math.random() * 12;
      this.curMood = { ...MOOD_PROFILES.normal };

      // Eye blink state (asymmetric organic curve + occasional double blink)
      this.blinkL = 0;
      this.blinkR = 0;
      this.blinkPhase = -1; // -1 = idle, 0..1 = active blink timeline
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

      // Smoothed lip-sync rig
      this.mouthOpen = 0;
      this.mouthWide = 0;
      this.talkNod = 0;
      this.talkPhase = 0;

      // Vertex scratch buffer (28x34 grid)
      this.vCount = (GRID_COLS + 1) * (GRID_ROWS + 1);
      this.positions = new Float32Array(this.vCount * 2);

      // Build DOM dual-canvas stage
      this.containerEl.innerHTML = '';
      this.stage = document.createElement('div');
      this.stage.className = 'live-avatar-stage';
      this.stage.innerHTML = `
        <div class="live-avatar-aura"></div>
        <canvas class="live-avatar-mesh-canvas"></canvas>
        <canvas class="live-avatar-fx-canvas"></canvas>
        <div class="live-avatar-shadow"></div>
        <div class="live-avatar-mood-badge" aria-hidden="true"></div>
      `;
      this.containerEl.appendChild(this.stage);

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
      this.asset = loadAvatarAsset(meta.id);
      this.tapBounceVel = 2.6; // Cute entrance spring bounce!

      const onReady = entry => {
        if (this.destroyed || this.meta.id !== entry.meta.id) return;
        if (this.glRenderer && entry.img) this.glRenderer.uploadTexture(entry.img);
        this.resize();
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

    resize() {
      if (this.destroyed || !this.stage) return;
      const rect = this.stage.getBoundingClientRect();
      const cssW = Math.max(120, Math.round(rect.width || 220));
      const cssH = Math.max(150, Math.round(rect.height || 280));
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

      // Fit bust image cleanly bottom-anchored with room for head sway/breathing at top & sides
      const imgW = (this.asset && this.asset.img && this.asset.img.naturalWidth) || this.meta.width || 660;
      const imgH = (this.asset && this.asset.img && this.asset.img.naturalHeight) || this.meta.height || 860;
      const imgAspect = imgW / imgH;
      const boxAspect = pw / ph;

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
        y: ph - dh, // Anchored cleanly at bottom!
        w: dw,
        h: dh
      };
    }

    // Core normalized 2D mesh vertex deformation function (shared identically by WebGL mesh & 2D facial overlay!)
    deformUV(u, v, state) {
      const lm = this.meta.landmarks;
      let x = u;
      let y = v;

      // 1) 4.2s Doğal Nefes Döngüsü (göğüs/omuz yükselmesi + hafif göğüs kafesi genişlemesi)
      const torsoMask = smoothstep(lm.neck.y - 0.04, lm.shoulders.y + 0.06, v);
      const chestMask = smoothstep(lm.neck.y, lm.shoulders.y + 0.08, v) * (1 - smoothstep(0.84, 0.99, v));
      const breathRise = state.breath * 0.0085 * torsoMask;
      const breathExpand = state.breath * 0.0050 * chestMask * (u - 0.5) * 2.0;
      y -= breathRise;
      x += breathExpand;

      // Omuz/kıyafet yaylı ikincil salınımı
      const shoulderEdge = chestMask * Math.min(1, Math.abs(u - 0.5) * 2.2);
      x += state.hairSpringX * 0.009 * shoulderEdge;
      y += state.hairSpringY * 0.006 * shoulderEdge;

      // 2) Kafa Bölgesi Maskesi (boyundan yukarı yumuşak geçiş)
      const headMask = 1 - smoothstep(lm.chin.y - 0.01, lm.shoulders.y + 0.015, v);
      const headCenterX = 0.5;
      const headCenterY = (lm.leftEye.y + lm.chin.y) * 0.5;

      // Faz gecikmeli nefes takibi + konuşma vurgusu kafa sallama + tıklama zıplaması
      const headVertical = (-state.breathDelayed * 0.0068 + state.talkNod * 0.013 - state.tapBounce * 0.016) * headMask;
      y += headVertical;

      // 3) 3D Perspektif Kafa Dönüşü (Yaw / Pitch / Roll) — Yüz merkezi kenarlardan daha çok kayar!
      if (headMask > 0.001) {
        const dx = u - headCenterX;
        const dy = v - headCenterY;
        const rFace = Math.hypot(dx / 0.24, dy / 0.21);
        const depthFactor = 0.55 + 0.65 * Math.exp(-rFace * rFace * 1.15);

        // 3D Yaw & Pitch
        x += state.headYaw * 0.028 * depthFactor * headMask;
        y += state.headPitch * 0.022 * depthFactor * headMask;

        // Roll (Baş eğimi — boyun tabanından döner)
        const pivotX = lm.neck.x;
        const pivotY = lm.neck.y + 0.02;
        const ang = state.headTilt * headMask;
        const cosA = Math.cos(ang), sinA = Math.sin(ang);
        const rx = x - pivotX;
        const ry = y - pivotY;
        x = pivotX + rx * cosA - ry * sinA;
        y = pivotY + rx * sinA + ry * cosA;
      }

      // Öne eğilme (yazarken / heyecanlı / odaklı modda hafif zoom & öne geliş)
      if (Math.abs(state.lean) > 0.001) {
        const leanWeight = 0.35 + 0.65 * headMask;
        const sc = 1 + state.lean * 0.042 * leanWeight;
        x = 0.5 + (x - 0.5) * sc;
        y = 0.92 + (y - 0.92) * sc + state.lean * 0.006 * headMask;
      }

      // 4) Saç Uçları Yay-Sönümleyici (Spring-Damper) Fiziği
      for (let i = 0; i < lm.hairTips.length; i++) {
        const ht = lm.hairTips[i];
        const d2 = ((u - ht.x) * (u - ht.x) + (v - ht.y) * (v - ht.y)) / (ht.r * ht.r);
        if (d2 < 3.2) {
          const w = Math.exp(-d2 * 1.6);
          x += state.hairSpringX * 0.022 * w;
          y += state.hairSpringY * 0.014 * w;
        }
      }

      // 5) Göz Kırpma & Bakış Mesh Mikro-Deformasyonu (her iki göz ayrı!)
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
          // Göz bebeği mikro-bakış kayması (yalnızca göz iç bölgesi)
          const irisW = Math.exp(-(((u - e.x) / (e.rx * 0.78)) ** 2 + ((v - e.y) / (e.ry * 0.85)) ** 2) * 2.2);
          x += state.gazeX * e.rx * 0.24 * irisW * (1 - bl * 0.8);
          y += state.gazeY * e.ry * 0.26 * irisW * (1 - bl * 0.8);

          // Kırpma & kısma sırasında üst kapak aşağı, alt kapak hafif yukarı sıkışır
          const totalClose = clamp(bl + state.squint * 0.24, -0.15, 1.0);
          if (v < e.y) {
            y += totalClose * e.ry * 0.72 * ew;
          } else {
            y -= totalClose * e.ry * 0.22 * ew;
          }
        }
      }

      // 6) Kaş İfade Bükümü (Kaldırma / Çatma / Asimetrik Şakacı-Düşünceli)
      const brows = [
        { b: lm.leftBrow, lift: state.browL, side: -1 },
        { b: lm.rightBrow, lift: state.browR, side: 1 }
      ];
      for (let i = 0; i < 2; i++) {
        const b = brows[i].b;
        const bx = (u - b.x) / (b.w * 0.78);
        const by = (v - b.y) / 0.032;
        const bd2 = bx * bx + by * by;
        if (bd2 < 3.0) {
          const bw = Math.exp(-bd2 * 1.5);
          y -= brows[i].lift * 0.0135 * bw;
          // İç kaş çatma (focus/angry/shy)
          const innerMask = smoothstep(0.0, 0.7, -bx * brows[i].side);
          x -= brows[i].side * state.browPinch * 0.008 * bw * innerMask;
          y += state.browPinch * 0.005 * bw * innerMask;
        }
      }

      // 7) Gülümseme Yanak Yükselmesi (Duchenne Smile — yanaklar hafifçe yukarı-dışa kalkar)
      if (state.cheek > 0.01) {
        const lcx = (u - (lm.leftEye.x - 0.02)) / 0.095;
        const lcy = (v - (lm.leftEye.y + 0.072)) / 0.062;
        const rcx = (u - (lm.rightEye.x + 0.02)) / 0.095;
        const rcy = (v - (lm.rightEye.y + 0.072)) / 0.062;
        const cwL = Math.exp(-(lcx * lcx + lcy * lcy) * 1.5);
        const cwR = Math.exp(-(rcx * rcx + rcy * rcy) * 1.5);
        y -= state.cheek * 0.0085 * (cwL + cwR);
        x += state.cheek * 0.0045 * (cwR - cwL);
      }

      // 8) Gerçek Ses-Dudak & Çene Deformasyonu (Lip-Sync Jaw Drop + Vowel Width!)
      const m = lm.mouth;
      const openAmt = state.mouthOpen;
      const wideAmt = state.mouthWide;
      if (openAmt > 0.004 || Math.abs(wideAmt) > 0.01) {
        // Alt dudak ve çene düşmesi (ağzın hemen altından çene altına kadar yumuşak çekim)
        const jx = (u - m.x) / (m.w * 1.15);
        const jy = (v - (m.y + 0.026)) / ((lm.chin.y - m.y) * 1.25);
        if (v > m.y - 0.006 && v < lm.neck.y + 0.02) {
          const jd2 = jx * jx + jy * jy;
          if (jd2 < 3.5) {
            const jw = Math.exp(-jd2 * 1.25) * smoothstep(m.y - 0.006, m.y + 0.012, v);
            y += openAmt * 0.032 * jw;
          }
        }
        // Üst dudak çok hafif kalkar
        const ux = (u - m.x) / (m.w * 0.75);
        const uy = (v - (m.y - 0.008)) / 0.018;
        const ud2 = ux * ux + uy * uy;
        if (ud2 < 2.5) {
          y -= openAmt * 0.0055 * Math.exp(-ud2 * 1.8);
        }
        // Dudak köşeleri genişleme/yuvarlama ('A-E-O-U' formu + gülümseme köşeleri)
        const mx = (u - m.x) / (m.w * 0.92);
        const my = (v - m.y) / 0.032;
        const md2 = mx * mx + my * my;
        if (md2 < 3.0) {
          const mw = Math.exp(-md2 * 1.45);
          x += Math.sign(u - m.x) * Math.min(1, Math.abs(mx)) * wideAmt * 0.014 * mw;
          // Gülümsemede dudak köşeleri hafif yukarı kıvrılır
          if (state.cheek > 0.1) {
            y -= Math.min(1, Math.abs(mx)) * state.cheek * 0.0055 * mw;
          }
        }
      }

      return { x, y };
    }

    // Normalized image UV -> Canvas Pixel coordinates
    uvToCanvasPx(deformedUV) {
      return {
        x: this.drawRect.x + deformedUV.x * this.drawRect.w,
        y: this.drawRect.y + deformedUV.y * this.drawRect.h
      };
    }

    step(dt, pointerNorm) {
      if (this.destroyed || !this.active) return;
      this.t += dt;

      // 1) Mood smooth interpolation
      const targetMood = MOOD_PROFILES[this.mood] || MOOD_PROFILES.normal;
      const mSpd = 5.2;
      for (const k in targetMood) {
        this.curMood[k] = expSmooth(this.curMood[k], targetMood[k], mSpd, dt);
      }

      // 2) 4.2 saniyelik doğal nefes döngüsü
      const breathFreq = (Math.PI * 2) / 4.2;
      const breath = Math.sin(this.t * breathFreq) * 0.72 + Math.sin(this.t * breathFreq * 2 - 0.7) * 0.18;
      const breathDelayed = Math.sin((this.t - 0.28) * breathFreq) * 0.72 + Math.sin((this.t - 0.28) * breathFreq * 2 - 0.7) * 0.18;

      // 3) Organik Asimetrik Göz Kırpma (2.5–5.5 sn aralık + %16 çift kırpma + tıklama göz kırpma)
      if (this.winkTimer > 0) {
        this.winkTimer = Math.max(0, this.winkTimer - dt);
      }
      if (this.blinkPhase >= 0) {
        this.blinkPhase += dt / this.blinkDur;
        if (this.blinkPhase >= 1) {
          this.blinkPhase = -1;
          this.blinkL = 0;
          this.blinkR = 0;
          if (this.pendingDoubleBlink) {
            this.pendingDoubleBlink = false;
            this.blinkNextAt = 0.14; // Doğal hızlı çift kırpma!
          } else {
            const sleepyFactor = this.mood === 'sleepy' ? 0.65 : 1.0;
            this.blinkNextAt = (2.5 + Math.random() * 3.0) * sleepyFactor;
          }
        } else {
          // Asimetrik eğri: 0..0.28 hızlı iniş, 0.28..0.41 anlık kapalı kalış, 0.41..1.0 yumuşak elastik açılış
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
        // Tıklamada sevimli tek göz kırpma (wink!)
        if (this.winkTimer > 0) {
          const wt = Math.sin((this.winkTimer / 0.34) * Math.PI);
          this.blinkR = Math.max(this.blinkR, wt);
        }
      }

      // 4) İnsan Benzeri Mikro-Sakkadlar & Bağlam Farkındalıklı Bakış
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
        // Kullanıcı mesaj yazarken karakter hafifçe öne eğilip mesaj alanına bakar
        tgtGazeX = -0.22 + this.saccadeX * 0.4;
        tgtGazeY = 0.45 + this.saccadeY * 0.3;
        tgtYaw = -0.18;
        tgtPitch = 0.22;
        tgtTilt = 0.045;
        tgtLean = Math.max(tgtLean, 0.34);
      } else if (this.contextState === 'thinking' || this.mood === 'thinking') {
        // AI düşünürken gözler hafif yukarı-yana kayar, baş düşünceli eğilir
        tgtGazeX = 0.52 + Math.sin(this.t * 1.2) * 0.14;
        tgtGazeY = -0.48 + Math.cos(this.t * 0.9) * 0.10;
        tgtYaw = 0.26;
        tgtPitch = -0.24;
        tgtTilt = 0.10;
      } else if (this.audioSpeaking || this.contextState === 'speaking') {
        // Konuşurken doğrudan kullanıcıyla sıcak göz teması + doğal vurgu
        tgtGazeX = pointerNorm.x * 0.28 + this.saccadeX * 0.35;
        tgtGazeY = pointerNorm.y * 0.20 + this.saccadeY * 0.25;
        tgtYaw = pointerNorm.x * 0.25 + Math.sin(this.t * 1.7) * 0.14;
        tgtPitch = pointerNorm.y * 0.18 + Math.sin(this.t * 2.1) * 0.08;
        tgtLean = Math.max(tgtLean, 0.24);
      }

      this.gazeX = expSmooth(this.gazeX, clamp(tgtGazeX, -1, 1), 11.0, dt);
      this.gazeY = expSmooth(this.gazeY, clamp(tgtGazeY, -1, 1), 11.0, dt);
      this.headYaw = expSmooth(this.headYaw, clamp(tgtYaw, -1, 1), 4.6, dt);
      this.headPitch = expSmooth(this.headPitch, clamp(tgtPitch, -1, 1), 4.6, dt);
      this.headTilt = expSmooth(this.headTilt, clamp(tgtTilt, -0.22, 0.22), 4.2, dt);
      this.lean = expSmooth(this.lean, clamp(tgtLean, -0.35, 0.65), 4.5, dt);

      // 5) Gerçek Zamanlı Ses-Dudak & Konuşma Vurgusu Kafa Sallama
      let tgtOpen = this.audioSpeaking ? clamp(this.audioOpen, 0, 1) : 0;
      let tgtWide = this.audioSpeaking
        ? clamp(this.audioWide, -0.85, 0.95)
        : this.curMood.smileWide;

      // Şaşkın/gülme modunda hafif ağız aralığı (konuşmuyorken bile)
      if (!this.audioSpeaking) {
        if (this.mood === 'surprised') tgtOpen = 0.34;
        else if (this.mood === 'laughing') tgtOpen = 0.38 + Math.sin(this.t * 9.5) * 0.14;
      }

      const openSpd = tgtOpen > this.mouthOpen ? 26.0 : 15.0; // Hızlı açılış, yumuşak kapanış!
      this.mouthOpen = expSmooth(this.mouthOpen, tgtOpen, openSpd, dt);
      this.mouthWide = expSmooth(this.mouthWide, tgtWide, 14.0, dt);

      if (this.audioSpeaking) {
        this.talkPhase += dt * (4.2 + this.audioEnergy * 4.5);
        const tgtNod = Math.sin(this.talkPhase) * (0.28 + this.audioEnergy * 0.65);
        this.talkNod = expSmooth(this.talkNod, tgtNod, 10.0, dt);
      } else {
        this.talkNod = expSmooth(this.talkNod, 0, 5.5, dt);
      }

      // 6) İkincil Fizik — Yay-Sönümleyici (Spring-Damper) Saç & Omuz Salınımı + Tıklama Zıplaması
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

      // Tıklama yaylı tepkisi
      const fTap = -135.0 * this.tapBounce - 12.0 * this.tapBounceVel;
      this.tapBounceVel += fTap * dt;
      this.tapBounce = clamp(this.tapBounce + this.tapBounceVel * dt, -0.8, 1.2);

      // Render both layers synchronized to identical deform state
      const rigState = {
        breath,
        breathDelayed,
        headYaw: this.headYaw,
        headPitch: this.headPitch,
        headTilt: this.headTilt,
        lean: this.lean,
        hairSpringX: this.hairSpringX,
        hairSpringY: this.hairSpringY,
        tapBounce: this.tapBounce,
        blinkL: this.blinkL,
        blinkR: this.blinkR,
        gazeX: this.gazeX,
        gazeY: this.gazeY,
        squint: this.curMood.squint,
        browL: this.curMood.browL,
        browR: this.curMood.browR,
        browPinch: this.curMood.browPinch,
        cheek: this.curMood.cheek,
        blush: this.curMood.blush,
        mouthOpen: this.mouthOpen,
        mouthWide: this.mouthWide,
        talkNod: this.talkNod
      };

      this.renderFrame(rigState);
    }

    renderFrame(st) {
      if (!this.asset || !this.asset.loaded || !this.asset.img) return;
      const dr = this.drawRect;
      const invW = 1 / this.pixelW;
      const invH = 1 / this.pixelH;

      // 1) Katman 1: WebGL 2D Mesh (1.904 üçgen) veya Canvas 2D Yedek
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
        this.glRenderer.render(this.positions, this.pixelW, this.pixelH);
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
      }

      // 2) Katman 2: Milimetrik Yüz Mikro-Detayları (Göz Kapağı Kırpma + Dudak/Ağız İçi + Yanak Kızarması + Işıltı)
      this.renderFacialOverlay(st);
    }

    renderFacialOverlay(st) {
      const ctx = this.fxCtx;
      if (!ctx) return;
      ctx.clearRect(0, 0, this.pixelW, this.pixelH);

      const lm = this.meta.landmarks;
      const pal = this.asset.palette || this.meta.fallbackPalette;
      const dr = this.drawRect;
      const pt = (u, v) => this.uvToCanvasPx(this.deformUV(u, v, st));

      // A) Sıcak Yanak Kızarması (shy / love / happy / affectionate)
      if (st.blush > 0.08) {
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

      // B) Göz Kırpma — Gerçek Ten Renginden Örneklenmiş Üst Göz Kapağı + Doğal Kirpik Yayı
      const eyeDefs = [
        { e: lm.leftEye, blink: clamp(st.blinkL + Math.max(0, st.squint) * 0.24, 0, 1), side: -1 },
        { e: lm.rightEye, blink: clamp(st.blinkR + Math.max(0, st.squint) * 0.24, 0, 1), side: 1 }
      ];
      const [lr, lg, lb] = pal.lid;
      const [sr, sg, sb] = pal.lidShadow;
      const [kr, kg, kb] = pal.lash;

      for (const item of eyeDefs) {
        const e = item.e;
        const center = pt(e.x, e.y);
        const rx = e.rx * dr.w * 1.12;
        const ry = e.ry * dr.h * 1.18;

        // Canlı göz ışıltısı (gözler açıkken bakışla kayar)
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
          const archCurve = lerp(-ry * 0.65, ry * 0.42, bl); // Açıkken yukarı kemer, kapandığında zarif aşağı gülümseme/kapak eğrisi!

          ctx.save();
          ctx.rotate(st.headTilt * 0.85);
          // Kapağı göz çevresine yumuşakça kırp
          ctx.beginPath();
          ctx.ellipse(center.x, center.y - ry * 0.05, rx * 1.12, ry * 1.22, 0, 0, Math.PI * 2);
          ctx.clip();

          // Ten rengi üst göz kapağı dolgu gradyanı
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

          // Kapak katlanma gölgesi
          if (bl > 0.25) {
            ctx.strokeStyle = `rgba(${sr},${sg},${sb},${(bl * 0.42).toFixed(3)})`;
            ctx.lineWidth = Math.max(1.1, dr.w * 0.0032);
            ctx.beginPath();
            ctx.moveTo(center.x - rx * 0.86, lidEdgeY - ry * 0.55);
            ctx.quadraticCurveTo(center.x, lidEdgeY - ry * 0.82, center.x + rx * 0.86, lidEdgeY - ry * 0.55);
            ctx.stroke();
          }

          // Doğal kavisli kirpik çizgisi
          ctx.strokeStyle = `rgba(${kr},${kg},${kb},${Math.min(0.95, 0.45 + bl * 0.55).toFixed(3)})`;
          ctx.lineWidth = Math.max(1.6, dr.w * (this.meta.styleType === 'anime' ? 0.0068 : 0.0046));
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(center.x - rx * 0.98, lidEdgeY - ry * 0.04);
          ctx.quadraticCurveTo(center.x, lidEdgeY + archCurve, center.x + rx * 0.98, lidEdgeY - ry * 0.04);
          ctx.stroke();

          // Alt kapak hafif yükselmesi tam kapanışta boşluk bırakmaz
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

      // C) Gerçek Zamanlı Ses-Dudak Ağız İçi Katmanı (A-E-O-U Vokal Formu + Diş & Dil Derinliği)
      if (st.mouthOpen > 0.045) {
        const m = lm.mouth;
        const mCenter = pt(m.x, m.y + st.mouthOpen * 0.008);
        const vowelRound = clamp(1 - st.mouthWide * 0.38, 0.62, 1.32); // O/U daralıp yuvarlaklaşır, E/A genişler
        const halfW = m.w * dr.w * (0.42 + st.mouthOpen * 0.14) * clamp(1 + st.mouthWide * 0.24, 0.72, 1.24);
        const halfH = Math.max(1.5, m.h * dr.h * (0.25 + st.mouthOpen * 1.18) * vowelRound);
        const [pr, pg, pb] = pal.lip;

        ctx.save();
        ctx.translate(mCenter.x, mCenter.y);
        ctx.rotate(st.headTilt * 0.9);

        // Anatomik dudak açıklığı yolu (üst dudak Cupid's bow + yuvarlak alt dudak)
        const traceMouthPath = (scaleX = 1, scaleY = 1) => {
          const hw = halfW * scaleX;
          const hh = halfH * scaleY;
          ctx.beginPath();
          ctx.moveTo(-hw, -hh * 0.08);
          ctx.bezierCurveTo(-hw * 0.45, -hh * 0.95, hw * 0.45, -hh * 0.95, hw, -hh * 0.08);
          ctx.bezierCurveTo(hw * 0.62, hh * 1.18, -hw * 0.62, hh * 1.18, -hw, -hh * 0.08);
          ctx.closePath();
        };

        // 1) Dış dudak yumuşak gölge kenarı (gerçek dudak renginden!)
        ctx.fillStyle = `rgba(${Math.max(0, pr - 36)},${Math.max(0, pg - 32)},${Math.max(0, pb - 28)},${Math.min(0.88, st.mouthOpen * 1.1).toFixed(3)})`;
        traceMouthPath(1.09, 1.18);
        ctx.fill();

        // 2) Ağız içi derinlik (clip + gradyan)
        traceMouthPath(1.0, 1.0);
        ctx.save();
        ctx.clip();

        const cavGrad = ctx.createLinearGradient(0, -halfH, 0, halfH * 1.15);
        cavGrad.addColorStop(0, '#290c14');
        cavGrad.addColorStop(0.55, '#4d1826');
        cavGrad.addColorStop(1, '#7c2b3c');
        ctx.fillStyle = cavGrad;
        ctx.fillRect(-halfW * 1.2, -halfH * 1.3, halfW * 2.4, halfH * 2.6);

        // 3) Yumuşak üst diş ışıltısı (yalnızca yeterince açık 'A'/'E' seslilerinde)
        if (st.mouthOpen > 0.16 && st.mouthWide > -0.35) {
          const teethAlpha = clamp((st.mouthOpen - 0.14) * 1.6, 0, 0.86);
          ctx.fillStyle = `rgba(255,249,246,${teethAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(0, -halfH * 0.62, halfW * 0.72, Math.max(1.5, halfH * 0.42), 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // 4) Yumuşak dil eğrisi (alt ağız içinde doğal derinlik)
        if (st.mouthOpen > 0.24) {
          const tAlpha = clamp((st.mouthOpen - 0.22) * 1.4, 0, 0.72);
          ctx.fillStyle = `rgba(210,104,116,${tAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(0, halfH * 0.82, halfW * 0.62, halfH * 0.56, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // 5) Alt dudak doğal ışık kenarı (dudağın gerçekten açıldığını vurgular)
        ctx.strokeStyle = `rgba(${Math.min(255, pr + 26)},${Math.min(255, pg + 20)},${Math.min(255, pb + 18)},${Math.min(0.72, st.mouthOpen * 0.9).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.2, dr.w * 0.0042);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-halfW * 0.68, halfH * 0.92);
        ctx.quadraticCurveTo(0, halfH * 1.24, halfW * 0.68, halfH * 0.92);
        ctx.stroke();

        ctx.restore();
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

  // =========================================================
  // GLOBAL 60 FPS ENGINE MANAGER (TEK RAF DÖNGÜSÜ + VISIBILITY PAUSE)
  // =========================================================
  const puppets = new Map(); // containerId -> LiveAvatarPuppet
  let rafId = 0;
  let lastTs = 0;
  let fpsAvg = 60;
  let pointerTarget = { x: 0, y: 0 };
  let currentContext = 'idle';
  let currentLipSync = { open: 0, wide: 0, energy: 0, speaking: false };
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
    const dt = clamp(rawDt, 0.004, 0.05); // Delta-time korumalı 60 FPS adımı
    if (rawDt > 0.001) fpsAvg = fpsAvg * 0.92 + (1 / rawDt) * 0.08;

    let anyActive = false;
    puppets.forEach(p => {
      if (p.destroyed || !p.containerEl || !p.containerEl.isConnected) {
        p.destroy();
        puppets.delete(p.id);
        return;
      }
      // Yalnızca görünür olan kapsayıcıları işle (kapalı modal CPU yemez!)
      const rect = p.containerEl.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return;

      anyActive = true;
      p.contextState = currentContext;
      p.audioOpen = currentLipSync.open;
      p.audioWide = currentLipSync.wide;
      p.audioEnergy = currentLipSync.energy;
      p.audioSpeaking = currentLipSync.speaking;

      if (Math.abs(rect.width * Math.min(global.devicePixelRatio || 1, 2) - p.pixelW) > 6) {
        p.resize();
      }
      p.step(dt, pointerTarget);
    });

    if (puppets.size > 0 && (anyActive || puppets.size > 0)) {
      rafId = global.requestAnimationFrame(tick);
    } else {
      rafId = 0;
    }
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

    // Fare & dokunmatik paralaks takibi
    window.addEventListener('pointermove', e => {
      const w = window.innerWidth || 1280;
      const h = window.innerHeight || 800;
      pointerTarget.x = clamp((e.clientX / w - 0.5) * 2, -1, 1);
      pointerTarget.y = clamp((e.clientY / h - 0.5) * 2, -1, 1);
    }, { passive: true });

    // Sekme arka plana atıldığında CPU tüketimini %0'a indir
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        lastTs = 0;
      } else if (puppets.size > 0) {
        ensureRunning();
      }
    });

    window.addEventListener('resize', () => {
      puppets.forEach(p => p.resize());
    }, { passive: true });

    // Bağlam farkındalıklı bakış: Kullanıcı mesaj yazarken karakter mesaj kutusuna bakar!
    let typingResetTimer = null;
    document.addEventListener('focusin', e => {
      if (e.target && (e.target.id === 'chatInput' || e.target.id === 'prChatInput')) {
        if (currentContext === 'idle') currentContext = 'user_typing';
      }
    });
    document.addEventListener('input', e => {
      if (e.target && (e.target.id === 'chatInput' || e.target.id === 'prChatInput')) {
        if (!currentLipSync.speaking && currentContext !== 'thinking') {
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
    setAudioLipSync(data = {}) {
      currentLipSync.open = clamp(Number(data.open) || 0, 0, 1);
      currentLipSync.wide = clamp(Number(data.wide) || 0, -1, 1);
      currentLipSync.energy = clamp(Number(data.energy) || 0, 0, 1);
      currentLipSync.speaking = !!data.speaking;
      if (currentLipSync.speaking) currentContext = 'speaking';
      else if (currentContext === 'speaking') currentContext = 'idle';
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
        id: p.id,
        model: p.meta.id,
        category: p.meta.category,
        webgl: !!p.glRenderer,
        mood: p.mood,
        landmarks: Object.keys(p.meta.landmarks)
      }));
      return {
        catalogCount: AVATAR_CATALOG.length,
        activeInstances: activeList.length,
        instances: activeList,
        fps: Math.round(fpsAvg),
        features: ['webgl_2d_mesh_28x34', 'asymmetric_blink', 'micro_saccades', 'context_gaze', 'multiband_fft_lipsync', 'breathing_4_2s', 'hair_spring_damper', 'mood_micro_expressions', 'visibility_pause']
      };
    }
  };

  global.AvatarEngine = AvatarEngine;
})(typeof window !== 'undefined' ? window : globalThis);
// === [BITIS: LIVE_AVATAR_ENGINE] ===
