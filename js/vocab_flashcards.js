// =========================================================
// MODUL: vocab_flashcards.js — DuoCards Tarzı Kelime Kutusu, SM-2 Aralıklı Tekrar (SRS),
//                              Flashcards, AI Hikaye (Vurgulu Kelimeler) & Alıştırma Motoru
// Unity karşılığı: SpacedRepetitionEngine / FlashcardStudio
// =========================================================

// === [BASLA: DUOCARDS_SRS_VE_FLASHCARDS] ===
const SRS_DAY_MS = 24 * 60 * 60 * 1000;

let srsSession = null; // { spaceId, blockId, mode: 'vocab'|'flashcards', tab: 'cards'|'story'|'quiz', queue: [], idx: 0, flipped: false, stats: { again, hard, good, easy }, story: null, quiz: null }

function createSrsCard({ front = '', back = '', example = '', tag = '', lang = 'en-US' }) {
  return {
    id: 'crd_' + uid(),
    front: String(front || '').trim(),
    back: String(back || '').trim(),
    example: String(example || '').trim(),
    tag: String(tag || '').trim(),
    lang: String(lang || 'en-US').trim(),
    box: 0,           // 0 = Yeni, 1..5 = Öğrenme kutusu
    ease: 2.5,        // SM-2 kolaylık katsayısı (1.3 - 3.0)
    intervalDays: 0,  // Sonraki tekrar aralığı (gün)
    reps: 0,          // Ardışık doğru sayısı
    lapses: 0,        // Unutma sayısı
    nextDue: 0,       // Zaman damgası (ms)
    lastReviewed: 0
  };
}

function normalizeSrsCard(raw) {
  if (!raw) return null;
  if (typeof raw === 'string') {
    const parts = raw.split(/\s*[:=\-–]\s*/);
    return createSrsCard({ front: parts[0] || raw, back: parts.slice(1).join(' - ') || '' });
  }
  const front = String(raw.front || raw.word || raw.term || '').trim();
  const back = String(raw.back || raw.meaning || raw.answer || '').trim();
  if (!front) return null;
  return {
    ...createSrsCard({
      front,
      back,
      example: raw.example || '',
      tag: raw.tag || '',
      lang: raw.lang || 'en-US'
    }),
    id: raw.id || ('crd_' + uid()),
    box: Number(raw.box) || 0,
    ease: Number(raw.ease) || 2.5,
    intervalDays: Number(raw.intervalDays) || 0,
    reps: Number(raw.reps) || 0,
    lapses: Number(raw.lapses) || 0,
    nextDue: Number(raw.nextDue) || 0,
    lastReviewed: Number(raw.lastReviewed) || 0
  };
}

// DuoCards / SM-2 Hibrit Algoritma (rating: 1=Bilmedim, 2=Zor, 3=Bildim, 4=Çok Kolay)
function reviewSrsCard(card, rating, now = Date.now()) {
  if (!card) return card;
  const r = Number(rating) || 3;
  card.lastReviewed = now;

  if (r === 1) {
    card.lapses = (Number(card.lapses) || 0) + 1;
    card.reps = 0;
    card.box = Math.max(0, (Number(card.box) || 1) - 2);
    card.ease = Math.max(1.3, (Number(card.ease) || 2.5) - 0.2);
    card.intervalDays = 0;
    card.nextDue = now + 10 * 60 * 1000; // 10 dk sonra tekrar
  } else if (r === 2) {
    card.reps = (Number(card.reps) || 0) + 1;
    card.box = Math.min(5, Math.max(1, Number(card.box) || 1));
    card.ease = Math.max(1.3, (Number(card.ease) || 2.5) - 0.14);
    card.intervalDays = card.intervalDays > 0 ? Math.max(1, Math.round(card.intervalDays * 1.2)) : 1;
    card.nextDue = now + card.intervalDays * SRS_DAY_MS;
  } else if (r === 3) {
    card.reps = (Number(card.reps) || 0) + 1;
    card.box = Math.min(5, (Number(card.box) || 0) + 1);
    if (card.reps === 1) card.intervalDays = 1;
    else if (card.reps === 2) card.intervalDays = 3;
    else card.intervalDays = Math.max(2, Math.round((card.intervalDays || 3) * (card.ease || 2.5)));
    card.nextDue = now + card.intervalDays * SRS_DAY_MS;
  } else {
    card.reps = (Number(card.reps) || 0) + 1;
    card.box = Math.min(5, (Number(card.box) || 0) + 2);
    card.ease = Math.min(3.0, (Number(card.ease) || 2.5) + 0.15);
    if (card.reps === 1) card.intervalDays = 3;
    else card.intervalDays = Math.max(4, Math.round((card.intervalDays || 3) * (card.ease || 2.5) * 1.3));
    card.nextDue = now + card.intervalDays * SRS_DAY_MS;
  }
  return card;
}

