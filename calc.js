'use strict';

// Austria Car NoVA (Normverbrauchsabgabe, NoVAG 1991) &
// Monthly Motorbezogene Versicherungssteuer (mVSt, VersStG 1953 § 6 Abs. 3) engine.
// All monetary values are computed in integer euro cents (1 EUR = 100 cents)
// to guarantee zero floating-point rounding drift.

const LAW_META = Object.freeze({
  region: 'AT',
  taxYear: '2025-2026',
  effectiveFrom: '2025-04-01',
  reviewDue: '2027-01-01',
  authority: 'BMF Österreich (NoVAG 1991 & VersStG 1953)',
  officialUrl: 'https://www.bmf.gv.at/themen/steuern/kraftfahrzeuge/Normverbrauchsabgabe.html'
});

const YEAR_RULES = Object.freeze({
  2025: Object.freeze({
    taxYear: 2025,
    novaThresholdCo2: 94,
    malusThresholdCo2: 155,
    malusPerGramCents: 8000,
    novaDeductionCents: 35000,
    novaMaxRatePct: 80,
    mvstKwFree: 60,
    mvstCo2Free: 100,
    mvstUnitCents: 72
  }),
  2026: Object.freeze({
    taxYear: 2026,
    novaThresholdCo2: 91,
    malusThresholdCo2: 155,
    malusPerGramCents: 8000,
    novaDeductionCents: 35000,
    novaMaxRatePct: 80,
    mvstKwFree: 59,
    mvstCo2Free: 97,
    mvstUnitCents: 72
  })
});

const PRESETS = Object.freeze({
  golf: Object.freeze({
    id: 'golf',
    taxYear: 2026,
    powertrain: 'ice',
    priceType: 'net',
    priceCents: 2800000,
    co2: 122,
    kw: 110,
    weightKg: 1380,
    preOct2020: false,
    novaExempt: false,
    usedFactorPct: 100
  }),
  octavia: Object.freeze({
    id: 'octavia',
    taxYear: 2026,
    powertrain: 'ice',
    priceType: 'net',
    priceCents: 3200000,
    co2: 118,
    kw: 110,
    weightKg: 1460,
    preOct2020: false,
    novaExempt: false,
    usedFactorPct: 100
  }),
  suv: Object.freeze({
    id: 'suv',
    taxYear: 2026,
    powertrain: 'ice',
    priceType: 'net',
    priceCents: 4800000,
    co2: 172,
    kw: 180,
    weightKg: 1820,
    preOct2020: false,
    novaExempt: false,
    usedFactorPct: 100
  }),
  ev: Object.freeze({
    id: 'ev',
    taxYear: 2026,
    powertrain: 'bev',
    priceType: 'net',
    priceCents: 3800000,
    co2: 0,
    kw: 125,
    weightKg: 1980,
    preOct2020: false,
    novaExempt: false,
    usedFactorPct: 100
  })
});

const MAX_PRICE_CENTS = 100_000_000; // EUR 1,000,000.00
const MAX_CO2 = 600;
const MAX_KW = 1500;
const MAX_WEIGHT_KG = 3500;

function isLawReviewDue(now = new Date()) {
  const dateObj = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(dateObj.getTime())) return false;
  const parts = LAW_META.reviewDue.split('-').map(Number);
  const dueUtc = Date.UTC(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
  const currentUtc = Date.UTC(dateObj.getUTCFullYear(), dateObj.getUTCMonth(), dateObj.getUTCDate());
  return currentUtc >= dueUtc;
}

function clampInt(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function parseEuroToCents(raw, fallback = 0) {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) return fallback;
    return clampInt(raw * 100, 0, MAX_PRICE_CENTS, fallback);
  }
  const text = String(raw ?? '').trim().replace(/\s+/g, '');
  if (!text) return 0;
  // Accept German "28.000,50" or English "28,000.50" or plain "28000"
  if (!/^[0-9.,]+$/.test(text)) return fallback;
  let cleaned = text;
  if (!cleaned) return fallback;
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  if (lastComma > lastDot && lastDot !== -1) {
    cleaned = cleaned.replaceAll('.', '').replace(',', '.');
  } else if (lastDot > lastComma && lastComma !== -1) {
    cleaned = cleaned.replaceAll(',', '');
  } else if (lastComma !== -1 && lastDot === -1) {
    const decimals = cleaned.length - lastComma - 1;
    cleaned = decimals <= 2 ? cleaned.replace(',', '.') : cleaned.replace(',', '');
  } else if (lastDot !== -1 && lastComma === -1) {
    const parts = cleaned.split('.');
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3 && parts[0].length >= 1)) {
      cleaned = cleaned.replaceAll('.', '');
    }
  }
  const match = /^(\d+)(?:\.(\d+))?$/.exec(cleaned);
  if (!match) return fallback;
  const euros = Number(match[1]);
  const frac = (match[2] || '').padEnd(2, '0').slice(0, 3);
  const centsTwo = Number(frac.slice(0, 2));
  const roundUp = frac.length === 3 && Number(frac[2]) >= 5 ? 1 : 0;
  return clampInt(euros * 100 + centsTwo + roundUp, 0, MAX_PRICE_CENTS, fallback);
}

