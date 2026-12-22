"""Build a compact casebook, keeping national denominators and peer members."""
import hashlib
import json
from pathlib import Path
import duckdb
from fetch import dates, cache, url

cases = (12368, 6560, 6672)
out = Path("public")
db = duckdb.connect()

def rows(query):
    cur=db.execute(query)
    return [dict(zip([c[0] for c in cur.description], row)) for row in cur.fetchall()]

def load():
    manifest=[]
    for date in dates:
        raw=(cache/date).read_bytes()
        page=json.loads(raw)
        assert len(page["data"])==page["meta"]["total"]
        assert all(r["data"]["REPDTE"]==date for r in page["data"])
        manifest.append(dict(date=date,url=url(date),records=len(page["data"]),
            index=page["meta"]["index"]["name"],sha256=hashlib.sha256(raw).hexdigest()))
    assert len({m["index"] for m in manifest})==1
    db.execute("""create or replace table all_rows as
        select unnest(item.data) from (select unnest(data) item from
        read_json_auto('cache/insured/20*', maximum_object_size=10000000, union_by_name=true))""")
    assert not rows("select CERT, REPDTE from all_rows group by all having count(*)>1 or CERT is null")
    db.execute("""create or replace table bank as select *,
        ERNAST2>0 and NIMQ is not null and INTINQ is not null and EINTXQ is not null as eligible,
        abs(DEPIDOM+DEPNIDOM-DEPDOM) as mismatch,
        LNLSNET/nullif(ASSET,0) as loans
        from all_rows where INSALL=1""")
    return manifest