function getSrsDeckStats(cards, now = Date.now()) {
  const list = Array.isArray(cards) ? cards : [];
  let due = 0, fresh = 0, mastered = 0;
  for (const c of list) {
    if (!c.reps && !c.lastReviewed) fresh++;
    else if ((c.nextDue || 0) <= now) due++;
    if ((c.box || 0) >= 4 && (c.intervalDays || 0) >= 7) mastered++;
  }
  return { total: list.length, due, fresh, mastered };
}

// Akıllı Sıralama: Önce süresi geçen ve çok unutulanlar, arada yeni kartlar, yetmezse en zayıf kartlar
function pickSmartSrsQueue(cards, maxCount = 20, now = Date.now()) {
  const list = Array.isArray(cards) ? [...cards] : [];
  if (list.length === 0) return [];

  const overdue = list
    .filter(c => c.lastReviewed > 0 && (c.nextDue || 0) <= now)
    .sort((a, b) => {
      const urgA = ((now - (a.nextDue || 0)) / SRS_DAY_MS) + (a.lapses || 0) * 1.8 - (a.ease || 2.5);
      const urgB = ((now - (b.nextDue || 0)) / SRS_DAY_MS) + (b.lapses || 0) * 1.8 - (b.ease || 2.5);
      return urgB - urgA;
    });

  const fresh = list.filter(c => !c.lastReviewed);
  const upcoming = list
    .filter(c => c.lastReviewed > 0 && (c.nextDue || 0) > now)
    .sort((a, b) => ((a.ease || 2.5) - (b.ease || 2.5)) || ((a.nextDue || 0) - (b.nextDue || 0)));

  // DuoCards tarzı harmanlama: 2 tekrar + 1 yeni kart dengesi
  const queue = [];
  let oi = 0, fi = 0;
  while (queue.length < maxCount && (oi < overdue.length || fi < fresh.length)) {
    if (oi < overdue.length) queue.push(overdue[oi++]);
    if (queue.length < maxCount && oi < overdue.length) queue.push(overdue[oi++]);
    if (queue.length < maxCount && fi < fresh.length) queue.push(fresh[fi++]);
  }
  for (const u of upcoming) {
    if (queue.length >= maxCount) break;
    queue.push(u);
  }
  return queue;
}

function speakSrsText(text, lang = 'en-US') {
  try {
    if (!window.speechSynthesis || !text) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(String(text));
    utter.lang = lang || 'en-US';
    utter.rate = 0.94;
    window.speechSynthesis.speak(utter);
  } catch (e) {}
}

// =========================================================
// 2. DUOCARDS ÇALIŞMA STÜDYOSU MODALI (KART / HİKAYE / ALIŞTIRMA)
// =========================================================
function getSrsBlockRef(spaceId, blockId) {
  if (typeof wsData === 'undefined') return null;
  const sp = wsData.spaces.find(s => s.id === spaceId);
  const blk = sp?.blocks?.find(b => b.id === blockId);
  return blk ? { sp, blk } : null;
}

