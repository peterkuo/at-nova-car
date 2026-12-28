'use strict';

const el = id => document.getElementById(id);
const langStorageKey = 'at-nova-car.language';
const stateStorageKey = 'at-nova-car.state';
const compareStorageKey = 'at-nova-car.compareA';

const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

let toastTimer = 0;
let undoHandler = null;
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(langStorageKey)); } catch {}

el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) {
  language.add(new Option(text.name, code));
}

let state = loadInitialState();
let compareA = loadCompareA();
let activePreset = detectMatchingPreset(state);
let activeTab = 'inputs';
let lastUndoSnapshot = null;

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function tMap() {
  return messages[currentLang()];
}

function formatEur(cents, signed = false) {
  const code = currentLang() === 'de' ? 'de-AT' : 'en-IE';
  const abs = Math.abs(cents) / 100;
  const formatted = new Intl.NumberFormat(code, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(abs);
  if (signed) {
    if (cents > 0) return '+' + formatted + ' €';
    if (cents < 0) return '−' + formatted + ' €';
    return formatted + ' €';
  }
  return (cents < 0 ? '−' : '') + formatted + ' €';
}

function showToast(message, undoFn = null, durationMs = 2600) {
  if (!toast) return;
  clearTimeout(toastTimer);
  undoHandler = typeof undoFn === 'function' ? undoFn : null;
  toastText.textContent = String(message ?? '');
  if (undoBtn) undoBtn.hidden = !undoHandler;
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, undoHandler ? 4200 : durationMs);
}

function hideToast() {
  clearTimeout(toastTimer);
  undoHandler = null;
  if (undoBtn) undoBtn.hidden = true;
  if (!toast) return;
  toast.classList.remove('show');
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
}

if (undoBtn) {
  undoBtn.onclick = () => {
    const fn = undoHandler;
    hideToast();
    if (fn) fn();
  };
}

function loadInitialState() {
  const fromHash = decodeHashState(location.hash);
  if (fromHash) return fromHash;
  try {
    const raw = localStorage.getItem(stateStorageKey);
    if (raw) return normalizeState(JSON.parse(raw));
  } catch {}
  return defaultState();
}

function loadCompareA() {
  try {
    const raw = localStorage.getItem(compareStorageKey);
    if (raw) return normalizeState(JSON.parse(raw));
  } catch {}
  return null;
}

function saveState() {
  try { localStorage.setItem(stateStorageKey, JSON.stringify(state)); } catch {}
}

function saveCompareA() {
  try {
    if (compareA) localStorage.setItem(compareStorageKey, JSON.stringify(compareA));
    else localStorage.removeItem(compareStorageKey);
  } catch {}
}

function detectMatchingPreset(s) {
  for (const p of Object.values(PRESETS)) {
    if (
      s.taxYear === p.taxYear &&
      s.powertrain === p.powertrain &&
      s.priceType === p.priceType &&
      s.priceCents === p.priceCents &&
      s.co2 === p.co2 &&
      s.kw === p.kw &&
      s.weightKg === p.weightKg &&
      !s.preOct2020 &&
      !s.novaExempt &&
      s.usedFactorPct === 100
    ) return p.id;
  }
  return '';
}

function isDirtyState() {
  return Boolean(compareA) || detectMatchingPreset(state) !== 'golf';
}

function syncInputsFromState() {
  el('priceInput').value = (state.priceCents / 100).toFixed(state.priceCents % 100 === 0 ? 0 : 2);
  el('co2Input').value = String(state.co2);
  el('kwInput').value = String(state.kw);
  el('weightInput').value = String(state.weightKg);
  el('preOct2020Input').checked = state.preOct2020;
  el('novaExemptInput').checked = state.novaExempt;
  el('usedFactorInput').value = String(state.usedFactorPct);
}

function renderReviewBanner() {
  const banner = el('lawReviewBanner');
  if (banner) banner.hidden = !isLawReviewDue();
}

