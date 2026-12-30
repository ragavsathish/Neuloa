#!/usr/bin/env python3
"""
End-to-end headless Chromium Playwright verification for Neuloa Slice 01.
Verifies @item-01-006 .. @item-01-012 AND Cycle 03 perceptual requirements P1-P6
across 1280x800 desktop and 390x844 mobile viewports.
"""
import os
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request
from playwright.sync_api import sync_playwright


def find_free_port():
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def wait_for_health(url, timeout=10.0):
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(f"{url}/health", timeout=1.0) as resp:
                if resp.status == 200:
                    return
        except Exception:
            time.sleep(0.1)
    raise RuntimeError(f"Server did not become healthy at {url}")


def rects_overlap(a, b, pad=0.0):
    return not (
        a["right"] <= b["left"] - pad
        or a["left"] >= b["right"] + pad
        or a["bottom"] <= b["top"] - pad
        or a["top"] >= b["bottom"] + pad
    )


def run_suite():
    impl_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    port = find_free_port()
    base_url = f"http://127.0.0.1:{port}"
    tmp_dir = tempfile.mkdtemp(prefix="neuloa-e2e-")
    data_file = os.path.join(tmp_dir, "session.json")

    env = os.environ.copy()
    env["NEULOA_DATA_FILE"] = data_file
    env["PORT"] = str(port)

    proc = subprocess.Popen(
        ["node", os.path.join(impl_dir, "src", "server.js"), str(port)],
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )

    try:
        wait_for_health(base_url)

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)

            # =========================================================
            # 1. DESKTOP 1280x800 VERIFICATION
            # =========================================================
            ctx = browser.new_context(viewport={"width": 1280, "height": 800})
            page = ctx.new_page()

            console_errors = []
            page_errors = []
            http_errors = []
            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
            page.on("pageerror", lambda err: page_errors.append(str(err)))
            page.on(
                "response",
                lambda resp: http_errors.append((resp.status, resp.url)) if resp.status >= 400 else None,
            )

            page.goto(base_url, wait_until="networkidle")
            page.wait_for_selector("#garmentSvg polygon")

            # Zero console/page/HTTP errors on initial load (including /favicon.ico)
            assert not console_errors, f"Console errors: {console_errors}"
            assert not page_errors, f"Page errors: {page_errors}"
            assert not http_errors, f"HTTP errors: {http_errors}"

            # @item-01-008: Active Knitting Mode locked by default, Planning panel & banners strictly hidden
            assert page.locator("#btnModeActive").get_attribute("aria-checked") == "true"
            assert page.locator("#btnLockToggle").is_visible(), "Lock toggle must be visible in Active Mode"
            assert page.locator("#btnLockToggle").get_attribute("aria-checked") == "true"
            assert not page.locator("#planningPanel").is_visible(), "Planning panel leaked in Active Mode"
            assert not page.locator("#confirmBanner").is_visible(), "Confirm banner leaked initially"
            assert not page.locator("#undoBanner").is_visible(), "Undo banner leaked initially"

            assert page.locator("#stepScrubber").is_disabled()
            assert page.locator("#btnPlay").is_disabled()
            assert page.locator("#btnReset").is_disabled()
            assert page.locator("#btnFinish").is_disabled()
            assert page.locator("#btnPrev").is_disabled()
            assert page.locator("#btnNext").is_enabled()

            # Above-the-fold check on 1280x800 Active Mode + zero-shift 48x48 steppers
            btn_next_box_1 = page.locator("#btnNext").bounding_box()
            assert btn_next_box_1["width"] >= 44 and btn_next_box_1["height"] >= 44
            assert btn_next_box_1["y"] + btn_next_box_1["height"] <= 800

            # Step 1 -> 2 -> 6 (neck -> flat keyhole yoke with 5-section breakdown) with 0px stepper shift
            for _ in range(5):
                page.locator("#btnNext").click()
            page.wait_for_function("document.getElementById('stepNumber').textContent === '6'")
            btn_next_box_6 = page.locator("#btnNext").bounding_box()
            assert abs(btn_next_box_6["y"] - btn_next_box_1["y"]) <= 1.0, (
                f"Stepper shifted vertically: {btn_next_box_1['y']} -> {btn_next_box_6['y']}"
            )
            # @item-01-002 transition badges & 5-section yoke breakdown
            assert page.locator("#badgeColorChange").is_visible()
            assert page.locator("#badgeNeedleChange").is_visible()
            assert "3 mm" in page.locator("#badgeNeedleChange").inner_text()
            assert "SE:" in page.locator("#instructionSe").inner_text()
            assert page.locator("#instructionSe").get_attribute("lang") == "sv"

            # @item-01-012 high-contrast dual-tone active marker (#1F1A17 + #FFFFFF)
            marker_strokes = page.eval_on_selector_all(
                "#activeRowMarker line",
                "els => els.map(e => e.getAttribute('stroke'))",
            )
            assert "#FFFFFF" in marker_strokes and "#1F1A17" in marker_strokes, (
                f"Expected dual-tone active marker, got {marker_strokes}"
            )

            # Step back works while locked (6 -> 5)
            page.locator("#btnPrev").click()
            page.wait_for_function("document.getElementById('stepNumber').textContent === '5'")

            # P2: Sleeve labels outside knitted fabric & tied to Guides
            # First switch to Planning Mode so full sleeves are knitted yellow/blue/red!
            page.locator("#btnModePlanning").click()
            page.wait_for_selector("#planningPanel:not([hidden])")

            # P1: Lock toggle MUST be hidden in Planning Mode
            assert not page.locator("#btnLockToggle").is_visible(), "P1 FAIL: Lock toggle visible in Planning Mode!"
            assert not page.locator("#activePanel").is_visible(), "Active panel leaked in Planning Mode"

            # P2: Check R Sleeve and L Sleeve bounding boxes DO NOT overlap knitted sleeve rects
            p2_check = page.evaluate("""() => {
              const rLbl = document.getElementById('labelRightSleeve').getBoundingClientRect();
              const lLbl = document.getElementById('labelLeftSleeve').getBoundingClientRect();
              const rRects = Array.from(document.querySelectorAll('#rightSleeveGroup rect')).map(e => e.getBoundingClientRect());
              const lRects = Array.from(document.querySelectorAll('#leftSleeveGroup rect')).map(e => e.getBoundingClientRect());
              const hit = (lbl, rects) => rects.some(r => !(lbl.right <= r.left || lbl.left >= r.right || lbl.bottom <= r.top || lbl.top >= r.bottom));
              return {
                rCount: rRects.length,
                lCount: lRects.length,
                rOverlap: hit(rLbl, rRects),
                lOverlap: hit(lLbl, lRects),
                rLblRight: rLbl.right,
                lLblLeft: lLbl.left,
              };
            }""")
            assert p2_check["rCount"] == 63 and p2_check["lCount"] == 63, f"Full preview sleeves missing: {p2_check}"
            assert not p2_check["rOverlap"], f"P2 FAIL: R Sleeve label overlaps knitted fabric: {p2_check}"
            assert not p2_check["lOverlap"], f"P2 FAIL: L Sleeve label overlaps knitted fabric: {p2_check}"

            # Uncheck Guides -> R Sleeve, L Sleeve, and #svgGuides disappear completely
            page.locator("#toggleGuides").uncheck()
            assert page.locator("#svgGuides").count() == 0, "P2 FAIL: Guides remained after unchecking Guides"
            page.locator("#toggleGuides").check()
            assert page.locator("#svgGuides").count() == 1

            # P5: Planning Mode fits cleanly inside 1280x800 without clipping Trim card or scrolling header away
            p5_check = page.evaluate("""() => {
              const header = document.getElementById('appHeader').getBoundingClientRect();
              const trimCard = document.getElementById('budgetCardTrim').getBoundingClientRect();
              const covTrim = document.getElementById('covTextTrim').getBoundingClientRect();
              return {
                scrollY: window.scrollY,
                headerTop: header.top,
                trimBottom: trimCard.bottom,
                covTrimBottom: covTrim.bottom,
              };
            }""")
            assert p5_check["headerTop"] >= 0, f"P5 FAIL: Header clipped: {p5_check}"
            assert p5_check["trimBottom"] <= 800, f"P5 FAIL: Trim card overflows 1280x800 viewport: {p5_check}"
            assert p5_check["covTrimBottom"] <= 800, f"P5 FAIL: Trim coverage overflows 800px: {p5_check}"

            # @item-01-006: In-place gram input focus stability across multi-digit decimal typing
            stripe_input = page.locator("#inputOnHandStripe")
            stripe_input.click()
            stripe_input.fill("")
            stripe_input.type("13.5", delay=15)
            page.wait_for_function("document.getElementById('statusStripe').textContent.includes('Tight')")
            active_id = page.evaluate("document.activeElement && document.activeElement.id")
            assert active_id == "inputOnHandStripe", f"Input lost focus! activeElement={active_id}"

            trim_input = page.locator("#inputOnHandTrim")
            trim_input.click()
            trim_input.fill("")
            trim_input.type("0", delay=15)
            page.wait_for_function("document.getElementById('statusTrim').textContent.includes('Short')")
            assert page.locator("#covTextTrim").inner_text().strip() == "0%"
            assert page.locator("#covBarFillTrim").evaluate("el => el.style.width") == "0%"
            assert page.evaluate("document.activeElement && document.activeElement.id") == "inputOnHandTrim"

            # Restore Trim to 15 and Stripe to 20; test @item-01-007 (preset 6/2 doesn't alter saved step 5)
            stripe_input.fill("20")
            trim_input.fill("15")
            page.locator('.preset-btn[data-main="6"][data-stripe="2"]').click()
            page.wait_for_function("document.getElementById('valMainRows').textContent === '6 rows'")
            page.locator("#btnModeActive").click()
            page.wait_for_selector("#activePanel:not([hidden])")
            assert page.locator("#btnLockToggle").is_visible(), "P1 FAIL: Lock toggle missing in Active Mode"
            assert page.locator("#stepNumber").inner_text().strip() == "5", "@item-01-007: saved step changed!"

            # P4: Guides toggle hidden when Row-by-Row Log tab is active, shown on Flat Front View
            assert page.locator("#guidesToggleWrap").is_visible()
            page.locator("#tabLog").click()
            assert not page.locator("#guidesToggleWrap").is_visible(), "P4 FAIL: Guides visible on Log tab!"

            # While locked, all 9 log jump buttons must be disabled
            jump_btns = page.locator("#logJumpBar .jump-btn")
            assert jump_btns.count() == 9, f"Expected 9 section jump buttons, got {jump_btns.count()}"
            for i in range(9):
                assert jump_btns.nth(i).is_disabled(), f"Jump button {i} not disabled while locked"

            # Unlock and test ALL 9 section jumps (@item-01-010 + SPEC-GAP-01)
            page.locator("#btnLockToggle").click()
            page.wait_for_function("document.getElementById('btnLockToggle').getAttribute('aria-checked') === 'false'")

            expected_sections = [
                ("Right Sleeve", 171),
                ("Right Cuff", 229),
                ("Neck", 1),
                ("Yoke Flat", 6),
                ("Yoke Round", 22),
                ("Body", 47),
                ("Hem", 103),
                ("Left Sleeve", 108),
                ("Left Cuff", 166),
            ]
            for label, target_step in expected_sections:
                page.locator("#logJumpBar .jump-btn", has_text=label).click()
                page.wait_for_function(
                    f"document.getElementById('stepNumber').textContent === '{target_step}'"
                )
                # Confirm banner must NOT pop up for section jumps (including Neck!)
                assert not page.locator("#confirmBanner").is_visible(), f"Unexpected confirm on {label} jump"
                # Target row MUST be visibly inside #logList viewport
                vis = page.evaluate(f"""() => {{
                  const list = document.getElementById('logList').getBoundingClientRect();
                  const row = document.querySelector('#logList [data-step="{target_step}"]').getBoundingClientRect();
                  return {{
                    listTop: list.top, listBottom: list.bottom,
                    rowTop: row.top, rowBottom: row.bottom
                  }};
                }}""")
                assert vis["rowTop"] >= vis["listTop"] - 2 and vis["rowBottom"] <= vis["listBottom"] + 2, (
                    f"Log jump {label} (step {target_step}) outside viewport: {vis}"
                )

            # P3: Confirm + Undo NEVER stack simultaneously; Undo dismisses & auto-clears on single step
            # Currently at Left Cuff (166), Undo banner is visible (jumped from 108)
            assert page.locator("#undoBanner").is_visible(), "Expected Undo banner after section jump"
            assert not page.locator("#confirmBanner").is_visible()

            # Trigger Reset while Undo banner is open -> Confirm opens AND Undo hides (NO stacking!)
            page.locator("#btnReset").click()
            assert page.locator("#confirmBanner").is_visible(), "Confirm banner did not open on Reset"
            assert not page.locator("#undoBanner").is_visible(), "P3 FAIL: Confirm and Undo stacked!"

            # Confirm Reset -> jumps to Step 1 and shows Undo back to 166
            page.locator("#btnConfirmYes").click()
            page.wait_for_function("document.getElementById('stepNumber').textContent === '1'")
            assert not page.locator("#confirmBanner").is_visible()
            assert page.locator("#undoBanner").is_visible()

            # Click Undo -> restores Step 166
            page.locator("#btnUndo").click()
            page.wait_for_function("document.getElementById('stepNumber').textContent === '166'")
            assert not page.locator("#undoBanner").is_visible()

            # Jump to Body (47) -> Undo appears -> dismiss with × -> Undo disappears
            page.locator("#logJumpBar .jump-btn", has_text="Body").click()
            page.wait_for_function("document.getElementById('stepNumber').textContent === '47'")
            assert page.locator("#undoBanner").is_visible()
            page.locator("#btnDismissUndo").click()
            page.wait_for_function("document.getElementById('undoBanner').hidden === true")
            assert not page.locator("#undoBanner").is_visible(), "P3 FAIL: Dismiss button did not hide Undo"

            # Jump to Hem (103) -> Undo appears -> take single step (+) -> Undo auto-clears!
            page.locator("#logJumpBar .jump-btn", has_text="Hem").click()
            page.wait_for_function("document.getElementById('stepNumber').textContent === '103'")
            assert page.locator("#undoBanner").is_visible()
            page.locator("#btnNext").click()
            page.wait_for_function("document.getElementById('stepNumber').textContent === '104'")
            assert not page.locator("#undoBanner").is_visible(), "P3 FAIL: Single step did not auto-clear Undo"

            # @item-01-009: Play at Step 233 does not overwrite progress back to Step 1
            page.locator("#btnFinish").click()
            page.locator("#btnConfirmYes").click()
            page.wait_for_function("document.getElementById('stepNumber').textContent === '233'")
            page.locator("#btnPlay").click()
            page.wait_for_timeout(350)
            assert page.locator("#stepNumber").inner_text().strip() == "233", "Play at 233 overwrote step!"

            # Switch back to Flat Front View -> Guides reappears (P4)
            page.locator("#tabCanvas").click()
            assert page.locator("#guidesToggleWrap").is_visible(), "P4 FAIL: Guides did not reappear on Canvas tab"

            # @item-01-011: Reload persistence check (Step 233, stripes 6/2)
            page.reload(wait_until="networkidle")
            assert page.locator("#stepNumber").inner_text().strip() == "233"

            # @item-01-012: ARIA accessible names on all interactive controls
            aria_missing = page.evaluate("""() => {
              const bad = [];
              const selectors = ['input[type="range"]', 'input[type="number"]', '[role="radio"]', '[role="tab"]', '[role="switch"]'];
              for (const sel of selectors) {
                for (const el of document.querySelectorAll(sel)) {
                  const label = el.getAttribute('aria-label') || el.textContent.trim();
                  if (!label) bad.push(sel + '#' + el.id);
                }
              }
              return bad;
            }""")
            assert not aria_missing, f"Missing accessible names: {aria_missing}"
            ctx.close()

            # =========================================================
            # 2. MOBILE 390x844 VERIFICATION (P6 + Above-the-Fold)
            # =========================================================
            mctx = browser.new_context(viewport={"width": 390, "height": 844})
            mpage = mctx.new_page()
            m_errors = []
            mpage.on("console", lambda msg: m_errors.append(msg.text) if msg.type == "error" else None)
            mpage.on("pageerror", lambda err: m_errors.append(str(err)))

            mpage.goto(base_url, wait_until="networkidle")
            mpage.wait_for_selector("#garmentSvg polygon")

            # P6: Pattern badge "6m (68 cl)" MUST remain visible on 390px mobile
            badge = mpage.locator("#patternBadge")
            assert badge.is_visible(), "P6 FAIL: Pattern badge hidden on 390px mobile!"
            assert "6m (68 cl)" in badge.inner_text(), f"Unexpected badge text: {badge.inner_text()}"

            # Zero horizontal overflow on 390px mobile
            scroll_w = mpage.evaluate("document.documentElement.scrollWidth")
            assert scroll_w <= 390, f"Mobile horizontal overflow: scrollWidth={scroll_w}"

            # Active Knitting garment preview + steppers above the fold on 390x844
            stepper_box = mpage.locator("#stepperBar").bounding_box()
            assert stepper_box["y"] + stepper_box["height"] <= 844, (
                f"Active steppers below fold on 390x844 mobile: {stepper_box}"
            )

            # Switch to Planning Mode on 390x844 mobile:
            # Verify P1 (lock hidden), zero overflow, and P6 (ZERO orphaned unit wraps on numeric+unit spans)
            mpage.locator("#btnModePlanning").click()
            mpage.wait_for_selector("#planningPanel:not([hidden])")
            assert not mpage.locator("#btnLockToggle").is_visible(), "P1 FAIL on mobile!"

            mobile_plan_check = mpage.evaluate("""() => {
              const scrollW = document.documentElement.scrollWidth;
              const wrappedUnits = [];
              for (const span of document.querySelectorAll('#planningPanel .nowrap')) {
                const rects = span.getClientRects();
                if (rects.length > 1) {
                  wrappedUnits.push({ text: span.textContent, lines: rects.length });
                }
              }
              return { scrollW, wrappedUnits };
            }""")
            assert mobile_plan_check["scrollW"] <= 390, f"Mobile Planning overflow: {mobile_plan_check}"
            assert not mobile_plan_check["wrappedUnits"], (
                f"P6 FAIL: Unit wrapped onto new line on 390px mobile: {mobile_plan_check['wrappedUnits']}"
            )
            assert not m_errors, f"Mobile console/page errors: {m_errors}"

            mctx.close()
            browser.close()
            print("Playwright E2E PASSED (1280x800 desktop + 390x844 mobile, @item-01-006..012 + P1..P6)")
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=3)
        except subprocess.TimeoutExpired:
            proc.kill()


if __name__ == "__main__":
    run_suite()
