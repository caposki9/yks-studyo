// =========================================================
// MODUL: main.js — Sekme Geçişleri & Uygulama Başlatıcı
// Unity karşılığı: Main.cs (Start / Awake)
// =========================================================

function switchTab(tabId) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  const target = document.getElementById('tab-' + tabId);
  if (target) target.classList.add('active');

  document.querySelectorAll('[data-tab]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabId);
  });

  if (tabId === 'history') renderHistory();
  if (tabId === 'program') renderProgram();
  if (tabId === 'mistakes' && typeof renderMistakes === 'function') renderMistakes();
  if (tabId === 'curriculum' && typeof renderCurriculum === 'function') renderCurriculum();
  if (tabId === 'notebooks' && typeof renderNotebooks === 'function') renderNotebooks();
  if (typeof notifyCompanionTabChange === 'function') notifyCompanionTabChange(tabId);


  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Close modals on backdrop click or Escape
document.querySelectorAll('.modal-backdrop').forEach(m => {
  m.addEventListener('click', e => { if (e.target === m) m.classList.remove('open'); });
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-backdrop.open').forEach(m => m.classList.remove('open'));
    document.getElementById('chatDrawer').classList.remove('open');
  }
});

// Sync timer immediately if user returns from background tab
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && clock.running) tickClock();
});

/* =========================================================
   11. INITIALIZATION
   ========================================================= */
function initAppUI() {
  document.getElementById('particlesToggle').checked = !!state.particles;
  applyTheme(state.theme, true);
  renderCountdown();
  renderProgram();
  renderHistory();
  updateClockUI();
  renderCompanion();

  // Gentle greeting bubble on open
  const hr = new Date().getHours();
  const greet = hr >= 23 || hr < 5
    ? 'Gece kuşu modu mu? Fazla yorma kendini, iyi çalışmalar 🌙'
    : `Hoş geldin! Bugün ${DAYS[getTodayIndex()]}, programın hazır 🌸`;
  setTimeout(() => {
    if (hr >= 23 || hr < 5) setCompanionMood('sleepy', 6000);
    showBubble(greet, 5500);
  }, 700);
}

initAppUI();
