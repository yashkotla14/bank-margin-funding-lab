"""Pin one complete FDIC index. Never combine vintages."""

import concurrent.futures, json, pathlib, subprocess

fields = "CERT,NAME,REPDTE,INSALL,BKCLASS,ACTEVT,ASSET,LNLSNET,DEPDOM,DEPIDOM,DEPNIDOM,NIMQ,NIMYQ,ERNAST2,INTINQ,EINTXQ,ROAQ,EEFFQ,IEFFQ,NIM,FOR"
dates = [
    f"{year}{end}"
    for year in range(2019, 2027)
    for end in ("0331", "0630", "0930", "1231")
][:-1]
cache = pathlib.Path("cache/insured")


def url(date):
    return f"https://api.fdic.gov/banks/financials?filters=REPDTE:{date}&fields={fields}&limit=10000"


def fetch(date):
    path = cache / date
    if path.exists():
        return
    raw = subprocess.check_output(
        ["curl", "-fsSL", "--retry", "3", "--max-time", "120", url(date)]
    )
    report = json.loads(raw)
    assert len(report["data"]) == report["meta"]["total"] > 4000
    path.write_bytes(raw)
    print(date, len(raw), flush=True)


if __name__ == "__main__":
    cache.mkdir(parents=True, exist_ok=True)
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        list(pool.map(fetch, dates))
