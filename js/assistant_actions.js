// =========================================================
// MODUL: assistant_actions.js — Süper Asistan Tam Yetki Motoru
// Program, Sayaç, Geçmiş, Müfredat, Hata Defteri, Deneme, PDF, Optik, Tema & Karakter
// Unity karşılığı: AssistantCommandRouter
// =========================================================

// === [BASLA: SUPER_ASISTAN_AKSIYONLARI] ===
function getPdfBooksPromptSummary() {
  if (typeof pdfBooksCache === 'undefined' || !Array.isArray(pdfBooksCache) || pdfBooksCache.length === 0) return '';
  return pdfBooksCache.map(b => {
    const topics = Array.isArray(b.toc) && b.toc.length > 0
      ? b.toc.map(t => t.topic).slice(0, 14).join(', ')
      : 'Konu haritası yok';
    return `- "${b.title}" (${b.exam} ${b.subject}): [${topics}]`;
  }).join('\n');
}

function getAssistantActionsPromptSpec() {
  return `UYGULAMA ÜZERİNDE TAM YETKİN VAR!
ÖNEMLİ KURAL: Asla "yetkim yok", "sistemden değiştiremiyorum" veya "bunu elle yapmalısın" DEME! Aşağıdaki aksiyonları [[CMD:{"mood":"...","actions":[...]}]] içine koyarak doğrudan uygula. Kullanıcı birden fazla işlem istediyse (örn. 6 farklı derse kaynak eklemek) "actions" dizisine HEPSİNİ tek seferde ekle!

KULLANABİLECEĞİN TÜM AKSİYONLAR:
1) PROGRAM (day: 0=Pzt, 1=Sal, 2=Çar, 3=Per, 4=Cum, 5=Cmt, 6=Paz; category: Rutin|Matematik|Fen|Deneme|Diğer):
- {"type":"add_task","day":0,"title":"TYT Fizik","duration":45,"category":"Fen","note":""}
- {"type":"edit_task","day":0,"title":"eski ad","newTitle":"yeni ad","duration":60,"category":"Fen","note":""}
- {"type":"delete_task","day":0,"title":"Fizik"}
- {"type":"move_task","from_day":0,"to_day":2,"title":"Fizik"}
- {"type":"complete_task","day":0,"title":"Paragraf","done":true}
- {"type":"reset_week_checks"}
- {"type":"set_target_date","date":"2027-06-19"}

2) ODAK SAYACI, SES & ÇALIŞMA KAYDI:
- {"type":"start_timer","minutes":40,"title":"Paragraf","category":"Rutin"}
- {"type":"start_stopwatch","title":"Genel Çalışma"}
- {"type":"stop_timer"}
- {"type":"set_ambient","sound":"rain|brown|wind|off"}
- {"type":"add_study_log","minutes":50,"title":"Köklü Sayılar","category":"Matematik","note":""}

3) MÜFREDAT & KAYNAK TAKİBİ (subject: "TYT Türkçe"|"TYT Matematik"|"TYT-AYT Geometri"|"TYT Fizik"|"TYT Kimya"|"TYT Biyoloji"|"AYT Matematik"|"AYT Fizik"|"AYT Kimya"|"AYT Biyoloji" — ayrıca "Kimya" yazarsan hem TYT hem AYT Kimya'ya, "Matematik" yazarsan hem TYT hem AYT Mat'a, "Türkçe"/"TR" yazarsan TYT Türkçe'ye uygulanır!):
- {"type":"curr_add_resource","subject":"Kimya","resource":"Aydın Yayınları","topic":""}
- {"type":"curr_remove_resource","subject":"TYT Matematik","resource":"1. Kaynak","topic":""}
- {"type":"curr_toggle_resource","subject":"TYT Matematik","topic":"Üslü Sayılar","resource":"345","done":true}
- {"type":"curr_set_importance","subject":"TYT Türkçe","topic":"Noktalama İşaretleri","importance":"critical|high|medium|low","osymFreq":""}
- {"type":"curr_log_stats","subject":"TYT Matematik","topic":"Köklü Sayılar","correct":18,"wrong":2,"mode":"add|set"}
- {"type":"curr_add_topic","subject":"TYT Matematik","topic":"Yeni Konu","importance":"high","osymFreq":""}
- {"type":"curr_delete_topic","subject":"TYT Matematik","topic":"Konu Adı"}
- {"type":"curr_set_note","subject":"TYT Matematik","topic":"Üslü Sayılar","note":"2. kaynak tekrar"}

4) DENEME OLUŞTURMA (Hata Defteri / PDF / Otomatik):
- {"type":"create_exam","source":"auto|mistakes|pdf","exam":"ALL|TYT|AYT","subject":"ALL|Matematik|Geometri|Fizik|Kimya|Biyoloji|Türkçe","topic":"","bookTitle":"","count":10,"difficulty":"ALL|Kolay|Orta|Zor","onlyTodo":true,"launch":"preview|solver|pdf"}

5) HATA DEFTERİ:
- {"type":"save_mistake"}
- {"type":"mistake_set_mastered","topic":"Üslü Sayılar","subject":"","mastered":true}
- {"type":"filter_mistakes","exam":"ALL|TYT|AYT","subject":"ALL","difficulty":"ALL","status":"ALL|TODO|DONE","search":""}

6) SEKME, ARAÇ, TEMA & KARAKTER:
- {"type":"switch_tab","tab":"program|focus|history|mistakes|curriculum|notebooks|settings"}
- {"type":"open_tool","tool":"pdfbank|optic|archive|weak_topics|exam_builder|studio"}
- {"type":"set_theme","theme":"sakura|kyoto|matcha|lavanta|okyanus|lofi|siber|minimal|sunset|nordic|espresso|sakura_dark|aurora|peach|crimson|rose_gold"}
- {"type":"set_particles","enabled":true}
- {"type":"update_companion","artStyle":"studio_sprite|custom_img|vn|chibi","studioModel":"hana_anime|sora_webtoon|akari_street|yuki_manga|reina_idol|vera_noir","name":"","userNickname":"","responseLength":"short|medium|long","useActionEmotes":true,"personality":"cheerful|tsundere|sensei|bestie|kuudere|chaotic|gothic|flirty|gf|yandere_lite|custom","preset":"crimson_lace|idol_stage|tokyo_bomber|denim_chill|plaid_rebel|frost_knit|boho_chiffon|retro_shades|sakura_student|lofi_hoodie|neko_cafe|kyoto_yukata|star_mage|cyber_runner|gothic_doll|street_vibe|night_pajama|kitsune_spirit|velvet_gala|rebel_leather|chic_office","skinTone":"porcelain|fair|peach|warm|tan|deep","hairStyle":"sleek_bob|messy_bun|layered_short|long|twintails|wavy|bob|ponytail|hime|buns|wolf|braid","hairColor":"","eyeStyle":"classic|cat|gentle|sharp|sparkle","eyeColor":"","outfit":"lace_goth|idol_street|bomber_crop|denim_chic|offshoulder_knit|plaid_slit|boho_chiffon|evening_dress|office|leather_jacket|kimono_modern|sailor|blazer|hoodie|cardigan|yukata|mage|maid|streetwear|gothic|cyber|sporty|pajama|sundress|trench","outfitColor":"","accentColor":"","legwear":"thighhigh|knee|ankle|tights|bare","shoes":"loafers|sneakers|boots|maryjane|slippers","accessory":"none|head_sunglasses|headband|choker|earrings|sakura|cat|fox|bunny|headphones|ribbon|star|beret|halo|horns|witchhat|crown","eyewear":"none|round|cat_glasses|bandaid|blush_stickers","backAcc":"none|cat_tail|fox_tail|angel_wings|devil_wings|aura","prop":"none|coffee|book|boba|wand|gamepad|plushie|katana","energy":null,"warmth":null,"humor":null,"personaNotes":""}
- Uzun süreli hafızaya kalıcı bilgi kaydetme: {"type":"companion_remember","fact":"Kullanıcı kahveyi sade seviyor ve hedefi ODTÜ Bilgisayar"}

7) DİNAMİK MODÜLER SAYFALAR & BLOKLAR (Sabitli, Klasörlü veya Gizli tüm alanlar dahil! Blok türleri: ai_study|analytics|mistakes|curriculum|vocab_box|checklist|kanban|table|notes|tracker|pomodoro|habit|countdown|links; cols: 4..12):
- Yeni klasör oluşturma: {"type":"ws_create_folder","icon":"📁","title":"Dersler"}
- Bir sayfayı klasör/başka sayfa altına taşıma (parent:"" ile ana seviyeye çıkarır): {"type":"ws_move_space","space":"İngilizce","parent":"Dersler"}
- Yeni sayfa + blokları tek seferde kurma:
  {"type":"ws_create_space","icon":"🇬🇧","title":"İngilizce","subtitle":"B2 hedefi ve kaynaklar","pinned":true,"open":true,"blocks":[{"type":"analytics","title":"İngilizce Çalışma Analizi","cols":6},{"type":"mistakes","title":"Gramer Hatalarım","cols":6},{"type":"vocab_box","title":"Kelime Kutum","cards":[{"front":"resilient","back":"dayanıklı","example":"She is very resilient."}]},{"type":"curriculum","title":"Dil Yol Haritası","phases":[{"title":"1. Aşama — Temel","items":["A2 Gramer","Günlük 20 kelime"]}]},{"type":"ai_study","title":"AI ile Çalış & Kitaplarım"}]}
- Mevcut alana yeni blok ekleme (blockType: ai_study|analytics|mistakes|curriculum|vocab_box|checklist|kanban|table|notes|tracker|pomodoro|habit|countdown|links; cols: 4..12):
  {"type":"ws_add_block","space":"İngilizce","blockType":"analytics","title":"İngilizce Analizi","cols":6}
- Sayfaya özel Analiz bloğuna çalışma süresi kaydetme (örn. İngilizce sayfasının analizini güncelleme):
  {"type":"ws_log_study","space":"İngilizce","block":"","minutes":40,"title":"Reading & Kelime","note":"2 metin çözüldü"}
- Sayfaya özel Hata Defteri bloğuna hata/kural ekleme:
  {"type":"ws_add_mistake","space":"İngilizce","block":"","topic":"Present Perfect vs Past Simple","note":"since ile Present Perfect kullanılır","answer":"I have lived here since 2020"}
- Kanban panosuna kart ekleme veya sütun değiştirme (col: "todo"|"doing"|"done"):
  {"type":"ws_add_kanban","space":"Projeler","block":"","text":"Makale taslağı","col":"todo"}
  {"type":"ws_move_kanban","space":"Projeler","block":"","text":"Makale taslağı","col":"doing"}
- Özel Tablo bloğuna yeni satır ekleme:
  {"type":"ws_add_table_row","space":"YKS Hazırlık","block":"","cells":["TYT Deneme #4","88.5 Net","24.12"]}
- Kelime Kutusu / Flashcards bloğuna kelime/kart ekleme:
  {"type":"ws_add_vocab","space":"İngilizce","block":"Kelime Kutum","front":"ubiquitous","back":"her yerde bulunan","example":"Smartphones are ubiquitous today.","cards":[]}
- Bir bloğun genişliğini değiştirme (cols: 4..12 veya size: 1x1|2x1|2x2|full):
  {"type":"ws_resize_block","space":"İngilizce","block":"Kelime Kutum","cols":12}
- Liste veya müfredat/yol haritasına madde ekleme, tikleme veya silme:
  {"type":"ws_add_item","space":"Alışveriş Listesi","block":"","phase":"","text":"Süt","items":[]}
  {"type":"ws_toggle_item","space":"Alışveriş Listesi","block":"","text":"Süt","done":true}
  {"type":"ws_delete_item","space":"Alışveriş Listesi","block":"","text":"Süt"}
- Not bloğuna not ekleme:
  {"type":"ws_add_note","space":"İngilizce","block":"","title":"Phrasal Verbs","body":"give up = vazgeçmek"}
- Hedef sayacını artırma / güncelleme:
  {"type":"ws_step_tracker","space":"İngilizce","block":"Kelime Hedefi","delta":20,"value":null,"target":null,"unit":""}
- Alanı sabitleme/gizleme, açma veya Canlı Saat/Hava şeridini ayarlama:
  {"type":"ws_set_pin","space":"Alışveriş Listesi","pinned":false}
  {"type":"ws_open_space","space":"İngilizce"}
  {"type":"ws_set_live_bar","enabled":true,"city":"İstanbul"}
ÖZEL ALAN KURALLARI:
- Kullanıcı gizli veya sayfaya özel alanlardaki verileri (örn. İngilizce çalışma analizi, alışveriş listesi, kanban) sorarsa yukarıdaki "Özel Alanlar" özetinden okuyup cevapla ve ilgili sayfanın kendi bloklarını (ws_log_study, ws_add_mistake, ws_add_vocab vb.) güncelle!

8) NOT DEFTERİ, ZİHİN HARİTASI, AI GÖRSEL & İNTERAKTİF PDF KAYNAKLARI / DÜZ TEST:
- Yeni not defteri / not / zihin haritası / AI fotoğraf-görsel:
  {"type":"nb_create_notebook","icon":"📓","title":"Biyoloji Notlarım","subject":"Biyoloji"}
  {"type":"nb_add_note","notebook":"Biyoloji Notlarım","title":"Mitoz Bölünme","content":"Evreler: Profaz, Metafaz, Anafaz, Telofaz...","tags":["TYT","Hücre"]}
  {"type":"nb_create_mindmap","notebook":"","title":"Fotosentez","root":"Fotosentez","branches":[{"title":"Işığa Bağımlı","color":"#e15b91","children":["Tilakoit zar","ATP ve NADPH","O2 çıkışı"]},{"title":"Işıktan Bağımsız","color":"#6366f1","children":["Stroma","CO2 tutulumu","Glikoz sentezi"]}],"saveToNotebook":true}
  {"type":"ai_generate_visual","prompt":"Görselin veya fotoğrafın detaylı tarifi","title":"Kısa Başlık","style":"photo","saveToNotebook":false,"notebook":""}
- Yüklü bir PDF kaynağını kalemli & AI okuyucuda açma:
  {"type":"open_pdf_reader","bookTitle":"İngilizce","page":1}
- Yüklü bir PDF kaynağından belirli bir sayfa aralığı veya konu için DÜZ TEST (interaktif soru testi) oluşturma:
  {"type":"pdf_create_straight_test","bookTitle":"İngilizce","topic":"Conditionals","startPage":12,"endPage":15,"count":8}

9) ROLEPLAY (RP) MODU (Kullanıcı "Reze rolüne gir / Asuka ile RP yapalım / yurt dışında taksi çeviriyorum RP ayarla" gibi HERHANGİ BİR karakter veya senaryo istediğinde HEMEN en sondaki [[CMD:...]] içine rp_start koy — ASLA görünen metne JSON yazma, ASLA "Oooo rol yapma mı bayılırım!" gibi meta giriş yapma, ASLA emoji koyma, doğrudan sinematik sahneyi *italik* açıp saf diyalogla karakterin ilk repliğini söyle!):
- {"type":"rp_start","title":"Londra'da Taksi","characterName":"","aiRole":"Londralı taksi şoförü","userRole":"Yolcu","setting":"Yağmurlu Londra gecesi, cadde kenarı","language":"Sadece doğal İngilizce","voice":"Charon","rules":"Saf İngilizce konuş, meta giriş yapma, emoji kullanma"}
- {"type":"rp_stop"}`;
}

