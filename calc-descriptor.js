'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "at-nova-car",
  "revision": "1.2.0",
  "mode": "production",
  "templates": [
    "A",
    "B"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "AT",
    "jurisdiction": "Austria (Bundesministerium für Finanzen / BMF)",
    "taxYear": 2026,
    "effectiveFrom": "2026-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-01",
    "authority": "Bundesministerium für Finanzen (BMF Österreich — NoVAG 1991)",
    "officialUrl": "https://www.bmf.gv.at/themen/steuern/kraftfahrzeuge/Normverbrauchsabgabe-Uebersicht.html",
    "checkedAt": "2026-12-31",
    "timeZone": "Europe/Vienna",
    "sources": [
      "BMF Österreich — Normverbrauchsabgabe (NoVA) 2026: Formel (WLTP CO2 - 94 g/km) / 5, Höchststeuersatz 80 %, Abzugsposten -€350, Malus €80/g ab 155 g/km, 0 % Befreiung für Elektroautos (0 g/km).",
      "WKO — NoVA-Berechnung 2026 (PKW Klasse M1, 20 % USt auf Nettopreis ohne NoVA)."
    ],
    "exclusions": [
      "Covers passenger cars (M1) under 2026 NoVAG 1991 rules; motorcycles (L-class), N1 commercial vehicles, and EU used-car depreciation factors are excluded.",
      "Does not include recurring monthly motorbezogene Versicherungssteuer (mVSt) or registration administrative fees."
    ],
    "assumptions": [
      "NoVA rate is rounded half-up to the nearest integer percent and capped at 80%; monetary EUR amounts are rounded half-up to 2 decimal places (cents).",
      "Austrian 20% VAT (USt) is computed on the net vehicle price only (NoVA is not subject to VAT)."
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "ruleSets": [
    {
      "id": "at-nova-car-2026",
      "from": "2026-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "at2026"
    }
  ],
  "format": {
    "currency": "EUR",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "netPriceEur",
      "type": "money",
      "min": "1",
      "max": "100000000",
      "default": "30000.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "co2WltpGPerKm",
      "type": "integer",
      "min": "0",
      "max": "600",
      "default": "124",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    }
  ],
  "params": {
    "at2026": {
      "zero": "0",
      "five": "5",
      "twenty": "20",
      "eighty": "80",
      "hundred": "100",
      "co2Deduction": "94",
      "malusThreshold": "155",
      "fixedDeductionCents": "35000",
      "malusPerGramCents": "8000"
    }
  },
  "nodes": [
    {
      "id": "guardNetPrice",
      "op": "round.clamp",
      "args": [
        "$in.netPriceEur"
      ],
      "hardMin": "1",
      "hardMax": "100000000",
      "errorField": "netPriceEur"
    },
    {
      "id": "guardCo2",
      "op": "round.clamp",
      "args": [
        "$in.co2WltpGPerKm"
      ],
      "hardMin": "0",
      "hardMax": "600",
      "errorField": "co2WltpGPerKm"
    },
    {
      "id": "zeroVal",
      "op": "math.add",
      "args": [
        "$p.zero",
        "$p.zero"
      ]
    },
    {
      "id": "fixedDedVal",
      "op": "math.add",
      "args": [
        "$p.fixedDeductionCents",
        "$p.zero"
      ]
    },
    {
      "id": "isBevExempt",
      "op": "logic.eq",
      "args": [
        "$in.co2WltpGPerKm",
        "$p.zero"
      ],
      "requires": [
        "$n.guardCo2"
      ]
    },
    {
      "id": "co2ExcessRaw",
      "op": "math.sub",
      "args": [
        "$in.co2WltpGPerKm",
        "$p.co2Deduction"
      ],
      "requires": [
        "$n.guardCo2"
      ]
    },
    {
      "id": "co2ExcessNonNeg",
      "op": "math.max",
      "args": [
        "$n.co2ExcessRaw",
        "$p.zero"
      ]
    },
    {
      "id": "rateRounded",
      "op": "math.divRound",
      "args": [
        "$n.co2ExcessNonNeg",
        "$p.five"
      ]
    },
    {
      "id": "rateCapped",
      "op": "math.min",
      "args": [
        "$n.rateRounded",
        "$p.eighty"
      ]
    },
    {
      "id": "novaRatePct",
      "op": "logic.if",
      "args": [
        "$n.isBevExempt",
        "$n.zeroVal",
        "$n.rateCapped"
      ]
    },
    {
      "id": "grossNovaEur",
      "op": "math.mulDivRound",
      "args": [
        "$in.netPriceEur",
        "$n.novaRatePct",
        "$p.hundred"
      ],
      "requires": [
        "$n.guardNetPrice"
      ]
    },
    {
      "id": "fixedDeductionEur",
      "op": "logic.if",
      "args": [
        "$n.isBevExempt",
        "$n.zeroVal",
        "$n.fixedDedVal"
      ]
    },
    {
      "id": "malusExcessRaw",
      "op": "math.sub",
      "args": [
        "$in.co2WltpGPerKm",
        "$p.malusThreshold"
      ],
      "requires": [
        "$n.guardCo2"
      ]
    },
    {
      "id": "malusExcessGPerKm",
      "op": "math.max",
      "args": [
        "$n.malusExcessRaw",
        "$p.zero"
      ]
    },
    {
      "id": "hasMalus",
      "op": "logic.gt",
      "args": [
        "$in.co2WltpGPerKm",
        "$p.malusThreshold"
      ],
      "requires": [
        "$n.guardCo2"
      ]
    },
    {
      "id": "malusEur",
      "op": "math.mul",
      "args": [
        "$n.malusExcessGPerKm",
        "$p.malusPerGramCents"
      ]
    },
    {
      "id": "novaAfterDed",
      "op": "math.sub",
      "args": [
        "$n.grossNovaEur",
        "$n.fixedDeductionEur"
      ]
    },
    {
      "id": "novaWithMalus",
      "op": "math.add",
      "args": [
        "$n.novaAfterDed",
        "$n.malusEur"
      ]
    },
    {
      "id": "novaFloored",
      "op": "math.max",
      "args": [
        "$n.novaWithMalus",
        "$p.zero"
      ]
    },
    {
      "id": "totalNovaEur",
      "op": "logic.if",
      "args": [
        "$n.isBevExempt",
        "$n.zeroVal",
        "$n.novaFloored"
      ]
    },
    {
      "id": "vatEur",
      "op": "math.mulDivRound",
      "args": [
        "$in.netPriceEur",
        "$p.twenty",
        "$p.hundred"
      ],
      "requires": [
        "$n.guardNetPrice"
      ]
    },
    {
      "id": "grossInclVatEur",
      "op": "math.add",
      "args": [
        "$in.netPriceEur",
        "$n.vatEur"
      ],
      "requires": [
        "$n.guardNetPrice"
      ]
    },
    {
      "id": "totalOnRoadEur",
      "op": "math.add",
      "args": [
        "$n.grossInclVatEur",
        "$n.totalNovaEur"
      ]
    }
  ],
  "outputs": [
    {
      "id": "totalNovaEur",
      "ref": "$n.totalNovaEur",
      "type": "money",
      "primary": true
    },
    {
      "id": "novaRatePct",
      "ref": "$n.novaRatePct",
      "type": "integer",
      "primary": false
    },
    {
      "id": "grossNovaEur",
      "ref": "$n.grossNovaEur",
      "type": "money",
      "primary": false
    },
    {
      "id": "fixedDeductionEur",
      "ref": "$n.fixedDeductionEur",
      "type": "money",
      "primary": false
    },
    {
      "id": "malusExcessGPerKm",
      "ref": "$n.malusExcessGPerKm",
      "type": "integer",
      "primary": false
    },
    {
      "id": "malusEur",
      "ref": "$n.malusEur",
      "type": "money",
      "primary": false
    },
    {
      "id": "vatEur",
      "ref": "$n.vatEur",
      "type": "money",
      "primary": false
    },
    {
      "id": "totalOnRoadEur",
      "ref": "$n.totalOnRoadEur",
      "type": "money",
      "primary": false
    },
    {
      "id": "isBevExempt",
      "ref": "$n.isBevExempt",
      "type": "boolean",
      "primary": false
    },
    {
      "id": "hasMalus",
      "ref": "$n.hasMalus",
      "type": "boolean",
      "primary": false
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ]
  },
  "oracles": {
    "file": "tools/oracles/index.json"
  },
  "acceptance": {
    "desktopMaxWidth": 1280,
    "mobileMinWidth": 360,
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ]
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
