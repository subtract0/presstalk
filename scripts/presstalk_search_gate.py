#!/usr/bin/env python3
"""Verify search metadata and the local paths crawlers and visitors actually see. No network."""
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET
from urllib.parse import unquote, urljoin, urlsplit

SITE = Path(__file__).resolve().parents[1] / 'site'
BASE = 'https://presstalk.app'
ALIAS = {'/voice-to-text.html': '/'}
EXCLUDE = {'/impressum.html'} | set(ALIAS)
errors = []


def check(ok, where, note):
    if not ok:
        errors.append(f'{where}  {note}')


def local(url):
    path = unquote(urlsplit(url).path)
    return SITE / (path.lstrip('/') + ('index.html' if path.endswith('/') else ''))


class Document(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.ids = set()
        self.id_order = []
        self.lang = ''
        self.canon = []
        self.catalogs = []
        self.alternates = {}
        self.links = []
        self.anchors = set()
        self.headings = 0
        self.title = ''
        self.descriptions = []
        self.nodes = []
        self.active_title = self.active_json = False
        self.feed(local(path).read_text(encoding='utf-8'))
        self.close()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if 'id' in a:
            check(a['id'] not in self.ids, self.path, f"duplicate id {a['id']}")
            self.ids.add(a['id'])
            self.id_order.append(a['id'])
        if tag == 'html':
            self.lang = a.get('lang')
        if tag == 'link':
            if a.get('rel') == 'ai-catalog':
                self.catalogs.append(urljoin(BASE + self.path, a.get('href', '')))
            if a.get('rel') == 'canonical':
                self.canon.append(a.get('href'))
            if a.get('rel') == 'alternate' and 'hreflang' in a:
                check(a['hreflang'] not in self.alternates, self.path, 'duplicate hreflang')
                self.alternates[a['hreflang']] = a['href']
        if tag == 'meta':
            if a.get('name') == 'description':
                self.descriptions.append(a.get('content'))
            if a.get('property') == 'og:image':
                self.links.append(a['content'])
            check(not (a.get('name') == 'robots' and 'noindex' in a.get('content', '')), self.path, 'noindex')
        if tag == 'h1':
            self.headings += 1
        if tag == 'a' and a.get('href'):
            self.anchors.add(urljoin(BASE + self.path, a['href']))
        if tag == 'title':
            self.active_title = True
        if tag == 'script' and a.get('type') == 'application/ld+json':
            self.active_json = True
        for key in ('href', 'src'):
            if a.get(key):
                self.links.append(a[key])

    def handle_endtag(self, tag):
        if tag == 'title':
            self.active_title = False
        if tag == 'script':
            self.active_json = False

    def handle_data(self, data):
        if self.active_title:
            self.title += data
        if self.active_json:
            self.nodes.extend(json.loads(data)['@graph'])


def check_catalog(pages, facts):
    """Keep local task descriptions, example inputs and actual destinations in sync."""
    location = '/.well-known/ai-catalog.json'
    for path, doc in pages.items():
        if path not in EXCLUDE:
            check(doc.catalogs == [BASE + location], path, 'missing or duplicated catalog link')
    catalog = json.loads(local(location).read_text(encoding='utf-8'))
    check(catalog.get('specVersion') == '1.0', location, 'unexpected format')
    entries = catalog['entries']
    ids, targets, tools = set(), set(), set()
    expected_tools = {item['name']: item['inputs'] for item in facts['browserTools']}
    for entry in entries:
        ident = entry['identifier']
        check(ident.startswith('urn:air:presstalk.app:') and ident not in ids, location, 'invalid identifier '+ident)
        ids.add(ident)
        check(entry['type'] == 'application/json' and entry.get('displayName') and entry.get('description'),
              ident, 'missing resource type or description')
        queries = entry['representativeQueries']
        check(2 <= len(queries) <= 5 and all(isinstance(q,str) and q.strip() for q in queries),
              ident, 'expected natural-language examples')
        check(('url' in entry) != ('data' in entry), ident, 'expected exactly one resource')
        if 'url' in entry:
            check(entry['url'] == BASE+'/product.json' and ident.endswith(':product'), ident, 'unexpected facts URL')
            targets.add(entry['url'])
            continue
        data = entry['data']
        if data.get('mode') == 'local-text-comparison':
            check(data.get('maxTakesPerComparison') == 2 and data.get('recordsAudio') is False,
                  ident, 'misleading comparison capabilities')
        page = data['page']
        targets.add(page)
        for field in data.values():
            if not isinstance(field,str) or not field.startswith(('https:', 'http:')):
                continue
            u = urlsplit(field)
            check(field.startswith(BASE+'/') and not u.query and local(field).is_file(),
                  ident, 'missing or non-local resource '+field)
            if u.path == '/product.json':
                continue
            doc = pages.get(u.path)
            check(doc and doc.lang == data['language'] and (not u.fragment or u.fragment in doc.ids),
                  ident, 'wrong locale or section '+field)
        tool = data.get('webMCP')
        if tool:
            tools.add(tool['name'])
            schema = tool['inputSchema']
            names = expected_tools.get(tool['name'], [])
            check(tool.get('readOnly') and tool.get('optional') and entry.get('capabilities') == [tool['name']],
                  ident, 'misleading tool description')
            check(schema.get('additionalProperties') is False and schema['required'] == names
                  and set(schema['properties']) == set(tool['example']) == set(names),
                  ident, 'tool schema and product inputs disagree')
            check(data['language'] in facts['pages'] and
                  page == facts['pages'][data['language']].get(
                      'dictationGuide' if tool['name'] == 'presstalk_mac_compatibility'
                      else 'freeSpeakingTimeCalculator'), ident, 'incorrect browser tool destination')
    expected = {BASE+'/product.json'} | {
        locale[k] for locale in facts['pages'].values()
        for k in ('dictationGuide','dictationTest','customVocabularyGuide','freeSpeakingTimeCalculator','download')
    }
    check(targets == expected and len(entries) == len(expected), location, 'missing or duplicate task')
    check(tools == set(expected_tools), location, 'missing or unknown browser tool')


def main():
    pages = {}
    seen = set()
    for path in SITE.rglob('*.html'):
        name = '/' + path.relative_to(SITE).as_posix()
        if name.endswith('/index.html'):
            name = name[:-len('index.html')]
        doc = pages[name] = Document(name)
        check(doc.lang in {'de', 'en'}, name, 'missing document language')
        check(doc.headings == 1, name, 'expected one h1')
        check(bool(doc.title) and doc.title not in seen, name, 'missing or duplicated title')
        seen.add(doc.title)
        check(len(doc.descriptions) == 1 and doc.descriptions[0], name, 'description missing or duplicated')
        check(doc.canon == [BASE + ALIAS.get(name, name)], name, 'incorrect canonical')
        if name not in ALIAS:
            check(any(n['@type'] == 'WebPage' and n.get('url') == BASE + name for n in doc.nodes),
                  name, 'missing WebPage or wrong URL')
    for name, doc in pages.items():
        for link in doc.links:
            target = urlsplit(urljoin(BASE+name, link))
            if target.hostname != 'presstalk.app':
                continue
            check(local(target.path).is_file(), name, f'broken link {link}')
            if target.path in pages and target.fragment:
                check(target.fragment in pages[target.path].ids, name, f'broken fragment {link}')
        if name in EXCLUDE:
            continue
        alt = doc.alternates
        check(set(alt) == {'de', 'en', 'x-default'}, name, 'incomplete hreflang')
        check(alt.get(doc.lang) == BASE + name and alt.get('en') == alt.get('x-default'), name, 'wrong language')
        for lang, url in alt.items():
            dest = pages.get(urlsplit(url).path)
            check(dest and dest.alternates == alt and (lang == 'x-default' or lang == dest.lang),
                  name, f'nonreciprocal language link {url}')
    xml = ET.parse(SITE/'sitemap.xml')
    sitemap = [x.text for x in xml.iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
    check(set(sitemap) == {BASE+p for p in set(pages)-EXCLUDE} and len(sitemap) == len(set(sitemap)),
          'sitemap.xml', 'include each canonical content page exactly once')
    robots = (SITE/'robots.txt').read_text()
    check(f'Sitemap: {BASE}/sitemap.xml' in robots and 'Disallow: /' not in robots,
          'robots.txt', 'sitemap missing or crawling blocked')
    for css in SITE.rglob('*.css'):
        for link in re.findall(r'url\([\'"]?([^\'")]+)',css.read_text()):
            if not link.startswith('data:'):
                check((css.parent/link).is_file(),css.name,'missing resource '+link)
    meta = json.loads((SITE/'product.json').read_text())
    for lang, fact in meta['pages'].items():
        doc = pages[urlsplit(fact['home']).path]
        app = next(n for n in doc.nodes if n['@type'] == 'SoftwareApplication')
        offer = app['offers']
        check(fact['founderPrice'] == {'currency': offer['priceCurrency'], 'amount': offer['price']},
              'product.json', 'offer mismatch for '+lang)
        check(fact['licence'] == offer['url'] and app['downloadUrl'] == fact['download'],
              'product.json', 'offer or download URL mismatch for '+lang)
        for link in fact.values():
            if isinstance(link, str):
                check(link in sitemap,'product.json','unexpected page '+link)
        # A search entry needs a visible route into the site in each language.
        for key in ('dictationGuide','freeSpeakingTimeCalculator','customVocabularyGuide','dictationTest'):
            address = fact.get(key,'')
            entry = pages.get(urlsplit(address).path)
            check(entry and entry.lang == lang, 'product.json', 'missing localised '+key+' for '+lang)
            if not entry:
                continue
            check(address in doc.anchors,doc.path,'missing entry link to '+key)
            check(fact['download'] in entry.anchors,entry.path,'no trial link in page language')
            if key == 'freeSpeakingTimeCalculator':
                # The mobile grid places the estimate above the editor. If the editor
                # streams first, the estimate pushes it down by an entire card.
                check([i for i in entry.id_order if i in ('summary', 'copy', 'controls')]
                      == ['summary', 'copy', 'controls'], entry.path,
                      'stream the mobile estimate before the editor and settings')
            if key == 'customVocabularyGuide':
                check(any(n['@type']=='WebApplication' and n.get('isAccessibleForFree') is True
                          and n.get('url')==address for n in entry.nodes),entry.path,'missing free preview')
                check({'preview','heard','preferred','sentence','result','mac','presstalk'} <= entry.ids,
                      entry.path,'missing spelling preview or setup steps')
                check({fact['dictationTest'],fact['dictationTest']+'#check-personal'} <= entry.anchors,
                      entry.path,'missing localised routes from custom spelling to the two-take test')
            if key == 'dictationTest':
                check(any(n['@type']=='WebApplication' and n.get('isAccessibleForFree') is True
                          and n.get('url')==address for n in entry.nodes),entry.path,'missing free text comparison')
                check({'dictation-check','check-heard','check-original','check-run','check-diff','measurements',
                       'check-session','check-again','check-first','check-second','check-change','check-forget',
                       'check-install','check-prepare','check-pair','check-previous','check-instruction','check-personal'} <= entry.ids,
                      entry.path,'missing comparison or measurement section')
                check(address in pages[urlsplit(fact['download']).path].anchors,
                      entry.path,'missing route after installation')
    check_catalog(pages, meta)
    for link in re.findall(r'\]\((https://presstalk.app/[^)]+)\)',(SITE/'llms.txt').read_text()):
        check(local(link).is_file(),'llms.txt','missing resource '+link)
    for error in errors:
        print('FAIL ',error,file=sys.stderr)
    print(f'{len(pages)} HTML pages, {len(sitemap)} URLs in sitemap, {len(errors)} issues')
    return int(bool(errors))


if __name__ == '__main__':
    sys.exit(main())
