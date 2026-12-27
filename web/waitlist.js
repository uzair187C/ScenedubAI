// The waitlist form. Google login comes from Firebase and entries are saved in Supabase.
// When config.js is empty it is an honest preview.
{
const $ = id => document.getElementById(id);
const config = window.SCENEDUB, live = Boolean(config?.supabaseUrl), SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
let user = null, loading = null;

const say = (text, bad) => { $('msg').textContent = text; $('msg').classList.toggle('bad', Boolean(bad)); };
const connect = () => loading ??= Promise.all(['app', 'auth'].map(n => import(`${SDK}firebase-${n}.js`)))
  .then(([app, auth]) => ({ auth, session: auth.getAuth(app.initializeApp(config.firebase)) }))
  .catch(e => { loading = null; throw e; });
const joined = () => { $('form').classList.add('joined'); say('You’re on the waitlist. We’ll write to you when there is something to try.'); };

function setUser(u) {
  user = u;
  $('google').hidden = $('mailbox').hidden = Boolean(u);
  $('signed').hidden = !u;
  if (u) $('signed').textContent = `Signed in as ${u.email}. Choose your languages to finish.`;
}

if (!live) say('Preview: Google sign-in isn’t connected yet and nothing is saved.');
else {
  // Load Firebase only when someone reaches the form, then pick up an earlier sign-in.
  const near = new IntersectionObserver(es => { if (!es[0].isIntersecting) return; near.disconnect(); connect().then(async fb => { await fb.session.authStateReady(); if (fb.session.currentUser && !user) setUser(fb.session.currentUser); }).catch(() => {}); }, { rootMargin: '400px' });
  near.observe($('form'));
}

$('google').addEventListener('click', async () => {
  if (!live) return say('Google sign-in will work once the site is online.');
  try {
    const fb = await connect();
    const { user: u } = await fb.auth.signInWithPopup(fb.session, new fb.auth.GoogleAuthProvider());
    say(''); setUser(u);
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
    const answer = await fetch(`${config.supabaseUrl}/rest/v1/rpc/join_waitlist`, {
      method: 'POST', headers: { apikey: config.supabaseKey, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(20000),
      body: JSON.stringify({ email, from_lang: $('from').value, into_lang: $('into').value, owns_video: $('owns').value === 'own', wants: $('want').value.trim() }),
    });
    if (!answer.ok) throw Error(answer.status);
    joined();
  } catch { say('We couldn’t save that, so you’re not on the waitlist yet. Check your connection and try again.', true); }
  $('join').disabled = false;
});
}
