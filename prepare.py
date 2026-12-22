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
    cur = db.execute(query)
    return [dict(zip([c[0] for c in cur.description], row)) for row in cur.fetchall()]


def load():
    if not __debug__:
        raise RuntimeError("Run without optimization to retain audit assertions")
    manifest = []
    for date in dates:
        raw = (cache / date).read_bytes()
        page = json.loads(raw)
        assert len(page["data"]) == page["meta"]["total"]
        assert all(r["data"]["REPDTE"] == date for r in page["data"])
        manifest.append(
            dict(
                date=date,
                url=url(date),
                records=len(page["data"]),
                index=page["meta"]["index"]["name"],
                sha256=hashlib.sha256(raw).hexdigest(),
            )
        )
    assert len({m["index"] for m in manifest}) == 1
    db.execute(
        """create or replace table all_rows as
        select unnest(item.data) from (select unnest(data) item from
        read_json_auto('cache/insured/20*', maximum_object_size=10000000, union_by_name=true))"""
    )
    assert not rows(
        "select CERT, REPDTE from all_rows group by all having count(*)>1 or CERT is null"
    )
    db.execute("""create or replace table bank as select *,
        ERNAST2>0 and NIMQ is not null and INTINQ is not null and EINTXQ is not null as eligible,
        abs(DEPIDOM+DEPNIDOM-DEPDOM) as mismatch,
        LNLSNET/nullif(ASSET,0) as loans
        from all_rows where INSALL=1""")
    return manifest


def casebook():
    assert not rows(
        """select CERT from bank where BKCLASS not in ('SB','NM','SI','N','SL','SM')
        or mismatch>1 or INTINQ-EINTXQ<>NIMQ"""
    )
    nation = rows(
        """select REPDTE,count(*) as banks,count(*) filter(eligible) as used,
        sum(ASSET) as assets,sum(NIMQ) filter(eligible) as nii,
        sum(INTINQ) filter(eligible) as income,sum(EINTXQ) filter(eligible) as expense,
        sum(ERNAST2) filter(eligible) as earning from bank group by all order by REPDTE"""
    )
    assert [r["REPDTE"] for r in nation] == dates
    case_rows = rows(f"""select CERT, NAME, REPDTE, ASSET, LNLSNET, ACTEVT, ERNAST2,
        INTINQ,EINTXQ,NIMQ,NIMYQ,ROAQ,EEFFQ,IEFFQ,DEPDOM,DEPIDOM,DEPNIDOM,
        case when substr(REPDTE,5,2)='03' then NIM else NIM - lag(NIM) over(partition by CERT,left(REPDTE,4) order by REPDTE) end as check_nii
        from bank where CERT in {cases} and eligible order by CERT,REPDTE""")
    assert len(case_rows) == len(cases) * len(dates)
    for r in case_rows:
        r["gap"] = r.pop("check_nii") - r["NIMQ"]
        assert abs(400 * r["NIMQ"] / r["ERNAST2"] - r["NIMYQ"]) <= 0.015
        assert all(v is not None for k, v in r.items() if k != "ACTEVT")
        assert min(r["DEPDOM"], r["IEFFQ"], r["ASSET"]) > 0
    return dict(nation=nation, banks=case_rows)


def peers(r):
    return rows(f"""select CERT, NAME, ASSET, LNLSNET, NIMQ, ERNAST2
        from bank where REPDTE='{r["REPDTE"]}' and CERT<>{r["CERT"]} and eligible
        and ASSET between {r["ASSET"]}/2 and {r["ASSET"]}*2
        and abs(loans-{r["LNLSNET"]}/{r["ASSET"]})<=0.15
        and ACTEVT is null order by CERT""")


if __name__ == "__main__":
    manifest = load()
    pinned = out / "sources.json"
    if pinned.exists() and manifest != json.loads(pinned.read_text()):
        raise ValueError(
            "Input differs from pinned BankFind release. Review the new vintage before replacing sources.json."
        )
    data = casebook()
    for bank in data["banks"]:
        bank["peers"] = peers(bank)
    print(data["nation"][-3:])
    print(
        [
            (r["CERT"], r["REPDTE"], r["gap"], len(r["peers"]))
            for r in data["banks"]
            if r["gap"] or r["REPDTE"] == "20260930"
        ]
    )
    for name, body in [("sources", manifest), ("brief", data)]:
        (out / f"{name}.json").write_text(
            json.dumps(body, indent=2, allow_nan=False) + "\n"
        )
