#!/usr/bin/env python3
"""Makes the German, Polish and Dutch pages from the English ones.

Edit the English pages (index.html, support.html, privacy.html), add the new sentences to
tools/words.json, then run:   python3 tools/translate.py

It writes /de, /pl and /nl, and keeps the language menu, the links between the languages and
sitemap.xml in step. It stops and lists any English sentence that has no translation yet.
"""
import html, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://familate.com'
PAGES = {'index.html': '', 'support.html': 'support.html', 'privacy.html': 'privacy.html'}
NAMES = {'en': 'English', 'de': 'Deutsch', 'pl': 'Polski', 'nl': 'Nederlands'}
LOCALE = {'de': 'de_DE', 'pl': 'pl_PL', 'nl': 'nl_NL'}
MENU = {'en': 'Language', 'de': 'Sprache', 'pl': 'Język', 'nl': 'Taal'}
# Set to True once Google Play offers the app in Germany, Poland and the Netherlands.
PLAY_LIVE = True
SAME = {'App Store', 'Google Play', 'Amazon Appstore', 'Amazon Fire', 'Familate', 'Supabase', 'Expo', 'SiteGround', 'Timers', 'Tablets', 'welcome@familate.com', 'Schmittat Ltd', 'familate.com/app', 'ico.org.uk'}
words = json.load(open(f'{ROOT}/tools/words.json', encoding='utf8'))


def url(lang, page):
    return ('/' if lang == 'en' else f'/{lang}/') + PAGES[page]


def money(text, lang):
    form = {'de': r'\1,\2&nbsp;£', 'pl': r'\1,\2&nbsp;£', 'nl': r'£&nbsp;\1,\2'}[lang]
    return re.sub(r'(?:&pound;|£)(\d+)\.(\d\d)', form, text)


def plain(text):
    return html.unescape(re.sub(r'<[^>]+>', '', text)).replace('\u00a0', ' ')


def furniture(s, lang, page):
    """The language menu, and the tags that tell search engines about the other languages."""
    s = re.sub(r'\n<link rel="alternate" hreflang=[^\n]*', '', s)
    links = ''.join(f'\n<link rel="alternate" hreflang="{l}" href="{SITE}{url(l, page)}">' for l in NAMES)
    links += f'\n<link rel="alternate" hreflang="x-default" href="{SITE}{url("en", page)}">'
    s = re.sub(r'(<link rel="canonical"[^>]*>)', lambda m: m[1] + links, s, count=1)
    s = re.sub(r'\n  <details class="lang">.*?</details>', '', s, flags=re.S)
    items = ''.join(
        f'<a href="{url(l, page)}" lang="{l}" hreflang="{l}"{" aria-current=" + chr(34) + "page" + chr(34) if l == lang else ""}>{n}</a>'
        for l, n in NAMES.items())
    menu = f'\n  <details class="lang"><summary aria-label="{MENU[lang]}">{lang.upper()}</summary><div>{items}</div></details>'
    return s.replace('</nav>\n</header>', '</nav>' + menu + '\n</header>', 1)


def hint(s, page):
    """On the English pages: a line in the visitor's own language when we have one."""
    s = re.sub(r'\n<div class="hint" hidden>.*?<!-- /hint -->', '', s, flags=re.S)
    data = {l: [words['@hint'][l], url(l, page)] for l in LOCALE}
    block = '''
<div class="hint" hidden><a></a><button type="button" aria-label="Close">&times;</button></div>
<script>
// A visitor whose browser is set to German, Polish or Dutch is told about the page in that language.
(function () {
  var pages = %s;
  var code = (navigator.language || '').slice(0, 2).toLowerCase();
  var closed = false;
  try { closed = localStorage.getItem('familate.hint') === 'closed'; } catch (e) {}
  if (!pages[code] || closed) return;
  var bar = document.querySelector('.hint'), link = bar.querySelector('a');
  link.textContent = pages[code][0]; link.href = pages[code][1]; link.lang = code; bar.hidden = false;
  bar.querySelector('button').onclick = function () {
    bar.hidden = true;
    try { localStorage.setItem('familate.hint', 'closed'); } catch (e) {}
  };
})();
</script><!-- /hint -->''' % json.dumps(data, ensure_ascii=False)
    return s.replace('<body>', '<body>' + block, 1)


def untranslated(s):
    body = re.sub(r'<script.*?</script>|<svg.*?</svg>|<style.*?</style>', '', s[s.index('<title>'):], flags=re.S)
    found = [t.strip() for t in re.findall(r'>([^<>]+)<', body)]
    found += re.findall(r'(?:alt|title|aria-label)="([^"]+)"', body)
    for block in re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S):
        found += re.findall(r'"(?:name|text|description|audienceType|applicationSubCategory)": "((?:[^"\\]|\\.)*)"', block)
    return found


