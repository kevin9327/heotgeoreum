"""AI가 추천한 가게를 인허가 대장과 대조해 판정한다.

원칙: 영업 중인 가게를 폐업으로 찍는 실수(과검)를 가장 크게 본다.
      조금이라도 다른 가게일 수 있으면 closed가 아니라 check로 내린다.
"""
import json, glob, sqlite3, re, collections, sys, datetime as dt, os
sys.path.insert(0, os.path.dirname(__file__))
from licence import norm
W = sys.argv[1]                       # 수집 폴더(work)
db = sqlite3.connect(f'{W}/lic.db')
C = json.load(open(f'{W}/catalog.json')); R = {r['id']: r for r in C['regions']}
SIDO = dict(seoul='서울', busan='부산', daegu='대구', incheon='인천', gwangju='광주', daejeon='대전', gg='경기')
BR = re.compile(r'(본점|직영점|[가-힣0-9]{1,6}점)$')
CUT = '2023-01-01'                    # 이보다 오래된 폐업 기록은 동명 가게일 위험이 커서 단정하지 않는다
CAP = {'서울', '경기', '인천'}

def inreg(a, r):
    a = a or ''; n = r['nameKo']; p = r['slug'].split('-')[0]
    if n == '광주광역시': return a.startswith(('광주', '전남광주')) and not a.startswith('경기')
    if n.endswith(('광역시', '특별자치시', '특별자치도')): return a.startswith(n[:2])
    parts = [SIDO[p]] if p in SIDO and r['slug'] != p else []
    h = a[:24]
    if n == '서구' and 'gwangju' in r['slug']: return '광주' in h and ' 서구 ' in h
    return all(x in h for x in parts) and (n in h)

def addr(a):
    m = re.match(r'^(.*?(?:로|길)\s?\d+(?:번길)?\s?\d*(?:-\d+)?)', a or '')
    return re.sub(r'\s', '', m.group(1)) if m else None
def exact(a, b):
    """도로명과 건물 번호가 똑같고 층이 서로 어긋나지 않을 때만 '그 주소에 지금 있는 가게'로 본다."""
    k = lambda t: re.match(r'^(.*?(?:로|길)\S*?\s+\d+(?:-\d+)?)(?=[\s,(]|$)', t or '')
    fl = lambda t: set(re.findall(r'(지하\s?\d*|\d+)\s?층', re.sub(r'\([^)]*\)', '', t or '')))
    x, y = k(a), k(b)
    return bool(x and y and re.sub(r'\s', '', x[1]) == re.sub(r'\s', '', y[1]) and (fl(a) & fl(b) or (rooms(a) & rooms(b)) or (fl(a) and not fl(b) and not rooms(b))))
rooms = lambda a: set(re.findall(r'(\d+)호', a or ''))
days = lambda a, b: (dt.date.fromisoformat(a) - dt.date.fromisoformat(b)).days
big = lambda s: {s[k:k + 2] for k in range(len(s) - 1)}

ALL = db.execute('select * from lic').fetchall()   # id kind name nname state open close road jibun tel x y upd biz
nat = collections.Counter(x[3] for x in ALL)
actname = collections.defaultdict(list)
for x in ALL:
    if x[4].startswith('영업'): actname[x[3]].append(x)

def pub(x):
    if not x: return None
    return dict(kind=x[1], name=x[2], state=x[4], open=x[5], close=x[6] or None, addr=(x[7] or x[8]).strip(), x=x[10], y=x[11], upd=x[12])

