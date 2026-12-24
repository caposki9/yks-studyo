// =========================================================
// MODUL: curriculum.js — YKS Müfredat, Kaynak Takibi, D/Y & AI Kontrolü
// Unity karşılığı: CurriculumManager
// =========================================================

// === [BASLA: MUFREDAT_MODULU] ===
const CURR_STORAGE_KEY = 'yks_studyo_curriculum_v1';
const CURR_IMP_META = {
  critical: { label: '🔥 Kritik', cls: 'curr-imp-critical', rank: 4 },
  high:     { label: '⭐ Yüksek', cls: 'curr-imp-high', rank: 3 },
  medium:   { label: '📌 Orta',   cls: 'curr-imp-medium', rank: 2 },
  low:      { label: '⚪ Düşük',  cls: 'curr-imp-low', rank: 1 }
};

let currData = loadCurriculumData();
let currDYMode = 'add';

function makeTopic(name, importance = 'medium', osymFreq = '') {
  return {
    id: 'ct_' + Math.random().toString(36).slice(2, 9),
    name,
    importance,
    osymFreq,
    doneResources: [],
    extraResources: [],
    correct: 0,
    wrong: 0,
    note: ''
  };
}

function getDefaultCurriculumData() {
  return {
    subjects: [
      {
        id: 'tyt_turkce', exam: 'TYT', name: 'TYT Türkçe', color: 'var(--cat-rutin)', collapsed: true,
        resources: ['Paragraf / Soru Bankası'],
        topics: [
          makeTopic('Paragraf (Anlam & Yapı)', 'critical', 'Yılda 23-26 soru'),
          makeTopic('Sözcükte & Cümlede Anlam', 'high', 'Yılda 5-7 soru'),
          makeTopic('Ses Bilgisi', 'medium', 'Yılda 1 soru'),
          makeTopic('Yazım Kuralları', 'critical', 'Yılda 2 soru'),
          makeTopic('Noktalama İşaretleri', 'critical', 'Yılda 2 soru'),
          makeTopic('Sözcük Yapısı (Ek-Kök)', 'high', 'Yılda 1-2 soru'),
          makeTopic('Sözcük Türleri', 'high', 'Yılda 2 soru'),
          makeTopic('Cümlenin Ögeleri & Türleri', 'medium', 'Yılda 1-2 soru'),
          makeTopic('Fiilde Çatı & Fiilimsiler', 'medium', 'Yılda 1 soru')
        ]
      },
      {
        id: 'tyt_mat', exam: 'TYT', name: 'TYT Matematik', color: 'var(--cat-mat)', collapsed: false,
        resources: ['1. Kaynak', '2. Kaynak'],
        topics: [
          makeTopic('Temel Kavramlar & Sayı Basamakları', 'high', 'Yılda 2-3 soru'),
          makeTopic('Bölünebilme & EBOB-EKOK', 'medium', 'Yılda 1-2 soru'),
          makeTopic('Rasyonel Sayılar', 'medium', 'Yılda 1-2 soru'),
          makeTopic('Basit Eşitsizlikler & Mutlak Değer', 'high', 'Yılda 2 soru'),
          makeTopic('Üslü Sayılar', 'high', 'Yılda 1-2 soru'),
          makeTopic('Köklü Sayılar', 'high', 'Yılda 1-2 soru'),
          makeTopic('Çarpanlara Ayırma & Oran-Orantı', 'medium', 'Yılda 1-2 soru'),
          makeTopic('Problemler (Sayı-Kesir-Yaş-Yüzde-Hız)', 'critical', 'Yılda 10-12 soru'),
          makeTopic('Kümeler & Mantık', 'high', 'Yılda 2 soru'),
          makeTopic('Fonksiyonlar', 'critical', 'Yılda 2-3 soru'),
          makeTopic('Polinomlar & 2. Derece Denklemler', 'medium', 'Yılda 1 soru'),
          makeTopic('Permütasyon - Kombinasyon - Olasılık', 'high', 'Yılda 2 soru'),
          makeTopic('Veri & İstatistik', 'low', 'Yılda 1 soru')
        ]
      },
      {
        id: 'geo', exam: 'TYT', name: 'TYT-AYT Geometri', color: 'var(--cat-mat)', collapsed: true,
        resources: ['1. Kaynak', '2. Kaynak'],
        topics: [
          makeTopic('Doğruda & Üçgende Açılar', 'high', 'Temel taş'),
          makeTopic('Dik, İkizkenar & Eşkenar Üçgen', 'critical', 'Her yıl 2-3 soru'),
          makeTopic('Üçgende Benzerlik & Alan', 'critical', 'Her yıl 2-3 soru'),
          makeTopic('Açıortay & Kenarortay', 'medium', 'Yılda 1 soru'),
          makeTopic('Çokgenler & Özel Dörtgenler', 'critical', 'Yılda 3-4 soru'),
          makeTopic('Çember & Daire', 'critical', 'AYT + TYT 3 soru'),
          makeTopic('Analitik Geometri', 'critical', 'AYT 2-3 soru'),
          makeTopic('Katı Cisimler', 'high', 'Yılda 2 soru'),
          makeTopic('Dönüşüm Geometrisi', 'medium', 'AYT 1 soru')
        ]
      },
      {
        id: 'tyt_fizik', exam: 'TYT', name: 'TYT Fizik', color: 'var(--cat-fen)', collapsed: true,
        resources: ['1. Kaynak'],
        topics: [
          makeTopic('Fizik Bilimine Giriş & Madde Özellikleri', 'medium', 'Yılda 1 soru'),
          makeTopic('Hareket & Kuvvet', 'high', 'Yılda 1 soru'),
          makeTopic('İş, Güç & Enerji', 'medium', 'Yılda 1 soru'),
          makeTopic('Isı, Sıcaklık & Genleşme', 'high', 'Yılda 1 soru'),
          makeTopic('Elektrostatik & Elektrik Akımı', 'critical', 'Yılda 1-2 soru'),
          makeTopic('Basınç & Kaldırma Kuvveti', 'critical', 'Yılda 1-2 soru'),
          makeTopic('Dalgalar', 'high', 'Yılda 1 soru'),
          makeTopic('Optik', 'critical', 'Yılda 1-2 soru')
        ]
      },
      {
        id: 'tyt_kimya', exam: 'TYT', name: 'TYT Kimya', color: 'var(--cat-fen)', collapsed: true,
        resources: ['1. Kaynak'],
        topics: [
          makeTopic('Kimya Bilimi & Atom Yapısı', 'high', 'Yılda 1-2 soru'),
          makeTopic('Periyodik Sistem', 'high', 'Yılda 1 soru'),
          makeTopic('Kimyasal Türler Arası Etkileşimler', 'critical', 'Yılda 1-2 soru'),
          makeTopic('Maddenin Halleri', 'medium', 'Yılda 1 soru'),
          makeTopic('Mol Kavramı & Kimyasal Hesaplamalar', 'high', 'Yılda 1 soru'),
          makeTopic('Karışımlar', 'high', 'Yılda 1 soru'),
          makeTopic('Asitler, Bazlar & Tuzlar', 'high', 'Yılda 1 soru'),
          makeTopic('Kimya Her Yerde', 'low', 'Yılda 0-1 soru')
        ]
      },
      {
        id: 'tyt_biyo', exam: 'TYT', name: 'TYT Biyoloji', color: 'var(--cat-fen)', collapsed: true,
        resources: ['1. Kaynak'],
        topics: [
          makeTopic('Canlıların Ortak Özellikleri & Temel Bileşenler', 'high', 'Yılda 1 soru'),
          makeTopic('Hücre & Madde Geçişleri', 'critical', 'Yılda 1-2 soru'),
          makeTopic('Canlıların Sınıflandırılması', 'high', 'Yılda 1 soru'),
          makeTopic('Hücre Bölünmeleri (Mitoz-Mayoz)', 'high', 'Yılda 1 soru'),
          makeTopic('Kalıtım', 'critical', 'Yılda 1 soru'),
          makeTopic('Ekosistem Ekolojisi', 'high', 'Yılda 1 soru')
        ]
      },
      {
        id: 'ayt_mat', exam: 'AYT', name: 'AYT Matematik', color: 'var(--cat-mat)', collapsed: true,
        resources: ['1. Kaynak', '2. Kaynak'],
        topics: [
          makeTopic('Polinomlar & 2. Derece Denklemler', 'high', 'Yılda 2-3 soru'),
          makeTopic('Karmaşık Sayılar & Parabol', 'high', 'Yılda 2 soru'),
          makeTopic('2. Dereceden Eşitsizlikler', 'high', 'Yılda 1-2 soru'),
          makeTopic('Fonksiyon Uygulamaları', 'high', 'Yılda 2 soru'),
          makeTopic('Trigonometri', 'critical', 'Yılda 4-5 soru'),
          makeTopic('Logaritma', 'critical', 'Yılda 2-3 soru'),
          makeTopic('Diziler', 'high', 'Yılda 1-2 soru'),
          makeTopic('Limit & Süreklilik', 'critical', 'Yılda 2 soru'),
          makeTopic('Türev', 'critical', 'Yılda 4 soru'),
          makeTopic('İntegral', 'critical', 'Yılda 4 soru')
        ]
      },
      {
        id: 'ayt_fizik', exam: 'AYT', name: 'AYT Fizik', color: 'var(--cat-fen)', collapsed: true,
        resources: ['1. Kaynak', '2. Kaynak'],
        topics: [
          makeTopic('Vektörler & Bağıl Hareket', 'medium', 'Yılda 1 soru'),
          makeTopic('Newton Hareket Yasaları & Atışlar', 'high', 'Yılda 2 soru'),
          makeTopic('İş-Enerji & İtme-Momentum', 'high', 'Yılda 2 soru'),
          makeTopic('Tork, Denge & Basit Makineler', 'high', 'Yılda 1-2 soru'),
          makeTopic('Elektrik Alan, Potansiyel & Sığa', 'critical', 'Yılda 2 soru'),
          makeTopic('Manyetizma & Alternatif Akım', 'critical', 'Yılda 2 soru'),
          makeTopic('Çembersel & Basit Harmonik Hareket', 'critical', 'Yılda 2-3 soru'),
          makeTopic('Dalga Mekaniği', 'high', 'Yılda 1-2 soru'),
          makeTopic('Atom Fiziği & Modern Fizik', 'high', 'Yılda 2 soru')
        ]
      },
      {
        id: 'ayt_kimya', exam: 'AYT', name: 'AYT Kimya', color: 'var(--cat-fen)', collapsed: true,
        resources: ['1. Kaynak'],
        topics: [
          makeTopic('Modern Atom Teorisi', 'high', 'Yılda 1-2 soru'),
          makeTopic('Gazlar', 'high', 'Yılda 1-2 soru'),
          makeTopic('Sıvı Çözeltiler & Çözünürlük', 'high', 'Yılda 1-2 soru'),
          makeTopic('Kimyasal Tepkimelerde Enerji', 'high', 'Yılda 1 soru'),
          makeTopic('Tepkime Hızı & Kimyasal Denge', 'critical', 'Yılda 2 soru'),
          makeTopic('Asit-Baz Dengesi & Kçç', 'critical', 'Yılda 2 soru'),
          makeTopic('Kimya ve Elektrik (Elektrokimya)', 'critical', 'Yılda 2 soru'),
          makeTopic('Organik Kimya', 'critical', 'Yılda 3-4 soru')
        ]
      },
      {
        id: 'ayt_biyo', exam: 'AYT', name: 'AYT Biyoloji', color: 'var(--cat-fen)', collapsed: true,
        resources: ['1. Kaynak'],
        topics: [
          makeTopic('Sinir, Endokrin & Duyu Sistemleri', 'critical', 'Yılda 2-3 soru'),
          makeTopic('Destek-Hareket & Sindirim Sistemi', 'high', 'Yılda 1-2 soru'),
          makeTopic('Dolaşım, Solunum & Boşaltım Sistemi', 'critical', 'Yılda 2-3 soru'),
          makeTopic('Üreme & Komünite-Popülasyon Ekolojisi', 'high', 'Yılda 2 soru'),
          makeTopic('Genden Proteine (Nükleik Asit & Sentez)', 'critical', 'Yılda 2 soru'),
          makeTopic('Fotosentez & Hücresel Solunum', 'critical', 'Yılda 2 soru'),
          makeTopic('Bitki Biyolojisi', 'critical', 'Yılda 2-3 soru')
        ]
      }
    ]
  };
}

