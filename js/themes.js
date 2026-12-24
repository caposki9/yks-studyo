// =========================================================
// MODUL: themes.js — 8 Tema & Arka Plan Parçacık Efektleri
// Unity karşılığı: ThemeController / ParticleSystem
// =========================================================

/* =========================================================
   6. THEMES & AMBIENT PARTICLES CANVAS
   ========================================================= */
function applyTheme(themeId, silent = false) {
  const th = THEMES.find(t => t.id === themeId) || THEMES[0];
  state.theme = th.id;
  document.body.setAttribute('data-theme', th.id);
  const meta = document.getElementById('metaThemeColor');
  if (meta) meta.setAttribute('content', th.meta);
  saveState();
  renderThemeGrid();
  initParticles();
  if (!silent) showToast(`"${th.name}" teması uygulandı 🎨`);
}

function renderThemeGrid() {
  const el = document.getElementById('themeGrid');
  if (!el) return;
  el.innerHTML = THEMES.map(t => `
    <button class="theme-card ${state.theme === t.id ? 'active' : ''}" onclick="applyTheme('${t.id}')">
      <div class="theme-preview" style="background:${t.bg}">
        ${t.dots.map(c => `<span class="swatch" style="background:${c}"></span>`).join('')}
      </div>
      <div class="theme-name">${t.name}</div>
      <div class="theme-desc">${t.desc}</div>
    </button>
  `).join('');
}

function toggleParticles(checked) {
  state.particles = checked;
  saveState();
  initParticles();
}

const canvas = document.getElementById('ambientCanvas');
const ctx2d = canvas.getContext('2d');
let particles = [];
let particleRaf = null;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function initParticles() {
  if (particleRaf) cancelAnimationFrame(particleRaf);
  ctx2d.clearRect(0, 0, canvas.width, canvas.height);
  const th = THEMES.find(t => t.id === state.theme) || THEMES[0];
  if (!state.particles || th.particle === 'none') return;

  const count = window.innerWidth < 720 ? 18 : 34;
  particles = Array.from({ length: count }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: 3 + Math.random() * 6,
    vx: (Math.random() - 0.5) * 0.65,
    vy: th.particle === 'bubbles' ? -(0.3 + Math.random() * 0.7) : (0.35 + Math.random() * 0.85),
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.03,
    alpha: 0.22 + Math.random() * 0.45,
    phase: Math.random() * Math.PI * 2
  }));

  function loop() {
    ctx2d.clearRect(0, 0, canvas.width, canvas.height);
    const mode = th.particle;
    particles.forEach(p => {
      p.phase += 0.025;
      p.rot += p.vrot;
      if (mode === 'sakura' || mode === 'leaves' || mode === 'snow') {
        p.x += p.vx + Math.sin(p.phase) * (mode === 'snow' ? 0.35 : 0.45);
        p.y += p.vy * (mode === 'snow' ? 0.75 : 1);
      } else if (mode === 'stars' || mode === 'sparkles') {
        p.alpha = 0.2 + Math.abs(Math.sin(p.phase)) * 0.65;
        p.y += p.vy * 0.12;
      } else if (mode === 'fireflies' || mode === 'embers') {
        p.x += Math.cos(p.phase) * 0.45;
        p.y += mode === 'embers' ? -Math.abs(p.vy * 0.55) : Math.sin(p.phase * 0.8) * 0.35;
        p.alpha = 0.2 + Math.abs(Math.sin(p.phase * 1.3)) * 0.6;
      } else if (mode === 'bubbles' || mode === 'hearts') {
        p.x += Math.sin(p.phase) * 0.35;
        p.y += mode === 'hearts' ? -Math.abs(p.vy * 0.55) : p.vy;
      } else if (mode === 'matrix') {
        p.y += p.vy * 1.4;
      }

      if (p.y > canvas.height + 20) { p.y = -15; p.x = Math.random() * canvas.width; }
      if (p.y < -20) { p.y = canvas.height + 15; p.x = Math.random() * canvas.width; }
      if (p.x > canvas.width + 20) p.x = -15;
      if (p.x < -20) p.x = canvas.width + 15;

      ctx2d.save();
      ctx2d.translate(p.x, p.y);
      ctx2d.rotate(p.rot);
      ctx2d.globalAlpha = p.alpha;

      if (mode === 'sakura') {
        ctx2d.fillStyle = '#f9a8d4';
        ctx2d.beginPath();
        ctx2d.ellipse(0, 0, p.r, p.r * 0.58, 0, 0, Math.PI * 2);
        ctx2d.fill();
      } else if (mode === 'leaves') {
        ctx2d.fillStyle = '#8cb369';
        ctx2d.beginPath();
        ctx2d.ellipse(0, 0, p.r * 1.1, p.r * 0.5, 0, 0, Math.PI * 2);
        ctx2d.fill();
      } else if (mode === 'stars' || mode === 'sparkles') {
        ctx2d.fillStyle = mode === 'stars' ? '#e2e8ff' : '#c084fc';
        ctx2d.beginPath();
        ctx2d.arc(0, 0, p.r * 0.36, 0, Math.PI * 2);
        ctx2d.fill();
      } else if (mode === 'fireflies') {
        ctx2d.fillStyle = '#f7b267';
        ctx2d.beginPath();
        ctx2d.arc(0, 0, p.r * 0.48, 0, Math.PI * 2);
        ctx2d.fill();
      } else if (mode === 'bubbles') {
        ctx2d.strokeStyle = '#22b8cf';
        ctx2d.lineWidth = 1.2;
        ctx2d.beginPath();
        ctx2d.arc(0, 0, p.r * 0.85, 0, Math.PI * 2);
        ctx2d.stroke();
      } else if (mode === 'matrix') {
        ctx2d.fillStyle = '#00e5c3';
        ctx2d.fillRect(-1, -p.r, 2, p.r * 2.2);
      } else if (mode === 'snow') {
        ctx2d.fillStyle = '#ffffff';
        ctx2d.beginPath();
        ctx2d.arc(0, 0, p.r * 0.48, 0, Math.PI * 2);
        ctx2d.fill();
      } else if (mode === 'embers') {
        ctx2d.fillStyle = '#fb923c';
        ctx2d.beginPath();
        ctx2d.arc(0, 0, p.r * 0.38, 0, Math.PI * 2);
        ctx2d.fill();
      } else if (mode === 'hearts') {
        ctx2d.fillStyle = '#f472b6';
        const s = p.r * 0.65;
        ctx2d.beginPath();
        ctx2d.moveTo(0, s * 0.4);
        ctx2d.bezierCurveTo(-s, -s * 0.4, -s * 0.8, -s * 1.2, 0, -s * 0.4);
        ctx2d.bezierCurveTo(s * 0.8, -s * 1.2, s, -s * 0.4, 0, s * 0.4);
        ctx2d.fill();
      }
      ctx2d.restore();
    });
    particleRaf = requestAnimationFrame(loop);
  }
  particleRaf = requestAnimationFrame(loop);
}
