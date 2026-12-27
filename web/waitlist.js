// The waitlist form. Uses Firebase when config.js is filled in; otherwise it is an honest preview.
{
const $ = id => document.getElementById(id);
const config = window.SCENEDUB, live = Boolean(config?.apiKey), SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
let user = null, loading = null;

const say = (text, bad) => { $('msg').textContent = text; $('msg').classList.toggle('bad', Boolean(bad)); };
const connect = () => loading ??= Promise.all(['app', 'auth', 'firestore-lite'].map(n => import(`${SDK}firebase-${n}.js`)))
  .then(([app, auth, store]) => { const a = app.initializeApp(config); return { auth, store, session: auth.getAuth(a), db: store.getFirestore(a) }; })
  .catch(e => { loading = null; throw e; });
const joined = () => { $('form').classList.add('joined'); say('You’re on the waitlist. We’ll write to you when there is something to try.'); };

async function setUser(u, fb) {
  user = u;
  $('google').hidden = $('mailbox').hidden = Boolean(u);
  $('signed').hidden = !u;
  if (!u) return;
  $('signed').textContent = `Signed in as ${u.email}. Choose your languages to finish.`;
  const entry = await fb.store.getDoc(fb.store.doc(fb.db, 'waitlist', u.uid));
  if (entry.exists()) { $('signed').textContent = `Signed in as ${u.email}.`; joined(); }
}

if (!live) say('Preview: Google sign-in isn’t connected yet and nothing is saved.');
else {
  // Load Firebase only when someone reaches the form, then pick up an earlier sign-in.
  const near = new IntersectionObserver(es => { if (!es[0].isIntersecting) return; near.disconnect(); connect().then(async fb => { await fb.session.authStateReady(); if (fb.session.currentUser && !user) await setUser(fb.session.currentUser, fb); }).catch(() => {}); }, { rootMargin: '400px' });
  near.observe($('form'));
}

$('google').addEventListener('click', async () => {
  if (!live) return say('Google sign-in will work once the site is connected to Firebase.');
  try {
    const fb = await connect();
    const { user: u } = await fb.auth.signInWithPopup(fb.session, new fb.auth.GoogleAuthProvider());
    say(''); await setUser(u, fb);
  } catch (e) {
    if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(e.code)) return say('Google sign-in was closed. Try again, or use your email.');
    if (!user) say('Google sign-in didn’t open. Allow pop-ups and try again, or use your email.', true);
  }
});

$('form').addEventListener('submit', async e => {
  e.preventDefault();
  const email = (user ? user.email : $('email').value).trim();
  if (!user && !(email && $('email').checkValidity())) { $('email').focus(); return say('Enter a full email address, such as you@example.com.', true); }
  for (const id of ['from', 'into']) if (!$(id).value) { $(id).focus(); return say('Choose both languages.', true); }
  if (!$('owns').value) { $('owns').focus(); return say('Tell us whose video it is.', true); }
  if (!live) return say('The form works, but this is a preview, so your answers were not saved.');
  $('join').disabled = true; say('Adding you to the waitlist…');
  try {
    const { store, db } = await connect(), list = store.collection(db, 'waitlist');
    const entry = { email, from: $('from').value, into: $('into').value, owns: $('owns').value === 'own', wants: $('want').value.trim(), at: store.serverTimestamp() };
    if (user) entry.uid = user.uid;
    await store.setDoc(user ? store.doc(list, user.uid) : store.doc(list), entry);
    joined();
  } catch { say('We couldn’t save that. Check your connection and try again.', true); }
  $('join').disabled = false;
});
}
