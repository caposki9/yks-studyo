// =========================================================
// MODUL: pdfcrop.js — PDF Otomatik Soru Kırpma (Gemini Vision) & PDF Deneme Motoru
// Unity karşılığı: PdfQuestionExtractor / PdfExamBuilder
// =========================================================

// === [BASLA: PDF_CROP_MODULU] ===
let examSourceType = 'mistakes'; // 'mistakes' | 'pdf'
let exPdfSelectedTopics = new Set();
let pdfCropBusy = false;

async function openExamBuilderWithSource(preferredSource = null, preselectBookId = null) {
    await ensureMistakesLoaded();
    await ensurePdfBooksLoaded();

    const hasMistakes = mistakesCache.length > 0;
    const hasBooks = pdfBooksCache.length > 0;

    if (!hasMistakes && !hasBooks) {
        showToast('Önce Hata Defterine soru ekle veya PDF Bankamdan kitap yükle! 📚');
        return;
    }

    const sw = document.getElementById('examSourceSwitcher');
    if (sw) sw.style.display = 'grid';
    document.getElementById('examPreviewStep').style.display = 'none';

    const targetSource = preferredSource || (hasMistakes ? 'mistakes' : 'pdf');
    setExamSourceType(targetSource, preselectBookId);
    openModal('examBuilderModal');
}

function setExamSourceType(source, preselectBookId = null) {
  examSourceType = (source === 'pdf' || source === 'mix') ? source : 'mistakes';
  const btnM = document.getElementById('exSrcMistakesBtn');
  const btnP = document.getElementById('exSrcPdfBtn');
  const btnX = document.getElementById('exSrcMixBtn');
  const stepM = document.getElementById('examSetupStep');
  const paneP = document.getElementById('examPdfPane');
  const paneX = document.getElementById('examMixPane');

  if (btnM) btnM.classList.toggle('active', examSourceType === 'mistakes');
  if (btnP) btnP.classList.toggle('active', examSourceType === 'pdf');
  if (btnX) btnX.classList.toggle('active', examSourceType === 'mix');
  if (stepM) stepM.style.display = examSourceType === 'mistakes' ? 'block' : 'none';
  if (paneP) paneP.style.display = examSourceType === 'pdf' ? 'block' : 'none';
  if (paneX) paneX.style.display = examSourceType === 'mix' ? 'block' : 'none';

  if (examSourceType === 'mistakes') {
    setExamBuilderMode(examBuilderMode);
    refreshExamBuilderPools();
  } else if (examSourceType === 'pdf') {
    populateExamPdfBooks(preselectBookId);
  } else if (typeof initMixExamPane === 'function') {
    initMixExamPane();
  }
}


function populateExamPdfModelSelect() {
    const sel = document.getElementById('exPdfModelSelect');
    if (!sel || typeof loadGeminiConfig !== 'function') return;
    const cfg = loadGeminiConfig();
    const prev = sel.value || 'AUTO';
    const activeName = cfg.model ? ` (${cfg.model})` : '';
    const models = Array.isArray(cfg.cachedModels) ? cfg.cachedModels : [];

    sel.innerHTML = `<option value="AUTO">⚡ Otomatik — Aktif Model${esc(activeName)} + Yoğunlukta Yedek</option>` +
        models.map(m => `<option value="${esc(m.id)}">${esc(m.shortLabel || m.label || m.id)} (Sadece Bu Deneme)</option>`).join('');

    sel.value = (prev === 'AUTO' || models.some(m => m.id === prev)) ? prev : 'AUTO';
}

async function populateExamPdfBooks(preselectBookId = null) {
    populateExamPdfModelSelect();
    await ensurePdfBooksLoaded();
    const sel = document.getElementById('exPdfBookSelect');
    if (!sel) return;

    if (pdfBooksCache.length === 0) {
        sel.innerHTML = '<option value="">Yüklü PDF kitap yok</option>';
        document.getElementById('exPdfTopicChips').innerHTML =
            '<div style="font-size:12.5px; color:var(--text-muted); padding:8px;">Önce "📚 PDF Bankam" butonundan bir soru bankası yükle.</div>';
        document.getElementById('exPdfPoolSummary').innerHTML =
            '⚠️ Yüklü PDF kitabın yok. <button type="button" class="btn btn-sm btn-soft" style="margin-left:6px;" onclick="closeModal(\'examBuilderModal\'); openPdfBankModal();">📚 PDF Bankamı Aç</button>';
        return;
    }

    const prevVal = preselectBookId || sel.value;
    sel.innerHTML = pdfBooksCache.map(b =>
        `<option value="${b.id}">${esc(b.title)} (${esc(b.exam)} ${esc(b.subject)})</option>`
    ).join('');

    if (prevVal && pdfBooksCache.some(b => b.id === prevVal)) {
        sel.value = prevVal;
    }
    onExamPdfBookChange();
}

