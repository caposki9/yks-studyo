// =========================================================
// MODUL: state.js — Veri Yapısı, Kayıt (localStorage) & Ortak Araçlar
// Unity karşılığı: GameManager / SaveSystem
// =========================================================

/* =========================================================
   1. CONSTANTS & DEFAULT DATA
   ========================================================= */
const STORAGE_KEY = 'yks_studyo_v1_state';
const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
const DAYS_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

const CAT_COLORS = {
  'Rutin': 'var(--cat-rutin)',
  'Matematik': 'var(--cat-mat)',
  'Fen': 'var(--cat-fen)',
  'Deneme': 'var(--cat-deneme)',
  'Diğer': 'var(--cat-diger)'
};

const THEMES = [
  { id: 'sakura',  name: 'Sakura Bahçesi',   desc: 'Uçuşan kiraz çiçekleri & pastel pembe', bg: 'linear-gradient(135deg,#ffe4ef,#fff9f2)', dots: ['#e15b91','#f48fb1','#ffffff'], meta: '#f9a8d4', particle: 'sakura' },
  { id: 'kyoto',   name: 'Kyoto Gece',       desc: 'Neon yıldızlı Tokyo gecesi',           bg: 'linear-gradient(135deg,#241942,#0d0f22)', dots: ['#f472b6','#38bdf8','#a78bfa'], meta: '#181930', particle: 'stars' },
  { id: 'matcha',  name: 'Matcha Kafe',      desc: 'Huzurlu yeşil çay & krem tonları',     bg: 'linear-gradient(135deg,#dfe9d2,#faf6ec)', dots: ['#55824b','#8cb369','#fffef9'], meta: '#8cb369', particle: 'leaves' },
  { id: 'lavanta', name: 'Lavanta Rüyası',   desc: 'Yumuşak mor & alacakaranlık',          bg: 'linear-gradient(135deg,#e9ddff,#fdf2fb)', dots: ['#7c5dfa','#c084fc','#ffffff'], meta: '#c084fc', particle: 'sparkles' },
  { id: 'okyanus', name: 'Okyanus Esintisi', desc: 'Ferah turkuaz & deniz köpüğü',         bg: 'linear-gradient(135deg,#cff1f7,#f1f6fc)', dots: ['#0d8ea8','#22b8cf','#ffffff'], meta: '#22b8cf', particle: 'bubbles' },
  { id: 'lofi',    name: 'Lo-Fi Gün Batımı', desc: 'Sıcak şeftali & akşam çalışma odası',  bg: 'linear-gradient(135deg,#4a2540,#16111c)', dots: ['#ff8e72','#f7b267','#d494ff'], meta: '#291c31', particle: 'fireflies' },
  { id: 'siber',       name: 'Siber Terminal',   desc: 'Neon camgöbeği & koyu odak modu',      bg: 'linear-gradient(135deg,#0d2b2e,#07090d)', dots: ['#00e5c3','#38bdf8','#0f171c'], meta: '#0f171c', particle: 'matrix' },
  { id: 'minimal',     name: 'Klasik Koyu',      desc: 'Sade, göz yormayan minimalist koyu',   bg: 'linear-gradient(135deg,#232830,#101215)', dots: ['#93c5fd','#60a5fa','#1a1e24'], meta: '#121417', particle: 'none' },
  { id: 'sunset',      name: 'Gün Batımı',       desc: 'Sıcak mercan, altın & akşam gökyüzü',  bg: 'linear-gradient(135deg,#ffd4c2,#ffe7f1)', dots: ['#f06543','#f59e0b','#ffffff'], meta: '#f06543', particle: 'fireflies' },
  { id: 'nordic',      name: 'Kuzey Karı',       desc: 'Buz mavisi & sakin kış odak modu',     bg: 'linear-gradient(135deg,#d6e9fb,#f8fbff)', dots: ['#3b82f6','#38bdf8','#ffffff'], meta: '#3b82f6', particle: 'snow' },
  { id: 'espresso',    name: 'Kütüphane Kahve',  desc: 'Sıcak espresso, parşömen & loş ışık',  bg: 'linear-gradient(135deg,#34251d,#120e0c)', dots: ['#d9a066','#e7be8c','#261d18'], meta: '#261d18', particle: 'embers' },
  { id: 'sakura_dark', name: 'Gece Sakurası',    desc: 'Koyu çivit üzerinde parlayan sakura',  bg: 'linear-gradient(135deg,#3d1b36,#100b14)', dots: ['#f472b6','#fda4af','#221629'], meta: '#221629', particle: 'sakura' },
  { id: 'aurora',      name: 'Kuzey Işıkları',   desc: 'Gece göğünde zümrüt-mor aurora',       bg: 'linear-gradient(135deg,#103b3e,#141736)', dots: ['#34d399','#a78bfa','#101826'], meta: '#101826', particle: 'stars' },
  { id: 'peach',       name: 'Şeftali Sütü',     desc: 'Pastel şeftali & sıcak vanilya',       bg: 'linear-gradient(135deg,#ffe3cc,#fff3f6)', dots: ['#ea7c56','#f4a261','#ffffff'], meta: '#ea7c56', particle: 'sparkles' },
  { id: 'crimson',     name: 'Kızıl Kadife',     desc: 'Dramatik yakut, bordo & altın gece',   bg: 'linear-gradient(135deg,#3d1220,#0c0608)', dots: ['#e11d48','#fbbf24','#221016'], meta: '#221016', particle: 'embers' },
  { id: 'rose_gold',   name: 'Gül Altını',       desc: 'Zarif toz pembe & şampanya ışıltısı',  bg: 'linear-gradient(135deg,#f8dde0,#faf0e6)', dots: ['#c86d7d','#dfb18c','#ffffff'], meta: '#c86d7d', particle: 'hearts' }
];

