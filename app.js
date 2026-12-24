'use strict';
const questionFields = ['marked', 'used', 'lastCorrect', 'note', 'highlight'];
let publishedBank = window.Academy.bank.initial;
let nextBank = null;

function hydrateQuestions() {
  const personal = d.questionState ?? {};
  d.questions = publishedBank.map(question => ({...question, ...questionProgress(personal[question.id])}));
}

function questionProgress(question) {
  const state = {};
  for (const field of questionFields) {
    if (question && Object.hasOwn(question, field)) state[field] = question[field];
  }
  return state;
}

function personalWorkspace() {
  const state = {...d.questionState};
  for (const question of d.questions) {
    const progress = questionProgress(question);
    if (Object.keys(progress).length) state[question.id] = progress;
    else delete state[question.id];
  }
  d.questionState = state;
  return {...d, questions: [], questionState: state};
}

function setPublishedQuestions(bank) {
  nextBank = bank;
  if (!session && (!exam || exam.done)) {
    render();
  }
}

function questionImages(q) {
  if (!q.images?.length) return '';
  return '<details class="question-source"><summary>Original question and diagrams</summary>' +
    q.images.map(image => '<img class="question-source-image" loading="lazy" alt="' +
      esc(image.path || 'Original question') + '" src="' + esc(image.src) + '">').join('') + '</details>';
}

function questionOptions(q) {
  return [0, 1, 2, 3].filter(index => q['o' + index]);
}

function practiceFilters() {
  const topics = [...new Set(d.questions.map(q => q.topic).filter(Boolean))];
  const years = [...new Set(d.questions.map(q => q.year).filter(Boolean))].sort().reverse();
  const select = (label, name, values) => '<label>' + label + '<select name="' + name +
    '"><option value="">All</option>' + values.map(v => '<option>' + esc(v) + '</option>').join('') + '</select></label>';
  return '<p>' + d.questions.length + ' published questions</p><label>Search questions<input name="query" type="search"></label>' +
    select('Lesson', 'topic', topics) + select('Exam year', 'year', years) +
    select('Question type', 'type', ['Multiple choice', 'Written response']);
}

function matchesPractice(q, f) {
  const terms = String(f.get('query') || '').normalize('NFKC').toLowerCase().trim().split(/\s+/);
  const search = [q.stem, q.original, q.number, q.topic, q.reference].join(' ').normalize('NFKC').toLowerCase();
  return (!f.get('topic') || q.topic === f.get('topic')) && (!f.get('year') || q.year === f.get('year')) &&
    (!f.get('type') || q.written === (f.get('type') === 'Written response')) && terms.every(term => search.includes(term));
}

function writtenPractice(q) {
  return '<details><summary>Reveal source answer</summary><p class="written-answer">' +
    esc(q.sourceAnswer || 'Answer not provided') + '</p>' +
    (q.explanation ? '<p>' + esc(q.explanation) + '</p>' : '') +
    '<p>Reference: ' + esc(q.reference) + '</p></details>';
}

function reviewWritten() {
  const q = d.questions[idx];
  if (!q?.written) return;
  q.used = true;
  answered = true;
  save();
  render();
}

const $=s=>document.querySelector(s),key='academy-demo-v1'+(window.ACADEMY_USER_ID?':'+window.ACADEMY_USER_ID:'');let d;try{d=JSON.parse(localStorage.getItem(key))||{}}catch{d={}};for(const k of ['tasks','refs','questions','attempts','exams'])d[k]??=[];const save=()=>{if(typeof identifyWorkspaceRows==='function')identifyWorkspaceRows();localStorage.setItem(key,JSON.stringify(personalWorkspace()));window.dispatchEvent(new Event('academy-workspace-saved'))};const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const chapters=['Transition Elements','Chemical Analysis','Chemical Equilibrium','Electrochemistry','Organic Chemistry'];d.focus??=[];d.cards??=[];d.lessons??=[];d.announcements??=[];d.preferences??={dark:true};let exam=null;let session=null,selected=null;let page='Dashboard',idx=0,answered=false,seconds=0,active=false;const pages=['Dashboard','Question Bank','Mock Exams','Library','Focus Room','Achievements','Study Planner','Flashcards','Reports','My Learning','Announcements','Settings'];for(const p of pages){let b=document.createElement('button');b.textContent=p;b.onclick=()=>navigate(p);$('#nav').append(b)}function render(){let h='';if(page==='Dashboard')h='<article><h2>Study overview</h2><p>Questions answered: '+d.attempts.length+'</p><p>Accuracy: '+(d.attempts.length?Math.round(100*d.attempts.filter(x=>x.correct).length/d.attempts.length)+'%':'Not available')+'</p><p>Study time: <span id="clock">'+seconds+'</span> s</p><button id="timer">'+(active?'Pause':'Start')+'</button></article>'+chapters.map(c=>{let a=d.attempts.filter(x=>x.chapter===c);return '<article>'+esc(c)+'<p>'+a.length+' attempts · '+(a.length?Math.round(100*a.filter(x=>x.correct).length/a.length)+'% accuracy':'No evidence yet')+'</p></article>'}).join('');if(page==='Study Planner')h='<article><h2>To-do list</h2><form id="task"><input name="title" required placeholder="Study task"><label>Optional study time<input name="time" type="time"></label><button>Add task</button></form>'+d.tasks.map((t,i)=>'<p><input style="width:auto" type="checkbox" '+(t.done?'checked':'')+' onchange="d.tasks['+i+'].done=this.checked;save()">'+esc(t.title)+'</p>').join('')+'</article>';if(page==='Library')h='<article><h2>Reference library</h2>'+(d.refs.length?d.refs.map(r=>'<div class="book">'+esc(r.title)+'<p>'+esc(r.edition)+'</p></div><p>'+esc(r.chapter)+'</p>').join(''):'No references added.')+'</article>';if(page==='Mock Exams')h='<article><h2>Shared mock exams</h2><p>Online timing, grading and private rank require the independent backend. Not enabled.</p></article>';if(page==='Admin')h='<article><h2>Demo reference manager</h2><form id="ref"><input name="title" required placeholder="Reference title"><input name="edition" placeholder="Edition / year"><label>Optional official cover image<input name="cover" type="url" placeholder="HTTPS cover image URL"></label><label>Total pages (optional)<input name="pages" type="number" min="1"></label><input name="pdf" type="url" placeholder="HTTPS PDF URL"><input name="chapter" placeholder="Chapter"><button>Add reference</button></form></article><article><h2>Demo question editor</h2><form id="question"><select name="chapter">'+chapters.map(c=>'<option>'+c+'</option>').join('')+'</select><input name="topic" required placeholder="Topic"><textarea name="stem" required placeholder="Question"></textarea>'+[0,1,2,3].map(i=>'<input required name="o'+i+'" placeholder="Option '+(i+1)+'"><input required name="r'+i+'" placeholder="Rationale '+(i+1)+'">').join('')+'<select name="correct">'+[0,1,2,3].map(i=>'<option value="'+i+'">Correct option '+(i+1)+'</option>').join('')+'</select><textarea name="explanation" required placeholder="Detailed explanation"></textarea><label>Optional explanation image (HTTPS)<input name="visual" type="url"></label><input name="objective" required placeholder="Educational objective"><input name="reference" required placeholder="Reference and page"><select name="difficulty"><option>Easy</option><option>Medium</option><option>Hard</option></select><label><input style="width:auto" type="checkbox" required> Teacher verified (demo)</label><button>Save local question</button></form></article>';if(page==='Question Bank'){let q=d.questions[idx];h='<article><h2>Tutor practice</h2>'+(!q?'No published questions are available.':'<p>'+esc(q.chapter)+' / '+esc(q.topic)+'</p><h3>'+esc(q.stem)+'</h3>'+[0,1,2,3].map(i=>'<p><button '+(answered?'disabled':'')+' onclick="answer('+i+')">'+esc(q['o'+i])+'</button></p>').join('')+(answered?'<p>Correct answer: '+esc(q['o'+q.correct])+'</p><p>'+esc(q.explanation)+'</p>'+[0,1,2,3].map(i=>'<p>'+esc(q['o'+i])+': '+esc(q['r'+i])+'</p>').join('')+'<p>Objective: '+esc(q.objective)+'</p><p>Reference: '+esc(q.reference)+'</p><button onclick="idx=(idx+1)%d.questions.length;answered=false;render()">Next</button>':''))+'</article>'}if(page==='Focus Room')h=focusView();if(page==='Achievements')h=achievementView();if(page==='Library')h=shelfView();if(page==='My Learning')h=learningView();if(page==='Announcements')h=announcementView();if(page==='Settings')h=settingsView();if(page==='Admin')h+=managementView();if(page==='Question Bank')h=practiceView();if(page==='Dashboard')h=studioDashboard();for(const b of $('#nav').children)b.classList.toggle('active',b.textContent===page);if(page==='Flashcards')h=cardsView();if(page==='Reports')h=reportsView();if(page==='Mock Exams')h=examView();$('#view').innerHTML=h;for(const [id,k] of [['task','tasks'],['ref','refs'],['question','questions']]){let f=$('#'+id);if(f)f.onsubmit=e=>{e.preventDefault();d[k].push(Object.fromEntries(new FormData(f)));save();render()}}bindLearning();if($('#practiceform'))$('#practiceform').onsubmit=e=>{e.preventDefault();let f=new FormData(e.target);let pool=d.questions.map((q,i)=>({q,i})).filter(({q,i})=>(!f.get('chapter')||q.chapter===f.get('chapter'))&&(!f.get('difficulty')||q.difficulty===f.get('difficulty'))&&(f.get('filter')!=='marked'||q.marked)&&(f.get('filter')!=='unused'||!q.used)&&(f.get('filter')!=='incorrect'||q.lastCorrect===false)&&matchesPractice(q,f));if(!pool.length){alert('No matching questions');return}session={ids:pool.slice(0,Number(f.get('count'))).map(x=>x.i),pos:0};idx=session.ids[0];answered=false;render()};if($('#cardform'))$('#cardform').onsubmit=e=>{e.preventDefault();d.cards.push({...Object.fromEntries(new FormData(e.target)),due:0,interval:0});save();render()};if($('#examform'))$('#examform').onsubmit=e=>{e.preventDefault();let f=new FormData(e.target),pool=d.questions.filter(q=>!q.written&&(!f.get('source')||q.reference===f.get('source')));let n=Number(f.get('count'));if(pool.length<n){alert('Not enough questions');return}exam={qs:pool.slice(0,n),answers:{},end:Date.now()+Number(f.get('minutes'))*60000,done:false};render()};if($('#timer'))$('#timer').onclick=()=>{active=!active;render()}}function answer(i){if(answered)return;let q=d.questions[idx];d.attempts.push({date:new Date().toISOString(),chapter:q.chapter,topic:q.topic,correct:i===Number(q.correct)});q.used=true;q.lastCorrect=i===Number(q.correct);selected=i;answered=true;save();render()}setInterval(()=>{if(active&&!document.hidden)seconds++;if($('#clock'))$('#clock').textContent=seconds},1000);if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js?v=51',{updateViaCache:'none'}).catch(()=>{});
function cardsView(){return '<article><h2>Flashcards · local review</h2><form id="cardform"><input name="front" required placeholder="Question"><textarea name="back" required placeholder="Answer"></textarea><button>Add card</button></form></article>'+d.cards.map((c,i)=>c.due>Date.now()?'':'<article><details><summary>'+esc(c.front)+'</summary><p>'+esc(c.back)+'</p><button onclick="rateCard('+i+',false)">Again</button> <button onclick="rateCard('+i+',true)">Know it</button></details></article>').join('')}
function rateCard(i,known){let c=d.cards[i];c.interval=known?Math.max(1,c.interval*2):0;c.due=Date.now()+(known?c.interval*86400000:600000);save();render()}
function reportsView(){let n=d.attempts.length,correct=d.attempts.filter(a=>a.correct).length;let topics=[...new Set(d.attempts.map(a=>a.chapter+' / '+a.topic))].map(t=>{let a=d.attempts.filter(x=>x.chapter+' / '+x.topic===t);return {t,n:a.length,p:Math.round(100*a.filter(x=>x.correct).length/a.length)}}).sort((a,b)=>a.p-b.p);return '<article><h2>Topic analysis</h2>'+topics.map(t=>'<p>'+esc(t.t)+' — '+t.p+'% ('+t.n+' attempts)'+(t.n<5?' · limited evidence':'')+'</p>').join('')+'<h3>Suggested review</h3><p>'+esc(topics.filter(t=>t.p<80).slice(0,3).map(t=>t.t).join(', ')||'No recommendation yet')+'</p><h3>Parent report · editable demo</h3><textarea rows="6" dir="auto">عدد المحاولات: '+n+'، نسبة الإجابات الصحيحة: '+(n?Math.round(correct/n*100)+'%':'غير متاحة')+'. الموضوعات المقترح مراجعتها: '+esc(topics.filter(t=>t.p<80).slice(0,3).map(t=>t.t).join('، ')||'لا توجد بيانات كافية')+'</textarea></article>'}
function examView(){if(!exam)return '<article><h2>Local mock exam</h2><p>Practice only. No shared rank or secure server timing.</p><form id="examform"><label>Reference</label><select name="source"><option value="">All references</option>'+[...new Set(d.questions.filter(q=>!q.written).map(q=>q.reference))].map(r=>'<option>'+esc(r)+'</option>').join('')+'</select><label>Question count</label><input name="count" type="number" min="1" max="100" value="5" required><label>Minutes</label><input name="minutes" type="number" min="1" max="180" value="10" required><button>Start practice exam</button></form></article>';if(exam.done)return '<article><h2>Result: '+exam.score+'/'+exam.qs.length+' ('+Math.round(100*exam.score/exam.qs.length)+'%)</h2><p>Private cohort rank unavailable in local demo.</p>'+exam.qs.map((q,i)=>'<h3>'+esc(q.stem)+'</h3><p>Your answer: '+esc(q['o'+exam.answers[i]]||'Unanswered')+'</p><p>Correct: '+esc(q['o'+q.correct])+'</p><p>'+esc(q.explanation)+'</p>').join('')+'<button onclick="exam=null;render()">New exam</button></article>';return '<article><h2>Exam mode</h2><p id="remaining"></p>'+exam.qs.map((q,i)=>'<h3>'+esc(q.stem)+'</h3>'+questionImages(q)+questionOptions(q).map(j=>'<label><input style="width:auto" type="radio" name="exam'+i+'" '+(exam.answers[i]===j?'checked':'')+' onchange="setExamAnswer('+i+','+j+')">'+esc(q['o'+j])+'</label>').join('')).join('')+'<button id="exam-submit" onclick="finishExam()">Submit</button></article>'}
function finishExam(){if(!exam||exam.done)return;exam.done=true;exam.score=exam.qs.filter((q,i)=>Number(q.correct)===exam.answers[i]).length;d.exams.push({score:exam.score,total:exam.qs.length});save();if(page==='Mock Exams')render()}
function updateExamClock() {
  if (!exam || exam.done) return;
  const secondsLeft = Math.max(0, Math.ceil((exam.end - Date.now()) / 1000));
  const remaining = $('#remaining');
  if (remaining) remaining.textContent = Math.floor(secondsLeft / 60) + ':' + String(secondsLeft % 60).padStart(2, '0');
  if (secondsLeft === 0) finishExam();
}
setInterval(updateExamClock, 250);
window.addEventListener('pageshow', updateExamClock);
window.addEventListener('focus', updateExamClock);
document.addEventListener('visibilitychange', () => { if (!document.hidden) updateExamClock(); });
function navigate(p){if(p==='Admin')return;if(page==='Focus Room'&&p!=='Focus Room'&&typeof stopAmbient==='function')stopAmbient();page=p;render()}function dashboardView(){let n=d.attempts.length,a=n?Math.round(100*d.attempts.filter(x=>x.correct).length/n):0;return '<article class="hero"><small style="color:#c6d9ff">YOUR LEARNING SPACE</small><h2>Ready to master chemistry?</h2><p>Practice, review and track your progress.</p><button onclick="navigate(\'Question Bank\')">Start practice →</button> <button onclick="navigate(\'Mock Exams\')">Mock exam</button></article><div class="metrics"><div class="metric"><small>Answered</small><strong>'+n+'</strong></div><div class="metric"><small>Accuracy</small><strong>'+(n?a+'%':'—')+'</strong></div><div class="metric"><small>Study time</small><strong><span id="clock">'+seconds+'</span>s</strong><button id="timer">'+(active?'Pause':'Start')+'</button></div></div><h2>Chapter mastery</h2><div class="chapter-grid">'+chapters.map(c=>{let rows=d.attempts.filter(x=>x.chapter===c),p=rows.length?Math.round(100*rows.filter(x=>x.correct).length/rows.length):0;return '<article><strong>'+esc(c)+'</strong><p>'+ (rows.length?p+'% accuracy':'Not started')+'</p><div class="track"><span style="width:'+p+'%"></span></div><p><small>'+rows.length+' attempts</small></p><button onclick="practiceChapter('+chapters.indexOf(c)+')">Practice chapter</button></article>'}).join('')+'</div><article style="margin-top:16px"><h2>Next steps</h2><button onclick="navigate(\'Study Planner\')">Study planner</button> <button onclick="navigate(\'Flashcards\')">Review flashcards</button> <button onclick="navigate(\'Reports\')">Performance report</button></article>'}function practiceChapter(i){const iChapter=i;let j=d.questions.findIndex(q=>q.chapter===chapters[i]);if(j<0){alert('No approved questions in this chapter yet.');return}session={ids:d.questions.map((q,i)=>q.chapter===chapters[iChapter]?i:-1).filter(i=>i>=0),pos:0};idx=j;answered=false;navigate('Question Bank')}
function practiceView(){if(!session)return '<article class="hero"><h2>Create a practice session</h2><p>Choose your focus and build a personalized tutor session.</p></article><article><form id="practiceform"><label>Chapter</label><select name="chapter"><option value="">All chapters</option>'+chapters.map(c=>'<option>'+esc(c)+'</option>').join('')+'</select><label>Difficulty</label><select name="difficulty"><option value="">All levels</option><option>Easy</option><option>Medium</option><option>Hard</option></select><label>Question status</label><select name="filter"><option value="all">All questions</option><option value="unused">Unused</option><option value="incorrect">Incorrect</option><option value="marked">Marked</option></select><label>Number of questions</label><input name="count" type="number" min="1" max="100" value="10" required><button>Start tutor session</button></form></article>';let q=d.questions[idx];if(!q)return '<article>No question available. <button onclick="session=null;render()">Back</button></article>';return '<article><div class="session-head"><small>QUESTION '+(session.pos+1)+' OF '+session.ids.length+'</small><button onclick="session=null;render()">Exit</button></div><div class="track"><span style="width:'+100*(session.pos+1)/session.ids.length+'%"></span></div><p><small>'+esc(q.chapter)+' · '+esc(q.topic)+' · '+esc(q.difficulty)+'</small></p><button onclick="toggleMark()">'+(q.marked?'★ Marked':'☆ Mark question')+'</button><h2>'+esc(q.stem)+'</h2>'+[0,1,2,3].map(i=>'<button class="option '+(answered?(i===Number(q.correct)?'right':i===selected?'wrong':''):'')+'" '+(answered?'disabled':'')+' onclick="answer('+i+')"><b>'+String.fromCharCode(65+i)+'</b> '+esc(q['o'+i])+'</button>').join('')+'</article>'+(answered?'<article><h2>'+(selected===Number(q.correct)?'Correct!':'Review this concept')+'</h2><p>'+esc(q.explanation)+'</p>'+questionOptions(q).filter(i=>q['r'+i]).map(i=>'<details><summary>'+esc(q['o'+i])+'</summary><p>'+esc(q['r'+i])+'</p></details>').join('')+'<h3'+(q.objective?'':' hidden')+'>Educational objective</h3><p '+(q.objective?'':'hidden')+'>'+esc(q.objective)+'</p><small>Reference: '+esc(q.reference)+'</small></article>':'')+'<article><label>Personal note</label><textarea onchange="d.questions[idx].note=this.value;save()">'+esc(q.note||'')+'</textarea><button onclick="nextPractice()" '+(!answered?'disabled':'')+'>'+(session.pos+1===session.ids.length?'Finish session':'Next question')+'</button></article>'}
function toggleMark(){d.questions[idx].marked=!d.questions[idx].marked;save();render()}function nextPractice(){if(!answered)return;if(++session.pos>=session.ids.length){session=null;answered=false;navigate('Reports');return}idx=session.ids[session.pos];answered=false;selected=null;render()}