function openSrsStudyModal(spaceId, blockId, startTab = 'cards') {
  const ref = getSrsBlockRef(spaceId, blockId);
  if (!ref) return;
  const cards = Array.isArray(ref.blk.cards) ? ref.blk.cards : [];
  if (cards.length === 0) {
    showToast('Önce kutuya birkaç kelime veya kart ekle!');
    return;
  }

  const queue = pickSmartSrsQueue(cards, Math.min(25, cards.length));
  srsSession = {
    spaceId,
    blockId,
    mode: ref.blk.type === 'vocab_box' ? 'vocab' : 'flashcards',
    title: `${ref.sp.icon || '🔤'} ${ref.blk.title}`,
    tab: startTab,
    queue,
    idx: 0,
    flipped: false,
    stats: { again: 0, hard: 0, good: 0, easy: 0 },
    story: null,
    quiz: null
  };

  document.getElementById('srsModalTitle').textContent = srsSession.title;
  const storyTabBtn = document.getElementById('srsTabStoryBtn');
  if (storyTabBtn) storyTabBtn.style.display = srsSession.mode === 'vocab' ? 'inline-flex' : 'inline-flex';
  switchSrsTab(startTab);
  openModal('srsStudyModal');
}

function switchSrsTab(tab) {
  if (!srsSession) return;
  srsSession.tab = tab;
  document.querySelectorAll('.srs-tab-btn').forEach(b => b.classList.toggle('active', b.dataset.srstab === tab));
  document.querySelectorAll('.srs-pane').forEach(p => {
    p.style.display = p.id === 'srsPane_' + tab ? 'block' : 'none';
  });
  if (tab === 'cards') renderSrsCardStage();
}