def judge(name, r, act, byname, byaddr):
    n = norm(name); b = BR.sub('', n); b = b if len(b) >= 2 else n
    judge.hits = 0
    if len(n) < 2: return 'unknown', '이름이 너무 짧아 대조하지 않았습니다', None, None
    hit = [x for x in act if x[3] == n] or [x for x in act if x[3].startswith(n)] or ([x for x in act if n in x[3]] if len(n) >= 3 else [])
    judge.hits = len(hit)
    if hit: return 'open', '', max(hit, key=lambda x: x[5] or ''), None
    core = [x for x in act if len(b) >= 3 and b in x[3]]
    cl = sorted((x for x in byname.get(n, []) if x[4] == '폐업' and x[6]), key=lambda x: x[6])
    if not cl:
        if core: return 'similar', '비슷한 이름은 영업 중이지만 같은 지점인지 확인이 필요합니다', core[0], None
        return 'unknown', '이 지역 대장에서 같은 이름을 찾지 못했습니다', None, None
    L = cl[-1]; road = L[7] or L[8]
    same = [x for x in byaddr.get(addr(road) or '', []) if not (rooms(road) and rooms(x[7]) and not rooms(road) & rooms(x[7]))]
    if core: return 'check', '같은 이름의 다른 지점이 영업 중입니다', L, core[0]
    alike = [x for x in same if big(x[3]) & big(b)]
    if alike: return 'check', '같은 주소에 비슷한 이름의 가게가 영업 중입니다', L, alike[0]
    if L[6] < CUT: return 'check', '폐업 기록이 오래돼 이름만 같은 다른 가게일 수 있습니다', L, None
    if len(n) < 3 or nat[n] > 12: return 'check', '흔한 상호라 같은 가게인지 확실하지 않습니다', L, None
    if sum(x[6] >= '2015' for x in cl) > 3: return 'check', '같은 이름의 폐업 기록이 여러 건입니다', L, None
    # 폐업 직전·직후 같은 자리에 새 인허가가 났다면 이름이나 명의만 바뀐 것일 수 있다
    cont = [x for x in same if x[5] and -120 <= days(x[5], L[6]) <= 45]
    if cont: return 'check', '폐업 무렵 같은 자리에 새 인허가가 나서, 이름만 바뀐 것일 수 있습니다', L, cont[0]
    # 같은 상호가 드물고, 같은 생활권에서 영업 중이면 옮긴 것으로 안내
    sd = road[:2]; other = [x for x in actname.get(n, []) if ((x[7] or x[8])[:2] == sd or {sd, (x[7] or x[8])[:2]} <= CAP)]
    if len(actname.get(n, [])) == 1 and other: return 'moved', '이 자리는 폐업 처리됐고, 같은 이름의 가게가 다른 주소에서 영업 중입니다', L, other[0]
    after = sorted((x for x in same if x[5] and x[5] > L[6] and exact(road, x[7])), key=lambda x: x[5])
    return 'closed', '', L, (after[-1] if after else None)

out, tally = [], collections.Counter()
docs = collections.defaultdict(list)
for f in sorted(glob.glob(f'{W}/raw/*places-*')): d = json.load(open(f)); docs[d['regionId']].append(d)
for rid, ds in docs.items():
    r = R[rid]; pool = [x for x in ALL if inreg(x[7], r) or inreg(x[8], r)]
    act = [x for x in pool if x[4].startswith('영업')]
    byaddr, byname = collections.defaultdict(list), collections.defaultdict(list)
    for x in act:
        k = addr(x[7])
        if k: byaddr[k].append(x)
    for x in pool: byname[x[3]].append(x)
    for d in ds:
        for i in d['incumbents']:
            s, why, L, o = judge(i['name'], r, act, byname, byaddr); tally[d['leafKey'], s] += 1
            quotes = []
            if s in ('closed', 'moved', 'check'):
                for m in d['models']:
                    t = m.get('responseText') or ''
                    if any(e.get('id') == i['id'] for e in (m.get('topEntities') or [])) or i['name'] in t:
                        ln = next((l for l in t.split('\n') if i['name'] in l), '')
                        ln = re.sub(r'\[\d+\]|\*\*|https?://\S+|\(\s*\)', '', ln).replace('|', ' ')
                        ln = next((q for q in re.split(r'(?<=[다요음함]\.)\s+', ln) if i['name'] in q), '')
                        ln = re.sub(r'\s+', ' ', re.sub(r'^[\s#>*·\-]+', '', ln)).strip()
                        if not ln or len(ln) > 160: continue
                        quotes.append(dict(model=m['name'], text=ln))
            out.append(dict(leaf=d['leafKey'], region=r['slug'], slug=i['slug'], name=i['name'], rank=i['rank'], m4=i['mentions4w'], t4=i['trials4w'],
                            models=sorted((i.get('modelMentions4w') or {}), key=lambda k: k) and [k for k, v in i['modelMentions4w'].items() if v['mentions']],
                            s=s, why=why, hits=judge.hits, lic=pub(L), other=pub(o), quotes=quotes))
wk = next(iter(docs.values()))[0]
yago = (dt.date.fromisoformat(wk['weekStart']) - dt.timedelta(365)).isoformat()
json.dump(dict(week=wk['weekStart'], windowFrom=wk['windowFrom'], windowTo=wk['windowTo'], licenceDate=max(x[12] for x in ALL),
               newShare=sum(x[4].startswith('영업') and yago <= x[5] <= wk['weekStart'] for x in ALL if x[5]) / sum(x[4].startswith('영업') for x in ALL), items=out), open(sys.argv[2], 'w'), ensure_ascii=False)
for k, v in sorted(tally.items()): print(k, v)
for s in ('closed', 'moved'):
    L = sorted((x for x in out if x['s'] == s), key=lambda x: x['lic']['close'], reverse=True); print(s, len(L))
    for x in L: print('  ', x['lic']['close'], x['region'], x['rank'], x['m4'], x['name'], '|', x['lic']['addr'][:30], '=>', x['other'] and (x['other']['name'], x['other']['open'], x['other']['addr'][:28]))
