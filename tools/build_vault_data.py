#!/usr/bin/env python3
"""Rebuild the data the galaxy and the gallery read.

Run from the top of the repository:   python3 tools/build_vault_data.py

It reads
  index.html                 the cards of every work shown on the home page (title, label, status, images)
  tools/vault-codes.json     each shown work's catalogue codes: class, genre and theme only
  tools/vault-process.json   the making and reference photos chosen for a work, with their captions
and writes
  assets/data/vault-works.js
  assets/images/stars/       a small square picture of each work, made when it is missing (needs Pillow)

To add a work: add its card to index.html and its codes to tools/vault-codes.json, then run this.
Nothing private belongs in these files: no owners' names, notes, descriptors, flags or sources.
"""
import json, re, os, html, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def path(*p): return os.path.join(ROOT, *p)

codes = json.load(open(path('tools', 'vault-codes.json'), encoding='utf-8'))
process = json.load(open(path('tools', 'vault-process.json'), encoding='utf-8'))
page = open(path('index.html'), encoding='utf-8').read()

cards = []
for m in re.finditer(r'<figure class="art-card"([^>]*)>(.*?)</figure>', page, re.S):
    attrs, body = m.group(1), m.group(2)
    def g(pat, src=body):
        f = re.search(pat, src, re.S)
        return f.group(1) if f else ''
    shown = g(r'class="art-id">([^<]*)<')
    cv = re.match(r'CV-\d{4}', shown)
    if not cv:
        continue                                   # loose gemstones and other uncatalogued cards
    cv = cv.group(0)
    if cv not in codes:
        sys.exit('No codes for %s in tools/vault-codes.json' % cv)
    cards.append(dict(cv=cv, id=shown, title=html.unescape(g(r'data-title="([^"]*)"')),
                      meta=html.unescape(g(r'data-meta="([^"]*)"')), status=html.unescape(g(r'data-status="([^"]*)"')),
                      full=g(r'href="([^"]*)"'), thumb=g(r'<img src="([^"]*)"'), alt=html.unescape(g(r'alt="([^"]*)"')),
                      w=int(g(r'width="(\d+)"') or 0), h=int(g(r'height="(\d+)"') or 0), archive='data-archive' in attrs))

count = {}
for c in cards: count[c['cv']] = count.get(c['cv'], 0) + 1
seen, works = {}, []
os.makedirs(path('assets', 'images', 'stars'), exist_ok=True)
os.makedirs(path('assets', 'data'), exist_ok=True)
for c in cards:
    seen[c['cv']] = seen.get(c['cv'], 0) + 1
    key = c['cv'] + ('-%d' % seen[c['cv']] if count[c['cv']] > 1 else '')   # several cards can share one number
    parts = [p.strip() for p in c['meta'].split(' · ')]
    dated = [p for p in parts if re.search(r'\b(19|20)\d\d\b', p)]
    date = dated[-1] if dated else ''
    label = ' · '.join(p for p in parts if p != date) if date else c['meta']
    years = re.findall(r'(?:19|20)\d\d', date)
    code = codes[c['cv']]
    subs = [t.strip() for t in code['theme'].split('+') if t.strip()]
    arms = []
    for t in subs:
        if t.split('.')[0] not in arms: arms.append(t.split('.')[0])
    star = 'assets/images/stars/' + os.path.basename(c['thumb']).replace('-thumb', '').rsplit('.', 1)[0] + '-star.jpg'
    if not os.path.exists(path(star)):
        from PIL import Image
        im = Image.open(path(c['thumb'])).convert('RGB'); s = min(im.size)
        l, t = (im.width - s) // 2, (im.height - s) // 2
        im.crop((l, t, l + s, t + s)).resize((240, 240), Image.LANCZOS).save(path(star), quality=82, optimize=True)
    p = process.get(key, {})
    works.append(dict(key=key, id=c['id'], title=c['title'], label=label, date=date[:1].upper() + date[1:],
                      year=int(years[-1]) if years else None, status=c['status'],
                      wip=bool(re.search(r'in progress', c['status'], re.I)), archive=c['archive'],
                      full=c['full'], thumb=c['thumb'], star=star, alt=c['alt'], w=c['w'], h=c['h'],
                      cls=code['class'], genre=code['genre'], subs=subs, arms=arms,
                      process=p.get('wip', []), refs=p.get('refs', [])))

js = json.dumps(works, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
with open(path('assets', 'data', 'vault-works.js'), 'w', encoding='utf-8') as f:
    f.write("/* Chrysanthemum Vault: the works shown in the galaxy and the gallery.\n"
            "   Made by tools/build_vault_data.py from the home page's cards and the public part of the\n"
            "   catalogue codes (class, genre, theme). Owner names, notes, descriptors, flags and sources are not here. */\n"
            "window.VAULT_WORKS=" + js + ";\n")
print('%d works written to assets/data/vault-works.js' % len(works))