function loadCurriculumData() {
  try {
    const raw = localStorage.getItem(CURR_STORAGE_KEY);
    if (!raw) return getDefaultCurriculumData();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.subjects) || parsed.subjects.length === 0) {
      return getDefaultCurriculumData();
    }
    return parsed;
  } catch (e) {
    return getDefaultCurriculumData();
  }
}

function saveCurriculumData() {
  try {
    localStorage.setItem(CURR_STORAGE_KEY, JSON.stringify(currData));
  } catch (e) {
    showToast('Müfredat kaydedilirken depolama uyarısı oluştu.');
  }
}

function getTopicActiveResources(subj, topic) {
  const list = [];
  const pushU = r => {
    const clean = String(r || '').trim();
    if (clean && !list.includes(clean)) list.push(clean);
  };
  (subj.resources || []).forEach(pushU);
  (topic.extraResources || []).forEach(pushU);
  return list;
}

function getTopicProgress(subj, topic) {
  const resList = getTopicActiveResources(subj, topic);
  const doneSet = new Set(topic.doneResources || []);
  if (resList.length === 0) {
    const isDone = doneSet.has('__MANUAL__');
    return { done: isDone ? 1 : 0, total: 1, pct: isDone ? 100 : 0, isComplete: isDone };
  }
  const doneCount = resList.filter(r => doneSet.has(r)).length;
  const pct = Math.round((doneCount / resList.length) * 100);
  return { done: doneCount, total: resList.length, pct, isComplete: doneCount === resList.length };
}

