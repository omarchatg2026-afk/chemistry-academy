
'use strict';
/* Notes studio: original photos + independent OCR and editable transcription. */
const notesDBName='chemistry-academy-notes-v1:'+window.Academy.user.id;
let notesDB=null,notesRows=[],notesReady=false,notesError='',notesCurrent='',notesFilter='',notesSearch='',notesMode='both',notesStatus='Opening local storage…',notesWriting=Promise.resolve(),notesOCRBusy=false,notesDirty=0;
function notesOpenDB(){return new Promise((resolve,reject)=>{let r=indexedDB.open(notesDBName,1);r.onupgradeneeded=()=>{r.result.createObjectStore('notes',{keyPath:'id'});r.result.createObjectStore('meta')};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Close other academy tabs and reopen.'))})}
function notesTx(store,mode,fn){return new Promise((resolve,reject)=>{let tx=notesDB.transaction(store,mode),result;try{result=fn(tx.objectStore(store))}catch(e){reject(e);return}tx.oncomplete=()=>resolve(result?.result);tx.onabort=tx.onerror=()=>reject(tx.error||Error('Local storage transaction failed'))})}
function notesMsg(msg){notesStatus=msg;let el=$('#notes-status');if(el)el.textContent=msg}
function notesQueue(fn){let p=notesWriting.catch(()=>{}).then(fn);notesWriting=p;return p}
function notesPut(n){let copy=JSON.parse(JSON.stringify(n));notesDirty++;notesMsg('Saving on device…');return notesQueue(async()=>{try{await notesTx('notes','readwrite',s=>s.put(copy));notesMsg('Saved on this device');cloudChanged();return true}catch(e){notesMsg('NOT SAVED: '+e.message+' — export a backup before closing.');return false}})}
function notesFind(){return notesRows.find(n=>n.id===notesCurrent&&!n.deleted)}
function notesLessons(ch){return [...new Set(d.lessons.filter(l=>l.chapter===ch).map(l=>l.title).filter(Boolean))]}
function notesNew(ch='',lesson='',questionId=''){if(!notesReady){alert('Notes storage is unavailable.');return}let n={id:cryptoId(),title:'Untitled note',chapter:chapters.includes(ch)?ch:chapters[0],lesson,questionId,text:'',photos:[],tags:'',favorite:false,versions:[],created:new Date().toISOString(),updated:new Date().toISOString()};notesRows.push(n);notesCurrent=n.id;notesMode='both';notesPut(n);navigate('Notes')}
function notesEdit(field,value){let n=notesFind();if(!n)return;n[field]=value;n.updated=new Date().toISOString();notesPut(n)}
function notesChapter(value){let n=notesFind();if(!n)return;n.chapter=value;n.lesson='';n.updated=new Date().toISOString();notesPut(n);render()}
function notesFromLesson(){let l=d.lessons[openLesson];if(l)notesNew(l.chapter,l.title)}
function notesFromQuestion(i){let q=d.questions[i];if(!q)return;let l=d.lessons.find(x=>x.chapter===q.chapter&&x.topic===q.topic);notesNew(q.chapter,l?.title||q.topic||'',qid(q))}
function notesFileData(f){return new Promise((resolve,reject)=>{let r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(f)})}
function notesPhotoOK(p){return typeof p?.original==='string'&&/^data:image\/(?:jpeg|png|webp|gif|bmp);base64,[A-Za-z0-9+/=]+$/.test(p.original)}
async function notesAddPhotos(input){let n=notesFind();if(!n)return;let files=[...input.files];input.value='';for(let f of files){try{if(!['image/jpeg','image/png','image/webp','image/gif','image/bmp'].includes(f.type)||f.size>12*1024*1024)throw Error('Use JPEG, PNG, WebP, GIF or BMP up to 12 MB per photo.');let original=await notesFileData(f);let p={id:cryptoId(),name:f.name,original,ocr:'',text:'',created:new Date().toISOString()};if(!notesPhotoOK(p))throw Error('Invalid image');n.photos.push(p);n.updated=new Date().toISOString();await notesPut(n)}catch(e){notesMsg(e.message)}}if(page==='Notes'&&notesCurrent===n.id)render()}
function notesPhotoEdit(id,value){let n=notesFind(),p=n?.photos.find(p=>p.id===id);if(!p)return;p.text=value;n.updated=new Date().toISOString();notesPut(n)}
function notesSnapshotVersion(){let n=notesFind();if(!n)return;n.versions??=[];n.versions.push({date:new Date().toISOString(),title:n.title,text:n.text,transcripts:n.photos.map(p=>({id:p.id,text:p.text}))});notesPut(n);render()}
function notesRestoreVersion(i){let n=notesFind(),v=n?.versions[i];if(!v||!confirm('Restore this text version? Current text will be kept as a new version.'))return;n.versions.push({date:new Date().toISOString(),title:n.title,text:n.text,transcripts:n.photos.map(p=>({id:p.id,text:p.text}))});n.title=v.title;n.text=v.text;for(let p of n.photos){let t=v.transcripts.find(t=>t.id===p.id);if(t)p.text=t.text}n.updated=new Date().toISOString();notesPut(n);render()}
let notesOCRScript;
function notesLoadOCR(){if(window.Tesseract)return Promise.resolve();if(!notesOCRScript)notesOCRScript=new Promise((res,rej)=>{let s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js';s.onload=res;s.onerror=()=>{notesOCRScript=null;rej(Error('OCR engine unavailable. Connect to the internet to initialize.'))};document.head.append(s)});return notesOCRScript}
async function notesTranscribe(id){let n=notesFind(),p=n?.photos.find(p=>p.id===id);if(!p||notesOCRBusy)return;let worker;notesOCRBusy=true;notesMsg('Loading OCR engine…');try{await notesLoadOCR();worker=await Tesseract.createWorker('eng+ara',1,{logger:m=>{if(m.status==='recognizing text')notesMsg('Transcribing '+Math.round((m.progress||0)*100)+'%')}});let out=await worker.recognize(p.original);let text=String(out.data.text||'');if(!text.trim())throw Error('No readable text detected. Original photo is safe.');if(p.ocr){(p.ocrHistory??=[]).push({date:new Date().toISOString(),text:p.ocr})}p.ocr=text;if(!p.text.trim())p.text=text;n.updated=new Date().toISOString();await notesPut(n);notesMsg('Transcription saved. Check chemistry symbols and handwriting.');}catch(e){notesMsg('OCR: '+e.message+' Original photo retained.')}finally{if(worker)await worker.terminate().catch(()=>{});notesOCRBusy=false;if(page==='Notes'&&notesCurrent===n.id)render()}}
function notesDelete(){let n=notesFind();if(n&&confirm('Move this note to trash? You can restore it.')){n.deleted=true;n.updated=new Date().toISOString();notesPut(n);notesCurrent='';render()}}
function notesUntrash(id){let n=notesRows.find(n=>n.id===id);if(n){n.deleted=false;notesPut(n);notesCurrent=id;render()}}
function notesFlash(){let n=notesFind();if(!n)return;let back=[n.text,...n.photos.map(p=>p.text)].filter(Boolean).join('\n\n');if(!back.trim()){alert('Add text or transcribe a photo first.');return}let card=d.cards.find(c=>c.noteId===n.id);if(card){alert('A flashcard for this note already exists. Edit it separately.');return}d.cards.push({noteId:n.id,front:n.title,back,due:0,interval:0});save();notesMsg('Flashcard created.')}
function notesInsert(symbol){let el=$('#note-main-text'),n=notesFind();if(!el||!n)return;let a=el.selectionStart,b=el.selectionEnd;el.setRangeText(symbol,a,b,'end');notesEdit('text',el.value);el.focus()}
function notesDownload(data,name,type){let blob=new Blob([data],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function notesPrint(){window.print()}
function notesPhotoHTML(p,n){let id=esc(p.id);return '<article class="note-photo"><div class="section-head"><h3>'+esc(p.name||'Original photo')+'</h3><button class="secondary" onclick="notesTranscribe(\''+id+'\')" '+(notesOCRBusy?'disabled':'')+'>Transcribe image</button></div><div class="note-split '+(notesMode==='both'?'both':'')+'">'+(notesMode!=='text'&&notesPhotoOK(p)?'<div><small>Original image · unchanged</small><a href="'+esc(p.original)+'" download="'+esc(p.name||'original.png')+'"><img class="note-original" src="'+esc(p.original)+'" alt="Original note photo"></a></div>':'')+(notesMode!=='image'?'<div><label>Editable transcription<textarea rows="9" oninput="notesPhotoEdit(\''+id+'\',this.value)">'+esc(p.text)+'</textarea></label><details><summary>Original machine transcription</summary><pre class="ocr-raw">'+esc(p.ocr||'Not transcribed yet.')+'</pre></details>'+((p.ocrHistory||[]).length?'<details><summary>Earlier OCR outputs</summary>'+p.ocrHistory.map(h=>'<pre class="ocr-raw">'+esc(h.text)+'</pre>').join('')+'</details>':'')+'</div>':'')+'</div></article>'}
function notesView(){let n=notesFind();let search=notesSearch.toLowerCase(),rows=notesRows.filter(x=>!x.deleted&&(!notesFilter||x.chapter===notesFilter)&&[x.title,x.chapter,x.lesson,x.text,x.tags,...x.photos.map(p=>p.text+' '+p.ocr)].join(' ').toLowerCase().includes(search));let head=titleBlock('Smart Notes Studio','Your chemistry notebook · text, photos and revision.')+'<article class="notes-toolbar"><div class="section-head"><strong id="notes-status">'+esc(notesStatus)+'</strong><button class="secondary" onclick="exportAcademyBackup()">Export full backup</button></div><small>'+esc(cloudStatus)+'</small></article>';if(!notesReady)return head+'<article>'+esc(notesError||'Loading notes…')+'</article>';if(n){let lessonChoices=notesLessons(n.chapter);return head+'<article><div class="section-head"><button class="secondary" onclick="notesCurrent=\'\';render()">← All notes</button><button class="secondary" onclick="notesEdit(\'favorite\',!notesFind().favorite);render()">'+(n.favorite?'★ Important':'☆ Important')+'</button></div><label>Note title<input value="'+esc(n.title)+'" oninput="notesEdit(\'title\',this.value)"></label><div class="note-split both"><label>Chapter<select onchange="notesChapter(this.value)">'+chapters.map(c=>'<option '+(c===n.chapter?'selected':'')+'>'+esc(c)+'</option>').join('')+'</select></label><label>Lesson / topic<input list="note-lesson-list" value="'+esc(n.lesson)+'" placeholder="Choose or enter lesson" oninput="notesEdit(\'lesson\',this.value)"><datalist id="note-lesson-list">'+lessonChoices.map(l=>'<option value="'+esc(l)+'">').join('')+'</datalist></label></div><label>Tags<input value="'+esc(n.tags)+'" placeholder="e.g. exam, oxidation" oninput="notesEdit(\'tags\',this.value)"></label><div class="q-toolbar"><button onclick="document.getElementById(\'note-main-text\').focus()">+ Add Text</button><label class="note-upload">+ Add Photo<input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/bmp" multiple onchange="notesAddPhotos(this)"></label></div><label>Personal text<textarea id="note-main-text" rows="8" oninput="notesEdit(\'text\',this.value)">'+esc(n.text)+'</textarea></label><div class="q-toolbar">'+['₂','₃','₄','⁺','⁻','²','³','→','⇌','Δ','°'].map(s=>'<button class="secondary" onclick="notesInsert(\''+s+'\')">'+s+'</button>').join('')+'</div><div class="q-toolbar"><button class="secondary" onclick="notesFlash()">Create Flashcard</button><button class="secondary" onclick="notesSnapshotVersion()">Save text version</button><button class="secondary" onclick="notesPrint()">Print / Save PDF</button><button class="secondary" onclick="notesDelete()">Move to trash</button></div><details><summary>Text version history ('+(n.versions||[]).length+')</summary>'+(n.versions||[]).map((v,i)=>'<p>'+esc(v.date)+' <button class="secondary" onclick="notesRestoreVersion('+i+')">Restore</button></p>').join('')+'</details></article><article><div class="section-head"><h2>Photos & transcriptions</h2><small>'+n.photos.length+' photos</small></div><div class="q-toolbar">'+[['both','Both'],['image','Original'],['text','Text']].map(([k,l])=>'<button class="'+(notesMode===k?'':'secondary')+'" onclick="notesMode=\''+k+'\';render()">'+l+'</button>').join('')+'</div><small>OCR runs in your browser. First use needs internet; handwriting and chemistry equations require review.</small></article>'+n.photos.map(p=>notesPhotoHTML(p,n)).join('')}
return head+'<article><div class="section-head"><h2>My Notes</h2><button onclick="notesNew()">+ Add Notes</button></div><div class="notes-choice"><button onclick="notesNew();document.getElementById(\'note-main-text\')?.focus()">+ Add Text</button><button onclick="notesNew();document.querySelector(\'.note-upload input\')?.click()">+ Add Photo</button></div><label>Search all notes<input id="notes-search" value="'+esc(notesSearch)+'" oninput="notesSearch=this.value;render();let e=document.getElementById(\'notes-search\');e.focus();e.setSelectionRange(e.value.length,e.value.length)"></label><label>Chapter<select onchange="notesFilter=this.value;render()"><option value="">All chapters</option>'+chapters.map(c=>'<option '+(notesFilter===c?'selected':'')+'>'+esc(c)+'</option>').join('')+'</select></label></article>'+chapters.filter(c=>!notesFilter||notesFilter===c).map(c=>{let group=rows.filter(n=>n.chapter===c);return '<article><h2>'+esc(c)+' · '+group.length+' notes</h2>'+[...new Set(group.map(n=>n.lesson||'Unassigned lesson'))].map(l=>'<h3>'+esc(l)+'</h3>'+group.filter(n=>(n.lesson||'Unassigned lesson')===l).sort((a,b)=>Number(b.favorite)-Number(a.favorite)).map(n=>'<button class="secondary note-list-row" onclick="notesCurrent=\''+esc(n.id)+'\';render()"><strong>'+(n.favorite?'★ ':'')+esc(n.title)+'</strong><small>'+n.photos.length+' photos · '+esc(n.tags||'No tags')+'</small></button>').join('')).join('')+(!group.length?'<small>No notes here yet.</small>':'')+'</article>'}).join('')+'<article><details><summary>Trash ('+notesRows.filter(n=>n.deleted).length+')</summary>'+notesRows.filter(n=>n.deleted).map(n=>'<p>'+esc(n.title)+' <button class="secondary" onclick="notesUntrash(\''+esc(n.id)+'\')">Restore</button></p>').join('')+'</details></article>'}


'use strict';

const workspaceItem = 'workspace:v46';
const workspaceLists = ['tasks', 'refs', 'attempts', 'exams', 'focus', 'cards', 'lessons', 'announcements',
  'mistakes', 'questionReports', 'teacherDrafts', 'readingDays', 'rewards', 'studyDays', 'importDrafts', 'legacyImported'];
function orderedJSON(value) {
  return JSON.stringify(value, (_, item) => isRecord(item)
    ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]]))
    : item);
}
const sameData = (a, b) => orderedJSON(a) === orderedJSON(b);
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function stableRows(rows, keyFor) {
  const result = new Map();
  const seen = new Map();
  for (const row of rows ?? []) {
    const key = keyFor(row);
    const index = seen.get(key) ?? 0;
    seen.set(key, index + 1);
    result.set(JSON.stringify([key, index]), row);
  }
  return result;
}

function rowKey(field, row) {
  if (!isRecord(row)) return row;
  if (field === 'mistakes') return row.questionId;
  return row.id ?? JSON.stringify(row);
}

function mergeValue(base, local, remote) {
  if (sameData(local, base)) return remote;
  if (sameData(remote, base) || sameData(remote, local)) return local;
  if (isRecord(local) && isRecord(remote)) {
    return Object.fromEntries([...new Set([...Object.keys(local), ...Object.keys(remote), ...Object.keys(base ?? {})])]
      .map(field => [field, mergeValue(base?.[field], local[field], remote[field])])
      .filter(([, value]) => value !== undefined));
  }
  return local;
}

function mergeList(base, local, remote, field) {
  const identify = row => rowKey(field, row);
  const previous = stableRows(base, identify), ours = stableRows(local, identify), theirs = stableRows(remote, identify);
  return [...new Set([...theirs.keys(), ...ours.keys()])]
    .map(id => mergeValue(previous.get(id), ours.get(id), theirs.get(id)))
    .filter(row => row !== undefined);
}

function mergeSnapshot(base, local, remote) {
  const ours = local.workspace, theirs = remote.workspace;
  const previous = base?.workspace ?? {
    preferences: {dark: true}, v3: {examDate: '', dailyMinutes: 60, fontSize: 100}, questionState: {}
  };
  const workspace = mergeValue(previous, ours, theirs);
  for (const field of workspaceLists) {
    workspace[field] = mergeList(previous[field], ours[field], theirs[field], field);
  }
  workspace.questions = [];
  workspace.questionState ??= {};
  return {...local, workspace, notes: mergeList(base?.notes, local.notes, remote.notes, 'notes')};
}

function identifyWorkspaceRows() {
  for (const field of workspaceLists) {
    for (const row of d[field] ?? []) {
      if (isRecord(row) && !row.id && field !== 'mistakes') row.id = cryptoId();
    }
  }
}

async function legacyRows(db, uid) {
  const legacyKey = 'academy-v4:' + uid + ':pending';
  const pending = window.Academy.readStorage(localStorage, legacyKey) ?? [];
  const relevant = pending.filter(row => /^(attempt|note|flashcard):/.test(row.key));
  if (relevant.length) {
    for (let start = 0; start < relevant.length; start += 50) {
      window.Academy.check(await db.from('academy_student_data').upsert(
        relevant.slice(start, start + 50).map(row => ({user_id: uid, item_key: row.key, payload: row.payload})),
        {onConflict: 'user_id,item_key', ignoreDuplicates: true}
      ));
    }
    const transferred = new Set(relevant.map(row => row.key));
    const stored = window.Academy.readStorage(localStorage, legacyKey) ?? [];
    localStorage.setItem(legacyKey, JSON.stringify(stored.filter(row => !transferred.has(row.key))));
  }
  const rows = [];
  for (let start = 0; ; start += 500) {
    const batch = window.Academy.check(await db.from('academy_student_data').select('item_key,payload')
      .eq('user_id', uid).or('item_key.like.attempt:*,item_key.like.note:*,item_key.like.flashcard:*')
      .order('item_key').range(start, start + 499));
    rows.push(...batch);
    if (batch.length < 500) return rows;
  }
}

function importLegacy(snapshot, rows) {
  const state = snapshot.workspace;
  const imported = new Set(state.legacyImported ?? []);
  const questions = new Map(d.questions.map(q => [q.id, q]));
  for (const {item_key: id, payload: p} of rows) {
    if (imported.has(id) || !isRecord(p)) continue;
    const date = Number.isFinite(Date.parse(p.at)) ? p.at : '1970-01-01T00:00:00.000Z';
    if (id.startsWith('attempt:') && typeof p.correct === 'boolean') {
      const q = questions.get(p.questionId);
      state.attempts.push({id, questionId: p.questionId, chapter: q?.chapter ?? '', topic: q?.topic ?? '',
        date, selected: ['A', 'B', 'C', 'D'].indexOf(p.selected), correct: p.correct});
      state.questionState[p.questionId] ??= {used: true, lastCorrect: p.correct};
      if (!p.correct && !state.mistakes.some(m => m.questionId === p.questionId)) {
        state.mistakes.push({questionId: p.questionId, date, count: 1, resolved: false});
      }
    } else if (id.startsWith('flashcard:') && p.text) {
      state.cards.push({id, front: p.text, back: p.back || '', due: 0, interval: 0});
    } else if (id.startsWith('note:') && p.text) {
      const noteId = id.replace(/[^a-zA-Z0-9_-]/g, '-');
      snapshot.notes.push({id: noteId, title: 'Imported study note', text: p.text,
        chapter: chapters.includes(p.chapter) ? p.chapter : chapters[0], lesson: p.lesson || '',
        photos: [], tags: '', versions: [], created: date, updated: date});
    }
    imported.add(id);
  }
  state.legacyImported = [...imported];
}

let cloudStatus='Opening progress storage…', bankStatus='', cloudBusy=null, cloudTimer=null, cloudGeneration=0;
let deferredPull=false;
function cloudMsg(message) {
  cloudStatus = message;
  const settings = $('#cloud-status');
  if (settings) settings.textContent = message;
  $('#workspace-status').textContent = [cloudStatus, bankStatus].filter(Boolean).join(' · ');
}
window.Academy.status = message => { bankStatus = message; cloudMsg(cloudStatus); };
window.Academy.flush = () => cloudSync();

function cloudChanged() {
  cloudGeneration++;
  cloudMsg(navigator.onLine ? 'Saved on this device · syncing' : 'Offline · saved on this device');
  scheduleSync();
}
function scheduleSync() {
  clearTimeout(cloudTimer);
  if (navigator.onLine) cloudTimer=setTimeout(cloudSync, 750);
}
function workspaceSnapshot() {
  identifyWorkspaceRows();
  return {format:'chemistry-academy-backup',version:1,ownerId:window.Academy.user.id,created:new Date().toISOString(),
    workspace:structuredClone(personalWorkspace()),notes:structuredClone(notesRows)};
}
function snapshotContent(s) {
  return orderedJSON({workspace:s.workspace, notes:s.notes});
}
function validBackup(s){return s?.format==='chemistry-academy-backup'&&s.version===1&&s.workspace&&typeof s.workspace==='object'&&['tasks','questions','attempts','exams','refs','lessons','cards','focus','mistakes'].every(k=>Array.isArray(s.workspace[k])&&s.workspace[k].every(x=>x&&typeof x==='object'&&!Array.isArray(x)))&&Array.isArray(s.notes)&&s.notes.every(n=>n&&typeof n.id==='string'&&/^[a-zA-Z0-9_-]+$/.test(n.id)&&chapters.includes(n.chapter)&&typeof n.text==='string'&&Array.isArray(n.photos)&&n.photos.every(p=>notesPhotoOK(p)&&typeof p.id==='string'&&/^[a-zA-Z0-9_-]+$/.test(p.id)))}
async function exportAcademyBackup(){if(!notesReady){alert('Notes storage is not ready.');return}await notesWriting.catch(()=>{});notesDownload(JSON.stringify(workspaceSnapshot()),'chemistry-academy-'+localDay()+'.json','application/json')}
async function restoreFullBackup(input){let f=input.files?.[0];if(!f||!notesReady)return;try{let s=JSON.parse(await f.text());if(!validBackup(s))throw Error('Invalid academy backup');if(!confirm('Replace this local workspace? A recovery copy will be stored before restoring.'))return;await applyWorkspace(s);cloudChanged();render()}catch(e){alert('Restore failed: '+e.message)}finally{input.value=''}}
async function applyWorkspace(snapshot, recovery = true) {
  if (!validBackup(snapshot)) throw Error('Invalid workspace');
  await notesWriting.catch(()=>{});
  if (recovery) {
    const previous = workspaceSnapshot();
    await notesTx('meta','readwrite',store=>store.put(previous,'recovery-'+cryptoId()));
  }
  const generation = cloudGeneration;
  const previousNotes = notesRows;
  const importedQuestionState = Object.fromEntries(snapshot.workspace.questions.filter(q=>q.id)
    .map(q=>[q.id,questionProgress(q)]));
  const state = {...snapshot.workspace, questions: [],
    questionState:{...importedQuestionState, ...snapshot.workspace.questionState}};
  const replaceNotes = rows => notesTx('notes','readwrite',store=>{
    store.clear();
    for (const note of rows) store.put(note);
  });
  await replaceNotes(snapshot.notes);
  if (!recovery && generation !== cloudGeneration) {
    await notesWriting.catch(()=>{});
    await replaceNotes(previousNotes);
    return false;
  }
  try {
    localStorage.setItem(key,JSON.stringify(state));
  } catch(error) {
    await replaceNotes(previousNotes);
    throw error;
  }
  d=state;
  hydrateQuestions();
  notesRows=snapshot.notes;
  if (recovery) { notesCurrent=''; session=null; exam=null; openLesson=-1; }
  return true;
}
async function recoveryCopies(){let all=await notesTx('meta','readonly',s=>s.getAll());let list=all.filter(validBackup);if(!list.length){alert('No recovery copies yet.');return}notesDownload(JSON.stringify(list),'academy-recovery-copies.json','application/json')}
function migrationWorkspace(backup) {
  if (!isRecord(backup)) throw Error('Invalid Chemistry Academy backup.');
  const wrapped = backup.format === 'chemistry-academy-backup';
  const workspace = wrapped ? backup.workspace : backup;
  if ((wrapped && backup.version !== 1) || !isRecord(workspace) ||
      !['tasks','questions','attempts','exams','refs'].every(field => Array.isArray(workspace[field]))) {
    throw Error('Choose an Academy full backup or workspace export.');
  }
  if (wrapped && backup.ownerId && backup.ownerId !== window.Academy.user.id) {
    throw Error('This backup was exported by a different Academy account.');
  }
  const notes = wrapped ? backup.notes : [];
  const clean = {...workspace};
  for (const field of [...workspaceLists, 'questions']) clean[field] ??= [];
  const snapshot = {format:'chemistry-academy-backup', version:1, workspace:clean, notes};
  if (!validBackup(snapshot) || workspaceLists.some(field => !Array.isArray(clean[field]))) {
    throw Error('This backup contains invalid Academy data.');
  }
  return snapshot;
}

async function importedId(namespace, row) {
  const bytes = new TextEncoder().encode(orderedJSON([namespace, row]));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return 'import-' + [...new Uint8Array(digest)].map(byte=>byte.toString(16).padStart(2,'0')).join('');
}

async function mergeImportedRows(field, existing, incoming) {
  const rows = [...existing];
  const byId = new Map(rows.filter(isRecord).map(row=>[rowKey(field,row), row]));
  const values = new Set(rows.filter(row=>!isRecord(row)).map(orderedJSON));
  for (const row of incoming) {
    if (!isRecord(row)) {
      const value = orderedJSON(row);
      if (!values.has(value)) { rows.push(row); values.add(value); }
      continue;
    }
    let item = row;
    if (field === 'mistakes') {
      if (!item.questionId) continue;
      const same = byId.get(item.questionId);
      if (same) {
        const combined = {...item, ...same, count:Math.max(same.count||0,item.count||0)};
        if (!same.note && item.note) combined.note = item.note;
        rows[rows.indexOf(same)] = combined;
        byId.set(item.questionId, combined);
        continue;
      }
    } else if (!item.id) {
      item = {...row, id:await importedId(field, row)};
    }
    const identity = rowKey(field,item);
    const same = byId.get(identity);
    if (same) {
      if (sameData(same,item)) continue;
      if (field === 'attempts' || field === 'exams') continue;
      item = {...row, id:await importedId(field, row)};
      if (byId.has(item.id)) continue;
      if (field === 'notes') item.title = (item.title || 'Note')+' (imported copy)';
    }
    rows.push(item);
    byId.set(rowKey(field,item), item);
  }
  return rows;
}

async function mergeMigration(local, incoming) {
  const workspace = {...local.workspace};
  for (const field of workspaceLists) {

    workspace[field] = await mergeImportedRows(field, workspace[field] ?? [], incoming.workspace[field] ?? []);
  }
  // Include progress for published questions retained in older backups. Keep local-only questions in the recovery archive.
  const knownIds = new Set(d.questions.map(q => q.id));
  const oldProgress = {...incoming.workspace.questionState};
  for (const question of incoming.workspace.questions) {
    if (knownIds.has(question.id)) oldProgress[question.id] = {...oldProgress[question.id], ...questionProgress(question)};
  }
  workspace.questionState = mergeValue(undefined, local.workspace.questionState ?? {}, oldProgress);
  workspace.questions = [];
  const notes = await mergeImportedRows('notes', local.notes, incoming.notes);
  return {...local, workspace, notes};
}

let migrationInProgress = false;
async function importAcademyBackup(input) {
  const file = input.files?.[0];
  if (!file || migrationInProgress) return;
  if (!notesReady) { input.value=''; alert('Local storage is opening. Please try again.'); return; }
  if (session || (exam && !exam.done)) { input.value=''; alert('Finish your current practice or exam before importing.'); return; }
  migrationInProgress = true;
  try {
    const source = migrationWorkspace(JSON.parse(await file.text()));
    if (!confirm('Import this backup into '+ (window.Academy.user.email || 'the signed-in account') +'? Existing progress will be kept.')) return;
    await cloudBusy;
    await notesWriting.catch(()=>{});
    const generation = cloudGeneration;
    const local = workspaceSnapshot();
    const merged = await mergeMigration(local, source);
    await notesTx('meta','readwrite',store=>{
      store.put(source,'recovery-import-'+cryptoId());
      store.put(local,'recovery-before-import-'+cryptoId());
    });
    if (generation!==cloudGeneration || !await applyWorkspace(merged,false)) {
      throw Error('Your progress changed during import. Try again when you finish editing.');
    }
    cloudChanged();
    render();
    const status = $('#migration-status');
    if (status) status.textContent = 'Backup imported. Existing progress kept. Check sync status above.';
  } catch(error) {
    alert('Import failed: ' + error.message);
  } finally {
    migrationInProgress = false;
    input.value = '';
    scheduleSync();
  }
}

function cloudPanel() {
  return '<article><h2>Data & backup</h2><p id="cloud-status" role="status">'+esc(cloudStatus)+'</p>'+
    '<div class="q-toolbar"><button onclick="exportAcademyBackup()">Export full backup</button>'+
    '<button class="secondary" onclick="cloudSync()">Sync now</button>'+
    '<button class="secondary" onclick="recoveryCopies()">Export recovery copies</button>'+
    '<button class="secondary" onclick="requestDurableStorage()">Request persistent storage</button></div>'+
    '<details><summary>Restore a backup by replacing this workspace</summary>'+
    '<input aria-label="Restore full backup" type="file" accept=".json,application/json" onchange="restoreFullBackup(this)"></details></article>'+
    '<article id="academy-migration"><h2>Transfer from the old link</h2>'+
    '<p>Open the old site in the same browser you used. Go to Settings → Data &amp; backup → Export full backup. Then sign in here and choose that JSON file. Your notes, flashcards and progress will be merged into this account.</p>'+
    '<label>Import old backup<input type="file" accept=".json,application/json" onchange="importAcademyBackup(this)"></label>'+
    '<p id="migration-status" role="status"></p></article>';
}
async function requestDurableStorage(){try{let ok=await navigator.storage?.persist?.();alert(ok?'Persistent storage granted. Still keep backups.':'Persistent storage not granted by this browser. Export backups regularly.')}catch{alert('Persistent storage is unavailable.')}}

function cloudSync() {
  if (!notesReady || migrationInProgress) return Promise.resolve();
  if (!navigator.onLine) {
    cloudMsg('Offline · progress stays on this device');
    return Promise.resolve();
  }
  if (cloudBusy) return cloudBusy;
  cloudBusy = syncWorkspace().catch(error=>{
    cloudMsg('Sync pending · '+error.message+' · local progress retained');
  }).finally(()=>{cloudBusy=null;});
  return cloudBusy;
}

async function syncWorkspace() {
  const {db,user,check} = window.Academy;
  const ownRow = () => db.from('academy_student_data').select('payload').eq('user_id',user.id).eq('item_key',workspaceItem);
  const base = await notesTx('meta','readonly',store=>store.get('cloud-base'));
  const legacy = await legacyRows(db,user.id);
  for (let attempt=0;attempt<3;attempt++) {
    const remote = check(await ownRow().maybeSingle())?.payload;
    if (remote && (!remote.revision || !validBackup(remote.snapshot))) throw Error('Cloud workspace format is unsupported');
    await notesWriting.catch(()=>{});
    const generation = cloudGeneration;
    const local = workspaceSnapshot();
    const merged = remote ? mergeSnapshot(base,local,remote.snapshot) : structuredClone(local);
    importLegacy(merged,legacy);
    const localChanged = snapshotContent(merged) !== snapshotContent(local);
    // Avoid replacing the question objects of a running session or a draft being typed.
    if (localChanged && ((exam&&!exam.done)||session||
        document.activeElement?.matches('#view input,#view textarea,#view select,[contenteditable=true]'))) {
      deferredPull=true;
      cloudMsg('Saved on this device · merge waits until you finish editing or practicing');
      return;
    }
    const needsUpload=!remote||snapshotContent(merged)!==snapshotContent(remote.snapshot);
    if (needsUpload) {
      const payload={revision:cryptoId(),snapshot:merged};
      if (new Blob([JSON.stringify(payload)]).size>15*1024*1024) throw Error('Workspace exceeds the 15 MB cloud backup limit');
      const result=remote
        ? await db.from('academy_student_data').update({payload,updated_at:new Date().toISOString()})
          .eq('user_id',user.id).eq('item_key',workspaceItem).eq('payload->>revision',remote.revision).select('item_key').maybeSingle()
        : await db.from('academy_student_data').insert({user_id:user.id,item_key:workspaceItem,payload}).select('item_key').maybeSingle();
      if (result.error?.code==='23505' || (!result.error && !result.data)) continue;
      check(result);
    }
    // Save the sent version as the merge base only once the local copy includes its changes.
    if (generation!==cloudGeneration) {
      if (needsUpload && !localChanged) await notesTx('meta','readwrite',store=>store.put(merged,'cloud-base'));
      scheduleSync();
      return;
    }
    if (localChanged) {
      if (!await applyWorkspace(merged,false)) { scheduleSync(); return; }
      render();
    }
    await notesTx('meta','readwrite',store=>store.put(merged,'cloud-base'));
    deferredPull=false;
    cloudMsg('Progress synced');
    return;
  }
  scheduleSync();
  throw Error('Progress is changing on another device');
}
async function initNotes(){try{notesDB=await notesOpenDB();notesRows=await notesTx('notes','readonly',s=>s.getAll());notesReady=true;notesMsg('Saved on this device');if(page==='Notes'||page==='Settings')render();cloudSync()}catch(e){notesError='Local notes storage unavailable: '+e.message;notesMsg(notesError);if(page==='Notes')render()}}
const notesPrevRender=render;render=function(){notesPrevRender();let v=$('#view');if(page==='Notes')v.innerHTML=notesView();if(page==='My Learning'&&d.lessons[openLesson])v.insertAdjacentHTML('beforeend','<article><button onclick="notesFromLesson()">+ Add Notes for this lesson</button></article>');if(page==='Question Bank'&&session&&answered)v.insertAdjacentHTML('beforeend','<article><button onclick="notesFromQuestion(idx)">+ Add Notes for this question</button></article>');if(page==='Settings')v.insertAdjacentHTML('beforeend',cloudPanel());if(deferredPull&&!session&&(!exam||exam.done))scheduleSync()};
pages.push('Notes');let notesNav=document.createElement('button');notesNav.textContent='Notes';notesNav.onclick=()=>navigate('Notes');$('#nav').append(notesNav);artMap.Notes=['library',7,'Capture, organize and review'];refreshNavArt();

window.addEventListener('academy-workspace-saved',cloudChanged);
window.addEventListener('online',cloudSync);
window.addEventListener('offline',()=>cloudMsg('Offline · progress stays on this device'));
window.addEventListener('focus',()=>{if(navigator.onLine)cloudSync()});
document.addEventListener('focusout',()=>{if(deferredPull)scheduleSync()});
setInterval(()=>{if(navigator.onLine)cloudSync()},60000);
initNotes();
render();