function onExamPdfBookChange() {
    const bookId = document.getElementById('exPdfBookSelect')?.value;
    const book = pdfBooksCache.find(b => b.id === bookId);
    exPdfSelectedTopics = new Set();

    const chipsEl = document.getElementById('exPdfTopicChips');
    if (!chipsEl) return;

    if (!book) {
        chipsEl.innerHTML = '';
        refreshExamPdfSummary();
        return;
    }

    const toc = Array.isArray(book.toc) ? book.toc : [];
    if (toc.length === 0) {
        chipsEl.innerHTML = `
      <div style="font-size:12.5px; color:var(--text-muted); padding:6px;">
        Bu kitabın Konu Haritası henüz boş.
        <button type="button" class="btn btn-sm btn-soft" style="margin-left:6px;" onclick="closeModal('examBuilderModal'); openPdfBankModal(); setTimeout(() => openPdfTocEditor('${book.id}'), 60);">🗂️ Konu Haritasını Çıkar</button>
      </div>
    `;
        refreshExamPdfSummary();
        return;
    }

    exPdfSelectedTopics.add(toc[0].topic);
    renderExamPdfTopicChips(book);
    refreshExamPdfSummary();
}

function renderExamPdfTopicChips(book) {
    const chipsEl = document.getElementById('exPdfTopicChips');
    if (!chipsEl || !book) return;
    const toc = Array.isArray(book.toc) ? book.toc : [];

    chipsEl.innerHTML = toc.map((t, idx) => {
        const active = exPdfSelectedTopics.has(t.topic) ? 'active' : '';
        const pgCount = Math.max(1, (Number(t.endPage) || t.startPage) - (Number(t.startPage) || 1) + 1);
        return `
      <button type="button" class="exam-subj-chip ${active}" onclick="toggleExamPdfTopic(${idx})">
        ${esc(t.topic)} <span style="opacity:0.75; font-weight:600;">(${pgCount}s)</span>
      </button>
    `;
    }).join('');
}

function toggleExamPdfTopic(tocIdx) {
    const bookId = document.getElementById('exPdfBookSelect')?.value;
    const book = pdfBooksCache.find(b => b.id === bookId);
    if (!book || !book.toc || !book.toc[tocIdx]) return;
    const topicName = book.toc[tocIdx].topic;
    if (exPdfSelectedTopics.has(topicName)) exPdfSelectedTopics.delete(topicName);
    else exPdfSelectedTopics.add(topicName);
    renderExamPdfTopicChips(book);
    refreshExamPdfSummary();
}

function selectAllExamPdfTopics(selectAll) {
    const bookId = document.getElementById('exPdfBookSelect')?.value;
    const book = pdfBooksCache.find(b => b.id === bookId);
    if (!book || !Array.isArray(book.toc)) return;
    exPdfSelectedTopics = selectAll ? new Set(book.toc.map(t => t.topic)) : new Set();
    renderExamPdfTopicChips(book);
    refreshExamPdfSummary();
}