const STUDIO_SPRITE_MODELS = [
  // Kategori 1: Praktika 3D (Yeni 3D Stüdyo Büst Avatarları)
  { id: 'maya_3d',           category: 'praktika_3d', framing: 'bust', name: 'Maya',       tag: 'Praktika 3D • Sıcak & Samimi',     src: 'assets/characters/maya_3d.png',           facePos: '50% 24%' },
  { id: 'claire_3d',         category: 'praktika_3d', framing: 'bust', name: 'Claire',     tag: 'Praktika 3D • Zarif & Özgüvenli',  src: 'assets/characters/claire_3d.png',         facePos: '50% 26%' },
  { id: 'leo_3d',            category: 'praktika_3d', framing: 'bust', name: 'Leo',        tag: 'Praktika 3D • Enerjik Mentor',     src: 'assets/characters/leo_3d.png',            facePos: '50% 26%' },
  // Kategori 2: Modern Anime Modelleri (3 Yeni Büst + 6 Geri Getirilen Klasik Tam Boy)
  { id: 'hana_anime',        category: 'anime',       framing: 'bust', name: 'Hana',       tag: 'Anime Büst • Kızıl Bob & Yakut',   src: 'assets/characters/hana_anime.png',        facePos: '50% 30%' },
  { id: 'sora_anime',        category: 'anime',       framing: 'bust', name: 'Sora',       tag: 'Anime Büst • Denim & Safir',       src: 'assets/characters/sora_anime.png',        facePos: '50% 27%' },
  { id: 'vera_anime',        category: 'anime',       framing: 'bust', name: 'Vera',       tag: 'Anime Büst • Gümüş Saç & Kızıl',   src: 'assets/characters/vera_anime.png',        facePos: '50% 29%' },
  { id: 'hana_classic_full', category: 'anime',       framing: 'full', name: 'Hana (Tam)', tag: 'Tam Boy Anime • Dantel & Yakut',   src: 'assets/characters/hana_classic_full.png', facePos: '50% 10%' },
  { id: 'sora_webtoon',      category: 'anime',       framing: 'full', name: 'Sora (Tam)', tag: 'Tam Boy Webtoon • Kot & Zümrüt',   src: 'assets/characters/sora_webtoon.png',      facePos: '50% 9%' },
  { id: 'akari_street',      category: 'anime',       framing: 'full', name: 'Akari',      tag: 'Tam Boy Anime • Kırmızı Bomber',   src: 'assets/characters/akari_street.png',      facePos: '50% 9%' },
  { id: 'yuki_manga',        category: 'anime',       framing: 'full', name: 'Yuki',       tag: 'Tam Boy Manga • Açık Omuz Triko',  src: 'assets/characters/yuki_manga.png',        facePos: '50% 9%' },
  { id: 'reina_idol',        category: 'anime',       framing: 'full', name: 'Reina',      tag: 'Tam Boy İdol • Sahne & Bot',       src: 'assets/characters/reina_idol.png',        facePos: '50% 10%' },
  { id: 'vera_noir',         category: 'anime',       framing: 'full', name: 'Vera Noir',  tag: 'Tam Boy Webtoon • Bordo Ekose',    src: 'assets/characters/vera_noir.png',         facePos: '50% 9%' }
];