function getSubjectStats(subj) {
  let resDone = 0, resTotal = 0, topicsDone = 0, correct = 0, wrong = 0;
  (subj.topics || []).forEach(t => {
    const p = getTopicProgress(subj, t);
    resDone += p.done;
    resTotal += p.total;
    if (p.isComplete) topicsDone++;
    correct += Number(t.correct) || 0;
    wrong += Number(t.wrong) || 0;
  });
  const pct = resTotal > 0 ? Math.round((resDone / resTotal) * 100) : 0;
  const attempts = correct + wrong;
  const acc = attempts > 0 ? Math.round((correct / attempts) * 100) : null;
  return { resDone, resTotal, topicsDone, topicsTotal: (subj.topics || []).length, pct, correct, wrong, attempts, acc };
}

// =========================================================
// ARAYÜZ RENDER & AKORDİYON KONTROLÜ
// =========================================================
function renderCurriculum() {
  const listEl = document.getElementById('currAccordionList');
  if (!listEl) return;

  let allDone = 0, allTotal = 0, tytDone = 0, tytTotal = 0, aytDone = 0, aytTotal = 0;
  let allTopicsDone = 0, allTopicsCount = 0, totC = 0, totW = 0, critLeft = 0;

  currData.subjects.forEach(s => {
    const st = getSubjectStats(s);
    allDone += st.resDone; allTotal += st.resTotal;
    allTopicsDone += st.topicsDone; allTopicsCount += st.topicsTotal;
    totC += st.correct; totW += st.wrong;
    if (s.exam === 'AYT') { aytDone += st.resDone; aytTotal += st.resTotal; }
    else { tytDone += st.resDone; tytTotal += st.resTotal; }

    (s.topics || []).forEach(t => {
      if (t.importance === 'critical' && !getTopicProgress(s, t).isComplete) critLeft++;
    });
  });

  const ovPct = allTotal ? Math.round((allDone / allTotal) * 100) : 0;
  const tytPct = tytTotal ? Math.round((tytDone / tytTotal) * 100) : 0;
  const aytPct = aytTotal ? Math.round((aytDone / aytTotal) * 100) : 0;
  const totAttempts = totC + totW;
  const totAcc = totAttempts > 0 ? Math.round((totC / totAttempts) * 100) : null;

  const setTxt = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
  setTxt('cStatOverall', `%${ovPct}`);
  setTxt('cStatTopicsDone', `${allTopicsDone} / ${allTopicsCount} konu bitti`);
  setTxt('cStatSplit', `%${tytPct} / %${aytPct}`);
  setTxt('cStatAccuracy', totAcc !== null ? `%${totAcc}` : '—');
  setTxt('cStatDYSub', `${totC}D / ${totW}Y (${totAttempts} soru)`);
  setTxt('cStatCriticalLeft', String(critLeft));

  const anyExpanded = currData.subjects.some(s => !s.collapsed);
  const togAllBtn = document.getElementById('currToggleAllBtn');
  if (togAllBtn) togAllBtn.textContent = anyExpanded ? '📁 Tümünü Kapat' : '📂 Tümünü Aç';

  const qNorm = trNorm(document.getElementById('currFilterSearch')?.value || '');
  const fExam = document.getElementById('currFilterExam')?.value || 'ALL';
  const fImp = document.getElementById('currFilterImp')?.value || 'ALL';
  const fStat = document.getElementById('currFilterStatus')?.value || 'ALL';
  const hasTopicFilter = !!(qNorm || fImp !== 'ALL' || fStat !== 'ALL');

  const htmlBlocks = [];

  for (const subj of currData.subjects) {
    if (fExam !== 'ALL' && subj.exam !== fExam) continue;

    const filteredTopics = (subj.topics || []).filter(t => {
      const prog = getTopicProgress(subj, t);
      if (fImp !== 'ALL' && t.importance !== fImp) return false;
      if (fStat === 'TODO' && prog.isComplete) return false;
      if (fStat === 'DONE' && !prog.isComplete) return false;
      if (qNorm) {
        const resStr = getTopicActiveResources(subj, t).join(' ');
        const hay = trNorm(`${subj.name} ${t.name} ${t.osymFreq} ${t.note} ${resStr}`);
        if (!hay.includes(qNorm)) return false;
      }
      return true;
    });

    if (hasTopicFilter && filteredTopics.length === 0) continue;

    const st = getSubjectStats(subj);
    const isExpanded = qNorm ? true : !subj.collapsed;
    const accTag = st.acc !== null
      ? `<span class="badge" style="color:${st.acc >= 75 ? 'var(--success)' : (st.acc >= 50 ? 'var(--warning)' : 'var(--danger)')}">%${st.acc} (${st.correct}D/${st.wrong}Y)</span>`
      : '';

    const resChipsHtml = (subj.resources || []).map((r, rIdx) => `
      <span class="curr-res-chip">
        📘 ${esc(r)}
        <button type="button" onclick="removeSubjectResource('${subj.id}', ${rIdx})" title="Kaynağı kaldır">✕</button>
      </span>
    `).join('') || '<span style="font-size:12px; color:var(--text-muted);">Henüz ders kaynağı yok</span>';

    const topicsHtml = filteredTopics.map(t => {
      const prog = getTopicProgress(subj, t);
      const imp = CURR_IMP_META[t.importance] || CURR_IMP_META.medium;
      const activeRes = getTopicActiveResources(subj, t);
      const doneSet = new Set(t.doneResources || []);
      const attempts = (Number(t.correct) || 0) + (Number(t.wrong) || 0);
      const acc = attempts > 0 ? Math.round(((Number(t.correct) || 0) / attempts) * 100) : null;

      const pillsHtml = activeRes.length > 0
        ? activeRes.map(r => {
            const checked = doneSet.has(r);
            const encR = encodeURIComponent(r);
            return `<button type="button" class="curr-book-pill ${checked ? 'checked' : ''}" onclick="toggleTopicResource('${subj.id}','${t.id}','${encR}')">${checked ? '✓' : '⬜'} ${esc(r)}</button>`;
          }).join('')
        : `<button type="button" class="curr-book-pill ${prog.isComplete ? 'checked' : ''}" onclick="toggleTopicResource('${subj.id}','${t.id}','__MANUAL__')">${prog.isComplete ? '✓ Tamamlandı' : '⬜ Konuyu Bitir'}</button>`;

      const dyText = attempts > 0
        ? `<span style="color:var(--success)">${t.correct}D</span> <span style="color:var(--danger)">${t.wrong}Y</span> <span style="color:var(--text-muted)">(%${acc})</span>`
        : '+ D/Y Gir';

      return `
        <div class="curr-topic-row ${prog.isComplete ? 'topic-done' : ''}">
          <div class="curr-topic-top">
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; flex:1; min-width:160px;">
              <span class="curr-topic-name">${esc(t.name)}</span>
              <span class="curr-imp-badge ${imp.cls}">${imp.label}</span>
              ${t.osymFreq ? `<span class="badge">${esc(t.osymFreq)}</span>` : ''}
            </div>
            <div style="display:flex; align-items:center; gap:5px;">
              <button type="button" class="btn btn-icon" style="width:28px;height:28px;min-height:28px;" onclick="openCurrTopicModal('${subj.id}','${t.id}')" title="Konuyu düzenle">✎</button>
              <button type="button" class="btn btn-icon btn-danger" style="width:28px;height:28px;min-height:28px;" onclick="deleteCurrTopic('${subj.id}','${t.id}')" title="Konuyu sil">✕</button>
            </div>
          </div>

          ${t.note ? `<div style="font-size:12px; color:var(--text-muted);">📝 ${esc(t.note)}</div>` : ''}

          <div class="curr-topic-bottom">
            <div class="curr-book-pills">${pillsHtml}</div>
            <div class="curr-stats-actions">
              <button type="button" class="curr-dy-pill" onclick="openCurrDYModal('${subj.id}','${t.id}')" title="Doğru / Yanlış ekle veya düzenle">${dyText}</button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    htmlBlocks.push(`
      <div class="curr-subject-card ${isExpanded ? 'expanded' : ''}">
        <button type="button" class="curr-subject-head" onclick="toggleCurriculumSubject('${subj.id}')">
          <div class="curr-subj-left">
            <span class="curr-chevron">▸</span>
            <div class="curr-subj-title-wrap">
              <div class="curr-subj-title">
                <span class="badge" style="color:${subj.color || 'var(--accent)'}">${esc(subj.exam)}</span>
                <span>${esc(subj.name)}</span>
                ${accTag}
              </div>
              <div class="curr-subj-meta">${st.topicsDone}/${st.topicsTotal} konu bitti • ${(subj.resources || []).length} kaynak${hasTopicFilter ? ` • ${filteredTopics.length} eşleşen` : ''}</div>
            </div>
          </div>
          <div class="curr-subj-right">
            <div class="curr-mini-prog">
              <span class="curr-mini-pct">%${st.pct}</span>
              <div class="curr-mini-track">
                <div class="curr-mini-fill" style="width:${st.pct}%"></div>
              </div>
            </div>
          </div>
        </button>

        <div class="curr-subject-body">
          <div class="curr-res-bar">
            <div class="curr-res-chips">${resChipsHtml}</div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button type="button" class="btn btn-sm btn-soft" onclick="openCurrResourceModal('${subj.id}')">+ Kaynak Ekle</button>
              <button type="button" class="btn btn-sm" onclick="openCurrTopicModal('${subj.id}')">+ Konu Ekle</button>
            </div>
          </div>
          <div class="curr-topic-list">${topicsHtml || '<div style="text-align:center; padding:16px; font-size:12.5px; color:var(--text-muted);">Bu derste henüz konu yok.</div>'}</div>
        </div>
      </div>
    `);
  }

  listEl.innerHTML = htmlBlocks.length > 0
    ? htmlBlocks.join('')
    : '<div class="card" style="text-align:center; padding:32px; color:var(--text-muted);">Bu filtrelere uyan ders veya konu bulunamadı.</div>';
}

function toggleCurriculumSubject(subjId) {
  const s = currData.subjects.find(x => x.id === subjId);
  if (!s) return;
  s.collapsed = !s.collapsed;
  saveCurriculumData();
  renderCurriculum();
}

function toggleAllCurriculumSubjects() {
  const anyExpanded = currData.subjects.some(s => !s.collapsed);
  currData.subjects.forEach(s => { s.collapsed = anyExpanded; });
  saveCurriculumData();
  renderCurriculum();
}

function toggleTopicResource(subjId, topicId, encodedRes) {
  const s = currData.subjects.find(x => x.id === subjId);
  const t = s?.topics?.find(x => x.id === topicId);
  if (!t) return;
  const resName = decodeURIComponent(encodedRes);
  if (!Array.isArray(t.doneResources)) t.doneResources = [];
  const idx = t.doneResources.indexOf(resName);
  const wasComplete = getTopicProgress(s, t).isComplete;

  if (idx !== -1) t.doneResources.splice(idx, 1);
  else t.doneResources.push(resName);

  const nowComplete = getTopicProgress(s, t).isComplete;
  saveCurriculumData();
  renderCurriculum();

  if (!wasComplete && nowComplete) {
    showToast(`"${t.name}" tüm kaynaklardan tamamlandı! 🎉`);
    reactCompanion('excited', `${s.name} — "${t.name}" konusunu tamamen bitirmişsin! Harika ilerleme ✨`);
  }
}

// =========================================================
// MODALLAR: KAYNAK, D/Y VE KONU DÜZENLEME
// =========================================================
function openCurrResourceModal(subjId) {
  const s = currData.subjects.find(x => x.id === subjId);
  if (!s) return;
  document.getElementById('currResModalTitle').textContent = `📘 ${s.name} — Kaynak Ekle`;
  document.getElementById('currResSubjId').value = subjId;
  document.getElementById('currResNameInput').value = '';
  openModal('currResourceModal');
  setTimeout(() => document.getElementById('currResNameInput').focus(), 80);
}

function saveCurrResourceForm(e) {
  e.preventDefault();
  const subjId = document.getElementById('currResSubjId').value;
  const resName = document.getElementById('currResNameInput').value.trim();
  const s = currData.subjects.find(x => x.id === subjId);
  if (!s || !resName) return;
  if (!Array.isArray(s.resources)) s.resources = [];
  if (s.resources.some(r => trNorm(r) === trNorm(resName))) {
    showToast('Bu kaynak zaten ekli.');
    return;
  }
  s.resources.push(resName);
  saveCurriculumData();
  closeModal('currResourceModal');
  renderCurriculum();
  showToast(`"${resName}" kaynağı ${s.name} dersine eklendi! 📘`);
}

function removeSubjectResource(subjId, resIdx) {
  const s = currData.subjects.find(x => x.id === subjId);
  if (!s || !s.resources || !s.resources[resIdx]) return;
  const resName = s.resources[resIdx];
  if (!confirm(`"${resName}" kaynağı ${s.name} dersinden kaldırılsın mı?`)) return;
  s.resources.splice(resIdx, 1);
  (s.topics || []).forEach(t => {
    if (Array.isArray(t.doneResources)) {
      t.doneResources = t.doneResources.filter(r => r !== resName);
    }
  });
  saveCurriculumData();
  renderCurriculum();
  showToast(`"${resName}" kaldırıldı.`);
}

function openCurrDYModal(subjId, topicId) {
  const s = currData.subjects.find(x => x.id === subjId);
  const t = s?.topics?.find(x => x.id === topicId);
  if (!t) return;
  document.getElementById('currDYSubjId').value = subjId;
  document.getElementById('currDYTopicId').value = topicId;
  document.getElementById('currDYTitle').textContent = `${t.name} — D/Y Girişi`;
  const tot = (Number(t.correct) || 0) + (Number(t.wrong) || 0);
  const acc = tot > 0 ? Math.round(((Number(t.correct) || 0) / tot) * 100) : 0;
  document.getElementById('currDYCurrent').textContent = tot > 0
    ? `Mevcut toplam: ${t.correct} Doğru, ${t.wrong} Yanlış (%${acc} isabet)`
    : 'Henüz kayıtlı soru yok.';
  setCurrDYMode('add');
  openModal('currDYModal');
  setTimeout(() => document.getElementById('currDYCorrectInput').focus(), 80);
}

function setCurrDYMode(mode) {
  currDYMode = mode === 'set' ? 'set' : 'add';
  document.getElementById('currDYModeAddBtn').classList.toggle('active', currDYMode === 'add');
  document.getElementById('currDYModeSetBtn').classList.toggle('active', currDYMode === 'set');

  const subjId = document.getElementById('currDYSubjId').value;
  const topicId = document.getElementById('currDYTopicId').value;
  const t = currData.subjects.find(x => x.id === subjId)?.topics?.find(x => x.id === topicId);

  if (currDYMode === 'set' && t) {
    document.getElementById('currDYCorrectInput').value = String(t.correct || 0);
    document.getElementById('currDYWrongInput').value = String(t.wrong || 0);
  } else {
    document.getElementById('currDYCorrectInput').value = '0';
    document.getElementById('currDYWrongInput').value = '0';
  }
}

function saveCurrDYForm(e) {
  e.preventDefault();
  const subjId = document.getElementById('currDYSubjId').value;
  const topicId = document.getElementById('currDYTopicId').value;
  const t = currData.subjects.find(x => x.id === subjId)?.topics?.find(x => x.id === topicId);
  if (!t) return;

  const c = Math.max(0, Number(document.getElementById('currDYCorrectInput').value) || 0);
  const w = Math.max(0, Number(document.getElementById('currDYWrongInput').value) || 0);

  if (currDYMode === 'add') {
    t.correct = (Number(t.correct) || 0) + c;
    t.wrong = (Number(t.wrong) || 0) + w;
  } else {
    t.correct = c;
    t.wrong = w;
  }

  saveCurriculumData();
  closeModal('currDYModal');
  renderCurriculum();
  showToast(`${t.name}: ${t.correct}D / ${t.wrong}Y kaydedildi 📊`);
}

function resetCurrTopicDY() {
  const subjId = document.getElementById('currDYSubjId').value;
  const topicId = document.getElementById('currDYTopicId').value;
  const t = currData.subjects.find(x => x.id === subjId)?.topics?.find(x => x.id === topicId);
  if (!t) return;
  t.correct = 0;
  t.wrong = 0;
  saveCurriculumData();
  closeModal('currDYModal');
  renderCurriculum();
  showToast('Konunun D/Y sayacı sıfırlandı.');
}

function openCurrTopicModal(subjId, topicId = null) {
  const s = currData.subjects.find(x => x.id === subjId);
  if (!s) return;
  const t = topicId ? s.topics.find(x => x.id === topicId) : null;

  document.getElementById('currTopicModalTitle').textContent = t ? `Konuyu Düzenle (${s.name})` : `${s.name} — Yeni Konu`;
  document.getElementById('currTopicSubjId').value = subjId;
  document.getElementById('currTopicId').value = t ? t.id : '';
  document.getElementById('currTopicNameInput').value = t ? t.name : '';
  document.getElementById('currTopicImpInput').value = t ? (t.importance || 'medium') : 'high';
  document.getElementById('currTopicFreqInput').value = t ? (t.osymFreq || '') : '';
  document.getElementById('currTopicExtraResInput').value = t && Array.isArray(t.extraResources) ? t.extraResources.join(', ') : '';
  document.getElementById('currTopicNoteInput').value = t ? (t.note || '') : '';

  openModal('currTopicModal');
  setTimeout(() => document.getElementById('currTopicNameInput').focus(), 80);
}

function saveCurrTopicForm(e) {
  e.preventDefault();
  const subjId = document.getElementById('currTopicSubjId').value;
  const topicId = document.getElementById('currTopicId').value;
  const s = currData.subjects.find(x => x.id === subjId);
  if (!s) return;

  const name = document.getElementById('currTopicNameInput').value.trim();
  if (!name) return;
  const importance = document.getElementById('currTopicImpInput').value || 'medium';
  const osymFreq = document.getElementById('currTopicFreqInput').value.trim();
  const extraRaw = document.getElementById('currTopicExtraResInput').value;
  const extraResources = extraRaw.split(',').map(x => x.trim()).filter(Boolean);
  const note = document.getElementById('currTopicNoteInput').value.trim();

  if (topicId) {
    const t = s.topics.find(x => x.id === topicId);
    if (t) {
      t.name = name;
      t.importance = importance;
      t.osymFreq = osymFreq;
      t.extraResources = extraResources;
      t.note = note;
    }
    showToast('Konu güncellendi ✨');
  } else {
    const nt = makeTopic(name, importance, osymFreq);
    nt.extraResources = extraResources;
    nt.note = note;
    s.topics.push(nt);
    showToast(`"${name}" konusu eklendi 📚`);
  }

  saveCurriculumData();
  closeModal('currTopicModal');
  renderCurriculum();
}

function deleteCurrTopic(subjId, topicId) {
  const s = currData.subjects.find(x => x.id === subjId);
  const t = s?.topics?.find(x => x.id === topicId);
  if (!t) return;
  if (!confirm(`"${t.name}" konusu ${s.name} müfredatından silinsin mi?`)) return;
  s.topics = s.topics.filter(x => x.id !== topicId);
  saveCurriculumData();
  renderCurriculum();
  showToast('Konu silindi.');
}

function resetCurriculumToDefault() {
  if (!confirm('Müfredat varsayılan YKS Sayısal listesine sıfırlansın mı? (Mevcut kaynak tikleri ve D/Y verileri silinir)')) return;
  currData = getDefaultCurriculumData();
  saveCurriculumData();
  renderCurriculum();
  showToast('Varsayılan YKS müfredatı yüklendi ♻️');
}

function exportCurriculumBackup() {
  const blob = new Blob([JSON.stringify(currData, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `yks_mufredat_${toLocalDateStr(new Date())}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Müfredat yedeği indirildi 📦');
}

function importCurriculumBackup(event) {
  const file = event.target.files && event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!parsed || !Array.isArray(parsed.subjects)) throw new Error('Geçersiz format');
      currData = parsed;
      saveCurriculumData();
      renderCurriculum();
      showToast('Müfredat yedeği yüklendi 🎉');
    } catch (e) {
      showToast('Dosya okunamadı.');
    }
  };
  reader.readAsText(file);
}

