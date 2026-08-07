// Headless smoke/math test for rhc_fick_simulator.html — stubs just enough DOM to run it.
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const html = fs.readFileSync('C:/Users/tipco/Documents/Simulator/ICU-sim/rhc_fick_simulator.html', 'utf8');
const src = html.match(/<script>([\s\S]*?)<\/script>/)[1];

// --- DOM stubs -------------------------------------------------------------
const noop = () => {};
const ctx = new Proxy({}, { get: (_, k) => {
  if (k === 'createLinearGradient') return () => ({ addColorStop: noop });
  if (k === 'measureText') return () => ({ width: 10 });
  return noop;
}, set: () => true });

const els = {};
function mkEl(id) {
  const listeners = {};
  const el = {
    id, value: '', textContent: '', innerHTML: '', disabled: false, checked: false,
    min: '0', max: '100', className: '',
    style: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    clientWidth: 600, clientHeight: 300, width: 600, height: 300,
    getContext: () => ctx,
    getAttribute: () => null, setAttribute: noop,
    addEventListener: (t, f) => { (listeners[t] ||= []).push(f); },
    appendChild: noop,
    _fire: (t) => (listeners[t] || []).forEach(f => f.call(el)),
  };
  return el;
}
const document = {
  getElementById: (id) => (els[id] ||= mkEl(id)),
  querySelectorAll: () => [],
  createElement: mkEl,
  body: { appendChild: noop },
};
const sandbox = {
  document, window: { addEventListener: noop, devicePixelRatio: 1 },
  console, Math, isFinite, parseFloat, parseInt, isNaN, Object, Array, JSON,
};
sandbox.globalThis = sandbox;

// expose internals for assertions
vm.runInNewContext(src.replace('})();',
  'globalThis.__calc = calc; globalThis.__st = st; globalThis.__render = render; globalThis.__pre = PRE;})();'), sandbox);

const { __calc: calc, __st: st, __render: render } = sandbox;
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) < tol, `${what}: got ${a}, want ~${b}`);

// --- 1. Fick math against a hand-worked case -------------------------------
Object.assign(st, { vo2Mode: 'meas', vo2: 250, hb: 13, sao2: 98, svo2: 70, diss: false,
                    hr: 75, bsaMode: 'direct', bsaDirect: 1.80, ra: 5, pas: 25, pad: 10,
                    pcwp: 8, sbp: 120, dbp: 80 });
let o = calc();
near(o.cao2, 1.36 * 13 * 0.98, 0.001, 'CaO2');            // 17.326
near(o.cvo2, 1.36 * 13 * 0.70, 0.001, 'CvO2');            // 12.376
near(o.avd, 4.9504, 0.001, 'a-v diff');
near(o.co, 250 / 49.504, 0.001, 'CO');                     // 5.050
near(o.ci, o.co / 1.8, 0.001, 'CI');
near(o.sv, o.co * 1000 / 75, 0.001, 'SV');
near(o.mpap, (25 + 20) / 3, 0.001, 'mPAP');                // 15
near(o.tpg, 15 - 8, 0.001, 'TPG');
near(o.pvr, 7 / o.co, 0.001, 'PVR');                       // ~1.39 WU
near(o.map, (120 + 160) / 3, 0.001, 'MAP');                // 93.33
near(o.svr, (o.map - 5) * 80 / o.co, 0.01, 'SVR');
near(o.papi, 15 / 5, 0.001, 'PAPi');
near(o.cpo, o.map * o.co / 451, 0.001, 'CPO');
near(o.pac, o.sv / 15, 0.001, 'PA compliance');
near(o.rvswi, o.svi * (o.mpap - 5) * 0.0136, 0.001, 'RVSWI');
near(o.pvri, o.tpg / o.ci, 0.001, 'PVRI');
near(o.pvri, o.pvr * o.bsa, 0.001, 'PVRI == PVR x BSA');
near(o.svri, (o.map - 5) * 80 / o.ci, 0.01, 'SVRI');
near(o.svri, o.svr * o.bsa, 0.01, 'SVRI == SVR x BSA');
assert.strictEqual(o.ph, 'none', 'mPAP 15 must not be PH');
// with no shunt Qp must equal Qs exactly, and mixed venous is just the PA sample
assert.strictEqual(o.qp, o.co, 'shunt off -> Qp == CO');
assert.strictEqual(o.qpqs, 1, 'shunt off -> Qp/Qs == 1');
near(o.mvo2, st.svo2, 0.001, 'shunt off -> MVO2 == SvO2');

