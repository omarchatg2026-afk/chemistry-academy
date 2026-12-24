/* V4.6 — authenticate first, then load existing academy scripts. */
(async function(){
 const status=document.getElementById('academy-gate'),main=document.querySelector('main');
 const fail=msg=>{status.textContent=msg;document.getElementById('academy-retry').hidden=false};
 const load=src=>new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=()=>reject(Error('Failed to load '+src));document.body.append(s)});
 try{
  const {createClient}=await import('https://esm.sh/@supabase/supabase-js@2.49.4');
  const db=createClient("https://knfmktiaelydphmxkasv.supabase.co","sb_publishable_W4FoUvdIaBc6jnTkzH9vhA_n533W361",{auth:{storageKey:'chemistry-v4-auth',persistSession:true,autoRefreshToken:true}});
  const session=await db.auth.getSession();if(session.error)throw session.error;
  if(!session.data.session){location.replace('./accounts');return}
  const user=await db.auth.getUser();if(user.error)throw user.error;const uid=user.data.user.id;
  const member=await db.from('academy_members').select('role,active').eq('user_id',uid).maybeSingle();
  if(member.error)throw member.error;
  if(!member.data?.active){location.replace('./accounts?stay=1');return}
  window.ACADEMY_USER_ID=uid;window.ACADEMY_ROLE=member.data.role;window.ACADEMY_DB=db;
  window.ACADEMY_FRESH=localStorage.getItem('academy-demo-v1:'+uid)===null;
  window.ACADEMY_CLOUD={url:"https://knfmktiaelydphmxkasv.supabase.co",publishableKey:"sb_publishable_W4FoUvdIaBc6jnTkzH9vhA_n533W361"};
  status.textContent='Loading published question bank…';
  const fields='id,title,chapter:payload->>chapter,lesson:payload->>lesson,question_type:payload->>question_type,correct:payload->>correct,options:payload->options,explanation:payload->>text,source:payload->>source,original_text:payload->>original_text,exam_year:payload->>exam_year,difficulty:payload->>difficulty';
  const bank=await db.from('academy_questions').select(fields).eq('status','published').order('id').limit(1000);
  if(bank.error)throw bank.error;
  window.ACADEMY_BANK=bank.data||[];
  await load('./app.js?v=46');await load('./notes.js?v=46');await load('./academy-v46.js?v=46');
  main.hidden=false;status.hidden=true;
  const welcome=document.getElementById('welcome');if(!sessionStorage.getItem('academy-v46-welcome:'+uid)){welcome.showModal();document.getElementById('enter-academy').onclick=()=>{sessionStorage.setItem('academy-v46-welcome:'+uid,'1');welcome.close()}}
  document.getElementById('academy-account').hidden=false;document.getElementById('academy-logout').hidden=false;
  document.getElementById('academy-logout').onclick=async()=>{if(!confirm('Sign out? Unsynced changes remain on this device.'))return;try{const result=await db.auth.signOut({scope:'local'});if(result.error)throw result.error;location.replace('./accounts')}catch(e){alert(e.message)}};
  db.auth.onAuthStateChange((event)=>{if(event==='SIGNED_OUT')location.replace('./accounts')});
 }catch(e){fail('Academy could not connect. '+(e.message||'Please retry online.'))}
})();