// Validate the complete amount before parsing, saving or sharing it.
function validPrice() {
  const input = document.getElementById('priceInput');
  const raw = input.value.trim();
  const valid = /^(?:\d+(?:[.,]\d{1,2})?|\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?)$/.test(raw);
  if (input.getAttribute('aria-invalid') === String(!valid)) return valid;
  input.setAttribute('aria-invalid', String(!valid));
  input.style.outline = valid ? '' : '2px solid currentColor';
  let hint = document.getElementById('amountFormatHint');
  if (!hint) {
    hint = document.createElement('small');
    hint.id = 'amountFormatHint';
    hint.setAttribute('role', 'alert');
    hint.textContent = '⚠ 1234,56';
    input.parentElement.after(hint);
    input.setAttribute('aria-errormessage', hint.id);
  }
  hint.hidden = valid;
  for (const node of document.querySelectorAll('#panelResults, #mobileKpiBar')) {
    if (valid) node.style.removeProperty('display');
    else node.style.setProperty('display', 'none', 'important');
  }
  for (const button of document.querySelectorAll('#share, #copyBtn, #printBtn, #tabResults, #pinCompareBtn')) button.disabled = !valid;
  return valid;
}

function render() {
  if (!validPrice()) return;
  const t = tMap();
  const isBev = state.powertrain === 'bev';

  el('year2026Btn').setAttribute('aria-pressed', String(state.taxYear === 2026));
  el('year2025Btn').setAttribute('aria-pressed', String(state.taxYear === 2025));
  el('ptIceBtn').setAttribute('aria-pressed', String(!isBev));
  el('ptBevBtn').setAttribute('aria-pressed', String(isBev));
  el('priceTypeNetBtn').setAttribute('aria-pressed', String(state.priceType === 'net'));
  el('priceTypeGrossBtn').setAttribute('aria-pressed', String(state.priceType === 'grossExclNova'));

  el('co2Field').hidden = isBev;
  el('weightField').hidden = !isBev;
  el('preOct2020Row').hidden = isBev;
  el('kwLabel').textContent = isBev ? t.kwLabelBev : t.kwLabelIce;

  for (const btn of document.querySelectorAll('.preset-btn')) {
    btn.classList.toggle('is-active', btn.dataset.preset === activePreset);
  }

  const res = calculateAustriaCarTax(state);

  // KPI cards & mobile bar
  el('outNova').textContent = formatEur(res.novaCents);
  el('mOutNova').textContent = formatEur(res.novaCents);
  el('outMvstMonth').textContent = formatEur(res.monthlyMvstCents);
  el('mOutMvst').textContent = formatEur(res.monthlyMvstCents);
  el('outMvstYear').textContent = formatEur(res.annualMvstCents) + ' ' + t.perYearSuffix;
  el('outOnRoad').textContent = formatEur(res.totalOnRoadCents);
  el('outFiveYear').textContent = t.fiveYearPrefix + ': ' + formatEur(res.fiveYearTotalTaxCents);

  const badge = el('outNovaBadge');
  badge.classList.toggle('is-warn', res.hasMalus);
  if (res.isEvExempt) badge.textContent = t.rateBadgeEv;
  else if (state.novaExempt) badge.textContent = t.rateBadgeExempt;
  else if (res.novaRatePct >= 80) badge.textContent = t.rateBadgeCap;
  else badge.textContent = res.novaRatePct + '%';

  const malusFlag = el('outMalusFlag');
  malusFlag.hidden = !res.hasMalus;
  malusFlag.textContent = res.hasMalus ? (t.malusTag + ' (+' + formatEur(res.malusCents) + ')') : '';

  // Detailed breakdown
  el('bdNet').textContent = formatEur(res.netCents);
  el('bdVat').textContent = formatEur(res.vatCents);
  el('bdRateNote').textContent = '(' + res.novaRatePct + '%)';
  el('bdNovaBase').textContent = formatEur(res.novaBaseCents);
  el('bdMalusRow').hidden = !res.hasMalus;
  el('bdMalusNote').textContent = res.hasMalus ? '(+' + res.malusGrams + ' g)' : '';
  el('bdMalus').textContent = formatEur(res.malusCents);
  el('bdDeduction').textContent = res.deductionAppliedCents > 0 ? '−' + formatEur(res.deductionAppliedCents) : formatEur(0);
  el('bdNovaTotal').textContent = formatEur(res.novaCents);
  el('bdOnRoad').textContent = formatEur(res.totalOnRoadCents);

  // mVSt split
  el('bdMvstPowerNote').textContent = '(' + res.mvstEffKw + ' kW eff.)';
  el('bdMvstPower').textContent = formatEur(res.mvstPowerCents);
  el('bdMvstSecondaryRow').hidden = state.preOct2020 && !isBev;
  el('bdMvstSecondaryLabel').textContent = isBev ? t.rowMvstWeight : t.rowMvstCo2;
  el('bdMvstSecondaryNote').textContent = isBev
    ? '(' + res.mvstEffSecondary + ' kg eff.)'
    : '(' + res.mvstEffSecondary + ' g eff.)';
  el('bdMvstSecondary').textContent = formatEur(res.mvstSecondaryCents);
  el('bdMvstMonth').textContent = formatEur(res.monthlyMvstCents);
  el('bdMvstYear').textContent = formatEur(res.annualMvstCents);

  // Compare panel
  const compareCard = el('compareCard');
  el('pinCompareLabel').textContent = compareA ? t.updateCompareBtn : t.pinCompareBtn;
  if (compareA) {
    compareCard.hidden = false;
    const resA = calculateAustriaCarTax(compareA);
    const cmp = compareVehicles(resA, res);
    el('cmpNovaA').textContent = formatEur(resA.novaCents);
    el('cmpNovaB').textContent = formatEur(res.novaCents);
    setDeltaCell(el('cmpNovaD'), cmp.novaDeltaCents);

    el('cmpMvstA').textContent = formatEur(resA.monthlyMvstCents);
    el('cmpMvstB').textContent = formatEur(res.monthlyMvstCents);
    setDeltaCell(el('cmpMvstD'), cmp.monthlyDeltaCents);

    el('cmpFiveA').textContent = formatEur(resA.fiveYearTotalTaxCents);
    el('cmpFiveB').textContent = formatEur(res.fiveYearTotalTaxCents);
    setDeltaCell(el('cmpFiveD'), cmp.fiveYearDeltaCents);
  } else {
    compareCard.hidden = true;
  }

  const ts = el('printTimestamp');
  if (ts) ts.textContent = new Date().toISOString().slice(0, 10) + ' · ' + RELEASE;
}

