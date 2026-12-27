// Both keys are meant to be public. Firebase does the Google login; Supabase stores the waitlist,
// and supabase/migrations only lets the website add people, never read the list.
// If supabaseUrl is empty, the form tells visitors that nothing is saved.
window.SCENEDUB = {
  firebase: {
    apiKey: 'AIzaSyBOKlEwLQTMrLtrySTbPSr_xDIvKfhz9SM',
    authDomain: 'scenedub-ai.firebaseapp.com',
    projectId: 'scenedub-ai',
    appId: '1:767824470732:web:97eff0d915f1b5a6149869',
  },
  supabaseUrl: 'https://xwixecgdzvvbjhxwqims.supabase.co',
  supabaseKey: 'sb_publishable_hJak4vGpJTgmwX2dOOrCDA_8o1UNQnq',
};
