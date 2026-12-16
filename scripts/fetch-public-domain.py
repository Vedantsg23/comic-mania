#!/usr/bin/env python3
"""Build src/data/publicDomain.json: complete, page-by-page readable public-domain
Golden Age comics hosted by the Internet Archive (folkscanomy comics mirror).

Only publishers whose 1930s-50s comics are widely documented as public domain
(copyrights never renewed) are included. Page images are hotlinked from
archive.org at read time; nothing is rehosted.

Usage: python3 scripts/fetch-public-domain.py
"""
import json, os, re, socket, ssl, sys, urllib.parse, urllib.request
socket.setdefaulttimeout(40)
from concurrent.futures import ThreadPoolExecutor

CA = os.path.expanduser('~/.ccr/ca-bundle.crt')
CTX = ssl.create_default_context(cafile=CA) if os.path.exists(CA) else ssl.create_default_context()
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'data', 'publicDomain.json')
PER_SERIES = int(os.environ.get('PD_PER_SERIES', '200'))

# (series title, identifier prefix, publisher, years, genre, blurb[, max issue number in the public-domain run])
SERIES = [
  ("Daredevil Comics", "DaredevilComics", "Lev Gleason", "1941–1956", "Superhero", "The original boomerang-throwing Daredevil and his Little Wise Guys, from Charles Biro's Lev Gleason line."),
  ("Silver Streak Comics", "SilverStreakComics", "Lev Gleason", "1939–1942", "Superhero", "Where Daredevil debuted: speedsters, the Claw and Jack Cole's early work."),
  ("Crime Does Not Pay", "CrimeDoesNotPay", "Lev Gleason", "1942–1955", "Crime", "The best-selling true-crime comic that launched the crime boom of the 1940s."),
  ("Cat-Man Comics", "Cat-manComics", "Holyoke", "1941–1946", "Superhero", "David Merryweather, raised by a tigress, fights crime with his partner the Kitten."),
  ("Amazing-Man Comics", "AmazingManComics", "Centaur", "1939–1942", "Superhero", "Bill Everett's Amazing-Man, a Tibetan-trained hero who can turn into green mist."),
  ("Hit Comics", "HitComics", "Quality", "1940–1950", "Superhero", "Quality's anthology of the Red Bee, Hercules and Kid Eternity."),
  ("Crack Comics", "CrackComics", "Quality", "1940–1949", "Superhero", "Home of Captain Triumph, the Black Condor and the Clock."),
  ("Smash Comics", "SmashComics", "Quality", "1939–1949", "Superhero", "Lou Fine's Ray, Wildfire and the robot Bozo."),
  ("Police Comics", "PoliceComics", "Quality", "1941–1953", "Superhero", "Jack Cole's Plastic Man, Will Eisner's Spirit reprints and Phantom Lady."),
  ("Feature Comics", "FeatureComics", "Quality", "1939–1950", "Superhero", "Doll Man, the first shrinking superhero, in his longest-running home."),
  ("National Comics", "NationalComics", "Quality", "1940–1949", "Superhero", "Uncle Sam, Wonder Boy and Madame X from Quality's flagship."),
  ("Shocking Mystery Cases", "ShockingMysteryCases", "Star", "1952–1954", "Horror", "Pre-Code shockers with lurid L.B. Cole covers."),
  ("Startling Terror Tales", "StartlingTerrorTales", "Star", "1952–1954", "Horror", "Classic pre-Code horror from Star Publications."),
  ("Dark Mysteries", "DarkMysteries", "Master / Merit", "1951–1955", "Horror", "Pre-Code horror anthology from Master Publications."),
  ("Mister Mystery", "MisterMystery", "Aragon", "1951–1954", "Horror", "Infamous pre-Code horror hosted by the sinister Mister Mystery."),
  ("Web of Mystery", "webofmystery-comics", "Ace", "1951–1955", "Horror", "Ace Comics' pre-Code horror anthology."),
  ("Black Terror", "black-terror", "Nedor / Standard", "1942–1949", "Superhero", "Pharmacist Bob Benton and Tim become the Black Terror and Tim."),
  ("Captain Science", "captain-science", "Youthful", "1950–1951", "Sci-fi", "Atomic-age space adventures with Wally Wood art."),
  ("Atomic War!", "atomic-war", "Ace", "1952–1953", "Sci-fi", "Cold War nightmares of a nuclear World War III."),
  ("Military Comics", "MilitaryComics", "Quality", "1941–1945", "War", "Blackhawk's debut, plus the Death Patrol and Archie Atkins, from Quality's wartime flagship."),
  ("Modern Comics", "ModernComics", "Quality", "1945–1950", "Adventure", "Military Comics after the war: Blackhawk, Torchy and Kid Eternity."),
  ("Blackhawk", "Blackhawk", "Quality", "1944–1956", "War", "The Blackhawk squadron's own series in its Quality years (issues 9–107).", 107),
  ("Doll Man", "DollMan", "Quality", "1941–1953", "Superhero", "Darrel Dane, the six-inch crimefighter."),
  ("Plastic Man", "PlasticMan", "Quality", "1943–1956", "Superhero", "Jack Cole's stretchable, rubber-limbed reformed crook in his original Quality run.", 64),
  ("Kid Eternity", "KidEternity", "Quality", "1946–1949", "Superhero", "A boy who died before his time summons heroes from history with one word."),
  ("Web of Evil", "WebOfEvil", "Quality", "1952–1954", "Horror", "Quality's pre-Code horror anthology."),
  ("Blue Bolt", "BlueBolt", "Novelty Press", "1940–1949", "Superhero", "Joe Simon and Jack Kirby's early lightning-powered hero."),
  ("Target Comics", "TargetComics", "Novelty Press", "1940–1949", "Superhero", "The Target and the Targeteers, Basil Wolverton's Spacehawk and more."),
  ("Boy Comics", "BoyComics", "Lev Gleason", "1942–1956", "Adventure", "Crimebuster and his monkey Squeeks battle the villain Iron Jaw."),
  ("Crime and Punishment", "CrimeAndPunishment", "Lev Gleason", "1948–1955", "Crime", "Lev Gleason's follow-up to Crime Does Not Pay."),
  ("Journey into Fear", "JourneyIntoFear", "Superior", "1951–1954", "Horror", "Canadian-made pre-Code horror from Superior Publishers."),
  ("Tales of Horror", "TalesOfHorror", "Toby Press", "1952–1954", "Horror", "Pre-Code horror from Toby Press."),
  ("Planet Comics", "PlanetComics", "Fiction House", "1940–1953", "Sci-fi", "Fiction House's space-opera anthology: Futura, Mysta of the Moon and the Lost World."),
  ("Jungle Comics", "JungleComics", "Fiction House", "1940–1954", "Adventure", "Kaanga, Lord of the Jungle, and Camilla, Queen of the Lost Empire."),
  ("Fight Comics", "FightComics", "Fiction House", "1940–1954", "War", "Boxing, war and jungle action, home of Senorita Rio and Tiger Girl."),
  ("Wings Comics", "WingsComics", "Fiction House", "1940–1954", "War", "Aviation adventures with Captain Wings and Jane Martin."),
  ("Rangers Comics", "RangersComics", "Fiction House", "1941–1952", "War", "Rangers of Freedom, Firehair and Werewolf Hunter."),
  ("Jumbo Comics", "JumboComics", "Fiction House", "1938–1953", "Adventure", "Sheena, Queen of the Jungle, in her original home."),
  ("Wonderworld Comics", "WonderworldComics", "Fox", "1939–1941", "Superhero", "The Flame and Yarko the Great from Fox Feature Syndicate."),
  ("Mystery Men Comics", "MysteryMenComics", "Fox", "1939–1942", "Superhero", "The Green Mask, Rex Dexter of Mars and Zanzibar the Magician."),
  ("Fantastic Comics", "FantasticComics", "Fox", "1939–1941", "Superhero", "Samson, Stardust the Super Wizard and Space Smith."),
  ("Weird Comics", "WeirdComics", "Fox", "1940–1942", "Superhero", "The Birdman, the Dart and Thor, from Fox's early line."),
  ("Phantom Lady", "PhantomLady", "Fox", "1947–1949", "Superhero", "Sandra Knight's Phantom Lady with Matt Baker's famous art."),
  ("Exciting Comics", "ExcitingComics", "Nedor / Standard", "1940–1949", "Superhero", "The Black Terror's first appearances and the Judge."),
  ("Thrilling Comics", "ThrillingComics", "Nedor / Standard", "1940–1951", "Superhero", "Doc Strange (not that one) and Princess Pantha."),
  ("Startling Comics", "StartlingComics", "Nedor / Standard", "1940–1951", "Superhero", "The Fighting Yank, Captain Future and Pyroman."),
  ("America's Best Comics", "AmericasBestComics", "Nedor / Standard", "1942–1949", "Superhero", "Nedor's all-star line-up: Black Terror, the Liberator and Doc Strange."),
  ("Fighting Yank", "FightingYank", "Nedor / Standard", "1942–1949", "Superhero", "Bruce Carter III, empowered by his Revolutionary War ancestor's cloak."),
  ("Airboy Comics", "AirboyComics", "Hillman", "1945–1953", "War", "Airboy and his bat-winged plane Birdie, with Valkyrie and the Heap."),
  ("Air Fighters Comics", "AirFightersComics", "Hillman", "1941–1945", "War", "Airboy's debut series, home of the Heap."),
  ("Adventures into Darkness", "AdventuresIntoDarkness", "Standard", "1952–1954", "Horror", "Standard's pre-Code horror with Alex Toth art."),
  ("Strange Worlds", "StrangeWorlds", "Avon", "1950–1955", "Sci-fi", "Avon's sci-fi anthology with Wally Wood and Joe Orlando."),
  ("Forbidden Worlds", "ForbiddenWorlds", "ACG", "1951–1954", "Horror", "American Comics Group's long-running supernatural anthology (pre-Code issues)."),
  ("Adventures into the Unknown", "AdventuresIntoTheUnknown", "ACG", "1948–1954", "Horror", "The first continuing horror comic series (pre-Code issues)."),
  ("Speed Comics", "SpeedComics", "Brookwood / Harvey", "1939–1947", "Superhero", "Shock Gibson, Captain Freedom and the Black Cat."),
  ("Champion Comics", "ChampionComics", "Harvey", "1939–1940", "Superhero", "The Champ, Blackstone and early Harvey heroes."),
]