function askAssistantCurriculumAnalysis() {
  toggleChat(true);
  sendQuickChat('Müfredat ilerlememe, kaynak durumuma, konu önemlerine ve girdiğim Doğru/Yanlış oranlarına bakarak şu an en kritik 3 önceliğimi ve önerdiğin çalışma sırasını çıkarır mısın?');
}

// =========================================================
// GEMİNİ ASİSTAN ENTEGRASYONU (OKUMA + TAM KONTROL)
// =========================================================
function findCurrSubjectFuzzy(query) {
  const q = trNorm(query || '');
  if (!q) return null;
  let exact = currData.subjects.find(s => trNorm(s.name) === q || s.id === q);
  if (exact) return exact;
  const normQ = q.replace(/\bmat\b/g, 'matematik').replace(/\bfiz\b/g, 'fizik').replace(/\bkim\b/g, 'kimya').replace(/\bbiyo\b/g, 'biyoloji').replace(/\bgeo\b/g, 'geometri');
  return currData.subjects.find(s => {
    const sn = trNorm(s.name);
    return sn.includes(normQ) || normQ.includes(sn);
  }) || currData.subjects.find(s => {
    const tokens = normQ.split(/\s+/).filter(Boolean);
    const sn = trNorm(s.name);
    return tokens.length > 0 && tokens.every(tok => sn.includes(tok));
  }) || null;
}

