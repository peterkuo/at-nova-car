# HANDOFF — at-nova-car

- **Status**: `RELEASED_AND_PUSHED` (`v003` pushed to `origin/main` at `https://github.com/peterkuo/at-nova-car`)
- **Updated**: `2026-12-31`
- **Shell**: `calculator-kit v1.2` / locked `v1.1.0-shell` (`SHELL_VERIFIED: true`)
- **Law Spec**: [docs/LAW-SPEC.md](LAW-SPEC.md) — `R0-VERIFIED` (`check-law-spec.mjs --require-r0-verified` PASS)
- **Test Profile**: [tools/test-profile.json](../tools/test-profile.json) (`R219 confirmed v003`)
- **Hard Gates**: All 8/8 gates PASS via `run-all-gates.mjs at-nova-car` (34 independent hand-calculated Oracles, 6 R230 probes, `stability-lint` 0 errors / 0 warnings, 5/5 CDP screenshots `validMetrics: true, overflow: false`)
- **Independent Jury 2.2 Audit**: **PASS — 98 / 100 (0 P0 / 0 P1 / 1 P2)** (Round 1)

## T1-URGENT #5 Remediation Summary (`v003`)
- **Statutory Fix**: Replaced legacy hardcoded `YEAR_RULES[2026].novaThresholdCo2 = 91` with statutory 2026 BMF NoVAG 1991 CO₂ deduction of **`94 g/km`** (divisor 5, half-up integer rounding, 80% max rate cap, `-€350` fixed deduction, `+€80/g` malus strictly above `155 g/km`, `0%` BEV exemption at `0 g/km`, and 20% VAT on net price only).
- **Architecture Upgrade**: Migrated to single-source-of-truth `calculator-kit v1.2` (`tools/calculator-kit/descriptor.json` -> compiled `calc.js` + `calc-descriptor.js`) on locked `v1.1.0-shell` (`de` / `en` / `zh-TW`, 44px mobile tap targets, standalone SHA-256 CSP `offline.html`).
- **Verification**: All 5 LAW-SPEC spot checks and all 34 independent hand-calculated Oracles match 100% across both `computeAtNovaCar` and native `CalculatorKit` engine.
