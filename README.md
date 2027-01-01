# Jazz Gym

Improvisation practice for piano and organ: a backing band, one rule at a time, recorded takes, and a tune tracker.
It's a plain web app with no build step. Open the folder in VS Code and use **Live Server** to run it.

## Where things are
- `js/gym.js`: the forms (marabi loop, blues, 2–5–1), the constraints and the suggested tunes. Start here to change or add one.
- `js/band.js`: what the bass, chords and drums play in each feel, and the sounds.
- `js/theory.js`: chords, scales, voicings and chart reading.
- `js/midi.js`, `js/store.js`, `js/app.js`: keyboard input, saving, and the screens.

Run the tests with `npm test`.

## Put it on your phone
Push to a public GitHub repo, then Settings → Pages → Deploy from a branch → `main`, `/ (root)`.
Open the link on your phone and choose **Install app** or **Add to Home screen**.

## Your data
Tunes, charts and takes are saved only on the device you use. Nothing you enter goes to GitHub.
Use the backup file (bottom of Tunes) to move tunes and note takes between devices.

Fonts: Gabarito and Figtree, SIL Open Font License (see `fonts/`).
