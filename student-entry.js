import {client, check, config, membership, readStorage, signOut} from './academy-client.js?v=51';
import {openBank} from './question-bank.js?v=51';

const byId = id => document.getElementById(id);
const show = (id, visible) => { byId(id).hidden = !visible; };
const say = message => { byId('status').textContent = message; };
const pendingKey = 'academy-v46-pending-activation';
let db;
let busy = false;
let openedUser = null;
const params = new URLSearchParams(location.search);
const returnToAdmin = !params.has('student');

function handle(fn) {
  return async event => {
    event?.preventDefault();
    if (busy) return;
    busy = true;
    const buttons = [...(event?.currentTarget?.querySelectorAll('button') ?? [])];
    buttons.forEach(button => { button.disabled = true; });
    try { await fn(); }
    catch (error) { say(error.message || 'Request failed. Please try again.'); }
    finally {
      busy = false;
      buttons.forEach(button => { button.disabled = false; });
    }
  };
}

function script(path) {
  return new Promise((resolve, reject) => {
    const js = document.createElement('script');
    js.src = path;
    js.onload = resolve;
    js.onerror = () => reject(Error('Could not load the student workspace.'));
    document.body.append(js);
  });
}

async function activate(code) {
  if (!check(await db.rpc('academy_redeem_code', {p_code: code}))) {
    throw Error('Invalid or expired access code.');
  }
}

const welcomeKey = userId => 'academy-v46-welcome-seen:' + userId;

async function openWelcomeAfterExamCheck(user, member) {
  await window.Academy.checkChapterOneAttempt();
  const dialog = byId('welcome');
  if (member.role !== 'student' || openedUser !== user.id || params.has('migrate') ||
      window.Academy.openedWithChapterOneExam() || sessionStorage.getItem(welcomeKey(user.id)) ||
      dialog.open) return;
  dialog.showModal();
  sessionStorage.setItem(welcomeKey(user.id), '1');
}

async function refresh({autoActivate = true} = {}) {
  const {user, member} = await membership(db);
  show('account-logout', !!user);
  show('login', !user);
  show('activation', !!user && !member && navigator.onLine);

  if (openedUser && (user?.id !== openedUser || !member?.active)) {
    show('workspace', false);
    location.replace('./index.html');
    return;
  }
  if (!user) {
    say(navigator.onLine ? 'Sign in or create a student account.' : 'Connect to sign in for the first time.');
    return;
  }
  if (!member) {
    say(navigator.onLine ? 'Enter your access code to activate your student account.' : 'Connect to verify and activate your account.');
    const pending = readStorage(sessionStorage, pendingKey);
    if (pending?.email === user.email?.toLowerCase()) {
      byId('code').value = pending.code;
      if (autoActivate && navigator.onLine) {
        sessionStorage.removeItem(pendingKey);
        try { await activate(pending.code); }
        catch (error) { say(error.message); return; }
        await refresh({autoActivate: false});
      }
    }
    return;
  }
  if (!member.active) { say('This account is disabled.'); return; }
  if (member.role === 'admin' && returnToAdmin) {
    location.replace('./accounts.html');
    return;
  }
  if (openedUser) return;
  say('Opening your workspace…');
  const bank = await openBank(user.id, db);
  window.Academy = {db, user, role: member.role, bank, check, readStorage};
  window.ACADEMY_USER_ID = user.id;
  if (member.role === 'admin') {
    const admin = document.createElement('button');
    admin.textContent = 'Admin Dashboard';
    admin.onclick = () => location.assign('./accounts.html');
    byId('workspace-logout').before(admin);
  }
  await script('./app.js?v=51');
  await script('./notes.js?v=51');
  openedUser = user.id;
  show('account-gate', false);
  show('workspace', true);
  openWelcomeAfterExamCheck(user, member).catch(()=>{});
  if (params.has('migrate')) {
    navigate('Settings');
    byId('academy-migration')?.scrollIntoView({block:'start'});
  }
  bank.onStatus(message => window.Academy.status(message));
  bank.refresh().catch(error => window.Academy.status(error.message));
  window.addEventListener('online', () => {
    bank.refresh().catch(error => window.Academy.status(error.message));
  });
}

byId('enter-academy').onclick = () => byId('welcome').close();
byId('openSignup').onclick = () => { show('auth', false); show('signup', true); };
byId('backLogin').onclick = () => { show('auth', true); show('signup', false); };
byId('auth').onsubmit = handle(async () => {
  const result = check(await db.auth.signInWithPassword({email: byId('email').value.trim(), password: byId('password').value}));
  const userId = result.user?.id ?? result.session?.user?.id;
  if (userId) sessionStorage.removeItem(welcomeKey(userId));
  byId('password').value = '';
  await refresh();
});
byId('signup').onsubmit = handle(async () => {
  const email = byId('signupEmail').value.trim().toLowerCase();
  const code = byId('signupCode').value.trim();
  const fullName = byId('fullName').value.trim();
  const phone = byId('phoneNumber').value.trim();
  if (!fullName || !phone || !code) throw Error('Complete all fields.');
  const result = check(await db.auth.signUp({
    email, password: byId('signupPassword').value,
    options: {emailRedirectTo: new URL('./index.html', location.href).href, data: {full_name: fullName, phone_number: phone}}
  }));
  byId('signupPassword').value = '';
  byId('signupCode').value = '';
  sessionStorage.setItem(pendingKey, JSON.stringify({email, code}));
  if (result.session) await refresh();
  else {
    show('signup', false);
    show('auth', true);
    byId('email').value = email;
    say('Check your email to confirm your account, then sign in. Keep your access code for activation.');
  }
});
byId('redeem').onsubmit = handle(async () => {
  await activate(byId('code').value.trim());
  sessionStorage.removeItem(pendingKey);
  byId('code').value = '';
  await refresh({autoActivate: false});
});
byId('workspace-logout').onclick = byId('account-logout').onclick = handle(async () => {
  try {
    await window.Academy?.flush?.();
    await signOut(db);
    if (openedUser) sessionStorage.removeItem(welcomeKey(openedUser));
    sessionStorage.removeItem(pendingKey);
    location.replace('./index.html');
  } catch (error) {
    if (openedUser) window.Academy.status(error.message);
    throw error;
  }
});
try {
  db = await client;
  await handle(() => refresh())();
  db.auth.onAuthStateChange((event, session) => {
    if (openedUser && (event === 'SIGNED_OUT' || session?.user?.id !== openedUser)) {
      show('workspace', false);
      location.replace('./index.html');
    }
  });
  window.addEventListener('storage', event => {
    if (openedUser && event.key === config.storageKey && readStorage(localStorage, config.storageKey)?.user?.id !== openedUser) {
      show('workspace', false);
      location.replace('./index.html');
    }
  });
  window.addEventListener('online', handle(() => refresh()));
} catch (error) { say(error.message); }