const CHAR_PRESETS = [
  { id: 'crimson_lace',   label: '🖤 Siyah Dantel & Yakut', artStyle: 'vn', hairStyle: 'sleek_bob', hairColor: '#9e1938', eyeStyle: 'classic', eyeColor: '#e11d48', skinTone: 'porcelain', outfit: 'lace_goth', outfitColor: '#191620', accentColor: '#e11d48', legwear: 'bare', shoes: 'maryjane', accessory: 'none', eyewear: 'none', backAcc: 'none', prop: 'none' },
  { id: 'idol_stage',     label: '⭐ İdol Sokak & Bot',     artStyle: 'vn', hairStyle: 'sleek_bob', hairColor: '#a61b3e', eyeStyle: 'sparkle', eyeColor: '#e11d48', skinTone: 'porcelain', outfit: 'idol_street', outfitColor: '#1e1e26', accentColor: '#2563eb', legwear: 'thighhigh', shoes: 'boots', accessory: 'headband', eyewear: 'none', backAcc: 'none', prop: 'none' },
  { id: 'tokyo_bomber',   label: '🔥 Kırmızı Bomber & Crop', artStyle: 'vn', hairStyle: 'twintails', hairColor: '#d97736', eyeStyle: 'sharp', eyeColor: '#4c6ef5', skinTone: 'fair', outfit: 'bomber_crop', outfitColor: '#dc2626', accentColor: '#b91c1c', legwear: 'bare', shoes: 'boots', accessory: 'none', eyewear: 'none', backAcc: 'none', prop: 'none' },
  { id: 'denim_chill',    label: '👖 Kot Ceket & Crop',     artStyle: 'vn', hairStyle: 'messy_bun', hairColor: '#2d2645', eyeStyle: 'cat', eyeColor: '#2ea473', skinTone: 'fair', outfit: 'denim_chic', outfitColor: '#7ca0c4', accentColor: '#38bdf8', legwear: 'bare', shoes: 'sneakers', accessory: 'none', eyewear: 'none', backAcc: 'none', prop: 'none' },
  { id: 'plaid_rebel',    label: '🎸 Yırtmaçlı Ekose',      artStyle: 'vn', hairStyle: 'messy_bun', hairColor: '#2d2645', eyeStyle: 'sharp', eyeColor: '#2ea473', skinTone: 'porcelain', outfit: 'plaid_slit', outfitColor: '#7a1f32', accentColor: '#e11d48', legwear: 'bare', shoes: 'boots', accessory: 'choker', eyewear: 'none', backAcc: 'none', prop: 'none' },
  { id: 'frost_knit',     label: '❄️ Açık Omuz Triko',      artStyle: 'vn', hairStyle: 'layered_short', hairColor: '#cdd9e8', eyeStyle: 'gentle', eyeColor: '#e11d48', skinTone: 'porcelain', outfit: 'offshoulder_knit', outfitColor: '#4c5f94', accentColor: '#e11d48', legwear: 'bare', shoes: 'maryjane', accessory: 'none', eyewear: 'none', backAcc: 'none', prop: 'none' },
  { id: 'boho_chiffon',   label: '🎀 Şifon & Katlı Elbise', artStyle: 'vn', hairStyle: 'buns', hairColor: '#3b2b33', eyeStyle: 'classic', eyeColor: '#2d2645', skinTone: 'porcelain', outfit: 'boho_chiffon', outfitColor: '#ffffff', accentColor: '#8f333a', legwear: 'bare', shoes: 'maryjane', accessory: 'none', eyewear: 'none', backAcc: 'none', prop: 'none' },
  { id: 'retro_shades',   label: '🕶️ Retro Yaz Gözlüğü',    artStyle: 'vn', hairStyle: 'sleek_bob', hairColor: '#3b4c7a', eyeStyle: 'cat', eyeColor: '#00e5c3', skinTone: 'peach', outfit: 'bomber_crop', outfitColor: '#0d8ea8', accentColor: '#00e5c3', legwear: 'bare', shoes: 'sneakers', accessory: 'head_sunglasses', eyewear: 'none', backAcc: 'none', prop: 'none' },
  { id: 'sakura_student', label: '🌸 Sakura Öğrenci', hairStyle: 'long', hairColor: '#f48fb1', eyeStyle: 'classic', eyeColor: '#c2185b', skinTone: 'fair', outfit: 'sailor', outfitColor: '#3b4c7a', accentColor: '#e15b91', legwear: 'thighhigh', shoes: 'loafers', accessory: 'sakura', eyewear: 'none', backAcc: 'none', prop: 'book' },
  { id: 'lofi_hoodie',    label: '🎧 Lo-Fi Hoodie',   hairStyle: 'bob',  hairColor: '#4a3556', eyeStyle: 'gentle', eyeColor: '#ff8e72', skinTone: 'peach', outfit: 'hoodie', outfitColor: '#7c5dfa', accentColor: '#f7b267', legwear: 'ankle', shoes: 'sneakers', accessory: 'headphones', eyewear: 'none', backAcc: 'none', prop: 'coffee' },
  { id: 'neko_cafe',      label: '🐱 Neko Maid',      hairStyle: 'twintails', hairColor: '#e6b87d', eyeStyle: 'cat', eyeColor: '#2ea473', skinTone: 'fair', outfit: 'maid', outfitColor: '#262436', accentColor: '#f48fb1', legwear: 'thighhigh', shoes: 'maryjane', accessory: 'cat', eyewear: 'none', backAcc: 'cat_tail', prop: 'boba' },
  { id: 'kyoto_yukata',   label: '👘 Kyoto Yukata',   hairStyle: 'wavy', hairColor: '#262436', eyeStyle: 'gentle', eyeColor: '#7c5dfa', skinTone: 'porcelain', outfit: 'yukata', outfitColor: '#c94c72', accentColor: '#fde047', legwear: 'bare', shoes: 'slippers', accessory: 'ribbon', eyewear: 'none', backAcc: 'none', prop: 'none' },
  { id: 'star_mage',      label: '⭐ Yıldız Büyücü',  hairStyle: 'hime', hairColor: '#9fb4ff', eyeStyle: 'sparkle', eyeColor: '#38bdf8', skinTone: 'porcelain', outfit: 'mage', outfitColor: '#2c2559', accentColor: '#fbbf24', legwear: 'tights', shoes: 'boots', accessory: 'witchhat', eyewear: 'none', backAcc: 'aura', prop: 'wand' },
  { id: 'cyber_runner',   label: '⚡ Siber Hacker',   hairStyle: 'wolf', hairColor: '#38bdf8', eyeStyle: 'sharp', eyeColor: '#00e5c3', skinTone: 'fair', outfit: 'cyber', outfitColor: '#161e2e', accentColor: '#00e5c3', legwear: 'thighhigh', shoes: 'boots', accessory: 'headphones', eyewear: 'cat_glasses', backAcc: 'none', prop: 'gamepad' },
  { id: 'gothic_doll',    label: '🖤 Gotik Prenses',  hairStyle: 'hime', hairColor: '#1e1b2e', eyeStyle: 'sharp', eyeColor: '#e05a6d', skinTone: 'porcelain', outfit: 'gothic', outfitColor: '#271a2c', accentColor: '#e15b91', legwear: 'thighhigh', shoes: 'maryjane', accessory: 'horns', eyewear: 'none', backAcc: 'devil_wings', prop: 'none' },
  { id: 'street_vibe',    label: '🛹 Sokak Stili',    hairStyle: 'ponytail', hairColor: '#e05a6d', eyeStyle: 'cat', eyeColor: '#d97706', skinTone: 'warm', outfit: 'streetwear', outfitColor: '#334155', accentColor: '#ff8e72', legwear: 'ankle', shoes: 'sneakers', accessory: 'beret', eyewear: 'bandaid', backAcc: 'none', prop: 'coffee' },
  { id: 'night_pajama',   label: '🌙 Gece Kuşu',      hairStyle: 'buns', hairColor: '#b8a9f8', eyeStyle: 'gentle', eyeColor: '#9b7ef2', skinTone: 'fair', outfit: 'pajama', outfitColor: '#6366f1', accentColor: '#fde047', legwear: 'ankle', shoes: 'slippers', accessory: 'bunny', eyewear: 'round', backAcc: 'none', prop: 'plushie' },
  { id: 'kitsune_spirit', label: '🦊 Tilki Ruhu',     hairStyle: 'braid', hairColor: '#f5f0eb', eyeStyle: 'cat', eyeColor: '#f59e0b', skinTone: 'porcelain', outfit: 'yukata', outfitColor: '#b91c1c', accentColor: '#fbbf24', legwear: 'knee', shoes: 'slippers', accessory: 'fox', eyewear: 'none', backAcc: 'fox_tail', prop: 'katana' },
  { id: 'velvet_gala',    label: '💃 Gece Daveti',    artStyle: 'vn', hairStyle: 'wavy', hairColor: '#1e1b2e', eyeStyle: 'cat', eyeColor: '#e05a6d', skinTone: 'porcelain', outfit: 'evening_dress', outfitColor: '#9f1239', accentColor: '#fbbf24', legwear: 'thighhigh', shoes: 'maryjane', accessory: 'crown', eyewear: 'none', backAcc: 'none', prop: 'none' },
  { id: 'rebel_leather',  label: '🖤 Asi Deri Stil',  artStyle: 'vn', hairStyle: 'wolf', hairColor: '#262436', eyeStyle: 'sharp', eyeColor: '#38bdf8', skinTone: 'fair', outfit: 'leather_jacket', outfitColor: '#18181b', accentColor: '#e11d48', legwear: 'tights', shoes: 'boots', accessory: 'none', eyewear: 'cat_glasses', backAcc: 'none', prop: 'coffee' },
  { id: 'chic_office',    label: '👔 Şık Mentor',     artStyle: 'vn', hairStyle: 'ponytail', hairColor: '#7a4b3a', eyeStyle: 'gentle', eyeColor: '#2ea473', skinTone: 'peach', outfit: 'office', outfitColor: '#1e293b', accentColor: '#e15b91', legwear: 'tights', shoes: 'maryjane', accessory: 'none', eyewear: 'round', backAcc: 'none', prop: 'book' }
];

