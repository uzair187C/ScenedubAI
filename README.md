# SceneDub.ai website

- `web/`: the whole site, plain HTML, CSS and JavaScript with no build step.
- `web/audio.js` mixes the demo live. `web/forms.js` draws the 3D landscape from `web/sound.js` (measurements of the audio files). `web/vendor/three.slim.js` is three.js 0.187.0, bundled with esbuild from only the parts used.
- `web/waitlist.js`: the waitlist form. Google login comes from Firebase; entries are saved in Supabase.
- `web/config.js`: the public Firebase and Supabase settings. An empty `supabaseUrl` means preview mode, where the form saves nothing and says so.
- `supabase/migrations/`: the waitlist table. The site can only add people through `join_waitlist()`; nobody can read the list with the public key. Read it in the Supabase dashboard, under Table Editor.
- `audio-tools/`: scripts that made the demo voices and sounds. The three characters were designed from written descriptions with Qwen3-TTS (Apache 2.0, `design_voices.py`), spoken in five languages with Chatterbox Multilingual (MIT, `speak_lines.py`) and placed in the site with `place_lines.py`. The flat voice-over is Supertonic 3 (MIT) and Kokoro (Apache 2.0). Urdu is spoken by the Hindi setting reading the same words.

## See it on your own computer
Double-clicking `index.html` is not enough, because browsers block sound and 3D files opened that way. With Python installed, run `python -m http.server 8000` inside `web/` and open http://localhost:8000.

## To put a new version online
In the Firebase console, open Cloud Shell (the terminal button at the top) and run:

```
rm -rf ScenedubAI && git clone https://github.com/uzair187C/ScenedubAI.git && cd ScenedubAI && firebase deploy --only hosting
```

For scenedub.ai itself, add it under Hosting > Custom domains and under Authentication > Settings > Authorized domains.

Firebase's free plan allows 360 MB of downloads a day. Supabase's free plan pauses a project after a week without activity and keeps no backups.

## Standing rules
No faces, eyes or other facial features anywhere, including Google profile photos. Demos not made by the real pipeline are labelled concept demos.

## Keeping the waitlist awake

Supabase pauses free projects that are quiet for about a week. `.github/workflows/keep-database-awake.yml` sends it a few harmless requests every six hours and fails visibly if the database does not answer.
