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
  { id: 'siber',   name: 'Siber Terminal',   desc: 'Neon camgöbeği & koyu odak modu',      bg: 'linear-gradient(135deg,#0d2b2e,#07090d)', dots: ['#00e5c3','#38bdf8','#0f171c'], meta: '#0f171c', particle: 'matrix' },
  { id: 'minimal', name: 'Klasik Koyu',      desc: 'Sade, göz yormayan minimalist koyu',   bg: 'linear-gradient(135deg,#232830,#101215)', dots: ['#93c5fd','#60a5fa','#1a1e24'], meta: '#121417', particle: 'none' }
];

const CHAR_PRESETS = [
  { id: 'sakura_student', label: '🌸 Sakura Öğrenci', hairStyle: 'long', hairColor: '#f48fb1', eyeColor: '#c2185b', outfit: 'sailor', outfitColor: '#3b4c7a', accessory: 'sakura' },
  { id: 'lofi_hoodie',    label: '🎧 Lo-Fi Hoodie',   hairStyle: 'bob',  hairColor: '#4a3556', eyeColor: '#ff8e72', outfit: 'hoodie', outfitColor: '#7c5dfa', accessory: 'headphones' },
  { id: 'neko_cafe',      label: '🐱 Neko Kafe',      hairStyle: 'twintails', hairColor: '#e6b87d', eyeColor: '#2ea473', outfit: 'cardigan', outfitColor: '#d97b93', accessory: 'cat' },
  { id: 'kyoto_yukata',   label: '👘 Kyoto Yukata',   hairStyle: 'wavy', hairColor: '#262436', eyeColor: '#7c5dfa', outfit: 'yukata', outfitColor: '#c94c72', accessory: 'ribbon' },
  { id: 'star_mage',      label: '⭐ Yıldız Büyücü',  hairStyle: 'long', hairColor: '#9fb4ff', eyeColor: '#38bdf8', outfit: 'mage',   outfitColor: '#2c2559', accessory: 'star' }
];

const HAIR_COLORS = ['#f48fb1', '#262436', '#e6b87d', '#9b7ef2', '#dce4f2', '#7a4b3a', '#4ea8de', '#6ca870', '#e05a6d'];
const EYE_COLORS  = ['#c2185b', '#4c6ef5', '#2ea473', '#7c5dfa', '#d97706', '#0d8ea8', '#e05a6d', '#334155'];
const OUTFIT_COLORS = ['#3b4c7a', '#d97b93', '#7c5dfa', '#2d6a4f', '#2c2559', '#c94c72', '#0d8ea8', '#334155', '#d97706'];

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
      name: 'Hana',
      personality: 'cheerful',
      hairStyle: 'long',
      hairColor: '#f48fb1',
      eyeColor: '#c2185b',
      outfit: 'sailor',
      outfitColor: '#3b4c7a',
      accessory: 'sakura',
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
    return {
      ...def,
      ...parsed,
      companion: { ...def.companion, ...(parsed.companion || {}) },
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
}
