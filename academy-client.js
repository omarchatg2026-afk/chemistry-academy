const config = window.AcademyConfig;
const worker = navigator.serviceWorker?.register('./sw.js?v=50', {updateViaCache: 'none'}).catch(() => {});
const client = new Promise((resolve, reject) => {
  const js = document.createElement('script');
  js.src = config.sdk;
  js.crossOrigin = 'anonymous';
  js.onload = () => {
    try {
      resolve(window.supabase.createClient(config.url, config.publishableKey, {
        auth: {storageKey: config.storageKey, flowType: 'implicit', detectSessionInUrl: true}
      }));
    } catch (error) { reject(error); }
  };
  js.onerror = () => reject(Error('Could not load account services. Reconnect and reload.'));
  document.head.append(js);
});

function check(result) {
  if (result.error) throw result.error;
  return result.data;
}

function readStorage(store, key) {
  try { return JSON.parse(store.getItem(key)); } catch { return null; }
}

async function membership(db) {
  if (!navigator.onLine) {
    const session = readStorage(localStorage, config.storageKey);
    const id = session?.user?.id;
    const cached = id && readStorage(localStorage, 'academy-v46-membership:' + id);
    return {user: session?.user ?? null, member: cached?.role === 'student' ? cached : null};
  }

  const {session} = check(await db.auth.getSession());
  if (!session) return {user: null, member: null};
  const result = await db.auth.getUser();
  if (result.error && (result.error.status === 401 || result.error.name === 'AuthSessionMissingError')) {
    await db.auth.signOut({scope:'local'});
    return {user:null, member:null};
  }
  const {user} = check(result);
  if (!user) return {user:null, member:null};
  const member = check(await db.from('academy_members').select('role,active').eq('user_id', user.id).maybeSingle());
  const key = 'academy-v46-membership:' + user.id;
  if (member?.active && member.role === 'student') localStorage.setItem(key, JSON.stringify(member));
  else localStorage.removeItem(key);
  return {user, member};
}

async function signOut(db) {
  const id = readStorage(localStorage, config.storageKey)?.user?.id;
  if (navigator.onLine) check(await db.auth.signOut({scope: 'local'}));
  else {
    localStorage.removeItem(config.storageKey);
    localStorage.removeItem(config.storageKey + '-code-verifier');
    localStorage.removeItem(config.storageKey + '-user');
  }
  if (id) localStorage.removeItem('academy-v46-membership:' + id);
}

export {client, worker, config, check, membership, signOut, readStorage};
