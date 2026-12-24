// =========================================================
// MODUL: program.js — Haftalık YKS Programı & Geri Sayım
// Unity karşılığı: ScheduleManager
// =========================================================

/* =========================================================
   2. NAVIGATION & COUNTDOWN
   ========================================================= */


function renderCountdown() {
  const now = new Date();
  const target = new Date(state.targetDate + 'T10:15:00');
  const diffDays = Math.ceil((target - now) / (1000 * 60 * 60 * 24));
  const el = document.getElementById('sidebarCountdown');
  const mobEl = document.getElementById('mobileCountdown');
  const sub = document.getElementById('sidebarDateText');
  const txt = diffDays > 0 ? `${diffDays} gün` : (diffDays === 0 ? 'Bugün!' : 'Tamamlandı');
  if (el) el.textContent = txt;
  if (mobEl) mobEl.textContent = txt;
  if (sub) {
    sub.textContent = `Hedef: ${state.targetDate.split('-').reverse().join('.')}`;
  }
}

function editTargetDate() {
  document.getElementById('targetDateInput').value = state.targetDate || '2027-06-19';
  openModal('dateModal');
}

function saveTargetDateForm(e) {
  e.preventDefault();
  const val = document.getElementById('targetDateInput').value.trim();
  if (val && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
    state.targetDate = val;
    saveState();
    renderCountdown();
    closeModal('dateModal');
    showToast('Hedef tarih güncellendi! 🎯');
  }
}

/* =========================================================
   3. PROGRAM (WEEKLY SCHEDULE) ENGINE
   ========================================================= */


const WEEK_COLLAPSE_KEY = 'yks_studyo_week_collapsed_v1';

