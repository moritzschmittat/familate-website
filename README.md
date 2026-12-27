# familate-website

The public website at https://familate.com: home page, privacy policy and support.

Plain HTML and CSS. The English pages are written by hand; the German, Polish and Dutch ones in `de/`, `pl/` and `nl/` are made from them. GitHub Pages publishes the `main` branch on every push.

- `index.html` home page
- `privacy.html` privacy policy
- `support.html` help and account deletion
- `styles.css` shared styles
- `assets/` logo and fonts (Outfit and DM Sans, SIL Open Font License)

After changing an English page, add the new sentences to `tools/words.json` and run `python3 tools/translate.py`. It lists anything left untranslated. Do not edit `de/`, `pl/` or `nl/` by hand. When Google Play opens in those countries, set `PLAY_LIVE = True` there and correct the sentence about availability.