async function refreshExamPdfSummary() {
    const sumEl = document.getElementById('exPdfPoolSummary');
    if (!sumEl) return;
    const bookId = document.getElementById('exPdfBookSelect')?.value;
    const book = pdfBooksCache.find(b => b.id === bookId);
    if (!book) return;

    if (!book.toc || book.toc.length === 0) {
        sumEl.innerHTML = '⚠️ Bu kitapta konu haritası yok. Önce İçindekiler indeksini oluşturmalısın.';
        return;
    }
    if (exPdfSelectedTopics.size === 0) {
        sumEl.innerHTML = '⚠️ Yukarıdan en az bir konu seç.';
        return;
    }

    const allCrops = await pdfDbGetAll(PDF_STORE_CROPS).catch(() => []);
    const diffPref = document.getElementById('exPdfDiffSelect')?.value || 'ALL';
    const onlyUnused = !!document.getElementById('exPdfOnlyUnused')?.checked;

    const topicCrops = allCrops.filter(c => c.bookId === book.id && exPdfSelectedTopics.has(c.topic));
    const readyCrops = topicCrops.filter(c => {
        if (onlyUnused && (c.usedCount || 0) > 0) return false;
        if (diffPref !== 'ALL' && c.difficulty !== diffPref) return false;
        return true;
    });

    let totalTopicPages = 0;
    book.toc.forEach(t => {
        if (exPdfSelectedTopics.has(t.topic)) {
            totalTopicPages += Math.max(1, (Number(t.endPage) || t.startPage) - (Number(t.startPage) || 1) + 1);
        }
    });

    sumEl.innerHTML = `📚 Seçili <strong>${exPdfSelectedTopics.size} konu</strong> (${totalTopicPages} sayfa) • Hazır kırpılmış soru: <strong>${readyCrops.length}</strong>${readyCrops.length > 0 ? ' (anında açılır)' : ' — eksik kısım AI ile 1–2 sayfadan otomatik kırpılacak.'}`;
}

// =========================================================
// SAYFA SEÇİMİ (ZORLUK BANDI) & GEMİNİ VİSİON SORU KIRPMA
// =========================================================
function getTopicPdfPagesOrderedByDifficulty(book, selectedTopics, diffPref, processedPageSet) {
    const offset = Number(book.pageOffset) || 0;
    const candidateEntries = [];

    for (const t of (book.toc || [])) {
        if (!selectedTopics.has(t.topic)) continue;
        const sp = Math.max(1, Math.min(book.pageCount, (Number(t.startPage) || 1) + offset));
        const ep = Math.max(sp, Math.min(book.pageCount, (Number(t.endPage) || sp) + offset));
        const len = ep - sp + 1;

        for (let p = sp; p <= ep; p++) {
            if (processedPageSet.has(p)) continue;
            const rel = len > 1 ? (p - sp) / (len - 1) : 0.5;
            let bandScore = 50;
            if (diffPref === 'Kolay') bandScore = 100 - Math.abs(rel - 0.15) * 100;
            else if (diffPref === 'Orta') bandScore = 100 - Math.abs(rel - 0.5) * 100;
            else if (diffPref === 'Zor') bandScore = 100 - Math.abs(rel - 0.85) * 100;

            bandScore += Math.random() * 28;
            candidateEntries.push({ pdfPage: p, topic: t.topic, score: bandScore });
        }
    }

    candidateEntries.sort((a, b) => b.score - a.score);
    return candidateEntries;
}

function cropBoxFromImageElement(imgEl, box2d) {
    if (!Array.isArray(box2d) || box2d.length !== 4) return '';
    let [ymin, xmin, ymax, xmax] = box2d.map(Number);
    if ([ymin, xmin, ymax, xmax].some(v => Number.isNaN(v))) return '';

    if (ymax <= 1 && xmax <= 1) {
        ymin *= 1000; xmin *= 1000; ymax *= 1000; xmax *= 1000;
    }

    ymin = Math.max(0, Math.min(990, ymin));
    xmin = Math.max(0, Math.min(990, xmin));
    ymax = Math.max(ymin + 20, Math.min(1000, ymax));
    xmax = Math.max(xmin + 20, Math.min(1000, xmax));

    if ((ymax - ymin) < 55 || (xmax - xmin) < 120) return '';

    const pad = 14;
    ymin = Math.max(0, ymin - pad);
    xmin = Math.max(0, xmin - pad);
    ymax = Math.min(1000, ymax + pad);
    xmax = Math.min(1000, xmax + pad);

    const sx = Math.round((xmin / 1000) * imgEl.naturalWidth);
    const sy = Math.round((ymin / 1000) * imgEl.naturalHeight);
    const sw = Math.max(20, Math.round(((xmax - xmin) / 1000) * imgEl.naturalWidth));
    const sh = Math.max(20, Math.round(((ymax - ymin) / 1000) * imgEl.naturalHeight));

    const c = document.createElement('canvas');
    c.width = sw;
    c.height = sh;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, sw, sh);
    ctx.drawImage(imgEl, sx, sy, sw, sh, 0, 0, sw, sh);
    return c.toDataURL('image/jpeg', 0.84);
}

