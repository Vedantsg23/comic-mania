#!/usr/bin/env python3
"""Build src/data/books.json: public-domain novels from Project Gutenberg.

Uses Gutenberg's official catalog feed (pg_catalog.csv.gz) and its public "top downloads"
page for popularity. Text is fetched at read time through /api/book (a cached Vercel
function), never bundled.  Usage: python3 scripts/fetch-books.py
"""
import csv, gzip, io, json, os, re, ssl, urllib.request

CA = os.path.expanduser('~/.ccr/ca-bundle.crt')
CTX = ssl.create_default_context(cafile=CA) if os.path.exists(CA) else ssl.create_default_context()
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'data', 'books.json')
TARGET = int(os.environ.get('BOOKS_TARGET', '520'))
UA = {'User-Agent': 'comic-mania-catalog/1.0 (+https://comic-mania.vercel.app)'}

FICTION_SHELVES = re.compile(r'Novels|Short Stories|Science-Fiction|Science Fiction|Adventure|Classics of Literature|Children & Young|Crime, Thrillers|Romance|Mythology|Humour|Gothic|Horror|Ghost|Fantasy|Detective|Plays', re.I)
NOT_FICTION = re.compile(r'Constitution|Encyclopedia|Dictionary|Cookbook|Cookery|Manual|Grammar|Index of|Report of|Bible|Complete Works|Collected Works|Works of', re.I)
GENRES = [
    ('Science fiction', r'science.fiction|science-fiction|time travel|space'),
    ('Fantasy', r'fantasy|fairy|magic'),
    ('Horror', r'horror|ghost|vampire|gothic|supernatural'),
    ('Mystery', r'crime|thriller|mystery|detective'),
    ('Adventure', r'adventure|sea stories|pirates|voyages'),
    ('Romance', r'romance|love stories'),
    ('Mythology', r'mytholog|legend|folklore'),
    ('Children', r'children|juvenile'),
    ('Humor', r'humour|humor|satire'),
    ('Short stories', r'short stories'),
    ('Drama', r'plays|drama'),
    ('Classic', r'classics of literature|novels'),
]

def fetch(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), context=CTX, timeout=180).read()

def author_name(raw):
    first = raw.split(';')[0].strip()
    first = re.sub(r',\s*\d{3,4}\??-\d{0,4}\??.*$', '', first)  # strip dates
    first = re.sub(r'\s*\[.*?\]|\s*\(.*?\)', '', first)
    if ', ' in first:
        last, given = first.split(', ', 1)
        given = re.sub(r',\s*(?:graf|baron|Sir|Lord|Jr\.|count|comte|freiherr|vicomte).*$', '', given, flags=re.I)
        return f'{given} {last}'.strip()
    return first

def genres_for(text):
    out = [g for g, rx in GENRES if re.search(rx, text, re.I)]
    return out[:3] or ['Classic']

def main():
    rows = csv.DictReader(io.TextIOWrapper(gzip.GzipFile(fileobj=io.BytesIO(fetch('https://www.gutenberg.org/cache/epub/feeds/pg_catalog.csv.gz'))), encoding='utf-8'))
    catalog = {r['Text#']: r for r in rows if r['Type'] == 'Text' and r['Language'] == 'en'}
    top = fetch('https://www.gutenberg.org/browse/scores/top').decode('utf-8', 'replace')
    ranked = []
    for bid, label in re.findall(r'<a href="/ebooks/(\d+)">([^<]+)</a>', top):
        m = re.search(r'\((\d+)\)\s*$', label)
        if bid in catalog and bid not in [r[0] for r in ranked]:
            ranked.append((bid, int(m.group(1)) if m else 0))
    ranked_ids = {b for b, _ in ranked}

    def ok(r):
        return FICTION_SHELVES.search(r['Bookshelves'] + ' ' + r['Subjects']) and not NOT_FICTION.search(r['Title'])

    picked = [(b, d) for b, d in ranked if ok(catalog[b])]
    # Fill with catalogued classics, earliest ebook numbers first (the long-standing favourites).
    for bid in sorted(catalog, key=int):
        if len(picked) >= TARGET:
            break
        r = catalog[bid]
        if bid in ranked_ids or not ok(r):
            continue
        if not re.search(r'Classics of Literature|Science Fiction|Science-Fiction|Crime, Thrillers|Mythology|Children & Young', r['Bookshelves']):
            continue
        picked.append((bid, 0))

    books, seen = [], set()
    for bid, downloads in picked:
        r = catalog[bid]
        title = re.split(r';\s|:\s|\n', r['Title'])[0].strip()
        key = re.sub(r'[^a-z0-9]', '', title.lower())
        if key in seen:
            continue
        seen.add(key)
        books.append({
            'id': int(bid), 'title': title, 'authors': [author_name(r['Authors'])] if r['Authors'] else [],
            'genres': genres_for(r['Bookshelves'] + ' ' + r['Subjects']),
            'cover': f'https://www.gutenberg.org/cache/epub/{bid}/pg{bid}.cover.medium.jpg',
            'downloads': downloads,
            'summary': '; '.join(s.split(' -- ')[0] for s in r['Subjects'].split('; ')[:4]),
            'died': None,
        })
    with open(OUT, 'w') as f:
        json.dump({'source': 'Project Gutenberg', 'books': books}, f, separators=(',', ':'))
    print(f'Wrote {len(books)} books ({len([b for b in books if b["downloads"]])} from the top-downloads list) -> {OUT}')

if __name__ == '__main__':
    main()
