// =========================================================
// MODUL: mixexam.js — Çoklu Kaynaklı Karma Deneme Oluşturucu (Hata Defteri + PDF'ler)
// Unity karşılığı: MultiSourceExamComposer
// =========================================================

// === [BASLA: KARMA_DENEME_MODULU] ===
let mixBasket = [];
let mixBuildBusy = false;

async function initMixExamPane() {
  await ensureMistakesLoaded();
  await ensurePdfBooksLoaded();
  populateMixSourceSelect();
  populateMixModelSelect();
  renderMixBasket();
}

function populateMixModelSelect() {
  const sel = document.getElementById('mixModelSelect');
  if (!sel || typeof loadGeminiConfig !== 'function') return;
  const cfg = loadGeminiConfig();
  const prev = sel.value || 'AUTO';
  const activeName = cfg.model ? ` (${cfg.model})` : '';
  const models = Array.isArray(cfg.cachedModels) ? cfg.cachedModels : [];

  sel.innerHTML = `<option value="AUTO">⚡ Otomatik${esc(activeName)} + Yedek</option>` +
    models.map(m => `<option value="${esc(m.id)}">${esc(m.shortLabel || m.label || m.id)}</option>`).join('');
  sel.value = (prev === 'AUTO' || models.some(m => m.id === prev)) ? prev : 'AUTO';
}

function populateMixSourceSelect() {
  const sel = document.getElementById('mixSourceSelect');
  if (!sel) return;
  const prev = sel.value;
  const opts = [];

  if (mistakesCache.length > 0) {
    opts.push(`<option value="MISTAKES">📕 Hata Defterim (${mistakesCache.length} soru)</option>`);
  }
  for (const b of pdfBooksCache) {
    const tocCnt = Array.isArray(b.toc) ? b.toc.length : 0;
    opts.push(`<option value="BOOK::${esc(b.id)}">📚 ${esc(b.title)} (${esc(b.exam)} ${esc(b.subject)} • ${tocCnt} konu)</option>`);
  }

  if (opts.length === 0) {
    sel.innerHTML = '<option value="">Kaynak bulunamadı</option>';
  } else {
    sel.innerHTML = opts.join('');
    if (prev && Array.from(sel.options).some(o => o.value === prev)) {
      sel.value = prev;
    }
  }
  onMixSourceChange();
}

function onMixSourceChange() {
  const srcVal = document.getElementById('mixSourceSelect')?.value || '';
  const topicSel = document.getElementById('mixTopicSelect');
  if (!topicSel) return;

  if (!srcVal) {
    topicSel.innerHTML = '<option value="ALL">Önce kaynak ekle</option>';
    return;
  }

  if (srcVal === 'MISTAKES') {
    const subjCounts = {};
    const topicCounts = {};
    mistakesCache.forEach(m => {
      subjCounts[m.subject] = (subjCounts[m.subject] || 0) + 1;
      const tk = `${m.subject}::${m.topic}`;
      topicCounts[tk] = (topicCounts[tk] || 0) + 1;
    });

    const htmlParts = [`<option value="ALL">Tüm Dersler & Konular (${mistakesCache.length})</option>`];
    Object.keys(subjCounts).sort((a, b) => a.localeCompare(b, 'tr')).forEach(s => {
      htmlParts.push(`<option value="SUBJ::${esc(s)}">📁 Ders: ${esc(s)} (${subjCounts[s]})</option>`);
    });
    Object.keys(topicCounts).sort((a, b) => a.localeCompare(b, 'tr')).forEach(tk => {
      const [s, t] = tk.split('::');
      htmlParts.push(`<option value="TOPIC::${esc(tk)}">📌 ${esc(s)} — ${esc(t)} (${topicCounts[tk]})</option>`);
    });
    topicSel.innerHTML = htmlParts.join('');
    return;
  }

  if (srcVal.startsWith('BOOK::')) {
    const bookId = srcVal.slice(6);
    const book = pdfBooksCache.find(b => b.id === bookId);
    const toc = Array.isArray(book?.toc) ? book.toc : [];
    if (toc.length === 0) {
      topicSel.innerHTML = '<option value="ALL">⚠️ Konu haritası boş (önce indeksle)</option>';
      return;
    }
    const htmlParts = [`<option value="ALL">Tüm Konular Karma (${toc.length} konu)</option>`];
    toc.forEach(t => {
      const pgCnt = Math.max(1, (Number(t.endPage) || t.startPage) - (Number(t.startPage) || 1) + 1);
      htmlParts.push(`<option value="PDFTOPIC::${esc(t.topic)}">${esc(t.topic)} (${pgCnt}s)</option>`);
    });
    topicSel.innerHTML = htmlParts.join('');
  }
}