function findCurrSubjectsMulti(query) {
  if (typeof currData === 'undefined' || !currData || !Array.isArray(currData.subjects)) return [];
  const raw = trNorm(query || '');
  if (!raw) return [];

  const q = raw
    .replace(/\b(tr|turk|turkce)\b/g, 'turkce')
    .replace(/\bmat\b/g, 'matematik')
    .replace(/\bfiz\b/g, 'fizik')
    .replace(/\bkim\b/g, 'kimya')
    .replace(/\bbiyo\b/g, 'biyoloji')
    .replace(/\bgeo\b/g, 'geometri')
    .replace(/\bdersleri?\b/g, '')
    .trim();

  const exact = currData.subjects.filter(s => s.id === q || trNorm(s.name) === q);
  if (exact.length > 0) return exact;

  const hasTyt = /\btyt\b/.test(q);
  const hasAyt = /\bayt\b/.test(q);

  const keywords = ['turkce', 'matematik', 'geometri', 'fizik', 'kimya', 'biyoloji'];
  for (const kw of keywords) {
    if (q.includes(kw)) {
      let matches = currData.subjects.filter(s => trNorm(s.name).includes(kw));
      if (hasTyt && !hasAyt) matches = matches.filter(s => s.exam === 'TYT' || trNorm(s.name).includes('tyt'));
      else if (hasAyt && !hasTyt) matches = matches.filter(s => s.exam === 'AYT' || trNorm(s.name).includes('ayt'));
      if (matches.length > 0) return matches;
    }
  }

  const toks = q.split(/\s+/).filter(Boolean);
  return currData.subjects.filter(s => toks.every(tok => trNorm(s.name).includes(tok)));
}

