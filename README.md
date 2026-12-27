# SceneDub.ai website

- `web/`: the whole site, plain HTML, CSS and JavaScript with no build step.
- `web/audio.js` mixes the demo live. `web/forms.js` draws the 3D landscape from `web/sound.js` (measurements of the audio files). `web/vendor/three.slim.js` is three.js 0.187.0, bundled with esbuild from only the parts used.
- `web/waitlist.js`: Google sign-in and the waitlist, through Firebase Authentication and Firestore.
- `web/config.js`: the Firebase web app settings. Empty means preview mode, where the form saves nothing and says so.
- `firebase/firestore.rules`: visitors can add one entry each; nobody can list, change or delete entries through the site.
- `audio-tools/`: scripts that made the demo voices and sounds. Voices are Supertonic 3 (MIT) and Kokoro (Apache 2.0). Urdu is spoken by the Hindi model reading the same words.

## See it on your own computer
Double-clicking `index.html` is not enough, because browsers block sound and 3D files opened that way. With Python installed, run `python -m http.server 8000` inside `web/` and open http://localhost:8000.

## To go live
1. In the Firebase console, add a web app and paste its settings into `web/config.js`.
2. Turn on Authentication > Google, and create a Firestore database.
3. Add a contact address to `web/privacy.html`.
4. Run `firebase deploy` in this folder. It uses the `scenedub-ai` project from `.firebaserc`.
5. Add scenedub.ai under Hosting > Custom domains and under Authentication > Authorized domains.

The free Spark plan allows 360 MB of downloads a day on Hosting.

## Standing rules
No faces, eyes or other facial features anywhere, including Google profile photos. Demos not made by the real pipeline are labelled concept demos.
