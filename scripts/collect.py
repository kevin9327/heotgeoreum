"""이번 주 AI 추천 목록을 받아 온다. 이미 받은 지역은 건너뛴다.
GENRANK_PROXY: API 키를 서버에만 두고 GenRank API를 대신 부르는 주소. 키는 이 저장소 어디에도 없다.
사용법: python3 scripts/collect.py <작업 폴더>"""
import json, os, sys, time, urllib.error, urllib.parse, urllib.request
W = sys.argv[1]; P = os.environ.get('GENRANK_PROXY', 'https://opencheck-genrank.vercel.app/api/genrank').rstrip('/')
FLOOR = 150          # 하루 남은 호출이 이보다 적으면 멈춘다
os.makedirs(f'{W}/raw', exist_ok=True)

def get(path, **q):
    u = f'{P}/{path}' + ('?' + urllib.parse.urlencode(q) if q else '')
    for t in range(5):
        try:
            with urllib.request.urlopen(u, timeout=90) as r: return json.load(r)
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as e:
            wait = 65 * (t + 1); print(f'다시 시도 {path} {e} ({wait}초 뒤)', flush=True); time.sleep(wait)
    raise SystemExit(f'{path}를 받지 못해 멈춥니다. 지난주 사이트를 그대로 둡니다.')

cat = get('catalog'); week = cat['latestCompletedWeek']
json.dump(cat, open(f'{W}/catalog.json', 'w'), ensure_ascii=False)
C = {c['key']: c for c in cat['categories']}
for f in os.listdir(f'{W}/raw'):
    if not f.startswith(week): os.remove(f'{W}/raw/{f}')
for leaf in ('places-dining', 'places-cafes'):
    ids = C[leaf]['regionIds']; path = lambda i: f'{W}/raw/{week}_{leaf}_{i}.json'
    todo = [i for i in ids if not os.path.exists(path(i))]
    if len(todo) % 2: todo.append(next(i for i in ids if i != todo[-1]))
    for a, b in zip(todo[::2], todo[1::2]):
        d = get('compare', leaf=leaf, a=a, b=b, w=week)
        for k in ('regionA', 'regionB'):
            v = d['verdict'][k]; json.dump(v, open(path(v['regionId']), 'w'), ensure_ascii=False)
        q = d['telemetry']; print(leaf, d['verdict']['regionA']['regionNameKo'], d['verdict']['regionB']['regionNameKo'], '오늘 남은 호출', q.get('dailyRemaining'), flush=True)
        if (q.get('dailyRemaining') or 999) < FLOOR: raise SystemExit('하루 한도를 남겨 두려고 멈춥니다.')
        time.sleep(14)
print('완료', week)