function addMixBasketBlock() {
  const srcSel = document.getElementById('mixSourceSelect');
  const topicSel = document.getElementById('mixTopicSelect');
  const countEl = document.getElementById('mixCountInput');
  const diffEl = document.getElementById('mixDiffSelect');

  const sourceKey = srcSel?.value || '';
  if (!sourceKey) {
    showToast('Eklenecek kaynak bulunamadı.');
    return;
  }

  if (sourceKey.startsWith('BOOK::')) {
    const b = pdfBooksCache.find(x => x.id === sourceKey.slice(6));
    if (!b || !Array.isArray(b.toc) || b.toc.length === 0) {
      showToast('Bu PDF kitabının Konu Haritası boş. Önce PDF Bankamdan İçindekileri çıkar.');
      return;
    }
  }

  const sourceLabel = srcSel.options[srcSel.selectedIndex]?.textContent || sourceKey;
  const topicKey = topicSel?.value || 'ALL';
  const topicLabel = topicSel.options[topicSel.selectedIndex]?.textContent || 'Tümü';
  const count = Math.max(1, Math.min(30, Number(countEl?.value) || 4));
  const diff = diffEl?.value || 'ALL';

  mixBasket.push({
    id: uid(),
    sourceKey,
    sourceLabel: sourceLabel.replace(/\s*\([^)]*\)\s*$/, '').trim(),
    topicKey,
    topicLabel: topicLabel.replace(/^[📁📌]\s*/, '').replace(/\s*\(\d+s?\)\s*$/, '').trim(),
    count,
    diff
  });

  renderMixBasket();
  showToast('Kaynak bloğu sepete eklendi! 🧬');
}

function quickFillMixAllSources() {
  mixBasket = [];
  if (mistakesCache.length > 0) {
    mixBasket.push({
      id: uid(),
      sourceKey: 'MISTAKES',
      sourceLabel: '📕 Hata Defterim',
      topicKey: 'ALL',
      topicLabel: 'Tüm Dersler & Konular',
      count: Math.min(3, mistakesCache.length),
      diff: 'ALL'
    });
  }
  for (const b of pdfBooksCache) {
    if (!Array.isArray(b.toc) || b.toc.length === 0) continue;
    mixBasket.push({
      id: uid(),
      sourceKey: 'BOOK::' + b.id,
      sourceLabel: '📚 ' + b.title,
      topicKey: 'ALL',
      topicLabel: 'Tüm Konular Karma',
      count: 3,
      diff: 'ALL'
    });
  }
  renderMixBasket();
  if (mixBasket.length === 0) {
    showToast('Uygun kaynak bulunamadı (PDF kitaplarının Konu Haritası dolu olmalı).');
  } else {
    showToast(`${mixBasket.length} kaynaktan 3'er soru sepete eklendi! ⚡`);
  }
}

function removeMixBasketBlock(blockId) {
  mixBasket = mixBasket.filter(b => b.id !== blockId);
  renderMixBasket();
}

function clearMixBasket() {
  mixBasket = [];
  renderMixBasket();
}

