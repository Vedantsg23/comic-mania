#!/usr/bin/env python3
"""Build src/data/openComics.json: freely licensed manga and webcomics, read in full in-app.

- Pepper&Carrot by David Revoy (CC BY 4.0), pages from peppercarrot.com
- Give My Regards to Black Jack by Shuho Sato (released for free reuse in 2012), Internet Archive
- Twokinds by Tom Fischbach (CC BY-NC-SA 4.0), Internet Archive, split into 40-page chapters
- Diesel Sweeties by R Stevens (CC BY-NC 3.0), Internet Archive
Usage: python3 scripts/fetch-open-comics.py
"""
import json, os, re, ssl, urllib.parse, urllib.request

CA = os.path.expanduser('~/.ccr/ca-bundle.crt')
CTX = ssl.create_default_context(cafile=CA) if os.path.exists(CA) else ssl.create_default_context()
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'data', 'openComics.json')

def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'comic-mania-catalog/1.0'})
    return json.load(urllib.request.urlopen(req, context=CTX, timeout=120))

def pepper():
    eps = get('https://www.peppercarrot.com/0_sources/episodes-v1.json')
    issues = []
    for i, e in enumerate(eps, 1):
        if 'en' not in e.get('translated_languages', []):
            continue
        base = f"https://www.peppercarrot.com/0_sources/{e['name']}/low-res/"
        p = e['pages']
        nums = sorted(int(k) for k in p if k.isdigit())
        urls = [base + 'en_' + p['title']] + [base + 'en_' + p[str(n)] for n in nums] + [base + 'en_' + p['credits']]
        title = e['name'].split('_', 1)[1].replace('-', ' ')
        issues.append({'id': e['name'], 'number': i, 'label': title, 'pages': len(urls), 'pageUrls': urls,
                       'cover': base + p['cover']})
    return {
        'id': 'open-pepper-carrot', 'title': 'Pepper&Carrot', 'publisher': 'David Revoy', 'years': '2014–2024',
        'genre': 'Fantasy', 'kind': 'Webcomic', 'license': 'CC BY 4.0', 'licenseUrl': 'https://creativecommons.org/licenses/by/4.0/',
        'homepage': 'https://www.peppercarrot.com/',
        'synopsis': 'A young witch and her cat in the magical world of Hereva. A fully open-source, CC BY webcomic, gorgeously painted by David Revoy.',
        'cover': issues[0]['cover'], 'issues': issues,
    }

def ia_files(ident):
    m = get('https://archive.org/metadata/' + urllib.parse.quote(ident))
    return [(f['name'][:-len('_jp2.zip')], int(f.get('filecount') or 1) - 1) for f in m['files'] if f['name'].endswith('_jp2.zip')]

def black_jack():
    ident = 'manga_Black_Jack_ni_Yoroshiku'
    vols = sorted(ia_files(ident))
    issues = []
    for sub, pages in vols:
        n = int(re.search(r'v(\d+)', sub).group(1))
        issues.append({'id': ident, 'sub': sub, 'number': n, 'label': f'Volume {n}', 'pages': pages})
    return {
        'id': 'open-black-jack', 'title': 'Give My Regards to Black Jack', 'publisher': 'Shuho Sato', 'years': '2002–2006',
        'genre': 'Medical drama', 'kind': 'Manga', 'license': 'Free reuse (author release, 2012)',
        'licenseUrl': 'https://en.wikipedia.org/wiki/Give_My_Regards_to_Black_Jack',
        'homepage': 'https://archive.org/details/' + ident,
        'synopsis': 'Intern Eijiro Saito confronts the brutal realities of Japan\'s hospital system. Shuho Sato released the series for free reuse in 2012.',
        'cover': None, 'issues': issues,
    }

def chunked(ident, title, publisher, years, genre, kind, lic, lic_url, synopsis, size=40):
    files = ia_files(ident)
    sub, total = files[0]
    issues = []
    for i, start in enumerate(range(0, total, size), 1):
        issues.append({'id': ident, 'number': i, 'label': f'Chapter {i}', 'start': start, 'pages': min(size, total - start)})
    return {'id': 'open-' + re.sub(r'[^a-z0-9]+', '-', title.lower()).strip('-'), 'title': title, 'publisher': publisher,
            'years': years, 'genre': genre, 'kind': kind, 'license': lic, 'licenseUrl': lic_url,
            'homepage': 'https://archive.org/details/' + ident, 'synopsis': synopsis, 'cover': None, 'issues': issues}

def main():
    series = [pepper(), black_jack(),
              chunked('twokinds_202410', 'Twokinds', 'Tom Fischbach', '2003–2024', 'Fantasy', 'Webcomic',
                      'CC BY-NC-SA 4.0', 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
                      'A manga-style fantasy epic: the amnesiac Trace, the fox-like Keidran Flora and a war between humans and beasts.'),
              chunked('dieselsweeties-pocket-1', 'Diesel Sweeties', 'R Stevens', '2000–2014', 'Humor', 'Webcomic',
                      'CC BY-NC 3.0', 'https://creativecommons.org/licenses/by-nc/3.0/',
                      'Pixel-art comic strips about robots, romance and pop culture.', size=60)]
    for s in series:
        print(s['title'], len(s['issues']), 'parts', sum(i['pages'] for i in s['issues']), 'pages')
    with open(OUT, 'w') as f:
        json.dump({'series': series}, f, separators=(',', ':'))

if __name__ == '__main__':
    main()