function findCurrTopicFuzzy(subj, topicQuery) {
  if (!subj || !Array.isArray(subj.topics)) return null;
  const q = trNorm(topicQuery || '');
  if (!q) return null;
  return subj.topics.find(t => trNorm(t.name) === q)
    || subj.topics.find(t => trNorm(t.name).includes(q) || q.includes(trNorm(t.name)))
    || subj.topics.find(t => {
      const toks = q.split(/\s+/).filter(w => w.length >= 2);
      const tn = trNorm(t.name);
      return toks.length > 0 && toks.some(tok => tn.includes(tok));
    }) || null;
}

function getCurriculumPromptSummary() {
  if (!currData || !Array.isArray(currData.subjects)) return '';
  const subjLines = [];
  const criticalPending = [];
  const weakDY = [];

  for (const s of currData.subjects) {
    const st = getSubjectStats(s);
    const books = (s.resources || []).join(', ') || 'Yok';
    const dyStr = st.attempts > 0 ? `, D/Y:${st.correct}/${st.wrong}(%${st.acc})` : '';
    subjLines.push(`${s.name}: %${st.pct} (${st.topicsDone}/${st.topicsTotal} konu, Kaynak:[${books}]${dyStr})`);

    for (const t of (s.topics || [])) {
      const p = getTopicProgress(s, t);
      if (t.importance === 'critical' && !p.isComplete) {
        criticalPending.push(`${s.name}-${t.name}(%${p.pct})`);
      }
      const att = (Number(t.correct) || 0) + (Number(t.wrong) || 0);
      if (att >= 5) {
        const acc = Math.round(((Number(t.correct) || 0) / att) * 100);
        if (acc < 80) weakDY.push({ label: `${s.name}-${t.name}(${t.correct}D/${t.wrong}Y,%${acc})`, acc });
      }
    }
  }

  weakDY.sort((a, b) => a.acc - b.acc);
  const out = ['Ders İlerlemeleri:\n' + subjLines.join('\n')];
  if (criticalPending.length > 0) {
    out.push('Bitmemiş Kritik Konular: ' + criticalPending.slice(0, 10).join(', '));
  }
  if (weakDY.length > 0) {
    out.push('Düşük İsabetli Konular: ' + weakDY.slice(0, 8).map(x => x.label).join(', '));
  }
  return out.join('\n');
}