function renderSrsCardStage() {
  const stage = document.getElementById('srsCardStage');
  if (!stage || !srsSession) return;

  const total = srsSession.queue.length;
  if (srsSession.idx >= total) {
    const st = srsSession.stats;
    const totalDone = st.again + st.hard + st.good + st.easy;
    stage.innerHTML = `
      <div style="text-align:center; padding:28px 16px;">
        <div style="font-size:44px; margin-bottom:8px;">🎉</div>
        <h3 style="margin:0 0 6px;">Harika Tekrar! Oturum Tamamlandı</h3>
        <div style="font-size:13px; color:var(--text-muted); margin-bottom:16px;">
          Toplam ${totalDone} kart çalıştın • ⚡ ${st.easy} Kolay • 🟢 ${st.good} Bildim • 🟠 ${st.hard} Zor • ❌ ${st.again} Tekrar
        </div>
        <div style="display:flex; justify-content:center; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" onclick="openSrsStudyModal('${srsSession.spaceId}','${srsSession.blockId}','cards')">🔄 Yeni Tur Başlat</button>
          <button type="button" class="btn btn-soft" onclick="switchSrsTab('story')">📖 Bu Kelimelerle Hikaye Oku</button>
          <button type="button" class="btn" onclick="switchSrsTab('quiz')">✍️ Alıştırma Çöz</button>
        </div>
      </div>
    `;
    if (typeof reactCompanion === 'function') reactCompanion('excited', 'Harika tekrar yaptın! Kelimeler hafızana kazındı 🎉✨');
    if (typeof spawnCompanionBurst === 'function') spawnCompanionBurst(['🎉', '✨', '💖']);
    return;
  }

  const card = srsSession.queue[srsSession.idx];
  const pct = Math.round((srsSession.idx / Math.max(1, total)) * 100);
  const boxLabel = card.box === 0 ? '🆕 Yeni' : `📦 Kutu ${card.box}/5`;
  const nextInfo = card.intervalDays > 0 ? ` • Aralık: ${card.intervalDays} gün` : '';

  stage.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; font-size:12px; color:var(--text-muted); margin-bottom:6px; font-weight:700;">
      <span>Kart ${srsSession.idx + 1} / ${total} • ${boxLabel}${nextInfo}</span>
      <span>${card.tag ? '🏷️ ' + esc(card.tag) : ''}</span>
    </div>
    <div class="curr-mini-track" style="height:7px; margin-bottom:14px;"><div class="curr-mini-fill" style="width:${pct}%"></div></div>

    <div class="srs-flip-card ${srsSession.flipped ? 'flipped' : ''}" onclick="flipSrsCurrentCard()">
      <div class="srs-card-face srs-front">
        <div style="font-size:11.5px; color:var(--text-muted); font-weight:700; margin-bottom:8px;">ÖN YÜZ (Çevirmek için tıkla veya Boşluk tuşuna bas)</div>
        <div class="srs-big-word">${esc(card.front)}</div>
        ${srsSession.mode === 'vocab' ? `<button type="button" class="btn btn-soft btn-sm" style="margin-top:12px;" onclick="event.stopPropagation(); speakSrsText('${esc(card.front).replace(/'/g, '')}','${esc(card.lang || 'en-US')}')">🔊 Dinle</button>` : ''}
      </div>
      ${srsSession.flipped ? `
        <div class="srs-card-back-reveal">
          <div style="font-size:11.5px; color:var(--accent); font-weight:800; margin-bottom:6px;">ANLAMI / CEVAP</div>
          <div style="font-size:20px; font-weight:800; color:var(--text-main);">${esc(card.back || '—')}</div>
          ${card.example ? `<div style="margin-top:8px; font-size:13px; color:var(--text-muted); font-style:italic;">"${esc(card.example)}" ${srsSession.mode === 'vocab' ? `<button type="button" class="btn btn-sm" style="min-height:22px; padding:1px 7px; font-size:11px; margin-left:6px;" onclick="event.stopPropagation(); speakSrsText('${esc(card.example).replace(/'/g, '')}','${esc(card.lang || 'en-US')}')">🔊</button>` : ''}</div>` : ''}
        </div>
      ` : ''}
    </div>

    ${srsSession.flipped ? `
      <div class="srs-rating-grid">
        <button type="button" class="srs-rate-btn r-again" onclick="rateCurrentSrsCard(1)"><b>1</b> ❌ Bilmedim<span>Tekrar sor</span></button>
        <button type="button" class="srs-rate-btn r-hard" onclick="rateCurrentSrsCard(2)"><b>2</b> 🟠 Zor<span>Kısa aralık</span></button>
        <button type="button" class="srs-rate-btn r-good" onclick="rateCurrentSrsCard(3)"><b>3</b> 🟢 Bildim<span>Normal SRS</span></button>
        <button type="button" class="srs-rate-btn r-easy" onclick="rateCurrentSrsCard(4)"><b>4</b> ⚡ Çok Kolay<span>Uzun aralık</span></button>
      </div>
    ` : `
      <div style="text-align:center; margin-top:12px;">
        <button type="button" class="btn btn-primary" onclick="flipSrsCurrentCard()">👁️ Cevabı Göster</button>
      </div>
    `}
  `;
}

function flipSrsCurrentCard() {
  if (!srsSession) return;
  srsSession.flipped = !srsSession.flipped;
  renderSrsCardStage();
}

function rateCurrentSrsCard(rating) {
  if (!srsSession || srsSession.idx >= srsSession.queue.length) return;
  const card = srsSession.queue[srsSession.idx];
  reviewSrsCard(card, rating);

  if (rating === 1) {
    srsSession.stats.again++;
    // Aynı oturumda 2-3 kart sonra tekrar sor (DuoCards tekniği!)
    const insertAt = Math.min(srsSession.queue.length, srsSession.idx + 3);
    srsSession.queue.splice(insertAt, 0, card);
  } else if (rating === 2) srsSession.stats.hard++;
  else if (rating === 3) srsSession.stats.good++;
  else srsSession.stats.easy++;

  if (typeof saveWorkspaceData === 'function') saveWorkspaceData();
  if (typeof renderActiveWorkspace === 'function') renderActiveWorkspace();

  srsSession.idx++;
  srsSession.flipped = false;
  renderSrsCardStage();
}

// =========================================================
// 3. DUOCARDS AI HİKAYE MODU (ÇALIŞILAN KELİMELER FARKLI VURGULU + UZUNLUK AYARI)
// =========================================================
function highlightWordsInStoryHtml(storyText, wordPairs) {
  let html = esc(storyText);
  const sorted = [...wordPairs].sort((a, b) => b.front.length - a.front.length);
  for (const wp of sorted) {
    const clean = wp.front.trim();
    if (clean.length < 2) continue;
    const escapedRe = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(${escapedRe}[a-zA-ZçğıöşüÇĞİÖŞÜ]*)`, 'gi');
    const meaningSafe = esc(wp.back || '').replace(/'/g, '');
    const wordSafe = esc(clean).replace(/'/g, '');
    html = html.replace(
      re,
      `<mark class="srs-word-hl" title="${meaningSafe}" onclick="showToast('🔤 ${wordSafe} = ${meaningSafe}'); speakSrsText('${wordSafe}')">$1</mark>`
    );
  }
  return html;
}

