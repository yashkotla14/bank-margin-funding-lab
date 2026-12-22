"""Run against npm run preview -- --port 4187."""

from pathlib import Path
import csv
from urllib.parse import unquote
from io import StringIO
import json
import os
from playwright.sync_api import sync_playwright

url = os.getenv("URL", "http://localhost:4187/")
data = json.loads(Path("public/brief.json").read_text())
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in [1440, 390, 320, 768]:
        page = browser.new_page(viewport={"width": width, "height": 940})
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url)
        page.wait_for_selector("article", timeout=5000)
        assert "$27M" in page.inner_text("article")
        assert "vs prior quarter" in page.inner_text("article h2")
        assert "Funding burden" in page.inner_text("#bridge")
        assert "146,968" in page.inner_text("footer")
        page.screenshot(path=f"cache/brief-{width}.png", full_page=True)
        page.keyboard.press("Tab")
        assert page.locator(":focus").get_attribute("href") == "#scenario"
        page.keyboard.press("Enter")
        page.wait_for_url("**#scenario")
        sliders = page.locator("input")
        sliders.first.press("ArrowRight")
        assert sliders.first.input_value() == "26"
        page.wait_for_url("**shock=26**")
        page.reload()
        assert sliders.first.input_value() == "26"
        assert page.locator("#scenario").bounding_box()["y"] < 940
        assert (
            page.locator("svg text").last.bounding_box()["x"]
            + page.locator("svg text").last.bounding_box()["width"]
            <= page.locator("svg").bounding_box()["x"]
            + page.locator("svg").bounding_box()["width"]
            + 1
        )
        with page.expect_download() as info:
            page.locator("a[download]").click()
        download = info.value
        assert download.suggested_filename == "FDIC-12368-20260930.csv"
        rows = list(csv.reader(download.path().open()))
        fields = {r[0]: r[1] for r in rows if len(r) > 1}
        bank = data["banks"][-1]
        added = bank["DEPIDOM"] * 0.0026 + bank["DEPNIDOM"] * 0.05 * 0.0226
        assert abs(float(fields["Added $000/year"]) - added) < 1e-6
        assert "$" + f"{added/1000:,.2f}".rstrip("0").rstrip(
            "."
        ) + "M" in page.inner_text("#scenario")
        assert abs(float(fields["Drag bp"]) - added * 10000 / bank["ERNAST2"]) < 1e-8
        assert "11.96 bp" in page.inner_text("#scenario")
        assert (
            round(float(fields["Zero migration offset bp for annualized gain"]), 2)
            == 11.96
        )
        assert fields["Shock bp"] == "26" and fields["Migration %"] == "5"
        assert (
            len(
                rows[
                    rows.index(next(row for row in rows if row[:2] == ["CERT", "Name"]))
                    + 1 :
                ]
            )
            == 10
        )
        page.locator("button").press("Enter")
        assert "$0M" in page.inner_text("#scenario")
        page.locator("select").first.select_option("6672")
        page.locator("select").last.select_option("20190630")
        assert "withheld" in page.inner_text("#bridge")
        for summary in page.locator("summary").all():
            summary.press("Enter")
        assert "16.7M" in page.inner_text("#bridge") or "16.696M" in page.inner_text(
            "#bridge"
        )
        assert page.evaluate("document.documentElement.scrollWidth") <= width, width
        page.goto(url + "?bank=bad&quarter=bad&shock=-2&mix=102")
        assert page.locator("select").first.input_value() == "12368"
        assert sliders.first.input_value() == "25" and sliders.last.input_value() == "5"
        if width == 320:
            tested = 0
            for summary in page.locator("summary").all():
                summary.press("Enter")
            for i, r in enumerate(data["banks"]):
                if i % 31 == 0:
                    page.locator("select").first.select_option(str(r["CERT"]))
                    continue
                page.locator("select").last.select_option(r["REPDTE"])
                prev = data["banks"][i - 1]
                blocked = any(t["ACTEVT"] or t["gap"] for t in (prev, r))
                assert ("withheld" in page.inner_text("#bridge")) == blocked
                href = page.locator("a[download]").get_attribute("href")
                rows = list(csv.reader(StringIO(unquote(href.split(",", 1)[1]))))
                fields = {line[0]: line[1] for line in rows if len(line) > 1}
                assert (
                    fields["Quarter end"] == r["REPDTE"]
                    and int(rows[0][1]) == r["CERT"]
                )
                assert ("volume" in fields) != blocked
                if not blocked:
                    change = sum(
                        float(fields[k])
                        for k in [
                            "volume",
                            "yield",
                            "Funding burden contribution",
                            "interaction",
                        ]
                    )
                    assert abs(change - r["NIMQ"] + prev["NIMQ"]) < 1e-6
                assert (
                    abs(
                        float(fields["Added $000/year"])
                        - r["DEPIDOM"] * 0.0025
                        - r["DEPNIDOM"] * 0.05 * 0.0225
                    )
                    < 1e-6
                )
                assert page.evaluate("document.documentElement.scrollWidth") <= width
                tested += 1
            assert tested == 90
            print(tested, "selections passed")
        print(width, "passed")
        page.close()
    browser.close()
assert not errors, errors