function defaultState() {
  return { ...PRESETS.golf };
}

function normalizeState(input = {}) {
  const taxYear = Number(input.taxYear) === 2025 ? 2025 : 2026;
  const powertrain = input.powertrain === 'bev' ? 'bev' : 'ice';
  const priceType = input.priceType === 'grossExclNova' ? 'grossExclNova' : 'net';
  const priceCents = clampInt(input.priceCents, 0, MAX_PRICE_CENTS, PRESETS.golf.priceCents);
  const co2 = powertrain === 'bev' ? 0 : clampInt(input.co2, 0, MAX_CO2, PRESETS.golf.co2);
  const kw = clampInt(input.kw, 1, MAX_KW, PRESETS.golf.kw);
  const weightKg = clampInt(input.weightKg, 500, MAX_WEIGHT_KG, PRESETS.ev.weightKg);
  const preOct2020 = powertrain === 'ice' && Boolean(input.preOct2020);
  const novaExempt = Boolean(input.novaExempt);
  const usedFactorPct = clampInt(input.usedFactorPct, 10, 100, 100);
  return {
    taxYear,
    powertrain,
    priceType,
    priceCents,
    co2,
    kw,
    weightKg,
    preOct2020,
    novaExempt,
    usedFactorPct
  };
}

function calculateBevMvst(kw, weightKg) {
  // VersStG § 6 Abs. 3 Z 1 (effective April 1, 2025 for pure BEV passenger cars M1):
  // Power: 30-min continuous kW minus 45 kW (min 10 kW): 0.25 (first 35), 0.35 (next 25), 0.45 (>60)
  // Weight: curb weight kg minus 900 kg (min 200 kg): 0.015 (first 500), 0.030 (next 700), 0.045 (>1200)
  const effKw = Math.max(10, kw - 45);
  const kwTier1 = Math.min(effKw, 35) * 25;
  const kwTier2 = Math.min(Math.max(0, effKw - 35), 25) * 35;
  const kwTier3 = Math.max(0, effKw - 60) * 45;
  const powerCents = Math.round(kwTier1 + kwTier2 + kwTier3);

  const effKg = Math.max(200, weightKg - 900);
  const kgTier1 = Math.min(effKg, 500) * 15; // tenths of euro cent (0.015 EUR = 1.5 cents)
  const kgTier2 = Math.min(Math.max(0, effKg - 500), 700) * 30;
  const kgTier3 = Math.max(0, effKg - 1200) * 45;
  const secondaryCents = Math.round((kgTier1 + kgTier2 + kgTier3) / 10);

  return {
    effKw,
    effSecondary: effKg,
    powerCents,
    secondaryCents,
    monthlyCents: powerCents + secondaryCents
  };
}

function calculatePreOct2020Mvst(kw) {
  // Legacy VersStG kW-only formula (annual payment base per month):
  // First 24 kW free; 25-90 kW: 0.62 EUR; 91-110 kW: 0.66 EUR; >110 kW: 0.75 EUR; min 6.20 EUR/mo
  const effKw = Math.max(0, kw - 24);
  const t1 = Math.min(effKw, 66) * 62;
  const t2 = Math.min(Math.max(0, effKw - 66), 20) * 66;
  const t3 = Math.max(0, effKw - 86) * 75;
  const powerCents = Math.max(620, Math.round(t1 + t2 + t3));
  return {
    effKw,
    effSecondary: 0,
    powerCents,
    secondaryCents: 0,
    monthlyCents: powerCents
  };
}