function learningView(){return '<article class="hero"><h2>My Learning</h2><p>Follow your chapter roadmap.</p></article>'+chapters.map(c=>'<article><h2>'+esc(c)+'</h2>'+d.lessons.filter(l=>l.chapter===c).map(l=>{let i=d.lessons.indexOf(l);return '<details><summary>'+esc(l.title)+' · '+(l.complete?'Completed':'In progress')+'</summary><p>'+esc(l.description)+'</p>'+safeMedia(l.video,'video')+safeMedia(l.pdf,'pdf')+'<p><button onclick="completeLesson('+i+')">'+(l.complete?'Mark incomplete':'Mark completed')+'</button></p><button onclick="practiceChapter('+chapters.indexOf(c)+')">Practice chapter</button></details>'}).join('')+(d.lessons.some(l=>l.chapter===c)?'':'<small>No lessons published in this demo.</small>')+'</article>').join('')}
function safeMedia(value,type){try{let u=new URL(value);if(u.protocol!=='https:')return '';return type==='video'?'<video controls preload="metadata" playsinline style="width:100%" src="'+esc(u.href)+'"></video>':'<p><a target="_blank" rel="noopener noreferrer" href="'+esc(u.href)+'">Open PDF</a></p>'}catch{return ''}}
function completeLesson(i){d.lessons[i].complete=!d.lessons[i].complete;save();render()}
function announcementView(){return '<article><h2>Announcements</h2>'+(d.announcements.map(a=>'<h3>'+esc(a.title)+'</h3><p>'+esc(a.body)+'</p>').join('')||'No announcements yet.')+'</article>'}
function settingsView(){return '<article><h2>Appearance</h2><button type="button" class="secondary" onclick="document.getElementById(\'welcome\').showModal()">Academy welcome</button><label><input id="darkmode" type="checkbox" style="width:auto" '+(d.preferences.dark?'checked':'')+'> Dark mode</label><h2>Local backup</h2><button onclick="exportDemo()">Export demo data</button><p><small>Never enter real student data in this preview.</small></p></article>'}
function exportDemo(){let u=URL.createObjectURL(new Blob([JSON.stringify(personalWorkspace(),null,2)],{type:'application/json'}));let a=document.createElement('a');a.href=u;a.download='academy-demo-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function managementView(){return '<article><h2>Lesson manager · local demo</h2><form id="lessonform"><select name="chapter">'+chapters.map(c=>'<option>'+esc(c)+'</option>').join('')+'</select><input name="title" required placeholder="Lesson title"><input name="topic" placeholder="Topic"><textarea name="summary" placeholder="Teacher-written summary"></textarea><textarea name="description" placeholder="Lesson description"></textarea><input name="video" type="url" placeholder="HTTPS direct video URL"><input name="pdf" type="url" placeholder="HTTPS PDF URL"><button>Add lesson</button></form></article><article><h2>Announcements</h2><form id="announceform"><input name="title" required placeholder="Title"><textarea name="body" required placeholder="Message"></textarea><button>Publish locally</button></form></article>'}
function bindLearning(){document.body.classList.toggle('dark',d.preferences.dark);for(let [id,k] of [['lessonform','lessons'],['announceform','announcements']]){let f=$('#'+id);if(f)f.onsubmit=e=>{e.preventDefault();d[k].push(Object.fromEntries(new FormData(f)));save();render()}}let b=$('#darkmode');if(b)b.onchange=()=>{d.preferences.dark=b.checked;save();render()}}

let focus={duration:25,left:1500,end:0,running:false,goal:''};
function focusView(){return '<article class="focus-room"><small>FOCUS ROOM</small><h2>One task at a time.</h2><div class="focus-ring"><strong id="focusclock">'+formatFocus()+'</strong></div><div class="actions">'+[25,50,5].map(n=>'<button onclick="focusPreset('+n+')">'+n+' min</button>').join('')+'</div><input placeholder="Your study goal" value="'+esc(focus.goal)+'" onchange="focus.goal=this.value"><button onclick="toggleFocus()">'+(focus.running?'Pause':'Start focus')+'</button> <button onclick="focusPreset(focus.duration)">Reset</button><p>'+d.focus.length+' completed sessions</p></article>'}
function focusLeft(){return focus.running?Math.max(0,Math.ceil((focus.end-Date.now())/1000)):focus.left}
function formatFocus(){let n=focusLeft();return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
function focusPreset(n){focus={...focus,duration:n,left:n*60,running:false};render()}
function toggleFocus(){if(focus.running){focus.left=focusLeft();focus.running=false}else{focus.end=Date.now()+(focus.left||focus.duration*60)*1000;focus.running=true}render()}
setInterval(()=>{if(focus.running&&focusLeft()===0){focus.running=false;focus.left=0;d.focus.push({minutes:focus.duration,goal:focus.goal,date:new Date().toISOString()});save();if(page==='Focus Room')render()}if($('#focusclock')){ $('#focusclock').textContent=formatFocus();const ring=$('.focus-ring');if(ring)ring.style.setProperty('--pct',100*focusLeft()/(focus.duration*60)+'%')}},250);
function achievementView(){let badges=[['First reaction','Answer your first question',d.attempts.length>=1],['Practice explorer','Answer 50 questions',d.attempts.length>=50],['Deep focus','Complete a focus session',d.focus.length>0],['Lesson explorer','Complete a lesson',d.lessons.some(l=>l.complete)],...chapters.map(c=>{let a=d.attempts.filter(x=>x.chapter===c);return [c,'80% accuracy over at least 10 attempts',a.length>=10&&a.filter(x=>x.correct).length/a.length>=.8]})];return '<article><h2>Achievement Gallery</h2><p>'+badges.filter(b=>b[2]).length+' / '+badges.length+' unlocked</p><div class="badge-grid">'+badges.map(b=>'<div class="award '+(b[2]?'unlocked':'')+'"><span>'+(b[2]?'★':'◇')+'</span><h3>'+esc(b[0])+'</h3><small>'+esc(b[1])+'</small></div>').join('')+'</div></article>'}
function shelfView(){return '<article><h2>Virtual Bookshelf</h2><p>Your reference collection</p><div class="shelf">'+d.refs.map((r,i)=>'<div><div class="book">'+esc(r.title)+'<p>'+esc(r.edition)+'</p></div><button onclick="favoriteBook('+i+')">'+(r.favorite?'★':'☆')+' Favorite</button>'+safeMedia(r.pdf,'pdf')+'<label>Last page<input type="number" min="1" value="'+Number(r.page||1)+'" onchange="d.refs['+i+'].page=Math.max(1,Number(this.value));save()"></label></div>').join('')+'</div>'+(d.refs.length?'':'<p>Add a reference in Admin to fill your bookshelf.</p>')+'</article>'}
function favoriteBook(i){d.refs[i].favorite=!d.refs[i].favorite;save();render()}
function studioDashboard(){let n=d.attempts.length,p=n?Math.round(d.attempts.filter(a=>a.correct).length/n*100):0;return '<article class="hero"><small>CHEMISTRY ACADEMY</small><h2>Small steps. Big reactions.</h2><p>Build your knowledge, one question at a time.</p><button onclick="navigate(\'Question Bank\')">Start practice →</button></article><div class="metrics"><div class="metric"><small>Accuracy</small><strong>'+(n?p+'%':'—')+'</strong></div><div class="metric"><small>Answered</small><strong>'+n+'</strong></div><div class="metric"><small>Focus sessions</small><strong>'+d.focus.length+'</strong></div></div><article><h2>Your progress</h2>'+chapters.map(c=>{let a=d.attempts.filter(x=>x.chapter===c),v=a.length?Math.round(a.filter(x=>x.correct).length/a.length*100):0;return '<p>'+esc(c)+' · '+(a.length?v+'%':'Not started')+'</p><div class="track"><span style="width:'+v+'%"></span></div>'}).join('')+'</article><div class="chapter-grid">'+chapters.map((c,i)=>'<article><small>CHAPTER '+(i+1)+'</small><h3>'+esc(c)+'</h3><p>'+d.lessons.filter(l=>l.chapter===c&&l.complete).length+' lessons completed</p><button onclick="practiceChapter('+i+')">Practice →</button></article>').join('')+'</div>'}

/* Academy V2: preserves the existing local data and all original modules. */
const icons=['▦','◉','▤','▥','◷','✧','▣','▱','◈','▷','♧','⚙','⊞'];
[...$('#nav').children].forEach((b,i)=>b.dataset.icon=icons[i]);
const flaskArt='<svg viewBox="0 0 250 190" aria-hidden="true" class="hero-art"><defs><linearGradient id="glass" x2="1" y2="1"><stop stop-color="#e4d7ff" stop-opacity=".85"/><stop offset="1" stop-color="#7773ff" stop-opacity=".25"/></linearGradient><linearGradient id="liquid" x2="0" y2="1"><stop stop-color="#e9a1ff"/><stop offset="1" stop-color="#7042dd"/></linearGradient></defs><ellipse cx="124" cy="168" rx="93" ry="12" fill="#121432" opacity=".45"/><path d="M92 25h42v12h-8v48l42 65q8 17-11 17H69q-19 0-10-17l41-65V37h-8z" fill="url(#glass)" stroke="#d7ccff" stroke-width="2"/><path d="M81 117q29-13 65 0l20 34q5 10-10 10H70q-12 0-6-10z" fill="url(#liquid)"/><path d="M109 45v45L78 143" stroke="#fff" opacity=".55" stroke-width="4" fill="none" stroke-linecap="round"/><g fill="#e1c2ff"><circle cx="106" cy="132" r="5"/><circle cx="130" cy="146" r="7"/><circle cx="119" cy="107" r="3"/></g><g stroke="#bcb1ff" stroke-width="4" fill="#a484ff"><path d="M175 47l31-19 20 33-27 21z" fill="none"/><circle cx="175" cy="47" r="9"/><circle cx="206" cy="28" r="12"/><circle cx="226" cy="61" r="7"/><circle cx="199" cy="82" r="10"/></g><g fill="#f3a5ed"><circle cx="49" cy="69" r="5"/><circle cx="72" cy="47" r="3"/><circle cx="180" cy="121" r="4"/></g><path d="M39 106h11m-5.5-5.5v11M161 13h12m-6-6v12" stroke="#fff" stroke-width="2" opacity=".7"/></svg>';
const todayKey=()=>new Date().toLocaleDateString('en-CA');
const dateKey=x=>new Date(x).toLocaleDateString('en-CA');
const xp=()=>d.attempts.filter(x=>x.correct).length*10+d.attempts.length*2+d.focus.filter(x=>x.minutes!==5).length*25+d.lessons.filter(x=>x.complete).length*30;
const titleBlock=(title,desc)=>'<div class="page-title"><div><h1>'+title+'</h1><p>'+desc+'</p></div><span class="mini-pill">GRADE 12 · 2026/27</span></div>';
const chart=()=>{let days=Array.from({length:7},(_,i)=>{let x=new Date();x.setDate(x.getDate()-6+i);let a=d.attempts.filter(y=>dateKey(y.date)===x.toLocaleDateString('en-CA'));return {label:x.toLocaleDateString('en',{weekday:'short'}),total:a.length,correct:a.filter(y=>y.correct).length}});let max=Math.max(4,...days.map(x=>x.total));let pts=k=>days.map((x,i)=>[44+i*84,152-120*x[k]/max]);let path=p=>p.reduce((s,v,i)=>i?s+' C '+(p[i-1][0]+42)+' '+p[i-1][1]+','+(v[0]-42)+' '+v[1]+','+v[0]+' '+v[1]:'M '+v.join(' '),'');let a=path(pts('total')),c=path(pts('correct'));return '<article class="chart-card"><div class="section-head"><h2>Your progress</h2><small>Last 7 days</small></div><div class="chart-legend"><span>● Attempts</span><span>● Correct answers</span></div><svg viewBox="0 0 580 184" role="img" aria-label="Weekly question attempts and correct answers"><defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="#e346b7" stop-opacity=".38"/><stop offset="1" stop-color="#e346b7" stop-opacity="0"/></linearGradient></defs>'+[0,1,2,3,4].map(i=>'<path d="M44 '+(32+i*30)+'H548" stroke="currentColor" opacity=".12"/><text x="12" y="'+(36+i*30)+'" fill="currentColor" opacity=".65" font-size="10">'+Math.round(max*(4-i)/4)+'</text>').join('')+'<path d="'+a+' L548 152 L44 152Z" fill="url(#area)"/><path d="'+a+'" stroke="#e346b7" fill="none" stroke-width="3"/><path d="'+c+'" stroke="#65b6f4" fill="none" stroke-width="3"/>'+days.map((x,i)=>'<circle cx="'+(44+i*84)+'" cy="'+(152-120*x.total/max)+'" r="4" fill="#e346b7"><title>'+x.total+' attempts, '+x.correct+' correct</title></circle><text x="'+(44+i*84)+'" y="175" text-anchor="middle" fill="currentColor" opacity=".65" font-size="11">'+x.label+'</text>').join('')+'</svg>'+(!d.attempts.length?'<small>Start practicing to see your progress here.</small>':'')+'</article>'};
function studioDashboard(){let n=d.attempts.length,correct=d.attempts.filter(a=>a.correct).length;let planned=d.tasks.map((t,i)=>({...t,i})).filter(t=>taskStart(t)&&!t.done&&taskDay(t)===localDay()).sort((a,b)=>taskStart(a).localeCompare(taskStart(b)));return titleBlock('Welcome to Chemistry Academy','A little progress every day adds up.')+'<div class="dashboard-layout"><div><article class="hero v2-hero"><div><small>YOUR LEARNING JOURNEY</small><h2>Master chemistry,<br>step by step.</h2><p>Learn. Practice. Master.</p><button onclick="navigate(\'My Learning\')">Continue learning →</button></div>'+ '<img class="hero-art scientist-art" src="art/3d/professor.webp?v=7" alt="" width="360" height="260">' +'</article><div class="metrics"><div class="metric"><small>Questions answered</small><strong>'+n+'</strong></div><div class="metric"><small>Accuracy</small><strong>'+(n?Math.round(correct/n*100)+'%':'—')+'</strong></div><div class="metric"><small>Total XP</small><strong>'+xp()+'</strong></div></div>'+chart()+'<div class="section-head"><h2>Your chapters</h2><button class="link-button" onclick="navigate(\'My Learning\')">View all →</button></div><div class="chapter-grid">'+chapters.map((c,i)=>{let a=d.attempts.filter(x=>x.chapter===c),p=a.length?Math.round(100*a.filter(x=>x.correct).length/a.length):0;return '<article class="chapter-card"><span class="chapter-icon tone-'+i+'">'+['Fe','⚗','⇌','⚡','⌬'][i]+'</span><small>CHAPTER '+(i+1)+'</small><h3>'+esc(c)+'</h3><div class="track"><span style="width:'+p+'%"></span></div><p><small>'+ (a.length?p+'% accuracy':'Not started')+' · '+a.length+' attempts</small></p><button class="link-button" onclick="practiceChapter('+i+')">Practice chapter →</button></article>'}).join('')+'</div></div><aside class="right-rail"><article><div class="section-head"><h2>Study schedule</h2><span>▣</span></div><small>'+new Date().toLocaleDateString('en',{weekday:'long',month:'short',day:'numeric'})+'</small><div class="timeline">'+(planned.map(t=>'<div class="timeline-item"><time>'+esc(taskStart(t))+(taskEnd(t)?'<small>'+esc(taskEnd(t))+'</small>':'')+'</time><div>'+esc(t.title)+(taskDuration(t)!==null?'<small class="timeline-duration">'+durationLabel(taskDuration(t))+'</small>':'')+'</div></div>').join('')||'<p class="empty">No timed tasks yet.</p>')+'</div><button class="link-button" onclick="navigate(\'Study Planner\')">Plan your study →</button></article><article><div class="section-head"><h2>Daily tasks</h2><small>'+todayTasks().filter(t=>t.done).length+'/'+todayTasks().length+'</small></div>'+ (d.tasks.map((t,i)=>({...t,i})).filter(t=>taskDay(t)===localDay()).map(t=>'<label class="task-card"><input type="checkbox" '+(t.done?'checked':'')+' onchange="d.tasks['+t.i+'].done=this.checked;save();render()"><span>'+esc(t.title)+(taskRange(t)?'<small class="task-range">'+esc(taskRange(t))+'</small>':'')+'</span></label>').join('')||'<p class="empty">Your study tasks appear here.</p>')+'<button class="link-button" onclick="navigate(\'Study Planner\')">Add a task →</button></article><article class="rail-focus"><span class="chapter-icon">◷</span><h2>Time to focus</h2><p>'+d.focus.filter(x=>x.minutes!==5&&dateKey(x.date)===todayKey()).length+' sessions today</p><button onclick="navigate(\'Focus Room\')">Open focus room</button></article></aside></div>'}
function achievementView(){let badges=[['First reaction','Answer your first question',d.attempts.length,1,'⚗'],['Practice explorer','Answer 50 questions',d.attempts.length,50,'✎'],['Deep focus','Complete a focus session',d.focus.filter(x=>x.minutes!==5).length,1,'◷'],['Lesson explorer','Complete a lesson',d.lessons.filter(l=>l.complete).length,1,'▥'],...chapters.map((c,i)=>{let a=d.attempts.filter(x=>x.chapter===c),p=a.length?100*a.filter(x=>x.correct).length/a.length:0;return [c,'80% accuracy over at least 10 attempts',a.length>=10&&p>=80?10:Math.min(9,a.length),10,['Fe','⚗','⇌','⚡','⌬'][i]]})];let earned=badges.filter(b=>b[2]>=b[3]).length;return titleBlock('Achievement Gallery','Collect badges and celebrate your learning milestones.')+'<div class="achievement-layout"><div><div class="section-head"><h2>Your badges</h2><small>'+earned+' of '+badges.length+' unlocked</small></div><div class="badge-grid">'+badges.map((b,i)=>'<div class="award '+(b[2]>=b[3]?'unlocked':'')+'"><div class="award-symbol tone-'+(i%5)+'"><img src="art/badge-'+i+'.svg" alt="" width="78" height="78"></div><h3>'+esc(b[0])+'</h3><small>'+esc(b[1])+'</small><div class="track"><span style="width:'+Math.min(100,100*b[2]/b[3])+'%"></span></div><small>'+(b[2]>=b[3]?'★ Unlocked':'In progress')+'</small></div>').join('')+'</div></div><article class="xp-panel"><div class="trophy">🏆</div><strong>'+xp().toLocaleString()+'</strong><h2>Total XP</h2><div class="track"><span style="width:'+(xp()%250/250*100)+'%"></span></div><p>Level '+(1+Math.floor(xp()/250))+'</p><small>10 XP per correct answer + 2 per attempt; 25 per focus session; 30 per completed lesson.</small></article></div>'}
let soundCtx=null,soundSource=null,soundGain=null,soundMode='',volume=.45;
function stopAmbient(){if(soundSource){try{soundSource.stop()}catch{}soundSource=null}soundMode=''}
async function ambient(mode){if(soundMode===mode){stopAmbient();render();return}stopAmbient();try{soundCtx??=new (window.AudioContext||window.webkitAudioContext)();await soundCtx.resume();let len=soundCtx.sampleRate*4,b=soundCtx.createBuffer(1,len,soundCtx.sampleRate),data=b.getChannelData(0),last=0;for(let i=0;i<len;i++){let w=Math.random()*2-1;last=(last+.03*w)/1.03;data[i]=mode==='White noise'?w*.3:mode==='Ocean waves'?last*5*(.55+.45*Math.sin(i/len*Math.PI*2)):last*3+w*.12}let s=soundCtx.createBufferSource(),g=soundCtx.createGain();s.buffer=b;s.loop=true;g.gain.value=volume;s.connect(g).connect(soundCtx.destination);s.start();soundSource=s;soundGain=g;soundMode=mode;render()}catch{alert('Audio is unavailable in this browser.')}}
function setVolume(v){volume=Number(v)/100;if(soundGain)soundGain.gain.value=volume;let el=$('#volume-label');if(el)el.textContent=v+'%'}
function focusView(){let rows=d.focus.filter(x=>x.minutes!==5&&dateKey(x.date)===todayKey()),mins=rows.reduce((s,x)=>s+Number(x.minutes),0);return titleBlock('Focus Room','A distraction-free space for deep work.')+'<div class="focus-layout"><article class="focus-room"><div class="section-head"><h2>Pomodoro timer</h2><small>'+(focus.duration===5?'Break':'Focus')+'</small></div><div class="focus-ring" style="--pct:'+100*focusLeft()/(focus.duration*60)+'%"><div><span>◷</span><strong id="focusclock">'+formatFocus()+'</strong><small>'+(focus.duration===5?'Break time':'Focus time')+'</small></div></div><div class="actions">'+[25,50,5].map(n=>'<button class="'+(focus.duration===n?'':'secondary')+'" onclick="focusPreset('+n+')">'+(n===5?'5 min break':n+' min')+'</button>').join('')+'</div><div class="actions timer-buttons"><button onclick="toggleFocus()">'+(focus.running?'Ⅱ Pause':'▷ Start focus')+'</button><button class="secondary" onclick="focusPreset(focus.duration)">↻ Reset</button></div><label class="goal-field">Session goal<input placeholder="What are you studying?" value="'+esc(focus.goal)+'" onchange="focus.goal=this.value"></label></article><div><article><h2>Ambient sounds</h2><small>Synthesized soundscapes · optional</small><div class="sound-list">'+['Rain','White noise','Ocean waves'].map(x=>'<button class="'+(soundMode===x?'selected':'secondary')+'" onclick="ambient(\''+x+'\')">'+(soundMode===x?'Ⅱ':'▷')+'　'+x+'</button>').join('')+'</div><label>Volume <span id="volume-label">'+Math.round(volume*100)+'%</span><input type="range" min="0" max="100" value="'+Math.round(volume*100)+'" oninput="setVolume(this.value)"></label></article><article><h2>Today’s stats</h2><div class="stat-line">Focus sessions <strong>'+rows.length+'</strong></div><div class="stat-line">Total focus time <strong>'+mins+' min</strong></div><div class="stat-line">Tasks completed <strong>'+d.tasks.filter(t=>t.done).length+'</strong></div></article></div></div>'}
let libraryFilter='all',libraryQuery='';
d.readingDays??=[];
function streak(){let days=new Set(d.readingDays),n=0,x=new Date();if(!days.has(todayKey()))x.setDate(x.getDate()-1);while(days.has(x.toLocaleDateString('en-CA'))&&n<3660){n++;x.setDate(x.getDate()-1)}return n}
function readingPage(i,v){let x=d.refs[i],p=Math.max(1,Math.floor(Number(v)||1));if(Number(x.pages)>0)p=Math.min(p,Number(x.pages));if(p!==Number(x.page||1)){x.page=p;x.lastRead=new Date().toISOString();if(!d.readingDays.includes(todayKey()))d.readingDays.push(todayKey());save()}render()}
function coverMarkup(x){let cover='';try{let u=new URL(x.cover);if(u.protocol==='https:')cover='<img class="official-cover" src="'+esc(u.href)+'" alt="'+esc(x.title)+' cover" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">'}catch{}return '<div class="book tone-'+(x.i%5)+'"><small>CHEMISTRY ACADEMY</small><strong>'+esc(x.title)+'</strong><img class="book-decoration" src="art/badge-'+(4+x.i%5)+'.svg" alt=""><p>'+esc(x.edition)+'</p>'+cover+'</div>'}

function shelfView(){let r=d.refs,reading=r.filter(x=>Number(x.page)>1),fav=r.filter(x=>x.favorite);let show=r.map((x,i)=>({...x,i})).filter(x=>(libraryFilter!=='saved'||x.favorite)&&[x.title,x.chapter,x.edition].join(' ').toLowerCase().includes(libraryQuery.toLowerCase()));return titleBlock('Virtual Bookshelf','Your personal chemistry reading space.')+'<div class="metrics library-metrics"><div class="metric"><small>Reading streak</small><strong>'+streak()+' days</strong></div><div class="metric"><small>Study materials</small><strong>'+r.length+'</strong></div><div class="metric"><small>Currently reading</small><strong>'+reading.length+'</strong></div><div class="metric"><small>Saved books</small><strong>'+fav.length+'</strong></div></div><article><div class="section-head"><h2>Reference library</h2><button class="link-button" onclick="location.assign(\'./accounts.html\')">+ Add reference</button></div><div class="library-controls"><button class="'+(libraryFilter==='all'?'':'secondary')+'" onclick="libraryFilter=\'all\';render()">All materials</button><button class="'+(libraryFilter==='saved'?'':'secondary')+'" onclick="libraryFilter=\'saved\';render()">★ Saved</button><input id="book-search" placeholder="Search books, chapters…" value="'+esc(libraryQuery)+'" oninput="libraryQuery=this.value;render();let e=document.getElementById(\'book-search\');e.focus();e.setSelectionRange(e.value.length,e.value.length)"></div><div class="shelf">'+show.map((x,i)=>'<div class="book-entry">'+coverMarkup(x)+'<h3>'+esc(x.title)+'</h3><small>'+esc(x.chapter)+'</small><button class="secondary" onclick="favoriteBook('+x.i+')">'+(x.favorite?'★ Saved':'☆ Save')+'</button>'+safeMedia(x.pdf,'pdf')+'<label>Last page<input type="number" min="1" value="'+Math.max(1,Number(x.page)||1)+'" onchange="readingPage('+x.i+',this.value)"></label>'+(Number(x.pages)>0?'<div class="track"><span style="width:'+Math.min(100,100*Number(x.page||1)/Number(x.pages))+'%"></span></div><small>'+Math.min(100,Math.round(100*Number(x.page||1)/Number(x.pages)))+'% read</small>':'')+'</div>').join('')+'</div>'+(!show.length?'<div class="empty library-empty">No matching references. Published files appear in the resources section below.</div>':'')+'</article>'}


/* V3 learning intelligence — local preview, no fabricated cohort data */
for(const k of ['mistakes','questionReports','teacherDrafts','rewards','studyDays'])d[k]??=[];
d.v3??={examDate:'',dailyMinutes:60,fontSize:100};
const localDay=(x=new Date())=>{const t=new Date(x);return isNaN(t)?'':t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')};
const qid=q=>q.id||(q.id=cryptoId());
function cryptoId(){return globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)}
hydrateQuestions();
const percent=(n,t)=>t?Math.round(100*n/t):0;
const metric=(label,value,extra='')=>'<div class="metric"><small>'+label+'</small><strong>'+value+'</strong><small>'+extra+'</small></div>';
const navBtn=(p,label)=>'<button class="secondary" onclick="navigate(\''+p+'\')">'+label+'</button>';
const topicStats=()=>{let m=new Map();for(let x of [...d.questions,...d.lessons,...d.attempts]){if(!x.chapter||!x.topic)continue;let key=x.chapter+' / '+x.topic;if(!m.has(key))m.set(key,{chapter:x.chapter,topic:x.topic,n:0,correct:0});}for(let a of d.attempts){let x=m.get(a.chapter+' / '+a.topic);if(x){x.n++;x.correct+=Number(!!a.correct)}}return [...m.values()].map(x=>({...x,p:percent(x.correct,x.n)}))};
const dueCards=()=>d.cards.filter(c=>!c.due||c.due<=Date.now());
const unresolved=()=>d.mistakes.filter(m=>!m.resolved);
const weekStart=()=>{let x=new Date();x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x.getTime()};
const studyDates=()=>new Set([...d.attempts,...d.focus.filter(f=>f.minutes!==5),...d.exams,...d.studyDays.map(date=>({date}))].map(x=>localDay(x.date)).filter(Boolean));
const streakV3=()=>{let s=studyDates(),x=new Date(),n=0;if(!s.has(localDay(x)))x.setDate(x.getDate()-1);while(s.has(localDay(x))&&n<3660){n++;x.setDate(x.getDate()-1)}return n};
function activityGrid(){let s=studyDates();return '<div class="activity-grid">'+Array.from({length:84},(_,i)=>{let x=new Date();x.setDate(x.getDate()-83+i);let t=localDay(x);return '<span class="'+(s.has(t)?'studied':'')+'" title="'+t+(s.has(t)?' · Study activity':' · No activity')+'"></span>'}).join('')+'</div><small>Last 12 weeks · recorded activity, not study duration</small>'}
function heatmap(){let rows=topicStats();return '<article><div class="section-head"><h2>Knowledge heatmap</h2><small>At least 5 attempts for an estimate</small></div><div class="heat-legend"><span>Not started</span><span>Limited evidence</span><span>Needs review</span><span>Strong</span></div>'+chapters.map((c,i)=>{let a=rows.filter(t=>t.chapter===c);return '<div class="heat-row"><strong>'+esc(c)+'</strong><div>'+ (a.map(t=>'<span class="heat-cell '+(!t.n?'unseen':t.n<5?'limited':t.p<80?'weak':'strong')+'" title="'+esc(t.topic)+' · '+t.n+' attempts">'+esc(t.topic)+'<small>'+(t.n?t.p+'% · '+t.n:'No attempts')+'</small></span>').join('')||'<small>No topics authored yet</small>')+'</div></div>'}).join('')+'</article>'}
function roadmapView(){return titleBlock('Learning Roadmap','Five chapters. One step at a time.')+'<div class="roadmap">'+chapters.map((c,i)=>{let ls=d.lessons.filter(l=>l.chapter===c),qs=d.questions.filter(q=>q.chapter===c),a=d.attempts.filter(x=>x.chapter===c),p=percent(ls.filter(l=>l.complete).length,ls.length);return '<article class="roadmap-node"><span class="roadmap-number tone-'+i+'">'+(i+1)+'</span><div><h2>'+esc(c)+'</h2><p>'+ls.filter(l=>l.complete).length+'/'+ls.length+' lessons · '+qs.length+' questions available</p><div class="track"><span style="width:'+p+'%"></span></div><small>'+(a.length?percent(a.filter(x=>x.correct).length,a.length)+'% practice accuracy · '+a.length+' attempts':'No practice evidence')+'</small><p>'+navBtn('My Learning','Lessons')+' <button onclick="practiceChapter('+i+')">Chapter practice →</button></p></div></article>'}).join('')+'</div>'+heatmap()}
function startIds(ids){if(!ids.length){alert('No matching teacher-authored questions.');return}session={ids,pos:0};idx=ids[0];answered=false;selected=null;resetQuestionTools();navigate('Question Bank')}
function coachView(){let weak=topicStats().filter(t=>t.n&&t.p<80).sort((a,b)=>a.p-b.p),newQs=d.questions.filter(q=>!q.used).length;let m=Math.max(15,Math.min(240,Number(d.v3.dailyMinutes)||60)),due=dueCards().length;return titleBlock('Smart Study Coach','Personalized local recommendations · not an AI prediction.')+'<article class="hero v2-hero"><div><small>YOUR DAILY PLAN</small><h2>Make today count.</h2><p>Set your time and study the topics that need attention.</p></div><img class="hero-art scientist-art" src="art/3d/professor.webp?v=7" alt=""></article><article><label>Available study minutes<input type="number" min="15" max="240" value="'+m+'" onchange="d.v3.dailyMinutes=Math.max(15,Math.min(240,Number(this.value)||60));save();render()"></label><div class="coach-grid">'+[['Review mistakes',Math.round(m*.3),unresolved().length,'Mistake Notebook'],['Recall and flashcards',Math.round(m*.25),due,'Revision Center'],['Learn and practice',m-Math.round(m*.3)-Math.round(m*.25),newQs,'Learning Roadmap']].map(x=>'<div class="metric"><small>'+x[0]+'</small><strong>'+x[1]+' min</strong><p>'+x[2]+' available items</p>'+navBtn(x[3],'Open →')+'</div>').join('')+'</div></article><article><h2>Priority topics</h2>'+ (weak.slice(0,5).map(t=>'<p>'+esc(t.chapter)+' · '+esc(t.topic)+' — '+t.p+'% ('+t.n+' attempts'+(t.n<5?', limited evidence':'')+')</p>').join('')||'<p>Practice some questions to receive topic recommendations.</p>')+'</article>'+heatmap()}
let confidence='',crossed=new Set(),questionStart=Date.now(),questionToken='',highlightMode=false;
function resetQuestionTools(){confidence='';crossed=new Set();questionStart=Date.now();questionToken='';highlightMode=false}
function currentToken(){return session?session.ids.join(',')+':'+session.pos:''}
const originalPractice=practiceView, originalAnswer=answer, originalNext=nextPractice, originalChapter=practiceChapter, originalExamFinish=finishExam;
practiceChapter=function(i){resetQuestionTools();originalChapter(i)};
nextPractice=function(){if(answered)resetQuestionTools();originalNext()};
function safeHTTPS(s){try{let u=new URL(s);return u.protocol==='https:'?esc(u.href):''}catch{return ''}}
function addFlashFromQuestion(i){let q=d.questions[i];if(!q)return;if(!d.cards.some(c=>c.questionId===qid(q))){d.cards.push({front:q.stem,back:q['o'+q.correct]+'\n'+q.explanation,questionId:qid(q),due:0,interval:0});save();alert('Flashcard added.')}else alert('Already in your flashcards.')}
function crossOption(i){if(answered)return;crossed.has(i)?crossed.delete(i):crossed.add(i);render()}
function highlightSelection(){let s=globalThis.getSelection?.(),h=$('#question-stem');if(!s||!h||!s.rangeCount||!h.contains(s.anchorNode)||!h.contains(s.focusNode)||s.isCollapsed)return;let q=d.questions[idx],t=s.toString().trim();if(t){q.highlight=t.slice(0,400);save();render()}}
function stemMarkup(q){let s=String(q.stem||''),h=q.highlight,i=h?s.indexOf(h):-1;return i<0?esc(s):esc(s.slice(0,i))+'<mark>'+esc(h)+'</mark>'+esc(s.slice(i+h.length))}
function reportQuestion(i){let reason=prompt('Describe the possible problem with this question:');if(reason&&reason.trim()){d.questionReports.push({questionId:qid(d.questions[i]),reason:reason.trim().slice(0,1000),date:new Date().toISOString(),status:'local draft'});save();alert('Report saved locally; not sent to a teacher.')}}
function teacherNote(i){let text=prompt('Write your question for the teacher:');if(text&&text.trim()){d.teacherDrafts.push({questionId:qid(d.questions[i]),text:text.trim().slice(0,1000),date:new Date().toISOString()});save();alert('Draft saved locally; teacher messaging is not connected.')}}
function relatedLesson(i){let q=d.questions[i];let j=d.lessons.findIndex(l=>l.chapter===q.chapter&&l.topic===q.topic);if(j<0)j=d.lessons.findIndex(l=>l.chapter===q.chapter);if(j>=0){openLesson=j;navigate('My Learning')}else{alert('No related lesson has been authored yet.');}}
practiceView=function(){if(!session)return originalPractice().replace('<form id="practiceform">','<form id="practiceform">'+practiceFilters())+'<article><h2>Practice smarter</h2>'+navBtn('Mistake Notebook','Review mistakes')+' '+navBtn('Revision Center','Due revision')+'</article>';let q=d.questions[idx];if(!q)return originalPractice();let token=currentToken();if(token!==questionToken){questionToken=token;questionStart=Date.now();confidence='';crossed=new Set()}let visual=safeHTTPS(q.visual);return '<article class="qb-card"><div class="section-head"><small>QUESTION '+(session.pos+1)+' OF '+session.ids.length+'</small><small id="question-elapsed">0:00</small><button class="secondary" onclick="session=null;render()">Exit</button></div><div class="track"><span style="width:'+100*(session.pos+1)/session.ids.length+'%"></span></div><div class="q-toolbar"><button class="secondary" onclick="toggleMark()">'+(q.marked?'★ Marked':'☆ Mark')+'</button><button class="secondary" onclick="highlightSelection()">Highlight selection</button><button class="secondary" onclick="delete d.questions[idx].highlight;save();render()">Clear highlight</button><button class="secondary" onclick="reportQuestion(idx)">Report issue</button></div><small>'+esc(q.chapter)+' · '+esc(q.topic)+' · '+esc(q.difficulty)+'</small><h2 id="question-stem">'+stemMarkup(q)+'</h2>'+questionImages(q)+(q.written?writtenPractice(q)+'<button onclick="reviewWritten()" '+(answered?'disabled':'')+'>'+ (answered?'Reviewed':'Mark reviewed')+'</button>':questionOptions(q).map(i=>'<div class="option-row"><button class="option '+(answered?(i===Number(q.correct)?'right':i===selected?'wrong':''):'')+(crossed.has(i)?' crossed':'')+'" '+(answered?'disabled':'')+' onclick="answer('+i+')"><b>'+String.fromCharCode(65+i)+'</b>'+esc(q['o'+i])+'</button><button class="secondary strike" title="Eliminate option" aria-label="Eliminate option '+String.fromCharCode(65+i)+'" '+(answered?'disabled':'')+' onclick="crossOption('+i+')">╱</button></div>').join('')+(!answered?'<label>Confidence (optional)<select onchange="confidence=this.value"><option value="">Choose confidence</option>'+['Low','Medium','High'].map(x=>'<option '+(confidence===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label>':'') )+'</article>'+(answered&&!q.written?'<article><h2>'+(selected===Number(q.correct)?'Correct!':'Review this concept')+'</h2><p>'+esc(q.explanation)+'</p>'+(visual?'<img class="explanation-image" src="'+visual+'" alt="Teacher-provided explanation illustration" loading="lazy">':'')+questionOptions(q).filter(i=>q['r'+i]).map(i=>'<details><summary>'+esc(q['o'+i])+'</summary><p>'+esc(q['r'+i])+'</p></details>').join('')+'<h3'+(q.objective?'':' hidden')+'>Educational objective</h3><p '+(q.objective?'':'hidden')+'>'+esc(q.objective)+'</p><small>Reference: '+esc(q.reference)+'</small><div class="q-toolbar"><button onclick="addFlashFromQuestion(idx)">+ Flashcard</button><button class="secondary" onclick="relatedLesson(idx)">Related lesson</button><button class="secondary" onclick="teacherNote(idx)">Draft teacher question</button></div><p><small>Class answer statistics and live discussion require connected accounts.</small></p></article>':'')+'<article><label>Personal note<textarea onchange="d.questions[idx].note=this.value;save()">'+esc(q.note||'')+'</textarea></label><button onclick="nextPractice()" '+(!answered?'disabled':'')+'>'+(session.pos+1===session.ids.length?'Finish session':'Next question →')+'</button></article>'};
answer=function(i){if(answered||!d.questions[idx])return;let q=d.questions[idx],correct=i===Number(q.correct),elapsed=Math.max(0,Math.round((Date.now()-questionStart)/1000)),conf=confidence;originalAnswer(i);let a=d.attempts.at(-1);Object.assign(a,{questionId:qid(q),selected:i,difficulty:q.difficulty,seconds:elapsed,confidence:conf});if(!correct){let m=d.mistakes.find(m=>m.questionId===qid(q)&&!m.resolved);if(!m)d.mistakes.push({questionId:qid(q),reason:'Unclassified',date:a.date,resolved:false,count:1});else{m.count++;m.date=a.date}}save();render()};
setInterval(()=>{let e=$('#question-elapsed');if(e&&!answered){let s=Math.floor((Date.now()-questionStart)/1000);e.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}},1000);
function mistakeView(){let list=d.mistakes.map((m,i)=>({...m,i,q:d.questions.find(q=>q.id===m.questionId)})).filter(m=>m.q);return titleBlock('Mistake Notebook','Turn every mistake into a learning opportunity.')+'<div class="metrics">'+metric('Open mistakes',unresolved().length)+metric('Reviewed',d.mistakes.filter(m=>m.resolved).length)+metric('Incorrect attempts',d.attempts.filter(a=>!a.correct).length)+'</div><article><button onclick="retryMistakes()">Retry open mistakes</button><p><small>Questions answered before V3 may not have a recorded question ID.</small></p></article>'+ (list.map(m=>'<article><small>'+esc(m.q.chapter)+' · '+m.count+' recorded errors</small><h3>'+esc(m.q.stem)+'</h3><details><summary>Review explanation</summary><p>'+esc(m.q.explanation)+'</p></details><label>Reason<select onchange="d.mistakes['+m.i+'].reason=this.value;save()">'+['Unclassified','Concept gap','Forgot information','Calculation error','Rushed','Misread question'].map(x=>'<option '+(m.reason===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label><button onclick="d.mistakes['+m.i+'].resolved=!d.mistakes['+m.i+'].resolved;save();render()">'+(m.resolved?'Reopen':'Mark reviewed')+'</button></article>').join('')||'<article>No mistakes recorded yet. Practice to build your notebook.</article>')}
function retryMistakes(){let ids=new Set(unresolved().map(m=>m.questionId));startIds(d.questions.map((q,i)=>ids.has(q.id)?i:-1).filter(i=>i>=0))}
function revisionView(){return titleBlock('Smart Revision Center','Review due flashcards and revisit incorrect questions.')+'<div class="metrics">'+metric('Due flashcards',dueCards().length)+metric('Open mistakes',unresolved().length)+metric('Total cards',d.cards.length)+'</div><article><h2>Recall queue</h2>'+navBtn('Flashcards','Start flashcards')+' <button onclick="retryMistakes()">Retry mistakes</button></article>'+dueCards().slice(0,10).map(c=>'<article><details><summary>'+esc(c.front)+'</summary><p>'+esc(c.back)+'</p><button onclick="rateCard('+d.cards.indexOf(c)+',false)">Again</button> <button onclick="rateCard('+d.cards.indexOf(c)+',true)">Know it</button></details></article>').join('')}
finishExam=function(){let before=d.exams.length;originalExamFinish();if(d.exams.length>before){d.exams.at(-1).date=new Date().toISOString();save()}};
function readinessView(){let l=d.lessons,done=l.filter(x=>x.complete).length,n=d.questions.length,used=d.questions.filter(q=>q.used).length,days=d.v3.examDate?Math.max(0,Math.ceil((new Date(d.v3.examDate+'T00:00:00')-new Date(localDay()+'T00:00:00'))/86400000)):null;return titleBlock('Exam Readiness Center','A progress overview, not a predicted exam grade.')+'<article><label>Target exam date<input type="date" value="'+esc(d.v3.examDate)+'" onchange="d.v3.examDate=this.value;save();render()"></label><h2>'+(days===null?'Choose your exam date':days+' days remaining')+'</h2></article><div class="metrics">'+metric('Authored lessons completed',l.length?percent(done,l.length)+'%':'—',done+'/'+l.length)+metric('Question bank coverage',n?percent(used,n)+'%':'—',used+'/'+n)+metric('Mock exams',d.exams.length)+'</div><article><h2>Mock exam results</h2>'+ (d.exams.slice().reverse().map(e=>'<p>'+esc(e.date?localDay(e.date):'Earlier session')+' · '+e.score+'/'+e.total+' · '+percent(e.score,e.total)+'%</p>').join('')||'<p>No mock exams completed.</p>')+navBtn('Mock Exams','Start timed mock')+'</article>'+heatmap()}
function intelligenceReport(){let timed=d.attempts.filter(a=>Number.isFinite(a.seconds)),avg=timed.length?Math.round(timed.reduce((s,a)=>s+a.seconds,0)/timed.length):null;let start=weekStart(),weekly=d.attempts.filter(a=>new Date(a.date).getTime()>=start),monthly=d.attempts.filter(a=>localDay(a.date).slice(0,7)===localDay().slice(0,7));return '<div class="metrics">'+metric('Avg. answer time',avg===null?'—':avg+' sec',timed.length+' timed attempts')+metric('Study streak',streakV3()+' days')+metric('This week',weekly.length+' attempts')+'</div><article><h2>Difficulty & confidence</h2>'+['Easy','Medium','Hard'].map(x=>{let a=d.attempts.filter(a=>a.difficulty===x);return '<p>'+x+' · '+(a.length?percent(a.filter(a=>a.correct).length,a.length)+'% correct':'No data')+' · '+a.length+' attempts</p>'}).join('')+['Low','Medium','High'].map(x=>{let a=d.attempts.filter(a=>a.confidence===x);return '<p>'+x+' confidence · '+(a.length?percent(a.filter(a=>a.correct).length,a.length)+'% correct':'No data')+'</p>'}).join('')+'</article>'+heatmap()+'<article><h2>Study activity</h2>'+activityGrid()+'</article><article><h2>Weekly & monthly report</h2><textarea readonly rows="5">This week: '+weekly.length+' attempts; '+(weekly.length?percent(weekly.filter(a=>a.correct).length,weekly.length)+'% correct':'no accuracy data')+'.\nThis month: '+monthly.length+' attempts; '+(monthly.length?percent(monthly.filter(a=>a.correct).length,monthly.length)+'% correct':'no accuracy data')+'.\nStudy streak: '+streakV3()+' days.\nLocal personal report; no class ranking.</textarea></article>'}
const originalReports=reportsView;reportsView=()=>titleBlock('Student Intelligence','Measure progress with evidence.')+intelligenceReport()+originalReports();
function challenges(){let start=weekStart(),a=d.attempts.filter(x=>new Date(x.date).getTime()>=start),f=d.focus.filter(x=>x.minutes!==5&&new Date(x.date).getTime()>=start),e=d.exams.filter(x=>new Date(x.date).getTime()>=start),days=[...studyDates()].filter(x=>new Date(x+'T00:00:00').getTime()>=start),week=localDay(new Date(start));let goals=[['Practice 50 questions',a.length,50],['Complete 3 focus sessions',f.length,3],['Study on 5 days',days.length,5],['Finish a mock exam',e.length,1]];return '<article><div class="section-head"><h2>Weekly challenges</h2><small>Week of '+week+'</small></div>'+goals.map((g,i)=>'<div class="challenge"><strong>'+g[0]+'</strong><small>'+Math.min(g[1],g[2])+'/'+g[2]+'</small><div class="track"><span style="width:'+Math.min(100,percent(g[1],g[2]))+'%"></span></div>'+(g[1]>=g[2]?'<button '+(d.rewards.includes(week+':'+i)?'disabled':'')+' onclick="claimReward('+i+')">'+(d.rewards.includes(week+':'+i)?'✓ Collected':'Open reward chest')+'</button>':'')+'</div>').join('')+'<p>Academic rank: '+['Explorer','Scientist','Scholar','Master'][Math.min(3,Math.floor(xp()/500))]+' · '+d.rewards.length+' digital rewards collected</p></article>'}
function claimReward(i){let start=weekStart(),n=[d.attempts.filter(x=>new Date(x.date).getTime()>=start).length,d.focus.filter(x=>x.minutes!==5&&new Date(x.date).getTime()>=start).length,[...studyDates()].filter(x=>new Date(x+'T00:00:00').getTime()>=start).length,d.exams.filter(x=>new Date(x.date).getTime()>=start).length][i],goal=[50,3,5,1][i],k=localDay(new Date(start))+':'+i;if(n>=goal&&!d.rewards.includes(k)){d.rewards.push(k);save();render();alert('Achievement unlocked!')}}
const originalAch=achievementView;achievementView=()=>originalAch()+challenges();
let openLesson=-1;
function chooseLesson(i){openLesson=i;render()}
function noteAt(i){let v=$('#lesson-video'),t=Math.floor(v?.currentTime||0),text=prompt('Note at '+Math.floor(t/60)+':'+String(t%60).padStart(2,'0'));if(text&&text.trim()){(d.lessons[i].notes??=[]).push({time:t,text:text.trim().slice(0,2000)});save();render()}}
function seekLesson(t){let v=$('#lesson-video');if(v){v.currentTime=t;v.play().catch(()=>{})}}
learningView=function(){let l=d.lessons[openLesson];return titleBlock('Smart Learning Player','Learn, take notes, and resume where you left off.')+'<div class="player-layout"><article><h2>'+(l?esc(l.title):'Choose a lesson')+'</h2>'+(l?'<p>'+esc(l.description)+'</p>'+(safeHTTPS(l.video)?'<video id="lesson-video" controls preload="metadata" playsinline src="'+safeHTTPS(l.video)+'"></video>':'<p>No direct video supplied.</p>')+'<label>Playback speed<select onchange="if(document.getElementById(\'lesson-video\'))document.getElementById(\'lesson-video\').playbackRate=Number(this.value)">'+[.75,1,1.25,1.5,2].map(x=>'<option value="'+x+'" '+(x===1?'selected':'')+'>'+x+'×</option>').join('')+'</select></label>'+safeMedia(l.pdf,'pdf')+'<h3>Lecture summary</h3><p>'+esc(l.summary||l.description||'No teacher summary yet.')+'</p><button onclick="completeLesson('+openLesson+')">'+(l.complete?'Mark incomplete':'Mark completed')+'</button> <button class="secondary" onclick="noteAt('+openLesson+')">+ Timestamp note</button><button class="secondary" onclick="lessonQuiz('+openLesson+')">Related quiz</button><button class="secondary" onclick="draftLessonQuestion('+openLesson+')">Ask teacher (draft)</button><h3>Timestamp notes</h3>'+ (l.notes||[]).map(n=>'<p><button class="secondary" onclick="seekLesson('+Number(n.time)+')">'+Math.floor(n.time/60)+':'+String(n.time%60).padStart(2,'0')+'</button> '+esc(n.text)+'</p>').join(''):'<p>Teacher-authored lessons appear in the chapter list.</p>')+'</article><article><h2>Chapter curriculum</h2>'+chapters.map(c=>'<h3>'+esc(c)+'</h3>'+d.lessons.map((l,i)=>l.chapter===c?'<button class="lesson-link '+(i===openLesson?'selected':'secondary')+'" onclick="chooseLesson('+i+')">'+(l.complete?'✓ ':'▷ ')+esc(l.title)+'</button>':'').join('')).join('')+'</article></div>'};
function lessonQuiz(i){let l=d.lessons[i],ids=d.questions.map((q,j)=>q.chapter===l.chapter&&(!l.topic||q.topic===l.topic)?j:-1).filter(j=>j>=0);startIds(ids.slice(0,5))}
function draftLessonQuestion(i){let t=prompt('Write your question about the lesson:');if(t&&t.trim()){d.teacherDrafts.push({lessonId:i,text:t.trim().slice(0,1000),date:new Date().toISOString()});save();alert('Draft saved locally; not sent.')}} 
function bindVideo(){let v=$('#lesson-video'),l=d.lessons[openLesson];if(!v||!l)return;v.onloadedmetadata=()=>{if(l.position&&Number.isFinite(v.duration))v.currentTime=Math.min(l.position,Math.max(0,v.duration-1))};v.ontimeupdate=()=>{if(Math.abs((l.position||0)-v.currentTime)>=5){l.position=v.currentTime;save()}};v.onpause=()=>{l.position=v.currentTime;save()}}
let calendarOffset=0;

function taskStart(t){return t.startTime||t.time||''}
function taskEnd(t){return t.endTime||''}
function validTime(t){return /^([01]\d|2[0-3]):[0-5]\d$/.test(t)}
function minuteOf(t){return validTime(t)?Number(t.slice(0,2))*60+Number(t.slice(3)):null}
function taskDuration(t){let a=minuteOf(taskStart(t)),b=minuteOf(taskEnd(t));return a!==null&&b!==null&&b>a?b-a:null}
function durationLabel(n){return n===null?'':(n>=60?Math.floor(n/60)+'h ':'')+(n%60?n%60+'m':n<60?'0m':'')}
function taskRange(t){let a=taskStart(t),b=taskEnd(t);return a+(b?' – '+b:'')}
function taskDay(t){return t.day||localDay()}
function todayTasks(){return d.tasks.filter(t=>taskDay(t)===localDay())}
function taskFormFields(t={}){return '<label>Task title<input name="title" required maxlength="250" placeholder="e.g. Revise organic chemistry" value="'+esc(t.title||'')+'"></label><label>Date<input name="day" type="date" value="'+esc(taskDay(t))+'" required></label><div class="task-time-fields"><label>Start time<input name="startTime" type="time" value="'+esc(taskStart(t))+'"></label><label>End time<input name="endTime" type="time" value="'+esc(taskEnd(t))+'"></label></div><small class="duration-preview" aria-live="polite">'+(taskDuration(t)===null?'Optional · choose both times to calculate duration.':'Duration: '+durationLabel(taskDuration(t)))+'</small><p class="task-error" role="alert"></p>'}
function readTaskForm(f){let row=Object.fromEntries(new FormData(f));row.title=String(row.title||'').trim();if(!row.title)throw Error('Enter a task title.');if(!row.day||! /^\d{4}-\d{2}-\d{2}$/.test(row.day))throw Error('Choose a date.');if(row.startTime&&!validTime(row.startTime)||row.endTime&&!validTime(row.endTime))throw Error('Enter valid times.');if(row.endTime&&!row.startTime)throw Error('Choose a start time first.');if(row.endTime&&minuteOf(row.endTime)<=minuteOf(row.startTime))throw Error('End time must be later than start time on the same day.');return {...row,time:row.startTime}}
function bindTaskForm(f,i){if(!f)return;let preview=f.querySelector('.duration-preview'),error=f.querySelector('.task-error');let update=()=>{let a=f.elements.startTime.value,b=f.elements.endTime.value,n=taskDuration({startTime:a,endTime:b});preview.textContent=n===null?'Optional · choose both times to calculate duration.':'Duration: '+durationLabel(n);error.textContent=b&&(!a||minuteOf(b)<=minuteOf(a))?'End time must be later than start time.':''};f.elements.startTime.addEventListener('input',update);f.elements.endTime.addEventListener('input',update);f.onsubmit=e=>{e.preventDefault();try{let row=readTaskForm(f);if(i===null)d.tasks.push({...row,done:false});else d.tasks[i]={...d.tasks[i],...row};save();render()}catch(e){error.textContent=e.message}}}
function plannerV3(){let x=new Date();x.setDate(1);x.setMonth(x.getMonth()+calendarOffset);let y=x.getFullYear(),m=x.getMonth(),n=new Date(y,m+1,0).getDate(),offset=(x.getDay()+6)%7;let total=todayTasks().reduce((s,t)=>s+(taskDuration(t)||0),0);let sorted=d.tasks.map((t,i)=>({t,i})).sort((a,b)=>(taskDay(a.t)+taskStart(a.t)).localeCompare(taskDay(b.t)+taskStart(b.t)));return titleBlock('Smart Study Calendar','Plan your study sessions and daily goals.')+'<article><div class="section-head"><h2>Add study task</h2><small>Today: '+(total?durationLabel(total):'No timed duration')+'</small></div><form id="task">'+taskFormFields()+'<button>Add task</button></form></article><article><div class="section-head"><button class="secondary" onclick="calendarOffset--;render()">←</button><h2>'+x.toLocaleDateString('en',{month:'long',year:'numeric'})+'</h2><button class="secondary" onclick="calendarOffset++;render()">→</button></div><div class="calendar">'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(s=>'<small>'+s+'</small>').join('')+Array.from({length:offset},()=>'<span></span>').join('')+Array.from({length:n},(_,i)=>{let k=localDay(new Date(y,m,i+1)),t=d.tasks.filter(t=>taskDay(t)===k).sort((a,b)=>taskStart(a).localeCompare(taskStart(b)));return '<div class="calendar-day '+(k===localDay()?'today':'')+'"><strong>'+(i+1)+'</strong>'+t.slice(0,2).map(t=>'<small title="'+esc(taskRange(t)+' '+t.title)+'">'+esc(taskRange(t))+' '+esc(t.title)+'</small>').join('')+(t.length>2?'<small>+'+(t.length-2)+' more</small>':'')+'</div>'}).join('')+'</div></article><article><h2>All tasks</h2>'+(sorted.map(({t,i})=>'<div class="scheduled-task"><div class="task-summary"><label><input type="checkbox" '+(t.done?'checked':'')+' onchange="d.tasks['+i+'].done=this.checked;save();render()"> <strong>'+esc(t.title)+'</strong></label><small>'+esc(taskDay(t))+(taskRange(t)?' · '+esc(taskRange(t)):'')+(taskDuration(t)!==null?' · '+durationLabel(taskDuration(t)):'')+'</small></div><details><summary>Edit task</summary><form id="edit-task-'+i+'">'+taskFormFields(t)+'<div class="actions"><button>Save changes</button><button type="button" class="secondary" onclick="removeTask('+i+')">Remove</button></div></form></details></div>').join('')||'<p class="empty">No study tasks yet.</p>')+'</article>'}
function removeTask(i){if(confirm('Remove this task?')){d.tasks.splice(i,1);save();render()}}
let globalQuery='';
function searchView(){let q=globalQuery.trim().toLowerCase(),items=[...d.lessons.map((l,i)=>({name:l.title,detail:l.chapter+' '+(l.description||''),action:'openLesson='+i+';navigate(\'My Learning\')'})),...d.refs.map(r=>({name:r.title,detail:r.chapter+' '+r.edition,action:'navigate(\'Library\')'})),...d.questions.map((x,i)=>({name:x.stem,detail:x.chapter+' '+x.topic,action:'startIds(['+i+'])'})),...d.cards.map(c=>({name:c.front,detail:c.back,action:'navigate(\'Revision Center\')'}))];let found=q?items.filter(x=>(x.name+' '+x.detail).toLowerCase().includes(q)).slice(0,60):[];return titleBlock('Universal Search','Find questions, lessons, books and flashcards.')+'<article><input id="global-query" placeholder="Search everything…" value="'+esc(globalQuery)+'" oninput="globalQuery=this.value;render();let e=document.getElementById(\'global-query\');e.focus();e.setSelectionRange(e.value.length,e.value.length)"><p>'+found.length+' matches shown</p>'+found.map(x=>'<div class="search-result"><strong>'+esc(x.name)+'</strong><small>'+esc(x.detail).slice(0,180)+'</small><button class="secondary" onclick="'+x.action+'">Open →</button></div>').join('')+'</article>'}
function parseCSV(s){let rows=[],r=[],f='',quoted=false;for(let i=0;i<s.length;i++){let c=s[i];if(c==='"'){if(quoted&&s[i+1]==='"'){f+='"';i++}else quoted=!quoted}else if(!quoted&&c===','){r.push(f);f=''}else if(!quoted&&(c==='\n'||c==='\r')){if(c==='\r'&&s[i+1]==='\n')i++;r.push(f);if(r.some(Boolean))rows.push(r);r=[];f=''}else f+=c}if(quoted)throw Error('Unclosed quote');r.push(f);if(r.some(Boolean))rows.push(r);return rows}
const requiredQ=['chapter','topic','stem','o0','o1','o2','o3','r0','r1','r2','r3','correct','explanation','objective','reference','difficulty'];
function importQuestions(){let el=$('#csv-input');try{let a=parseCSV(el.value.replace(/^\uFEFF/,'')),headers=a.shift().map(x=>x.trim());if(!requiredQ.every(k=>headers.includes(k)))throw Error('Missing required columns');let rows=a.map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]||''])));if(!rows.length||rows.length>1000)throw Error('Use 1–1000 rows per import');if(rows.some(q=>!requiredQ.every(k=>String(q[k]).trim())||!chapters.includes(q.chapter)||!['0','1','2','3'].includes(q.correct)||!['Easy','Medium','Hard'].includes(q.difficulty)))throw Error('Invalid row: check chapter, correct (0–3), difficulty and required fields');if(!confirm('Import '+rows.length+' questions as unverified drafts?'))return;d.importDrafts??=[];d.importDrafts.push(...rows.map(q=>({...Object.fromEntries([...requiredQ,'visual'].map(k=>[k,q[k]||''])),id:cryptoId()})));save();render()}catch(e){alert(e.message)}}
function publishDraft(i){let q=d.importDrafts[i];if(q&&confirm('Confirm that you personally verified the question, explanations and source?')){d.questions.push(q);d.importDrafts.splice(i,1);save();render()}}
function adminV3(){return '<article><h2>Question Bank Manager · local demo</h2><p>'+d.questions.length+' locally available questions · '+(d.importDrafts||[]).length+' unverified drafts</p><input id="admin-query" placeholder="Filter by chapter, topic or question" oninput="filterAdmin(this.value)"><div id="admin-items">'+d.questions.map(q=>'<div class="admin-item"><small>'+esc(q.chapter)+' · '+esc(q.difficulty)+'</small><p>'+esc(q.stem)+'</p><small>'+esc(q.reference)+'</small></div>').join('')+'</div></article><article><h2>Bulk CSV import</h2><p>Paste CSV exported from Excel. Correct answer index: 0–3. Imported questions remain drafts until reviewed.</p><textarea id="csv-input" rows="6" placeholder="'+requiredQ.join(',')+'"></textarea><button onclick="importQuestions()">Import drafts</button>'+ (d.importDrafts||[]).map((q,i)=>'<div class="admin-item"><strong>'+esc(q.stem)+'</strong><p>'+esc(q.explanation)+'</p><button onclick="publishDraft('+i+')">Verify & publish locally</button></div>').join('')+'</article><article><h2>Question quality & feedback</h2>'+d.questions.filter(q=>q.used).map(q=>{let a=d.attempts.filter(a=>a.questionId===q.id);return '<p>'+esc(q.stem)+' · '+a.length+' attempts'+(a.length?' · '+percent(a.filter(x=>x.correct).length,a.length)+'% correct':'')+'</p>'}).join('')+d.questionReports.map(r=>'<p>Local report: '+esc(r.reason)+'</p>').join('')+d.teacherDrafts.map(r=>'<p>Unsent teacher question: '+esc(r.text)+'</p>').join('')+'</article><article><h2>Cloud classroom features</h2><p>Student accounts, class assignments, scheduled publishing, teacher moderation, cohort statistics and parent access require a secured backend. Not enabled in this local demo.</p></article>'}
function filterAdmin(s){let e=$('#admin-items');if(e)for(let x of e.children)x.hidden=!x.textContent.toLowerCase().includes(s.toLowerCase())}
function restoreBackup(input){let f=input.files?.[0];if(!f)return;if(f.size>15000000){alert('Backup too large');return}f.text().then(s=>{let x=JSON.parse(s);if(!x||typeof x!=='object'||!['tasks','refs','questions','attempts','exams'].every(k=>Array.isArray(x[k]))||['tasks','refs','questions','attempts','exams','lessons','cards','focus','mistakes','questionReports','teacherDrafts','importDrafts'].some(k=>x[k]!==undefined&&(!Array.isArray(x[k])||x[k].some(v=>!v||typeof v!=='object'||Array.isArray(v)))))throw Error('Invalid backup');if(confirm('Replace local workspace with this backup? Export current data first.')){d={...x,questions:d.questions,questionState:x.questionState??{}};hydrateQuestions();save();location.reload()}}).catch(()=>alert('Invalid backup file'))}
const originalSettings=settingsView;settingsView=()=>originalSettings()+'<article><h2>Reading accessibility</h2><label>Text size<select onchange="d.v3.fontSize=Number(this.value);save();render()">'+[90,100,115,130].map(n=>'<option value="'+n+'" '+(d.v3.fontSize===n?'selected':'')+'>'+n+'%</option>').join('')+'</select></label><button class="secondary" onclick="toggleFullscreen()">Full screen</button><p>Ctrl/⌘ K: universal search · Esc: browser full-screen exit.</p></article><article><h2>Restore local backup</h2><input type="file" accept=".json,application/json" onchange="restoreBackup(this)"></article>';
function toggleFullscreen(){if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>alert('Full screen unavailable'))}
const extraPages=['Learning Roadmap','Study Coach','Mistake Notebook','Revision Center','Exam Readiness','Search'];const extraIcons=['⌁','✦','▤','⟳','◎','⌕'];for(let i=0;i<extraPages.length;i++){let p=extraPages[i],b=document.createElement('button');b.textContent=p;b.dataset.icon=extraIcons[i];b.onclick=()=>navigate(p);$('#nav').append(b);pages.push(p)}
const baseRender=render;render=function(){baseRender();let v=$('#view');let views={'Learning Roadmap':roadmapView,'Study Coach':coachView,'Mistake Notebook':mistakeView,'Revision Center':revisionView,'Exam Readiness':readinessView,'Search':searchView,'Study Planner':plannerV3};if(views[page])v.innerHTML=views[page]();if(page==='Study Planner'){bindTaskForm($('#task'),null);d.tasks.forEach((t,i)=>bindTaskForm($('#edit-task-'+i),i))}if(page==='Dashboard')v.innerHTML='<article class="quick-coach"><div><strong>✦ Your next step</strong><p>Personalized study plan, practice mistakes and exam readiness.</p></div>'+navBtn('Study Coach','Study coach →')+navBtn('Exam Readiness','Exam readiness')+'</article>'+v.innerHTML;if(page==='Admin')v.innerHTML+=adminV3();if(page==='Admin'){for(let id of ['ref','question','lessonform','announceform']){let f=$('#'+id);if(!f)continue;f.onsubmit=e=>{e.preventDefault();let k={ref:'refs',question:'questions',lessonform:'lessons',announceform:'announcements'}[id],row=Object.fromEntries(new FormData(f));if(k==='questions')qid(row);d[k].push(row);save();render()}}}if(page==='My Learning')bindVideo();if(document.documentElement?.style)document.documentElement.style.setProperty('--reading-scale',String((Number(d.v3.fontSize)||100)/100));};
if(document.addEventListener)document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();navigate('Search');$('#global-query')?.focus()}});


/* V3.1 — native ambient playback, immersive focus and shared 3D art pack. */
const soundNames=['Rain','White noise','Ocean waves','Brown noise','Forest ambience','Space ambience'];
let ambientAudio=null,ambientURL='',ambientStatus='Choose a sound to begin.',ambientRequest=0;
volume=Number.isFinite(Number(d.preferences.ambientVolume))?Math.max(0,Math.min(1,Number(d.preferences.ambientVolume))):.65;
function makeSoundWav(mode){
 const rate=22050,n=rate*10,arr=new ArrayBuffer(44+n*2),v=new DataView(arr);
 const word=(p,s)=>{for(let i=0;i<s.length;i++)v.setUint8(p+i,s.charCodeAt(i))};
 word(0,'RIFF');v.setUint32(4,36+n*2,true);word(8,'WAVE');word(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);word(36,'data');v.setUint32(40,n*2,true);
 let fast=0,slow=0,seed=372911;
 for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;let w=seed/2147483648-1,t=i/rate;fast=.72*fast+.28*w;slow=.985*slow+.015*w;let z=0;
 switch(mode){case 'White noise':z=w*.28;break;case 'Brown noise':z=slow*3;break;case 'Ocean waves':z=(fast*.25+slow*2)*(.53+.42*Math.cos(t*2*Math.PI/5));break;case 'Forest ambience':z=fast*.24+slow*.65+.045*Math.sin(2*Math.PI*(1700*t+18*Math.sin(t*7)))*Math.pow(Math.max(0,Math.sin(t*2.5)),18);break;case 'Space ambience':z=slow*1.6+.045*Math.sin(2*Math.PI*80*t)+.035*Math.sin(2*Math.PI*120*t);break;default:z=w*.10+fast*.39+slow*.5;}
 const edge=Math.min(1,i/300,(n-1-i)/300);v.setInt16(44+2*i,Math.round(Math.max(-.95,Math.min(.95,z*edge))*32767),true);}
 return arr;
}
function updateAmbientUI(){let s=$('#ambient-status');if(s)s.textContent=ambientStatus;let b=$('#ambient-stop');if(b)b.disabled=!soundMode;let group=$('#ambient-sounds');if(group)for(let btn of group.querySelectorAll('button[data-sound]')){let on=btn.dataset.sound===soundMode;btn.classList.toggle('selected',on);btn.setAttribute('aria-pressed',String(on));let g=btn.querySelector('.sound-state');if(g)g.textContent=on?'Ⅱ':'▷';}}
stopAmbient=function(){ambientRequest++;if(ambientAudio){ambientAudio.pause();ambientAudio.removeAttribute('src');ambientAudio.load();ambientAudio=null}if(ambientURL){URL.revokeObjectURL(ambientURL);ambientURL=''}if(soundSource){try{soundSource.stop()}catch{}soundSource=null}soundMode='';ambientStatus='Sound stopped.';updateAmbientUI()};
function webAudioFallback(wav,mode,request){try{let AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error('Web Audio unavailable');soundCtx??=new AC();let resumed=soundCtx.resume();Promise.resolve(resumed).then(()=>{if(request!==ambientRequest)return;let data=new Int16Array(wav,44),b=soundCtx.createBuffer(1,data.length,22050),samples=b.getChannelData(0);for(let i=0;i<data.length;i++)samples[i]=data[i]/32768;let s=soundCtx.createBufferSource(),g=soundCtx.createGain();s.buffer=b;s.loop=true;g.gain.value=volume;s.connect(g).connect(soundCtx.destination);s.start();soundSource=s;soundGain=g;ambientStatus=soundCtx.state==='running'?'Playing '+mode+' · Web Audio':'Tap a sound again to allow playback.';updateAmbientUI()}).catch(()=>{if(request===ambientRequest){soundMode='';ambientStatus='Playback blocked. Tap a sound again and check device volume.';updateAmbientUI()}})}catch{if(request===ambientRequest){soundMode='';ambientStatus='Playback unavailable. Check your browser and device volume.';updateAmbientUI()}}}
ambient=function(mode){if(!soundNames.includes(mode))return;if(soundMode===mode){stopAmbient();return}stopAmbient();let request=ambientRequest;let wav=makeSoundWav(mode);soundMode=mode;ambientStatus='Starting '+mode+'…';updateAmbientUI();try{
 let a=new Audio();ambientAudio=a;ambientURL=URL.createObjectURL(new Blob([wav],{type:'audio/wav'}));a.src=ambientURL;a.loop=true;a.preload='auto';a.volume=volume;a.playsInline=true;
 const failed=()=>{if(request!==ambientRequest||ambientAudio!==a)return;a.pause();ambientAudio=null;webAudioFallback(wav,mode,request)};
 a.onplaying=()=>{if(request===ambientRequest&&ambientAudio===a){ambientStatus='Playing '+mode;updateAmbientUI()}};a.onerror=failed;
 let p=a.play();if(p&&typeof p.catch==='function')p.catch(failed);
 }catch{webAudioFallback(wav,mode,request)}};
setVolume=function(v){volume=Math.max(0,Math.min(1,Number(v)/100));if(ambientAudio)ambientAudio.volume=volume;if(soundGain&&soundCtx)soundGain.gain.setTargetAtTime(volume,soundCtx.currentTime,.03);d.preferences.ambientVolume=volume;save();let el=$('#volume-label');if(el)el.textContent=Math.round(volume*100)+'%'};
let focusImmersive=false,focusNative=false;
function focusChrome(){document.body.classList.toggle('focus-immersive',focusImmersive);let el=$('#focus-fullscreen');if(el){el.textContent=focusImmersive?'⤢ Exit full screen':'⛶ Full screen';el.setAttribute('aria-pressed',String(focusImmersive))}}
function exitFocusScreen(){focusImmersive=false;focusNative=false;focusChrome();if(document.fullscreenElement){try{let p=document.exitFullscreen();p?.catch(()=>{})}catch{}}}
function toggleFocusScreen(){if(focusImmersive){exitFocusScreen();return}focusImmersive=true;focusChrome();let el=$('#view');if(el?.requestFullscreen){try{let p=el.requestFullscreen();if(p?.then)p.then(()=>{if(focusImmersive)focusNative=true;else document.exitFullscreen?.()}).catch(()=>{});else focusNative=!!document.fullscreenElement}catch{}}}
document.addEventListener?.('fullscreenchange',()=>{if(focusNative&&!document.fullscreenElement){focusNative=false;focusImmersive=false;focusChrome()}});
document.addEventListener?.('keydown',e=>{if(e.key==='Escape'&&focusImmersive)exitFocusScreen()});
const previousNavigate=navigate;navigate=function(p){if(page==='Focus Room'&&p!=='Focus Room'&&focusImmersive)exitFocusScreen();previousNavigate(p)};
const oldFocusView=focusView;
focusView=function(){let h=oldFocusView();h=h.replace('<h2>Pomodoro timer</h2>','<h2>Pomodoro timer</h2><button id="focus-fullscreen" class="secondary" onclick="toggleFocusScreen()" aria-pressed="'+focusImmersive+'">'+(focusImmersive?'⤢ Exit full screen':'⛶ Full screen')+'</button>');let a=h.indexOf('<h2>Ambient sounds</h2>'),b=h.indexOf('</article>',a);if(a!==-1&&b!==-1)h=h.slice(0,a)+'<h2>Ambient sounds</h2><small>Original synthesized soundscapes · tap to play</small><div class="sound-list" id="ambient-sounds">'+soundNames.map((x,i)=>'<button data-sound="'+x+'" class="secondary '+(soundMode===x?'selected':'')+'" aria-pressed="'+(soundMode===x)+'" onclick="ambient(this.dataset.sound)"><span class="sound-state">'+(soundMode===x?'Ⅱ':'▷')+'</span><span>'+x+'</span></button>').join('')+'</div><p id="ambient-status" role="status">'+esc(ambientStatus)+'</p><label>Volume <span id="volume-label">'+Math.round(volume*100)+'%</span><input aria-label="Ambient volume" type="range" min="0" max="100" value="'+Math.round(volume*100)+'" oninput="setVolume(this.value)"></label><button id="ambient-stop" class="secondary" onclick="stopAmbient()" '+(!soundMode?'disabled':'')+'>■ Stop sound</button><small class="device-volume">On iPhone/iPad, use the device volume buttons if the slider has no effect.</small>'+h.slice(b);return h};
const artMap={'Dashboard':['hero',0,'Welcome to your chemistry workspace'], 'Question Bank':['questions',1,'Practice with purpose'], 'Mock Exams':['exam',2,'Prepare with confidence'], 'Library':['library',3,'Explore your digital bookshelf'], 'Focus Room':['focus',4,'Make space for deep work'], 'Achievements':['achievements',5,'Celebrate your progress'], 'Study Planner':['planner',6,'Organize your study days'], 'Flashcards':['questions',7,'Recall and review'], 'Reports':['reports',8,'Understand your progress'], 'My Learning':['library',9,'Discover your next lesson'], 'Announcements':['coach',11,'Stay informed'], 'Settings':['coach',12,'Make the academy yours'], 'Admin':['reports',12,'Manage learning content'], 'Learning Roadmap':['coach',13,'Your path to mastery'], 'Study Coach':['coach',14,'Take the next step'], 'Mistake Notebook':['questions',1,'Learn from every mistake'], 'Revision Center':['library',7,'Build lasting knowledge'], 'Exam Readiness':['exam',2,'Get ready for your exam'], 'Search':['coach',15,'Find what you need']};


/* V3.3: standalone transparent 3D icon sprite, not rectangular scene banners. */
const iconIndex=n=>n<12?n:({12:8,13:6,14:10,15:1}[n]??10);
const spritePosition=n=>{let i=iconIndex(n);return (i%4*100/3)+'% '+(Math.floor(i/4)*50)+'%'};
function icon3d(n,cls=''){return '<span aria-hidden="true" class="icon3d '+cls+'" style="background-position:'+spritePosition(n)+'"></span>'}
function refreshNavArt(){for(let b of $('#nav').children){let a=artMap[b.textContent];if(a){b.dataset.art='sprite';b.style.setProperty('--icon-position',spritePosition(a[1]))}}}
const prevSettings=settingsView;settingsView=()=>prevSettings()+'<article><h2>Visual style</h2><p>Academy V3.3 · transparent 3D object icons, integrated into the interface.</p></article>';
const prevRender=render;render=function(){prevRender();let v=$('#view'),a=artMap[page];if(v&&a){
 const title=v.querySelector?.('.page-title');if(title){let label=title.querySelector?.('div');label?.insertAdjacentHTML('beforebegin',icon3d(a[1],'page-icon'))}else if(!(page==='Question Bank'&&session)&&!(page==='Mock Exams'&&exam&&!exam.done)){v.insertAdjacentHTML?.('afterbegin','<div class="compact-page-title">'+icon3d(a[1],'page-icon')+'<div><h1>'+esc(page)+'</h1><p>'+esc(a[2])+'</p></div></div>')}
 if(page==='Dashboard'||page==='Study Coach'){let h=v.querySelector?.('.scientist-art');if(h)h.outerHTML=icon3d(page==='Dashboard'?10:9,'hero-object')}
 if(page==='Achievements'){let keys=[10,1,4,3,10,7,6,2,10];v.querySelectorAll?.('.award-symbol').forEach((el,i)=>{el.innerHTML=icon3d(keys[i%keys.length],'award-object')});let trophy=v.querySelector?.('.trophy');if(trophy)trophy.innerHTML=icon3d(5,'trophy-object')}
 if(page==='Dashboard'){v.querySelectorAll?.('.chapter-icon').forEach((el,i)=>{el.innerHTML=icon3d([10,7,6,2,10,4][i%6],'chapter-object')})}
 if(page==='Focus Room'){focusChrome();updateAmbientUI()}
 }};

/* V3.6 — personal incorrect-question bank, multi-save and targeted mock exams. */
const wrongReasons=['Unclassified','Concept gap','Forgot information','Calculation error','Rushed','Misread question'];
function consolidateMistakes(){
 let by=new Map();
 for(let m of d.mistakes){if(!m.questionId)continue;let old=by.get(m.questionId);if(!old){by.set(m.questionId,{...m,count:Math.max(1,Number(m.count)||1)});continue}
 let newest=String(m.date||'')>=String(old.date||'')?m:old;
 by.set(m.questionId,{...old,...newest,count:old.count+Math.max(1,Number(m.count)||1),resolved:!!old.resolved&&!!m.resolved,note:newest.note||old.note||m.note||'',savedNote:!!(old.savedNote||m.savedNote)});
 }
 let historical=new Map();
 for(let a of d.attempts){if(a.correct!==false||!a.questionId)continue;let h=historical.get(a.questionId)||{count:0,date:'',selected:null};h.count++;if(String(a.date||'')>=h.date){h.date=a.date||'';h.selected=a.selected??null}historical.set(a.questionId,h)}
 for(let q of d.questions){let id=qid(q),h=historical.get(id),m=by.get(id);if(!m&&(h||q.lastCorrect===false))by.set(id,{questionId:id,count:h?.count||1,date:h?.date||'',reason:'Unclassified',resolved:false,lastSelected:h?.selected??null});else if(m&&h)m.count=Math.max(m.count,h.count)}
 d.mistakes=[...by.values()];save();
}
consolidateMistakes();
function mistakeFor(q){return d.mistakes.find(m=>m.questionId===qid(q))}
function recordWrong(q,choice,source,date){let m=mistakeFor(q);if(!m){m={questionId:qid(q),reason:'Unclassified',count:0,resolved:false};d.mistakes.push(m)}m.count=(Number(m.count)||0)+1;m.date=date;m.lastSelected=choice;m.lastSource=source;m.resolved=false;return m}
function addQuestionCard(q){if(d.cards.some(c=>c.questionId===qid(q)))return false;d.cards.push({front:q.stem,back:q['o'+q.correct]+'\n'+(q.explanation||''),questionId:qid(q),due:0,interval:0});return true}
function applyWrongActions(i,choices,note){let q=d.questions[i];if(!q)return false;let m=mistakeFor(q);if(!m)return false;if(choices.includes('notes')){m.savedNote=true;m.note=String(note||'').trim().slice(0,4000)}if(choices.includes('cards'))addQuestionCard(q);if(choices.includes('mark'))q.marked=true;save();return true}
function wrongSavePanel(i){let q=d.questions[i],m=q&&mistakeFor(q);if(!m)return '';let hasCard=d.cards.some(c=>c.questionId===q.id);return '<div class="wrong-save-panel"><div class="section-head"><h3>Learn from this mistake</h3><span class="wrong-auto">✓ Automatically saved</span></div><p><small>This question is already in your Incorrect Questions bank. Choose any additional actions.</small></p><div class="save-choices"><label><input type="checkbox" name="save-notes" '+(m.savedNote?'checked':'')+'> Add to Mistake Notes</label><label><input type="checkbox" name="save-cards" '+(hasCard?'checked disabled':'')+'> '+(hasCard?'Flashcard saved':'Create Flashcard')+'</label><label><input type="checkbox" name="save-mark" '+(q.marked?'checked disabled':'')+'> '+(q.marked?'Question marked':'Mark for later')+'</label></div><label>Personal mistake note (optional)<textarea class="mistake-note-input" maxlength="4000" placeholder="What did I misunderstand?">'+esc(m.note||'')+'</textarea></label><div class="q-toolbar"><button type="button" onclick="saveWrongPanel(this,'+i+')">Save selected actions</button><button type="button" class="secondary" onclick="navigate(\'Mistake Notebook\')">Open incorrect bank →</button></div><small class="save-feedback" role="status"></small></div>'}
function saveWrongPanel(btn,i){let panel=btn.closest('.wrong-save-panel'),choices=[];for(let [name,value] of [['save-notes','notes'],['save-cards','cards'],['save-mark','mark']])if(panel.querySelector('[name="'+name+'"]').checked)choices.push(value);let note=panel.querySelector('.mistake-note-input').value;if(note.trim()&&!choices.includes('notes')){choices.push('notes');panel.querySelector('[name="save-notes"]').checked=true}if(!choices.length){panel.querySelector('.save-feedback').textContent='Select at least one action.';return}if(applyWrongActions(i,choices,note)){for(let name of ['save-cards','save-mark']){let el=panel.querySelector('[name="'+name+'"]');if(el.checked)el.disabled=true}panel.querySelector('.save-feedback').textContent='Saved successfully. You can continue to the next question.'}}
const v36Practice=practiceView;practiceView=function(){let h=v36Practice();if(session&&answered&&d.questions[idx]&&!d.questions[idx].written&&selected!==Number(d.questions[idx].correct)){let at=h.search(/<h3(?: hidden)?>Educational objective/);if(at>=0)h=h.slice(0,at)+wrongSavePanel(idx)+h.slice(at)}return h};
answer=function(i){let q=d.questions[idx];if(answered||!q||q.written||!questionOptions(q).includes(i))return;let correct=i===Number(q.correct),date=new Date().toISOString();d.attempts.push({date,chapter:q.chapter,topic:q.topic,correct,questionId:qid(q),selected:i,difficulty:q.difficulty,seconds:Math.max(0,Math.round((Date.now()-questionStart)/1000)),confidence,source:'tutor'});q.used=true;q.lastCorrect=correct;selected=i;answered=true;if(!correct)recordWrong(q,i,'tutor',date);else if(mistakeFor(q))mistakeFor(q).resolved=true;save();render()};
function wrongPool(scope='all',chapter='',difficulty=''){return d.questions.filter(q=>{let m=mistakeFor(q);return !!m&&!q.written&&(scope!=='open'||!m.resolved)&&(!chapter||q.chapter===chapter)&&(!difficulty||q.difficulty===difficulty)})}
function shuffleQuestions(qs){let a=qs.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function createWrongExam(scope,chapter,difficulty,count,minutes,shuffle){let pool=wrongPool(scope,chapter,difficulty);if(!Number.isInteger(count)||count<1||count>100||count>pool.length)throw Error('Choose between 1 and '+Math.min(100,pool.length)+' available questions.');if(!Number.isInteger(minutes)||minutes<1||minutes>180)throw Error('Choose 1–180 minutes.');if(exam&&!exam.done)throw Error('Finish your active mock exam first.');exam={qs:(shuffle?shuffleQuestions(pool):pool).slice(0,count),answers:{},end:Date.now()+minutes*60000,done:false,kind:'mistakes'};navigate('Mock Exams')}
let wrongFilters={scope:'all',chapter:'',difficulty:''},wrongTab='all';
function wrongExamBuilder(){let n=wrongPool(wrongFilters.scope,wrongFilters.chapter,wrongFilters.difficulty).length;return '<article class="wrong-exam-builder"><div class="section-head"><h2>Incorrect Questions Mock Exam</h2><strong id="wrong-available">'+n+' available</strong></div><p>Create a timed test using only questions you previously answered incorrectly.</p><form id="wrong-exam-form"><div class="wrong-exam-fields"><label>Question pool<select name="scope"><option value="all" '+(wrongFilters.scope==='all'?'selected':'')+'>All previously incorrect</option><option value="open" '+(wrongFilters.scope==='open'?'selected':'')+'>Still need review</option></select></label><label>Chapter<select name="chapter"><option value="">All chapters</option>'+chapters.map(c=>'<option '+(wrongFilters.chapter===c?'selected':'')+'>'+esc(c)+'</option>').join('')+'</select></label><label>Difficulty<select name="difficulty"><option value="">All levels</option>'+['Easy','Medium','Hard'].map(c=>'<option '+(wrongFilters.difficulty===c?'selected':'')+'>'+c+'</option>').join('')+'</select></label><label>Question count<input name="count" type="number" min="1" max="'+Math.max(1,Math.min(100,n))+'" value="'+Math.max(1,Math.min(10,n))+'" required></label><label>Time limit (minutes)<input name="minutes" type="number" min="1" max="180" value="15" required></label></div><label class="inline-check"><input name="shuffle" type="checkbox" checked> Shuffle questions</label><p class="wrong-exam-error" role="alert"></p><button id="wrong-start" '+(!n?'disabled':'')+'>Start incorrect questions exam →</button></form></article>'}
function bindWrongExam(){let f=$('#wrong-exam-form');if(!f)return;let update=()=>{let e=f.elements;wrongFilters={scope:e.scope.value,chapter:e.chapter.value,difficulty:e.difficulty.value};let n=wrongPool(wrongFilters.scope,wrongFilters.chapter,wrongFilters.difficulty).length;e.count.max=Math.max(1,Math.min(100,n));if(Number(e.count.value)>Number(e.count.max))e.count.value=e.count.max;$('#wrong-available').textContent=n+' available';$('#wrong-start').disabled=!n};for(let k of ['scope','chapter','difficulty'])f.elements[k].onchange=update;f.onsubmit=e=>{e.preventDefault();let x=f.elements;try{createWrongExam(x.scope.value,x.chapter.value,x.difficulty.value,Number(x.count.value),Number(x.minutes.value),x.shuffle.checked)}catch(err){f.querySelector('.wrong-exam-error').textContent=err.message}}}
function saveNotebookNote(i,value){let q=d.questions[i],m=q&&mistakeFor(q);if(m){m.note=String(value||'').slice(0,4000);m.savedNote=true;save()}}
mistakeView=function(){let all=wrongPool(),open=wrongPool('open'),saved=all.filter(q=>mistakeFor(q).savedNote),list=wrongTab==='notes'?saved:wrongTab==='open'?open:all;return titleBlock('Mistake Notebook','Your personal incorrect questions bank.')+'<div class="metrics">'+metric('Incorrect questions',all.length)+metric('Need review',open.length)+metric('Corrected / reviewed',all.length-open.length)+'</div>'+wrongExamBuilder()+'<article><div class="q-toolbar">'+[['all','All incorrect ('+all.length+')'],['open','Need review ('+open.length+')'],['notes','Mistake Notes ('+saved.length+')']].map(([k,label])=>'<button class="'+(wrongTab===k?'':'secondary')+'" onclick="wrongTab=\''+k+'\';render()">'+label+'</button>').join('')+'<button class="secondary" onclick="retryMistakes()">Retry in tutor mode</button></div><small>Past mistakes stay available even after a correct retry. Older exams without question-level records cannot be recovered.</small></article>'+(list.map(q=>{let i=d.questions.indexOf(q),m=mistakeFor(q),j=d.mistakes.indexOf(m);return '<article class="mistake-entry"><div class="section-head"><small>'+esc(q.chapter)+' · '+esc(q.difficulty)+'</small><small>'+m.count+' wrong attempt'+(m.count===1?'':'s')+' · '+(m.resolved?'Reviewed / corrected':'Needs review')+'</small></div><h3>'+esc(q.stem)+'</h3><details><summary>Review answer and explanation</summary><p>Last incorrect answer: '+esc(m.lastSelected==null?'Not recorded':q['o'+m.lastSelected])+'</p><p><strong>Correct: </strong>'+esc(q['o'+q.correct])+'</p><p>'+esc(q.explanation)+'</p></details><label>Reason<select onchange="d.mistakes['+j+'].reason=this.value;save()">'+wrongReasons.map(r=>'<option '+(m.reason===r?'selected':'')+'>'+r+'</option>').join('')+'</select></label><label>My mistake note<textarea maxlength="4000" onchange="saveNotebookNote('+i+',this.value)">'+esc(m.note||'')+'</textarea></label><div class="q-toolbar"><button onclick="startIds(['+i+'])">Retry question</button><button class="secondary" onclick="addFlashFromQuestion('+i+');render()">'+(d.cards.some(c=>c.questionId===q.id)?'✓ Flashcard saved':'+ Flashcard')+'</button><button class="secondary" onclick="d.mistakes['+j+'].savedNote=true;save();render()">'+(m.savedNote?'✓ In Mistake Notes':'+ Mistake Notes')+'</button><button class="secondary" onclick="d.mistakes['+j+'].resolved=!d.mistakes['+j+'].resolved;save();render()">'+(m.resolved?'Reopen':'Mark reviewed')+'</button></div></article>'}).join('')||'<article>No questions in this view yet.</article>')};
const v36ExamView=examView;examView=function(){if(!exam)return chapterOneExamCard()+wrongExamBuilder()+v36ExamView();if(!exam.done){let markup=v36ExamView().replace('<h2>Exam mode</h2>','<h2>'+(exam.kind===chapterOneMock.kind?chapterOneMock.title:exam.kind==='mistakes'?'Incorrect Questions Mock Exam':'Exam mode')+'</h2>');return exam.kind===chapterOneMock.kind?markup.replace('<p id="remaining"></p>','<p id="remaining"></p><p id="chapter-one-status" role="status">'+esc(chapterOneMessage)+'</p>'):markup;}let correct=exam.score,total=exam.qs.length,unanswered=exam.qs.filter((q,i)=>exam.answers[i]===undefined).length;return '<article><h2>'+(exam.kind===chapterOneMock.kind?chapterOneMock.title+' result':exam.kind==='mistakes'?'Incorrect Questions Exam Results':'Mock Exam Results')+'</h2><div class="metrics">'+metric('Score',correct+'/'+total)+metric('Incorrect',total-correct-unanswered)+metric('Unanswered',unanswered)+'</div><p>'+Math.round(100*correct/total)+'% · Incorrect answers were automatically collected in your mistake bank.</p><div class="q-toolbar"><button onclick="exam=null;render()">'+(exam.kind===chapterOneMock.kind?'Back to mock exams':'New exam')+'</button><button class="secondary" onclick="navigate(\'Mistake Notebook\')">Open Incorrect Questions</button></div></article>'+exam.qs.map((q,i)=>{let choice=exam.answers[i],ok=choice===Number(q.correct),j=d.questions.indexOf(q);return '<article><small>Question '+(i+1)+' · '+(ok?'Correct':choice===undefined?'Unanswered':'Incorrect')+'</small><h3>'+esc(q.stem)+'</h3><p>Your answer: '+esc(choice===undefined?'Unanswered':q['o'+choice])+'</p><p><strong>Correct answer: </strong>'+esc(q['o'+q.correct])+'</p><p>'+esc(q.explanation)+'</p>'+(!ok&&choice!==undefined&&j>=0?wrongSavePanel(j):'')+'</article>'}).join('')};
finishExam=function(){if(!exam||exam.done)return;exam.done=true;exam.score=0;let date=exam.submittedAt||new Date().toISOString(),details=[];for(let [i,q] of exam.qs.entries()){let choice=exam.answers[i],ok=choice===Number(q.correct);if(ok)exam.score++;details.push({questionId:qid(q),selected:choice??null,correct:ok});if(choice===undefined)continue;q.used=true;q.lastCorrect=ok;d.attempts.push({...(exam.runId?{id:exam.runId+':'+i}:{}),date,chapter:q.chapter,topic:q.topic,questionId:qid(q),correct:ok,selected:choice,difficulty:q.difficulty,source:exam.kind===chapterOneMock.kind?chapterOneMock.kind:exam.kind==='mistakes'?'mistake-exam':'mock-exam'});if(!ok)recordWrong(q,choice,exam.kind==='mistakes'?'mistake-exam':'mock-exam',date);else if(mistakeFor(q))mistakeFor(q).resolved=true}d.exams.push({score:exam.score,total:exam.qs.length,date,kind:exam.kind||'mock',details,...(exam.runId?{id:exam.runId,runId:exam.runId}:{})});save();if(page==='Mock Exams')render()};
const finalizeExamLocally = finishExam;
finishExam = function () {
  if (exam?.kind === chapterOneMock.kind && !exam.done) submitChapterOneAttempt();
  else finalizeExamLocally();
};
const v36Render=render;render=function(){v36Render();if(page==='Mistake Notebook'||page==='Mock Exams')bindWrongExam()};

const chapterOneMock = Object.freeze({
  kind: 'chapter-one-mock',
  title: 'Chapter 1 Mock Exam',
  minutes: 40,
  ids: Object.freeze([
  '3805e686-d09a-5a54-aed4-67db1256c590', // C1L1Q2
  '6280a325-821a-5dc2-a5a9-b17aca1bc07c', // C1L1Q4
  '53cbea19-34cd-5233-8b86-7c4f9eb461be', // C1L1Q10
  'bb2b04a8-0f76-5cd6-963a-30b7ac28b3c4', // C1L1Q21
  'ac097b34-6132-511b-8f5f-2526926d1d25', // C1L1Q29
  'a868766b-d170-50b8-ac39-4d58395c7f38', // C1L2Q4
  '1ed31bc6-a171-5c77-a985-28e3fec8337f', // C1L2Q6
  '7c195afa-a251-541c-a060-b6059d2a72a8', // C1L2Q14
  'db5703b8-78a0-510b-9753-d51a285ef41f', // C1L2Q25
  'd4e00c9e-82a1-5103-8e34-64e5dd64d634', // C1L2Q35
  'ed9ae28e-f539-5deb-8456-0129323bf886', // C1L3Q4
  'be3b4515-5849-56af-8ef0-d4d4b8a5b99d', // C1L3Q10
  'f87a7849-88bd-557f-b838-1e2f19bd2cb6', // C1L3Q17
  '5e063d28-aa5d-57d2-9723-bf3f80d76248', // C1L3Q25
  'f30aa0c8-4a68-5965-92c4-c3d5bd92bb13', // C1L3Q35
  '0abdc8ac-11f8-509b-b33f-7f31a2b17fa4', // C1L4Q2
  '17f53767-5275-5181-9d97-7a28967335c3', // C1L4Q6
  '40271986-cd29-5aab-a0aa-37db62e35d70', // C1L4Q14
  'bb43d331-2020-5306-8d4f-02a1ee5d6677', // C1L4Q21
  '2bc6f3a7-3c30-54a7-8a5a-233bbfd8be4c', // C1L4Q35
  ])
});
const chapterOneAttemptKey = key + ':chapter-one-mock-attempt';
let chapterOneState;
let chapterOneBusy = false;
let chapterOneMessage = '';
let openChapterOneWhenReady = false;
let nextChapterOneRetry = 0;

function chapterOneQuestions() {
  const available = new Map(d.questions.map(question => [question.id, question]));
  return chapterOneMock.ids.map(id => available.get(id))
    .filter(question => question?.chapter === chapters[0] && !question.written &&
      questionOptions(question).length === 4 && Number.isInteger(question.correct) &&
      question.correct >= 0 && question.correct < 4);
}

function chapterOneExamCard() {
  const recent = d.exams.findLast(result => result.kind === chapterOneMock.kind);
  const available = chapterOneQuestions().length === chapterOneMock.ids.length;
  let action;
  if (chapterOneState?.submitted_at || recent) {
    action = '<p>This account has used its attempt.</p>' +
      (recent ? '<p>Result: ' + esc(recent.score) + ' / ' + esc(recent.total) + '</p>' : '') +
      (available && chapterOneState && !chapterOneState.legacy
        ? '<button onclick="showChapterOneAttempt()">Review result</button>' : '');
  } else if (chapterOneBusy) {
    action = '<p role="status">Checking your attempt…</p>';
  } else if (!navigator.onLine || chapterOneState === undefined) {
    action = '<p>Connect to the internet to check your attempt.</p><button onclick="checkChapterOneAttempt()">Check attempt</button>';
  } else if (chapterOneState) {
    action = '<button onclick="showChapterOneAttempt()" ' + (available ? '' : 'disabled') + '>Resume attempt</button>';
  } else {
    action = '<button onclick="requestChapterOne(\'start\')" ' + (available ? '' : 'disabled') + '>Start Chapter 1 mock exam</button>';
  }
  return '<article class="hero"><div><small>TRANSITION ELEMENTS</small><h2>' + chapterOneMock.title +
    '</h2><p>20 multiple-choice questions · 40 minutes · One attempt per account</p>' +
    '<p>Stay connected to save answers. The timer keeps running when you leave, and you can resume with the same account.</p>' +
    action + (chapterOneMessage ? '<p role="status">' + esc(chapterOneMessage) + '</p>' : '') + '</div></article>';
}

function showChapterOneAttempt(redraw = true) {
  if (!chapterOneState || chapterOneState.legacy) return false;
  const qs = chapterOneQuestions();
  if (qs.length !== chapterOneMock.ids.length) return false;
  session = null;
  page = 'Mock Exams';
  openChapterOneWhenReady = false;
  const {run_id, answers, remaining_ms, submitted_at} = chapterOneState;
  exam = {kind:chapterOneMock.kind, runId:run_id, qs, answers:{...answers},
    end:chapterOneState.localDeadline ?? Date.now() + remaining_ms, done:false};
  if (submitted_at) {
    exam.submittedAt = submitted_at;
    if (d.exams.some(result => result.runId === run_id)) {
      exam.done = true;
      exam.score = qs.filter((q,i) => exam.answers[i] === q.correct).length;
    } else {
      finalizeExamLocally();
      return true;
    }
  }
  if (redraw) render();
  return true;
}

function setChapterOneStatus(message) {
  chapterOneMessage = message;
  const status = $('#chapter-one-status');
  if (status) status.textContent = message;
}

async function requestChapterOne(action, index = null, option = null) {
  if (chapterOneBusy) return;
  if (!navigator.onLine) {
    setChapterOneStatus('Reconnect to save an answer or check the result.');
    if (page === 'Mock Exams') render();
    return;
  }
  if (action === 'start' && (chapterOneQuestions().length !== chapterOneMock.ids.length ||
      d.exams.some(result => result.kind === chapterOneMock.kind))) return;
  chapterOneBusy = true;
  const fixedView = exam?.kind === chapterOneMock.kind && !exam.done;
  if (fixedView) {
    $('#view').querySelectorAll?.('input[type="radio"], #exam-submit').forEach(control => { control.disabled = true; });
    setChapterOneStatus('Saving…');
  } else if (action === 'start') {
    render();
  }

  try {
    const {db, check} = window.Academy;
    const result = check(await db.rpc('academy_chapter_one_attempt',
      {p_action:action, p_question:index, p_option:option}));
    const pending = window.Academy.readStorage(localStorage, chapterOneAttemptKey);
    const wasActive = !!chapterOneState && !chapterOneState.submitted_at;
    chapterOneState = result && {...result, localDeadline:Date.now() + result.remaining_ms};
    if (result) {
      try {
        if (result.submitted_at) localStorage.removeItem(chapterOneAttemptKey);
        else localStorage.setItem(chapterOneAttemptKey, JSON.stringify({runId:result.run_id}));
      } catch {}
    }
    const shouldOpen = result && !result.legacy && (action === 'start' ||
      (action === 'status' && (!result.submitted_at || pending || wasActive) && !fixedView));
    if (shouldOpen) {
      openChapterOneWhenReady = true;
      page = 'Mock Exams';
      if ($('#welcome')?.open) $('#welcome').close();
    }
    if (fixedView && result) {
      exam.answers = {...result.answers};
      exam.end = chapterOneState.localDeadline;
      if (result.submitted_at) {
        exam.submittedAt = result.submitted_at;
        finalizeExamLocally();
      }
    }
    setChapterOneStatus(action === 'answer' && !result?.submitted_at ? 'Answer saved' : '');
    if (action !== 'answer' || result?.submitted_at) {
      chapterOneBusy = false;
      if (page === 'Mock Exams') render();
    }
  } catch (error) {
    setChapterOneStatus('Could not sync the attempt. Check your connection and try again.');
    if (page === 'Mock Exams') render();
  } finally {
    chapterOneBusy = false;
    $('#view').querySelectorAll?.('input[type="radio"], #exam-submit').forEach(control => { control.disabled = false; });
  }
}

function checkChapterOneAttempt() {
  return requestChapterOne('status');
}

function setExamAnswer(index, option) {
  if (!exam || exam.done || !exam.qs[index]) return;
  if (Date.now() >= exam.end) { finishExam(); return; }
  if (exam.kind !== chapterOneMock.kind) { exam.answers[index] = option; return; }
  void requestChapterOne('answer', index, option);
}

function submitChapterOneAttempt() {
  if (chapterOneBusy || Date.now() < nextChapterOneRetry) return;
  nextChapterOneRetry = Date.now() + 3000;
  void requestChapterOne('submit');
}

const renderWithContent = render;
render = function () {
  if (nextBank && !session && (!exam || exam.done)) {
    personalWorkspace();
    publishedBank = nextBank;
    nextBank = null;
    hydrateQuestions();
  }
  if (openChapterOneWhenReady) showChapterOneAttempt(false);
  renderWithContent();
  if (page === 'Mock Exams') updateExamClock();
  if (page === 'Library') showPublishedResources();
};
function showPublishedResources() {
  const panel = document.createElement('article');
  const title = document.createElement('h2');
  const list = document.createElement('div');
  title.textContent = 'Published resources';
  panel.append(title, list);
  $('#view').append(panel);
  const {db, check} = window.Academy;
  if (!navigator.onLine) {
    list.textContent = 'Connect to open the published resources.';
    return;
  }
  list.textContent = 'Loading resources…';
  Promise.resolve(db.from('academy_resources').select('title,payload').eq('status','published').order('title'))
    .then(check).then(rows => {
      list.replaceChildren();
      if (!rows.length) list.textContent = 'No published resources yet.';
      for (const row of rows) {
        const item = document.createElement('div');
        const name = document.createElement('strong');
        const description = document.createElement('p');
        const resource = row.payload ?? {};
        name.textContent = row.title;
        description.textContent = resource.text || '';
        item.append(name, description);
        if (resource.storagePath) {
          const link = document.createElement('button');
          link.type = 'button';
          link.textContent = 'Open file';
          link.onclick = async () => {
            const target = window.open('about:blank', '_blank');
            if (!target) return alert('Allow a new tab to open the resource.');
            target.opener = null;
            try {
              const {signedUrl} = check(await db.storage.from('academy-resources').createSignedUrl(resource.storagePath,120));
              target.location.replace(signedUrl);
            } catch (error) {
              target.close();
              alert(error.message);
            }
          };
          item.append(link);
        } else if (resource.resourceUrl) {
          try {
            const url = new URL(resource.resourceUrl);
            if (url.protocol === 'https:') {
              const link = document.createElement('a');
              link.href = url.href;
              link.target = '_blank';
              link.rel = 'noopener';
              link.textContent = 'Open resource';
              item.append(link);
            }
          } catch {}
        }
        list.append(item);
      }
    }).catch(error => { list.textContent = error.message || 'Could not load resources.'; });
}
window.Academy.setQuestions = setPublishedQuestions;
window.Academy.openedWithChapterOneExam = () => openChapterOneWhenReady || exam?.kind === chapterOneMock.kind;
window.Academy.checkChapterOneAttempt = checkChapterOneAttempt;
window.addEventListener('online', checkChapterOneAttempt);
refreshNavArt();
render();