function setDeltaCell(cell, deltaCents) {
  cell.textContent = formatEur(deltaCents, true);
  cell.classList.remove('delta-pos', 'delta-neg');
  if (deltaCents > 0) cell.classList.add('delta-pos');
  else if (deltaCents < 0) cell.classList.add('delta-neg');
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'at-nova-car', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  renderReviewBanner();
  render();
}

function updateState(patch, clearPreset = true) {
  state = normalizeState({ ...state, ...patch });
  activePreset = clearPreset ? detectMatchingPreset(state) : activePreset;
  saveState();
  render();
}

function applyPreset(key) {
  const preset = PRESETS[key];
  if (!preset) return;
  state = normalizeState(preset);
  activePreset = key;
  syncInputsFromState();
  saveState();
  render();
}

function buildSummaryText() {
  const t = tMap();
  const res = calculateAustriaCarTax(state);
  const ptName = state.powertrain === 'bev' ? t.ptBev : t.ptIce;
  const specLine = state.powertrain === 'bev'
    ? `${state.kw} kW P.2 · ${state.weightKg} kg`
    : `${state.kw} kW · ${state.co2} g/km CO₂`;
  return [
    `${t.appTitle} (${state.taxYear}) — ${ptName} (${specLine})`,
    `${t.rowNet}: ${formatEur(res.netCents)} | ${t.heroNovaLabel}: ${formatEur(res.novaCents)} (${res.novaRatePct}%)`,
    `${t.heroMvstLabel}: ${formatEur(res.monthlyMvstCents)} (${formatEur(res.annualMvstCents)} ${t.perYearSuffix})`,
    `${t.heroOnRoadLabel}: ${formatEur(res.totalOnRoadCents)}`
  ].join('\n');
}

