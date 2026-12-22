"""Recreate historical quality counts and validate the published vintage."""

from prepare import load, rows, out, json

manifest = load()
assert manifest == json.loads(
    (out / "sources.json").read_text()
), "Source vintage changed"
counts = rows("""
    with filings as (
      select *,
        lag(NIM) over fiscal as prior,
        lag(ACTEVT) over fiscal as previous_event,
        lag(REPDTE) over fiscal as previous_date
      from bank window fiscal as (partition by CERT,left(REPDTE,4) order by REPDTE)
    ), checked as (
      select *, NIM-prior<>NIMQ and
        cast(substr(REPDTE,5,2) as integer)-cast(substr(previous_date,5,2) as integer)=3 as gap
      from filings
    )
    select count(*) as insured, count(*) filter(eligible is not true) as excluded,
      count(*) filter(mismatch=1) as rounding,
      count(*) filter(IEFFQ is null or IEFFQ<=0) as invalid_efficiency,
      count(*) filter(gap) as gaps,
      count(*) filter(gap and ACTEVT is null and previous_event is null) as silent_gaps,
      count(*) filter(eligible and abs(400*NIMQ/ERNAST2-NIMYQ)>.015) as discrepancies
    from checked
""")[0]
print(counts)
assert counts == dict(
    insured=146968,
    excluded=33,
    rounding=4562,
    invalid_efficiency=117,
    gaps=316,
    silent_gaps=109,
    discrepancies=0,
)
anchor = rows(
    """select REPDTE,NIMQ,INTINQ,EINTXQ,ERNAST2,NIMYQ from bank
                 where CERT=628 and REPDTE in ('20250331','20250630') order by REPDTE"""
)
assert [list(r.values())[1:] for r in anchor] == [
    [23968000, 40624000, 16656000, 3180275500, 3.01],
    [23895000, 41286000, 17391000, 3335744500, 2.87],
]
