# AT Car NoVA & Motor Tax (`at-nova-car`)

Offline bilingual (`de` / `en`) calculator for Austrian passenger car registration tax (**NoVA — Normverbrauchsabgabe**, NoVAG 1991) and monthly motor insurance tax (**motorbezogene Versicherungssteuer**, VersStG 1953) covering **2025 & 2026** rules (including pure BEVs, CO₂ malus above 155 g/km, €350 deduction, EU used-import proportional ratio, and pre-10/2020 legacy kW-only mode).

- **Region**: Austria (`AT`, `(A)`-class statutory tool)
- **Privacy**: 100% local in-browser calculation in integer euro cents, zero server uploads, zero external CDNs.
- **Features**: One-click Austrian vehicle presets, Net / Gross (incl. 20% VAT) toggle, side-by-side Car A vs. Car B comparison (including 5-year tax delta), `#fragment` share link, A4 print sheet, and standalone offline HTML download.

## Disclaimer

For local estimation and reference only — not formal legal or tax advice. Verify official rates with **BMF Österreich** (`NoVAG 1991`, `VersStG 1953`).

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under `/at-nova-car/` without URL parameters, fragments, or user input. Local previews, offline launches, and downloaded HTML files skip counting.

## Development & Verification

Use Node.js 22+ and Git from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node ../webapp-kit/tools/stability-lint.mjs . --strict
node ../webapp-kit/tools/stability-smoke.mjs .
node tools/preview.mjs
```

All 18 localized public directory titles are stored in `tools/directory-names.json`.

## Author and license

Written under the pen name **TaiOne** (sounds like Taiwan).

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
