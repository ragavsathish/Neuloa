# raw/ — Immutable Source Evidence

`raw/` holds original, unedited domain evidence for Neuloa. It is **append-only and immutable**: agents and editors never modify existing evidence files, only add new dated captures and cite them from `docs/wiki/`.

Per `docs/wow/invariants.md` (INV-1), every behavioural rule in the app must trace to a page in `docs/wiki/`, and every page in `docs/wiki/` must footnote its source in `raw/`.

## Subdirectories

| path | what goes here |
|---|---|
| `raw/interviews/` | Verbatim dated interviews, workshops, and elicitation notes (`YYYY-MM-DD-<slug>.md`) with `SHA256SUMS` |
| `raw/ux-goldens/` | Visual references, sketches, wireframes, and desktop/mobile goldens grounding Event Modeling and `affordances.yaml` |
| `raw/sources/` | Attributed external references (articles, standards, existing domain documents, talks, or provenance records) |
| `raw/qda/` | Qualitative Data Analysis exports (REFI-QDA `.qdpx` / `.qdc`) and their `SHA256SUMS` when running dual-coder discovery synthesis |

## Integrity

After adding a capture to any subdirectory, update or generate its checksum manifest:

```sh
(cd raw/interviews && shasum -a 256 *.md > SHA256SUMS)
```

Verify integrity at any time with `shasum -a 256 -c SHA256SUMS`.
