# familate-website

The public website at https://familate.com: home page, privacy policy and support.

Plain HTML and CSS. The English pages are written by hand; the German, Polish and Dutch ones in `de/`, `pl/` and `nl/` are made from them. GitHub Pages publishes the `main` branch on every push.

- `index.html` home page
- `privacy.html` privacy policy
- `support.html` help and account deletion
- `styles.css` shared styles
- `assets/` logo and fonts (Lexend, SIL Open Font License)

After changing an English page, add the new sentences to `tools/words.json` and run `python3 tools/translate.py`. It lists anything left untranslated. Do not edit `de/`, `pl/` or `nl/` by hand. When Google Play opens in those countries, set `PLAY_LIVE = True` there and correct the sentence about availability.

## When Amazon has approved the app

1. `index.html`: remove the line with `class="soon"`, change the two "Amazon Fire" buttons from `#devices` to the Amazon link, and `'#devices'` in the script too.
2. Change "arrives in the Amazon Appstore any day now" in the questions (page and the list for search engines), "as soon as Familate is in the Amazon Appstore" in `support.html`, and the two lines in `llms.txt`.
3. Try the links from Germany, Poland and the Netherlands (`tools/translate.py` sends all three to amazon.de).