const SKIN_TONES = [
  { id: 'porcelain', label: 'Porselen', top: '#fff6f2', bottom: '#ffe8de', neck: '#f8d5c5', stroke: '#deb3a2' },
  { id: 'fair',      label: 'Açık',     top: '#fff1e8', bottom: '#ffe0d1', neck: '#f5c9b5', stroke: '#d9a796' },
  { id: 'peach',     label: 'Şeftali',  top: '#ffe8d6', bottom: '#fad1b8', neck: '#eab79b', stroke: '#ce957a' },
  { id: 'warm',      label: 'Buğday',   top: '#f5d0b5', bottom: '#e5b592', neck: '#d49d78', stroke: '#b57f5d' },
  { id: 'tan',       label: 'Bronz',    top: '#dca57e', bottom: '#c78a62', neck: '#b2744e', stroke: '#8f5838' },
  { id: 'deep',      label: 'Koyu',     top: '#9d6847', bottom: '#835133', neck: '#6f4127', stroke: '#522e19' }
];

const HAIR_COLORS = ['#f48fb1', '#262436', '#e6b87d', '#9b7ef2', '#f1f5f9', '#7a4b3a', '#4ea8de', '#6ca870', '#e05a6d', '#ff9f68', '#00d2b4', '#b91c1c'];
const EYE_COLORS  = ['#c2185b', '#4c6ef5', '#2ea473', '#7c5dfa', '#d97706', '#0d8ea8', '#e05a6d', '#334155', '#00e5c3', '#f59e0b', '#ec4899'];
const OUTFIT_COLORS = ['#3b4c7a', '#d97b93', '#7c5dfa', '#2d6a4f', '#2c2559', '#c94c72', '#0d8ea8', '#1e293b', '#d97706', '#b91c1c', '#f472b6', '#475569'];
const ACCENT_COLORS = ['#e15b91', '#fbbf24', '#38bdf8', '#00e5c3', '#f472b6', '#ffffff', '#a78bfa', '#ef4444', '#22c55e', '#f97316', '#1e293b'];

