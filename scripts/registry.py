"""릴리스에 올린 전국 대장(registry.csv.gz)을 판정용 SQLite로 바꾼다. 사용법: python3 scripts/registry.py <작업 폴더>"""
import csv, gzip, sqlite3, sys
W = sys.argv[1]; db = sqlite3.connect(f'{W}/lic.db'); db.execute('drop table if exists lic')
db.execute('create table lic(id text,kind text,name text,nname text,state text,open text,close text,road text,jibun text,tel text,x real,y real,upd text,biz text)')
with gzip.open(f'{W}/registry.csv.gz', 'rt', encoding='utf-8', newline='') as f:
    db.executemany("insert into lic values('',?,?,?,?,?,?,?,?,'',?,?,?,'')", ([*r[:8], r[8] or None, r[9] or None, r[10]] for r in csv.reader(f)))
db.commit(); print(db.execute('select state,count(*) from lic group by 1').fetchall())