async function generateSrsAiStory() {
  if (!srsSession) return;
  const ref = getSrsBlockRef(srsSession.spaceId, srsSession.blockId);
  const out = document.getElementById('srsStoryOutput');
  if (!ref || !out) return;

  const wordCount = Math.max(3, Math.min(15, Number(document.getElementById('srsStoryWordCount')?.value) || 6));
  const lengthMode = document.getElementById('srsStoryLength')?.value || 'medium';
  const level = document.getElementById('srsStoryLevel')?.value || 'B1';
  const genre = document.getElementById('srsStoryGenre')?.value || 'Günlük Hayat / Macera';
  const lengthSpec = lengthMode === 'short' ? 'yaklaşık 70-100 kelime (kısa)' : (lengthMode === 'long' ? 'yaklaşık 260-340 kelime (uzun ve detaylı)' : 'yaklaşık 150-200 kelime (orta)');

  const targetCards = pickSmartSrsQueue(ref.blk.cards || [], wordCount);
  if (targetCards.length === 0) return;

  out.innerHTML = '<div class="exam-notice-box">⏳ Kelimelerinle özel hikaye yazılıyor...</div>';

  try {
    const wordListStr = targetCards.map(c => `- ${c.front} (${c.back})`).join('\n');
    const isVocab = srsSession.mode === 'vocab';
    const aiRes = await geminiGenerateJsonWithFallback([{
      text: `Sen DuoCards tarzında çalışan harika bir dil ve öğrenme hikaye yazarısın.
Aşağıdaki hedef kelimelerin/kavramların TAMAMINI doğal şekilde kullanarak akıcı bir hikaye yaz:
${wordListStr}

Ayarlar:
- Uzunluk: ${lengthSpec}
- Seviye: ${level}
- Tür / Tema: ${genre}
- Dil: ${isVocab ? 'Hedef kelimelerin dilinde (genellikle İngilizce) yaz, sonra tam Türkçe çevirisini de ver.' : 'Akıcı Türkçe anlatım hikayesi yaz.'}
- ÖNEMLİ: Hedef kelimeleri hikayede aynen geçir ki uygulama onları renkli vurgulayabilsin.

SADECE geçerli JSON döndür:
{"title":"Hikaye Başlığı","story":"Hikaye metni...","translation":"Tam Türkçe çevirisi (hikaye zaten Türkçeyse kısa özet)"}`
    }], { temperature: 0.65 });

    let cleaned = String(aiRes.text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
    const fb = cleaned.indexOf('{'); const lb = cleaned.lastIndexOf('}');
    if (fb !== -1 && lb > fb) cleaned = cleaned.slice(fb, lb + 1);
    const data = JSON.parse(cleaned);

    srsSession.story = { ...data, words: targetCards };
    const highlighted = highlightWordsInStoryHtml(data.story || '', targetCards);
    const pills = targetCards.map(c => `<span class="badge" style="color:var(--accent); cursor:pointer;" onclick="speakSrsText('${esc(c.front).replace(/'/g, '')}')">🔊 ${esc(c.front)} = ${esc(c.back)}</span>`).join('');

    out.innerHTML = `
      <div class="pr-nlm-card">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
          <strong style="font-size:15.5px;">📖 ${esc(data.title || 'Hikaye')}</strong>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="btn btn-sm btn-soft" onclick="speakSrsText(srsSession.story.story)">🔊 Hikayeyi Dinle</button>
            <button type="button" class="btn btn-sm" onclick="document.getElementById('srsStoryTransBox').classList.toggle('show')">🇹🇷 Çeviriyi Göster</button>
            <button type="button" class="btn btn-primary btn-sm" onclick="saveSrsStoryToNotebook()">📓 Deftere Kaydet</button>
          </div>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:5px; margin-bottom:10px;">${pills}</div>
        <div class="srs-story-text">${highlighted}</div>
        <div style="font-size:11.5px; color:var(--text-muted); margin-top:6px;">💡 Renkli vurgulanan kelimelere dokunarak anlamını görüp telaffuzunu dinleyebilirsin!</div>
        <div id="srsStoryTransBox" class="srs-trans-box">
          <strong>🇹🇷 Türkçe Çeviri / Özet:</strong><br>${esc(data.translation || '')}
        </div>
      </div>
    `;
  } catch (err) {
    out.innerHTML = `<div class="exam-notice-box">⚠️ Hikaye oluşturulamadı: ${esc(err.message)}</div>`;
  }
}

function saveSrsStoryToNotebook() {
  if (!srsSession?.story || typeof saveStructuredNoteToNotebook !== 'function') return;
  const st = srsSession.story;
  const wordsLine = (st.words || []).map(w => `${w.front} = ${w.back}`).join(', ');
  saveStructuredNoteToNotebook({
    notebook: srsSession.title,
    title: `📖 ${st.title || 'Kelime Hikayesi'}`,
    content: `Hedef Kelimeler: ${wordsLine}\n\n${st.story}\n\n--- Çeviri ---\n${st.translation || ''}`,
    tags: ['Hikaye', 'Kelime Kutusu']
  });
  showToast('Hikaye Not Defterine kaydedildi! 📓✨');
}

// =========================================================
// 4. KELİMELERİMLE ALIŞTIRMA & SORU ÇÖZÜMÜ (OTOMATİK SRS GÜNCELLEMELİ)
// =========================================================
async function generateSrsAiQuiz() {
  if (!srsSession) return;
  const ref = getSrsBlockRef(srsSession.spaceId, srsSession.blockId);
  const out = document.getElementById('srsQuizOutput');
  if (!ref || !out) return;

  const qCount = Math.max(3, Math.min(12, Number(document.getElementById('srsQuizCount')?.value) || 6));
  const targetCards = pickSmartSrsQueue(ref.blk.cards || [], qCount);
  if (targetCards.length === 0) return;

  out.innerHTML = '<div class="exam-notice-box">⏳ Kelimelerinle boşluk doldurma ve çoktan seçmeli alıştırma hazırlanıyor...</div>';

  try {
    const wordListStr = targetCards.map(c => `- id:${c.id} | ${c.front} = ${c.back}`).join('\n');
    const aiRes = await geminiGenerateJsonWithFallback([{
      text: `Aşağıdaki kelimeler/kartlar için ${targetCards.length} adet pratik alıştırma sorusu oluştur (boşluk doldurma cümlesi veya bağlam içi anlam sorusu).
Her soru listedeki bir kartın id'sine bağlı olsun ("cardId").
Kartlar:
${wordListStr}

SADECE geçerli JSON döndür:
{"questions":[{"cardId":"...","question":"Boşluklu cümle veya soru metni","options":{"A":"...","B":"...","C":"...","D":"..."},"answer":"B","explanation":"Kısa Türkçe açıklama"}]}`
    }], { temperature: 0.3 });

    let cleaned = String(aiRes.text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
    const fb = cleaned.indexOf('{'); const lb = cleaned.lastIndexOf('}');
    if (fb !== -1 && lb > fb) cleaned = cleaned.slice(fb, lb + 1);
    const parsed = JSON.parse(cleaned);
    const qs = Array.isArray(parsed.questions) ? parsed.questions : [];
    if (qs.length === 0) throw new Error('Soru oluşturulamadı.');

    srsSession.quiz = { questions: qs, picks: Array(qs.length).fill(''), graded: false };
    renderSrsQuizUI();
  } catch (err) {
    out.innerHTML = `<div class="exam-notice-box">⚠️ Alıştırma oluşturulamadı: ${esc(err.message)}</div>`;
  }
}

function pickSrsQuizOpt(qi, letter) {
  if (!srsSession?.quiz || srsSession.quiz.graded) return;
  srsSession.quiz.picks[qi] = srsSession.quiz.picks[qi] === letter ? '' : letter;
  renderSrsQuizUI();
}

function gradeSrsQuiz() {
  if (!srsSession?.quiz) return;
  srsSession.quiz.graded = true;
  const ref = getSrsBlockRef(srsSession.spaceId, srsSession.blockId);
  if (ref && Array.isArray(ref.blk.cards)) {
    srsSession.quiz.questions.forEach((q, i) => {
      const card = ref.blk.cards.find(c => c.id === q.cardId);
      if (!card) return;
      const ok = srsSession.quiz.picks[i] === String(q.answer || '').toUpperCase().trim();
      reviewSrsCard(card, ok ? 3 : 1);
    });
    if (typeof saveWorkspaceData === 'function') saveWorkspaceData();
    if (typeof renderActiveWorkspace === 'function') renderActiveWorkspace();
  }
  renderSrsQuizUI();
  showToast('Alıştırma değerlendirildi & SRS hafıza puanların güncellendi! 🧠✨');
}

function renderSrsQuizUI() {
  const out = document.getElementById('srsQuizOutput');
  if (!out || !srsSession?.quiz) return;
  const qz = srsSession.quiz;

  let banner = '';
  if (qz.graded) {
    let d = 0, y = 0;
    qz.questions.forEach((q, i) => {
      if (qz.picks[i] === String(q.answer || '').toUpperCase().trim()) d++;
      else y++;
    });
    banner = `<div class="exam-notice-box"><strong>🏁 Sonuç: ✅ ${d} Doğru • ❌ ${y} Yanlış/Boş (Kartların SRS tekrar zamanları otomatik güncellendi!)</strong></div>`;
  }

  const rows = qz.questions.map((q, qi) => {
    const ans = String(q.answer || '').toUpperCase().trim();
    const pick = qz.picks[qi];
    const opts = ['A', 'B', 'C', 'D'].filter(k => q.options && q.options[k]).map(k => {
      let cls = 'pr-quiz-opt';
      if (!qz.graded && pick === k) cls += ' selected';
      if (qz.graded) {
        if (k === ans) cls += ' is-correct';
        else if (pick === k && k !== ans) cls += ' is-wrong';
      }
      return `<button type="button" class="${cls}" onclick="pickSrsQuizOpt(${qi},'${k}')"><b>${k})</b> ${esc(q.options[k])}</button>`;
    }).join('');
    return `
      <div class="pr-nlm-card">
        <div style="font-weight:800; font-size:13.5px; margin-bottom:7px;">${qi + 1}. ${esc(q.question)}</div>
        <div style="display:flex; flex-direction:column; gap:5px;">${opts}</div>
        ${qz.graded && q.explanation ? `<div style="margin-top:7px; padding:7px 10px; border-radius:9px; background:var(--accent-soft); font-size:12px;"><b>🔑 (${ans}):</b> ${esc(q.explanation)}</div>` : ''}
      </div>
    `;
  }).join('');

  out.innerHTML = `
    ${banner}
    ${rows}
    ${!qz.graded ? `<button type="button" class="btn btn-primary" style="width:100%;" onclick="gradeSrsQuiz()">✅ Cevapları Kontrol Et & SRS Güncelle</button>` : ''}
  `;
}

// =========================================================
// 5. AI İLE KUTUYA OTOMATİK KELİME / KART ÜRETME
// =========================================================
async function aiPopulateSrsBlock(spaceId, blockId) {
  const ref = getSrsBlockRef(spaceId, blockId);
  if (!ref) return;
  const isVocab = ref.blk.type === 'vocab_box';
  const topic = prompt(
    isVocab ? 'Hangi seviye/konudan kelimeler eklensin? (Örn: B2 Günlük İngilizce, IELTS Akademik, Seyahat)' : 'Hangi dersten/konudan bilgi kartları eklensin? (Örn: TYT Biyoloji Organeller, Organik Kimya)',
    ref.sp.title
  );
  if (!topic || !topic.trim()) return;

  showToast('🤖 AI kartları hazırlıyor...');
  try {
    const aiRes = await geminiGenerateJsonWithFallback([{
      text: `"${topic.trim()}" konusunda 8 adet yüksek kaliteli ${isVocab ? 'kelime kartı (front: yabancı kelime/kalıp, back: Türkçe anlamı, example: kısa örnek cümle)' : 'Flashcard (front: soru/kavram, back: kısa net cevap, example: püf noktası)'} oluştur.
SADECE geçerli JSON döndür:
{"cards":[{"front":"...","back":"...","example":"...","tag":"${topic.trim().slice(0, 18)}"}]}`
    }], { temperature: 0.4 });
    let cleaned = String(aiRes.text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
    const fb = cleaned.indexOf('{'); const lb = cleaned.lastIndexOf('}');
    if (fb !== -1 && lb > fb) cleaned = cleaned.slice(fb, lb + 1);
    const parsed = JSON.parse(cleaned);
    if (!Array.isArray(ref.blk.cards)) ref.blk.cards = [];
    let added = 0;
    for (const raw of (parsed.cards || [])) {
      const c = normalizeSrsCard(raw);
      if (c && !ref.blk.cards.some(x => trNorm(x.front) === trNorm(c.front))) {
        ref.blk.cards.push(c);
        added++;
      }
    }
    if (typeof saveWorkspaceData === 'function') saveWorkspaceData();
    if (typeof renderActiveWorkspace === 'function') renderActiveWorkspace();
    showToast(`✨ ${added} yeni kart "${ref.blk.title}" kutusuna eklendi!`);
  } catch (err) {
    showToast('Kart üretilemedi: ' + err.message);
  }
}

// Klavye kısayolları (Space: çevir, 1-4: puanla)
document.addEventListener('keydown', e => {
  const modal = document.getElementById('srsStudyModal');
  if (!modal || !modal.classList.contains('open') || !srsSession || srsSession.tab !== 'cards') return;
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (e.code === 'Space') { e.preventDefault(); flipSrsCurrentCard(); }
  else if (srsSession.flipped && ['1', '2', '3', '4'].includes(e.key)) {
    rateCurrentSrsCard(Number(e.key));
  }
});
// === [BITIS: DUOCARDS_SRS_VE_FLASHCARDS] ===