function loadImageElement(dataUrl) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Sayfa görseli okunamadı'));
        img.src = dataUrl;
    });
}

async function detectAndCropQuestionsOnPdfPage(book, pdfPageNum, topicName, preferredModel = 'AUTO') {
    const rendered = await renderPdfPageToDataUrl(book.id, pdfPageNum, 1400, 0.85);
    const pageKey = `${book.id}_p${rendered.pdfPageNum}`;
    await pdfDbPut(PDF_STORE_PAGES, { id: pageKey, bookId: book.id, pdfPage: rendered.pdfPageNum, dataUrl: rendered.dataUrl });

    const b64 = rendered.dataUrl.split(',')[1];
    const prompt = `Bu görsel bir YKS ${book.exam} ${book.subject} soru bankasının "${topicName}" konusundan bir test sayfasıdır.
Sayfadaki TÜM numaralı soruları tespit et.
Kurallar:
- Her sorunun kutusu ("box_2d": [ymin, xmin, ymax, xmax], 0-1000 ölçeğinde) soru numarasını, soru metnini, varsa şekil/grafiği VE tüm A-B-C-D-E şıklarını EKSİKSİZ kapsamalıdır.
- Sadece konu anlatımı, kapak veya cevapsız boş sayfaysa "questions": [] döndür.
- Zorluk ("Kolay" | "Orta" | "Zor"): test başlığına (Kazanım/Klasik=Kolay, ÖSYM/Standart=Orta, İleri/Orijinal/Zor=Zor) ve sorunun zorluğuna göre belirle.
- Eğer sayfanın en altında bu testin cevap anahtarı (örn. 1-C 2-A...) açıkça basılıysa, ilgili sorunun "correctAnswer" alanına o şıkkı ("A"-"E") yaz; basılı değilse "" bırak (tahmin etme).

SADECE geçerli JSON döndür:
{"questions":[{"qNum":1,"difficulty":"Orta","correctAnswer":"","box_2d":[100,40,420,490]}]}`;

    const parts = [
        { inline_data: { mime_type: 'image/jpeg', data: b64 } },
        { text: prompt }
    ];

    const aiRes = await geminiGenerateJsonWithFallback(parts, {
        preferredModel,
        temperature: 0.1,
        onFallback: (fromModel, toModel) => {
            setPdfCropProgress(`⚡ ${fromModel} yoğun — tek seferlik ${toModel} ile kırpılıyor...`);
        }
    });

    if (!aiRes || !aiRes.text) return [];
    if (aiRes.switched) {
        showToast(`⚡ Yoğunluk nedeniyle bu sayfa ${aiRes.modelUsed} ile kırpıldı.`);
    }

    let cleaned = aiRes.text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
    const fb = cleaned.indexOf('{');
    const lb = cleaned.lastIndexOf('}');
    if (fb !== -1 && lb > fb) cleaned = cleaned.slice(fb, lb + 1);

    let parsed;
    try { parsed = JSON.parse(cleaned); } catch (e) { return []; }
    const detected = Array.isArray(parsed.questions) ? parsed.questions : [];
    if (detected.length === 0) return [];

    const imgEl = await loadImageElement(rendered.dataUrl);
    const createdCrops = [];

    for (let i = 0; i < detected.length; i++) {
        const item = detected[i];
        const croppedUrl = cropBoxFromImageElement(imgEl, item.box_2d);
        if (!croppedUrl) continue;

        const qNum = Number(item.qNum) || (i + 1);
        const cropId = `crop_${book.id}_p${rendered.pdfPageNum}_q${qNum}_${i}`;
        const ans = /^[A-E]$/.test(String(item.correctAnswer || '').toUpperCase().trim())
            ? String(item.correctAnswer).toUpperCase().trim()
            : '';

        const record = {
            id: cropId,
            source: 'pdf',
            bookId: book.id,
            bookTitle: book.title,
            pdfPage: rendered.pdfPageNum,
            pdfPageKey: pageKey,
            qNum,
            exam: book.exam,
            subject: book.subject,
            topic: topicName,
            difficulty: normalizeDifficulty(item.difficulty),
            correctAnswer: ans,
            summary: `${book.title} • PDF s.${rendered.pdfPageNum} • Soru ${qNum}`,
            solution: '',
            imageDataUrl: croppedUrl,
            usedCount: 0,
            createdAt: Date.now()
        };

        await pdfDbPut(PDF_STORE_CROPS, record);
        createdCrops.push(record);
    }

    return createdCrops;
}



