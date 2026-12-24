// =========================================================
// MODUL: bot.js — Çevrimdışı Türkçe Komut Botu & Sohbet Penceresi
// Unity karşılığı: ChatUI / CommandParser
// =========================================================

/* =========================================================
   9. TURKISH SMART BOT + CONVERSATIONAL ANIME COMPANION
   ========================================================= */
function trNorm(s) {
  return String(s || '')
    .replace(/İ/g, 'i').replace(/I/g, 'i').replace(/ı/g, 'i')
    .replace(/Ş/g, 's').replace(/ş/g, 's')
    .replace(/Ğ/g, 'g').replace(/ğ/g, 'g')
    .replace(/Ü/g, 'u').replace(/ü/g, 'u')
    .replace(/Ö/g, 'o').replace(/ö/g, 'o')
    .replace(/Ç/g, 'c').replace(/ç/g, 'c')
    .toLowerCase().trim();
}

function getPersonaLine(key, arg = '') {
  const p = state.companion.personality;
  const bank = {
    cheerful: {
      taskDone: `"${arg}" bitti! Süpersin, bir adım daha yaklaştın 🎉`,
      newWeek: 'Tertemiz bir hafta! Bu hafta rekor kırıyoruz ✨',
      timerStart: 'Odak modu açık! Ben sessizce yanında bekliyorum 🔥',
      timerFinish: `Tebrikler! ${arg} dakikayı mükemmel tamamladın 🌟`,
      sessionSaved: `${arg} dakikalık emeğin kaydedildi! Gurur duydum 💖`
    },
    tsundere: {
      taskDone: `"${arg}" bitti demek... Eh, fena değil. Devamını da getir bari! 💢`,
      newWeek: 'Yeni hafta başladı, sakın tembellik yapayım deme!',
      timerStart: 'Gözüm üstünde, telefona bakmak yok! Odaklan!',
      timerFinish: `${arg} dakika bitti! B-bunu senin için saymadım, sadece saatim iyi çalışıyor!`,
      sessionSaved: `${arg} dk kaydettim. Aferin... ama şımarma hemen.`
    },
    sensei: {
      taskDone: `"${arg}" tamamlandı. Düzenli ilerleyiş zaferin anahtarıdır 🍵`,
      newWeek: 'Yeni bir hafta, yeni bir sayfa. Sakin ve kararlı ilerleyelim.',
      timerStart: 'Zihnini topla, sadece önündeki soruya odaklan.',
      timerFinish: `${arg} dakikalık odak tamamlandı. Şimdi kısa bir dinlenmeyi hak ettin.`,
      sessionSaved: `${arg} dakika kayıt altına alındı. İstikrarın takdire şayan.`
    },
    bestie: {
      taskDone: `"${arg}" gitti bile! Helal kanka, makine gibisin 🔥`,
      newWeek: 'Yeni hafta tertemiz, bu hafta şov yapıyoruz!',
      timerStart: 'Sayaç döndü kanka, şimdi odaklanıp bitirelim şunu 💪',
      timerFinish: `${arg} dakika temiz bitti! Şimdi hak ettin bi molayı 😄`,
      sessionSaved: `${arg} dk kaydedildi, istatistikler akıyor!`
    },
    kuudere: {
      taskDone: `"${arg}" tamamlandı. Beklediğim gibi iyi iş. ❄️`,
      newWeek: 'Haftalık sıfırlama tamam. Planlı ilerleyelim.',
      timerStart: 'Sayaç başladı. Sessizce buradayım.',
      timerFinish: `${arg} dakika doldu. Verimli bir oturumdu.`,
      sessionSaved: `${arg} dakika eklendi. Güzel disiplin.`
    },
    chaotic: {
      taskDone: `"${arg}" YOK EDİLDİ! +500 XP! ⚡🎉`,
      newWeek: 'YENİ HAFTA BOSS SAVAŞI BAŞLIYOR! 💥',
      timerStart: 'TURBO ODAK MODU AÇILDI! Göz kırpmak yasak (şaka) ⚡',
      timerFinish: `${arg} DAKİKA TAMAMLANDI! Beyin alev alıyor resmen 🔥`,
      sessionSaved: `${arg} dk arşive kazındı! Efsanesin!`
    },
    gothic: {
      taskDone: `"${arg}" tamamlandı. Karanlıkta bile yolunu buluyorsun 🖤`,
      newWeek: 'Yeni bir döngü başlıyor. Gece gibi sakin ve kararlı ol.',
      timerStart: 'Zaman akıyor... sadece önündekine odaklan.',
      timerFinish: `${arg} dakika bitti. Sessiz bir zafer daha.`,
      sessionSaved: `${arg} dk kaydedildi. Emeğin boşa gitmez.`
    },
    flirty: {
      taskDone: `"${arg}" bitti ha? Bu kadar havalı olmak zorunda mısın? 💘`,
      newWeek: 'Yeni hafta, yeni rekorlar... seni izlemek çok keyifli ✨',
      timerStart: 'Sayaç açık, bitirince güzel bir ödül sohbeti yapalım 😉',
      timerFinish: `${arg} dakika harikaydın! Gel biraz nefes al 💖`,
      sessionSaved: `${arg} dk kaydedildi, seninle gurur duyuyorum 💘`
    },
    gf: {
      taskDone: `"${arg}" bitti aşkım! Seninle o kadar gurur duyuyorum ki 💞`,
      newWeek: 'Yeni hafta ikimiz için harika geçecek sevgilim 💖',
      timerStart: 'Sayaç açık canım, ben yanında usulca seni izliyorum 💞',
      timerFinish: `${arg} dakika bitti aşkım! Şimdi gel biraz benimle dinlen 💖`,
      sessionSaved: `${arg} dk kaydedildi canım, emeğine sağlık 💕`
    },
    yandere_lite: {
      taskDone: `"${arg}" bitti! Her zaman sadece benimle çalış tamam mı? 🎀💖`,
      newWeek: 'Yeni hafta da tamamen ikimizin! Benden kaçış yok ✨',
      timerStart: 'Süreyi başlattım, gözümü senden hiç ayırmıyorum! 👀💖',
      timerFinish: `${arg} dakika bitti! Şimdi bütün ilgin bana ait 🎀`,
      sessionSaved: `${arg} dk kaydedildi! Birlikte durdurulamayız 💖`
    }
  };
  return (bank[p] || bank.cheerful)[key] || 'Harika gidiyorsun!';
}

function detectCategory(textNorm) {
  if (/paragraf|problem|geometri|dil bilgisi|turkce|rutin/.test(textNorm)) return 'Rutin';
  if (/mat|tyt mat|ayt mat|uslu|koklu|fonksiyon|turev|integral|polinom|logaritma/.test(textNorm)) return 'Matematik';
  if (/fizik|kimya|biyoloji|fen/.test(textNorm)) return 'Fen';
  if (/deneme|analiz/.test(textNorm)) return 'Deneme';
  return 'Diğer';
}