// --- 2. dissolved O2 --------------------------------------------------------
st.diss = true; st.pao2 = 400;
o = calc();
near(o.cao2, 1.36 * 13 * 0.98 + 0.0031 * 400, 0.001, 'CaO2 with dissolved');
near(o.cvo2, 1.36 * 13 * 0.70 + 0.0031 * 40, 0.001, 'CvO2 with dissolved');
assert.ok(o.co < 5.05, 'dissolved O2 widens a-v diff -> lower Fick CO');
st.diss = false;

// --- 3. VO2 estimators ------------------------------------------------------
Object.assign(st, { vo2Mode: 'lafarge', sex: 'M', age: 60, hr: 80, bsaMode: 'direct', bsaDirect: 1.8 });
near(calc().vo2, 1.8 * (138.1 - 11.49 * Math.log(60) + 0.378 * 80), 0.01, 'LaFarge male');
st.sex = 'F';
near(calc().vo2, 1.8 * (138.1 - 17.04 * Math.log(60) + 0.378 * 80), 0.01, 'LaFarge female');
st.vo2Mode = 'dehmer';
near(calc().vo2, 125 * 1.8, 0.01, 'Dehmer <=70y');
st.age = 75;
near(calc().vo2, 110 * 1.8, 0.01, 'Dehmer >70y');
st.age = 60; st.vo2Mode = 'meas'; st.vo2 = 250;

// Mosteller
st.bsaMode = 'calc'; st.ht = 170; st.wt = 68;
near(calc().bsa, Math.sqrt(170 * 68 / 3600), 0.0001, 'Mosteller BSA');
st.bsaMode = 'direct';

// --- 4. ESC/ERS 2022 classification truth table ----------------------------
// force a known CO so PVR is exactly controllable: VO2 250, avd 5.0 -> CO 5.0
Object.assign(st, { vo2Mode: 'meas', vo2: 250, hb: 13, sao2: 98, svo2: 69.7228, diss: false });
near(calc().co, 5.0, 0.01, 'CO pinned to 5.0');
const phFor = (pas, pad, pcwp) => { Object.assign(st, { pas, pad, pcwp }); return calc(); };

let r = phFor(25, 10, 8);   assert.strictEqual(r.ph, 'none',    'mPAP 15 -> none');
r = phFor(60, 25, 8);       assert.strictEqual(r.ph, 'pre',     `mPAP ${r.mpap.toFixed(0)} PCWP 8 PVR ${r.pvr.toFixed(1)} -> pre`);
r = phFor(40, 20, 22);      assert.strictEqual(r.ph, 'ipc',     `mPAP ${r.mpap.toFixed(0)} PCWP 22 PVR ${r.pvr.toFixed(1)} -> ipc`);
r = phFor(70, 30, 22);      assert.strictEqual(r.ph, 'cpc',     `mPAP ${r.mpap.toFixed(0)} PCWP 22 PVR ${r.pvr.toFixed(1)} -> cpc`);
r = phFor(32, 20, 15);      assert.strictEqual(r.ph, 'unclass', `mPAP ${r.mpap.toFixed(0)} PCWP 15 PVR ${r.pvr.toFixed(1)} -> unclass`);
// boundary: mPAP exactly 20 is NOT PH
r = phFor(30, 15, 8);       near(r.mpap, 20, 0.001, 'boundary mPAP'); assert.strictEqual(r.ph, 'none', 'mPAP == 20 -> not PH');
// boundary: PCWP exactly 15 counts as pre-capillary side
r = phFor(60, 25, 15);      assert.strictEqual(r.ph, 'pre', 'PCWP == 15 -> pre-capillary side');

// --- 4b. shunt / Qp:Qs ------------------------------------------------------
// large ASD: MVO2 (Flamm) 67.5, RA/RV/PA 84, PV 98, Sa 97
Object.assign(st, { vo2Mode: 'meas', vo2: 250, hb: 13.5, sao2: 97, diss: false,
                    bsaMode: 'direct', bsaDirect: 1.8, hr: 80, shuntOn: true,
                    svc: 66, ivc: 72, raSat: 83, rvSat: 84, paSat: 84, pvSat: 98,
                    ra: 7, pas: 38, pad: 15, pcwp: 10, sbp: 120, dbp: 72 });
