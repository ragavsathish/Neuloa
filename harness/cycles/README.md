# harness/cycles/

Stores per-cycle scoring artifacts (`harness/cycles/<CC>/checklist.json`, `scores.json`,
and `score-receipt.json`).

This directory is listed in `FENCED_PATHS` in `harness/config.sh` and is physically
deleted by `harness/fence.sh` when preparing a clean room so a fresh builder cannot read
prior cycle scores. Keeping this `README.md` tracked ensures `harness/cycles/` exists in
git before Cycle 01 is filed.
