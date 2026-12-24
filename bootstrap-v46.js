/* V4.6 — authenticate first, then load existing academy scripts. */
(async function(){
 const status=document.getElementById('academy-gate'),main=document.querySelector('main');
 const fail=msg=>{status.textContent=msg;document.getElementById('academy-retry').hidden=false};
 let db=null,uid=null,role=null,offline=false; const load=src=>new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=()=>reject(Error('Failed to load '+src));document.body.append(s)});
 try{
  const authKey48='chemistry-v4-auth',rememberKey48='academy-remember-v48';if(localStorage.getItem(rememberKey48)!=='1'){localStorage.removeItem(authKey48);localStorage.removeItem(authKey48+'-code-verifier')}const authStore48={getItem:k=>sessionStorage.getItem(k)??(localStorage.getItem(rememberKey48)==='1'?localStorage.getItem(k):null),setItem:(k,v)=>{if(localStorage.getItem(rememberKey48)==='1'&&!sessionStorage.getItem(authKey48)){localStorage.setItem(k,v)}else{sessionStorage.setItem(k,v)}},removeItem:k=>{sessionStorage.removeItem(k);localStorage.removeItem(k)}};
  if(!navigator.onLine){offline=true;const cached=JSON.parse(localStorage.getItem('academy-v46-verified')||'null');const session=JSON.parse(authStore48.getItem(authKey48)||'null');if(!session?.user?.id){location.replace('./accounts');return}if(!cached||cached.uid!==session.user.id||Number(session.expires_at)*1000<=Date.now()||cached.expires<=Date.now())throw Error('Connect to the internet to verify your account.');uid=cached.uid;role=cached.role;window.ACADEMY_BANK=JSON.parse(localStorage.getItem('academy-bank-v46:'+uid)||'null');if(!Array.isArray(window.ACADEMY_BANK))throw Error('No offline question bank yet. Connect once online.');window.ACADEMY_USER_ID=uid;window.ACADEMY_ROLE=role;window.ACADEMY_FRESH=false;window.ACADEMY_CLOUD=null;}else{
  const {createClient}=await import('https://esm.sh/@supabase/supabase-js@2.49.4');
  db=createClient("https://knfmktiaelydphmxkasv.supabase.co","sb_publishable_W4FoUvdIaBc6jnTkzH9vhA_n533W361",{auth:{storageKey:authKey48,storage:authStore48,persistSession:true,autoRefreshToken:true}});
  const session=await db.auth.getSession();if(session.error)throw session.error;
  if(!session.data.session){location.replace('./accounts');return}
  const user=await db.auth.getUser();if(user.error)throw user.error;uid=user.data.user.id;
  const member=await db.from('academy_members').select('role,active').eq('user_id',uid).maybeSingle();
  if(member.error)throw member.error;
  if(!member.data?.active){location.replace('./accounts?stay=1');return}
  role=member.data.role;window.ACADEMY_USER_ID=uid;window.ACADEMY_ROLE=role;window.ACADEMY_DB=db;
  window.ACADEMY_FRESH=localStorage.getItem('academy-demo-v1:'+uid)===null;
  window.ACADEMY_CLOUD={url:"https://knfmktiaelydphmxkasv.supabase.co",publishableKey:"sb_publishable_W4FoUvdIaBc6jnTkzH9vhA_n533W361"};
  status.textContent='Loading published question bank…';
  const fields='id,title,chapter:payload->>chapter,lesson:payload->>lesson,question_type:payload->>question_type,correct:payload->>correct,options:payload->options,explanation:payload->>text,source:payload->>source,original_text:payload->>original_text,exam_year:payload->>exam_year,difficulty:payload->>difficulty';
  const bank=await db.from('academy_questions').select(fields).eq('status','published').order('id').limit(1000);
  if(bank.error)throw bank.error;
  window.ACADEMY_BANK=bank.data||[];try{localStorage.setItem('academy-bank-v46:'+uid,JSON.stringify(window.ACADEMY_BANK));localStorage.setItem('academy-v46-verified',JSON.stringify({uid,role,expires:Date.now()+24*3600000}))}catch{} }
  await load('./app.js?v=480');await load('./notes.js?v=462');await load('./academy-v46.js?v=462');
  if(typeof render!=='function'||typeof mergePublished46!=='function'||typeof cloudSync!=='function'||typeof getImages46!=='function')throw Error('Dashboard initialization failed. Reload to retry.');if(!offline&&window.ACADEMY_FRESH&&window.ACADEMY_INITIAL_SYNC)await window.ACADEMY_INITIAL_SYNC;main.hidden=false;status.hidden=true;
  const welcome=document.getElementById('welcome');if(!sessionStorage.getItem('academy-v46-welcome:'+uid)){welcome.showModal();document.getElementById('enter-academy').onclick=()=>{sessionStorage.setItem('academy-v46-welcome:'+uid,'1');welcome.close()}}
  document.getElementById('academy-account').hidden=role!=='admin';document.getElementById('academy-logout').hidden=false;
  document.getElementById('academy-logout').onclick=async()=>{if(!confirm('Sign out? Unsynced changes remain on this device.'))return;try{if(db){const result=await db.auth.signOut({scope:'local'});if(result.error)throw result.error}else authStore48.removeItem(authKey48);localStorage.removeItem(rememberKey48);localStorage.removeItem('academy-v46-verified');location.replace('./accounts')}catch(e){alert(e.message)}};
  const leave=()=>{main.hidden=true;localStorage.removeItem('academy-v46-verified');location.replace('./accounts')};if(db)db.auth.onAuthStateChange((event,s)=>{if(event==='SIGNED_OUT'||(s?.user?.id&&s.user.id!==uid))leave()});window.addEventListener('storage',e=>{if(e.key===authKey48&&!sessionStorage.getItem(authKey48)){try{if(JSON.parse(e.newValue||'null')?.user?.id!==uid)leave()}catch{leave()}}});
  if(offline){const notice=document.querySelector('.notice');notice.textContent='Offline session · changes saved on this device. Reconnect and reopen to sync.';window.addEventListener('online',()=>{notice.textContent='Connection restored · reopen the academy to verify your account and sync.';let b=document.createElement('button');b.textContent='Reconnect & sync';b.onclick=()=>location.reload();notice.append(b)},{once:true})}
 }catch(e){fail('Academy could not connect. '+(e.message||'Please retry online.'))}
})();