def get(url, tries=3):
    for t in range(tries):
        try:
            return json.load(urllib.request.urlopen(url, context=CTX, timeout=40))
        except Exception:
            if t == tries - 1:
                raise

def search(prefix):
    q = f'identifier:{prefix}* AND mediatype:texts AND collection:(folkscanomy OR comics)'
    p = [('q', q), ('rows', 400), ('output', 'json'), ('fl[]', 'identifier'), ('fl[]', 'title'), ('fl[]', 'date')]
    return get('https://archive.org/advancedsearch.php?' + urllib.parse.urlencode(p))['response']['docs']

def issue_no(ident, prefix):
    rest = ident[len(prefix):]
    m = re.match(r'[-_]?(?:v\d+[-_]?)?0*(\d{1,3})', rest, re.I)
    return int(m.group(1)) if m else None

def meta(ident):
    try:
        m = get('https://archive.org/metadata/' + ident)
    except Exception as e:
        return None
    files = m.get('files', [])
    jp2 = [f for f in files if f.get('name', '').endswith('_jp2.zip')]
    if len(jp2) != 1:  # need exactly one book per item for /page/nN to map cleanly
        return None
    pages = int(jp2[0].get('filecount') or 0) - 1  # zip lists its folder entry too
    md = m.get('metadata', {})
    if pages < 8 or pages > 260:
        return None
    return {'pages': pages, 'title': (md.get('title') or ident).strip(), 'date': md.get('date')}

