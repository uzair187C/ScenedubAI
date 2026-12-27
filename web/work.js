// The "Work with us" form. Enquiries are saved in Supabase, apart from the waitlist.
// When config.js is empty it is an honest preview.
{
const form = document.getElementById('enquiry'), config = window.SCENEDUB, live = Boolean(config?.supabaseUrl);
const { kind, name, email, organisation, message } = form.elements, button = form.querySelector('.cta'), msg = form.querySelector('.msg');
const say = (text, bad) => { msg.textContent = text; msg.classList.toggle('bad', Boolean(bad)); };
const ASK = {
  collaboration: ['What would you like to do together?', 'What you do, and what you have in mind'],
  project: ['What would you like dubbed?', 'What it is, how long, and from which language into which'],
  business: ['What does your company need?', 'What you make, and where dubbing would help'],
  suggestion: ['What do you suggest?', 'A language, a feature, or something we should change'],
};
const label = id => form.querySelector(`label[for=${id}]`), suggesting = () => kind.value === 'suggestion';
// A suggestion can be sent without a name or an email.
const ask = () => {
  [label('work-message').textContent, message.placeholder] = ASK[kind.value];
  label('work-name').textContent = suggesting() ? 'Your name (optional)' : 'Your name';
  label('work-email').textContent = suggesting() ? 'Email, if you’d like a reply (optional)' : 'Email';
  organisation.parentElement.hidden = suggesting();
};
form.addEventListener('change', e => { if (e.target.name === 'kind') ask(); });
ask();
if (!live) say('Preview: nothing you send here is saved.');

form.addEventListener('submit', async e => {
  e.preventDefault();
  if (!suggesting() && !name.value.trim()) { name.focus(); return say('Enter your name.', true); }
  if (!email.checkValidity() || !(suggesting() || email.value.trim())) { email.focus(); return say('Enter a full email address, such as you@example.com.', true); }
  if (!message.value.trim()) { message.focus(); return say('Write a line or two first.', true); }
  if (!live) return say('The form works, but this is a preview, so your message was not sent.');
  button.disabled = true; say('Sending…');
  try {
    const answer = await fetch(`${config.supabaseUrl}/rest/v1/rpc/send_enquiry`, {
      method: 'POST', headers: { apikey: config.supabaseKey, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(20000),
      body: JSON.stringify({ kind: kind.value, name: name.value.trim(), email: email.value.trim(), organisation: suggesting() ? '' : organisation.value.trim(), message: message.value.trim() }),
    });
    if (!answer.ok) throw Error(answer.status);
    form.classList.add('joined'); say(suggesting() ? 'Thank you. We have your suggestion.' : 'We have your enquiry. We’ll reply by email.');
  } catch { say('We couldn’t send that. Your message is still here, so check your connection and try again.', true); }
  button.disabled = false;
});
}