function findAllDaysInText(norm) {
  const tokens = norm.replace(/['’]/g, '').replace(/[".,:;!?]+/g, ' ').split(/\s+/).filter(Boolean);
  const found = [];
  for (const tok of tokens) {
    let idx = -1;
    if (/^(pazartesi|pzt)/.test(tok)) idx = 0;
    else if (/^(cumartesi|cmt)/.test(tok)) idx = 5;
    else if (/^(carsamba|car)/.test(tok)) idx = 2;
    else if (/^(persembe|per)/.test(tok)) idx = 3;
    else if (/^(sali|sal)/.test(tok)) idx = 1;
    else if (/^(cuma|cum)/.test(tok)) idx = 4;
    else if (/^(pazar|paz)/.test(tok)) idx = 6;
    else if (/^bugun/.test(tok)) idx = getTodayIndex();
    else if (/^yarin/.test(tok)) idx = (getTodayIndex() + 1) % 7;
    if (idx !== -1) found.push(idx);
  }
  return found;
}

function findDayInText(norm) {
  const days = findAllDaysInText(norm);
  return days.length ? { dayIdx: days[0] } : null;
}

function extractDuration(norm) {
  let totalMin = 0;
  const hrMatch = norm.match(/(\d+(?:[.,]\d+)?)\s*(saat|sa)(?:$|[^a-z])/);
  if (hrMatch) totalMin += Math.round(parseFloat(hrMatch[1].replace(',', '.')) * 60);
  const minMatch = norm.match(/(\d+)\s*(dakika|dk)(?:$|[^a-z])/);
  if (minMatch) totalMin += parseInt(minMatch[1], 10);
  return { minutes: totalMin };
}

function cleanTaskName(originalText) {
  let s = originalText
    .replace(/['’](?:ye|ya|den|dan|ten|tan|de|da|te|ta|yi|yı|yu|yü|i|ı|u|ü|e|a)(?=$|[\s,.:;!?"]+)/gi, '')
    .replace(/(\d+(?:[.,]\d+)?)\s*(saat|sa|dakika|dk)(?=$|[\s,.:;!?'"’”]+)/gi, ' ')
    .replace(/[.,:;!?'"’”()]+/g, ' ');

  const stopPrefixes = [
    'pazartesi', 'pzt', 'cumartesi', 'cmt', 'carsamba', 'persembe', 'sali', 'cuma', 'pazar',
    'bugun', 'yarin', 'program'
  ];
  const stopExact = new Set([
    'ekle', 'eklesene', 'ekler', 'misin', 'koy', 'at', 'sil', 'kaldir', 'cikar',
    'tasi', 'aktar', 'kaydir', 'tamamla', 'bitir', 'bitti', 'bitirdim', 'yapildi',
    'ders', 'dersi', 'dersini', 'gunu', 'gunune', 'gununden', 'lutfen', 'bana', 'de', 'da', 've'
  ]);

  const rawTokens = s.split(/\s+/).filter(Boolean);
  const kept = rawTokens.filter(tok => {
    const n = trNorm(tok);
    if (!n) return false;
    if (stopExact.has(n)) return false;
    for (const pref of stopPrefixes) {
      if (n.startsWith(pref)) return false;
    }
    return true;
  });

  let result = kept.join(' ').trim();
  result = result.replace(/\s+(i|ı|u|ü|yi|yı|yu|yü)$/i, '').trim();
  if (!result) return '';
  return result.charAt(0).toUpperCase() + result.slice(1);
}

function trStem(normWord) {
  let w = normWord.trim();
  if (w.length > 4) {
    w = w.replace(/(yi|yu|i|u)$/, '');
    if (w.endsWith('g')) w = w.slice(0, -1) + 'k';
  }
  return w;
}

function matchTaskFuzzy(taskTitle, queryNorm) {
  const t = trNorm(taskTitle);
  const q = queryNorm.trim();
  if (!q) return false;
  if (t.includes(q) || q.includes(t)) return true;
  const qStem = q.split(/\s+/).map(trStem).join(' ');
  if (qStem.length >= 2 && (t.includes(qStem) || qStem.includes(t))) return true;
  return false;
}

function processBotMessage(rawText) {
  const norm = trNorm(rawText);
  const p = state.companion.personality;

  if (/(ekle|koy|eklesene)\b/.test(norm)) {
    const dayHit = findDayInText(norm);
    const dayIdx = dayHit ? dayHit.dayIdx : selectedDayIndex;
    const dur = extractDuration(norm);
    const duration = dur.minutes > 0 ? dur.minutes : 45;
    const title = cleanTaskName(rawText);

    if (!title) {
      setCompanionMood('thinking', 3000);
      return 'Neyi ekleyeceğimi tam yakalayamadım 😅 Örnek: "Pazartesi programına 45 dk Biyoloji ekle" şeklinde yazabilirsin.';
    }

    const category = detectCategory(trNorm(title));
    state.schedule[dayIdx].push({ id: uid(), title, duration, category, note: 'Bot ile eklendi', done: false });
    selectedDayIndex = dayIdx;
    saveState();
    renderProgram();
    setCompanionMood('excited', 4000);
    return p === 'tsundere'
      ? `Tamam tamam, ${DAYS[dayIdx]} programına "${title}" (${formatMins(duration)} • ${category}) ekledim! Sakın aksatayım deme 💢`
      : `Harika! ${DAYS[dayIdx]} programına "${title}" (${formatMins(duration)} • ${category}) ekledim ✨`;
  }

  if (/(sil|kaldir|cikar)\b/.test(norm)) {
    const dayHit = findDayInText(norm);
    const dayIdx = dayHit ? dayHit.dayIdx : selectedDayIndex;
    const query = trNorm(cleanTaskName(rawText));
    if (!query) return 'Hangi dersi silmemi istersin? Örn: "Pazartesi programından Fizik sil".';

    const list = state.schedule[dayIdx];
    const targetIdx = list.findIndex(t => matchTaskFuzzy(t.title, query));
    if (targetIdx === -1) return `${DAYS[dayIdx]} programında "${query}" ile eşleşen bir görev bulamadım 🤔`;
    const removed = list.splice(targetIdx, 1)[0];
    selectedDayIndex = dayIdx;
    saveState();
    renderProgram();
    setCompanionMood('normal', 3000);
    return `${DAYS[dayIdx]} programından "${removed.title}" görevini kaldırdım ✅`;
  }

  if (/(tasi|aktar|kaydir)\b/.test(norm)) {
    const daysFound = findAllDaysInText(norm);
    if (daysFound.length < 2) return 'Taşımak için hem kaynak hem hedef günü yazmalısın. Örn: "Pazartesi fiziği çarşambaya taşı".';
    const [fromIdx, toIdx] = daysFound;
    const query = trNorm(cleanTaskName(rawText));
    if (!query) return 'Hangi dersi taşımamı istersin?';
    const fromList = state.schedule[fromIdx];
    const tIdx = fromList.findIndex(t => matchTaskFuzzy(t.title, query));
    if (tIdx === -1) return `${DAYS[fromIdx]} gününde "${query}" ile eşleşen bir görev bulamadım 🤔`;
    const [moved] = fromList.splice(tIdx, 1);
    state.schedule[toIdx].push(moved);
    selectedDayIndex = toIdx;
    saveState();
    renderProgram();
    setCompanionMood('happy', 3800);
    return `"${moved.title}" görevini ${DAYS[fromIdx]} gününden ${DAYS[toIdx]} gününe taşıdım ✨`;
  }

  if (/(tamamla|bitti|bitirdim|yapildi)\b/.test(norm) && !/kronometre|sayac|zamanlayici/.test(norm)) {
    const dayHit = findDayInText(norm);
    const dayIdx = dayHit ? dayHit.dayIdx : getTodayIndex();
    const query = trNorm(cleanTaskName(rawText));
    const list = state.schedule[dayIdx];
    const t = query ? list.find(x => matchTaskFuzzy(x.title, query)) : list.find(x => !x.done);
    if (!t) return `${DAYS[dayIdx]} gününde eşleşen tamamlanmamış bir görev bulamadım.`;
    t.done = true;
    selectedDayIndex = dayIdx;
    saveState();
    renderProgram();
    setCompanionMood('happy', 4200);
    return getPersonaLine('taskDone', t.title);
  }

  if (/(zamanlayici|sayac|pomodoro|kronometre)/.test(norm)) {
    if (/(durdur|duraklat)/.test(norm)) {
      if (clock.running) toggleClockRun();
      return 'Sayacı duraklattım ⏸️';
    }
    if (/(kronometre)/.test(norm) && /(baslat|ac)/.test(norm)) {
      switchTab('focus');
      setClockMode('stopwatch');
      if (!clock.running) toggleClockRun();
      return 'Kronometreyi başlattım! İyi çalışmalar 🔥';
    }
    if (/(baslat|kur|ac)/.test(norm)) {
      const dur = extractDuration(norm);
      const mins = dur.minutes > 0 ? dur.minutes : 40;
      switchTab('focus');
      setClockMode('countdown');
      setCountdownPreset(mins);
      if (!clock.running) toggleClockRun();
      return `${mins} dakikalık zamanlayıcıyı başlattım! Odak zamanı ⏳🔥`;
    }
  }

  if (/tema/.test(norm)) {
    const found = THEMES.find(t => norm.includes(t.id) || norm.includes(trNorm(t.name.split(' ')[0])));
    if (found) {
      applyTheme(found.id);
      setCompanionMood('excited', 3000);
      return `"${found.name}" temasına geçtim! Nasıl oldu, beğendin mi? 🎨✨`;
    }
    return `Kullanabileceğin temalar: ${THEMES.map(t => t.name).join(', ')}. Örn: "Tema sakura yap" diyebilirsin.`;
  }

  if (/(ne var|programim|programda|ne calis)/.test(norm)) {
    const dayHit = findDayInText(norm);
    const dayIdx = dayHit ? dayHit.dayIdx : getTodayIndex();
    const list = state.schedule[dayIdx];
    if (!list.length) return `${DAYS[dayIdx]} günü şu an boş görünüyor.`;
    const lines = list.map(t => `${t.done ? '✅' : '⬜'} ${t.title} (${formatMins(t.duration)})`).join('\n');
    const total = list.reduce((s, t) => s + Number(t.duration || 0), 0);
    return `📅 ${DAYS[dayIdx]} Programın (${formatMins(total)}):\n${lines}`;
  }

  if (/(kac saat|istatistik|ne kadar calistim|gecmis)/.test(norm)) {
    const todayStr = toLocalDateStr(new Date());
    const todayMin = state.logs.filter(l => l.dateStr === todayStr).reduce((s, l) => s + l.minutes, 0);
    const totalMin = state.logs.reduce((s, l) => s + l.minutes, 0);
    return `📊 Bugün toplam ${formatMins(todayMin)}, tüm zamanlarda ${formatMins(totalMin)} (${state.logs.length} oturum) kaydettin!`;
  }

  if (/^(selam|merhaba|slm|hey|gunaydin|iyi aksamlar|iyi geceler|naber|nasilsin)/.test(norm)) {
    setCompanionMood(p === 'flirty' || p === 'yandere_lite' ? 'love' : (p === 'kuudere' ? 'normal' : 'happy'), 3500);
    if (p === 'tsundere') return 'S-selam! Nihayet geldin demek. Ne yapıyoruz bugün?';
    if (p === 'sensei') return 'Hoş geldin 🍵 Zihnin dinç görünüyor. Nelerden konuşalım?';
    if (p === 'bestie') return 'Selam kanka! Naber, bugün modun nasıl? 🔥';
    if (p === 'kuudere') return '...Selam. Hoş geldin. Bir şey mi konuşacağız? ❄️';
    if (p === 'chaotic') return 'SELAAAM! Sistemler aktif, enerji %1000! Bugün hangi maceraya atılıyoruz? ⚡';
    if (p === 'gothic') return 'Selam gece yolcusu... 🖤 Bugün aklında neler var?';
    if (p === 'flirty') return 'Selam güzellik/yakışıklı! Nihayet yazdın, gözüm yollarda kaldı 💘';
    if (p === 'gf') { setCompanionMood('affectionate', 3800); return 'Selam aşkım! Seni çok özledim, günün nasıl geçiyor canım? 💞'; }
    if (p === 'yandere_lite') return 'Hoş geldin!! Seni o kadar bekledim ki... bugün hep benimlesin değil mi? 🎀💖';
    return `Selam! Ben ${state.companion.name} 🌸 Naber? İstersen her konuda sohbet edelim, istersen işlerini halledeyim!`;
  }

  if (/(yoruldum|sikildim|bunald|stres|yetismiyor|yapamiyorum|motivasyon|moral)/.test(norm)) {
    setCompanionMood(p === 'gothic' ? 'sad' : 'happy', 4200);
    if (p === 'tsundere') return 'Hey, hemen pes etmek yok! 10 dakika mola ver, suyunu iç, biraz kafa dağıt. Bunu aşacak güçtesin, biliyorum! 💢💖';
    if (p === 'sensei') return 'Derin bir nefes al. Bütün dağı bir günde tırmanmak zorunda değilsin; biraz dinlenip sonra kaldığın yerden devam et 🍵';
    if (p === 'bestie') return 'Salla biraz kanka, robot değiliz ki! Kalk bi su iç, müzik aç, biraz dertleşelim; kafan dağılınca zaten akarsın 🔥';
    if (p === 'kuudere') return 'Yorulmak insani bir şey. 15 dakika mola ver, omuzlarını bırak. Ben buradayım. ❄️';
    if (p === 'gothic') return 'Bazen dünya gereğinden fazla ağır gelir... Biraz durup nefes almana izin ver, ben sessizce yanındayım 🖤';
    return 'Yorulmak çok normal, robot değilsin ki! 💛 Biraz ara ver, esne, istersen tamamen başka şeylerden konuşup kafa dağıtalım!';
  }

  if (/(tatlisin|guzelsin|seviyorum|tesekkur|sag ol|eyvallah|harikasin)/.test(norm)) {
    setCompanionMood(p === 'flirty' || p === 'yandere_lite' ? 'love' : 'shy', 4000);
    if (p === 'tsundere') return 'N-ne diyorsun birden öyle?! 😳 Sadece işimi yapıyorum... ama teşekkürler.';
    if (p === 'bestie') return 'Eyvallah kanka, sen de kralsın! 😎🔥';
    if (p === 'kuudere') return '...Teşekkürler. Böyle şeyler deyince ne diyeceğimi bilemiyorum. ❄️';
    if (p === 'flirty') return 'Böyle iltifatlar edersen bütün gün şımarırım bak 💘✨';
    if (p === 'gf') { setCompanionMood('affectionate', 4200); return 'Ben de seni çok seviyorum aşkım, iyi ki varsın 💞💖'; }
    if (p === 'yandere_lite') return 'Ben de seni çok seviyorum!! Asla ayrılmayalım 💖🎀';
    return 'Ay utandım şimdi! 🥰 Seninle takılmak benim için de çok keyifli 💖';
  }

  if (/(yardim|komut|neler yapabilirsin|ne yapabiliyorsun)/.test(norm)) {
    return `Bana şunları yazabilirsin:\n• "Pazartesi programına 45 dk Fizik ekle"\n• "Salıdan Kimya sil"\n• "Pazartesi fiziği çarşambaya taşı"\n• "Bugün Paragrafı tamamla"\n• "Yarın ne var?"\n• "40 dk zamanlayıcı başlat"\n• "Tema kyoto yap"\n• Ya da Gemini AI açıkken herhangi bir konuda özgürce sohbet et! 🌸`;
  }

  if (/(yks|sinav|mat|fizik|geometri|deneme)/.test(norm)) {
    setCompanionMood('focus', 3500);
    return 'YKS bir maraton! Düzenli gittiğinde netlerin farkında bile olmadan fırlayacak. Hangi konudasın şu an? 🔥';
  }

  const fallbacks = p === 'tsundere'
    ? ['Anladım, anladım... Peki şimdi ne konuşuyoruz? 💢', 'Hımm ilginçmiş. Daha detaylı muhabbet için Gemini AI\'ı açarsan saatlerce konuşuruz!']
    : p === 'sensei'
      ? ['Seni dinliyorum 🍵 Aklındakini paylaşabilirsin.', 'Güzel düşünce. Her konuda konuşabiliriz.']
      : p === 'bestie'
        ? ['Eee anlat kanka, başka neler oluyor? 🔥', 'Haha iyiymiş! Tam özgür muhabbet için ayarlardan Gemini aktifse her konudan akabiliriz.']
        : p === 'chaotic'
          ? ['OOOH İLGİNÇ! Devamını anlat ⚡', 'Beynim şu an 10 farklı teori üretti, devam et! 😂']
          : p === 'flirty'
            ? ['Seni dinlemek çok keyifli, devam et 💘', 'Hımm ilginç... bana biraz daha anlat 😉']
            : ['Seni dinliyorum! 🌸 İstersen sohbet etmeye devam edelim, istersen tek cümleyle programını veya özel alanlarını yöneteyim.', 'Haha çok iyi! Bu arada Karakter Atölyesi\'nden kıyafetimi ve kişiliğimi istediğin gibi değiştirebilirsin ✨'];
  return fallbacks[Math.floor(Math.random() * fallbacks.length)];
}

function toggleChat(forceOpen = null) {
  const drawer = document.getElementById('chatDrawer');
  const next = forceOpen !== null ? forceOpen : !drawer.classList.contains('open');
  drawer.classList.toggle('open', next);
  if (next) {
    document.getElementById('companionBubble').classList.remove('show');
    renderChatMessages();
    setTimeout(() => document.getElementById('chatInput').focus(), 100);
  }
}

// === [BASLA: SOHBET_FOTOGRAF_VE_MESAJLAR] ===
let pendingChatImage = null;
const sessionImageCache = new Map();

function compressImageFile(file, maxSide = 960, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Dosya okunamadı'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Görsel biçimi desteklenmiyor'));
      img.onload = () => {
        const makeCanvasUrl = (limit, q) => {
          let w = img.width;
          let h = img.height;
          if (w > limit || h > limit) {
            if (w >= h) { h = Math.round(h * (limit / w)); w = limit; }
            else { w = Math.round(w * (limit / h)); h = limit; }
          }
          const c = document.createElement('canvas');
          c.width = Math.max(1, w);
          c.height = Math.max(1, h);
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(img, 0, 0, c.width, c.height);
          return c.toDataURL('image/jpeg', q);
        };
        resolve({
          fullDataUrl: makeCanvasUrl(maxSide, quality),
          thumbDataUrl: makeCanvasUrl(240, 0.55),
          mimeType: 'image/jpeg'
        });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function attachImageFileToChat(file) {
  if (!file || !file.type || !file.type.startsWith('image/')) {
    showToast('Lütfen geçerli bir fotoğraf dosyası seç.');
    return;
  }
  try {
    pendingChatImage = await compressImageFile(file, 960, 0.72);
    const prev = document.getElementById('chatImgPreview');
    const thumb = document.getElementById('chatImgPreviewThumb');
    const infoStrong = prev ? prev.querySelector('strong') : null;
    const infoSpan = prev ? prev.querySelector('span') : null;
    if (thumb) thumb.src = pendingChatImage.fullDataUrl;
    if (infoStrong) infoStrong.textContent = '📷 Fotoğraf hazır (önizleme)';
    if (infoSpan) infoSpan.textContent = 'Büyütmek için görsele veya 🔍 tuşuna bas';
    if (prev) { prev.classList.add('show'); prev.style.display = 'flex'; }
    const msgBox = document.getElementById('chatMessages');
    if (msgBox) msgBox.scrollTop = msgBox.scrollHeight;

    showToast('Fotoğraf eklendi! Gönderebilirsin 📷');
  } catch (e) {
    showToast('Fotoğraf işlenemedi, başka bir görsel dene.');
  }
}

function handleChatImageFile(event) {
  const file = event.target.files && event.target.files[0];
  event.target.value = '';
  if (file) attachImageFileToChat(file);
}

function clearPendingChatImage() {
  pendingChatImage = null;
  const prev = document.getElementById('chatImgPreview');
  const thumb = document.getElementById('chatImgPreviewThumb');
  if (prev) { prev.classList.remove('show'); prev.style.display = 'none'; }

  if (thumb) thumb.removeAttribute('src');
}

document.addEventListener('paste', e => {
  const drawer = document.getElementById('chatDrawer');
  if (!drawer || !drawer.classList.contains('open')) return;
  const items = e.clipboardData && e.clipboardData.items;
  if (!items) return;
  for (const item of items) {
    if (item.type && item.type.startsWith('image/')) {
      const file = item.getAsFile();
      if (file) {
        e.preventDefault();
        attachImageFileToChat(file);
      }
      break;
    }
  }
});

function trimChatThumbnails() {
  let imgCount = 0;
  let visCount = 0;
  for (let i = state.chatHistory.length - 1; i >= 0; i--) {
    if (state.chatHistory[i].imgThumb) {
      imgCount++;
      if (imgCount > 8) delete state.chatHistory[i].imgThumb;
    }
    if (state.chatHistory[i].generatedVisual) {
      visCount++;
      if (visCount > 4) delete state.chatHistory[i].generatedVisual;
    }
  }
}

function openChatVisualLightbox(msgIdx) {
  const m = state.chatHistory[msgIdx];
  if (!m || !m.generatedVisual || typeof openVisualLightbox !== 'function') return;
  const v = m.generatedVisual;
  openVisualLightbox(v.kind === 'image' ? 'image' : 'svg', v.kind === 'image' ? v.dataUrl : v.svg, v.title || 'AI Görseli');
}

function openChatMindMapLightbox(msgIdx) {
  const m = state.chatHistory[msgIdx];
  if (!m || !m.generatedMindMap || typeof openVisualLightbox !== 'function' || typeof renderMindMapSVG !== 'function') return;
  openVisualLightbox('svg', renderMindMapSVG(m.generatedMindMap), `Zihin Haritası — ${m.generatedMindMap.root}`);
}

function saveChatRichToNotebook(msgIdx) {
  const m = state.chatHistory[msgIdx];
  if (!m || typeof saveStructuredNoteToNotebook !== 'function') return;
  const title = (m.generatedMindMap && m.generatedMindMap.root)
    || (m.generatedVisual && m.generatedVisual.title)
    || 'Sohbet Notu';
  saveStructuredNoteToNotebook({
    notebook: '',
    title,
    content: m.text || '',
    tags: ['Sohbet'],
    mindMap: m.generatedMindMap || null,
    visual: m.generatedVisual || null
  });
  showToast(`"${title}" Not Defterine kaydedildi! 📓✨`);
}

function safeChatText(val) {
  if (typeof val === 'string') return val === '[object Object]' ? '' : val;
  if (val && typeof val === 'object' && typeof val.text === 'string') return val.text;
  return '';
}

function renderChatMessages() {
  const box = document.getElementById('chatMessages');
  state.chatHistory = state.chatHistory
    .map(m => ({ ...m, text: safeChatText(m.text) }))
    .filter(m => m.text || m.imgThumb);

  if (state.chatHistory.length === 0) {
    state.chatHistory.push({
      id: uid(),
      sender: 'bot',
      text: `Merhaba! Ben ${state.companion.name} 🌸\nSeninle sohbet edebilir, attığın fotoğraflar hakkında konuşabilir, YKS sorularını çözebilir ve programını düzenleyebilirim!`
    });
    saveState();
  }

  box.innerHTML = state.chatHistory.map((m, idx) => {
    const imgHtml = m.imgThumb ? `<img src="${m.imgThumb}" class="msg-img" alt="Gönderilen fotoğraf">` : '';
    let metaHtml = '';
    if (m.sender === 'bot' && m.questionMeta && m.questionMeta.is_question !== false) {
      const qm = m.questionMeta;
      const savedLabel = m.savedToMistakes ? '✅ Hata Defterinde' : '📌 Hata Defterine Kaydet';
      const btnClass = m.savedToMistakes ? 'btn btn-sm msg-save-mistake-btn' : 'btn btn-sm btn-soft msg-save-mistake-btn';
      metaHtml = `
        <div class="msg-meta-box">
          <div class="msg-meta-tags">
            <span class="badge" style="color:var(--accent)">${esc(qm.exam || 'TYT')}</span>
            <span class="badge">${esc(qm.subject || 'Genel')}</span>
            ${qm.topic ? `<span class="badge">${esc(qm.topic)}</span>` : ''}
            <span class="badge">${esc(qm.difficulty || 'Orta')}</span>
          </div>
          <button type="button" class="${btnClass}" onclick="saveChatMessageToMistakes(${idx})" ${m.savedToMistakes ? 'disabled' : ''}>${savedLabel}</button>
        </div>
      `;
    }
    const actHtml = (m.sender === 'bot' && Array.isArray(m.actionLogs) && m.actionLogs.length > 0)
      ? `<div class="msg-action-log">⚡ Uygulandı: ${esc(m.actionLogs.join(' • '))}</div>`
      : '';

    let richHtml = '';
    if (m.sender === 'bot' && m.generatedMindMap && typeof renderMindMapSVG === 'function') {
      const mmSvg = renderMindMapSVG(m.generatedMindMap);
      if (mmSvg) {
        richHtml += `
          <div class="msg-visual-box">
            <div style="font-size:11.5px; font-weight:800; color:var(--accent); margin-bottom:4px;">🧠 Zihin Haritası: ${esc(m.generatedMindMap.root)}</div>
            <div onclick="openChatMindMapLightbox(${idx})">${mmSvg}</div>
            <div class="msg-visual-actions">
              <button type="button" class="btn btn-sm" style="min-height:26px; padding:3px 8px; font-size:11px;" onclick="openChatMindMapLightbox(${idx})">🔍 Büyüt</button>
              <button type="button" class="btn btn-sm btn-soft" style="min-height:26px; padding:3px 8px; font-size:11px;" onclick="saveChatRichToNotebook(${idx})">📓 Deftere Kaydet</button>
            </div>
          </div>
        `;
      }
    }
    if (m.sender === 'bot' && m.generatedVisual) {
      const v = m.generatedVisual;
      const body = v.kind === 'image'
        ? `<img src="${v.dataUrl}" alt="${esc(v.title || 'AI Görseli')}" onerror="handleBrokenVisualImg(this)" onclick="openChatVisualLightbox(${idx})">`
        : `<div onclick="openChatVisualLightbox(${idx})">${v.svg}</div>`;
      richHtml += `
        <div class="msg-visual-box">
          <div style="font-size:11.5px; font-weight:800; color:var(--accent); margin-bottom:4px;">🎨 ${esc(v.title || 'AI Görseli')} ${v.provider ? `<span style="font-weight:600; opacity:0.7;">(${esc(v.provider)})</span>` : ''}</div>
          ${body}
          <div class="msg-visual-actions">
            <button type="button" class="btn btn-sm" style="min-height:26px; padding:3px 8px; font-size:11px;" onclick="openChatVisualLightbox(${idx})">🔍 Büyüt & İndir</button>
            <button type="button" class="btn btn-sm btn-soft" style="min-height:26px; padding:3px 8px; font-size:11px;" onclick="saveChatRichToNotebook(${idx})">📓 Deftere Kaydet</button>
          </div>
        </div>
      `;
    }
    if (m.sender === 'bot' && m.visualErrorPrompt) {
      const safeP = esc(m.visualErrorPrompt).replace(/'/g, '&#39;');
      richHtml += `
        <div class="visual-error-card">
          <div style="font-size:12px; font-weight:700; margin-bottom:6px;">⚡ Hızlı Çözüm Seçenekleri:</div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="btn btn-sm btn-primary" onclick="openVisualGenTokenSetup()">🔑 Token Ekle (HF / Pollinations)</button>
            <button type="button" class="btn btn-sm btn-soft" onclick="retryVisualAsSvgDiagram('${safeP}')">📐 SVG Eğitim Şeması Çiz</button>
          </div>
        </div>
      `;
    }

    return `<div class="msg ${m.sender === 'user' ? 'msg-user' : 'msg-bot'}">${imgHtml}${esc(m.text)}${richHtml}${actHtml}${metaHtml}</div>`;

  }).join('');
  box.scrollTop = box.scrollHeight;
}

async function saveChatMessageToMistakes(botMsgIdx) {
  const botMsg = state.chatHistory[botMsgIdx];
  if (!botMsg || !botMsg.questionMeta) return;
  if (typeof saveMistakeEntry !== 'function') {
    showToast('Hata Defteri sekmesi bir sonraki aşamada (4B) aktif olacak! 📕');
    return;
  }
  const qm = botMsg.questionMeta;
  const fullImg = sessionImageCache.get(botMsg.sourceImgId) || botMsg.sourceImgThumb || '';
  const ok = await saveMistakeEntry({
    exam: qm.exam || 'TYT',
    subject: qm.subject || 'Matematik',
    topic: qm.topic || 'Genel',
    difficulty: qm.difficulty || 'Orta',
    summary: qm.summary || '',
    solution: botMsg.text || '',
    correctAnswer: qm.correct_answer || qm.correctAnswer || '',
    imageDataUrl: fullImg
  });
  if (ok) {
    botMsg.savedToMistakes = true;
    saveState();
    renderChatMessages();
    showToast('Hata Defterine kategorilenerek kaydedildi! 📕✨');
    reactCompanion('happy', `${qm.exam} ${qm.subject} (${qm.topic}) Hata Defterine eklendi!`);
  }
}

function handleChatSubmit(e) {
  e.preventDefault();
  const inp = document.getElementById('chatInput');
  const text = inp.value.trim();
  if (!text && !pendingChatImage) return;
  inp.value = '';
  const imgPayload = pendingChatImage;
  clearPendingChatImage();
  sendQuickChat(text || 'Bu fotoğrafa bakar mısın?', imgPayload);
}

async function sendQuickChat(text, imagePayload = null) {
  const userMsgId = uid();
  const userEntry = { id: userMsgId, sender: 'user', text };
  if (imagePayload) {
    userEntry.imgThumb = imagePayload.thumbDataUrl;
    sessionImageCache.set(userMsgId, imagePayload.fullDataUrl);
  }

  state.chatHistory.push(userEntry);
  if (state.chatHistory.length > 60) state.chatHistory = state.chatHistory.slice(-60);
  trimChatThumbnails();
  saveState();
  renderChatMessages();

  // === [BASLA: GEMINI_BAGLANTI_NOKTASI] ===
  if (typeof isGeminiReady === 'function' && isGeminiReady()) {
    const aiResult = await askGeminiAssistant(text, imagePayload);
    if (aiResult) {
      const botText = typeof aiResult === 'string' ? aiResult : safeChatText(aiResult.text);
      const botEntry = { id: uid(), sender: 'bot', text: botText || 'İşlemi tamamladım! ✨' };
      if (typeof aiResult === 'object' && Array.isArray(aiResult.actionLogs) && aiResult.actionLogs.length > 0) {
        botEntry.actionLogs = aiResult.actionLogs;
      }
      if (typeof aiResult === 'object' && aiResult.generatedVisual) {
        botEntry.generatedVisual = aiResult.generatedVisual;
      }
      if (typeof aiResult === 'object' && aiResult.generatedMindMap) {
        botEntry.generatedMindMap = aiResult.generatedMindMap;
      }

      if (typeof aiResult === 'object' && aiResult.questionMeta) {
        botEntry.questionMeta = aiResult.questionMeta;
        botEntry.sourceImgId = userMsgId;
        botEntry.sourceImgThumb = imagePayload ? imagePayload.thumbDataUrl : '';
        botEntry.savedToMistakes = !!aiResult.autoSaved;
      }
      state.chatHistory.push(botEntry);
      if (state.chatHistory.length > 60) state.chatHistory = state.chatHistory.slice(-60);
      trimChatThumbnails();
      if (typeof addCompanionBondXp === 'function') addCompanionBondXp(2);
      if (typeof playCompanionMicroAnim === 'function') playCompanionMicroAnim('anim-nod', 800);
      if (state.companion) state.companion.lastInteractionAt = Date.now();
      saveState();
      syncActiveChatSession();
      renderChatMessages();
      return;
    }
  }
  // === [BITIS: GEMINI_BAGLANTI_NOKTASI] ===

  if (imagePayload) {
    state.chatHistory.push({
      id: uid(),
      sender: 'bot',
      text: '📷 Fotoğrafları görebilmem için Temalar & Ayarlar sekmesinden Gemini AI bağlantısını aktif etmen gerekiyor!'
    });
    saveState();
    syncActiveChatSession();
    renderChatMessages();
    return;
  }

  const reply = processBotMessage(text);
  state.chatHistory.push({ id: uid(), sender: 'bot', text: reply });
  if (state.chatHistory.length > 60) state.chatHistory = state.chatHistory.slice(-60);
  if (typeof addCompanionBondXp === 'function') addCompanionBondXp(1);
  if (typeof playCompanionMicroAnim === 'function') playCompanionMicroAnim('anim-nod', 750);
  saveState();
  syncActiveChatSession();
  renderChatMessages();
  if (typeof triggerCompanionTalking === 'function') triggerCompanionTalking(1300);
}
// === [BITIS: SOHBET_FOTOGRAF_VE_MESAJLAR] ===
// === [BASLA: SOHBET_GECMISI_SURUKLEME_VE_RP] ===
const CHAT_SIZE_KEY = 'yks_studyo_chat_size_v1';
const CHAT_POS_KEY = 'yks_studyo_chat_pos_v1';
const CHAT_SESSIONS_KEY = 'yks_studyo_chat_sessions_v1';

let chatSizeMode = localStorage.getItem(CHAT_SIZE_KEY) || 'normal';
let chatSessionsData = loadChatSessionsData();
let activeRpSession = getActiveChatSession()?.rp || null;

const RP_PRESETS = [
  {
    id: 'taxi_en',
    label: '🚕 Yurt Dışında Taksi (EN)',
    title: 'Londra\'da Taksi Çevirme',
    aiRole: 'Samimi Londralı taksi şoförü',
    userRole: 'Havaalanına gitmek isteyen yolcu',
    setting: 'Yağmurlu bir Londra akşamı, cadde kenarında taksi durduruyorsun.',
    language: 'İngilizce (gerektiğinde parantez içinde kısa Türkçe ipucu)'
  },
  {
    id: 'cafe_en',
    label: '☕ Kafede Sipariş (EN)',
    title: 'New York Kahve Dükkanı',
    aiRole: 'Güler yüzlü barista',
    userRole: 'Kahve ve tatlı sipariş eden müşteri',
    setting: 'Kalabalık ve sıcak bir kafe, sıra sana geldi.',
    language: 'İngilizce (doğal günlük diyalog)'
  },
  {
    id: 'airport_en',
    label: '✈️ Pasaport Kontrolü (EN)',
    title: 'Havalimanı Pasaport Kontrolü',
    aiRole: 'Resmi ama nazik pasaport polisi',
    userRole: 'Yurt dışına ilk kez gelen gezgin',
    setting: 'Havalimanı giriş gişesi, pasaportunu uzattın.',
    language: 'İngilizce'
  },
  {
    id: 'interview_en',
    label: '💼 İş / Üniversite Mülakatı',
    title: 'İngilizce Mülakat Pratiği',
    aiRole: 'Mülakat yapan uzman',
    userRole: 'Aday',
    setting: 'Modern bir görüşme odası.',
    language: 'İngilizce'
  },
  {
    id: 'fantasy_tavern',
    label: '🏰 Fantastik Han (TR)',
    title: 'Kızıl Ejder Hanı',
    aiRole: 'Gizemli görevler veren hancı / maceracı rehberi',
    userRole: 'Kayıp bir eseri arayan maceracı',
    setting: 'Şöminenin yandığı, yağmurlu bir ortaçağ fantastik hanı.',
    language: 'Türkçe (sinematik ve sürükleyici)'
  },
  {
    id: 'yks_oral',
    label: '🎓 YKS Sözlü Koçu',
    title: 'Hızlı YKS Sözlü Sınavı',
    aiRole: 'Zeki, esprili ve destekleyici sözlü sınav hocası',
    userRole: 'YKS öğrencisi',
    setting: 'Birebir hızlı soru-cevap etüdü.',
    language: 'Türkçe'
  }
];

function loadChatSessionsData() {
  try {
    const raw = localStorage.getItem(CHAT_SESSIONS_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && Array.isArray(p.sessions) && p.sessions.length > 0) return p;
    }
  } catch (e) {}
  const initId = 'chat_' + Date.now().toString(36);
  return {
    activeId: initId,
    sessions: [{
      id: initId,
      title: 'Ana Sohbet',
      updatedAt: Date.now(),
      rp: null,
      messages: Array.isArray(state.chatHistory) ? [...state.chatHistory] : []
    }]
  };
}

function saveChatSessionsData() {
  try {
    localStorage.setItem(CHAT_SESSIONS_KEY, JSON.stringify(chatSessionsData));
  } catch (e) {}
}

function getActiveChatSession() {
  if (!chatSessionsData || !Array.isArray(chatSessionsData.sessions)) return null;
  let cur = chatSessionsData.sessions.find(s => s.id === chatSessionsData.activeId);
  if (!cur) {
    cur = chatSessionsData.sessions[0];
    if (cur) chatSessionsData.activeId = cur.id;
  }
  return cur || null;
}

function syncActiveChatSession() {
  const cur = getActiveChatSession();
  if (!cur) return;
  cur.messages = Array.isArray(state.chatHistory) ? [...state.chatHistory] : [];
  cur.updatedAt = Date.now();
  cur.rp = activeRpSession || null;
  if ((!cur.title || cur.title === 'Yeni Sohbet' || cur.title === 'Ana Sohbet') && cur.messages.length > 0) {
    const firstUser = cur.messages.find(m => m.sender === 'user' && m.text);
    if (activeRpSession && activeRpSession.title) {
      cur.title = '🎭 ' + activeRpSession.title;
    } else if (firstUser) {
      cur.title = firstUser.text.slice(0, 34) + (firstUser.text.length > 34 ? '…' : '');
    }
  }
  saveChatSessionsData();
  if (document.getElementById('chatHistoryPanel')?.classList.contains('open')) {
    renderChatHistoryPanel();
  }
}

function toggleChatHistoryPanel(forceOpen = null) {
  const panel = document.getElementById('chatHistoryPanel');
  if (!panel) return;
  const next = forceOpen !== null ? forceOpen : !panel.classList.contains('open');
  panel.classList.toggle('open', next);
  if (next) {
    syncActiveChatSession();
    renderChatHistoryPanel();
    setTimeout(() => document.getElementById('chatHistorySearch')?.focus(), 60);
  }
}

function renderChatHistoryPanel() {
  const listEl = document.getElementById('chatHistoryList');
  if (!listEl) return;
  const q = trNorm(document.getElementById('chatHistorySearch')?.value || '');
  const sorted = [...(chatSessionsData.sessions || [])].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  const filtered = sorted.filter(s => {
    if (!q) return true;
    if (trNorm(s.title).includes(q)) return true;
    return (s.messages || []).some(m => trNorm(m.text).includes(q));
  });

  if (filtered.length === 0) {
    listEl.innerHTML = '<div style="text-align:center; padding:12px; font-size:12px; color:var(--text-muted);">Aramana uyan sohbet bulunamadı.</div>';
    return;
  }

  listEl.innerHTML = filtered.map(s => {
    const isAct = s.id === chatSessionsData.activeId;
    let snippet = '';
    if (q) {
      const hitMsg = (s.messages || []).find(m => trNorm(m.text).includes(q));
      if (hitMsg) snippet = hitMsg.text.slice(0, 56);
    } else {
      const lastMsg = (s.messages || [])[(s.messages || []).length - 1];
      snippet = lastMsg ? String(lastMsg.text || '').slice(0, 52) : 'Boş sohbet';
    }
    const msgCnt = (s.messages || []).length;
    return `
      <div class="chat-hist-item ${isAct ? 'active' : ''}" onclick="switchChatSession('${s.id}')">
        <div style="flex:1; min-width:0;">
          <div style="font-weight:800; font-size:12.5px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${s.rp ? '🎭 ' : '💬 '}${esc(s.title || 'Sohbet')}</div>
          <div style="font-size:11px; color:var(--text-muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${esc(snippet)} • ${msgCnt} mesaj</div>
        </div>
        <button type="button" class="btn btn-icon btn-danger" style="width:26px;height:26px;min-height:26px;" onclick="event.stopPropagation(); deleteChatSession('${s.id}')" title="Sohbeti sil">🗑️</button>
      </div>
    `;
  }).join('');
}

function startNewChatSession(initialTitle = 'Yeni Sohbet', rpObj = null) {
  syncActiveChatSession();
  const newId = 'chat_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 4);
  const sess = {
    id: newId,
    title: rpObj ? ('🎭 ' + (rpObj.title || 'Roleplay')) : initialTitle,
    updatedAt: Date.now(),
    rp: rpObj || null,
    messages: []
  };
  chatSessionsData.sessions.unshift(sess);
  chatSessionsData.activeId = newId;
  activeRpSession = rpObj || null;
  state.chatHistory = [];
  saveState();
  saveChatSessionsData();
  renderChatRpBanner();
  renderChatMessages();
  renderChatHistoryPanel();
  toggleChatHistoryPanel(false);
}

function switchChatSession(sessionId) {
  syncActiveChatSession();
  const target = (chatSessionsData.sessions || []).find(s => s.id === sessionId);
  if (!target) return;
  chatSessionsData.activeId = target.id;
  state.chatHistory = Array.isArray(target.messages) ? [...target.messages] : [];
  activeRpSession = target.rp || null;
  saveState();
  saveChatSessionsData();
  renderChatRpBanner();
  renderChatMessages();
  toggleChatHistoryPanel(false);
}

function deleteChatSession(sessionId) {
  const list = chatSessionsData.sessions || [];
  const target = list.find(s => s.id === sessionId);
  if (!target) return;
  if (!confirm(`"${target.title || 'Bu sohbet'}" kalıcı olarak silinsin mi?`)) return;

  chatSessionsData.sessions = list.filter(s => s.id !== sessionId);
  if (chatSessionsData.sessions.length === 0) {
    const freshId = 'chat_' + Date.now().toString(36);
    chatSessionsData.sessions.push({ id: freshId, title: 'Yeni Sohbet', updatedAt: Date.now(), rp: null, messages: [] });
    chatSessionsData.activeId = freshId;
    state.chatHistory = [];
    activeRpSession = null;
  } else if (chatSessionsData.activeId === sessionId) {
    const next = chatSessionsData.sessions[0];
    chatSessionsData.activeId = next.id;
    state.chatHistory = Array.isArray(next.messages) ? [...next.messages] : [];
    activeRpSession = next.rp || null;
  }
  saveState();
  saveChatSessionsData();
  renderChatRpBanner();
  renderChatMessages();
  renderChatHistoryPanel();
  showToast('Sohbet silindi 🗑️');
}

// =========================================================
// RP (ROLEPLAY) MODU MOTORU
// =========================================================
function renderChatRpBanner() {
  const banner = document.getElementById('chatRpBanner');
  const titleEl = document.getElementById('chatRpBannerTitle');
  if (!banner) return;
  if (activeRpSession && activeRpSession.title) {
    banner.classList.add('show');
    if (titleEl) titleEl.textContent = `RP: ${activeRpSession.title} (${activeRpSession.aiRole || 'Karakter'})`;
  } else {
    banner.classList.remove('show');
  }
}

const RP_CHAR_SUGGESTIONS = [
  { name: 'Reze (Chainsaw Man)', setting: 'Yağmurlu bir akşam, küçük bir kafede cam kenarında karşılaşıyoruz.' },
  { name: 'Asuka Langley (Evangelion)', setting: 'Tokyo-3 akşamında bir sokak kenarı kafesinde sohbet ediyoruz.' },
  { name: 'Kana Arima (Oshi no Ko)', setting: 'Tiyatro provası sonrası kuliste soluklanıyoruz.' },
  { name: 'Rei Ayanami (Evangelion)', setting: 'Sessiz bir tren istasyonunda gece trenini bekliyoruz.' },
  { name: 'Gojo Satoru (Jujutsu Kaisen)', setting: 'Tokyo sokaklarında tatlıcı ararken muhabbet ediyoruz.' },
  { name: 'Sherlock Holmes', setting: '221B Baker Street, şömine başında gizemli bir vakayı çözüyoruz.' }
];

function isDescriptionsEnabled() {
  return !state?.companion || state.companion.useActionEmotes !== false;
}

function syncDescriptionsToggleUI() {
  const on = isDescriptionsEnabled();
  const chatBtn = document.getElementById('chatDescToggleBtn');
  if (chatBtn) {
    chatBtn.classList.toggle('active', on);
    chatBtn.textContent = on ? '📖 Betimleme: Açık' : '📖 Betimleme: Kapalı';
    chatBtn.title = on ? 'Betimleme & jest anlatımı açık (kapatmak için tıkla)' : 'Sadece saf konuşma (betimlemeyi açmak için tıkla)';
  }
  const rpBtn = document.getElementById('rpDescToggleBtn');
  if (rpBtn) {
    rpBtn.classList.toggle('active', on);
    rpBtn.textContent = on ? '📖 Betimleme: Açık' : '📖 Betimleme: Kapalı';
  }
  const studioChk = document.getElementById('compActionEmotesToggle');
  if (studioChk) studioChk.checked = on;
}

function setDescriptionsMode(enabled, silent = false) {
  if (!state?.companion) return;
  state.companion.useActionEmotes = !!enabled;
  saveState();
  syncDescriptionsToggleUI();
  if (!silent) {
    showToast(enabled ? '📖 Betimleme & jest anlatımı açıldı.' : '💬 Betimleme kapatıldı — sadece saf konuşma!');
  }
}

function toggleDescriptionsMode() {
  setDescriptionsMode(!isDescriptionsEnabled());
}

function openRpSetupModal() {
  const presetsEl = document.getElementById('rpPresetBtns');
  if (presetsEl) {
    presetsEl.innerHTML = RP_PRESETS.map(p =>
      `<button type="button" class="pill-opt" onclick="applyRpPreset('${p.id}')">${p.label}</button>`
    ).join('');
  }
  const charRow = document.getElementById('rpCharQuickChips');
  if (charRow) {
    charRow.innerHTML = RP_CHAR_SUGGESTIONS.map((c, i) =>
      `<button type="button" class="pill-opt" onclick="pickRpCharSuggestion(${i})">✨ ${esc(c.name)}</button>`
    ).join('');
  }
  if (activeRpSession) {
    document.getElementById('rpTitleInput').value = activeRpSession.title || '';
    document.getElementById('rpAiRoleInput').value = activeRpSession.aiRole || '';
    document.getElementById('rpUserRoleInput').value = activeRpSession.userRole || 'Kendim';
    document.getElementById('rpSettingInput').value = activeRpSession.setting || '';
    document.getElementById('rpLangInput').value = activeRpSession.language || 'Türkçe';
  }
  syncDescriptionsToggleUI();
  openModal('rpSetupModal');
}

function pickRpCharSuggestion(idx) {
  const c = RP_CHAR_SUGGESTIONS[idx];
  if (!c) return;
  const qInp = document.getElementById('rpCharQuickInput');
  if (qInp) qInp.value = c.name;
  document.getElementById('rpTitleInput').value = `${c.name} ile RP`;
  document.getElementById('rpAiRoleInput').value = c.name;
  document.getElementById('rpSettingInput').value = c.setting;
}

function startQuickCharacterRp() {
  const charName = document.getElementById('rpCharQuickInput')?.value.trim();
  if (!charName) {
    showToast('Önce RP yapmak istediğin karakterin adını yaz (ör. Reze, Asuka, Sherlock Holmes).');
    return;
  }
  const customSetting = document.getElementById('rpSettingInput')?.value.trim() || `${charName} ile doğal ve sürükleyici bir karşılaşma`;
  const lang = document.getElementById('rpLangInput')?.value.trim() || 'Türkçe';

  const rp = {
    title: `${charName} RP`,
    characterName: charName,
    aiRole: charName,
    userRole: document.getElementById('rpUserRoleInput')?.value.trim() || 'Kendim',
    setting: customSetting,
    language: lang,
    rules: `${charName} karakterinin orijinal kişiliği, konuşma üslubu, dünya görüşü ve ikonik tavırlarına %100 sadık kal!`
  };
  closeModal('rpSetupModal');
  toggleChat(true);
  startRpMode(rp, true);
  const startPrompt = isDescriptionsEnabled()
    ? `🎭 Şimdi tamamen "${charName}" karakterine bürün! Sahneyi kısa ve atmosferik şekilde kurup ${charName} olarak ilk repliğini söyle.`
    : `🎭 Şimdi tamamen "${charName}" karakterine bürün ve betimleme/aksiyon yazmadan doğrudan ${charName} olarak ilk konuşma cümleni söyle.`;
  sendQuickChat(startPrompt);
}

async function aiFillCharacterRp() {
  const charName = document.getElementById('rpCharQuickInput')?.value.trim() || document.getElementById('rpAiRoleInput')?.value.trim();
  if (!charName) {
    showToast('Önce yukarıya bir karakter adı yaz!');
    return;
  }
  if (typeof geminiGenerateJsonWithFallback !== 'function') {
    pickRpCharSuggestion(0);
    return;
  }
  showToast(`🤖 "${charName}" için RP profili hazırlanıyor...`);
  try {
    const res = await geminiGenerateJsonWithFallback([{
      text: `"${charName}" karakteriyle sürükleyici bir Roleplay senaryosu oluştur.
SADECE geçerli JSON döndür:
{"title":"Kısa RP Başlığı","aiRole":"Karakterin adı ve kısa kimliği","setting":"Atmosferik 1-2 cümlelik ortam","rules":"Bu karakterin konuşma tarzı, karakteristik tavırları ve ipuçları"}`
    }], { temperature: 0.7 });
    let txt = String(res.text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
    const fb = txt.indexOf('{'); const lb = txt.lastIndexOf('}');
    if (fb !== -1 && lb > fb) txt = txt.slice(fb, lb + 1);
    const p = JSON.parse(txt);
    document.getElementById('rpTitleInput').value = p.title || `${charName} RP`;
    document.getElementById('rpAiRoleInput').value = p.aiRole || charName;
    document.getElementById('rpSettingInput').value = p.setting || '';
    showToast(`✨ "${charName}" RP profili dolduruldu! Başlatabilirsin.`);
  } catch (err) {
    document.getElementById('rpTitleInput').value = `${charName} RP`;
    document.getElementById('rpAiRoleInput').value = charName;
    showToast('Manuel alanlar karakter adına göre dolduruldu!');
  }
}

function applyRpPreset(presetId) {
  const p = RP_PRESETS.find(x => x.id === presetId);
  if (!p) return;
  document.getElementById('rpTitleInput').value = p.title;
  document.getElementById('rpAiRoleInput').value = p.aiRole;
  document.getElementById('rpUserRoleInput').value = p.userRole;
  document.getElementById('rpSettingInput').value = p.setting;
  document.getElementById('rpLangInput').value = p.language;
}

function startRpMode(rpConfig, openFreshSession = false) {
  activeRpSession = {
    title: String(rpConfig.title || (rpConfig.characterName ? `${rpConfig.characterName} RP` : 'Roleplay')).trim(),
    characterName: String(rpConfig.characterName || '').trim(),
    aiRole: String(rpConfig.aiRole || rpConfig.characterName || 'Karakter').trim(),
    userRole: String(rpConfig.userRole || 'Kendim').trim(),
    setting: String(rpConfig.setting || '').trim(),
    language: String(rpConfig.language || 'Türkçe').trim(),
    rules: String(rpConfig.rules || '').trim()
  };
  if (openFreshSession) {
    startNewChatSession('🎭 ' + activeRpSession.title, activeRpSession);
  } else {
    syncActiveChatSession();
    renderChatRpBanner();
  }
  if (typeof setCompanionMood === 'function') setCompanionMood('excited', 3000);
  showToast(`🎭 RP Modu başladı: ${activeRpSession.title}`);
}

function stopRpMode() {
  activeRpSession = null;
  syncActiveChatSession();
  renderChatRpBanner();
  showToast('RP Modu kapatıldı, normal sohbete dönüldü.');
}

function startCustomRpForm(e) {
  e.preventDefault();
  const rp = {
    title: document.getElementById('rpTitleInput').value.trim(),
    characterName: document.getElementById('rpCharQuickInput')?.value.trim() || '',
    aiRole: document.getElementById('rpAiRoleInput').value.trim(),
    userRole: document.getElementById('rpUserRoleInput').value.trim() || 'Kendim',
    setting: document.getElementById('rpSettingInput').value.trim(),
    language: document.getElementById('rpLangInput').value.trim() || 'Türkçe'
  };
  if (!rp.title || !rp.aiRole) return;
  closeModal('rpSetupModal');
  toggleChat(true);
  startRpMode(rp, true);
  const startPrompt = isDescriptionsEnabled()
    ? `🎭 "${rp.title}" senaryosunu başlat! Sahneyi kısa ve atmosferik kurup ${rp.aiRole} rolünde ilk repliğini söyle.`
    : `🎭 "${rp.title}" senaryosunu başlat! Hiç betimleme/aksiyon yazmadan doğrudan ${rp.aiRole} rolünde ilk konuşma repliğini söyle.`;
  sendQuickChat(startPrompt);
}

function getActiveRpPromptBlock() {
  if (!activeRpSession || !activeRpSession.title) return '';
  const charLine = activeRpSession.characterName
    ? `- Canlandırdığın Karakter: ${activeRpSession.characterName} (Bu karakterin bilinen orijinal kişiliği, konuşma üslubu ve dünya görüşüne %100 sadık kal!)`
    : '';
  const descRule = isDescriptionsEnabled()
    ? '2) *İtalik yıldızlar* YALNIZCA sessiz fiziksel eylem ve kısa sahne betimlemesi için kullanılır (ör. *yağmurlu camdan dışarı bakıp kapıyı açar*). KONUŞMA REPLİKLERİNİ ASLA *yıldız* içine alma — replikler düz, doğal konuşma metni olsun!'
    : '2) BETİMLEME KAPALI — KESİN KURAL: ASLA betimleme, sahne/mekan tasviri, fiziksel hareket anlatımı veya *yıldız* / (parantez) içi aksiyon YAZMA! Sadece karakterin doğrudan ağzından çıkan saf konuşma cümlelerini yaz!';
  return `🎭 AKTİF ROLEPLAY (RP) MODU — MUTLAK SINEMATİK KURAL SETİ!
- Senaryo: ${activeRpSession.title}
${charLine}
- Senin Rolün: ${activeRpSession.aiRole}
- Kullanıcının Rolü: ${activeRpSession.userRole || 'Kullanıcı'}
- Sahne & Ortam: ${activeRpSession.setting || 'Doğal ve sürükleyici ortam'}
- Konuşma Dili: ${activeRpSession.language || 'Türkçe'}
${activeRpSession.rules ? '- Ek Kurallar: ' + activeRpSession.rules : ''}
KESİN RP KALİTE KURALLARI (BUNLARI ASLA İHLAL ETME):
1) ASLA dördüncü duvarı kırma! "Oooo rol yapma mı bayılırım!", "Hemen başlıyoruz!", "Direksiyona geçtim!" gibi meta giriş cümleleri KESİNLİKLE YAZMA. Doğrudan karakterin içinden başla!
${descRule}
3) RP içinde ASLA emoji kullanma (😎🚕💨 yasak!) — doğal ve gerçekçi yaz.
4) Yabancı dil RP'sinde (ör. İngilizce) cümle ortasına parantez içinde Türkçe çeviri veya iki dili çorba yapan karışık cümleler YAZMA! Saf, doğal, akıcı hedef dilde konuş.
5) Cevabın görünen metnine ASLA {"type":...} gibi JSON yazma; aksiyonlar yalnızca en sondaki gizli [[CMD:...]] etiketine yazılır.
6) Kullanıcı RP'yi bitirmek isterse [[CMD:{"mood":"normal","actions":[{"type":"rp_stop"}]}]] kullan.`;
}

function syncVisualTokenStatusUI() {
  const tokInp = document.getElementById('visGenTokenInput');
  const badge = document.getElementById('visGenTokenBadge');
  const saved = typeof getSavedVisualToken === 'function' ? getSavedVisualToken() : '';
  if (tokInp) tokInp.value = saved;
  if (badge) {
    if (!saved) {
      badge.textContent = '🌐 Ücretsiz Açık FLUX + Gemini Oto-Keşif';
      badge.style.color = 'var(--text-muted)';
    } else if (saved.startsWith('hf_')) {
      badge.textContent = '✅ Hugging Face FLUX Token Kayıtlı';
      badge.style.color = 'var(--success)';
    } else {
      badge.textContent = '✅ Pollinations API Token Kayıtlı';
      badge.style.color = 'var(--success)';
    }
  }
}

function saveVisualGenTokenFromInput() {
  const inp = document.getElementById('visGenTokenInput');
  if (!inp || typeof saveVisualToken !== 'function') return;
  const saved = saveVisualToken(inp.value);
  syncVisualTokenStatusUI();
  showToast(saved ? '🔑 Görsel token yerel olarak kaydedildi!' : 'Token temizlendi.');
}

function openVisualGenTokenSetup() {
  promptQuickChatImageGen();
  const det = document.getElementById('visGenTokenDetails');
  if (det) det.open = true;
  setTimeout(() => document.getElementById('visGenTokenInput')?.focus(), 100);
}

function promptQuickChatImageGen() {
  const inp = document.getElementById('visGenPromptInput');
  if (inp) inp.value = '';
  syncVisualTokenStatusUI();
  openModal('visualGenModal');
  setTimeout(() => inp && inp.focus(), 80);
}

async function retryVisualAsSvgDiagram(promptTxt) {
  const p = String(promptTxt || '').trim();
  if (!p) return;
  try {
    showToast('📐 SVG eğitim şeması çiziliyor...');
    const vis = await generateVisualWithGemini(p, { title: p.slice(0, 44), style: 'diagram' });
    state.chatHistory.push({ id: uid(), sender: 'bot', text: 'SVG eğitim şeman hazır! 📐✨', generatedVisual: vis });
    if (state.chatHistory.length > 60) state.chatHistory = state.chatHistory.slice(-60);
    saveState();
    syncActiveChatSession();
    renderChatMessages();
  } catch (err) {
    showToast('SVG şeması oluşturulamadı: ' + (err.message || err));
  }
}

function setVisGenStyle(styleVal) {
  document.querySelectorAll('#visGenStylePills .pill-opt').forEach(b => b.classList.toggle('active', b.dataset.vstyle === styleVal));
  const hid = document.getElementById('visGenStyleVal');
  if (hid) hid.value = styleVal;
}

function setVisGenRatio(ratioVal) {
  document.querySelectorAll('#visGenRatioPills .pill-opt').forEach(b => b.classList.toggle('active', b.dataset.vratio === ratioVal));
  const hid = document.getElementById('visGenRatioVal');
  if (hid) hid.value = ratioVal;
}

async function submitVisualGenModal(e) {
  if (e) e.preventDefault();
  const promptTxt = document.getElementById('visGenPromptInput')?.value.trim();
  const style = document.getElementById('visGenStyleVal')?.value || 'anime';
  const aspectRatio = document.getElementById('visGenRatioVal')?.value || '1:1';
  if (!promptTxt) return;

  const tokInp = document.getElementById('visGenTokenInput');
  if (tokInp && typeof saveVisualToken === 'function') saveVisualToken(tokInp.value);

  const btn = document.getElementById('visGenSubmitBtn');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ HD Görsel çiziliyor...'; }

  let loadingEl = null;
  try {
    closeModal('visualGenModal');
    toggleChat(true);
    state.chatHistory.push({ id: uid(), sender: 'user', text: `🎨 Görsel isteği: ${promptTxt}` });
    renderChatMessages();

    const msgBox = document.getElementById('chatMessages');
    if (msgBox) {
      loadingEl = document.createElement('div');
      loadingEl.className = 'msg msg-bot';
      loadingEl.innerHTML = `<div class="typing-dots"><span></span><span></span><span></span></div><span style="font-size:12px; color:var(--text-muted); margin-left:8px;">🎨 HD görsel hazırlanıyor...</span>`;
      msgBox.appendChild(loadingEl);
      msgBox.scrollTop = msgBox.scrollHeight;
    }

    const vis = await generateVisualWithGemini(promptTxt, { title: promptTxt.slice(0, 44), style, aspectRatio });
    if (loadingEl && loadingEl.parentNode) loadingEl.parentNode.removeChild(loadingEl);
    loadingEl = null;

    state.chatHistory.push({
      id: uid(),
      sender: 'bot',
      text: `İstediğin görseli hazırladım! ✨`,
      generatedVisual: vis
    });
    if (state.chatHistory.length > 60) state.chatHistory = state.chatHistory.slice(-60);
    saveState();
    syncActiveChatSession();
    renderChatMessages();
    if (typeof reactCompanion === 'function') reactCompanion('happy', 'Görselin hazır! Üstüne tıklayıp büyütebilir veya indirebilirsin 🎨✨');
  } catch (err) {
    if (loadingEl && loadingEl.parentNode) loadingEl.parentNode.removeChild(loadingEl);
    state.chatHistory.push({
      id: uid(),
      sender: 'bot',
      text: `⚠️ Görsel oluşturulamadı: ${err.message || err}\nİstersen ücretsiz bir Hugging Face / Pollinations token ekleyebilir veya bunu SVG eğitim şeması olarak çizdirebilirsin.`,
      visualErrorPrompt: promptTxt
    });
    saveState();
    syncActiveChatSession();
    renderChatMessages();
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '✨ Oluştur & Gönder'; }
  }
}

// =========================================================
// SOHBET BOYUTLANDIRMA & SÜRÜKLEME (MOUSE + TOUCH)
// =========================================================
function applyChatPos() {
  const drawer = document.getElementById('chatDrawer');
  if (!drawer) return;
  if (chatSizeMode === 'full') {
    drawer.style.left = '';
    drawer.style.top = '';
    drawer.style.right = '';
    drawer.style.bottom = '';
    return;
  }
  try {
    const raw = localStorage.getItem(CHAT_POS_KEY);
    if (!raw) return;
    const p = JSON.parse(raw);
    if (typeof p.x === 'number' && typeof p.y === 'number') {
      const maxX = Math.max(8, window.innerWidth - (drawer.offsetWidth || 380) - 8);
      const maxY = Math.max(8, window.innerHeight - (drawer.offsetHeight || 480) - 8);
      drawer.style.left = Math.max(8, Math.min(maxX, p.x)) + 'px';
      drawer.style.top = Math.max(8, Math.min(maxY, p.y)) + 'px';
      drawer.style.right = 'auto';
      drawer.style.bottom = 'auto';
    }
  } catch (e) {}
}

function applyChatSizeMode() {
  const drawer = document.getElementById('chatDrawer');
  const btn = document.getElementById('chatSizeBtn');
  if (!drawer) return;

  drawer.style.width = '';
  drawer.style.height = '';
  drawer.classList.toggle('size-large', chatSizeMode === 'large');
  drawer.classList.toggle('size-full', chatSizeMode === 'full');
  applyChatPos();

  if (btn) {
    btn.textContent = chatSizeMode === 'full' ? '🗗' : (chatSizeMode === 'large' ? '⛶' : '⤢');
    btn.title = chatSizeMode === 'full'
      ? 'Normal boyuta dön'
      : (chatSizeMode === 'large' ? 'Tam ekran yap' : 'Genişlet');
  }
}

function cycleChatSize() {
  const order = ['normal', 'large', 'full'];
  const idx = order.indexOf(chatSizeMode);
  chatSizeMode = order[(idx + 1) % order.length];
  try { localStorage.setItem(CHAT_SIZE_KEY, chatSizeMode); } catch (e) {}
  applyChatSizeMode();
}

function initChatDrag() {
  const header = document.getElementById('chatDragHeader');
  const drawer = document.getElementById('chatDrawer');
  if (!header || !drawer || header.dataset.dragBound) return;
  header.dataset.dragBound = '1';

  let dragging = false, startX = 0, startY = 0, origL = 0, origT = 0, pid = null;

  header.addEventListener('pointerdown', e => {
    if (chatSizeMode === 'full') return;
    if (e.target.closest('button, input, select')) return;
    pid = e.pointerId;
    dragging = true;
    const rect = drawer.getBoundingClientRect();
    startX = e.clientX;
    startY = e.clientY;
    origL = rect.left;
    origT = rect.top;
    drawer.classList.add('is-dragging-chat');
    try { header.setPointerCapture(e.pointerId); } catch (err) {}
  });

  header.addEventListener('pointermove', e => {
    if (!dragging || e.pointerId !== pid) return;
    e.preventDefault();
    const maxX = Math.max(8, window.innerWidth - drawer.offsetWidth - 8);
    const maxY = Math.max(8, window.innerHeight - drawer.offsetHeight - 8);
    const nx = Math.max(8, Math.min(maxX, origL + (e.clientX - startX)));
    const ny = Math.max(8, Math.min(maxY, origT + (e.clientY - startY)));
    drawer.style.left = nx + 'px';
    drawer.style.top = ny + 'px';
    drawer.style.right = 'auto';
    drawer.style.bottom = 'auto';
  });

  const endChatDrag = e => {
    if (!dragging || e.pointerId !== pid) return;
    dragging = false;
    pid = null;
    drawer.classList.remove('is-dragging-chat');
    const rect = drawer.getBoundingClientRect();
    try { localStorage.setItem(CHAT_POS_KEY, JSON.stringify({ x: Math.round(rect.left), y: Math.round(rect.top) })); } catch (err) {}
  };
  header.addEventListener('pointerup', endChatDrag);
  header.addEventListener('pointercancel', endChatDrag);
  window.addEventListener('resize', () => applyChatPos());
}

function initChatResizeHandle() {
  applyChatSizeMode();
  initChatDrag();
  renderChatRpBanner();
  const handle = document.getElementById('chatResizeHandle');
  const drawer = document.getElementById('chatDrawer');
  if (!handle || !drawer || handle.dataset.bound) return;
  handle.dataset.bound = '1';

  let startX = 0, startY = 0, startW = 0, startH = 0, dragging = false;

  handle.addEventListener('pointerdown', e => {
    if (chatSizeMode === 'full') return;
    e.preventDefault();
    dragging = true;
    const rect = drawer.getBoundingClientRect();
    startX = e.clientX;
    startY = e.clientY;
    startW = rect.width;
    startH = rect.height;
    drawer.classList.add('is-resizing');
    try { handle.setPointerCapture(e.pointerId); } catch (err) {}
  });

  handle.addEventListener('pointermove', e => {
    if (!dragging) return;
    e.preventDefault();
    const dx = startX - e.clientX;
    const dy = startY - e.clientY;
    const maxW = window.innerWidth - 32;
    const maxH = window.innerHeight - 32;
    drawer.style.width = `${Math.round(Math.max(310, Math.min(maxW, startW + dx)))}px`;
    drawer.style.height = `${Math.round(Math.max(360, Math.min(maxH, startH + dy)))}px`;
  });

  const stopDrag = () => {
    if (!dragging) return;
    dragging = false;
    drawer.classList.remove('is-resizing');
  };
  handle.addEventListener('pointerup', stopDrag);
  handle.addEventListener('pointercancel', stopDrag);
}

function previewPendingChatImage() {
  if (!pendingChatImage || !pendingChatImage.fullDataUrl) return;
  const win = window.open('', '_blank');
  if (win) {
    win.document.write(`<!DOCTYPE html><html><head><title>Fotoğraf Önizleme</title></head><body style="margin:0;background:#111;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:12px;"><img src="${pendingChatImage.fullDataUrl}" style="max-width:100%;max-height:96vh;border-radius:10px;"></body></html>`);
    win.document.close();
  }
}

initChatResizeHandle();
syncDescriptionsToggleUI();
// === [BITIS: SOHBET_GECMISI_SURUKLEME_VE_RP] ===