function executeSuperCurriculumAction(act) {
  if (typeof currData === 'undefined' || !currData || !Array.isArray(currData.subjects)) return '';
  let changed = false;
  let logText = '';

  const targetSubjects = act.subject ? findCurrSubjectsMulti(act.subject) : [];

  const resolveTopicTargets = () => {
    const hits = [];
    const pool = targetSubjects.length > 0 ? targetSubjects : currData.subjects;
    for (const s of pool) {
      const t = typeof findCurrTopicFuzzy === 'function' ? findCurrTopicFuzzy(s, act.topic) : null;
      if (t) hits.push({ s, t });
    }
    return hits;
  };

  if (act.type === 'curr_add_resource') {
    const resName = String(act.resource || '').trim();
    if (!resName) return '';
    if (act.topic) {
      const hits = resolveTopicTargets();
      hits.forEach(({ t }) => {
        if (!Array.isArray(t.extraResources)) t.extraResources = [];
        if (!t.extraResources.some(r => trNorm(r) === trNorm(resName))) {
          t.extraResources.push(resName);
          changed = true;
        }
      });
      if (changed) logText = `${hits.map(h => h.t.name).join(', ')} +${resName}`;
    } else if (targetSubjects.length > 0) {
      const updatedNames = [];
      targetSubjects.forEach(s => {
        if (!Array.isArray(s.resources)) s.resources = [];
        if (!s.resources.some(r => trNorm(r) === trNorm(resName))) {
          s.resources.push(resName);
          updatedNames.push(s.name);
          changed = true;
        }
      });
      if (changed) logText = `${updatedNames.join(' & ')} +${resName}`;
    }
  } else if (act.type === 'curr_remove_resource') {
    const qRes = trNorm(act.resource || '');
    if (!qRes) return '';
    if (act.topic) {
      const hits = resolveTopicTargets();
      hits.forEach(({ t }) => {
        if (Array.isArray(t.extraResources)) {
          const before = t.extraResources.length;
          t.extraResources = t.extraResources.filter(r => !trNorm(r).includes(qRes));
          if (t.extraResources.length !== before) changed = true;
        }
      });
      if (changed) logText = `${act.topic} -${act.resource}`;
    } else if (targetSubjects.length > 0) {
      const updatedNames = [];
      targetSubjects.forEach(s => {
        if (!Array.isArray(s.resources)) return;
        const target = s.resources.find(r => trNorm(r) === qRes || trNorm(r).includes(qRes));
        if (target) {
          s.resources = s.resources.filter(r => r !== target);
          (s.topics || []).forEach(tp => {
            if (Array.isArray(tp.doneResources)) tp.doneResources = tp.doneResources.filter(r => r !== target);
          });
          updatedNames.push(s.name);
          changed = true;
        }
      });
      if (changed) logText = `${updatedNames.join(' & ')} -${act.resource}`;
    }
  } else if (act.type === 'curr_toggle_resource') {
    const hits = resolveTopicTargets();
    if (hits.length > 0) {
      const { s, t } = hits[0];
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
      if (changed) logText = `${t.name} (${targetRes === '__MANUAL__' ? 'Tamam' : targetRes} ${wantDone ? '✓' : '✕'})`;
    }
  } else if (act.type === 'curr_set_importance') {
    const hits = resolveTopicTargets();
    const impRaw = trNorm(act.importance || '');
    const impMap = {
      critical: 'critical', kritik: 'critical',
      high: 'high', yuksek: 'high',
      medium: 'medium', orta: 'medium',
      low: 'low', dusuk: 'low'
    };
    const imp = impMap[impRaw] || '';
    if (hits.length > 0) {
      hits.forEach(({ t }) => {
        if (imp) { t.importance = imp; changed = true; }
        if (typeof act.osymFreq === 'string' && act.osymFreq.trim()) { t.osymFreq = act.osymFreq.trim(); changed = true; }
      });
      if (changed) logText = `${hits[0].t.name} → ${imp || act.osymFreq}`;
    }
  } else if (act.type === 'curr_log_stats') {
    const hits = resolveTopicTargets();
    if (hits.length > 0) {
      const { t } = hits[0];
      const c = Math.max(0, Number(act.correct) || 0);
      const w = Math.max(0, Number(act.wrong) || 0);
      if (act.mode === 'set') { t.correct = c; t.wrong = w; }
      else { t.correct = (Number(t.correct) || 0) + c; t.wrong = (Number(t.wrong) || 0) + w; }
      changed = true;
      logText = `${t.name} (${t.correct}D/${t.wrong}Y)`;
    }
  } else if (act.type === 'curr_add_topic') {
    const tName = String(act.topic || '').trim();
    if (targetSubjects.length > 0 && tName) {
      const s = targetSubjects[0];
      if (!s.topics.some(x => trNorm(x.name) === trNorm(tName))) {
        const imp = CURR_IMP_META[act.importance] ? act.importance : 'medium';
        s.topics.push(makeTopic(tName, imp, String(act.osymFreq || '').trim()));
        changed = true;
        logText = `${s.name} +${tName}`;
      }
    }
  } else if (act.type === 'curr_delete_topic') {
    const hits = resolveTopicTargets();
    if (hits.length > 0) {
      const { s, t } = hits[0];
      s.topics = s.topics.filter(x => x.id !== t.id);
      changed = true;
      logText = `${s.name} -${t.name}`;
    }
  } else if (act.type === 'curr_set_note') {
    const hits = resolveTopicTargets();
    if (hits.length > 0) {
      hits[0].t.note = String(act.note || '').trim();
      changed = true;
      logText = `${hits[0].t.name} not güncellendi`;
    }
  }

  if (changed) {
    saveCurriculumData();
    if (typeof renderCurriculum === 'function') renderCurriculum();
  }
  return logText;
}

async function executeAssistantCreateExam(act) {
  if (typeof ensureMistakesLoaded === 'function') await ensureMistakesLoaded();
  if (typeof ensurePdfBooksLoaded === 'function') await ensurePdfBooksLoaded();

  const count = Math.max(1, Math.min(40, Number(act.count) || 8));
  const fExam = String(act.exam || 'ALL').toUpperCase();
  const fSubj = String(act.subject || 'ALL').trim();
  const fTopic = trNorm(act.topic || '');
  const fDiff = String(act.difficulty || 'ALL').trim();
  const onlyTodo = act.onlyTodo !== false;
  const launch = String(act.launch || 'preview').toLowerCase();
  const bookQ = trNorm(act.bookTitle || '');

  const wantPdf = act.source === 'pdf' || !!bookQ;
  if (wantPdf && typeof pdfBooksCache !== 'undefined' && pdfBooksCache.length > 0) {
    let book = bookQ ? pdfBooksCache.find(b => trNorm(b.title).includes(bookQ)) : null;
    if (!book && fSubj !== 'ALL') {
      book = pdfBooksCache.find(b => trNorm(b.subject).includes(trNorm(fSubj)) && (fExam === 'ALL' || b.exam === fExam));
    }
    if (!book) book = pdfBooksCache[0];

    if (book && Array.isArray(book.toc) && book.toc.length > 0 && typeof openExamBuilderWithSource === 'function') {
      await openExamBuilderWithSource('pdf', book.id);
      const countEl = document.getElementById('exPdfCount');
      if (countEl) countEl.value = String(count);
      const diffEl = document.getElementById('exPdfDiffSelect');
      if (diffEl && ['ALL', 'Kolay', 'Orta', 'Zor'].includes(fDiff)) diffEl.value = fDiff;

      if (fTopic) {
        const matchedTopics = book.toc.filter(t => trNorm(t.topic).includes(fTopic) || fTopic.includes(trNorm(t.topic)));
        if (matchedTopics.length > 0) {
          exPdfSelectedTopics = new Set(matchedTopics.map(t => t.topic));
          renderExamPdfTopicChips(book);
        }
      } else {
        exPdfSelectedTopics = new Set(book.toc.map(t => t.topic));
        renderExamPdfTopicChips(book);
      }

      await buildPdfExamAndPreview();
      if (launch === 'solver' && typeof launchExamSolver === 'function') launchExamSolver();
      else if (launch === 'pdf' && typeof exportActiveExamPDF === 'function') exportActiveExamPDF();
      return `PDF Deneme hazırlandı (${book.title})`;
    }
  }

  let pool = (typeof mistakesCache !== 'undefined' ? mistakesCache : []).filter(m => {
    if (fExam !== 'ALL' && m.exam !== fExam) return false;
    if (onlyTodo && m.mastered) return false;
    if (fSubj !== 'ALL' && !trNorm(m.subject).includes(trNorm(fSubj))) return false;
    if (fTopic && !trNorm(m.topic).includes(fTopic)) return false;
    return true;
  });

  if (pool.length === 0 && typeof mistakesCache !== 'undefined' && mistakesCache.length > 0) {
    pool = [...mistakesCache];
  }
  if (pool.length === 0) {
    if (typeof openExamBuilder === 'function') openExamBuilder();
    return 'Deneme Oluşturucu açıldı';
  }

  const recentExams = typeof loadExamHistory === 'function' ? loadExamHistory() : [];
  const scoreMap = new Map();
  pool.forEach(q => scoreMap.set(q.id, computeQuestionPriority(q, recentExams, 22)));

  const quotas = ['Kolay', 'Orta', 'Zor'].includes(fDiff)
    ? { Kolay: fDiff === 'Kolay' ? count : 0, Orta: fDiff === 'Orta' ? count : 0, Zor: fDiff === 'Zor' ? count : 0 }
    : { Kolay: 0, Orta: 0, Zor: 0 };

  const picked = pickByDifficultyQuota(pool, Math.min(pool.length, count), quotas, scoreMap);
  const ordered = orderExamQuestions(picked.chosen, 'interleave');
  const examNo = recentExams.length + 1;

  currentPreparedExam = {
    source: 'mistakes',
    title: `${fExam === 'ALL' ? 'YKS' : fExam} Asistan Denemesi #${examNo}`,
    createdAt: Date.now(),
    questions: ordered,
    notices: picked.notices
  };

  if (launch === 'solver' && typeof launchExamSolver === 'function') {
    launchExamSolver();
    return `Deneme başlatıldı (${ordered.length} soru)`;
  }
  if (launch === 'pdf' && typeof exportActiveExamPDF === 'function') {
    exportActiveExamPDF(currentPreparedExam);
    return `PDF Deneme oluşturuldu (${ordered.length} soru)`;
  }

  openModal('examBuilderModal');
  renderExamPreview();
  return `Deneme hazırlandı (${ordered.length} soru)`;
}