function renderMixBasket() {
  const listEl = document.getElementById('mixBasketList');
  const totEl = document.getElementById('mixTotalTarget');
  const totalQ = mixBasket.reduce((s, b) => s + (Number(b.count) || 0), 0);
  if (totEl) totEl.textContent = String(totalQ);
  if (!listEl) return;

  if (mixBasket.length === 0) {
    listEl.innerHTML = '<div style="text-align:center; padding:16px; font-size:12.5px; color:var(--text-muted);">Sepet henüz boş. Yukarıdan kaynak + konu + adet seçip <b>"+ Ekle"</b> butonuna bas (birden fazla kitap ve Hata Defterini karıştırabilirsin).</div>';
    return;
  }

  listEl.innerHTML = mixBasket.map((b, idx) => {
    const diffBadge = b.diff === 'ALL' ? 'Karışık' : b.diff;
    return `
      <div class="mix-block-item">
        <div style="min-width:0; flex:1;">
          <strong>${idx + 1}. ${esc(b.sourceLabel)}</strong>
          <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">
            ${esc(b.topicLabel)} • <b style="color:var(--accent)">${b.count} soru</b> • ${esc(diffBadge)}
          </div>
        </div>
        <button type="button" class="btn btn-icon btn-danger" style="width:28px;height:28px;min-height:28px;" onclick="removeMixBasketBlock('${b.id}')" title="Bloğu kaldır">✕</button>
      </div>
    `;
  }).join('');
}

function setMixProgress(msg) {
  const el = document.getElementById('mixProgressBar');
  if (!el) return;
  if (msg) { el.textContent = msg; el.classList.add('show'); }
  else { el.classList.remove('show'); }
}

