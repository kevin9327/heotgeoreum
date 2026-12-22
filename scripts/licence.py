import csv,sqlite3,re,unicodedata,time,glob,os
csv.field_size_limit(10**7)
def norm(s):
    s=unicodedata.normalize('NFKC',s or '').lower()
    s=re.sub(r'\([^)]*\)|\[[^\]]*\]','',s)
    return re.sub(r'[^0-9a-z가-힣一-鿿]','',s)
if __name__=='__main__':
    db=sqlite3.connect('lic.db'); db.execute('drop table if exists lic')
    db.execute('create table lic(id text,kind text,name text,nname text,state text,open text,close text,road text,jibun text,tel text,x real,y real,upd text,biz text)')
    for f in glob.glob('licence/*.csv'):
        k=os.path.basename(f)[3:-4]; n=0; t=time.time(); buf=[]
        with open(f,encoding='cp949',errors='replace',newline='') as h:
            for r in csv.DictReader(h):
                n+=1
                def fl(v):
                    try: return float(v)
                    except: return None
                buf.append((r['관리번호'],k,r['사업장명'].strip(),norm(r['사업장명']),r['영업상태명'],r['인허가일자'],r['폐업일자'],r['도로명주소'],r['지번주소'],r['전화번호'],fl(r['좌표정보(X)']),fl(r['좌표정보(Y)']),r['데이터갱신시점'][:10],r['업태구분명']))
                if len(buf)>50000: db.executemany('insert into lic values(%s)'%','.join('?'*14),buf); buf=[]
        db.executemany('insert into lic values(%s)'%','.join('?'*14),buf); db.commit(); print(k,n,round(time.time()-t))
    db.execute('create index i1 on lic(nname)'); db.commit()
    print(db.execute('select state,count(*) from lic group by 1').fetchall()); print(db.execute('select max(upd),max(close),max(open) from lic').fetchall())