o = calc();
near(o.mvo2, (3 * 66 + 72) / 4, 0.001, 'Flamm MVO2');                       // 67.5
near(o.co, 250 / (1.36 * 13.5 * (97 - 67.5) / 100 * 10), 0.001, 'Qs');      // systemic
near(o.qp, 250 / (1.36 * 13.5 * (98 - 84) / 100 * 10), 0.001, 'Qp');        // pulmonary
near(o.qpqs, (97 - 67.5) / (98 - 84), 0.001, 'Qp/Qs');                       // 2.107
near(o.qpqs, o.qp / o.co, 0.001, 'Qp/Qs must equal Qp divided by Qs');
assert.ok(o.qp > o.co, 'left-to-right shunt -> Qp exceeds Qs');
// the ratio must be independent of VO2 and Hb (they cancel) — the teaching point
const ratio0 = o.qpqs;
st.vo2 = 400; st.hb = 9;
near(calc().qpqs, ratio0, 1e-9, 'Qp/Qs independent of VO2 and Hb');
st.vo2 = 250; st.hb = 13.5;
// resistances must ride on the right flow
o = calc();
near(o.pvr, o.tpg / o.qp, 0.001, 'PVR uses Qp when a shunt is present');
near(o.svr, (o.map - st.ra) * 80 / o.co, 0.01, 'SVR uses Qs');
// step-ups
near(o.stepA, 83 - 67.5, 0.001, 'atrial step-up');
near(o.stepV, 84 - 83, 0.001, 'ventricular step-up');
near(o.stepG, 84 - 84, 0.001, 'great-vessel step-up');
assert.ok(o.stepA >= 7, 'atrial step-up must clear the 7%p threshold');
// right-to-left: systemic desaturation with no pulmonary step-up
Object.assign(st, { sao2: 84, svc: 60, ivc: 66, raSat: 62, rvSat: 68, paSat: 69, pvSat: 98 });
o = calc();
assert.ok(o.qpqs < 1, `right-to-left dominant -> Qp/Qs < 1 (got ${o.qpqs.toFixed(2)})`);
// PV == PA must not divide by zero
Object.assign(st, { pvSat: 84, paSat: 84 });
o = calc();
assert.ok(!isFinite(o.qp) || isNaN(o.qp), 'PV == PA -> Qp not finite');
assert.ok(!isFinite(o.qpqs) || isNaN(o.qpqs), 'PV == PA -> ratio not finite');
assert.strictEqual(o.ph, 'na', 'unusable Qp -> classification na');
st.shuntOn = false;

// --- 5. degenerate inputs must not blow up ---------------------------------
Object.assign(st, { sao2: 70, svo2: 70 });                       // no a-v difference
o = calc(); assert.ok(!isFinite(o.co) || isNaN(o.co), 'SaO2 == SvO2 -> CO not finite');
assert.strictEqual(o.ph, 'na', 'unusable CO -> na');
Object.assign(st, { sao2: 70, svo2: 85 });                       // reversed (L->R shunt)
o = calc(); assert.ok(!isFinite(o.co) || isNaN(o.co), 'SvO2 > SaO2 -> CO not finite');
Object.assign(st, { sao2: 98, svo2: 70, ra: 0 });
o = calc(); assert.strictEqual(o.papi, Infinity, 'RA 0 -> PAPi Infinity, no crash');
Object.assign(st, { ra: 5, pcwp: 0 });
o = calc(); assert.strictEqual(o.ratio, Infinity, 'PCWP 0 -> ratio Infinity, no crash');
Object.assign(st, { pcwp: 8, pas: 25, pad: 25 });
o = calc(); assert.ok(!isFinite(o.pac) || isNaN(o.pac), 'zero pulse pressure -> PAC not finite');
Object.assign(st, { pad: 10, hb: 2, sao2: 40, svo2: 10, age: 1, hr: 20, pcwp: 50, ra: -5 });
assert.doesNotThrow(() => calc(), 'extreme values must not throw');

// --- 6. full render() end-to-end (catches DOM/runtime errors) --------------
Object.assign(st, { sex: 'M', age: 62, hr: 78, bsaMode: 'calc', ht: 170, wt: 68,
                    vo2Mode: 'lafarge', hb: 13.5, sao2: 97, svo2: 70, diss: false, pao2: 90,
                    ra: 5, pas: 26, pad: 11, pcwp: 9, sbp: 124, dbp: 74, tdOn: false, td: 5 });
