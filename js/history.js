// =========================================================
// MODUL: history.js — Çalışma Geçmişi, Seri & Grafikler
// Unity karşılığı: AnalyticsManager
// =========================================================

/* =========================================================
   5. HISTORY & ANALYTICS ENGINE
   ========================================================= */
function renderHistory() {
  const todayStr = toLocalDateStr(new Date());
  const last7Dates = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    last7Dates.push({
      dateStr: toLocalDateStr(d),
      label: DAYS_SHORT[d.getDay() === 0 ? 6 : d.getDay() - 1]
    });
  }
  const last7Set = new Set(last7Dates.map(x => x.dateStr));

  let todayMin = 0, weekMin = 0;
  const dayTotals = {};
  const catTotals = {};

  state.logs.forEach(l => {
    const m = Number(l.minutes) || 0;
    if (l.dateStr === todayStr) todayMin += m;
    if (last7Set.has(l.dateStr)) {
      weekMin += m;
      dayTotals[l.dateStr] = (dayTotals[l.dateStr] || 0) + m;
    }
    catTotals[l.category] = (catTotals[l.category] || 0) + m;
  });

  // Streak calc
  const activeDates = new Set(state.logs.map(l => l.dateStr));
  let streak = 0;
  const cursor = new Date();
  if (!activeDates.has(toLocalDateStr(cursor))) cursor.setDate(cursor.getDate() - 1);
  while (activeDates.has(toLocalDateStr(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  document.getElementById('statToday').textContent = formatMins(todayMin);
  document.getElementById('statWeek').textContent = formatMins(weekMin);
  document.getElementById('statCount').textContent = String(state.logs.length);
  document.getElementById('statStreak').textContent = `${streak} gün`;

  // 7-day chart
  const maxDay = Math.max(30, ...last7Dates.map(d => dayTotals[d.dateStr] || 0));
  document.getElementById('sevenDayChart').innerHTML = last7Dates.map(d => {
    const val = dayTotals[d.dateStr] || 0;
    const hPct = Math.max(5, Math.round((val / maxDay) * 100));
    return `
      <div class="bar-col">
        <div class="bar-val">${val > 0 ? val + 'd' : ''}</div>
        <div class="bar-fill" style="height:${val > 0 ? hPct : 4}%; opacity:${val > 0 ? 1 : 0.25}"></div>
        <div class="bar-lbl">${d.label}</div>
      </div>
    `;
  }).join('');

  // Category distribution
  const totalAllMin = Object.values(catTotals).reduce((a, b) => a + b, 0);
  const cats = Object.keys(CAT_COLORS);
  document.getElementById('subjectBars').innerHTML = totalAllMin === 0
    ? '<div style="font-size:13px; color:var(--text-muted); padding:20px 0;">Henüz kayıtlı çalışma yok. Odak sekmesinden ilk oturumunu kaydet!</div>'
    : cats.map(c => {
        const m = catTotals[c] || 0;
        const p = Math.round((m / totalAllMin) * 100);
        return `
          <div>
            <div class="subj-row-head">
              <span>${c}</span>
              <span style="color:var(--text-muted)">${formatMins(m)} (%${p})</span>
            </div>
            <div class="subj-track">
              <div class="subj-fill" style="width:${p}%; background:${CAT_COLORS[c]}"></div>
            </div>
          </div>
        `;
      }).join('');

  // Log List
  const filterCat = document.getElementById('logFilterCat').value;
  const filtered = filterCat === 'ALL' ? state.logs : state.logs.filter(l => l.category === filterCat);
  const listEl = document.getElementById('historyLogList');
  if (filtered.length === 0) {
    listEl.innerHTML = '<div style="text-align:center; padding:26px; color:var(--text-muted); font-size:13.5px;">Bu filtrede kayıt bulunmuyor.</div>';
  } else {
    listEl.innerHTML = filtered.slice(0, 60).map(l => {
      const dt = new Date(l.timestamp);
      const timeStr = dt.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
      const dateDisp = l.dateStr.split('-').reverse().join('.');
      const col = CAT_COLORS[l.category] || CAT_COLORS['Diğer'];
      return `
        <div class="log-item">
          <div style="display:flex; align-items:center; gap:12px; min-width:0;">
            <div style="width:10px; height:36px; border-radius:99px; background:${col}; flex-shrink:0;"></div>
            <div style="min-width:0;">
              <div style="font-weight:700; font-size:14.5px;">${esc(l.title)} <span class="badge" style="margin-left:4px;">${esc(l.type)}</span></div>
              <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">
                ${dateDisp} • ${timeStr} • ${esc(l.category)}${l.note ? ' — ' + esc(l.note) : ''}
              </div>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:10px; flex-shrink:0;">
            <strong style="color:var(--accent); font-size:14.5px;">${formatMins(l.minutes)}</strong>
            <button class="btn btn-icon btn-danger" onclick="deleteLog('${l.id}')" title="Kaydı sil">✕</button>
          </div>
        </div>
      `;
    }).join('');
  }
}

function openManualLogModal() {
  document.getElementById('manLogTitle').value = '';
  document.getElementById('manLogMin').value = 45;
  document.getElementById('manLogNote').value = '';
  openModal('manualLogModal');
}

function saveManualLog(e) {
  e.preventDefault();
  const title = document.getElementById('manLogTitle').value.trim();
  const mins = Number(document.getElementById('manLogMin').value) || 30;
  const cat = document.getElementById('manLogCat').value;
  const note = document.getElementById('manLogNote').value.trim();
  if (!title) return;
  addLogEntry('Manuel', mins, title, cat, note);
  closeModal('manualLogModal');
  renderHistory();
  showToast('Manuel çalışma kaydı eklendi!');
  reactCompanion('happy', `${formatMins(mins)} çalışma daha hanene yazıldı! Harikasın ✨`);
}

function deleteLog(logId) {
  state.logs = state.logs.filter(l => l.id !== logId);
  saveState();
  renderHistory();
  showToast('Kayıt silindi.');
}