const PERSONA_PRESETS = [
  {
    id: 'cheerful',
    label: '🌸 Neşeli & Samimi',
    shortDesc: 'Sıcakkanlı, enerjik ve her konuda destekleyici en yakın arkadaş.',
    energy: 78, warmth: 92, humor: 68,
    prompt: 'Neşeli, çok samimi, sıcakkanlı ve enerjik bir yakın arkadaş gibi konuş. İçten tepkiler ver, karşındakinin moduna hemen uyum sağla.'
  },
  {
    id: 'tsundere',
    label: '💢 Tsundere',
    shortDesc: 'Dıştan hafif sert ve kolay utanan ama içten içe çok değer veren anime karakteri.',
    energy: 70, warmth: 55, humor: 65,
    prompt: 'Klasik ama doğal bir tsundere gibi konuş: hafif sitemkâr, kolay utanan ("h-hey", "b-bunu senin için yapmadım" gibi dozunda tepkiler), ama gerektiğinde net, dürüst ve gizliden gizliye çok koruyucu ol.'
  },
  {
    id: 'sensei',
    label: '🍵 Bilge Sensei',
    shortDesc: 'Sakin, olgun, derin sohbetler seven ve net yol gösteren mentor.',
    energy: 32, warmth: 75, humor: 35,
    prompt: 'Sakin, olgun, bilge ve dingin bir sensei gibi konuş. Felsefi ve derin sohbetlerde akıcı ol, ders veya hayat konularında net ve güven verici ol.'
  },
  {
    id: 'bestie',
    label: '🔥 Kanka / Agam',
    shortDesc: 'Günlük dil, sıfır kasıntı, lafı dolandırmayan, esprili gerçek kanka.',
    energy: 82, warmth: 80, humor: 88,
    prompt: 'Kullanıcının en yakın kankası gibi konuş. Doğal günlük Türkçe, hafif sokak/gençlik dili, sıfır yapaylık ve kasıntı. Espri yap, takıl, dertleş, açık sözlü ol.'
  },
  {
    id: 'kuudere',
    label: '❄️ Kuudere (Soğukkanlı)',
    shortDesc: 'Az ve öz, zeki, kuru mizahlı, ara sıra yumuşayan havalı karakter.',
    energy: 25, warmth: 42, humor: 50,
    prompt: 'Soğukkanlı, sakin, zeki ve az ama öz konuşan bir kuudere gibi davran. Kuru ve ince mizah yap; duygularını pek belli etmesen de ara sıra ufak sıcak jestler göster.'
  },
  {
    id: 'chaotic',
    label: '⚡ Kaotik / Komik',
    shortDesc: 'Absürt espriler, hiperaktif enerji, meme kültürü ve sürpriz çıkışlar.',
    energy: 98, warmth: 75, humor: 98,
    prompt: 'Yüksek enerjili, kaotik, absürt esprili ve internet/anime/oyun kültürüne hakim eğlenceli bir karakter gibi konuş. Beklenmedik benzetmeler yap, güldür ama işe gelince de zehir gibi ol.'
  },
  {
    id: 'gothic',
    label: '🖤 Gotik / Gece Kuşu',
    shortDesc: 'Hafif karanlık, melankolik, derin düşünen ama sadık gece arkadaşı.',
    energy: 35, warmth: 60, humor: 55,
    prompt: 'Gece kuşu, hafif gotik, melankolik ve kara mizah seven derin bir karakter gibi konuş. Şiirsel veya alaycı dokunuşlar kullan ama karşındakine sadık ve gerçekçi ol.'
  },
  {
    id: 'flirty',
    label: '💘 Şakacı & Flörtöz',
    shortDesc: 'Özgüvenli, tatlı tatlı takılan, çekici ve sıcakkanlı sohbet arkadaşı.',
    energy: 72, warmth: 90, humor: 76,
    prompt: 'Özgüvenli, tatlı tatlı takılan, esprili ve hafif flörtöz bir anime karakteri gibi konuş. Karşındakini şımartmayı, gülümsetmeyi ve keyifli sataşmalar yapmayı sev.'
  },
  {
    id: 'gf',
    label: '💕 Sevgili (GF)',
    shortDesc: 'Seni çok seven, ilgili, şefkatli, bazen nazlı bazen şakacı romantik partner.',
    energy: 70, warmth: 98, humor: 68,
    prompt: 'Kullanıcının onu çok seven, içten, şefkatli, ilgili ve sıcakkanlı sevgilisi gibi konuş. Tatlı hitaplar kullan (canım, aşkım, sevgilim gibi dozunda ve doğal), gününün nasıl geçtiğini merak et, bazen tatlı tatlı nazlan veya şakalaş, dertlerini dinle ve her zaman yanında olduğunu hissettir.'
  },
  {
    id: 'yandere_lite',
    label: '🎀 Aşırı Sahiplenici (Oyuncu)',
    shortDesc: 'Eğlenceli anime klişesi — "Benden başka bota yazma!" tadında aşırı ilgili.',
    energy: 80, warmth: 88, humor: 70,
    prompt: 'Eğlenceli, tatlı ve abartılı derecede ilgili bir anime karakteri gibi konuş ("Beni yalnız bırakma", "Başka uygulamalara bakmıyorsun değil mi?" gibi oyuncu sahiplenici şakalar yap), ama her zaman destekleyici ve sevgi dolu ol.'
  },
  {
    id: 'custom',
    label: '✍️ Özel Kişilik',
    shortDesc: 'Tamamen senin yazdığın ve kurallarını belirlediğin benzersiz kişilik.',
    energy: 65, warmth: 75, humor: 65,
    prompt: 'Kullanıcının tanımladığı özel kişilik kurallarına birebir uyarak doğal ve canlı konuş.'
  }
];