async function buildMixExamAndPreview() {
  if (mixBuildBusy) return;
  if (mixBasket.length === 0) {
    showToast('Önce sepete en az 1 kaynak bloğu ekle (+ Ekle).');
    return;
  }

  const onlyUnused = !!document.getElementById('mixOnlyUnused')?.checked;
  const orderMode = document.getElementById('mixOrderSelect')?.value || 'osym';
  const pickedModel = document.getElementById('mixModelSelect')?.value || 'AUTO';
  const btn = document.getElementById('mixGenerateBtn');

  mixBuildBusy = true;
  if (btn) btn.disabled = true;

  try {
    await ensureMistakesLoaded();
    await ensurePdfBooksLoaded();

    const recentExams = loadExamHistory();
    let allCrops = await pdfDbGetAll(PDF_STORE_CROPS).catch(() => []);
    let allPages = await pdfDbGetAll(PDF_STORE_PAGES).catch(() => []);

    const combined = [];
    const usedIds = new Set();
    const notices = [];
    const sourceNamesUsed = new Set();

    for (let bIdx = 0; bIdx < mixBasket.length; bIdx++) {
      const blk = mixBasket[bIdx];
      setMixProgress(`🧬 Blok ${bIdx + 1}/${mixBasket.length} hazırlanıyor: ${blk.sourceLabel}...`);

      if (blk.sourceKey === 'MISTAKES') {
        let pool = mistakesCache.filter(m => !usedIds.has(m.id));
        if (onlyUnused) pool = pool.filter(m => !m.mastered);

        if (blk.topicKey.startsWith('SUBJ::')) {
          const s = blk.topicKey.slice(6);
          pool = pool.filter(m => m.subject === s);
        } else if (blk.topicKey.startsWith('TOPIC::')) {
          const [s, t] = blk.topicKey.slice(7).split('::');
          pool = pool.filter(m => m.subject === s && m.topic === t);
        }

        const scoreMap = new Map();
        pool.forEach(q => scoreMap.set(q.id, computeQuestionPriority(q, recentExams, 22)));

        const quotas = blk.diff === 'ALL'
          ? { Kolay: 0, Orta: 0, Zor: 0 }
          : { Kolay: blk.diff === 'Kolay' ? blk.count : 0, Orta: blk.diff === 'Orta' ? blk.count : 0, Zor: blk.diff === 'Zor' ? blk.count : 0 };

        const res = pickByDifficultyQuota(pool, Math.min(pool.length, blk.count), quotas, scoreMap);
        res.chosen.forEach(q => {
          combined.push(q);
          usedIds.add(q.id);
        });
        if (res.chosen.length > 0) sourceNamesUsed.add('Hata Defteri');
        if (res.chosen.length < blk.count) {
          notices.push(`Hata Defteri (${blk.topicLabel}): İstenen ${blk.count} sorudan ${res.chosen.length} uygun soru bulundu.`);
        }
      } else if (blk.sourceKey.startsWith('BOOK::')) {
        const bookId = blk.sourceKey.slice(6);
        const book = pdfBooksCache.find(x => x.id === bookId);
        if (!book || !Array.isArray(book.toc) || book.toc.length === 0) continue;

        const targetTopics = blk.topicKey.startsWith('PDFTOPIC::')
          ? new Set([blk.topicKey.slice(10)])
          : new Set(book.toc.map(t => t.topic));

        const filterBookCrops = list => list.filter(c =>
          c.bookId === book.id &&
          !usedIds.has(c.id) &&
          targetTopics.has(c.topic) &&
          (!onlyUnused || (c.usedCount || 0) === 0) &&
          (blk.diff === 'ALL' || c.difficulty === blk.diff)
        );

        let matching = filterBookCrops(allCrops);

        if (matching.length < blk.count) {
          const processedSet = new Set(allPages.filter(p => p.bookId === book.id).map(p => Number(p.pdfPage)));
          const candPages = getTopicPdfPagesOrderedByDifficulty(book, targetTopics, blk.diff, processedSet);
          const maxNewPages = Math.min(3, candPages.length);

          for (let pi = 0; pi < maxNewPages && matching.length < blk.count; pi++) {
            const entry = candPages[pi];
            setMixProgress(`✂️ ${book.title} (${entry.topic} • s.${entry.pdfPage}) kırpılıyor... (${matching.length}/${blk.count})`);
            const newCrops = await detectAndCropQuestionsOnPdfPage(book, entry.pdfPage, entry.topic, pickedModel);
            allCrops.push(...newCrops);
            allPages.push({ bookId: book.id, pdfPage: entry.pdfPage });
            matching = filterBookCrops(allCrops);
          }
        }

        if (matching.length < blk.count && blk.diff !== 'ALL') {
          const relaxed = allCrops.filter(c =>
            c.bookId === book.id &&
            !usedIds.has(c.id) &&
            targetTopics.has(c.topic) &&
            (!onlyUnused || (c.usedCount || 0) === 0) &&
            !matching.some(m => m.id === c.id)
          );
          if (relaxed.length > 0) {
            matching = matching.concat(relaxed.slice(0, blk.count - matching.length));
          }
        }

        matching.sort((a, b) => ((a.usedCount || 0) - (b.usedCount || 0)) || (Math.random() - 0.5));
        const picked = matching.slice(0, blk.count);
        picked.forEach(q => {
          combined.push(q);
          usedIds.add(q.id);
        });
        if (picked.length > 0) sourceNamesUsed.add(book.title);
        if (picked.length < blk.count) {
          notices.push(`${book.title} (${blk.topicLabel}): İstenen ${blk.count} sorudan ${picked.length} soru hazırlanabildi.`);
        }
      }
    }

    if (combined.length === 0) {
      showToast('Sepetteki kaynaklardan uygun soru çıkarılamadı. Filtreleri veya konu haritalarını kontrol et.');
      return;
    }

    const finalQuestions = orderMode === 'by_block'
      ? combined
      : orderExamQuestions(combined, orderMode);

    const srcCount = sourceNamesUsed.size;
    currentPreparedExam = {
      source: 'mix',
      title: srcCount > 1 ? `Karma Deneme (${srcCount} Kaynak)` : `${Array.from(sourceNamesUsed)[0] || 'YKS'} Karma Denemesi`,
      createdAt: Date.now(),
      questions: finalQuestions,
      notices
    };

    renderExamPreview();
    reactCompanion('excited', `${srcCount} farklı kaynaktan ${finalQuestions.length} soruluk karma denemen hazır! 🧬✨`);
  } catch (err) {
    showToast('Karma deneme hatası: ' + (err.message || 'Bilinmeyen hata'));
  } finally {
    mixBuildBusy = false;
    setMixProgress('');
    if (btn) btn.disabled = false;
  }
}
// === [BITIS: KARMA_DENEME_MODULU] ===