function findWorkspaceFuzzy(query) {
  if (typeof wsData === 'undefined' || !wsData || !Array.isArray(wsData.spaces)) return null;
  const raw = String(query || '').trim();
  if (!raw) {
    if (typeof activeWorkspaceId !== 'undefined' && activeWorkspaceId) {
      return wsData.spaces.find(s => s.id === activeWorkspaceId) || null;
    }
    return null;
  }

  const byId = wsData.spaces.find(s => s.id === raw);
  if (byId) return byId;

  const q = trNorm(raw)
    .replace(/\b(alani|alanim|alanini|alanina|listesi|listem|listemi|listeme|listemden|panosu)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const qFull = trNorm(raw);

  let hit = wsData.spaces.find(s => trNorm(s.title) === qFull || (q && trNorm(s.title) === q));
  if (hit) return hit;

  hit = wsData.spaces.find(s => {
    const tn = trNorm(s.title);
    return (qFull && (tn.includes(qFull) || qFull.includes(tn))) || (q && (tn.includes(q) || q.includes(tn)));
  });
  if (hit) return hit;

  if (/\b(todo|to-do|yapilacak|yapilacaklar|gunluk)\b/.test(qFull)) {
    const todoSp = wsData.spaces.find(s => s.id === 'ws_todo' || /to-?do|yapilacak/.test(trNorm(s.title)));
    if (todoSp) return todoSp;
  }
  if (/\b(alisveris|market|alinacak)\b/.test(qFull)) {
    const shopSp = wsData.spaces.find(s => s.id === 'ws_shop' || /alisveris|market/.test(trNorm(s.title)));
    if (shopSp) return shopSp;
  }

  const toks = (q || qFull).split(/\s+/).filter(w => w.length >= 2);
  if (toks.length > 0) {
    hit = wsData.spaces.find(s => toks.every(tok => trNorm(s.title).includes(tok)));
    if (hit) return hit;
    hit = wsData.spaces.find(s => toks.some(tok => trNorm(s.title).includes(tok)));
    if (hit) return hit;
  }
  return null;
}

function findWsBlockFuzzy(sp, blockQuery, allowedTypes = []) {
  if (!sp || !Array.isArray(sp.blocks)) return null;
  const pool = Array.isArray(allowedTypes) && allowedTypes.length > 0
    ? sp.blocks.filter(b => allowedTypes.includes(b.type))
    : sp.blocks;
  if (pool.length === 0) return null;

  const raw = String(blockQuery || '').trim();
  if (!raw) return pool[0];

  const byId = pool.find(b => b.id === raw);
  if (byId) return byId;

  const q = trNorm(raw);
  return pool.find(b => trNorm(b.title) === q)
    || pool.find(b => trNorm(b.title).includes(q) || q.includes(trNorm(b.title)))
    || pool[0];
}

function matchWsItemFuzzy(itemText, queryRaw) {
  const q = trNorm(queryRaw || '');
  if (!q) return false;
  if (typeof matchTaskFuzzy === 'function') return matchTaskFuzzy(itemText, q);
  const t = trNorm(itemText || '');
  return t.includes(q) || q.includes(t);
}

function executeSuperWorkspaceAction(act) {
  if (typeof wsData === 'undefined' || !wsData || !Array.isArray(wsData.spaces)) return '';

  const refreshWsUI = (spaceId) => {
    if (typeof saveWorkspaceData === 'function') saveWorkspaceData();
    if (typeof renderWorkspaceSidebar === 'function') renderWorkspaceSidebar();
    if (typeof activeWorkspaceId !== 'undefined' && activeWorkspaceId === spaceId && typeof renderActiveWorkspace === 'function') {
      renderActiveWorkspace();
    }
  };

  if (act.type === 'ws_set_live_bar') {
    if (typeof wsUiPrefs === 'undefined') return '';
    const logs = [];
    if (typeof act.city === 'string' && act.city.trim()) {
      wsUiPrefs.city = act.city.trim();
      logs.push(`Şehir → ${wsUiPrefs.city}`);
    }
    if (typeof act.enabled === 'boolean') {
      wsUiPrefs.liveBar = act.enabled;
      logs.push(act.enabled ? 'Saat/Hava şeridi açıldı' : 'Saat/Hava şeridi gizlendi');
    } else if (typeof act.show === 'boolean') {
      wsUiPrefs.liveBar = act.show;
      logs.push(act.show ? 'Saat/Hava şeridi açıldı' : 'Saat/Hava şeridi gizlendi');
    }
    if (typeof saveWsUiPrefs === 'function') saveWsUiPrefs();
    const chk = document.getElementById('wsLiveBarToggleChk');
    if (chk) chk.checked = !!wsUiPrefs.liveBar;
    if (typeof applyLiveWidgetBarState === 'function') applyLiveWidgetBarState();
    else if (wsUiPrefs.liveBar && typeof fetchLiveWeather === 'function') fetchLiveWeather(wsUiPrefs.city);
    if (typeof renderWorkspaceSidebar === 'function') renderWorkspaceSidebar();
    return logs.join(', ') || 'Canlı şerit güncellendi';
  }

  if (act.type === 'ws_create_folder') {
    const title = String(act.title || '').trim();
    if (!title || typeof createWorkspaceObject !== 'function') return '';
    const parentSp = act.parent ? findWorkspaceFuzzy(act.parent) : null;
    const sp = createWorkspaceObject({
      icon: act.icon || '📁',
      title,
      pinned: true,
      isFolder: true,
      parentId: parentSp ? parentSp.id : '',
      blocks: []
    });
    return `Yeni klasör: ${sp.icon} ${sp.title}`;
  }

  if (act.type === 'ws_create_space') {
    const title = String(act.title || '').trim();
    if (!title || typeof createWorkspaceObject !== 'function') return '';
    const parentSp = act.parent ? findWorkspaceFuzzy(act.parent) : null;
    const sp = createWorkspaceObject({
      icon: act.icon || '🧩',
      title,
      subtitle: act.subtitle || '',
      pinned: !!act.pinned || !!parentSp,
      parentId: parentSp ? parentSp.id : '',
      template: act.template || (Array.isArray(act.blocks) ? 'empty' : 'checklist'),
      blocks: Array.isArray(act.blocks) ? act.blocks : null
    });
    if (act.open !== false && typeof openWorkspace === 'function') {
      openWorkspace(sp.id);
    }
    return `Yeni alan: ${sp.icon} ${sp.title} (${sp.blocks.length} blok)`;
  }

  const spaceRef = act.space || act.spaceId || act.spaceTitle || '';
  const sp = findWorkspaceFuzzy(spaceRef);
  if (!sp) return '';

  if (act.type === 'ws_move_space') {
    const targetParent = act.parent ? findWorkspaceFuzzy(act.parent) : null;
    if (typeof setNavNodeParent === 'function') {
      setNavNodeParent(sp.id, targetParent ? targetParent.id : '');
      refreshWsUI(sp.id);
      return targetParent ? `"${sp.title}" → ${targetParent.title} altına taşındı` : `"${sp.title}" ana seviyeye çıkarıldı`;
    }
    return '';
  }

  if (act.type === 'ws_open_space') {
    if (typeof openWorkspace === 'function') openWorkspace(sp.id);
    return `Alan açıldı: ${sp.title}`;
  }

  if (act.type === 'ws_set_pin') {
    sp.pinned = typeof act.pinned === 'boolean' ? act.pinned : !sp.pinned;
    refreshWsUI(sp.id);
    return sp.pinned ? `"${sp.title}" menüye sabitlendi` : `"${sp.title}" Diğer Alanlar altına gizlendi`;
  }

  if (act.type === 'ws_add_block') {
    if (typeof addBlockToWorkspace !== 'function') return '';
    const bType = String(act.blockType || act.kind || 'checklist').trim().toLowerCase();
    const defaultTitles = {
      ai_study: 'AI ile Çalış & PDF Kaynaklarım', analytics: 'Çalışma Analizi & Geçmiş',
      mistakes: 'Hata Defteri', curriculum: 'Müfredat & Yol Haritası',
      checklist: 'Yapılacaklar', roadmap: 'Yol Haritası', pdf_shelf: 'AI ile Çalış & PDF',
      notes: 'Notlar', tracker: 'Hedef Sayacı', vocab_box: 'Kelime Kutum',
      flashcards: 'Flashcards', pomodoro: 'Mini Pomodoro', habit: 'Haftalık Alışkanlık',
      countdown: 'Geri Sayım', links: 'Hızlı Linkler', quote: 'Günlük Hedef',
      kanban: 'Kanban Panosu', table: 'Özel Tablo'
    };
    const bTitle = String(act.title || defaultTitles[bType] || 'Yeni Blok').trim();
    const blk = addBlockToWorkspace(sp.id, {
      type: bType,
      title: bTitle,
      cols: act.cols,
      size: act.size,
      scope: act.scope,
      includeBank: act.includeBank,
      columns: act.columns,
      rows: act.rows,
      target: act.target,
      current: act.current,
      unit: act.unit,
      minutes: act.minutes,
      targetDate: act.targetDate,
      text: act.text,
      items: Array.isArray(act.items) ? act.items : [],
      phases: Array.isArray(act.phases) ? act.phases : [],
      notes: Array.isArray(act.notes) ? act.notes : [],
      cards: Array.isArray(act.cards) ? act.cards : (Array.isArray(act.words) ? act.words : []),
      links: Array.isArray(act.links) ? act.links : [],
      phase: act.phase || ''
    });
    return blk ? `${sp.title} +blok: ${blk.title}` : '';
  }

  if (act.type === 'ws_resize_block') {
    const blk = findWsBlockFuzzy(sp, act.block, []);
    if (!blk) return '';
    const colsNum = Number(act.cols);
    const sz = String(act.size || '').trim();
    if (Number.isFinite(colsNum) && colsNum >= 4 && colsNum <= 12) {
      blk.cols = Math.round(colsNum);
      blk.size = blk.cols <= 4 ? '1x1' : (blk.cols <= 6 ? '2x1' : (blk.cols <= 9 ? '2x2' : 'full'));
      refreshWsUI(sp.id);
      return `${blk.title} genişlik → ${blk.cols}/12`;
    } else if (['1x1', '2x1', '2x2', 'full'].includes(sz)) {
      blk.size = sz;
      blk.cols = sz === '1x1' ? 4 : (sz === '2x1' ? 6 : (sz === '2x2' ? 8 : 12));
      refreshWsUI(sp.id);
      return `${blk.title} boyut → ${sz}`;
    }
    return '';
  }

  if (act.type === 'ws_log_study') {
    const mins = Math.max(1, Number(act.minutes) || 30);
    const ttl = String(act.title || sp.title || 'Çalışma').trim();
    let blk = findWsBlockFuzzy(sp, act.block, ['analytics']);
    if (!blk && typeof addBlockToWorkspace === 'function') {
      blk = addBlockToWorkspace(sp.id, { type: 'analytics', title: `${sp.title} Çalışma Analizi`, cols: 6 });
    }
    if (blk && typeof addWsAnalyticsLog === 'function') {
      addWsAnalyticsLog(sp.id, blk.id, { minutes: mins, title: ttl, note: act.note || '' });
      return `${sp.title} Analiz +${mins} dk (${ttl})`;
    }
    return '';
  }

  if (act.type === 'ws_add_mistake') {
    const topic = String(act.topic || act.text || '').trim();
    if (!topic) return '';
    let blk = findWsBlockFuzzy(sp, act.block, ['mistakes']);
    if (!blk && typeof addBlockToWorkspace === 'function') {
      blk = addBlockToWorkspace(sp.id, { type: 'mistakes', title: `${sp.title} Hata Defteri`, cols: 6 });
    }
    if (!blk) return '';
    if (!Array.isArray(blk.items)) blk.items = [];
    blk.items.unshift({ id: 'wm_' + uid(), topic, note: String(act.note || '').trim(), answer: String(act.answer || '').trim(), mastered: false });
    refreshWsUI(sp.id);
    return `${sp.title} Hata Defteri +${topic}`;
  }

  if (act.type === 'ws_add_kanban' || act.type === 'ws_move_kanban') {
    const text = String(act.text || act.title || '').trim();
    const col = ['todo', 'doing', 'done'].includes(act.col) ? act.col : 'todo';
    if (!text) return '';
    let blk = findWsBlockFuzzy(sp, act.block, ['kanban']);
    if (!blk && act.type === 'ws_add_kanban' && typeof addBlockToWorkspace === 'function') {
      blk = addBlockToWorkspace(sp.id, { type: 'kanban', title: String(act.block || 'Kanban Panosu'), cols: 12 });
    }
    if (!blk) return '';
    if (!Array.isArray(blk.items)) blk.items = [];
    if (act.type === 'ws_add_kanban') {
      blk.items.push({ id: 'kb_' + uid(), text, col });
      refreshWsUI(sp.id);
      return `${sp.title} Kanban +${text}`;
    } else {
      const hit = blk.items.find(it => matchWsItemFuzzy(it.text, text));
      if (hit) {
        hit.col = col;
        refreshWsUI(sp.id);
        return `${sp.title} Kanban: ${hit.text} → ${col}`;
      }
    }
    return '';
  }

  if (act.type === 'ws_add_table_row') {
    const cells = Array.isArray(act.cells) ? act.cells.map(v => String(v || '')) : [];
    if (cells.length === 0) return '';
    let blk = findWsBlockFuzzy(sp, act.block, ['table']);
    if (!blk && typeof addBlockToWorkspace === 'function') {
      blk = addBlockToWorkspace(sp.id, { type: 'table', title: String(act.block || 'Özel Tablo'), cols: 12 });
    }
    if (!blk) return '';
    if (!Array.isArray(blk.rows)) blk.rows = [];
    blk.rows.unshift({ id: 'tr_' + uid(), cells });
    refreshWsUI(sp.id);
    return `${sp.title} Tablo +satır`;
  }

  if (act.type === 'ws_add_vocab' || act.type === 'ws_add_card') {
    const rawCards = [];
    if (Array.isArray(act.cards)) rawCards.push(...act.cards);
    if (Array.isArray(act.words)) rawCards.push(...act.words);
    const singleFront = String(act.front || act.word || '').trim();
    const singleBack = String(act.back || act.meaning || '').trim();
    if (singleFront) {
      rawCards.push({ front: singleFront, back: singleBack, example: act.example || '', tag: act.tag || '' });
    }
    if (rawCards.length === 0) return '';

    let blk = findWsBlockFuzzy(sp, act.block, ['vocab_box', 'flashcards']);
    if (!blk && typeof addBlockToWorkspace === 'function') {
      const wantType = act.type === 'ws_add_card' ? 'flashcards' : 'vocab_box';
      blk = addBlockToWorkspace(sp.id, {
        type: wantType,
        title: String(act.block || (wantType === 'vocab_box' ? 'Kelime Kutum' : 'Flashcards')).trim()
      });
    }
    if (!blk) return '';
    if (!Array.isArray(blk.cards)) blk.cards = [];
    const added = [];
    for (const rc of rawCards) {
      const card = typeof normalizeSrsCard === 'function' ? normalizeSrsCard(rc) : null;
      if (card && !blk.cards.some(x => trNorm(x.front) === trNorm(card.front))) {
        blk.cards.unshift(card);
        added.push(card.front);
      }
    }
    if (added.length > 0) {
      refreshWsUI(sp.id);
      return `${sp.title} (${blk.title}) +${added.join(', ')}`;
    }
    return '';
  }

  if (act.type === 'ws_add_item') {
    const rawList = [];
    if (Array.isArray(act.items)) {
      act.items.forEach(x => {
        const s = typeof x === 'string' ? x.trim() : String((x && (x.text || x.title)) || '').trim();
        if (s) rawList.push(s);
      });
    }
    const singleTxt = String(act.text || act.item || '').trim();
    if (singleTxt && !rawList.some(x => trNorm(x) === trNorm(singleTxt))) {
      rawList.push(singleTxt);
    }
    if (rawList.length === 0) return '';

    const hasPhase = !!(act.phase && String(act.phase).trim());
    let blk = null;
    if (act.block) {
      blk = findWsBlockFuzzy(sp, act.block, ['checklist', 'roadmap', 'curriculum']);
    } else if (hasPhase) {
      blk = findWsBlockFuzzy(sp, '', ['curriculum', 'roadmap']) || findWsBlockFuzzy(sp, '', ['checklist']);
    } else {
      blk = findWsBlockFuzzy(sp, '', ['checklist', 'curriculum', 'roadmap']);
    }

    if (!blk && typeof addBlockToWorkspace === 'function') {
      blk = addBlockToWorkspace(sp.id, {
        type: hasPhase ? 'curriculum' : 'checklist',
        title: String(act.block || (hasPhase ? 'Yol Haritası' : sp.title)).trim()
      });
    }
    if (!blk) return '';

    const added = [];
    if (blk.type === 'checklist') {
      if (!Array.isArray(blk.items)) blk.items = [];
      for (const txt of rawList) {
        if (!blk.items.some(it => trNorm(it.text) === trNorm(txt))) {
          blk.items.push({ id: 'ci_' + uid(), text: txt, done: !!act.done });
          added.push(txt);
        }
      }
    } else if (blk.type === 'roadmap' || blk.type === 'curriculum') {
      if (!Array.isArray(blk.phases)) blk.phases = [];
      let ph = null;
      if (hasPhase) {
        const pq = trNorm(act.phase);
        ph = blk.phases.find(p => trNorm(p.title) === pq || trNorm(p.title).includes(pq) || pq.includes(trNorm(p.title)));
        if (!ph) {
          ph = { id: 'ph_' + uid(), title: String(act.phase).trim(), collapsed: false, items: [] };
          blk.phases.push(ph);
        }
      } else {
        if (blk.phases.length === 0) {
          blk.phases.push({ id: 'ph_' + uid(), title: '1. Aşama', collapsed: false, items: [] });
        }
        ph = blk.phases[0];
      }
      if (!Array.isArray(ph.items)) ph.items = [];
      for (const txt of rawList) {
        if (!ph.items.some(it => trNorm(it.text) === trNorm(txt))) {
          ph.items.push({ id: 'ri_' + uid(), text: txt, done: !!act.done });
          added.push(txt);
        }
      }
    }

    if (added.length > 0) {
      refreshWsUI(sp.id);
      return `${sp.title} +${added.join(', ')}`;
    }
    return '';
  }

  if (act.type === 'ws_toggle_item' || act.type === 'ws_delete_item') {
    const qText = String(act.text || act.item || '').trim();
    const candidateBlocks = act.block
      ? [findWsBlockFuzzy(sp, act.block, ['checklist', 'roadmap', 'curriculum'])].filter(Boolean)
      : (sp.blocks || []).filter(b => b.type === 'checklist' || b.type === 'roadmap' || b.type === 'curriculum');

    if (act.type === 'ws_delete_item' && act.clearDone === true && !qText) {
      let cleared = 0;
      for (const blk of candidateBlocks) {
        if (blk.type === 'checklist' && Array.isArray(blk.items)) {
          const before = blk.items.length;
          blk.items = blk.items.filter(it => !it.done);
          cleared += before - blk.items.length;
        }
      }
      if (cleared > 0) {
        refreshWsUI(sp.id);
        return `${sp.title}: ${cleared} tamamlanan silindi`;
      }
      return '';
    }

    if (!qText) return '';

    for (const blk of candidateBlocks) {
      if (blk.type === 'checklist' && Array.isArray(blk.items)) {
        const idx = blk.items.findIndex(it => matchWsItemFuzzy(it.text, qText));
        if (idx !== -1) {
          const hit = blk.items[idx];
          if (act.type === 'ws_toggle_item') {
            hit.done = typeof act.done === 'boolean' ? act.done : !hit.done;
            refreshWsUI(sp.id);
            return `${sp.title}: ${hit.text} ${hit.done ? '✓' : '⬜'}`;
          } else {
            blk.items.splice(idx, 1);
            refreshWsUI(sp.id);
            return `${sp.title} -${hit.text}`;
          }
        }
      } else if ((blk.type === 'roadmap' || blk.type === 'curriculum') && Array.isArray(blk.phases)) {
        const phaseFilter = act.phase ? trNorm(act.phase) : '';
        const phasesToScan = phaseFilter
          ? blk.phases.filter(p => trNorm(p.title).includes(phaseFilter) || phaseFilter.includes(trNorm(p.title)))
          : blk.phases;
        const scanList = phasesToScan.length > 0 ? phasesToScan : blk.phases;

        for (const ph of scanList) {
          if (!Array.isArray(ph.items)) continue;
          const idx = ph.items.findIndex(it => matchWsItemFuzzy(it.text, qText));
          if (idx !== -1) {
            const hit = ph.items[idx];
            if (act.type === 'ws_toggle_item') {
              hit.done = typeof act.done === 'boolean' ? act.done : !hit.done;
              refreshWsUI(sp.id);
              return `${sp.title}: ${hit.text} ${hit.done ? '✓' : '⬜'}`;
            } else {
              ph.items.splice(idx, 1);
              refreshWsUI(sp.id);
              return `${sp.title} -${hit.text}`;
            }
          }
        }
      }
    }
    return '';
  }

  if (act.type === 'ws_add_note') {
    const body = String(act.body || act.text || act.content || '').trim();
    if (!body) return '';
    const noteTitle = String(act.title || 'Not').trim();
    let blk = findWsBlockFuzzy(sp, act.block, ['notes']);
    if (!blk && typeof addBlockToWorkspace === 'function') {
      blk = addBlockToWorkspace(sp.id, { type: 'notes', title: String(act.block || 'Notlar').trim() });
    }
    if (!blk) return '';
    if (!Array.isArray(blk.notes)) blk.notes = [];
    blk.notes.unshift({ id: 'wn_' + uid(), title: noteTitle, body, at: Date.now() });
    refreshWsUI(sp.id);
    return `${sp.title} +not: ${noteTitle}`;
  }

  if (act.type === 'ws_step_tracker') {
    let blk = findWsBlockFuzzy(sp, act.block, ['tracker']);
    if (!blk && typeof addBlockToWorkspace === 'function') {
      blk = addBlockToWorkspace(sp.id, {
        type: 'tracker',
        title: String(act.block || 'Hedef Sayacı').trim(),
        target: Number(act.target) > 0 ? Number(act.target) : 100,
        unit: act.unit || 'adet'
      });
    }
    if (!blk) return '';

    if (act.target !== null && act.target !== undefined && Number(act.target) > 0) {
      blk.target = Math.max(1, Number(act.target));
    }
    if (typeof act.unit === 'string' && act.unit.trim()) {
      blk.unit = act.unit.trim();
    }

    const hasAbs = (act.value !== null && act.value !== undefined && act.value !== '')
      || (act.set !== null && act.set !== undefined && act.set !== '');
    if (hasAbs) {
      const absVal = Number(act.value !== null && act.value !== undefined && act.value !== '' ? act.value : act.set);
      if (!Number.isNaN(absVal)) blk.current = Math.max(0, absVal);
    } else {
      const delta = Number(act.delta);
      const step = Number.isNaN(delta) ? 1 : delta;
      blk.current = Math.max(0, (Number(blk.current) || 0) + step);
    }

    refreshWsUI(sp.id);
    return `${sp.title} (${blk.title}): ${blk.current}/${blk.target} ${blk.unit || 'adet'}`;
  }

  return '';
}

async function executeAssistantActionsBatch(actions, context = {}) {
  if (!Array.isArray(actions) || actions.length === 0) return { autoSaved: false, logs: [], generatedVisual: null, generatedMindMap: null };
  let scheduleChanged = false;
  let autoSaved = false;
  let generatedVisual = null;
  let generatedMindMap = null;
  const logs = [];

  for (const act of actions) {
    if (!act || !act.type) continue;

    if (act.type === 'rp_start') {
      if (typeof startRpMode === 'function') {
        startRpMode({
          title: act.title || (act.characterName ? `${act.characterName} RP` : 'Roleplay'),
          characterName: act.characterName || '',
          aiRole: act.aiRole || act.characterName || 'Karakter',
          userRole: act.userRole || 'Kendim',
          setting: act.setting || '',
          language: act.language || 'Türkçe',
          voice: act.voice || '',
          rules: act.rules || ''
        }, false);
        logs.push(`🎭 RP Modu başladı: ${act.title || act.characterName || 'Roleplay'}`);
      }
      continue;
    }

    if (act.type === 'rp_stop') {
      if (typeof stopRpMode === 'function') {
        stopRpMode();
        logs.push('🎭 RP Modu kapatıldı');
      }
      continue;
    }

    if (act.type === 'nb_create_notebook') {
      if (typeof createNotebookObject === 'function' && act.title) {
        const nb = createNotebookObject({ icon: act.icon || '📓', title: act.title, subject: act.subject || 'Genel' });
        logs.push(`Yeni defter: ${nb.icon} ${nb.title}`);
      }
      continue;
    }

    if (act.type === 'nb_add_note') {
      if (typeof saveStructuredNoteToNotebook === 'function' && (act.title || act.content)) {
        const { nb, note } = saveStructuredNoteToNotebook({
          notebook: act.notebook || '',
          title: act.title || 'Yeni Not',
          content: act.content || act.body || '',
          tags: Array.isArray(act.tags) ? act.tags : []
        });
        logs.push(`Not kaydedildi: ${nb.title} → ${note.title}`);
      }
      continue;
    }

    if (act.type === 'nb_create_mindmap') {
      if (typeof normalizeMindMapData === 'function') {
        let mm = normalizeMindMapData({ root: act.root || act.title, branches: act.branches });
        if (!mm && typeof generateMindMapWithGemini === 'function' && (act.root || act.title)) {
          try { mm = await generateMindMapWithGemini(act.root || act.title, act.content || ''); } catch (e) {}
        }
        if (mm) {
          generatedMindMap = mm;
          if (act.saveToNotebook !== false && typeof saveStructuredNoteToNotebook === 'function') {
            saveStructuredNoteToNotebook({
              notebook: act.notebook || '',
              title: act.title || `${mm.root} — Zihin Haritası`,
              content: act.content || `${mm.root} konusu için zihin haritası.`,
              tags: ['Zihin Haritası'],
              mindMap: mm
            });
            logs.push(`Zihin haritası oluşturuldu & deftere eklendi: ${mm.root}`);
          } else {
            logs.push(`Zihin haritası oluşturuldu: ${mm.root}`);
          }
        }
      }
      continue;
    }

    if (act.type === 'ai_generate_visual') {
      if (typeof generateVisualWithGemini === 'function' && (act.prompt || act.title)) {
        try {
          showToast('🎨 Görsel hazırlanıyor...');
          const vis = await generateVisualWithGemini(act.prompt || act.title, {
            title: act.title || '',
            style: act.style || 'auto'
          });
          generatedVisual = vis;
          if (act.saveToNotebook && typeof saveStructuredNoteToNotebook === 'function') {
            saveStructuredNoteToNotebook({
              notebook: act.notebook || '',
              title: vis.title || 'AI Görseli',
              content: `Görsel istemi: ${vis.prompt}`,
              tags: ['AI Görsel'],
              visual: vis
            });
            logs.push(`Görsel oluşturuldu & deftere eklendi: ${vis.title}`);
          } else {
            logs.push(`Görsel oluşturuldu: ${vis.title}`);
          }
        } catch (err) {
          showToast('Görsel üretilemedi: ' + err.message);
        }
      }
      continue;
    }

    if (act.type === 'companion_remember') {
      const fact = String(act.fact || act.text || '').trim();
      if (fact && typeof addCompanionMemory === 'function') {
        if (addCompanionMemory(fact, 'ai')) {
          logs.push(`🧠 Hafızaya alındı: ${fact.slice(0, 48)}`);
        }
      }
      continue;
    }

    if (act.type === 'pdf_create_straight_test') {
      const q = trNorm(act.bookTitle || act.title || '');
      const opts = {
        topic: act.topic || '',
        startPage: Number(act.startPage) || null,
        endPage: Number(act.endPage) || null,
        count: Number(act.count) || 8,
        autoRun: true
      };
      let launched = false;
      if (typeof ensurePdfBooksLoaded === 'function' && typeof openPdfStraightTestFromBank === 'function') {
        await ensurePdfBooksLoaded();
        const bankHit = (typeof pdfBooksCache !== 'undefined' ? pdfBooksCache : [])
          .find(b => !q || trNorm(b.title).includes(q) || q.includes(trNorm(b.title)));
        if (bankHit) {
          await openPdfStraightTestFromBank(bankHit.id, opts);
          logs.push(`📝 PDF Düz Test açıldı: ${bankHit.title}`);
          launched = true;
        }
      }
      if (!launched && typeof wsData !== 'undefined' && typeof openPdfStraightTestFromWorkspace === 'function') {
        for (const sp of (wsData.spaces || [])) {
          for (const blk of (sp.blocks || [])) {
            if ((blk.type !== 'pdf_shelf' && blk.type !== 'ai_study') || !Array.isArray(blk.files)) continue;
            const fHit = blk.files.find(f => !q || trNorm(f.name).includes(q) || trNorm(sp.title).includes(q));
            if (fHit) {
              await openPdfStraightTestFromWorkspace(fHit.id, fHit.name, opts);
              logs.push(`📝 PDF Düz Test açıldı: ${fHit.name}`);
              launched = true;
              break;
            }
          }
          if (launched) break;
        }
      }
      continue;
    }

    if (act.type === 'open_pdf_reader') {
      const q = trNorm(act.bookTitle || act.title || '');
      const pg = Number(act.page) || null;
      let opened = false;
      if (typeof ensurePdfBooksLoaded === 'function' && typeof openPdfReaderFromBank === 'function') {
        await ensurePdfBooksLoaded();
        const bankHit = (typeof pdfBooksCache !== 'undefined' ? pdfBooksCache : [])
          .find(b => !q || trNorm(b.title).includes(q) || q.includes(trNorm(b.title)));
        if (bankHit) {
          await openPdfReaderFromBank(bankHit.id, pg);
          logs.push(`PDF Okuyucu açıldı: ${bankHit.title}`);
          opened = true;
        }
      }
      if (!opened && typeof wsData !== 'undefined' && typeof openPdfReaderFromWorkspace === 'function') {
        for (const sp of (wsData.spaces || [])) {
          for (const blk of (sp.blocks || [])) {
            if ((blk.type !== 'pdf_shelf' && blk.type !== 'ai_study') || !Array.isArray(blk.files)) continue;
            const fHit = blk.files.find(f => !q || trNorm(f.name).includes(q) || trNorm(sp.title).includes(q));
            if (fHit) {
              await openPdfReaderFromWorkspace(fHit.id, fHit.name, pg);
              logs.push(`PDF Okuyucu açıldı: ${fHit.name}`);
              opened = true;
              break;
            }
          }
          if (opened) break;
        }
      }
      continue;
    }

    if (act.type.startsWith('ws_')) {
      const log = executeSuperWorkspaceAction(act);
      if (log) logs.push(log);
      continue;
    }

    if (act.type.startsWith('curr_')) {
      const log = executeSuperCurriculumAction(act);
      if (log) logs.push(log);
      continue;
    }

    if (act.type === 'add_task') {
      const dayIdx = Number.isInteger(act.day) && act.day >= 0 && act.day <= 6 ? act.day : selectedDayIndex;
      const title = String(act.title || '').trim();
      if (!title) continue;
      const duration = Math.max(5, Math.min(360, Number(act.duration) || 45));
      const cat = CAT_COLORS[act.category] ? act.category : detectCategory(trNorm(title));
      const note = String(act.note || 'Asistan ile eklendi').trim();
      state.schedule[dayIdx].push({ id: uid(), title, duration, category: cat, note, done: false });
      selectedDayIndex = dayIdx;
      scheduleChanged = true;
      logs.push(`${DAYS[dayIdx]} +${title}`);
    } else if (act.type === 'edit_task') {
      const dayIdx = Number.isInteger(act.day) && act.day >= 0 && act.day <= 6 ? act.day : selectedDayIndex;
      const q = trNorm(act.title || '');
      const t = state.schedule[dayIdx].find(x => matchTaskFuzzy(x.title, q));
      if (t) {
        if (act.newTitle) t.title = String(act.newTitle).trim();
        if (act.duration) t.duration = Math.max(5, Math.min(360, Number(act.duration)));
        if (act.category && CAT_COLORS[act.category]) t.category = act.category;
        if (act.note !== undefined) t.note = String(act.note);
        scheduleChanged = true;
        logs.push(`${DAYS[dayIdx]} ${t.title} güncellendi`);
      }
    } else if (act.type === 'delete_task') {
      const dayIdx = Number.isInteger(act.day) && act.day >= 0 && act.day <= 6 ? act.day : selectedDayIndex;
      const q = trNorm(act.title || '');
      const list = state.schedule[dayIdx];
      const idx = list.findIndex(t => matchTaskFuzzy(t.title, q));
      if (idx !== -1) {
        const rem = list.splice(idx, 1)[0];
        selectedDayIndex = dayIdx;
        scheduleChanged = true;
        logs.push(`${DAYS[dayIdx]} -${rem.title}`);
      }
    } else if (act.type === 'move_task') {
      const fromIdx = Number.isInteger(act.from_day) && act.from_day >= 0 && act.from_day <= 6 ? act.from_day : selectedDayIndex;
      const toIdx = Number.isInteger(act.to_day) && act.to_day >= 0 && act.to_day <= 6 ? act.to_day : selectedDayIndex;
      const q = trNorm(act.title || '');
      const fromList = state.schedule[fromIdx];
      const idx = fromList.findIndex(t => matchTaskFuzzy(t.title, q));
      if (idx !== -1 && fromIdx !== toIdx) {
        const [moved] = fromList.splice(idx, 1);
        state.schedule[toIdx].push(moved);
        selectedDayIndex = toIdx;
        scheduleChanged = true;
        logs.push(`${moved.title} → ${DAYS[toIdx]}`);
      }
    } else if (act.type === 'complete_task') {
      const dayIdx = Number.isInteger(act.day) && act.day >= 0 && act.day <= 6 ? act.day : getTodayIndex();
      const q = trNorm(act.title || '');
      const list = state.schedule[dayIdx];
      const t = q ? list.find(x => matchTaskFuzzy(x.title, q)) : list.find(x => !x.done);
      if (t) {
        t.done = act.done !== false;
        selectedDayIndex = dayIdx;
        scheduleChanged = true;
        logs.push(`${t.title} ${t.done ? '✓' : '⬜'}`);
      }
    } else if (act.type === 'reset_week_checks') {
      state.schedule.forEach(day => day.forEach(t => { t.done = false; }));
      scheduleChanged = true;
      logs.push('Haftalık tikler sıfırlandı');
    } else if (act.type === 'set_target_date') {
      const d = String(act.date || '').trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(d)) {
        state.targetDate = d;
        saveState();
        if (typeof renderCountdown === 'function') renderCountdown();
        logs.push(`YKS tarihi → ${d}`);
      }
    } else if (act.type === 'start_timer') {
      const mins = Math.max(1, Math.min(360, Number(act.minutes) || 40));
      stopClockInternal();
      setClockMode('countdown');
      setCountdownPreset(mins);
      if (act.title) document.getElementById('sessionTitleInput').value = String(act.title);
      if (act.category && CAT_COLORS[act.category]) document.getElementById('sessionCatInput').value = act.category;
      switchTab('focus');
      toggleClockRun();
      logs.push(`${mins} dk zamanlayıcı başlatıldı`);
    } else if (act.type === 'start_stopwatch') {
      stopClockInternal();
      setClockMode('stopwatch');
      if (act.title) document.getElementById('sessionTitleInput').value = String(act.title);
      switchTab('focus');
      toggleClockRun();
      logs.push('Kronometre başlatıldı');
    } else if (act.type === 'stop_timer') {
      if (clock.running) toggleClockRun();
      logs.push('Sayaç durduruldu');
    } else if (act.type === 'set_ambient') {
      const snd = String(act.sound || 'off').toLowerCase();
      if (snd === 'off' && typeof stopAmbient === 'function') { stopAmbient(); logs.push('Ortam sesi kapatıldı'); }
      else if (['rain', 'brown', 'wind'].includes(snd) && typeof toggleAmbient === 'function') {
        if (currentAmbient !== snd) toggleAmbient(snd);
        logs.push(`Ortam sesi: ${snd}`);
      }
    } else if (act.type === 'add_study_log') {
      const mins = Math.max(1, Number(act.minutes) || 30);
      const title = String(act.title || 'Çalışma').trim();
      const cat = CAT_COLORS[act.category] ? act.category : detectCategory(trNorm(title));
      if (typeof addLogEntry === 'function') {
        addLogEntry('Asistan', mins, title, cat, String(act.note || ''));
        logs.push(`Geçmişe +${mins} dk (${title})`);
      }
    } else if (act.type === 'create_exam') {
      try {
        const log = await executeAssistantCreateExam(act);
        if (log) logs.push(log);
      } catch (e) {
        showToast('Deneme oluşturulamadı: ' + e.message);
      }
    } else if (act.type === 'save_mistake') {
      if (typeof saveMistakeEntry === 'function') {
        const qm = context.questionMeta || act;
        const ok = await saveMistakeEntry({
          exam: qm.exam || 'TYT',
          subject: qm.subject || 'Matematik',
          topic: qm.topic || 'Genel',
          difficulty: qm.difficulty || 'Orta',
          correctAnswer: qm.correct_answer || qm.correctAnswer || '',
          summary: qm.summary || '',
          solution: context.replyText || '',
          imageDataUrl: context.imageDataUrl || ''
        });
        if (ok) { autoSaved = true; logs.push('Hata Defterine kaydedildi'); }
      }
    } else if (act.type === 'mistake_set_mastered') {
      if (typeof ensureMistakesLoaded === 'function' && typeof dbPutMistake === 'function') {
        await ensureMistakesLoaded();
        const qT = trNorm(act.topic || '');
        const qS = trNorm(act.subject || '');
        const hit = mistakesCache.find(m =>
          (!qT || trNorm(m.topic).includes(qT)) && (!qS || trNorm(m.subject).includes(qS))
        );
        if (hit) {
          hit.mastered = act.mastered !== false;
          await dbPutMistake(hit);
          if (typeof renderMistakes === 'function') renderMistakes();
          logs.push(`Hata Defteri: ${hit.topic} ${hit.mastered ? 'Öğrenildi' : 'Tekrara alındı'}`);
        }
      }
    } else if (act.type === 'filter_mistakes') {
      switchTab('mistakes');
      if (act.exam && document.getElementById('mFilterExam')) document.getElementById('mFilterExam').value = act.exam;
      if (act.subject && document.getElementById('mFilterSubject')) document.getElementById('mFilterSubject').value = act.subject;
      if (act.difficulty && document.getElementById('mFilterDiff')) document.getElementById('mFilterDiff').value = act.difficulty;
      if (act.status && document.getElementById('mFilterStatus')) document.getElementById('mFilterStatus').value = act.status;
      if (act.search !== undefined && document.getElementById('mFilterSearch')) document.getElementById('mFilterSearch').value = act.search;
      if (typeof renderMistakes === 'function') renderMistakes();
      logs.push('Hata Defteri filtrelendi');
    } else if (act.type === 'switch_tab') {
      if (['program', 'focus', 'history', 'mistakes', 'curriculum', 'notebooks', 'settings'].includes(act.tab)) {
        switchTab(act.tab);
        logs.push(`Sekme → ${act.tab}`);
      }
    } else if (act.type === 'open_tool') {
      if (act.tool === 'pdfbank' && typeof openPdfBankModal === 'function') { openPdfBankModal(); logs.push('PDF Bankam açıldı'); }
      else if (act.tool === 'optic' && typeof openOpticHubModal === 'function') { openOpticHubModal('scan'); logs.push('Optik Okuyucu açıldı'); }
      else if (act.tool === 'archive' && typeof openOpticHubModal === 'function') { openOpticHubModal('archive'); logs.push('Deneme Arşivi açıldı'); }
      else if (act.tool === 'weak_topics' && typeof openOpticHubModal === 'function') { openOpticHubModal('weak'); logs.push('Eksik Analizi açıldı'); }
      else if (act.tool === 'exam_builder' && typeof openExamBuilder === 'function') { openExamBuilder(); logs.push('Deneme Oluşturucu açıldı'); }
      else if (act.tool === 'studio' && typeof openStudio === 'function') { openStudio(); logs.push('Karakter Atölyesi açıldı'); }
    } else if (act.type === 'set_theme') {
      const th = THEMES.find(t => t.id === act.theme);
      if (th) { applyTheme(th.id); logs.push(`Tema → ${th.name}`); }
    } else if (act.type === 'set_particles') {
      const val = act.enabled !== false;
      const chk = document.getElementById('particlesToggle');
      if (chk) chk.checked = val;
      if (typeof toggleParticles === 'function') toggleParticles(val);
      logs.push(`Efektler ${val ? 'Açık' : 'Kapalı'}`);
    } else if (act.type === 'update_companion') {
      if (act.preset && typeof applyCharPreset === 'function') applyCharPreset(act.preset);
      const strFields = [
        'artStyle', 'studioModel', 'name', 'userNickname', 'responseLength', 'exampleDialogue',
        'personality', 'skinTone', 'hairStyle', 'hairColor',
        'eyeStyle', 'eyeColor', 'outfit', 'outfitColor', 'accentColor',
        'legwear', 'shoes', 'accessory', 'eyewear', 'backAcc', 'prop'
      ];
      strFields.forEach(k => {
        if (act[k] && typeof updateCharField === 'function') updateCharField(k, act[k]);
      });
      if (typeof act.useActionEmotes === 'boolean' && typeof toggleCompanionFlag === 'function') {
        toggleCompanionFlag('useActionEmotes', act.useActionEmotes);
      }
      ['energy', 'warmth', 'humor'].forEach(k => {
        if (act[k] !== null && act[k] !== undefined && act[k] !== '' && typeof updatePersonaTrait === 'function') {
          updatePersonaTrait(k, act[k]);
        }
      });
      if (typeof act.personaNotes === 'string' && typeof updatePersonaNotes === 'function') {
        updatePersonaNotes(act.personaNotes);
      }
      if (typeof act.openChatMode === 'boolean' && typeof toggleCompanionFlag === 'function') {
        toggleCompanionFlag('openChatMode', act.openChatMode);
      }
      logs.push('Karakter güncellendi');
    }
  }

  if (scheduleChanged) {
    saveState();
    renderProgram();
  }
  if (logs.length > 0) {
    showToast(`⚡ ${logs.length} işlem uygulandı!`);
  }
  return { autoSaved, logs, generatedVisual, generatedMindMap };
}
// === [BITIS: SUPER_ASISTAN_AKSIYONLARI] ===
