"""전국 식당·카페 인허가 대장을 브라우저가 필요한 조각만 받아 쓰는 색인으로 나눈다.
한 줄 = 정규화이름 \t 원래이름(같으면 빈칸) \t 폐업일(YYYYMMDD, 영업 중이면 빈칸) \t 시군구번호 \t 나머지주소 \t 인허가일(YYYYMMDD)
"""
import sqlite3, sys, os, json, re, collections
W, OUT = sys.argv[1], sys.argv[2]; N = 2048
os.makedirs(OUT, exist_ok=True); [os.remove(f'{OUT}/{f}') for f in os.listdir(OUT)]
db = sqlite3.connect(f'{W}/lic.db')
def h(s):
    x = 2166136261
    for c in s[:3]: x = ((x ^ ord(c)) * 16777619) & 0xffffffff
    return x % N
sgg, sh, cnt = {}, collections.defaultdict(list), collections.Counter()
for name, n, state, close, road, jib, opn in db.execute("select name,nname,state,close,road,jibun,open from lic where state like '영업%' or close>='2023'"):
    if len(n) < 2: continue
    a = re.sub(r'\s*\([^()]*\)?\s*$', '', (road or jib or '').strip()); p = a.split()
    if len(p) < 3: continue
    k = 3 if len(p) > 3 and p[1].endswith('시') and p[2].endswith('구') else (1 if p[0].startswith('세종') else 2)
    g = ' '.join(p[:k]); rest = ' '.join(p[k:]); rest = rest.split(',')[0][:34]
    i = sgg.setdefault(g, len(sgg)); op = state.startswith('영업'); cnt['영업' if op else '폐업'] += 1
    raw = name.replace('\t', ' ').strip()
    sh[h(n)].append((n, '' if raw == n else raw[:40], '' if op else close.replace('-', ''), str(i), rest, (opn or '').replace('-', '')))
tot = 0
for i in range(N):
    b = '\n'.join('\t'.join(r) for r in sorted(sh[i])).encode(); tot += len(b); open(f'{OUT}/{i}.txt', 'wb').write(b)
upd = db.execute('select max(upd) from lic').fetchone()[0]
json.dump(dict(n=N, sgg=list(sgg), open=cnt['영업'], closed=cnt['폐업'], date=upd), open(f'{OUT}/meta.json', 'w'), ensure_ascii=False)
print(len(sgg), cnt, round(tot / 1e6, 1), 'MB', max(len(v) for v in sh.values()))