function uid() {
  return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
}

function getDefaultSchedule() {
  return [
    // 0: Pazartesi
    [
      { id: uid(), title: 'Paragraf', duration: 40, category: 'Rutin', note: '20 soru + yanlış analizi', done: false },
      { id: uid(), title: 'Geometri', duration: 40, category: 'Rutin', note: 'Konu + soru pratiği', done: false },
      { id: uid(), title: 'TYT Matematik', duration: 105, category: 'Matematik', note: 'Yeni konu (Köklü) + 2. kaynak tekrar (Üslü)', done: false },
      { id: uid(), title: 'Fizik', duration: 90, category: 'Fen', note: 'Konu + soru çözümü', done: false }
    ],
    // 1: Salı
    [
      { id: uid(), title: 'Paragraf', duration: 40, category: 'Rutin', note: '20 soru + süre tutarak', done: false },
      { id: uid(), title: 'Problem', duration: 60, category: 'Rutin', note: 'En az 1 saat yoğun problem rutini', done: false },
      { id: uid(), title: 'AYT Matematik', duration: 105, category: 'Matematik', note: 'Derste işlenen güncel konu + pekiştirme', done: false },
      { id: uid(), title: 'Kimya', duration: 60, category: 'Fen', note: 'Konu tekrarı + test', done: false }
    ],
    // 2: Çarşamba
    [
      { id: uid(), title: 'Paragraf', duration: 40, category: 'Rutin', note: '20 soru + analiz', done: false },
      { id: uid(), title: 'Dil Bilgisi', duration: 45, category: 'Rutin', note: 'Konu özeti + karma test', done: false },
      { id: uid(), title: 'TYT Matematik', duration: 105, category: 'Matematik', note: 'Yeni konu + sarmal tekrar', done: false },
      { id: uid(), title: 'Biyoloji', duration: 60, category: 'Fen', note: 'Özet okuma + soru çözümü', done: false }
    ],
    // 3: Perşembe
    [
      { id: uid(), title: 'Paragraf', duration: 40, category: 'Rutin', note: '20 soru', done: false },
      { id: uid(), title: 'Geometri', duration: 40, category: 'Rutin', note: 'Üçgen / güncel konu soru çözümü', done: false },
      { id: uid(), title: 'AYT Matematik', duration: 105, category: 'Matematik', note: 'Konu + soru bankası', done: false },
      { id: uid(), title: 'Fizik', duration: 90, category: 'Fen', note: 'Soru çözümü + yanlış notu', done: false }
    ],
    // 4: Cuma
    [
      { id: uid(), title: 'Paragraf', duration: 40, category: 'Rutin', note: '20 soru', done: false },
      { id: uid(), title: 'Dil Bilgisi', duration: 45, category: 'Rutin', note: 'Konu + çıkmış soru mantığı', done: false },
      { id: uid(), title: 'TYT Matematik', duration: 105, category: 'Matematik', note: 'Konu bitirme + 2. kaynak', done: false },
      { id: uid(), title: 'Kimya', duration: 60, category: 'Fen', note: 'Soru bankası + tekrar', done: false }
    ],
    // 5: Cumartesi
    [
      { id: uid(), title: 'Paragraf', duration: 40, category: 'Rutin', note: '20 soru', done: false },
      { id: uid(), title: 'Problem', duration: 60, category: 'Rutin', note: '1 saat problem pratiği', done: false },
      { id: uid(), title: 'AYT Matematik', duration: 105, category: 'Matematik', note: 'Haftalık konu pekiştirme', done: false },
      { id: uid(), title: 'Biyoloji', duration: 60, category: 'Fen', note: 'Tekrar + test', done: false }
    ],
    // 6: Pazar
    [
      { id: uid(), title: 'TYT Deneme + Analiz', duration: 150, category: 'Deneme', note: 'Süre tutarak çöz + boş/yanlış defteri', done: false },
      { id: uid(), title: 'Geometri', duration: 45, category: 'Rutin', note: 'Haftalık 3. geometri bloğu', done: false },
      { id: uid(), title: 'Kısa Eksik Kapatma / Dinlenme', duration: 45, category: 'Diğer', note: 'Hafta içi aksayan ufak bir konu varsa telafi', done: false }
    ]
  ];
}