async function copyOrShare(isShare) {
  const t = tMap();
  const summary = buildSummaryText();
  const hash = encodeHashState(state);
  const base = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
  const url = base ? base + hash : '';
  const fullText = url ? `${summary}\n${url}` : summary;

  if (isShare && typeof navigator.share === 'function') {
    try {
      await navigator.share(url ? { title: document.title, text: summary, url } : { title: document.title, text: summary });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(isShare ? fullText : summary);
      showToast(isShare ? t.shareCopied : t.summaryCopied);
      return;
    } catch {}
  }
  try {
    const area = document.createElement('textarea');
    area.value = isShare ? fullText : summary;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? (isShare ? t.shareCopied : t.summaryCopied) : t.shareFailed);
  } catch {
    showToast(t.shareFailed);
  }
}

function setMobileTab(tab) {
  activeTab = tab === 'results' ? 'results' : 'inputs';
  el('tabInputs').setAttribute('aria-selected', String(activeTab === 'inputs'));
  el('tabResults').setAttribute('aria-selected', String(activeTab === 'results'));
  el('panelInputs').classList.toggle('is-active', activeTab === 'inputs');
  el('panelResults').classList.toggle('is-active', activeTab === 'results');
  const mkpi = el('mobileKpiBar');
  if (mkpi) mkpi.hidden = (activeTab === 'results');
}

el('tabInputs').onclick = () => setMobileTab('inputs');
el('tabResults').onclick = () => setMobileTab('results');

for (const btn of document.querySelectorAll('.preset-btn')) {
  btn.onclick = () => applyPreset(btn.dataset.preset);
}

el('resetBtn').onclick = () => {
  lastUndoSnapshot = { ...state };
  applyPreset('golf');
  showToast(tMap().resetDone, () => {
    if (!lastUndoSnapshot) return;
    state = normalizeState(lastUndoSnapshot);
    activePreset = detectMatchingPreset(state);
    syncInputsFromState();
    saveState();
    render();
    showToast(tMap().undone);
  });
};

el('year2026Btn').onclick = () => updateState({ taxYear: 2026 });
el('year2025Btn').onclick = () => updateState({ taxYear: 2025 });
el('ptIceBtn').onclick = () => {
  const nextCo2 = state.co2 === 0 ? PRESETS.golf.co2 : state.co2;
  updateState({ powertrain: 'ice', co2: nextCo2 });
  el('co2Input').value = String(state.co2);
};
el('ptBevBtn').onclick = () => {
  updateState({ powertrain: 'bev', co2: 0 });
};
el('priceTypeNetBtn').onclick = () => updateState({ priceType: 'net' });
el('priceTypeGrossBtn').onclick = () => updateState({ priceType: 'grossExclNova' });

el('priceInput').oninput = () => {
  if (!validPrice()) return;
  const cents = parseEuroToCents(el('priceInput').value, state.priceCents);
  updateState({ priceCents: cents });
};
el('co2Input').oninput = () => {
  const val = Number(el('co2Input').value.replace(/[^0-9]/g, '') || 0);
  updateState({ co2: val });
};
el('kwInput').oninput = () => {
  const val = Number(el('kwInput').value.replace(/[^0-9]/g, '') || 1);
  updateState({ kw: val });
};
el('weightInput').oninput = () => {
  const val = Number(el('weightInput').value.replace(/[^0-9]/g, '') || 500);
  updateState({ weightKg: val });
};
el('preOct2020Input').onchange = () => updateState({ preOct2020: el('preOct2020Input').checked });
el('novaExemptInput').onchange = () => updateState({ novaExempt: el('novaExemptInput').checked });
el('usedFactorInput').oninput = () => {
  const val = Number(el('usedFactorInput').value.replace(/[^0-9]/g, '') || 100);
  updateState({ usedFactorPct: val });
};
for (const id of ['priceInput', 'co2Input', 'kwInput', 'weightInput', 'usedFactorInput']) {
  el(id).onblur = () => { if (validPrice()) syncInputsFromState(); };
}

el('pinCompareBtn').onclick = () => {
  compareA = { ...state };
  saveCompareA();
  render();
  showToast(tMap().comparePinned);
};

el('clearCompareBtn').onclick = () => {
  compareA = null;
  saveCompareA();
  render();
};

el('share').onclick = () => copyOrShare(true);
el('copyBtn').onclick = () => copyOrShare(false);
el('printBtn').onclick = () => {
  if (typeof window.print === 'function') window.print();
};

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(langStorageKey, choice);
    else localStorage.removeItem(langStorageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();

syncInputsFromState();
translate();
