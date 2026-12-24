const DB = 'academy-v46-content';
const FIELDS = 'id,title,payload';
const PAGE_SIZE = 24;

function bankCache() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('banks');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function bankTransaction(cache, mode, action) {
  return new Promise((resolve, reject) => {
    const tx = cache.transaction('banks', mode);
    const request = action(tx.objectStore('banks'));
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

function chapterName(value = '') {
  return String(value).replace(/^Chapter\s+\d+\s*[—–:-]\s*/i, '').trim();
}

function adaptQuestion(row) {
  const p = row.payload ?? {};
  const options = ['A', 'B', 'C', 'D'].map(letter => String(p.options?.[letter] ?? p['option_' + letter.toLowerCase()] ?? ''));
  const answer = String(p.correct || p.correct_answer || '').trim();
  const correct = ['A', 'B', 'C', 'D'].indexOf(answer.toUpperCase());
  const written = /essay|written/i.test(p.question_type ?? '') || correct < 0 || !options[correct];
  const chapter = chapterName(p.chapter);
  return {
    id: row.id,
    published: true,
    chapter,
    topic: String(p.lesson || p.topic || '').replace(/^Lesson\s+\d+\s*[—–:-]\s*/i, ''),
    stem: row.title,
    o0: options[0], o1: options[1], o2: options[2], o3: options[3],
    correct: written ? null : correct,
    written,
    sourceAnswer: answer,
    explanation: p.explanation || p.text || '',
    objective: p.objective || '',
    difficulty: p.difficulty || 'Unspecified',
    year: String(p.exam_year || ''),
    number: String(p.question_number || ''),
    original: p.original_text || '',
    reference: [p.source, !p.source && p.source_file, p.source_page && ('p. ' + p.source_page)].filter(Boolean).join(' · '),
    images: Array.isArray(p.images) ? p.images.filter(item => item && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(item.src)) : []
  };
}

async function obtainQuestions(db) {
  const select = (count) => db.from('academy_questions').select(FIELDS, count ? {count: 'exact'} : {})
    .eq('status', 'published').order('id');
  const first = await select(true).range(0, PAGE_SIZE - 1);
  if (first.error) throw first.error;
  const rows = [...first.data];
  for (let i = PAGE_SIZE; i < first.count; i += 4 * PAGE_SIZE) {
    const starts = Array.from({length: 4}, (_, batch) => i + batch * PAGE_SIZE).filter(start => start < first.count);
    const results = await Promise.all(starts.map(start => select(false).range(start, start + PAGE_SIZE - 1)));
    for (const result of results) {
      if (result.error) throw result.error;
      rows.push(...result.data);
    }
  }
  if (new Set(rows.map(row => row.id)).size !== first.count) throw Error('The bank changed while loading. Reopen or reconnect to retry.');
  const collator = new Intl.Collator('en', {numeric: true});
  return rows.map(adaptQuestion).sort((a, b) => collator.compare(a.chapter, b.chapter) ||
    collator.compare(a.topic, b.topic) || collator.compare(a.number, b.number) || collator.compare(a.id, b.id));
}

async function openBank(uid, db) {
  let cache;
  let initial = [];
  try {
    cache = await bankCache();
    initial = (await bankTransaction(cache, 'readonly', store => store.get(uid))) ?? [];
  } catch {}
  let notify = () => {};
  let loading;
  let refreshed = false;
  return {
    initial,
    onStatus(fn) { notify = fn; },
    refresh() {
      if (!navigator.onLine) return Promise.resolve();
      if (loading) return loading;
      loading = (async () => {
        if (!refreshed) notify(initial.length ? 'Updating the published bank…' : 'Downloading the published bank…');
        const questions = await obtainQuestions(db);
        let cached = false;
        try {
          if (cache) {
            await bankTransaction(cache, 'readwrite', store => store.put(questions, uid));
            cached = true;
          }
        } catch {}
        window.Academy.setQuestions(questions);
        refreshed = true;
        notify(questions.length + ' published questions · ' + (cached ? 'available offline' : 'offline cache unavailable'));
      })().finally(() => { loading = null; });
      return loading;
    }
  };
}

export {openBank, adaptQuestion};
