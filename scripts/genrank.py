"""GenRank.com API v2를 직접 부르고, 응답을 이 프로젝트가 쓰는 모양으로 바꾼다.
환경변수 GENRANK_API_KEY가 있을 때 쓴다. 지역·업종 하나에 호출 한 번이면 된다.
문서: https://www.genrank.com/api/v2/docs.md"""
import json, math, os, time, urllib.error, urllib.parse, urllib.request
BASE = 'https://www.genrank.com/api/v2'
KEY = os.environ.get('GENRANK_API_KEY', '').strip()

class Limit(Exception): pass

def call(path, **q):
    """(응답, 오늘 남은 호출)을 돌려준다. 분당 한도는 Retry-After만큼 기다렸다가 다시 부른다."""
    url = f'{BASE}{path}?' + urllib.parse.urlencode(dict(language='ko', **q))
    req = urllib.request.Request(url, headers={'Authorization': f'Bearer {KEY}', 'Accept': 'application/json'})
    for t in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                left = r.headers.get('X-Quota-Remaining'); return json.load(r), int(left) if left else None
        except urllib.error.HTTPError as e:
            if e.code in (401, 403): raise SystemExit('GenRank API 키를 확인해 주세요.')
            wait = int(e.headers.get('Retry-After') or 20 * (t + 1))
            if e.code == 429 and wait > 300: raise Limit('하루 호출 한도에 닿았습니다.')
            if e.code not in (429, 500, 502, 503, 504): raise
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError): wait = 20 * (t + 1)
        time.sleep(wait)
    raise Limit(f'{path} 응답이 없습니다.')

def catalog():
    """가장 최근에 끝난 주와, 업종마다 집계가 있는 지역"""
    regions = call('/regions')[0]['regions']; runs = call('/runs', scope='regional', weeks=4)[0]['runs']
    leaves = {}
    for r in regions:
        for l in r['leaves']:
            if l['weeks_measured'] > 0: leaves.setdefault(l['key'], []).append(r['id'])
    return dict(latestCompletedWeek=next(r['week_start'] for r in runs if r['status'] == 'completed'),
                regions=[dict(id=r['id'], slug=r['slug'], nameKo=r['name_ko'], level=r['level'], parentId=r.get('parent_id')) for r in regions],
                categories=[dict(key=k, regionIds=v) for k, v in leaves.items()])

def results(leaf, region):
    d, left = call(f"/questions/{urllib.parse.quote(leaf + '--' + region['slug'])}/results", region_id=region['id'])
    return convert(d, leaf, region), left

def half_up(x): return math.floor(x * 10 + .5) / 10

def convert(d, leaf, region):
    """이번 주 순위 점수 = 모델마다 [1 / (1 + log10(순위))] x 가중치의 합. 같으면 최근 4주 등장 비율 순."""
    pct = lambda w: w * 100 if w <= 1 else w
    weight = {m['model_id']: pct(m['weight']) for m in d['models']}; name = {e['id']: e for e in d.get('entities') or []}
    score, seen = {}, {}
    order = sorted(d['models'], key=lambda m: -weight[m['model_id']]); resp = {r['model_id']: r for r in d['responses']}
    for m in order:
        r = resp.get(m['model_id'])
        for e in sorted((r or {}).get('entities') or [], key=lambda e: e['rank']):
            name.setdefault(e['id'], e)
            if r['status'] == 'ok': score[e['id']] = score.get(e['id'], 0) + weight[m['model_id']] / (1 + math.log10(e['rank']))
    cells = d.get('cells_4w') or {}
    for c in cells.get('cells') or []:
        s = seen.setdefault(c['entity_id'], dict(m=0, t=0, w=0, by={}))
        s['m'] += c['mentions']; s['t'] += c['trials']; s['w'] += (c['mentions'] / c['trials'] if c['trials'] else 0) * weight.get(c['model_id'], 16.6)
        s['by'][c['model_id']] = dict(mentions=c['mentions'], trials=c['trials'])
    none = dict(m=0, t=0, w=0, by={}); ids = list(dict.fromkeys([*score, *seen]))
    ids.sort(key=lambda i: (-half_up(score.get(i, 0)), -seen.get(i, none)['w'], -seen.get(i, none)['m']))
    return dict(regionId=region['id'], regionSlug=region['slug'], regionNameKo=region['nameKo'], leafKey=leaf,
                questionSlug=d['question']['slug'], questionText=d['question']['text'], weekStart=d['week_start'],
                windowFrom=cells.get('from_week') or d['week_start'], windowTo=cells.get('to_week') or d['week_start'],
                incumbents=[dict(id=i, slug=name[i]['slug'], name=name[i]['name'], rank=k + 1, mentions4w=seen.get(i, none)['m'],
                                 trials4w=seen.get(i, none)['t'], modelMentions4w=seen.get(i, none)['by']) for k, i in enumerate(ids) if i in name],
                models=[dict(modelId=m['model_id'], name=m['name'], status=(resp.get(m['model_id']) or {}).get('status', 'empty'),
                             responseText=(resp.get(m['model_id']) or {}).get('response_text') or '',
                             topEntities=sorted((resp.get(m['model_id']) or {}).get('entities') or [], key=lambda e: e['rank'])[:6],
                             citations=(resp.get(m['model_id']) or {}).get('citations') or []) for m in order])