function loadWeekCollapsedMap(todayIdx) {
  try {
    const raw = localStorage.getItem(WEEK_COLLAPSE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) {}
  // Mobilde ilk açılışta sadece Bugün açık, diğer günler kapalı gelsin
  const isMobile = typeof window !== 'undefined' && window.innerWidth <= 720;
  const map = {};
  for (let i = 0; i < 7; i++) {
    map[i] = isMobile ? (i !== todayIdx) : false;
  }
  return map;
}

function saveWeekCollapsedMap(map) {
  try { localStorage.setItem(WEEK_COLLAPSE_KEY, JSON.stringify(map)); } catch (e) {}
}

function toggleWeekDayCard(dIdx) {
  const map = loadWeekCollapsedMap(getTodayIndex());
  map[dIdx] = !map[dIdx];
  saveWeekCollapsedMap(map);
  renderProgram();
}

function setAllWeekDaysCollapsed(collapsed) {
  const map = {};
  for (let i = 0; i < 7; i++) map[i] = !!collapsed;
  saveWeekCollapsedMap(map);
  renderProgram();
}

function setProgramView(view) {
  programView = view;
  document.getElementById('viewDailyBtn').classList.toggle('active', view === 'daily');
  document.getElementById('viewWeeklyBtn').classList.toggle('active', view === 'weekly');
  document.getElementById('dailyProgramView').style.display = view === 'daily' ? 'block' : 'none';
  document.getElementById('weeklyProgramView').style.display = view === 'weekly' ? 'block' : 'none';
  renderProgram();
}

function renderProgram() {
  // Progress calculation
  let totalTasks = 0, doneTasks = 0;
  state.schedule.forEach(day => {
    totalTasks += day.length;
    doneTasks += day.filter(t => t.done).length;
  });
  const pct = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;
  document.getElementById('weekProgressText').textContent = `${doneTasks} / ${totalTasks} görev (%${pct})`;
  document.getElementById('weekProgressFill').style.width = pct + '%';

  const todayIdx = getTodayIndex();

  // Render Day Pills
  const pillsHtml = DAYS.map((name, idx) => {
    const tasks = state.schedule[idx];
    const mins = tasks.reduce((s, t) => s + (Number(t.duration) || 0), 0);
    const done = tasks.filter(t => t.done).length;
    const isActive = idx === selectedDayIndex ? 'active' : '';
    const isToday = idx === todayIdx ? 'is-today' : '';
    return `
      <button class="day-pill ${isActive} ${isToday}" onclick="selectDay(${idx})">
        <span class="day-pill-name">${DAYS_SHORT[idx]}${idx === todayIdx ? ' •' : ''}</span>
        <span class="day-pill-meta">${done}/${tasks.length} • ${formatMins(mins)}</span>
      </button>
    `;
  }).join('');
  document.getElementById('dayPills').innerHTML = pillsHtml;

  // Render Selected Day Tasks
  const dayTasks = state.schedule[selectedDayIndex];
  const dayTotalMin = dayTasks.reduce((s, t) => s + (Number(t.duration) || 0), 0);
  const dayDone = dayTasks.filter(t => t.done).length;
  document.getElementById('selectedDayTitle').textContent = DAYS[selectedDayIndex] + (selectedDayIndex === todayIdx ? ' (Bugün)' : '');
  document.getElementById('selectedDayMeta').textContent = `${dayDone}/${dayTasks.length} tamamlandı • Toplam tahmini süre: ${formatMins(dayTotalMin)}`;

  const listEl = document.getElementById('dayTaskList');
  if (dayTasks.length === 0) {
    listEl.innerHTML = `<div style="text-align:center; padding:34px 16px; color:var(--text-muted);">
      Bu gün için henüz görev yok. "+ Bu Güne Ekle" butonunu kullanabilir ya da ${esc(state.companion.name)}'ya yazabilirsin!
    </div>`;
  } else {
    listEl.innerHTML = dayTasks.map((t, idx) => {
      const barCol = CAT_COLORS[t.category] || CAT_COLORS['Diğer'];
      return `
        <div class="task-item ${t.done ? 'done' : ''}">
          <button class="task-check" onclick="toggleTaskDone(${selectedDayIndex}, '${t.id}')" aria-label="Tamamlandı">✓</button>
          <div class="task-cat-bar" style="background:${barCol}"></div>
          <div class="task-body">
            <div class="task-top">
              <span class="task-title">${esc(t.title)}</span>
              <span class="badge" style="color:${barCol}">${esc(t.category)}</span>
              <span class="badge">⏳ ${formatMins(t.duration)}</span>
            </div>
            ${t.note ? `<div class="task-note">${esc(t.note)}</div>` : ''}
          </div>
          <div class="task-actions">
            <button class="btn btn-sm btn-soft" onclick="startTimerForTask(${selectedDayIndex}, '${t.id}')" title="Bu görev için sayacı aç">▶ Başlat</button>
            ${idx > 0 ? `<button class="btn btn-icon" onclick="moveTaskOrder(${selectedDayIndex}, '${t.id}', -1)" title="Yukarı taşı">↑</button>` : ''}
            ${idx < dayTasks.length - 1 ? `<button class="btn btn-icon" onclick="moveTaskOrder(${selectedDayIndex}, '${t.id}', 1)" title="Aşağı taşı">↓</button>` : ''}
            <button class="btn btn-icon" onclick="openTaskModal(${selectedDayIndex}, '${t.id}')" title="Düzenle">✎</button>
            <button class="btn btn-icon btn-danger" onclick="deleteTask(${selectedDayIndex}, '${t.id}')" title="Sil">✕</button>
          </div>
        </div>
      `;
    }).join('');
  }

  // Render Weekly Grid if active
  if (programView === 'weekly') {
    const collapsedMap = loadWeekCollapsedMap(todayIdx);
    const allCollapsed = DAYS.every((_, idx) => !!collapsedMap[idx]);
    const toolbarHtml = `
      <div class="week-toolbar-row">
        <span style="font-size:12.5px; color:var(--text-muted); font-weight:700;">Gün başlıklarına dokunarak açıp kapatabilirsin</span>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" onclick="setAllWeekDaysCollapsed(false)">📂 Tümünü Aç</button>
          <button type="button" class="btn btn-sm" onclick="setAllWeekDaysCollapsed(true)">📁 Tümünü Kapat</button>
        </div>
      </div>
    `;
    const gridHtml = DAYS.map((name, dIdx) => {
      const tasks = state.schedule[dIdx];
      const mins = tasks.reduce((s, t) => s + (Number(t.duration) || 0), 0);
      const doneCnt = tasks.filter(t => t.done).length;
      const isCol = !!collapsedMap[dIdx];
      return `
        <div class="week-day-card ${dIdx === todayIdx ? 'is-today' : ''} ${isCol ? 'collapsed' : ''}">
          <div class="week-day-head" onclick="toggleWeekDayCard(${dIdx})" role="button" tabindex="0">
            <div style="display:flex; align-items:center; gap:9px; min-width:0; flex:1;">
              <span class="week-day-chev">${isCol ? '▸' : '▾'}</span>
              <div style="min-width:0;">
                <div><strong>${name}</strong>${dIdx === todayIdx ? ' <span class="badge" style="color:var(--accent)">Bugün</span>' : ''}</div>
                <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">${doneCnt}/${tasks.length} görev • ${formatMins(mins)}</div>
              </div>
            </div>
            <button type="button" class="btn btn-sm" onclick="event.stopPropagation(); openTaskModal(${dIdx})" title="Bu güne görev ekle">+</button>
          </div>
          <div class="week-day-body">
            ${tasks.length ? tasks.map(t => `
              <div class="week-mini-task ${t.done ? 'done' : ''}" onclick="toggleTaskDone(${dIdx}, '${t.id}')">
                <span class="mini-dot" style="background:${CAT_COLORS[t.category] || CAT_COLORS['Diğer']}"></span>
                <span style="flex:1; font-weight:600;">${esc(t.title)}</span>
                <span style="font-size:11.5px; color:var(--text-muted);">${formatMins(t.duration)}</span>
              </div>
            `).join('') : '<div style="font-size:12.5px; color:var(--text-muted); padding:8px 0;">Boş gün</div>'}
          </div>
        </div>
      `;
    }).join('');
    document.getElementById('weekGrid').innerHTML = toolbarHtml + gridHtml;
  }
}

function selectDay(idx) {
  selectedDayIndex = idx;
  renderProgram();
}

function toggleTaskDone(dayIdx, taskId) {
  const t = state.schedule[dayIdx].find(x => x.id === taskId);
  if (!t) return;
  t.done = !t.done;
  saveState();
  renderProgram();
  if (t.done) {
    reactCompanion('happy', getPersonaLine('taskDone', t.title));
  }
}

function moveTaskOrder(dayIdx, taskId, delta) {
  const arr = state.schedule[dayIdx];
  const idx = arr.findIndex(x => x.id === taskId);
  const next = idx + delta;
  if (idx < 0 || next < 0 || next >= arr.length) return;
  [arr[idx], arr[next]] = [arr[next], arr[idx]];
  saveState();
  renderProgram();
}

function deleteTask(dayIdx, taskId) {
  const t = state.schedule[dayIdx].find(x => x.id === taskId);
  if (!t) return;
  state.schedule[dayIdx] = state.schedule[dayIdx].filter(x => x.id !== taskId);
  saveState();
  renderProgram();
  showToast(`"${t.title}" silindi.`);
}

function resetWeekChecks() {
  if (!confirm('Tüm günlerdeki tamamlandı tikleri temizlensin mi? (Görevlerin silinmez)')) return;
  state.schedule.forEach(day => day.forEach(t => t.done = false));
  saveState();
  renderProgram();
  showToast('Yeni hafta için tikler sıfırlandı! 💪');
  reactCompanion('excited', getPersonaLine('newWeek'));
}

function restoreDefaultProgram() {
  if (!confirm('Mevcut haftalık programın yerine dengeli varsayılan YKS programı yüklensin mi?')) return;
  state.schedule = getDefaultSchedule();
  saveState();
  renderProgram();
  showToast('Varsayılan program yüklendi!');
}

function openTaskModal(dayIdx = selectedDayIndex, editId = null) {
  const daySel = document.getElementById('taskDayInput');
  daySel.innerHTML = DAYS.map((d, i) => `<option value="${i}">${d}</option>`).join('');
  daySel.value = String(dayIdx);

  if (editId) {
    const t = state.schedule[dayIdx].find(x => x.id === editId);
    if (!t) return;
    document.getElementById('taskModalTitle').textContent = 'Görevi Düzenle';
    document.getElementById('editTaskId').value = `${dayIdx}::${editId}`;
    document.getElementById('taskTitleInput').value = t.title;
    document.getElementById('taskDurInput').value = t.duration;
    document.getElementById('taskCatInput').value = t.category;
    document.getElementById('taskNoteInput').value = t.note || '';
  } else {
    document.getElementById('taskModalTitle').textContent = 'Yeni Görev Ekle';
    document.getElementById('editTaskId').value = '';
    document.getElementById('taskTitleInput').value = '';
    document.getElementById('taskDurInput').value = 45;
    document.getElementById('taskCatInput').value = 'Rutin';
    document.getElementById('taskNoteInput').value = '';
  }
  openModal('taskModal');
  setTimeout(() => document.getElementById('taskTitleInput').focus(), 80);
}

function saveTaskForm(e) {
  e.preventDefault();
  const newDayIdx = Number(document.getElementById('taskDayInput').value);
  const title = document.getElementById('taskTitleInput').value.trim();
  const duration = Math.max(5, Number(document.getElementById('taskDurInput').value) || 45);
  const category = document.getElementById('taskCatInput').value;
  const note = document.getElementById('taskNoteInput').value.trim();
  const editKey = document.getElementById('editTaskId').value;

  if (!title) return;

  if (editKey) {
    const [oldDayStr, taskId] = editKey.split('::');
    const oldDayIdx = Number(oldDayStr);
    const existing = state.schedule[oldDayIdx].find(x => x.id === taskId);
    if (existing) {
      if (oldDayIdx !== newDayIdx) {
        state.schedule[oldDayIdx] = state.schedule[oldDayIdx].filter(x => x.id !== taskId);
        state.schedule[newDayIdx].push({ ...existing, title, duration, category, note });
      } else {
        existing.title = title;
        existing.duration = duration;
        existing.category = category;
        existing.note = note;
      }
    }
    showToast('Görev güncellendi! ✨');
  } else {
    state.schedule[newDayIdx].push({ id: uid(), title, duration, category, note, done: false });
    showToast(`${DAYS[newDayIdx]} programına eklendi!`);
    reactCompanion('happy', `${DAYS[newDayIdx]} programına "${title}" eklendi!`);
  }

  selectedDayIndex = newDayIdx;
  saveState();
  renderProgram();
  closeModal('taskModal');
}

function startTimerForTask(dayIdx, taskId) {
  const t = state.schedule[dayIdx].find(x => x.id === taskId);
  if (!t) return;
  if (clock.running && !confirm('Şu an çalışan bir sayaç var. Sıfırlayıp bu göreve geçilsin mi?')) return;

  stopClockInternal();
  setClockMode('countdown');
  setCountdownPreset(t.duration);
  document.getElementById('sessionTitleInput').value = t.title;
  document.getElementById('sessionCatInput').value = t.category;
  document.getElementById('sessionNoteInput').value = t.note || '';
  switchTab('focus');
  showToast(`"${t.title}" için ${t.duration} dk zamanlayıcı hazır!`);
  reactCompanion('focus', `"${t.title}" zamanı! Hazırsan başlat butonuna bas 🔥`);
}