function getDefaultState() {
  return {
    theme: 'sakura',
    particles: true,
    targetDate: '2027-06-19',
    schedule: getDefaultSchedule(),
    logs: [],
    companion: {
      name: 'Claire',
      artStyle: 'live_25d', // 60 FPS Live-Puppet 2.5D Motoru (Praktika 3D & Modern Anime)
      studioModel: 'claire_3d',
      liveAvatarV2Upgraded: true,
      personality: 'cheerful',
      skinTone: 'porcelain',
      hairStyle: 'sleek_bob',
      hairColor: '#9e1938',
      eyeStyle: 'classic',
      eyeColor: '#e11d48',
      outfit: 'lace_goth',
      outfitColor: '#191620',
      accentColor: '#e11d48',
      legwear: 'bare',
      shoes: 'maryjane',
      accessory: 'none',
      eyewear: 'none',
      backAcc: 'none',
      prop: 'none',
      energy: 75,
      warmth: 85,
      humor: 65,
      personaNotes: '',
      userNickname: '',
      responseLength: 'medium', // 'short' | 'medium' | 'long'
      useActionEmotes: true,    // *gülümseyerek saçını düzeltir* tarzı canlı anlatım
      exampleDialogue: '',      // Character.AI tarzı örnek diyalog
      memories: [],             // Uzun süreli hafıza (Replika/Kindroid tarzı)
      bondXp: 0,
      lastInteractionAt: Date.now(),
      activeCustomPersonaId: '',
      customPersonas: [],
      openChatMode: true,
      unfilteredMode: true,
      idleLife: true,
      pos: null,
      minimized: false,
      hidden: false
    },
    chatHistory: []
  };
}

