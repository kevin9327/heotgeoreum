"""지역 목록과 '실제 AI 답 넣어 보기'에 쓸 답 하나를 고른다. 폐업 가게가 가장 많이 섞인 답을 쓴다."""
import glob, json, sys
W = sys.argv[1]; C = json.load(open(f'{W}/catalog.json'))
json.dump([dict(slug=r['slug'], nameKo=r['nameKo']) for r in C['regions']], open('data/regions_src.json', 'w'), ensure_ascii=False)
bad = {}
for x in json.load(open('data/verdict.json'))['items']:
    if x['s'] in ('closed', 'moved'): bad.setdefault((x['region'], x['leaf']), []).append(x['name'])
best = None
for f in sorted(glob.glob(f'{W}/raw/*')):
    d = json.load(open(f)); B = bad.get((d['regionSlug'], d['leafKey']), [])
    for m in d['models']:
        t = m['responseText'] or ''; h = [b for b in B if b in t]; k = (len(h), -len(t))
        if h and (best is None or k > best[0]): best = (k, dict(text=t, model=m['name'], question=d['questionText'], region=d['regionSlug'], leaf=d['leafKey']))
if best: json.dump(best[1], open('data/example.json', 'w'), ensure_ascii=False); print(best[1]['question'], best[1]['model'], best[0][0])