function setPdfCropProgress(msg) {
    const el = document.getElementById('exPdfProgress');
    if (!el) return;
    if (msg) {
        el.textContent = msg;
        el.classList.add('show');
    } else {
        el.classList.remove('show');
    }
}

async function buildPdfExamAndPreview() {
    if (pdfCropBusy) return;
    const bookId = document.getElementById('exPdfBookSelect')?.value;
    const book = pdfBooksCache.find(b => b.id === bookId);
    if (!book) {
        showToast('Önce bir PDF soru bankası seç.');
        return;
    }
    if (exPdfSelectedTopics.size === 0) {
        showToast('Lütfen en az bir konu seç.');
        return;
    }

    const targetCount = Math.max(1, Math.min(40, Number(document.getElementById('exPdfCount')?.value) || 6));
    const diffPref = document.getElementById('exPdfDiffSelect')?.value || 'ALL';
    const onlyUnused = !!document.getElementById('exPdfOnlyUnused')?.checked;

    const genBtn = document.getElementById('exPdfGenerateBtn');
    pdfCropBusy = true;
    if (genBtn) genBtn.disabled = true;

    try {
        const notices = [];
        let allCrops = await pdfDbGetAll(PDF_STORE_CROPS);
        const allPages = await pdfDbGetAll(PDF_STORE_PAGES);

        const processedPages = new Set(
            allPages.filter(p => p.bookId === book.id).map(p => Number(p.pdfPage))
        );

        const filterCrops = list => list.filter(c => {
            if (c.bookId !== book.id) return false;
            if (!exPdfSelectedTopics.has(c.topic)) return false;
            if (onlyUnused && (c.usedCount || 0) > 0) return false;
            if (diffPref !== 'ALL' && c.difficulty !== diffPref) return false;
            return true;
        });

        let matching = filterCrops(allCrops);

        if (matching.length < targetCount) {
            const candidatePages = getTopicPdfPagesOrderedByDifficulty(book, exPdfSelectedTopics, diffPref, processedPages);
            const maxPagesThisRun = Math.min(4, candidatePages.length);

            for (let i = 0; i < maxPagesThisRun && matching.length < targetCount; i++) {
                const entry = candidatePages[i];
                setPdfCropProgress(`✂️ "${entry.topic}" — PDF s.${entry.pdfPage} taranıyor... (${matching.length}/${targetCount} soru hazır)`);
                const pickedModel = document.getElementById('exPdfModelSelect')?.value || 'AUTO';
                const newCrops = await detectAndCropQuestionsOnPdfPage(book, entry.pdfPage, entry.topic, pickedModel);

                allCrops.push(...newCrops);
                matching = filterCrops(allCrops);
            }
        }

        if (matching.length < targetCount && diffPref !== 'ALL') {
            const relaxed = allCrops.filter(c =>
                c.bookId === book.id &&
                exPdfSelectedTopics.has(c.topic) &&
                (!onlyUnused || (c.usedCount || 0) === 0) &&
                !matching.some(m => m.id === c.id)
            );
            if (relaxed.length > 0) {
                const need = targetCount - matching.length;
                matching = matching.concat(relaxed.slice(0, need));
                notices.push(`"${diffPref}" zorlukta yeterli soru bulunamadığı için eksik kısım aynı konudaki diğer seviyelerden tamamlandı.`);
            }
        }

        if (matching.length === 0) {
            showToast(onlyUnused
                ? 'Bu konudaki taranan tüm soruları zaten çözdün! "Çözüldü Geçmişini Sıfırla" diyebilir veya başka konu seçebilirsin.'
                : 'Seçilen sayfalarda soru tespit edilemedi. Konu Haritasındaki sayfa kaymasını (Offset) kontrol et.');
            return;
        }

        if (matching.length < targetCount) {
            notices.push(`Şu an ${matching.length} uygun soru hazırlandı (tek seferde en fazla 4 yeni sayfa taranır; istersen tekrar basıp havuzu büyütebilirsin).`);
        }

        matching.sort((a, b) => ((a.usedCount || 0) - (b.usedCount || 0)) || (Math.random() - 0.5));
        const picked = matching.slice(0, targetCount);
        const ordered = orderExamQuestions(picked, 'interleave');

        const topicLbl = exPdfSelectedTopics.size === 1
            ? Array.from(exPdfSelectedTopics)[0]
            : `${exPdfSelectedTopics.size} Konu Karma`;

        currentPreparedExam = {
            source: 'pdf',
            bookId: book.id,
            title: `${book.title} — ${topicLbl}`,
            createdAt: Date.now(),
            questions: ordered,
            notices
        };

        renderExamPreview();
        refreshExamPdfSummary();
        reactCompanion('excited', `${book.title} kitabından ${ordered.length} soruluk denemen hazır! ✂️✨`);
    } catch (err) {
        showToast('PDF deneme hatası: ' + (err.message || 'Bilinmeyen hata'));
    } finally {
        pdfCropBusy = false;
        setPdfCropProgress('');
        if (genBtn) genBtn.disabled = false;
    }
}