def main():
    out = []
    for row in SERIES:
        title, prefix, publisher, years, genre, blurb = row[:6]
        max_no = row[6] if len(row) > 6 else 9999
        try:
            docs = search(prefix)
        except Exception as e:
            print(f"{title}: search failed ({e})", flush=True)
            docs = []
        cands = []
        for d in docs:
            n = issue_no(d['identifier'], prefix)
            if n is None or n == 0 or n > max_no:
                continue
            cands.append((n, d['identifier']))
        seen = {}
        for n, ident in sorted(cands):
            seen.setdefault(n, ident)  # first identifier per issue number
        picked = sorted(seen.items())[:PER_SERIES]
        with ThreadPoolExecutor(8) as ex:
            metas = list(ex.map(lambda t: meta(t[1]), picked))
        issues = []
        for (n, ident), mt in zip(picked, metas):
            if not mt:
                continue
            issues.append({'id': ident, 'number': n, 'pages': mt['pages'], 'date': mt['date']})
        print(f'{title}: {len(docs)} found, {len(issues)} readable issues', flush=True)
        if not issues:
            continue
        slug = re.sub(r'[^a-z0-9]+', '-', title.lower()).strip('-')
        out.append({
            'id': 'pd-' + slug, 'title': title, 'publisher': publisher, 'years': years,
            'genre': genre, 'synopsis': blurb, 'cover': issues[0]['id'], 'issues': issues,
        })
    total_issues = sum(len(s['issues']) for s in out)
    total_pages = sum(i['pages'] for s in out for i in s['issues'])
    data = {'source': 'Internet Archive (archive.org) public-domain comics', 'series': out,
            'issueCount': total_issues, 'pageCount': total_pages}
    with open(OUT, 'w') as f:
        json.dump(data, f, separators=(',', ':'))
    print(f'Wrote {len(out)} series, {total_issues} issues, {total_pages} pages -> {OUT}')

if __name__ == '__main__':
    main()