missing = set()
for page in PAGES:
    english = open(f'{ROOT}/{page}', encoding='utf8').read()
    english = hint(furniture(english, 'en', page), page)
    open(f'{ROOT}/{page}', 'w', encoding='utf8').write(english)
    base = re.sub(r'\n<div class="hint" hidden>.*?<!-- /hint -->', '', english, flags=re.S)
    for lang in LOCALE:
        s = base
        for en in sorted((k for k in words if not k.startswith('@')), key=len, reverse=True):
            to = money(words[en].get(lang, en), lang)
            s = s.replace(f'>{en}<', f'>{to}<')
            s = s.replace(f'"{en}"', '"' + to.replace('"', '&quot;') + '"') if '\\' not in en and '<' not in en else s
            raw = json.dumps(plain(en), ensure_ascii=False)
            s = s.replace(raw, json.dumps(plain(to), ensure_ascii=False))
        s = s.replace('subject=Tester%20family', 'subject=' + words['Tester%20family'][lang])
        s = s.replace('<html lang="en-GB">', f'<html lang="{lang}">').replace('content="en_GB"', f'content="{LOCALE[lang]}"')
        s = re.sub(r'("@id": "https://familate.com/#site".*?"inLanguage": )"en-GB"', rf'\1"{lang}"', s, flags=re.S)
        s = s.replace(f'"{SITE}{url("en", page)}"', f'"{SITE}{url(lang, page)}"') if page != 'index.html' else s
        if page == 'index.html':
            s = s.replace(f'<meta property="og:url" content="{SITE}/">', f'<meta property="og:url" content="{SITE}/{lang}/">')
            s = s.replace(f'<link rel="canonical" href="{SITE}/">', f'<link rel="canonical" href="{SITE}/{lang}/">')
        else:
            # the lines about the other languages must keep pointing at the English page
            s = furniture(s, lang, page)
        s = furniture(s, lang, page)
        s = re.sub(r'(src|href)="(assets/|styles\.css|films\.js)', r'\1="/\2', s)
        s = s.replace('assets/screens/', f'assets/screens/{lang}/').replace('assets/share.png', f'assets/share-{lang}.png')
        s = s.replace('href="/"', f'href="/{lang}/"').replace('href="/#how"', f'href="/{lang}/#how"')
        s = furniture(s, lang, page)
        s = s.replace('apps.apple.com/gb/', f'apps.apple.com/{lang}/')
        # Amazon has no app shop of its own for Poland and the Netherlands that we know of; people there use the German one.
        s = s.replace('www.amazon.co.uk/', 'www.amazon.de/')
        if not PLAY_LIVE:
            s = re.sub(r'(Google Play</a>\n\s*</div>)', lambda m: m[1] + f'\n      <p class="small">{words["@play"][lang]}</p>', s)
        os.makedirs(f'{ROOT}/{lang}', exist_ok=True)
        open(f'{ROOT}/{lang}/{page}', 'w', encoding='utf8').write(s)
        known = {plain(k) for k in words} - SAME
        here = {plain(w[lang]) for k, w in words.items() if lang in w}
        for text in untranslated(s):
            t = plain(text)
            if t in known and t not in here:
                missing.add((lang, page, t))
        english_bits = {plain(x) for x in untranslated(base)} - SAME
        for t in {plain(x) for x in untranslated(s)} & english_bits:
            if re.search(r'[a-z]{3}', t) and t not in here and t not in NAMES.values():
                missing.add((lang, page, t))

lines = ['<?xml version="1.0" encoding="UTF-8"?>',
         '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
for page in PAGES:
    date = re.search(r'styles\.css\?v=(\d{4})(\d\d)(\d\d)', open(f'{ROOT}/{page}', encoding='utf8').read())
    for lang in NAMES:
        alt = ''.join(f'<xhtml:link rel="alternate" hreflang="{l}" href="{SITE}{url(l, page)}"/>' for l in NAMES)
        lines.append(f'  <url><loc>{SITE}{url(lang, page)}</loc><lastmod>{"-".join(date.groups())}</lastmod>{alt}</url>')
open(f'{ROOT}/sitemap.xml', 'w', encoding='utf8').write('\n'.join(lines + ['</urlset>', '']))

for item in sorted(missing):
    print('NOT TRANSLATED', *item)
sys.exit(1 if missing else 0)
