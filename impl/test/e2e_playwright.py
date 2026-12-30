#!/usr/bin/env python3
"""Headless Chromium Playwright E2E suite for Neuloa (18 items + P1-P8)."""

import json
import os
import sys
import tempfile
import urllib.request
from playwright.sync_api import sync_playwright, expect

BASE_URL = sys.argv[1]


def assert_eq(actual, expected, msg=""):
    if actual != expected:
        raise AssertionError(f"{msg}: expected {expected!r}, got {actual!r}")


def assert_true(cond, msg=""):
    if not cond:
        raise AssertionError(f"Assertion failed: {msg}")


def run():
    console_errors = []
    page_errors = []
    failed_requests = []
    external_requests = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1280, "height": 800}, accept_downloads=True)
        page = context.new_page()

        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: page_errors.append(str(e)))
        page.on("requestfailed", lambda r: failed_requests.append(f"{r.method} {r.url}"))
        page.on("response", lambda r: failed_requests.append(f"HTTP {r.status} {r.url}") if r.status >= 400 and "/api/" not in r.url else None)
        page.on("request", lambda r: external_requests.append(r.url) if not r.url.startswith(BASE_URL) and not r.url.startswith("blob:") and not r.url.startswith("data:") else None)

        # ------------------------------------------------------------------
        # 1. Fresh Active Knitting Mode (@item-01-008, @item-01-012, P1, P2, P7)
        # ------------------------------------------------------------------
        page.goto(BASE_URL, wait_until="networkidle")
        assert_true("Neuloa" in page.title(), "Title carries Neuloa")
        assert_eq(console_errors, [], "Zero console errors on initial load")
        assert_eq(failed_requests, [], "Zero failed asset requests on initial load (including /favicon.ico)")

        # Locked by default in Active Knitting Mode
        lock_btn = page.locator("#btnLockToggle")
        assert_true(lock_btn.is_visible(), "Touch lock visible in Active Knitting")
        assert_eq(lock_btn.get_attribute("aria-checked"), "true", "Touch lock enabled by default")
        assert_true(page.locator("#rowScrubber").is_disabled(), "Scrubber disabled while locked")
        assert_true(page.locator("#btnPlayPause").is_disabled(), "Play disabled while locked")
        assert_true(page.locator("#btnReset").is_disabled(), "Reset disabled while locked")
        assert_true(page.locator("#btnFinish").is_disabled(), "Finish disabled while locked")
        assert_true(page.locator("#viewPlanning").is_hidden(), "Planning panel strictly hidden in Active mode")
        assert_true(page.locator("#viewStash").is_hidden(), "Stash panel strictly hidden in Active mode")
        assert_true(page.locator("#btnStepPrev").is_disabled(), "Prev step disabled at step 1")

        # Zero-shift single-step forward & back while locked (@item-01-008)
        next_box_before = page.locator("#btnStepNext").bounding_box()
        assert_true(next_box_before["height"] >= 44, "Stepper height >= 44px")
        page.locator("#btnStepNext").click()
        page.locator("#inspStepBadge").filter(has_text="Row 2 / 233").wait_for()
        next_box_after = page.locator("#btnStepNext").bounding_box()
        assert_true(abs(next_box_before["y"] - next_box_after["y"]) <= 1.0, "Zero-shift stepper Y position")

        page.locator("#btnStepPrev").click()
        page.locator("#inspStepBadge").filter(has_text="Row 1 / 233").wait_for()
        assert_true(page.locator("#btnStepPrev").is_disabled(), "Prev step disabled again at step 1")

        # P2 & P7: Verify L Sleeve / R Sleeve outside knitted fabric AND generous clearance from Length 28 cm line
        page.locator("#activeGarmentSvg [data-guide='r-sleeve']").wait_for()
        geom = page.evaluate("""() => {
          const svg = document.getElementById('activeGarmentSvg');
          const lSleeveLbl = svg.querySelector('[data-guide="l-sleeve"]').getBoundingClientRect();
          const rSleeveLbl = svg.querySelector('[data-guide="r-sleeve"]').getBoundingClientRect();
          const lenLine = svg.querySelector('[data-guide="length-line"]').getBoundingClientRect();
          const lenLabel = svg.querySelector('[data-guide="length-label"]').getBoundingClientRect();
          const lSleeveG = svg.querySelector('[data-sleeve="left"]').getBoundingClientRect();
          const rSleeveG = svg.querySelector('[data-sleeve="right"]').getBoundingClientRect();
          return { lSleeveLbl, rSleeveLbl, lenLine, lenLabel, lSleeveG, rSleeveG };
        }""")
        gap_r_to_len = geom["lenLine"]["left"] - geom["rSleeveLbl"]["right"]
        assert_true(gap_r_to_len >= 15, f"P7: R Sleeve must have generous horizontal clearance from Length 28 cm line, got {gap_r_to_len:.1f}px")
        assert_true(geom["rSleeveLbl"]["right"] < geom["lenLabel"]["left"], "P7: R Sleeve does not overlap Length label")
        # Toggle Guides off hides L Sleeve & R Sleeve (P2)
        page.locator("#activeGuidesCheckbox").uncheck()
        assert_eq(page.locator("#activeGarmentSvg [data-guide-layer]").count(), 0, "P2: Guides layer toggles off cleanly")
        page.locator("#activeGuidesCheckbox").check()
        assert_eq(page.locator("#activeGarmentSvg [data-guide-layer]").count(), 1, "P2: Guides layer toggles back on")

        # ------------------------------------------------------------------
        # 2. P4 & @item-01-010: Row-by-Row Log hides Guides & all 9 section jumps land visibly in viewport
        # ------------------------------------------------------------------
        page.locator("#tabRowLog").click()
        assert_true(page.locator("#activeGuidesLabel").is_hidden(), "P4: Guides toggle hidden when Row-by-Row Log tab is active")
        # Locked log buttons disabled
        assert_true(page.locator(".section-jump-btn").first.is_disabled(), "Section jumps disabled while locked")

        # Unlock touch lock
        lock_btn.click()
        expect(lock_btn).to_have_attribute("aria-checked", "false")

        # Verify all 9 section jumps exist and land strictly visible inside #rowLogList viewport
        expected_sections = [
            ("Neck", 1), ("Yoke Flat", 6), ("Yoke Round", 22), ("Body", 47),
            ("Hem", 103), ("Left Sleeve", 108), ("Left Cuff", 166),
            ("Right Sleeve", 171), ("Right Cuff", 229)
        ]
        for label, step_num in expected_sections:
            btn = page.locator(".section-jump-btn", has_text=label).first
            btn.click()
            page.locator("#inspStepBadge").filter(has_text=f"Row {step_num} / 233").wait_for()
            vis = page.evaluate("""(stepNum) => {
              const list = document.getElementById('rowLogList');
              const row = list.querySelector(`.log-row[data-step="${stepNum}"]`);
              const lr = list.getBoundingClientRect();
              const rr = row.getBoundingClientRect();
              return { topOk: rr.top >= lr.top - 1, botOk: rr.bottom <= lr.bottom + 1, rr, lr };
            }""", step_num)
            assert_true(vis["topOk"] and vis["botOk"], f"Section jump {label} (step {step_num}) not visibly inside log viewport: {vis}")

        # Verify @item-01-002 on Step 6 (Yoke Flat)
        page.locator(".section-jump-btn", has_text="Yoke Flat").first.click()
        page.locator("#inspStepBadge").filter(has_text="Row 6 / 233").wait_for()
        assert_true(page.locator("#inspAlertColor").is_visible(), "Step 6 shows COLOR alert")
        assert_true(page.locator("#inspAlertNeedle").is_visible(), "Step 6 shows Needle 3 mm alert")
        assert_true("SE:" in page.locator("#inspSwedish").text_content(), "Step 6 shows Swedish instructions")
        breakdown_txt = page.locator("#inspBreakdown").text_content()
        for part in ["Right Back", "15", "Right Sleeve", "11", "Front", "30", "Left Sleeve", "Left Back"]:
            assert_true(part in breakdown_txt, f"Step 6 breakdown includes {part}")

        # Verify @item-01-010 Right Sleeve jump (step 171) syncs Flat Front View too
        page.locator(".section-jump-btn", has_text="Right Sleeve").first.click()
        page.locator("#inspStepBadge").filter(has_text="Row 171 / 233").wait_for()
        page.locator("#tabFlatFront").click()
        assert_true(page.locator("#activeGuidesLabel").is_visible(), "P4: Guides toggle reappears on Flat Front View")
        assert_eq(page.locator("#activeGarmentSvg [data-active-marker]").count(), 1, "Active row marker rendered on sleeve")

        # ------------------------------------------------------------------
        # 3. @item-01-009 & P3: Guarded Reset/Finish, non-stacking Confirm/Undo, Dismiss, Auto-clear, Play at 233
        # ------------------------------------------------------------------
        # Currently at step 171 with an Undo banner from the Right Sleeve jump.
        expect(page.locator("#btnUndoJump")).to_be_visible()
        expect(page.locator("#btnDismissUndo")).to_be_visible()

        # Clicking Reset MUST replace Undo with Confirm (never stack both!)
        page.locator("#btnReset").click()
        expect(page.locator("#btnConfirmDestructive")).to_be_visible()
        assert_eq(page.locator("#btnUndoJump").count(), 0, "P3: Confirm and Undo NEVER stack simultaneously")
        # Progress is not lost before confirmation
        assert_eq(page.locator("#inspStepBadge").text_content(), "Row 171 / 233", "Step preserved before Reset confirmation")

        # Confirm Reset -> moves to 1, replaces Confirm with Undo back to 171
        page.locator("#btnConfirmDestructive").click()
        page.locator("#inspStepBadge").filter(has_text="Row 1 / 233").wait_for()
        assert_eq(page.locator("#btnConfirmDestructive").count(), 0, "Confirm banner gone after Reset")
        expect(page.locator("#btnUndoJump")).to_be_visible()

        # Click Undo -> restores Step 171
        page.locator("#btnUndoJump").click()
        page.locator("#inspStepBadge").filter(has_text="Row 171 / 233").wait_for()
        expect(page.locator("#actionBanner")).to_be_hidden()

        # Jump to Body (47) -> Undo appears -> single step + auto-clears Undo (P3)
        page.locator("#tabRowLog").click()
        page.locator(".section-jump-btn", has_text="Body").first.click()
        page.locator("#inspStepBadge").filter(has_text="Row 47 / 233").wait_for()
        expect(page.locator("#btnUndoJump")).to_be_visible()
        page.locator("#btnStepNext").click()
        page.locator("#inspStepBadge").filter(has_text="Row 48 / 233").wait_for()
        expect(page.locator("#actionBanner")).to_be_hidden()

        # Jump to Finish (233) via Finish button -> confirm -> click Play -> stays at 233
        page.locator("#btnFinish").click()
        page.locator("#btnConfirmDestructive").click()
        page.locator("#inspStepBadge").filter(has_text="Row 233 / 233").wait_for()
        page.locator("#btnDismissUndo").click()
        expect(page.locator("#actionBanner")).to_be_hidden()
        page.locator("#btnPlayPause").click()
        page.wait_for_timeout(450)
        assert_eq(page.locator("#inspStepBadge").text_content(), "Row 233 / 233", "@item-01-009: Play at 233 does not overwrite to step 1")

        # Move to Step 25 for @item-01-007 test
        page.locator("#tabRowLog").click()
        page.locator(".section-jump-btn", has_text="Yoke Round").first.click()
        page.locator("#inspStepBadge").filter(has_text="Row 22 / 233").wait_for()
        for target in (23, 24, 25):
            page.locator("#btnStepNext").click()
            page.locator("#inspStepBadge").filter(has_text=f"Row {target} / 233").wait_for()

        # ------------------------------------------------------------------
        # 4. Planning Mode (@item-01-003..007, P1, P5, P8)
        # ------------------------------------------------------------------
        page.locator("#modeBtnPlanning").click()
        expect(page.locator("#viewPlanning")).to_be_visible()
        expect(page.locator("#viewActive")).to_be_hidden()
        expect(page.locator("#lockToggleWrap")).to_be_hidden()

        # P5: All Stripe Rhythm + all 3 Yarn Budget cards fit inside 1280x800 desktop viewport
        trim_card_box = page.locator('.role-card[data-role="trim"]').bounding_box()
        assert_true(trim_card_box["y"] + trim_card_box["height"] <= 800, f"P5: Trim card bottom ({trim_card_box['y'] + trim_card_box['height']:.1f}px) must fit in 800px viewport")

        # Full garment preview shows all rows even though active step is 25
        assert_true("Step 25" in page.locator("#planningStepNote").text_content(), "Planning preserves Step 25 note")
        planning_rects = page.locator("#planningGarmentSvg rect").count()
        assert_true(planning_rects >= 230, f"Full finished garment preview rendered ({planning_rects} row rects)")

        # P2 & P7 on fully knitted Planning preview: L/R Sleeve labels never intersect knitted sleeve rects AND stay well clear of Length 28 cm line
        p_geom = page.evaluate("""() => {
          const svg = document.getElementById('planningGarmentSvg');
          const lLbl = svg.querySelector('[data-guide="l-sleeve"]').getBoundingClientRect();
          const rLbl = svg.querySelector('[data-guide="r-sleeve"]').getBoundingClientRect();
          const lenLine = svg.querySelector('[data-guide="length-line"]').getBoundingClientRect();
          const intersects = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
          const lRects = Array.from(svg.querySelectorAll('[data-sleeve="left"] rect')).map(r => r.getBoundingClientRect());
          const rRects = Array.from(svg.querySelectorAll('[data-sleeve="right"] rect')).map(r => r.getBoundingClientRect());
          return {
            lHits: lRects.filter(r => intersects(lLbl, r)).length,
            rHits: rRects.filter(r => intersects(rLbl, r)).length,
            gapRToLen: lenLine.left - rLbl.right
          };
        }""")
        assert_eq(p_geom["lHits"], 0, "P2: L Sleeve label never overlaps knitted Left Sleeve fabric")
        assert_eq(p_geom["rHits"], 0, "P2: R Sleeve label never overlaps knitted Right Sleeve fabric")
        assert_true(p_geom["gapRToLen"] >= 25, f"P7: R Sleeve horizontal clearance from Length 28 cm line >= 25px, got {p_geom['gapRToLen']:.1f}px")

        # Preset 6/2 -> return to Active Knitting -> still Step 25 (@item-01-007)
        page.locator('.preset-btn[data-main="6"][data-stripe="2"]').click()
        page.locator("#outMainRows").filter(has_text="6").wait_for()
        page.locator("#modeBtnActive").click()
        expect(page.locator("#viewActive")).to_be_visible()
        assert_eq(page.locator("#inspStepBadge").text_content(), "Row 25 / 233", "@item-01-007: Active step remains 25 after Planning stripe change")

        # Back to Planning, test 8/2 clean-ending warning, then back to 10/2 (@item-01-004)
        page.locator("#modeBtnPlanning").click()
        expect(page.locator("#viewPlanning")).to_be_visible()
        page.locator('.preset-btn[data-main="8"][data-stripe="2"]').click()
        page.locator("#cleanEndingBadges").filter(has_text="Ends on Stripe").wait_for()
        page.locator('.preset-btn[data-main="10"][data-stripe="2"]').click()
        page.locator("#cleanEndingBadges").filter(has_text="Ends on Main").wait_for()
        assert_true("4.2" in page.locator("#budgetCalibrationPill").text_content(), "@item-01-005: 4.2 m/g calibration disclosed")
        assert_true("22,124" in page.locator("#budgetTotalSummary").text_content(), "@item-01-005: 22,124 sts shown")

        # P8 (CRITICAL): Rapid 0ms back-to-back edits across Main, Stripe, and Trim inputs!
        # Must preserve focus while typing AND commit EVERY role cleanly without dropping/reverting earlier fields!
        page.evaluate("""() => {
          const setVal = (id, v) => {
            const el = document.getElementById(id);
            el.focus();
            el.value = v;
            el.dispatchEvent(new Event('input', { bubbles: true }));
          };
          setVal('onHandMain', '80');
          setVal('onHandStripe', '13.5');
          setVal('onHandTrim', '0');
        }""")
        # Verify focus stayed on onHandTrim
        active_id = page.evaluate("document.activeElement.id")
        assert_eq(active_id, "onHandTrim", "P8: Focus preserved on Trim input after 0ms rapid edits")
        # Wait briefly for serialized network queue to drain
        page.wait_for_timeout(300)

        assert_true("Pass" in page.locator("#statusMain").text_content(), "@item-01-006: Main 80g is Pass")
        assert_true("Tight" in page.locator("#statusStripe").text_content(), "@item-01-006: Stripe 13.5g is Tight")
        assert_true("Short" in page.locator("#statusTrim").text_content(), "@item-01-006: Trim 0g is Short")
        assert_true("5.3" in page.locator("#statusTrim").text_content(), "@item-01-006: Trim 0g short by 5.3 g")
        assert_eq(page.locator("#covPctTrim").text_content(), "0%", "@item-01-006: Trim 0g has 0% coverage")

        # Reload page and confirm ALL 3 rapid 0ms edits survived on server! (P8 + @item-01-011)
        page.reload(wait_until="networkidle")
        assert_eq(page.locator("#onHandMain").input_value(), "80", "P8: Main 80 persisted after 0ms rapid edit")
        assert_eq(page.locator("#onHandStripe").input_value(), "13.5", "P8: Stripe 13.5 persisted after 0ms rapid edit")
        assert_eq(page.locator("#onHandTrim").input_value(), "0", "P8: Trim 0 persisted after 0ms rapid edit")

        # Multi-digit typing focus check
        trim_in = page.locator("#onHandTrim")
        trim_in.click()
        trim_in.fill("")
        trim_in.type("10")
        assert_eq(page.evaluate("document.activeElement.id"), "onHandTrim", "@item-01-006: Multi-digit typing retains focus")
        page.wait_for_timeout(200)
        assert_true("Pass" in page.locator("#statusTrim").text_content(), "@item-01-006: Trim 10g is Pass")

        # ------------------------------------------------------------------
        # 5. Slice 02 — Stash Inventory, Filter, Search, Add, Identify (@item-02-001, @item-02-002, P1)
        # ------------------------------------------------------------------
        page.locator("#modeBtnStash").click()
        expect(page.locator("#viewStash")).to_be_visible()
        expect(page.locator("#lockToggleWrap")).to_be_hidden()

        assert_eq(page.locator("#statEntries").text_content(), "36", "@item-02-001: 36 entries")
        assert_eq(page.locator("#statSkeins").text_content(), "39", "@item-02-001: 39 skeins")
        assert_eq(page.locator("#statConfirmed").text_content(), "5", "@item-02-001: 5 confirmed")
        assert_eq(page.locator("#statPartial").text_content(), "2", "@item-02-001: 2 partial")
        assert_eq(page.locator("#statObscured").text_content(), "5", "@item-02-001: 5 obscured")
        assert_eq(page.locator("#statUnlabeled").text_content(), "24", "@item-02-001: 24 unlabeled")

        # Filter obscured -> exact 5 (YRN-12, YRN-19, YRN-24, YRN-29, YRN-31)
        page.locator('.filter-pill[data-filter="obscured"]').click()
        obscured_ids = page.locator(".stash-card .stash-id").all_text_contents()
        assert_eq(obscured_ids, ["YRN-12", "YRN-19", "YRN-24", "YRN-29", "YRN-31"], "@item-02-001: Exact 5 obscured IDs")

        # Clear filter and search "Sunday" -> YRN-04 & YRN-05
        page.locator('.filter-pill[data-filter="all"]').click()
        page.locator("#stashSearchInput").fill("Sunday")
        sunday_ids = page.locator(".stash-card .stash-id").all_text_contents()
        assert_true("YRN-04" in sunday_ids and "YRN-05" in sunday_ids, f"@item-02-001: Sunday search includes YRN-04 & YRN-05, got {sunday_ids}")
        page.locator("#stashSearchInput").fill("")

        # @item-02-002: Add unlabeled yarn YRN-37
        page.locator("#addColor").fill("Oatmeal heather")
        page.locator("#addTexture").fill("Smooth / Fingering")
        page.locator("#addLocation").fill("Basket - Sofa")
        page.locator("#addQuantity").fill("2")
        page.locator('#addYarnForm button[type="submit"]').click()
        page.locator("#statEntries").filter(has_text="37").wait_for()
        assert_eq(page.locator("#statSkeins").text_content(), "41", "@item-02-002: 41 skeins after adding YRN-37")

        # Identify obscured YRN-12 via DROPS Karisma (Uni Colour) + 50g
        card_12 = page.locator('.stash-card[data-entry-id="YRN-12"]')
        card_12.locator(".btn-edit-entry").click()
        card_12.locator('select[name="referenceId"]').select_option("ref-drops-karisma")
        card_12.locator('input[name="knownGrams"]').fill("50")
        card_12.locator('button[type="submit"]').click()
        page.locator("#statConfirmed").filter(has_text="6").wait_for()
        assert_eq(page.locator("#statObscured").text_content(), "4", "@item-02-002: obscured drops to 4")
        card_12_txt = page.locator('.stash-card[data-entry-id="YRN-12"]').text_content()
        assert_true("2.00" in card_12_txt and "21 sts x 28 rows" in card_12_txt, "@item-02-002: YRN-12 shows 2.00 m/g and 21 sts x 28 rows")

        # Negative quantity rejected without corrupting stash
        page.locator("#addColor").fill("Bad Yarn")
        page.locator("#addTexture").fill("DK")
        page.locator("#addLocation").fill("Box")
        page.locator("#addQuantity").fill("-3")
        page.locator('#addYarnForm button[type="submit"]').click()
        page.locator("#addYarnFeedback.err").wait_for()
        assert_eq(page.locator("#statEntries").text_content(), "37", "@item-02-002: Negative qty rejected without mutating stash")

        # Reload verifies YRN-37 and confirmed YRN-12 persisted
        page.reload(wait_until="networkidle")
        assert_eq(page.locator("#statEntries").text_content(), "37", "@item-02-002: 37 entries persisted after reload")
        assert_eq(page.locator("#statConfirmed").text_content(), "6", "@item-02-002: 6 confirmed persisted after reload")

        # ------------------------------------------------------------------
        # 6. Slice 02 — Planning Role Linking (@item-02-003, @item-02-004)
        # ------------------------------------------------------------------
        page.locator("#modeBtnPlanning").click()
        expect(page.locator("#viewPlanning")).to_be_visible()

        # Link YRN-05 to Stripe -> 4.70 m/g, 50 g available, Gauge match
        page.locator("#linkStripe").select_option("YRN-05")
        page.locator("#mpgStripe").filter(has_text="4.70").wait_for()
        assert_eq(page.locator("#onHandStripe").input_value(), "50", "@item-02-003: YRN-05 supplies 50 g available")
        assert_true("Gauge match" in page.locator("#linkInfoStripe").text_content(), "@item-02-003: YRN-05 reports Gauge match")

        # Link YRN-02 to Trim -> 2.00 m/g, Gauge mismatch
        page.locator("#linkTrim").select_option("YRN-02")
        page.locator("#mpgTrim").filter(has_text="2.00").wait_for()
        assert_true("Gauge mismatch" in page.locator("#linkInfoTrim").text_content(), "@item-02-003: YRN-02 surfaces Gauge mismatch warning")
        assert_true("21 sts" in page.locator("#linkInfoTrim").text_content(), "@item-02-003: compares 21 sts against 28 sts")

        # Link YRN-16 (unlabeled/unweighed) to Main -> unverified warning + 4.2 m/g fallback + manual editable
        page.locator("#linkMain").select_option("YRN-16")
        page.locator("#linkInfoMain").filter(has_text="unverified").wait_for()
        assert_true("4.2" in page.locator("#mpgMain").text_content(), "@item-02-004: 4.2 m/g fallback active")
        page.locator("#onHandMain").click()
        page.locator("#onHandMain").fill("75")
        assert_eq(page.evaluate("document.activeElement.id"), "onHandMain", "@item-02-004: Manual gram editing keeps focus while linked to YRN-16")
        page.wait_for_timeout(200)

        # Unlink YRN-16 from Main
        page.locator("#unlinkMain").click()
        expect(page.locator("#linkInfoMain")).to_be_hidden()
        expect(page.locator("#linkMain")).to_have_value("")

        # ------------------------------------------------------------------
        # 7. Slice 02 — Backup Export, Restore, & Corruption Refusal (@item-02-005, @item-02-006)
        # ------------------------------------------------------------------
        # Prepare state: step 18, 8/2 stripes, YRN-05 linked to Stripe, YRN-37 present
        page.locator('.preset-btn[data-main="8"][data-stripe="2"]').click()
        page.locator("#outMainRows").filter(has_text="8").wait_for()
        page.locator("#modeBtnActive").click()
        expect(page.locator("#viewActive")).to_be_visible()
        page.locator("#rowScrubber").fill("18")
        page.locator("#rowScrubber").dispatch_event("change")
        page.locator("#inspStepBadge").filter(has_text="Row 18 / 233").wait_for()
        page.locator("#modeBtnStash").click()
        expect(page.locator("#viewStash")).to_be_visible()

        # Export snapshot file via UI
        with page.expect_download() as dl_info:
            page.locator("#btnExportBackup").click()
        download = dl_info.value
        snap_path = os.path.join(tempfile.gettempdir(), "neuloa-e2e-export.json")
        download.save_as(snap_path)

        # Mutate state after export
        page.locator("#modeBtnActive").click()
        expect(page.locator("#viewActive")).to_be_visible()
        page.locator("#rowScrubber").fill("90")
        page.locator("#rowScrubber").dispatch_event("change")
        page.locator("#inspStepBadge").filter(has_text="Row 90 / 233").wait_for()
        page.locator("#modeBtnPlanning").click()
        expect(page.locator("#viewPlanning")).to_be_visible()
        page.locator('.preset-btn[data-main="10"][data-stripe="2"]').click()
        page.locator("#outMainRows").filter(has_text="10").wait_for()
        page.locator("#unlinkStripe").click()
        expect(page.locator("#linkStripe")).to_have_value("")
        page.locator("#modeBtnStash").click()
        expect(page.locator("#viewStash")).to_be_visible()

        # Import previously exported snapshot
        page.locator("#inputImportBackup").set_input_files(snap_path)
        page.locator("#backupFeedback.ok").wait_for()

        # Reload and verify imported state persisted (@item-02-005)
        page.reload(wait_until="networkidle")
        assert_eq(page.locator("#statEntries").text_content(), "37", "@item-02-005: YRN-37 restored and persisted")
        page.locator("#modeBtnPlanning").click()
        expect(page.locator("#viewPlanning")).to_be_visible()
        assert_eq(page.locator("#outMainRows").text_content(), "8", "@item-02-005: 8/2 stripe ratio restored")
        assert_eq(page.locator("#linkStripe").input_value(), "YRN-05", "@item-02-005: YRN-05 link restored")
        page.locator("#modeBtnActive").click()
        expect(page.locator("#viewActive")).to_be_visible()
        assert_eq(page.locator("#inspStepBadge").text_content(), "Row 18 / 233", "@item-02-005: Step 18 restored")

        # @item-02-006: Step 12 with touch lock engaged -> switch to Stash -> corrupted import refused -> back to Active still locked at 12
        page.locator("#rowScrubber").fill("12")
        page.locator("#rowScrubber").dispatch_event("change")
        page.locator("#inspStepBadge").filter(has_text="Row 12 / 233").wait_for()
        lock_btn.click()
        expect(lock_btn).to_have_attribute("aria-checked", "true")

        page.locator("#modeBtnStash").click()
        expect(page.locator("#viewStash")).to_be_visible()
        expect(page.locator("#lockToggleWrap")).to_be_hidden()
        bad_path = os.path.join(tempfile.gettempdir(), "neuloa-e2e-corrupt.json")
        with open(bad_path, "w", encoding="utf-8") as f:
            f.write("{corrupted-json-data!!!")
        page.locator("#inputImportBackup").set_input_files(bad_path)
        page.locator("#backupFeedback.err").wait_for()
        assert_eq(page.locator("#statEntries").text_content(), "37", "@item-02-006: Stash intact after corrupted import")

        page.locator("#modeBtnActive").click()
        expect(page.locator("#viewActive")).to_be_visible()
        expect(lock_btn).to_be_visible()
        expect(lock_btn).to_have_attribute("aria-checked", "true")
        assert_eq(page.locator("#inspStepBadge").text_content(), "Row 12 / 233", "@item-02-006: Step 12 intact")

        # ------------------------------------------------------------------
        # 8. P6: Mobile 390x844 viewport — zero horizontal overflow, visible 6m (68 cl), NBSP units
        # ------------------------------------------------------------------
        page.set_viewport_size({"width": 390, "height": 844})
        for mode_btn_id in ["#modeBtnActive", "#modeBtnPlanning", "#modeBtnStash"]:
            page.locator(mode_btn_id).click()
            page.wait_for_timeout(120)
            badge = page.locator("#patternBadge")
            assert_true(badge.is_visible(), f"P6: Pattern badge 6m (68 cl) visible on mobile in {mode_btn_id}")
            assert_true("6m" in badge.text_content() and "68" in badge.text_content(), "P6: Pattern badge text correct")
            overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
            assert_true(not overflow, f"P6: Zero horizontal overflow on 390x844 mobile in {mode_btn_id}")

        # Verify non-breaking space in Planning Mode numeric+unit metrics (P6)
        page.locator("#modeBtnPlanning").click()
        expect(page.locator("#viewPlanning")).to_be_visible()
        metrics_txt = page.locator("#metricsStripe").text_content()
        assert_true("\u00a0g" in metrics_txt and "\u00a0m" in metrics_txt, f"P6: Non-breaking unit pairs present: {metrics_txt!r}")

        browser.close()

    unexpected_console_errors = [
        m for m in console_errors
        if "status of 400 (Bad Request)" not in m
    ]
    assert_eq(unexpected_console_errors, [], f"Zero unexpected console errors: {unexpected_console_errors}")
    assert_eq(page_errors, [], f"Zero page errors: {page_errors}")
    assert_eq(failed_requests, [], f"Zero failed static/asset requests: {failed_requests}")
    assert_eq(external_requests, [], f"Zero external CDN requests: {external_requests}")
    print("E2E Playwright PASSED: all 18 items + P1-P8 verified in headless Chromium (desktop 1280x800 + mobile 390x844)")


if __name__ == "__main__":
    run()