assert.doesNotThrow(render, 'render() default state');
['pre', 'ipc', 'cpc', 'unclass', 'none'].forEach(() => {});
[[60, 25, 8], [40, 20, 22], [70, 30, 22], [34, 20, 14], [25, 10, 8]].forEach(([a, b, c]) => {
  Object.assign(st, { pas: a, pad: b, pcwp: c });
  assert.doesNotThrow(render, `render() pas=${a} pad=${b} pcwp=${c}`);
});
st.tdOn = true; st.td = 3.2;  assert.doesNotThrow(render, 'render() with thermodilution');
st.diss = true;               assert.doesNotThrow(render, 'render() with dissolved O2');
st.sao2 = 70; st.svo2 = 75;   assert.doesNotThrow(render, 'render() with unusable Fick');
st.bsaMode = 'direct';        assert.doesNotThrow(render, 'render() with direct BSA');
st.vo2Mode = 'meas';          assert.doesNotThrow(render, 'render() with measured VO2');
Object.assign(st, { sao2: 97, svo2: 70, shuntOn: true, svc: 66, ivc: 72, raSat: 83,
                    rvSat: 84, paSat: 84, pvSat: 98 });
assert.doesNotThrow(render, 'render() with shunt panel on');
st.paSat = 98;                assert.doesNotThrow(render, 'render() with PV == PA (unusable Qp)');
st.paSat = 69; st.sao2 = 84;  assert.doesNotThrow(render, 'render() with right-to-left shunt');
// turning the panel on must not silently move SvO2 away from the Flamm value
render();
near(parseFloat(els['nb-svo2'].value), Math.round((3 * st.svc + st.ivc) / 4), 0.51,
     'SvO2 box tracks Flamm MVO2 while the shunt panel is on');
assert.strictEqual(els['nb-svo2'].disabled, true, 'SvO2 locked while shunt panel is on');

// --- 7. every scenario preset must land in the category it advertises ------
// (asd is 'unclass' on purpose: mPAP is raised by flow, not by resistance)
const WANT = { normal: 'none', pah: 'pre', ipc: 'ipc', cpc: 'cpc', rvf: 'pre',
               shock: 'ipc', highco: 'unclass', pe: 'pre', asd: 'unclass', eisen: 'pre' };
const PRE = sandbox.__pre;
assert.deepStrictEqual(Object.keys(PRE).sort(), Object.keys(WANT).sort(),
  'every preset needs an expected classification');
for (const [k, p] of Object.entries(PRE)) {
  ['hr', 'hb', 'sao2', 'svo2', 'ra', 'pas', 'pad', 'pcwp', 'sbp', 'dbp'].forEach(x => st[x] = p[x]);
  Object.assign(st, { vo2Mode: p.vo2Mode, bsaMode: 'calc', ht: 170, wt: 68, age: 62,
                      sex: 'M', diss: false, tdOn: false, shuntOn: !!p.shunt });
  if (p.shunt) Object.assign(st, p.shunt);
  const c = calc();
  assert.strictEqual(c.ph, WANT[k],
    `preset "${k}": mPAP ${c.mpap.toFixed(0)} PCWP ${st.pcwp} PVR ${c.pvr.toFixed(2)} -> ${c.ph}`);
  assert.ok(isFinite(c.co) && c.co > 0, `preset "${k}" must produce a usable CO`);
  assert.doesNotThrow(render, `preset "${k}" must render`);
}
// the two shunt presets must actually exercise the shunt path
Object.assign(st, PRE.asd, PRE.asd.shunt, { shuntOn: true, bsaMode: 'calc', ht: 170, wt: 68, age: 62, sex: 'M' });
let a = calc();
assert.ok(a.qpqs > 2, `ASD preset should be a large left-to-right shunt (got ${a.qpqs.toFixed(2)})`);
assert.ok(a.pvri < 4, `ASD preset should be operable by PVRI (got ${a.pvri.toFixed(2)})`);
assert.ok(a.stepA >= 7, 'ASD preset should show an atrial step-up');
Object.assign(st, PRE.eisen, PRE.eisen.shunt, { shuntOn: true, bsaMode: 'calc', ht: 170, wt: 68, age: 62, sex: 'M' });
let e = calc();
assert.ok(e.qpqs < 1, `Eisenmenger preset should be right-to-left dominant (got ${e.qpqs.toFixed(2)})`);
assert.ok(e.pvri > 8, `Eisenmenger preset should be inoperable by PVRI (got ${e.pvri.toFixed(2)})`);

console.log('all checks passed');
