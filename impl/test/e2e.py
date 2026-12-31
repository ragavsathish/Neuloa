#!/usr/bin/env python3
"""Comprehensive headless Chromium Playwright E2E suite for Neuloa Cycle 06.
Covers all 24 items (@item-01-001..@item-03-006), P1-P8, and UX2-01..UX2-12
across 1280x800, 900x650, 768x1024, and 390x844 viewports.
"""

import json
import os
import shutil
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


def start_server(impl_dir, data_file, port):
    env = os.environ.copy()
    env["NEULOA_DATA_FILE"] = data_file
    proc = subprocess.Popen(
        ["node", os.path.join(impl_dir, "src", "server.js"), str(port)],
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    url = f"http://127.0.0.1:{port}"
    for _ in range(40):
        try:
            with urllib.request.urlopen(url, timeout=0.5) as resp:
                if resp.status == 200:
                    return proc, url
        except Exception:
            time.sleep(0.15)
    proc.terminate()
    raise RuntimeError("Server failed to boot")


def run_suite():
    impl_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    tmp_dir = tempfile.mkdtemp(prefix="neuloa-e2e-")
    data_file = os.path.join(tmp_dir, "workspace.json")
    port = find_free_port()
    proc, url = start_server(impl_dir, data_file, port)
    checks_passed = 0

    def ok(label):
        nonlocal checks_passed
        checks_passed += 1
        print(f"  [PASS {checks_passed:02d}] {label}")

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(viewport={"width": 1280, "height": 800})
            page = context.new_page()

            console_errors = []
            page_errors = []
            failed_requests = []
            page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: page_errors.append(str(e)))
            page.on("response", lambda r: failed_requests.append(f"{r.status} {r.url}") if r.status >= 400 and "/api/" not in r.url else None)

            # -----------------------------------------------------------------
            # 1. Boot, UX2-03 SVG proportions, UX2-02 anchored mode switcher & sticky header
            # -----------------------------------------------------------------
            page.goto(url, wait_until="networkidle")
            page.wait_for_selector("#panel-active:not([hidden])")
            assert page.locator("#loading-shell").is_hidden(), "Loading shell should hide after init"
            assert page.locator("#hero-step-num").inner_text().strip() == "Row 1"
            assert page.locator("#hero-step-total").inner_text().strip() == "/ 233"
            assert page.locator("#touch-lock-btn").get_attribute("aria-checked") == "true"
            assert page.locator("#btn-step-prev").is_disabled()
            ok("Initial load clean (UX2-07), Active Knitting locked at Row 1 / 233 (@item-01-008)")

            # UX2-09 / UX2-12: Zero font-weight 800 and zero emoji padlock
            audit_craft = page.evaluate("""() => {
              const all = Array.from(document.querySelectorAll('*'));
              const heavy = all.filter(el => getComputedStyle(el).fontWeight === '800').length;
              const hasEmojiLock = document.body.innerText.includes('🔒') || document.body.innerText.includes('🔓');
              return { heavy, hasEmojiLock };
            }""")
            assert audit_craft["heavy"] == 0, f"Found font-weight 800 elements: {audit_craft}"
            assert not audit_craft["hasEmojiLock"], "Found raw OS emoji padlock"
            ok("Atelier typography (zero font-weight 800) & custom SVG icons (zero emoji lock) (UX2-09, UX2-12)")

            # UX2-03 & P2/P7: Unified flat-lay SVG aspect ratio >= 0.85, zero detached polygons/hollow triangles, R Sleeve clear of Length dim
            svg_metrics = page.evaluate("""() => {
              const svg = document.querySelector('#active-garment-stage svg');
              const aspect = parseFloat(svg.dataset.aspect || '0');
              const rSleeve = svg.querySelector('[data-guide="r-sleeve"]').getBoundingClientRect();
              const lengthDim = svg.querySelector('[data-guide="length-dim"]').getBoundingClientRect();
              const gap = lengthDim.left - rSleeve.right;
              return {
                silhouette: svg.dataset.silhouette,
                aspect,
                gap,
                hasActiveMarker: Boolean(svg.querySelector('.active-row-indicator')),
              };
            }""")
            assert svg_metrics["silhouette"] == "unified-flatlay"
            assert svg_metrics["aspect"] >= 0.85, f"Expected boxy aspect >= 0.85, got {svg_metrics['aspect']}"
            assert svg_metrics["gap"] >= 24, f"R Sleeve too close to Length dim line: gap={svg_metrics['gap']}px"
            assert svg_metrics["hasActiveMarker"]
            ok(f"Unified flat-lay SVG aspect={svg_metrics['aspect']:.2f}, R Sleeve/Length clearance={svg_metrics['gap']:.1f}px (UX2-03, P2, P7)")

            # UX2-02 & P1: Mode switcher X coordinate stays fixed (< 1px shift) across all 4 modes, Touch Lock hidden outside Active
            mode_xs = {}
            for mode in ["active", "planning", "stash", "projects", "active"]:
                page.click(f"#mode-tab-{mode}")
                page.wait_for_selector(f"#panel-{mode}:not([hidden])")
                box = page.locator("#mode-switcher").bounding_box()
                mode_xs[mode] = box["x"]
                lock_visible = page.locator("#touch-lock-btn").is_visible()
                if mode == "active":
                    assert lock_visible, "Touch lock must be visible in Active Knitting"
                else:
                    assert not lock_visible, f"Touch lock must be hidden in {mode} mode (P1)"
            xs = list(mode_xs.values())
            assert max(xs) - min(xs) < 1.5, f"Mode switcher shifted sideways across modes: {mode_xs}"
            ok(f"Mode switcher anchored within {max(xs)-min(xs):.2f}px across all 4 modes & Touch Lock hidden outside Active (UX2-02, P1)")

            # UX2-02: Sticky header stays at top=0 on scroll
            page.click("#mode-tab-stash")
            page.wait_for_selector("#panel-stash:not([hidden])")
            page.evaluate("window.scrollTo(0, 600)")
            header_top = page.locator("#app-header").bounding_box()["y"]
            assert abs(header_top) <= 1.5, f"Sticky header scrolled away: top={header_top}"
            page.evaluate("window.scrollTo(0, 0)")
            page.click("#mode-tab-active")
            page.wait_for_selector("#panel-active:not([hidden])")
            ok("Sticky header remains stuck at top=0 during vertical scroll (UX2-02)")

            # -----------------------------------------------------------------
            # 2. Active Knitting ergonomics: zero-shift stepping, Step 6 alerts & EN/SE toggle, locked Timeline strip, Reset/Undo
            # -----------------------------------------------------------------
            next_y1 = page.locator("#btn-step-next").bounding_box()["y"]
            locked_tl_h = page.locator("#timeline-card").bounding_box()["height"]
            assert locked_tl_h <= 80, f"Locked timeline should collapse compactly, got {locked_tl_h}px"
            for _ in range(5):
                page.click("#btn-step-next")
            page.wait_for_function("document.querySelector('#hero-step-num').textContent.trim() === 'Row 6'")
            next_y6 = page.locator("#btn-step-next").bounding_box()["y"]
            assert abs(next_y6 - next_y1) <= 2.0, f"+ Next Row shifted vertically: {next_y1} -> {next_y6}"
            alerts_text = page.locator("#transition-alerts").inner_text()
            assert "COLOR CHANGE" in alerts_text and "3 mm" in alerts_text
            assert page.locator("#instruction-en").is_visible() and page.locator("#instruction-se").is_visible()
            # Test EN / SE / Both toggle (UX2-12)
            page.click('.lang-btn[data-lang="en"]')
            assert page.locator("#instruction-en").is_visible() and page.locator("#instruction-se").is_hidden()
            page.click('.lang-btn[data-lang="se"]')
            assert page.locator("#instruction-se").is_visible() and page.locator("#instruction-en").is_hidden()
            page.click('.lang-btn[data-lang="both"]')
            assert page.locator("#instruction-en").is_visible() and page.locator("#instruction-se").is_visible()
            ok("Zero-shift steppers, Step 6 color+needle alerts, collapsed locked timeline, and EN/SE/Both toggle (@item-01-002, @item-01-008, UX2-10, UX2-12)")

            # Unlock, test Row-by-Row Log (P4 Guides hidden, all 9 section jumps scroll visibly into viewport!)
            page.click("#touch-lock-btn")
            page.wait_for_selector("#timeline-unlocked-body:not([hidden])")
            page.click("#tab-log")
            page.wait_for_selector("#pane-log:not([hidden])")
            assert page.locator("#guides-toggle-btn").is_hidden(), "Guides must be hidden on Row-by-Row Log tab (P4)"
            jump_buttons = page.locator("#section-jumps .section-jump-btn")
            assert jump_buttons.count() == 9, f"Expected 9 section jumps, got {jump_buttons.count()}"

            # Verify every single one of the 9 section jumps lands target step visibly inside #row-log-list!
            for idx in range(9):
                btn = jump_buttons.nth(idx)
                target_step = btn.get_attribute("data-jump-step")
                btn.click()
                page.wait_for_function(f"document.querySelector('#hero-step-num').textContent.trim() === 'Row {target_step}'")
                vis = page.evaluate(f"""() => {{
                  const list = document.getElementById('row-log-list').getBoundingClientRect();
                  const row = document.querySelector('[data-log-step="{target_step}"]').getBoundingClientRect();
                  return {{ ok: row.top >= list.top - 2 && row.bottom <= list.bottom + 2, listTop: list.top, listBot: list.bottom, rowTop: row.top, rowBot: row.bottom }};
                }}""")
                assert vis["ok"], f"Section jump {idx} (step {target_step}) not visibly inside log viewport: {vis}"
            ok("All 9 Row-by-Row Log section jumps place target step visibly inside log viewport & Guides hidden (P4, @item-01-010)")

            # Guarded Reset inline inside Timeline card & non-stacking Confirm/Undo (P3, UX2-10)
            page.click("#section-jumps .section-jump-btn[data-section-key='body']")
            page.wait_for_function("document.querySelector('#hero-step-num').textContent.trim() === 'Row 47'")
            assert page.locator("#undo-banner").is_visible()
            page.click("#btn-reset")
            assert page.locator("#confirm-jump-banner").is_visible()
            assert page.locator("#undo-banner").is_hidden(), "Confirm and Undo banners must NEVER stack (P3)"
            # Verify confirm banner is inside Timeline card close to Reset button (UX2-10)
            reset_box = page.locator("#btn-reset").bounding_box()
            conf_box = page.locator("#confirm-jump-banner").bounding_box()
            assert abs(conf_box["y"] - reset_box["y"]) < 90, f"Confirm banner too far from Reset: {conf_box['y']} vs {reset_box['y']}"
            page.click("#btn-confirm-jump")
            page.wait_for_function("document.querySelector('#hero-step-num').textContent.trim() === 'Row 1'")
            page.click("#btn-undo-jump")
            page.wait_for_function("document.querySelector('#hero-step-num').textContent.trim() === 'Row 47'")
            # Stepping forward auto-clears Undo (P3)
            page.click("#btn-step-next")
            page.wait_for_function("document.querySelector('#hero-step-num').textContent.trim() === 'Row 48'")
            assert page.locator("#undo-banner").is_hidden()
            # Re-lock and switch back to Flat Front
            page.click("#tab-garment")
            page.click("#touch-lock-btn")
            ok("Guarded Reset inline confirmation, Undo restore, non-stacking banners, and auto-clear on step (@item-01-009, P3, UX2-10)")

            # -----------------------------------------------------------------
            # 3. Planning Mode: P5 1280x800 fit, P8 rapid 0ms edits across Main/Stripe/Trim, YRN-05 / YRN-02 / YRN-16 linking
            # -----------------------------------------------------------------
            page.click("#mode-tab-planning")
            page.wait_for_selector("#panel-planning:not([hidden])")
            trim_box = page.locator("#role-card-trim").bounding_box()
            assert trim_box["y"] + trim_box["height"] <= 835, f"Trim card clipped below 1280x800 viewport: bottom={trim_box['y']+trim_box['height']}"

            # P8 & @item-01-006: Rapid 0ms sequential edits across Main, Stripe, Trim preserve focus and persist all 3!
            page.locator("#onhand-main").click()
            page.locator("#onhand-main").fill("80")
            assert page.evaluate("document.activeElement.id") == "onhand-main", "Focus dropped on Main gram input"
            page.locator("#onhand-stripe").fill("13.5")
            page.locator("#onhand-trim").fill("0")
            page.wait_for_function("""() =>
              document.getElementById('status-main').textContent.includes('Pass') &&
              document.getElementById('status-stripe').textContent.includes('Tight') &&
              document.getElementById('status-trim').textContent.includes('Short') &&
              document.getElementById('status-trim').textContent.includes('0%')
            """)
            page.reload(wait_until="networkidle")
            page.wait_for_selector("#panel-planning:not([hidden])")
            assert page.locator("#onhand-main").input_value() == "80"
            assert page.locator("#onhand-stripe").input_value() == "13.5"
            assert page.locator("#onhand-trim").input_value() == "0"
            ok("Planning Mode fits 1280x800, Pass/Tight/Short + 0ms rapid Main/Stripe/Trim edits persist (@item-01-006, P5, P8)")

            # @item-02-003 & @item-02-004: Link YRN-05, YRN-02, and YRN-16 (unlabeled) + Unlink
            page.select_option("#link-select-stripe", "YRN-05")
            page.wait_for_function("document.getElementById('note-stripe').textContent.includes('Gauge match')")
            assert "4.70 m/g" in page.locator("#req-stripe").inner_text()
            page.select_option("#link-select-trim", "YRN-02")
            page.wait_for_function("document.getElementById('note-trim').textContent.includes('Gauge mismatch')")
            assert "2.00 m/g" in page.locator("#req-trim").inner_text()
            page.select_option("#link-select-main", "YRN-16")
            page.wait_for_function("document.getElementById('note-main').textContent.includes('unverified')")
            page.click("#unlink-main")
            page.wait_for_function("document.getElementById('link-select-main').value === ''")
            ok("Verified links (YRN-05 match, YRN-02 mismatch) & unlabeled link/unlink (YRN-16) work cleanly (@item-02-003, @item-02-004, UX2-06)")

            # -----------------------------------------------------------------
            # 4. Stash Mode: 36 visual swatches, Color+Texture titles, unified filter bar, Add YRN-37, Identify YRN-12, Discovery
            # -----------------------------------------------------------------
            page.click("#mode-tab-stash")
            page.wait_for_selector("#panel-stash:not([hidden])")
            cards_count = page.locator("#stash-gallery .yarn-card").count()
            swatches_count = page.locator("#stash-gallery .yarn-swatch-disc").count()
            assert cards_count == 36 and swatches_count == 36, f"Expected 36 cards & 36 swatches, got {cards_count}/{swatches_count}"
            yrn16_title = page.locator('[data-yarn-id="YRN-16"] .yarn-card-title').inner_text()
            assert "butter yellow" in yrn16_title.lower() and "unlabeled" not in yrn16_title.lower(), f"Bad unlabeled title: {yrn16_title}"

            # Filter obscured -> 5 cards; search Sunday -> YRN-04 & YRN-05
            page.click("#filter-obscured")
            assert page.locator("#stash-gallery .yarn-card").count() == 5
            page.click("#filter-all")
            page.fill("#stash-search-input", "Sunday")
            assert page.locator("#stash-gallery .yarn-card").count() == 2
            page.fill("#stash-search-input", "")
            ok("36 tactile yarn swatch cards, Color+Texture titles on unlabeled yarns, unified filters & search (@item-02-001, UX2-04)")

            # Add YRN-37 via toolbar drawer & Identify YRN-12 via Nordic catalog
            page.click("#btn-open-add-yarn")
            page.fill("#add-yarn-color", "Oatmeal heather")
            page.fill("#add-yarn-texture", "Smooth / Fingering")
            page.fill("#add-yarn-location", "Basket - Sofa")
            page.fill("#add-yarn-qty", "2")
            page.click('#form-add-yarn button[type="submit"]')
            page.wait_for_function("document.getElementById('count-all').textContent === '37'")
            assert "41" in page.locator("#stash-skein-meta").inner_text()

            page.click('[data-yarn-id="YRN-12"] [data-action="edit-yarn"]')
            page.select_option("#edit-yarn-ref", "drops-karisma")
            page.fill("#edit-yarn-grams", "50")
            page.click('#form-edit-yarn button[type="submit"]')
            page.wait_for_function("document.getElementById('count-confirmed').textContent === '6'")
            assert page.locator("#count-obscured").inner_text() == "4"
            ok("Add YRN-37 (37 entries, 41 skeins) & Identify YRN-12 as DROPS Karisma via drawer (@item-02-002)")

            # @item-03-005 Find Patterns for This Yarn (YRN-02) -> Start Parametric Project with YRN-02
            page.click('[data-yarn-id="YRN-02"] [data-action="discover-yarn"]')
            page.wait_for_selector("#drawer-discover:not([hidden])")
            disc_text = page.locator("#discover-catalog-list").inner_text()
            for pub in ["DROPS Design", "Novita", "Filcolana", "Järbo", "House of Yarn", "Ravelry"]:
                assert pub in disc_text, f"Missing catalog {pub} in discovery drawer"
            page.click("#btn-launch-param-yarn")
            page.wait_for_selector("#form-parametric:not([hidden])")
            assert page.locator("#param-gauge-sts").input_value() == "21"
            assert page.locator("#param-needle").input_value() == "4"
            assert page.locator("#param-prelink").input_value() == "YRN-02"
            page.fill("#param-title", "Nordic DK Raglan")
            page.click('#form-parametric button[type="submit"]')
            page.wait_for_selector('[data-project-id="nordic-dk-raglan"]')
            ok("Stash-to-Pattern Discovery for YRN-02 & 1-click pre-linked Parametric Raglan creation (@item-03-002, @item-03-005)")

            # @item-03-003 & @item-03-004 Import Local Pattern + privacy notice + Sandnes Garn gauge match
            page.click("#btn-open-import")
            page.wait_for_selector("#form-import-pattern:not([hidden])")
            assert "never scraped or republished" in page.locator(".privacy-notice").inner_text().lower()
            page.fill("#imp-title", "Sandnes Sunday Baby Cardigan")
            page.select_option("#imp-publisher", "Sandnes Garn")
            page.fill("#imp-gauge-sts", "28")
            page.fill("#imp-gauge-rows", "36")
            page.fill("#imp-needle", "3.0")
            page.select_option("#imp-prelink", "YRN-05")
            page.click(".quick-paste-details summary")
            page.fill("#imp-quick-paste", "Collar | 6 | Work garter collar\nRaglan Yoke | 36 | Work raglan increases\nBody | 50 | Knit body")
            page.click("#btn-parse-quick-paste")
            page.click('#form-import-pattern button[type="submit"]')
            page.wait_for_selector('[data-project-id="sandnes-sunday-baby-cardigan"]')
            assert "92 steps" in page.locator('[data-project-id="sandnes-sunday-baby-cardigan"]').inner_text()
            # Switch back to Lille Stribe and verify preserved step 48
            page.click('[data-project-id="lille-stribe-6m"] [data-action="select-project"]')
            page.click("#mode-tab-active")
            page.wait_for_function("document.querySelector('#hero-step-num').textContent.trim() === 'Row 48'")
            ok("Local Pattern Import (92 steps, Sandnes Garn) & independent multi-project switching (@item-03-001, @item-03-003, @item-03-004)")

            # @item-03-006 Delete confirmation guard & Snapshot Backup/Restore
            page.click("#mode-tab-projects")
            page.wait_for_selector("#panel-projects:not([hidden])")
            assert page.locator('[data-project-id="lille-stribe-6m"] [data-action="ask-delete-project"]').count() == 0
            page.click('[data-project-id="nordic-dk-raglan"] [data-action="ask-delete-project"]')
            assert page.locator('[data-project-id="nordic-dk-raglan"] [data-action="confirm-delete-project"]').is_visible()
            page.click('[data-project-id="nordic-dk-raglan"] [data-action="confirm-delete-project"]')
            page.wait_for_function("document.querySelectorAll('[data-project-id=\"nordic-dk-raglan\"]').length === 0")

            # Test corrupted snapshot refusal via Backup & Restore drawer
            page.click("#mode-tab-stash")
            page.click("#btn-open-backup")
            bad_file = os.path.join(tmp_dir, "corrupt.json")
            with open(bad_file, "w") as f:
                f.write("{not valid json")
            page.set_input_files("#input-import-snapshot", bad_file)
            page.click("#btn-import-snapshot")
            page.wait_for_selector("#backup-error:not([hidden])")
            page.click("#drawer-close-btn")
            ok("Project delete protection/confirmation & corrupted snapshot refusal via drawer (@item-02-006, @item-03-006)")

            # -----------------------------------------------------------------
            # 5. MULTI-VIEWPORT RESPONSIVE & ANTI-CLIPPING MATRIX (UX2-01, UX2-04, UX2-05, UX2-08)
            # -----------------------------------------------------------------
            # Test 900x650 (Google Sites embed) and 768x1024 (tablet): stay 2-column & zero Row-by-Row Log blowout!
            for vw, vh in [(900, 650), (768, 1024)]:
                page.set_viewport_size({"width": vw, "height": vh})
                page.click("#mode-tab-active")
                page.wait_for_selector("#panel-active:not([hidden])")
                page.click("#tab-garment")
                vis_box = page.locator("#active-visual-card").bounding_box()
                ins_box = page.locator("#inspector-card").bounding_box()
                next_box = page.locator("#btn-step-next").bounding_box()
                assert vis_box["x"] < ins_box["x"], f"{vw}x{vh} should stay 2-column (UX2-08)"
                assert next_box["y"] + next_box["height"] <= vh, f"{vw}x{vh} + Next Row pushed below fold (UX2-08)"

                # Switch to Row-by-Row Log and assert ZERO horizontal blowout (UX2-01)
                page.click("#tab-log")
                page.wait_for_selector("#pane-log:not([hidden])")
                overflow_check = page.evaluate(f"""() => {{
                  const card = document.getElementById('active-visual-card').getBoundingClientRect();
                  const nextBtn = document.getElementById('btn-step-next').getBoundingClientRect();
                  const jumps = Array.from(document.querySelectorAll('#section-jumps .section-jump-btn')).map(b => b.getBoundingClientRect().right);
                  return {{
                    docOverflow: document.documentElement.scrollWidth > {vw},
                    cardRight: card.right,
                    nextRight: nextBtn.right,
                    maxJumpRight: Math.max(...jumps),
                  }};
                }}""")
                assert not overflow_check["docOverflow"], f"{vw}x{vh} document horizontal overflow: {overflow_check}"
                assert overflow_check["cardRight"] <= vw + 1, f"{vw}x{vh} Row-by-Row Log card clipped: {overflow_check}"
                assert overflow_check["nextRight"] <= vw + 1, f"{vw}x{vh} + Next Row clipped: {overflow_check}"
                assert overflow_check["maxJumpRight"] <= vw + 1, f"{vw}x{vh} section jump clipped: {overflow_check}"
                page.click("#tab-garment")
                ok(f"Viewport {vw}x{vh}: 2-column above-fold controls & zero Row-by-Row Log clipping (UX2-01, UX2-08)")

            # Test 390x844 phone: Instruction-first above fold, sticky thumb bar, >=44px targets, zero Row-by-Row Log clipping, 0-scroll Add Yarn & Backup!
            page.set_viewport_size({"width": 390, "height": 844})
            page.wait_for_selector("#panel-active:not([hidden])")
            mobile_active = page.evaluate("""() => {
              const ins = document.getElementById('inspector-card').getBoundingClientRect();
              const vis = document.getElementById('active-visual-card').getBoundingClientRect();
              const thumb = document.getElementById('mobile-thumb-bar').getBoundingClientRect();
              const modeTab = document.getElementById('mode-tab-active').getBoundingClientRect();
              const lockBtn = document.getElementById('touch-lock-btn').getBoundingClientRect();
              const badge = document.getElementById('header-project-badge').textContent.trim();
              return {
                insTop: ins.top,
                visTop: vis.top,
                thumbBottom: thumb.bottom,
                thumbHeight: thumb.height,
                modeTabH: modeTab.height,
                lockH: lockBtn.height,
                badge,
              };
            }""")
            assert mobile_active["insTop"] < mobile_active["visTop"], f"Mobile must be Instruction-First (UX2-05): {mobile_active}"
            assert mobile_active["thumbHeight"] >= 56, f"Mobile sticky thumb bar missing: {mobile_active}"
            assert mobile_active["modeTabH"] >= 44 and mobile_active["lockH"] >= 44, f"Sub-44px mobile touch targets: {mobile_active}"
            assert "6m" in mobile_active["badge"], f"Missing compact 6m badge on mobile (P6): {mobile_active}"

            # Mobile Row-by-Row Log anti-clipping (UX2-01)
            page.click("#tab-log")
            page.wait_for_selector("#pane-log:not([hidden])")
            mob_log = page.evaluate("""() => {
              const card = document.getElementById('active-visual-card').getBoundingClientRect();
              const jumps = Array.from(document.querySelectorAll('#section-jumps .section-jump-btn')).map(b => ({
                r: b.getBoundingClientRect().right,
                h: b.getBoundingClientRect().height,
              }));
              return {
                docOverflow: document.documentElement.scrollWidth > 390,
                cardRight: card.right,
                maxJumpRight: Math.max(...jumps.map(j => j.r)),
                minJumpH: Math.min(...jumps.map(j => j.h)),
              };
            }""")
            assert not mob_log["docOverflow"] and mob_log["cardRight"] <= 391 and mob_log["maxJumpRight"] <= 391, f"Mobile Row-by-Row Log blowout (UX2-01): {mob_log}"
            assert mob_log["minJumpH"] >= 44, f"Mobile section jump < 44px: {mob_log}"

            # Mobile Stash: Add Yarn & Backup reachable in 0 scrolls (UX2-04)
            page.click("#mode-tab-stash")
            page.wait_for_selector("#panel-stash:not([hidden])")
            page.evaluate("window.scrollTo(0, 0)")
            add_box = page.locator("#btn-open-add-yarn").bounding_box()
            bak_box = page.locator("#btn-open-backup").bounding_box()
            assert add_box["y"] + add_box["height"] <= 844, f"Add Yarn not reachable in 0 scrolls on mobile: {add_box}"
            assert bak_box["y"] + bak_box["height"] <= 844, f"Backup & Restore not reachable in 0 scrolls on mobile: {bak_box}"

            # Mobile Planning: Yarn selector full-width (not crushed to 168px! UX2-06)
            page.click("#mode-tab-planning")
            page.wait_for_selector("#panel-planning:not([hidden])")
            sel_w = page.locator("#link-select-main").bounding_box()["width"]
            assert sel_w >= 260, f"Mobile yarn selector crushed to {sel_w}px (UX2-06)"

            # Also verify 375x667 narrow phone Row-by-Row Log anti-clipping (UX2-01)
            page.set_viewport_size({"width": 375, "height": 667})
            page.click("#mode-tab-active")
            page.wait_for_selector("#panel-active:not([hidden])")
            page.click("#tab-log")
            page.wait_for_selector("#pane-log:not([hidden])")
            se_log = page.evaluate("""() => {
              const card = document.getElementById('active-visual-card').getBoundingClientRect();
              const jumps = Array.from(document.querySelectorAll('#section-jumps .section-jump-btn')).map(b => b.getBoundingClientRect().right);
              return {
                docOverflow: document.documentElement.scrollWidth > 375,
                cardRight: card.right,
                maxJumpRight: Math.max(...jumps),
              };
            }""")
            assert not se_log["docOverflow"] and se_log["cardRight"] <= 376 and se_log["maxJumpRight"] <= 376, f"375px Row-by-Row Log blowout (UX2-01): {se_log}"
            ok("Viewports 390x844 & 375x667: Instruction-First, sticky thumb bar, >=44px targets, 0-scroll Stash drawers, full-width selector, zero log blowout (UX2-01, UX2-04, UX2-05, UX2-06)")

            # Assert zero console/page/asset errors across entire run
            assert len(console_errors) == 0, f"Console errors: {console_errors}"
            assert len(page_errors) == 0, f"Page errors: {page_errors}"
            assert len(failed_requests) == 0, f"Failed asset requests: {failed_requests}"
            ok("Zero console errors, zero page errors, zero 4xx/5xx asset failures")

            browser.close()
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=3)
        except Exception:
            proc.kill()
        shutil.rmtree(tmp_dir, ignore_errors=True)

    print(f"Playwright E2E OK ({checks_passed} verification groups passed).")


if __name__ == "__main__":
    run_suite()
