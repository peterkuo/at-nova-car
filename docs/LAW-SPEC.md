# LAW-SPEC: Austria 2026 Normverbrauchsabgabe (NoVA — Car Registration Tax) (`at-nova-car`)

## 1. Metadata & Effective Window
- **App Slug**: `at-nova-car`
- **Jurisdiction**: Austria (AT — Bundesministerium für Finanzen / BMF)
- **Statute / Scheme**: NoVAG 1991 (2026 Parameters — CO2 Deduction 94 g/km, Divisor 5, Max Rate 80%, -€350 Fixed Deduction, +€80/g Malus Over 155 g/km, & BEV 0% Exemption)
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-01`
- **Currency & Rounding**: EUR (€); rate rounded half-up to nearest integer %, amounts to 2 decimal places (`r2`).
- **R0 Status**: `DRAFT`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Bundesministerium für Finanzen (BMF Österreich) | Normverbrauchsabgabe (NoVA) 2026 — Formel (CO2 - 94) / 5, Höchststeuersatz 80 %, Abzug €350, Malus €80/g ab 155 g/km | https://www.bmf.gv.at/themen/steuern/kraftfahrzeuge/Normverbrauchsabgabe-Uebersicht.html |
| S2 | Wirtschaftskammer Österreich (WKO) | NoVA-Berechnung 2026 (PKW Klasse M1 & Elektroauto-Befreiung) | https://www.wko.at/steuern/normverbrauchsabgabe-nova |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `netPriceEur` | number | `> 0` | `30000` | Net vehicle purchase price excluding VAT and NoVA in EUR. |
| `co2WltpGPerKm` | number | `>= 0` | `124` | Combined WLTP CO2 emissions in g/km (`0` for BEV -> €0 NoVA). |

### 3.2 Core Statutory Constants (2026 BMF, S1, S2)
1. **Rate %**: `min(80, max(0, round((co2WltpGPerKm - 94) / 5)))` (Note: 94 g/km remains valid for 2026; drops to 88 g/km on 1 Jan 2027).
2. **Fixed Deduction**: **`-€350.00`**.
3. **CO2 Malus**: **`€80.00`** per g/km exceeding **`155 g/km`**.
4. **BEV Exemption**: `co2WltpGPerKm == 0` -> **`€0.00`**.

### 3.3 Exact Calculation Algorithm
```text
if co2WltpGPerKm == 0:
  novaRatePct = 0; totalNovaEur = 0
else:
  novaRatePct = min(80, max(0, round((co2WltpGPerKm - 94) / 5)))
  baseNova = netPriceEur * (novaRatePct / 100) - 350
  malus = max(0, co2WltpGPerKm - 155) * 80
  totalNovaEur = round2(max(0, baseNova + malus))
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (BEV 0 g/km, €40,000 net -> exempt €0.00)**: `netPriceEur=40000, co2WltpGPerKm=0, novaRatePct=0, totalNovaEur=0` (S1, S2).
2. **Case 2 (124 g/km, €30,000 net -> (124-94)/5 = 6% -> €1,800 - €350 = €1,450.00)**: `netPriceEur=30000, co2WltpGPerKm=124, novaRatePct=6, totalNovaEur=1450` (S1).
3. **Case 3 (155 g/km exact malus boundary, €40,000 net -> 12% -> €4,800 - €350 = €4,450.00, €0 malus)**: `netPriceEur=40000, co2WltpGPerKm=155, novaRatePct=12, totalNovaEur=4450` (S1).
4. **Case 4 (180 g/km, €50,000 net -> 17% = €8,500 - €350 + 25×€80 malus €2,000 = €10,150.00)**: `netPriceEur=50000, co2WltpGPerKm=180, novaRatePct=17, totalNovaEur=10150` (S1).
5. **Case 5 (104 g/km, €10,000 net -> 2% = €200 - €350 -> floored at €0.00)**: `netPriceEur=10000, co2WltpGPerKm=104, novaRatePct=2, totalNovaEur=0` (S1).

## 5. Uncertainties & Open Questions
- Runtime audit (`MISMATCH`, `HIGH`): `calc.js` (line 31) sets `YEAR_RULES[2026].novaThresholdCo2` to `91` instead of the statutory 2026 BMF deduction of `94 g/km`, causing Cases 2-5 to overstate NoVA (`7% €1,750` vs `6% €1,450`; `13% €4,850` vs `12% €4,450`; `18% €10,650` vs `17% €10,150`; Case 1 BEV `€0` matches).

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Austria 2026 NoVA formula ((CO2-94)/5, max 80%, -€350 deduction, €80/g malus >155 g/km, BEV exempt) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | codex-law-backfill | `implementation-bug` | R0 runtime audit found MISMATCH (HIGH): calc.js line 31 hardcodes YEAR_RULES[2026].novaThresholdCo2 = 91 instead of statutory 94 g/km, failing Cases 2-5. | S1, S2 |