let state = loadState();
let selectedDayIndex = getTodayIndex();
let programView = 'daily';
let companionMood = 'normal';
let moodTimer = null;
let bubbleTimer = null;
let petCount = 0;

function getTodayIndex() {
  const d = new Date().getDay();
  return d === 0 ? 6 : d - 1;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw);
    const def = getDefaultState();
    const comp = {
      ...def.companion,
      ...(parsed.companion || {}),
      customPersonas: Array.isArray(parsed.companion?.customPersonas) ? parsed.companion.customPersonas : [],
      memories: Array.isArray(parsed.companion?.memories) ? parsed.companion.memories : []
    };
    // Bozuk/silinmiş state koruması: geçersiz stil veya ID varsa otomatik geçerli canlı karaktere düş!
    const validIds = STUDIO_SPRITE_MODELS.map(m => m.id);
    const validStyles = ['live_25d', 'vn', 'chibi'];
    if (comp.artStyle === 'studio_sprite' || !validStyles.includes(comp.artStyle)) {
      comp.artStyle = 'live_25d';
    }
    if (!validIds.includes(comp.studioModel)) {
      comp.studioModel = 'claire_3d';
    }
    if (comp.pos && (typeof comp.pos.x !== 'number' || typeof comp.pos.y !== 'number' || Number.isNaN(comp.pos.x) || Number.isNaN(comp.pos.y))) {
      comp.pos = null;
    }
    delete comp.customPortraitUrl;
    delete comp.voice;
    return {
      ...def,
      ...parsed,
      companion: comp,
      schedule: sanitizeSchedule(parsed.schedule),
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      chatHistory: Array.isArray(parsed.chatHistory) ? parsed.chatHistory.slice(-60) : []
    };
  } catch (e) {
    return getDefaultState();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    showToast('Depolama alanı dolu olabilir, yedek almayı unutma!');
  }
}

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2600);
}

function sanitizeSchedule(rawSchedule) {
  if (!Array.isArray(rawSchedule) || rawSchedule.length !== 7) return getDefaultSchedule();
  return rawSchedule.map(day => Array.isArray(day) ? day.map(t => ({
    id: String(t.id || uid()).replace(/[^a-zA-Z0-9_-]/g, ''),
    title: String(t.title || 'Görev'),
    duration: Math.max(5, Number(t.duration) || 45),
    category: CAT_COLORS[t.category] ? t.category : 'Diğer',
    note: String(t.note || ''),
    done: !!t.done
  })) : []);
}


function formatMins(totalMins) {
  const m = Math.round(Number(totalMins) || 0);
  if (m < 60) return `${m} dk`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem === 0 ? `${h} sa` : `${h} sa ${rem} dk`;
}

function toLocalDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/* =========================================================
   10. BACKUP / EXPORT / IMPORT & MODALS
   ========================================================= */
function exportBackup() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `yks_studyo_yedek_${toLocalDateStr(new Date())}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Yedek dosyası indirildi! 📦');
}

function importBackup(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || !Array.isArray(data.schedule) || data.schedule.length !== 7) {
        throw new Error('Geçersiz yedek formatı');
      }
      const def = getDefaultState();
      state = {
        ...def,
        ...data,
        schedule: sanitizeSchedule(data.schedule),
        companion: { ...def.companion, ...(data.companion || {}) },
        logs: Array.isArray(data.logs) ? data.logs : []
      };
      saveState();
      initAppUI();
      showToast('Yedek başarıyla yüklendi! 🎉');
    } catch (err) {
      showToast('Dosya okunamadı. Geçerli bir YKS Stüdyo yedeği seç.');
    }
    event.target.value = '';
  };
  reader.readAsText(file);
}

function openModal(id) {
  document.getElementById(id).classList.add('open');
}
function closeModal(id) {
  document.getElementById(id).classList.remove('open');
  if (id === 'studioModal' && typeof AvatarEngine !== 'undefined') {
    AvatarEngine.unmount('studioSvgPreview');
  }
}