function calculateAustriaCarTax(input) {
  const s = normalizeState(input);
  const rule = YEAR_RULES[s.taxYear];

  // 1. Purchase price & 20% Austrian VAT (USt) in exact integer cents
  let netCents = 0;
  let vatCents = 0;
  let grossExclNovaCents = 0;
  if (s.priceType === 'net') {
    netCents = s.priceCents;
    vatCents = Math.round(netCents * 20 / 100);
    grossExclNovaCents = netCents + vatCents;
  } else {
    grossExclNovaCents = s.priceCents;
    netCents = Math.round(grossExclNovaCents * 100 / 120);
    vatCents = grossExclNovaCents - netCents;
  }

  // 2. NoVA (Normverbrauchsabgabe)
  let novaRatePct = 0;
  let novaBaseCents = 0;
  let malusGrams = 0;
  let malusCents = 0;
  let deductionAppliedCents = 0;
  let novaFullCents = 0;
  let novaCents = 0;
  const isEvExempt = s.powertrain === 'bev';

  if (!isEvExempt && !s.novaExempt) {
    const rawPct = (s.co2 - rule.novaThresholdCo2) / 5;
    novaRatePct = rawPct <= 0 ? 0 : Math.min(rule.novaMaxRatePct, Math.round(rawPct));
    novaBaseCents = Math.round(netCents * novaRatePct / 100);
    malusGrams = Math.max(0, s.co2 - rule.malusThresholdCo2);
    malusCents = malusGrams * rule.malusPerGramCents;

    const grossNova = novaBaseCents + malusCents;
    if (grossNova > 0) {
      novaFullCents = Math.max(0, grossNova - rule.novaDeductionCents);
      deductionAppliedCents = grossNova - novaFullCents;
      novaCents = s.usedFactorPct < 100
        ? Math.round(novaFullCents * s.usedFactorPct / 100)
        : novaFullCents;
    }
  }

  const totalOnRoadCents = netCents + vatCents + novaCents;

  // 3. Monthly Motorbezogene Versicherungssteuer (mVSt)
  let mvst;
  if (s.powertrain === 'bev') {
    mvst = calculateBevMvst(s.kw, s.weightKg);
  } else if (s.preOct2020) {
    mvst = calculatePreOct2020Mvst(s.kw);
  } else {
    const effKw = Math.max(5, s.kw - rule.mvstKwFree);
    const effCo2 = Math.max(5, s.co2 - rule.mvstCo2Free);
    const powerCents = effKw * rule.mvstUnitCents;
    const secondaryCents = effCo2 * rule.mvstUnitCents;
    mvst = {
      effKw,
      effSecondary: effCo2,
      powerCents,
      secondaryCents,
      monthlyCents: powerCents + secondaryCents
    };
  }

  const annualMvstCents = mvst.monthlyCents * 12;
  const fiveYearTotalTaxCents = novaCents + annualMvstCents * 5;

  return {
    state: s,
    rule,
    netCents,
    vatCents,
    grossExclNovaCents,
    isEvExempt,
    novaRatePct,
    novaBaseCents,
    malusGrams,
    malusCents,
    hasMalus: malusCents > 0,
    deductionAppliedCents,
    novaFullCents,
    novaCents,
    totalOnRoadCents,
    mvstPowerCents: mvst.powerCents,
    mvstSecondaryCents: mvst.secondaryCents,
    mvstEffKw: mvst.effKw,
    mvstEffSecondary: mvst.effSecondary,
    monthlyMvstCents: mvst.monthlyCents,
    annualMvstCents,
    fiveYearTotalTaxCents
  };
}

function compareVehicles(resultA, resultB) {
  if (!resultA || !resultB) return null;
  return {
    novaDeltaCents: resultB.novaCents - resultA.novaCents,
    monthlyDeltaCents: resultB.monthlyMvstCents - resultA.monthlyMvstCents,
    annualDeltaCents: resultB.annualMvstCents - resultA.annualMvstCents,
    onRoadDeltaCents: resultB.totalOnRoadCents - resultA.totalOnRoadCents,
    fiveYearDeltaCents: resultB.fiveYearTotalTaxCents - resultA.fiveYearTotalTaxCents
  };
}

function encodeHashState(state) {
  const s = normalizeState(state);
  const p = new URLSearchParams();
  p.set('y', String(s.taxYear));
  p.set('pt', s.powertrain);
  p.set('ptp', s.priceType === 'grossExclNova' ? 'g' : 'n');
  p.set('p', String(s.priceCents));
  p.set('c', String(s.co2));
  p.set('k', String(s.kw));
  p.set('w', String(s.weightKg));
  if (s.preOct2020) p.set('pre', '1');
  if (s.novaExempt) p.set('ex', '1');
  if (s.usedFactorPct < 100) p.set('uf', String(s.usedFactorPct));
  return '#' + p.toString();
}

function decodeHashState(hashStr) {
  const raw = String(hashStr ?? '').replace(/^#/, '');
  if (!raw || !raw.includes('=')) return null;
  const p = new URLSearchParams(raw);
  if (!p.has('p') && !p.has('k')) return null;
  return normalizeState({
    taxYear: p.get('y') === '2025' ? 2025 : 2026,
    powertrain: p.get('pt') === 'bev' ? 'bev' : 'ice',
    priceType: p.get('ptp') === 'g' ? 'grossExclNova' : 'net',
    priceCents: Number(p.get('p')),
    co2: Number(p.get('c')),
    kw: Number(p.get('k')),
    weightKg: Number(p.get('w')),
    preOct2020: p.get('pre') === '1',
    novaExempt: p.get('ex') === '1',
    usedFactorPct: p.has('uf') ? Number(p.get('uf')) : 100
  });
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    YEAR_RULES,
    PRESETS,
    MAX_PRICE_CENTS,
    isLawReviewDue,
    parseEuroToCents,
    defaultState,
    normalizeState,
    calculateAustriaCarTax,
    compareVehicles,
    encodeHashState,
    decodeHashState
  };
}