async function markPdfExamQuestionsUsed(examObj) {
    if (!examObj || !Array.isArray(examObj.questions)) return;
    for (const q of examObj.questions) {
        if (q.source !== 'pdf' || !q.id) continue;
        try {
            const rec = await pdfDbGet(PDF_STORE_CROPS, q.id);
            if (rec) {
                rec.usedCount = (Number(rec.usedCount) || 0) + 1;
                await pdfDbPut(PDF_STORE_CROPS, rec);
            }
        } catch (e) { }
    }
}

async function resetSelectedPdfBookHistory() {
    const bookId = document.getElementById('exPdfBookSelect')?.value;
    const book = pdfBooksCache.find(b => b.id === bookId);
    if (!book) return;
    if (!confirm(`"${book.title}" kitabındaki tüm "çözüldü" işaretleri sıfırlansın mı?`)) return;
    const crops = await pdfDbGetAll(PDF_STORE_CROPS);
    for (const c of crops) {
        if (c.bookId === book.id && (c.usedCount || 0) > 0) {
            c.usedCount = 0;
            await pdfDbPut(PDF_STORE_CROPS, c);
        }
    }
    refreshExamPdfSummary();
    showToast('Çözüldü geçmişi sıfırlandı, tüm sorular yeniden havuzda! ♻️');
}

async function openPdfFullPageByKey(pageKey) {
    if (!pageKey) return;
    const rec = await pdfDbGet(PDF_STORE_PAGES, pageKey);
    if (!rec || !rec.dataUrl) {
        showToast('Tam sayfa görseli bulunamadı.');
        return;
    }
    const win = window.open('', '_blank');
    if (win) {
        win.document.write(`<!DOCTYPE html><html><head><title>Tam Sayfa</title></head><body style="margin:0;background:#111;display:flex;justify-content:center;padding:12px;"><img src="${rec.dataUrl}" style="max-width:100%;height:auto;border-radius:8px;"></body></html>`);
        win.document.close();
    }
}

async function saveWrongPdfQuestionsToMistakes(examObj, resultsArr, answerKeysArr) {
    if (!examObj || !Array.isArray(examObj.questions)) return 0;
    if (typeof saveMistakeEntry !== 'function') return 0;
    let added = 0;
    for (let i = 0; i < examObj.questions.length; i++) {
        const q = examObj.questions[i];
        if (q.source !== 'pdf') continue;
        const res = resultsArr[i];
        if (res === 'wrong' || res === 'blank') {
            const ok = await saveMistakeEntry({
                exam: q.exam,
                subject: q.subject,
                topic: q.topic,
                difficulty: q.difficulty,
                correctAnswer: answerKeysArr[i] || q.correctAnswer || '',
                summary: q.summary || `${q.bookTitle || 'PDF'} s.${q.pdfPage || ''}`,
                solution: q.solution || '',
                imageDataUrl: q.imageDataUrl || ''
            });
            if (ok) added++;
        }
    }
    return added;
}
// === [BITIS: PDF_CROP_MODULU] ===