function executeCurriculumAction(act) {
  if (!act || !act.type || !act.type.startsWith('curr_')) return false;
  let changed = false;

  const findSubjAndTopic = () => {
    let s = findCurrSubjectFuzzy(act.subject);
    let t = s ? findCurrTopicFuzzy(s, act.topic) : null;
    if (!t && act.topic) {
      for (const cand of currData.subjects) {
        const hit = findCurrTopicFuzzy(cand, act.topic);
        if (hit) { s = cand; t = hit; break; }
      }
    }
    return { s, t };
  };

  if (act.type === 'curr_add_resource') {
    const resName = String(act.resource || '').trim();
    if (!resName) return false;
    const { s, t } = findSubjAndTopic();
    if (act.topic && t) {
      if (!Array.isArray(t.extraResources)) t.extraResources = [];
      if (!t.extraResources.some(r => trNorm(r) === trNorm(resName))) {
        t.extraResources.push(resName);
        changed = true;
      }
    } else if (s) {
      if (!Array.isArray(s.resources)) s.resources = [];
      if (!s.resources.some(r => trNorm(r) === trNorm(resName))) {
        s.resources.push(resName);
        changed = true;
      }
    }
  } else if (act.type === 'curr_remove_resource') {
    const qRes = trNorm(act.resource || '');
    const { s, t } = findSubjAndTopic();
    if (!qRes) return false;
    if (act.topic && t && Array.isArray(t.extraResources)) {
      const before = t.extraResources.length;
      t.extraResources = t.extraResources.filter(r => !trNorm(r).includes(qRes));
      if (t.extraResources.length !== before) changed = true;
    } else if (s && Array.isArray(s.resources)) {
      const target = s.resources.find(r => trNorm(r) === qRes || trNorm(r).includes(qRes));
      if (target) {
        s.resources = s.resources.filter(r => r !== target);
        (s.topics || []).forEach(tp => {
          if (Array.isArray(tp.doneResources)) tp.doneResources = tp.doneResources.filter(r => r !== target);
        });
        changed = true;
      }
    }
  } else if (act.type === 'curr_toggle_resource') {
    const { s, t } = findSubjAndTopic();
    if (s && t) {
      const activeRes = getTopicActiveResources(s, t);
      const qRes = trNorm(act.resource || '');
      let targetRes = qRes
        ? (activeRes.find(r => trNorm(r) === qRes || trNorm(r).includes(qRes) || qRes.includes(trNorm(r))) || act.resource)
        : (activeRes[0] || '__MANUAL__');
      if (targetRes && targetRes !== '__MANUAL__' && !activeRes.includes(targetRes)) {
        if (!Array.isArray(t.extraResources)) t.extraResources = [];
        t.extraResources.push(targetRes);
      }
      if (!Array.isArray(t.doneResources)) t.doneResources = [];
      const wantDone = act.done !== false;
      if (wantDone && !t.doneResources.includes(targetRes)) {
        t.doneResources.push(targetRes);
        changed = true;
      } else if (!wantDone && t.doneResources.includes(targetRes)) {
        t.doneResources = t.doneResources.filter(r => r !== targetRes);
        changed = true;
      }
    }
  } else if (act.type === 'curr_set_importance') {
    const { t } = findSubjAndTopic();
    const imp = String(act.importance || '').toLowerCase().trim();
    if (t) {
      if (CURR_IMP_META[imp]) { t.importance = imp; changed = true; }
      if (typeof act.osymFreq === 'string' && act.osymFreq.trim()) { t.osymFreq = act.osymFreq.trim(); changed = true; }
    }
  } else if (act.type === 'curr_log_stats') {
    const { t } = findSubjAndTopic();
    if (t) {
      const c = Math.max(0, Number(act.correct) || 0);
      const w = Math.max(0, Number(act.wrong) || 0);
      if (act.mode === 'set') {
        t.correct = c;
        t.wrong = w;
      } else {
        t.correct = (Number(t.correct) || 0) + c;
        t.wrong = (Number(t.wrong) || 0) + w;
      }
      changed = true;
    }
  } else if (act.type === 'curr_add_topic') {
    const s = findCurrSubjectFuzzy(act.subject);
    const tName = String(act.topic || '').trim();
    if (s && tName && !s.topics.some(x => trNorm(x.name) === trNorm(tName))) {
      const imp = CURR_IMP_META[act.importance] ? act.importance : 'medium';
      s.topics.push(makeTopic(tName, imp, String(act.osymFreq || '').trim()));
      changed = true;
    }
  } else if (act.type === 'curr_delete_topic') {
    const { s, t } = findSubjAndTopic();
    if (s && t) {
      s.topics = s.topics.filter(x => x.id !== t.id);
      changed = true;
    }
  }

  if (changed) {
    saveCurriculumData();
    if (document.getElementById('tab-curriculum')?.classList.contains('active')) {
      renderCurriculum();
    }
  }
  return changed;
}
// === [BITIS: MUFREDAT_MODULU] ===
