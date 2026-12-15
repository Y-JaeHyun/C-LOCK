/* Stage 90 — game engine. One save in localStorage; stages (단계) live in stageN.js as window.S90_STAGES[N].
   Flow per 단계: pick the order of the 9 normal missions → for each: brief (도전 / 패스 / 아이템) → 3·2·1 → mission →
   result → … → boss (no pass, no items) → 단계 결산 (HP rules) → next 단계. */
(() => {
'use strict';

const DEBUG = location.hash === '#debug';
/* test mode (s90/index.html#test): pick any stage's mission and play it alone. Uses its own save key, so real progress
   (and the main menu's summary) are never touched. #debug also turns it on. */
const TEST = location.hash === '#test' || DEBUG;
const SAVE_KEY = TEST ? 's90-test-v1' : 's90-save-v1';
const NORMAL = ['행운', '수리', '타자', '암호', '눈치', '두뇌', '반응', '순서', '지식'];
const BOSS = '보스';
const LAST_STAGE = 9, HP_START = 3, HP_MAX = 5, PASS_PER_STAGE = 2;
/* 최종장 (final.js): rounds 1~4 are stored as stages 10~13 with final: true — no boss, pass, items or HP change */
const FIN_FIRST = LAST_STAGE + 1, FIN_LAST = LAST_STAGE + 4;
const ITEMS = {
  shield:  { icon: '🛡️', name: '방패', start: 3, desc: '도전 직전에 사용을 선언합니다. 실패하더라도 Level이 내려가지 않고 패스로 처리됩니다. 보스 스테이지에선 사용할 수 없습니다.' },
  potion:  { icon: '🧪', name: 'HP 물약', start: 1, desc: 'HP를 1 올려 줍니다. HP가 0이 되는 순간에는 자동으로 사용됩니다.' },
  reality: { icon: '🔴', name: '리얼리티 스톤', start: 1, desc: '미션의 정확한 룰과 문제를 미리 열람한 뒤 30초 안에 도전 여부를 결정합니다.' },
  space:   { icon: '🔷', name: '스페이스 스톤', from: 1, desc: '도전 실패 결과를 확인한 직후 사용하면 실패를 무효로 하고 해당 스테이지를 패스 처리합니다.' },
  mind:    { icon: '🟡', name: '마인드 스톤', from: 2, desc: 'Normal Stage 도전 이전에 사용을 선언하면, 성공 시 보상을 +1 Level 대신 +1 HP로 받습니다.' },
  power:   { icon: '🟣', name: '파워 스톤', from: 3, desc: '도전 시작 전 사용을 선언하면 해당 미션에 걸려 있는 제한 시간이 무제한이 됩니다. (제한 시간이 있는 Normal 미션만)' },
  time:    { icon: '🟢', name: '타임 스톤', from: 4, desc: '도전에 실패했을 경우 시간을 되돌려 동일한 문제로 재도전합니다. 실패 결과 화면에서 사용합니다. (스톤 1개 = 재도전 1번 · 보스 제외)' },
  soul:    { icon: '🟠', name: '소울 스톤', from: 5, desc: '1 HP와 2 LEVEL을 언제든지 상호 교환합니다. 상단의 스톤을 눌러 방향을 고르세요. (스톤 1개 = 교환 1번)' },
  chronos: { icon: '⏳', name: '크로노스의 눈', from: 6, desc: '원래는 배역 2명의 Level·순위를 알게 되는 스톤입니다. 혼자 하는 웹판에서는 다음 보스에 실패해도 그 보스의 보상 아이템을 받습니다. (보스 실패 시 자동 사용 · 스톤 1개 = 1번)' },
  box:     { icon: '📦', name: '슈뢰딩거의 상자', from: 8, desc: '8단계 보스 결과로 받는 상자입니다. 성공하면 희망편, 실패하면 절망편. 9단계 보스 직전에 상자를 열지(YES) 말지(NO) 고릅니다.' },
  caesar:  { icon: '☀️', name: '카이사르의 달력', from: 7, desc: '특정 테마 도전 전에 사용을 선언하고 성공하면, 그 테마의 1~6단계 도전 결과를 모두 패스로 바꿉니다. (실패 −1도, 성공 +1도 0이 됨 · 스톤 1개 = 1번 · 보스 제외)' },
};
const BOX_TXT = {
  hope: '희망편 · 9단계 보스 직전에 고릅니다. YES: 지옥의 룰렛에 도전하면 보스 성공 처리 + 룰렛 재도전 1회 · NO: 9단계 보스 패스 처리',
  despair: '절망편 · 9단계 보스 직전에 고릅니다. YES: 지옥의 룰렛에 도전하면 보스 패스 처리 · NO: 9단계 보스 실패 처리',
};
const R_LABEL = { success: '성공', fail: '실패', pass: '패스', shield: '방패 (패스)', space: '스페이스 스톤 (패스)', hunmin: '진행 중 (훈민정음)' };
const fmtLv = n => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}`;

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STAGES = window.S90_STAGES || {};
function hash(s) { let x = 0x811c9dc5; for (const c of ('s90:' + s)) { x ^= c.charCodeAt(0); x = Math.imul(x, 0x01000193) >>> 0; } return x.toString(36); }
const norm = s => String(s).normalize('NFC').toLowerCase().replace(/\s+/g, '').replace(/[%.,!?'"~·]/g, '');
const rand = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };

/* ------------------------------------------------------------------ state */
function fresh() {
  const items = {}; for (const k in ITEMS) items[k] = ITEMS[k].start || 0;
  return { v: 1, stage: 1, phase: 'order', order: NORMAL.slice(), idx: 0, level: 0, hp: HP_START, items,
    stats: { normalWin: 0, normalFail: 0, bossWin: 0, bossFail: 0, passes: 0 },
    weeks: {}, cur: null, out: false, started: Date.now(), log: [] };
}
let S = load();
function load() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); return s && s.v === 1 ? s : null; } catch (e) { return null; } }
function save() { if (!S) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* private mode: progress only lives in memory */ } }
function wipe() { S = null; try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } }
const week = () => (S.weeks[S.stage] = S.weeks[S.stage] || { results: {}, passes: 0, hp: [] });
const FIN = () => !!S && S.stage >= FIN_FIRST;
const FTHEMES = () => Object.keys((STAGES[FIN_FIRST] || { missions: {} }).missions);
const stLabel = (n = S.stage) => n >= FIN_FIRST ? `최종장 ${n - LAST_STAGE}회차` : `${n}단계`;
const seq = () => FIN() ? S.order.slice() : S.order.concat(BOSS);
const allDone = () => S.idx >= seq().length;
const curType = () => seq()[S.idx];
const mission = t => STAGES[S.stage] && STAGES[S.stage].missions[t];
const weekLevel = () => Object.values(week().results).reduce((a, r) => a + (r.delta || 0), 0);
function log(msg) { S.log.push({ t: Date.now(), stage: S.stage, msg }); if (S.log.length > 300) S.log.shift(); }

/* HP with the potion rule: hitting 0 drinks the potion automatically */
function hurt(n, why) {
  S.hp = Math.max(0, S.hp - n); week().hp.push({ d: -n, why });
  if (S.hp <= 0 && S.items.potion > 0) { S.items.potion--; S.hp = 1; week().hp.push({ d: +1, why: 'HP 물약 자동 사용' }); toast('🧪 HP가 0이 되어 HP 물약이 자동으로 사용됐습니다.'); }
  if (S.hp <= 0) { S.out = true; log('HP 0 · 퇴장'); }
}
function heal(n, why) { const before = S.hp; S.hp = Math.min(HP_MAX, S.hp + n); if (S.hp > before) week().hp.push({ d: S.hp - before, why }); }

/* ------------------------------------------------------------------ HUD */
function hud() {
  const on = !!S && view !== 'home';
  $('#hud').hidden = !on; if (!on) return;
  $('#hStage').innerHTML = FIN() ? `${S.stage - LAST_STAGE}<em>회차 · 최종장</em>` : `${S.stage}<em>단계</em>`;
  const wl = weekLevel();
  $('#hLevel').innerHTML = `${S.level > 0 ? '+' : ''}${S.level}<em>이번 ${FIN() ? '회차' : '단계'} ${wl > 0 ? '+' : ''}${wl}</em>`;
  $('#hHp').innerHTML = Array.from({ length: HP_MAX }, (_, i) => `<i class="${i < S.hp ? '' : 'off'}">♥</i>`).join('');
  $('#hHp').setAttribute('aria-label', `HP ${S.hp} / ${HP_MAX}`);
  const used = week().passes;
  $('#hPass').closest('.stat').hidden = FIN();
  $('#hPass').innerHTML = FIN() ? '' : Array.from({ length: PASS_PER_STAGE }, (_, i) => `<i class="${i < used ? 'used' : ''}"></i>`).join('');
  $('#hPass').setAttribute('aria-label', `패스 ${PASS_PER_STAGE - used}회 남음`);
  $('#hItems').innerHTML = FIN() || S.phase === 'ending' ? '<span class="hint" style="margin:0">최종장 · 패스·아이템 없음</span>' : Object.entries(ITEMS).filter(([k, it]) => it.start || S.items[k] > 0)
    .map(([k, it]) => `<button type="button" class="item ${S.items[k] ? '' : 'zero'}" data-item="${k}" title="${esc(it.name)}">${it.icon}<span>${esc(it.name)}</span><b>${S.items[k]}</b></button>`).join('');
  const res = week().results;
  $('#track').style.gridTemplateColumns = `repeat(${seq().length}, minmax(0, 1fr))`;
  $('#track').innerHTML = seq().map((t, i) => {
    const r = res[t]; return `<div class="slot ${t === BOSS ? 'boss' : ''} ${r ? r.r : ''} ${i === S.idx && S.phase === 'missions' && !r ? 'now' : ''}" title="${t}${r ? ' · ' + R_LABEL[r.r] : ''}">${t}</div>`;
  }).join('');
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-item]'); if (!b) return;
  const k = b.dataset.item, it = ITEMS[k];
  const canDrink = k === 'potion' && S.items.potion > 0 && S.hp < HP_MAX && !S.out && view !== 'play' && view !== 'count';
  const canSoul = k === 'soul' && S.items.soul > 0 && !S.out && view !== 'play' && view !== 'count';
  modal(`<h3>${it.icon} ${esc(it.name)} <small style="color:var(--gold)">× ${S.items[k]}</small></h3><p>${esc(it.desc)}</p>
    ${k === 'potion' && S.hp >= HP_MAX ? '<p class="hint">HP가 최대(5)라 지금은 쓸 수 없습니다.</p>' : ''}
    ${k === 'box' && S.boxKind ? `<p class="hint">📦 ${esc(BOX_TXT[S.boxKind])}</p>` : ''}
    ${canSoul ? `<p class="hint">지금 HP ${S.hp} · Level ${S.level > 0 ? '+' : ''}${S.level}</p>` : ''}
    <div class="btns">${canDrink ? '<button class="btn go" type="button" data-act="drink">지금 사용 (HP +1)</button>' : ''}
      ${canSoul ? `<button class="btn go" type="button" data-act="hp2lv" ${S.hp > 1 ? '' : 'disabled'}>HP 1 → Level +2</button><button class="btn go" type="button" data-act="lv2hp" ${S.hp < HP_MAX ? '' : 'disabled'}>Level 2 → HP +1</button>` : ''}
      <button class="btn ghost" type="button" data-act="close">닫기</button></div>`,
  { drink: () => { S.items.potion--; heal(1, 'HP 물약 사용'); log('HP 물약 사용'); save(); hud(); toast('🧪 HP +1'); },
    hp2lv: () => { if (S.items.soul <= 0 || S.hp <= 1) return; S.items.soul--; hurt(1, '소울 스톤 (HP → Level)'); S.level += 2; log('소울 스톤: HP 1 → Level +2'); save(); hud(); toast('🟠 HP −1 · Level +2'); },
    lv2hp: () => { if (S.items.soul <= 0 || S.hp >= HP_MAX) return; S.items.soul--; S.level -= 2; heal(1, '소울 스톤 (Level → HP)'); log('소울 스톤: Level 2 → HP +1'); save(); hud(); toast('🟠 Level −2 · HP +1'); } });
});
$('#rulesBtn').addEventListener('click', () => modal(`<h3>Stage 90 룰</h3>${rulesHTML()}<div class="btns"><button class="btn ghost" type="button" data-act="close">닫기</button></div>`));
$('#homeLink').addEventListener('click', e => { e.preventDefault(); if (view === 'play' || view === 'count') return; go('home'); });

function rulesHTML() {
  return `<ul>
    <li><b>Normal Stage</b> 9개(행운·수리·타자·암호·눈치·두뇌·반응·순서·지식)를 원하는 순서로 도전합니다. 성공 +1 Level, 실패 −1 Level.</li>
    <li><b>패스</b>는 도전 시작 전에만, 단계마다 최대 ${PASS_PER_STAGE}번. Level 변화 없음.</li>
    <li><b>Boss Stage</b>는 마지막에 고정. 패스·아이템 사용 불가. 성공 +1 Level·+1 HP와 스톤 획득, 실패 −1 Level·−1 HP.</li>
    <li><b>HP</b>는 3에서 시작(최대 5). 단계가 끝났을 때 그 단계 Level 합이 음수면 −1. HP 0이면 퇴장.</li>
    <li><b>아이템</b>: 🛡️ 방패 3회(실패해도 패스 처리), 🧪 HP 물약 1회(HP 0일 때 자동 사용), 🔴 리얼리티 스톤 1회(문제를 미리 보고 30초 안에 결정).</li>
    <li><b>단어 문제</b>(반응 초성게임, 단어 만들기 보스)는 <b>뉴에이스 국어사전</b>(macOS 내장 국어사전) 표제어 기준으로 채점합니다.</li>
    <li>9단계 × 10스테이지 = 90 Stage. 최종 Level이 가장 높은 배역이 최종장에 진출합니다.</li>
    <li><b>최종장</b>은 HP가 남은 채로 9단계까지 완주하면 열립니다. 9개 테마 × 4회차 = 36문제, 성공 +1 Level · 실패 −1 Level. 보스·패스·아이템이 없고 HP는 변하지 않습니다. 4회차까지 마치면 최종 Level이 확정됩니다.</li>
  </ul>`;
}

/* ------------------------------------------------------------------ modal / toast */
let modalActs = {};
function modal(html, acts = {}) { modalActs = acts; const m = $('#modal'); m.innerHTML = `<div class="card" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; const f = m.querySelector('.btn'); if (f) f.focus(); }
function closeModal() { $('#modal').hidden = true; $('#modal').innerHTML = ''; }
$('#modal').addEventListener('click', e => {
  if (e.target.id === 'modal') return closeModal();
  const a = e.target.closest('[data-act]'); if (!a) return;
  const fn = modalActs[a.dataset.act]; closeModal(); if (fn) fn();
});
let toastT = 0;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2600); }

/* ------------------------------------------------------------------ router */
let view = 'home', timer = null;
function stopTimer() { if (timer) { cancelAnimationFrame(timer.raf); clearTimeout(timer.to); timer = null; } }
function go(v, arg) {
  if (TEST && v === 'home') v = 'test';
  stopTimer(); view = v; const el = $('#view');
  el.innerHTML = `<section class="screen">${SCREENS[v](arg)}</section>` + (TEST && v !== 'test' ? testBar(v) : '');
  hud(); window.scrollTo(0, 0);
  if (BIND[v]) BIND[v](arg);
  if (TEST && v !== 'test') { const b = $('#tback'); if (b) b.onclick = () => go('test'); }
}


function resume() {
  if (!S) return go('home');
  if (S.out) return go('out');
  if (S.phase === 'order') return go(STAGES[S.stage] ? 'order' : 'wait');
  if (S.phase === 'weekEnd') return go('weekEnd');
  if (S.phase === 'final') return go('final');
  if (S.phase === 'finIntro') return go('finIntro');
  if (S.phase === 'ending') return go('ending');
  if (allDone()) return finishWeek();
  return go('brief');
}

/* ------------------------------------------------------------------ screens */
const SCREENS = {}, BIND = {};

/* ------------------------------------------------------------------ test mode */
var testOpt = { items: true, reveal: true, history: true };
function testBar(v) {
  const m = S && S.stage && mission(curType && S.order ? curType() : null);
  const rv = testOpt.reveal && v === 'brief' && m ? `<div class="card" style="margin-top:14px;border-color:#f5c542"><b>🧪 정답</b> <span>${esc(m.reveal || (m.text ? m.text.replace(/\n/g, ' ') : '') || '정답이 정해지지 않은 미션입니다 (운·게임형). 규칙대로 진행하세요.')}</span></div>` : '';
  return `${rv}<div style="position:fixed;right:12px;bottom:12px;z-index:60"><button class="btn" type="button" id="tback">🧪 테스트 메뉴</button></div>`;
}
SCREENS.test = () => {
  const stages = Object.keys(STAGES).map(Number).sort((a, b) => a - b);
  const tog = (k, label) => `<button class="toggle" type="button" data-opt="${k}" aria-pressed="${testOpt[k]}">${label}</button>`;
  return `<div class="card"><div class="eyebrow">🧪 테스트 모드 · 진행 기록과 분리되어 저장됩니다</div>
    <h2 style="margin-top:6px">원하는 미션 바로 풀기</h2>
    <p class="hint">단계와 미션을 고르면 그 미션의 브리핑 화면으로 바로 갑니다. 끝나면 왼쪽 아래 「테스트 메뉴」로 돌아오세요.</p>
    <div class="btns" style="flex-wrap:wrap">${tog('items', '아이템·스톤 모두 지급')}${tog('reveal', '브리핑에 정답 표시')}${tog('history', '이전 단계 기록 채우기 (카이사르·지옥의 룰렛용)')}</div>
    <div class="btns" style="flex-wrap:wrap;justify-content:flex-start;margin-top:14px"><button class="btn" type="button" id="tFinGate">9단계 완주 화면 → 최종장 입구 (연습 포함)</button></div>
    ${stages.map(n => `<div style="margin-top:14px"><b>${stLabel(n)}</b><div class="btns" style="flex-wrap:wrap;justify-content:flex-start;margin-top:6px">${(STAGES[n].final ? Object.keys(STAGES[n].missions) : NORMAL.concat(BOSS)).map(t => STAGES[n].missions[t] ? `<button class="btn ${t === BOSS ? 'warn' : ''}" type="button" data-n="${n}" data-t="${t}">${t}<small style="display:block;opacity:.7;font-size:11px">${esc(STAGES[n].missions[t].name || STAGES[n].missions[t].kind)}</small></button>` : '').join('')}</div></div>`).join('')}
    <p class="hint" style="margin-top:18px"><a href="index.html">테스트 모드 끄기 (일반 게임으로)</a> · <a href="../index.html">← 메인 메뉴</a></p></div>`;
};
BIND.test = () => {
  document.querySelectorAll('[data-opt]').forEach(b => b.onclick = () => { testOpt[b.dataset.opt] = !testOpt[b.dataset.opt]; b.setAttribute('aria-pressed', testOpt[b.dataset.opt]); });
  document.querySelectorAll('[data-n]').forEach(b => b.onclick = () => testPlay(+b.dataset.n, b.dataset.t));
  $('#tFinGate').onclick = () => { testPlay(LAST_STAGE, BOSS); NORMAL.concat(BOSS).forEach(x => { week().results[x] = week().results[x] || { r: 'success', delta: 1, at: Date.now() }; }); week().closed = true; S.idx = 10; S.phase = 'final'; save(); go('final'); };
};
function testPlay(n, t) {
  S = fresh(); S.stage = n; S.phase = 'missions';
  if (testOpt.items) { for (const k in ITEMS) S.items[k] = Math.max(1, S.items[k]); S.boxKind = 'hope'; }
  if (testOpt.history) for (let k = 1; k < Math.min(n, FIN_FIRST); k++) {
    const w = S.weeks[k] = { results: {}, passes: 0, hp: [] };
    NORMAL.concat(BOSS).forEach(x => { const r = ['success', 'fail', 'pass'][rand(3)]; const d = r === 'success' ? 1 : r === 'fail' ? -1 : 0; w.results[x] = { r, delta: d, at: Date.now() }; S.level += d; });
  }
  if (STAGES[n].final) { S.order = [t].concat(FTHEMES().filter(x => x !== t)); S.idx = 0; }
  else if (t === BOSS) { S.order = NORMAL.slice(); NORMAL.forEach(x => { week().results[x] = { r: 'pass', delta: 0, at: Date.now() }; }); S.idx = 9; }
  else { S.order = [t].concat(NORMAL.filter(x => x !== t)); S.idx = 0; }
  log(`테스트: ${n}단계 ${t}`); save(); go('brief');
}

SCREENS.home = () => {
  const s = S, hasSave = !!s;
  return `<div class="hero"><div class="eyebrow">SURVIVAL QUIZ SHOW</div><h1>STAGE <b>90</b></h1>
    <p>9단계 × 10스테이지. 행운·수리·타자·암호·눈치·두뇌·반응·순서·지식, 그리고 보스. 순서를 정하고, 도전할지 패스할지 아이템을 쓸지 고르세요.</p></div>
    ${hasSave ? `<div class="save">
      <div class="stat"><small>진행</small><strong>${s.out ? '퇴장' : s.phase === 'ending' ? '최종 확정' : s.phase === 'final' || s.phase === 'finIntro' ? '완주' : stLabel(s.stage)}<em>${s.phase === 'missions' ? (s.idx >= seq().length ? '결산 전' : `${s.idx + 1}/${seq().length}`) : s.phase === 'weekEnd' ? '결산' : ''}</em></strong></div>
      <div class="stat"><small>LEVEL</small><strong>${s.level > 0 ? '+' : ''}${s.level}</strong></div>
      <div class="stat"><small>HP</small><strong>${s.hp} / ${HP_MAX}</strong></div>
      <div class="stat"><small>아이템</small><strong>${Object.entries(ITEMS).filter(([k]) => s.items[k] > 0).map(([k, it]) => it.icon + s.items[k]).join(' ') || '없음'}</strong></div>
    </div>` : ''}
    <div class="btns home-btns">
      ${hasSave ? '<button class="btn go big" type="button" id="cont">이어하기</button><button class="btn big" type="button" id="newg">새로 시작</button>' : '<button class="btn go big" type="button" id="newg">시작하기</button>'}
    </div>
    ${hasSave ? '<div class="btns home-btns"><button class="btn warn" type="button" id="reset">진행 기록 초기화</button></div>' : ''}
    <details class="rules card"><summary>룰 보기</summary>${rulesHTML()}</details>
    <p class="hint" style="text-align:center;margin-top:18px">진행 상황은 이 브라우저에 자동 저장됩니다. · <a href="../index.html">← 메인 메뉴</a></p>`;
};
BIND.home = () => {
  const c = $('#cont'); if (c) c.onclick = resume;
  $('#newg').onclick = () => {
    if (S) return modal('<h3>새로 시작할까요?</h3><p>지금까지의 진행 기록이 지워지고 1단계부터 다시 시작합니다.</p><div class="btns"><button class="btn warn" data-act="yes" type="button">새로 시작</button><button class="btn ghost" data-act="close" type="button">취소</button></div>', { yes: start });
    start();
  };
  const r = $('#reset'); if (r) r.onclick = () => modal('<h3>진행 기록을 초기화할까요?</h3><p>Level, HP, 아이템, 단계 결과가 모두 지워집니다. 되돌릴 수 없습니다.</p><div class="btns"><button class="btn warn" data-act="yes" type="button">초기화</button><button class="btn ghost" data-act="close" type="button">취소</button></div>', { yes: () => { wipe(); go('home'); toast('진행 기록을 초기화했습니다.'); } });
};
function start() { S = fresh(); save(); go('order'); }

/* ---- order: choose the order of the remaining normal missions; boss stays last */
SCREENS.order = () => {
  const done = week().results, mid = S.phase === 'missions';
  return `<div class="card"><div class="eyebrow">${stLabel()} · 도전 순서</div>
    <h2 style="margin-top:6px">${mid ? '남은 미션 순서 바꾸기' : '어떤 순서로 도전할까요?'}</h2>
    <p class="hint">▲▼로 순서를 바꾸세요. ${FIN() ? '최종장은 보스 없이 9문제입니다.' : '보스는 항상 마지막입니다.'}</p>
    <ol class="olist" id="olist">${S.order.map((t, i) => `<li class="orow ${done[t] ? 'done' : ''}" data-i="${i}">
      <span class="n">${String(i + 1).padStart(2, '0')}</span><span class="t">${t}<small>${esc((mission(t) || {}).rules ? mission(t).rules[0] : '')}</small></span>
      <span class="mv"><button type="button" data-mv="-1" aria-label="${t} 위로" ${done[t] || i === 0 || done[S.order[i - 1]] ? 'disabled' : ''}>▲</button><button type="button" data-mv="1" aria-label="${t} 아래로" ${done[t] || i === S.order.length - 1 ? 'disabled' : ''}>▼</button></span></li>`).join('')}
      ${FIN() ? '' : '<li class="orow boss"><span class="n">10</span><span class="t" style="color:var(--pink)">보스<small>패스·아이템 불가</small></span><span></span></li>'}</ol>
    <div class="btns"><button class="btn go big" type="button" id="ogo">${mid ? '이 순서로 계속' : '이 순서로 시작'}</button><button class="btn" type="button" id="oshuf">랜덤 섞기</button></div></div>`;
};
BIND.order = () => {
  $('#olist').onclick = e => {
    const b = e.target.closest('[data-mv]'); if (!b) return;
    const i = +b.closest('.orow').dataset.i, j = i + +b.dataset.mv; [S.order[i], S.order[j]] = [S.order[j], S.order[i]]; save(); go('order');
  };
  $('#oshuf').onclick = () => {
    const done = week().results, free = S.order.filter(t => !done[t]);
    for (let i = free.length - 1; i > 0; i--) { const j = rand(i + 1); [free[i], free[j]] = [free[j], free[i]]; }
    S.order = S.order.filter(t => done[t]).concat(free); save(); go('order');
  };
  $('#ogo').onclick = () => {
    const done = week().results; S.order = S.order.filter(t => done[t]).concat(S.order.filter(t => !done[t]));
    S.idx = S.order.filter(t => done[t]).length; S.phase = 'missions'; log(`순서: ${S.order.join('·')}`); save(); go('brief');
  };
};

/* ---- brief: type, level, short description, then 도전 / 패스 / items */
let declare = { shield: false, mind: false, power: false, caesar: false };
const timed = m => !!(m.time || m.turnTime);
const powered = () => !!(S.cur && S.cur.power);
SCREENS.brief = () => {
  const t = curType(), m = mission(t), boss = t === BOSS, w = week();
  const passLeft = PASS_PER_STAGE - w.passes;
  if (FIN()) return `<div class="card brief"><div class="eyebrow">${stLabel()} · 문제 ${S.idx + 1} / ${seq().length}</div>
    <div class="type">${t}</div>
    <div class="lv">${esc(m.name)} · 제한 시간 ${m.time}초</div>
    <p class="desc">${esc(m.brief)}</p>
    <div class="chips">${m.rules.map(r => `<span>${esc(r)}</span>`).join('')}</div>
    <p class="hint">최종장은 패스·아이템을 쓸 수 없습니다. 성공 +1 Level · 실패 −1 Level · HP 변화 없음</p>
    <div class="btns"><button class="btn go big" type="button" id="bgo">도전</button></div>
    <button class="link" type="button" id="reorder">남은 순서 바꾸기</button></div>`;
  return `<div class="card brief"><div class="eyebrow">${S.stage}단계 · 스테이지 ${S.idx + 1} / 10${boss ? ' · BOSS STAGE' : ''}</div>
    <div class="type ${boss ? 'boss' : ''}">${t}</div>
    <div class="lv">Lv.${m.lv}${m.name ? ' · ' + esc(m.name) : ''}</div>
    <p class="desc">${esc(m.brief)}</p>
    <div class="chips">${m.rules.map(r => `<span>${esc(r)}</span>`).join('')}</div>
    ${m.kind === 'hanoi' && m.example ? hanoiExampleHTML(m) : ''}${m.kind === 'equation' && m.example ? equationExampleHTML(m) : ''}${m.exHTML || ''}
    ${boss ? (m.kind === 'hellroulette' ? hellBriefHTML(m) : `<p class="hint">성공하면 +1 Level · +1 HP · ${ITEMS[STAGES[S.stage].bossReward].icon} ${ITEMS[STAGES[S.stage].bossReward].name} 획득, 실패하면 −1 Level · −1 HP</p>`) : `
    <div class="toggles">
      <button class="toggle" type="button" id="tShield" aria-pressed="${declare.shield}" ${S.items.shield ? '' : 'disabled'}>🛡️ 방패 사용 선언 <small>(${S.items.shield})</small></button>
      ${S.items.mind ? `<button class="toggle" type="button" id="tMind" aria-pressed="${declare.mind}">🟡 마인드 스톤 (성공 시 +1 HP) <small>(${S.items.mind})</small></button>` : ''}
      ${powerToggle(m)}${caesarToggle(t)}
      <button class="toggle" type="button" id="tReality" ${S.items.reality ? '' : 'disabled'}>🔴 리얼리티 스톤으로 미리 보기 <small>(${S.items.reality})</small></button>
    </div>`}
    <div class="btns">${boss && boxKind(m) ? `<button class="btn go big" type="button" id="boxYes">📦 YES · 상자 열고 룰렛 도전</button><button class="btn big" type="button" id="boxNo">NO · 룰렛 없이 보스 ${boxKind(m) === 'hope' ? '패스' : '실패'}</button>` : '<button class="btn go big" type="button" id="bgo">도전</button>'}
      ${boss ? '' : `<button class="btn big" type="button" id="bpass" ${passLeft > 0 ? '' : 'disabled'}>패스 <small>남은 ${passLeft}회</small></button>`}</div>
    ${boss ? '' : '<button class="link" type="button" id="reorder">남은 순서 바꾸기</button>'}</div>`;
};
BIND.brief = () => {
  const t = curType(), boss = t === BOSS, m = mission(t);
  const bg = $('#bgo'); if (bg) bg.onclick = () => challenge(t);
  if (m.kind === 'hanoi' && m.example) bindHanoiExample(m);
  if (boss && boxKind(m)) {
    const kind = boxKind(m), nm = kind === 'hope' ? '희망편' : '절망편';
    $('#boxYes').onclick = () => { S.items.box = 0; log(`슈뢰딩거의 상자 ${nm} · YES`); challenge(t, { box: kind }); };
    $('#boxNo').onclick = () => modal(`<h3>📦 상자를 열지 않을까요?</h3><p>지옥의 룰렛 없이 9단계 보스가 <b>${kind === 'hope' ? '패스' : '실패'}</b> 처리됩니다.${kind === 'hope' ? ' (Level·HP 변화 없음)' : ' (−1 Level · −1 HP)'}</p><div class="btns"><button class="btn warn" data-act="yes" type="button">NO · 열지 않기</button><button class="btn ghost" data-act="close" type="button">취소</button></div>`,
      { yes: () => { S.items.box = 0; S.cur = { type: t, box: kind }; finished = false; log(`슈뢰딩거의 상자 ${nm} · NO`); end(t, kind === 'hope' ? 'pass' : 'fail', `슈뢰딩거의 상자 ${nm} · NO`); } });
  }
  if (FIN()) { $('#reorder').onclick = () => go('order'); return; }
  if (boss) return;
  $('#bpass').onclick = () => doPass(t);
  $('#reorder').onclick = () => go('order');
  $('#tShield').onclick = e => { declare.shield = !declare.shield; e.currentTarget.setAttribute('aria-pressed', declare.shield); };
  bindMind(); bindPower(); bindCaesar();
  $('#tReality').onclick = () => modal(`<h3>🔴 리얼리티 스톤을 쓸까요?</h3><p>${esc(t)} 미션의 문제를 미리 열람하고, 30초 안에 도전할지 패스할지 정합니다. (남은 ${S.items.reality}개)</p><div class="btns"><button class="btn go" data-act="yes" type="button">사용</button><button class="btn ghost" data-act="close" type="button">취소</button></div>`,
    { yes: () => { const m = mission(t); S.items.reality--; S.cur = { type: t, reality: true, pick: m.rounds ? rand(m.rounds.length) : null }; log(`${t}: 리얼리티 스톤`); save(); go('reality'); } });
};
function bindMind() {
  const b = $('#tMind'); if (!b) return;
  b.onclick = () => {
    if (!declare.mind && S.hp >= HP_MAX) toast('HP가 이미 최대(5)라 성공해도 HP가 오르지 않습니다.');
    declare.mind = !declare.mind; b.setAttribute('aria-pressed', declare.mind);
  };
}
const powerToggle = m => S.items.power ? `<button class="toggle" type="button" id="tPower" aria-pressed="${declare.power && timed(m)}" ${timed(m) ? '' : 'disabled'}>🟣 파워 스톤 (제한 시간 무제한)${timed(m) ? '' : ' · 시간 제한 없는 미션'} <small>(${S.items.power})</small></button>` : '';
/* 카이사르의 달력: Level change if this theme's 1~6단계 results all became 패스 */
const caesarDiff = t => { let d = 0; for (let k = 1; k <= 6; k++) { const x = S.weeks[k] && S.weeks[k].results[t]; if (x && (x.r === 'success' || x.r === 'fail')) d -= x.delta || 0; } return d; };
const caesarToggle = t => S.items.caesar && S.stage > 6 ? `<button class="toggle" type="button" id="tCaesar" aria-pressed="${declare.caesar}">☀️ 카이사르의 달력 (성공 시 1~6단계 ${esc(t)} → 패스 · Level ${caesarDiff(t) >= 0 ? '+' : ''}${caesarDiff(t)}) <small>(${S.items.caesar})</small></button>` : '';
function bindCaesar() {
  const b = $('#tCaesar'); if (!b) return;
  b.onclick = () => { declare.caesar = !declare.caesar; b.setAttribute('aria-pressed', declare.caesar); };
}
function bindPower() {
  const b = $('#tPower'); if (!b) return;
  b.onclick = () => { declare.power = !declare.power; b.setAttribute('aria-pressed', declare.power); };
}
function doPass(t) {
  const w = week(); if (w.passes >= PASS_PER_STAGE || t === BOSS) return;
  w.passes++; S.stats.passes++; declare = { shield: false, mind: false, power: false, caesar: false }; record(t, 'pass', 0); log(`${t}: 패스`);
  go('result', { t, r: 'pass' });
}

/* ---- reality stone: preview with a 30 s decision clock */
SCREENS.reality = () => {
  const t = curType(), m = mission(t), w = week(), passLeft = PASS_PER_STAGE - w.passes;
  return `<div class="timer" id="tm"><div class="bar"><i></i></div><div class="sec">30</div></div>
    <div class="card qcard"><div class="tag">🔴 리얼리티 스톤 · ${t} Lv.${m.lv} 미리 보기</div>${preview(t, m)}
      <div class="chips">${m.rules.map(r => `<span>${esc(r)}</span>`).join('')}</div></div>
    <div class="card brief" style="margin-top:14px;padding:18px"><p class="desc" style="margin:0">30초 안에 결정하세요. 시간이 지나면 바로 도전합니다.</p>
      <div class="toggles"><button class="toggle" type="button" id="tShield" aria-pressed="${declare.shield}" ${S.items.shield ? '' : 'disabled'}>🛡️ 방패 사용 선언 <small>(${S.items.shield})</small></button>${S.items.mind ? `<button class="toggle" type="button" id="tMind" aria-pressed="${declare.mind}">🟡 마인드 스톤 (성공 시 +1 HP) <small>(${S.items.mind})</small></button>` : ''}${powerToggle(m)}${caesarToggle(t)}</div>
      <div class="btns"><button class="btn go big" type="button" id="bgo">도전</button><button class="btn big" type="button" id="bpass" ${passLeft > 0 ? '' : 'disabled'}>패스 <small>남은 ${passLeft}회</small></button></div></div>`;
};
BIND.reality = () => {
  const t = curType();
  $('#tShield').onclick = e => { declare.shield = !declare.shield; e.currentTarget.setAttribute('aria-pressed', declare.shield); };
  bindMind(); bindPower(); bindCaesar();
  $('#bgo').onclick = () => challenge(t);
  $('#bpass').onclick = () => { S.cur = null; doPass(t); };
  runTimer(30, () => challenge(t));
};
function preview(t, m) {
  switch (m.kind) {
    case 'roulette': return `<p class="q big">${wheels(m).map((w, i, a) => `${a.length > 1 ? `${i + 1}차 ` : ''}성공 ${w.win}칸 · 실패 ${w.lose}칸`).join(' → ')} 룰렛</p>`;
    case 'category': { const r = m.rounds[(S.cur && S.cur.pick) || 0]; return `<p class="q">캡틴이 외칠 주제</p><div class="cap-word"><b>${esc(r.topic)}</b></div><p class="q">아이엠 그라운드 ${esc(r.topic)} 단어 대기! → 서로 다른 ${esc(r.topic)} ${m.need}개</p>`; }
    case 'ladder': return `<p class="q big">${m.n}명 사다리 · 성공 ${m.win}칸 · 실패 ${m.n - m.win}칸</p><p class="q">내 줄이 성공 칸에 닿으면 성공</p>`;
    case 'asym': { const r = m.rounds[(S.cur && S.cur.pick) || 0]; return `<p class="q">캡틴이 보낼 4개</p><div class="asym-cap">${r.map(x => `<b>${esc(x)}</b>`).join('')}</div><p class="q">숫자는 한글로, 한글은 숫자로 · 같은 값 금지</p>`; }
    case 'seaturtle': return `<p class="q big">${esc(m.situation)}</p>`;
    case 'searchchain': return `<p class="q">주제 ${m.topics.length}개 중 ${m.need}개로 끝말잇기</p><ul class="sc-topics">${m.topics.map(x => `<li>${esc(x.name)}</li>`).join('')}</ul>`;
    case 'typing': return `<div class="target">${esc(m.text).replace(/\n/g, '<br>')}</div>`;
    case 'updown': return `<p class="q big">1~${m.max} 숨은 숫자 하나 · ${m.tries}번 안에 맞히기</p><p class="q">내 숫자가 작으면 UP, 크면 DOWN</p>`;
    case 'oneline': return `<p class="q">모든 선을 한 번씩만 지나 한 번에 그리기</p>${olSVG(m.rounds[(S.cur && S.cur.pick) || 0])}`;
    case 'gobackjump': return `<p class="q big">369 대신 고 · 백 · 점프 · 내 차례 ${m.turns}번 버티기</p><p class="q">고: 그대로 · 백: 방향 반대 · 점프: 다음 숫자 건너뜀 · 차례당 ${m.turnTime}초</p>`;
    case 'lotto': return `<p class="q big">1~${m.max} 중 번호 ${m.size}개 × ${m.sets}세트</p><p class="q">미리 추첨된 당첨 번호와 한 세트라도 ${m.need}개 이상 같으면 성공</p>`;
    case 'hellroulette': return `<p class="q big">등급 룰렛 → 종류 룰렛 → 레벨·단계·테마 룰렛</p>`;
    case 'dicesum': return `<p class="q big">${m.count}~${m.count * 6} 중 숫자 ${m.pick}개를 고른 뒤 주사위 ${m.count}개를 굴립니다</p><p class="q">합이 고른 숫자면 성공</p>`;
    case 'pyramid': return `<p class="q">Target <b class="tgt">${m.target}</b> · 칸 3개를 골라 만드는 조합 ${m.need}개 모두 찾기</p>${pyrHTML(m, true)}`;
    case 'pongdang': return `<p class="q">${[...m.phrase].join('-')}</p><p class="q big">제시어 X- → 다음 음절 · -X → 이전 음절 · ${m.need}번 연속</p>`;
    case 'fivecode': return `<p class="q big">숫자 5개를 말하면 결과값을 알려 줍니다 · 최대 ${m.queries}번</p><p class="q">숨은 규칙을 찾아 테스트 ${m.tests}줄의 결과값을 모두 맞히면 성공</p>`;
    case 'chosung': return `<div class="cho">${esc(m.chosung)}</div>`;
    case 'order': return `${m.html}<div class="pick">${m.items.map(x => `<button type="button" disabled style="opacity:1">${esc(x)}</button>`).join('')}</div>`;
    case 'board': return boardHTML(m, true);
    case 'dice': return `<p class="q big">1~6 중 숫자 ${m.pick}개를 고른 뒤 주사위 1개를 굴립니다</p>`;
    case 'baskin': return `<p class="q big">베스킨라빈스 31 · ${m.first === 'me' ? '당신이 먼저(선공)' : '캡틴이 먼저, 당신은 후공'} · 한 번에 1~${m.max || 4}개</p>${m.noRepeat ? '<p class="q">직전에 상대가 부른 <b>개수와 같은 개수</b>는 부를 수 없음 (어기면 패배)</p>' : ''}`;
    case 'coin': return `<p class="q big">동전 ${m.flips}번의 앞·뒷면을 예측한 뒤 던집니다 · ${m.need}번 이상 맞히면 성공</p>`;
    case 'endword': { const r = m.rounds[(S.cur && S.cur.pick) || 0]; return `<p class="q">캡틴이 말할 단어</p><div class="cap-word"><b>${esc(r.word)}</b></div><p class="q">「${esc([...r.word][0])}」(으)로 끝나는 단어를 말하면 성공</p>`; }
    case 'hanoi': return `<p class="q">주제 <b>${esc(m.theme)}</b> · ${m.lens.map((n, i) => `${i + 1}번 = ${n}글자`).join(' · ')} · ${m.goal + 1}번째 봉으로</p>${hanoiHTML(m, [[], [], []].map((_, i) => i === m.start ? m.lens.map((_, k) => m.lens.length - k) : []), -1)}`;
    default: return m.html;
  }
}

/* ---- challenge: lock in declarations, count down, then the mission */
function challenge(t, extra) {
  const boss = t === BOSS, m = mission(t);
  /* a word-pick drawn for a reality-stone preview stays the same for the real attempt */
  const pick = S.cur && S.cur.type === t && S.cur.pick != null ? S.cur.pick : (m.rounds ? rand(m.rounds.length) : null);
  if (FIN()) declare = { shield: false, mind: false, power: false, caesar: false };
  S.cur = { type: t, shield: !boss && declare.shield && S.items.shield > 0, mind: !boss && declare.mind && S.items.mind > 0,
    power: !boss && declare.power && S.items.power > 0 && timed(m), caesar: !boss && declare.caesar && S.items.caesar > 0, pick, live: true };
  if (S.cur.caesar) { S.items.caesar--; log(`${t}: 카이사르의 달력 선언`); }
  if (S.cur.shield) { S.items.shield--; log(`${t}: 방패 선언`); }
  if (S.cur.mind) { S.items.mind--; log(`${t}: 마인드 스톤 선언`); }
  if (S.cur.power) { S.items.power--; log(`${t}: 파워 스톤 선언`); }
  /* extra flags (box choice, stones kept by a time-stone rewind) are already paid for */
  if (extra) Object.assign(S.cur, extra);
  declare = { shield: false, mind: false, power: false, caesar: false };
  save(); go('count', t);
}
SCREENS.count = () => `<div class="count" aria-live="assertive"><b id="cn">3</b></div>`;
BIND.count = t => {
  let n = 3; const el = $('#cn');
  const tick = () => {
    n--; if (n <= 0) return go('play', t);
    el.textContent = n; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    timer = { to: setTimeout(tick, 900) };
  };
  timer = { to: setTimeout(tick, 900) };
};

/* ---- play */
let finished = false;
SCREENS.play = t => {
  const m = mission(t);
  const tt = powered() ? 0 : m.time || m.turnTime;
  const head = `<div class="timer ${tt ? '' : 'inf'}" id="tm"><div class="bar"><i></i></div><div class="sec">${tt || '∞'}</div></div>`;
  const tag = FIN() ? `<div class="tag">${stLabel()} · ${t}</div>` : `<div class="tag">${S.stage}단계 · ${t} Lv.${m.lv}${S.cur && S.cur.shield ? ' · 🛡️ 방패' : ''}${S.cur && S.cur.mind ? ' · 🟡 마인드' : ''}${powered() ? ' · 🟣 파워 (시간 무제한)' : ''}</div>`;
  switch (m.kind) {
    case 'roulette': return `${head}<div class="card qcard">${tag}<p class="q big" id="rq">${wheels(m).length > 1 ? `1차 룰렛을 돌리세요 <small>(${wheels(m).length}번 연속 성공해야 최종 성공)</small>` : '룰렛을 돌리세요'}</p><div id="wbox">${wheelSVG(wheels(m)[0])}</div><div class="btns" style="justify-content:center"><button class="btn go big" type="button" id="spin">돌리기</button></div></div>`;
    case 'category': { const r = m.rounds[(S.cur && S.cur.pick) || 0];
      return `${head}<div class="card qcard">${tag}<p class="q">캡틴: <b>“아이엠 그라운드 ${esc(r.topic)} 단어 대기!”</b></p><p class="hint" style="margin-top:0">${esc(r.topic)}에 속하는 서로 다른 단어 ${m.need}개를 하나씩 입력하세요 (Enter로 하나씩)</p>
      ${answerBox(`${r.topic} 단어 하나`, '말하기')}<div class="found" id="found"></div></div>`; }
    case 'ladder': return `${head}<div class="card qcard">${tag}<p class="q" id="lq">내 줄을 고르세요 <small>(${m.n}명 · 성공 ${m.win}칸)</small></p>
      <div class="ladder" id="ladder"></div><p class="hint">위쪽 번호를 누르면 사다리를 탑니다. 한 번만 탈 수 있어요.</p></div>`;
    case 'asym': { const r = m.rounds[(S.cur && S.cur.pick) || 0];
      return `${head}<div class="card qcard">${tag}<p class="q">캡틴이 보낸 4개를 <b>숫자↔한글</b>로 바꾸되 <b>다른 값</b>으로 말하세요</p>
      <div class="asym-cap"><small>캡틴</small>${r.map(x => `<b>${esc(x)}</b>`).join('')}</div>
      <div class="asym-me" id="asymMe">${r.map(() => '<span></span>').join('')}</div>
      <div class="asym-pad" id="asymPad">${['1', '2', '3', '4', '5', '일', '이', '삼', '사', '오'].map(k => `<button class="btn" type="button" data-k="${k}">${k}</button>`).join('')}<button class="btn ghost wide" type="button" data-k="⌫">⌫ 지우기</button></div>
      <p class="hint">4개를 누르면 바로 판정합니다. (1~5, 일~오만 사용)</p></div>`; }
    case 'seaturtle': return `${head}<div class="card qcard st">${tag}<p class="q big">${esc(m.situation)}</p>
      <div class="st-log" id="stLog" aria-live="polite"><p class="ph">예/아니오로 답할 수 있는 질문을 해 보세요.</p></div>
      <form class="answer" id="sq" autocomplete="off"><input id="sqi" placeholder="예·아니오 질문" aria-label="질문" enterkeyhint="send"><button class="btn" type="submit">질문</button></form>
      <div class="st-ex">${m.examples.map(x => `<button type="button" class="chip">${esc(x)}</button>`).join('')}</div>
      <div class="st-final"><p class="q">전말 맞히기 <small>(한 줄로, 육하원칙을 떠올리며)</small></p>
      <form class="answer" id="af" autocomplete="off"><input id="ans" placeholder="누가·언제·무엇을·왜·어떻게" aria-label="전말" enterkeyhint="done"><button class="btn go" type="submit">제출</button></form>
      <p class="hint" id="stScore">핵심 ${m.parts.length}개 중 ${m.need}개 이상 맞히면 성공 · 몇 번이든 제출할 수 있어요.</p></div></div>`;
    case 'searchchain': return `${head}<div class="card qcard">${tag}<p class="q">주제 ${m.topics.length}개 중 <b>서로 다른 ${m.need}개</b>로 끝말잇기를 완성하세요</p>
      <ul class="sc-topics">${m.topics.map(x => `<li>${esc(x.name)}</li>`).join('')}</ul>
      <div class="sc-rows" id="scRows">${Array.from({ length: m.need }, (_, i) => `<div class="sc-row" data-i="${i}"><span class="sc-n">${i + 1}</span>
        <select aria-label="${i + 1}번 주제"><option value="">주제 고르기</option>${m.topics.map((x, k) => `<option value="${k}">${esc(x.name)}</option>`).join('')}</select>
        <input aria-label="${i + 1}번 제목" placeholder="제목" autocomplete="off" enterkeyhint="next">
        <label class="sc-own" hidden><input type="checkbox"> 목록에 없지만 이 주제가 맞아요</label><small class="sc-st"></small></div>`).join('')}</div>
      <div class="sc-chain" id="scChain"></div>
      <div class="btns" style="justify-content:center"><button class="btn go big" type="button" id="scGo">완성 제출</button></div>
      <p class="hint">틀려도 시간 안에 다시 낼 수 있습니다. 두음법칙 허용(력→역·녁 등). 천만 영화는 목록으로 확인하고, 나머지 주제는 목록에 없으면 직접 인정 체크를 합니다.</p></div>`;
    case 'typing': return `${head}<div class="card qcard typing">${tag}<p class="q">아래 문장을 그대로 입력하세요</p><div class="target" id="tgt">${esc(m.text).replace(/\n/g, '<br>')}</div>
      <textarea id="ans" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="입력"></textarea>
      ${m.once ? '<div class="btns" style="justify-content:center"><button class="btn go" type="button" id="tsub">제출</button></div><p class="hint">붙여넣기는 막혀 있습니다. 다 쳤으면 제출(또는 Enter) · 틀린 채로 내면 실패입니다.</p>' : '<p class="hint">붙여넣기는 막혀 있습니다. 똑같이 치면 바로 성공합니다.</p>'}</div>`;
    case 'chosung': return `${head}<div class="card qcard">${tag}<p class="q">초성을 보고 단어를 만드세요</p><div class="cho">${esc(m.chosung)}</div>${answerBox('단어', '제출')}<p class="hint">한 번만 제출할 수 있습니다. ${esc(m.dict || '국어사전')}에 있는 단어만 정답입니다.</p></div>`;
    case 'order': return `${head}<div class="card qcard">${tag}${m.html}<div class="pick" id="pick">${m.items.map((x, i) => `<button type="button" data-i="${i}">${esc(x)}</button>`).join('')}</div>
      <div class="picked" id="picked"><span class="ph">순서대로 누르세요</span></div><div class="btns" style="justify-content:center"><button class="btn" type="button" id="oclr">다시 고르기</button><button class="btn go" type="button" id="osub" disabled>제출</button></div><p class="hint">한 번만 제출할 수 있습니다. 검색해도 됩니다.</p></div>`;
    case 'board': return `${head}<div class="card qcard">${tag}<p class="q">${m.prompt || `글자판의 글자로 <b>세 글자 단어 ${m.need}개</b>를 만드세요`}</p>${boardHTML(m, false)}
      ${answerBox(m.placeholder || '세 글자 단어', '내기')}<div class="btns" style="justify-content:center;margin-top:10px"><button class="btn ghost" type="button" id="bclr">지우기</button></div>
      <div class="found" id="found"></div><p class="hint">글자를 눌러 고르거나 직접 입력하세요. ${esc(m.boardHint || `${m.dict || '국어사전'}에 있는 단어만 인정됩니다.`)}</p></div>`;
    case 'dice': return `${head}<div class="card qcard">${tag}<p class="q big">숫자 ${m.pick}개를 고르고 주사위를 굴리세요</p>
      <div class="pick" id="dpick">${[1, 2, 3, 4, 5, 6].map(n => `<button type="button" data-n="${n}" aria-pressed="false">${n}</button>`).join('')}</div>
      <div class="die" id="die" aria-live="polite">${dieFace(0)}</div>
      <div class="btns" style="justify-content:center"><button class="btn go big" type="button" id="roll" disabled>굴리기 <small id="dleft">${m.pick}개 더 고르세요</small></button></div></div>`;
    case 'dicesum': return `${head}<div class="card qcard">${tag}<p class="q big">주사위 ${m.count}개의 합으로 나올 숫자 ${m.pick}개를 고르세요</p>
      <div class="pick sumpick" id="dpick">${Array.from({ length: m.count * 5 + 1 }, (_, i) => i + m.count).map(n => `<button type="button" data-n="${n}" aria-pressed="false">${n}</button>`).join('')}</div>
      <div class="dice3" id="dice3">${Array.from({ length: m.count }, () => `<div class="die">${dieFace(0)}</div>`).join('')}</div><p class="dsum" id="dsum">&nbsp;</p>
      <div class="btns" style="justify-content:center"><button class="btn go big" type="button" id="roll" disabled>굴리기 <small id="dleft">${m.pick}개 더 고르세요</small></button></div></div>`;
    case 'pyramid': return `${head}<div class="card qcard">${tag}<p class="q">칸 3개를 순서대로 골라 <b class="tgt">${m.target}</b> 만들기 · 가능한 조합 <b>${m.need}개</b>를 모두</p>
      ${pyrHTML(m)}<div class="pyr-now" id="pyrNow">칸을 순서대로 3개 누르세요</div>
      <div class="btns" style="justify-content:center"><button class="btn ghost" type="button" id="pyrClr">지우기</button><button class="btn go" type="button" id="pyrGo" disabled>제출</button></div>
      <div class="found" id="found"></div><p class="hint">첫 칸의 부호는 무시 · × ÷ 먼저 계산 · 같은 칸 두 번 금지 · 틀린 조합을 내면 실패</p></div>`;
    case 'pongdang': return `${head}<div class="card qcard">${tag}<p class="q pd-phrase">${[...m.phrase].join('-')}</p>
      <div class="pd-now"><small id="pdHint">준비</small><b id="pdQ">…</b></div><div class="pd-dots" id="pdDots">${Array.from({ length: m.need }, () => '<i></i>').join('')}</div>
      <div class="pd-btns" id="pdBtns">${[...new Set(m.phrase)].map(x => `<button class="btn" type="button" data-s="${x}">${x}</button>`).join('')}</div>
      <p class="hint">X- 이면 다음 음절, -X 이면 이전 음절 · 답이 둘이면 둘 다 누르기 · 제시어마다 ${m.turnTime}초</p></div>`;
    case 'timerace': return `${head}<div class="card qcard">${tag}<p class="q">${m.tasks.length}개 미션을 <b>${m.time}초</b> 안에 모두 완수 · 순서 자유 · 다시 제출하면 마지막 것만 인정</p></div>
      ${m.tasks.map((k, i) => `<div class="card tr-card" id="tr${i}"><div class="tr-h"><b>${esc(k.key)}</b><span class="tr-st" id="trS${i}">${k.type === 'spin' ? '아직 안 돌림' : '미제출'}</span></div>${trBody(k, i)}</div>`).join('')}`;
    case 'updown': return `${head}<div class="card qcard">${tag}<p class="q">1~${m.max} 중 숨은 숫자 하나 · <b>${m.tries}번</b> 안에 맞히기</p>
      <div class="ud-log" id="udLog"><span class="ph">아직 부른 숫자가 없습니다</span></div>
      <form class="answer" id="af" autocomplete="off"><input id="ans" inputmode="numeric" maxlength="3" placeholder="1~${m.max}" aria-label="숫자" enterkeyhint="done"><button class="btn go" type="submit">확인 <small id="udLeft">${m.tries}번 남음</small></button></form>
      <p class="hint">내 숫자가 표적보다 작으면 <b>UP</b>, 크면 <b>DOWN</b></p></div>`;
    case 'oneline': return `${head}<div class="card qcard">${tag}<p class="q">모든 선을 <b>한 번씩만</b> 지나도록 한 번에 그리세요</p>
      <div class="ol" id="ol">${olSVG(m.rounds[(S.cur && S.cur.pick) || 0], true)}</div><p class="hint" id="olMsg">시작할 점을 누르세요. 점을 차례로 누르거나, 누른 채로 이어 그으세요.</p>
      <div class="btns" style="justify-content:center"><button class="btn ghost" type="button" id="olUndo">한 칸 취소</button><button class="btn" type="button" id="olReset">처음부터</button></div></div>`;
    case 'gobackjump': return `${head}<div class="card qcard">${tag}<p class="q">369 대신 <b>고 · 백 · 점프</b> · 내 차례 <b>${m.turns}번</b> 버티면 승리</p>
      <div class="gbj-now"><small id="gbjWho">시작</small><b id="gbjSay">1부터</b></div>
      <div class="bk-log" id="gbjLog"></div>
      <p class="hint" id="gbjTurn">당신이 먼저</p>
      <div class="gbj-btns" id="gbjBtns"></div>
      <p class="hint">3·6·9가 들어간 숫자 차례엔 숫자 대신 <b>고</b>(그대로) · <b>백</b>(방향 반대) · <b>점프</b>(다음 숫자 건너뜀). 1 아래로는 내려가지 않고 방향이 바뀝니다.</p></div>`;
    case 'lotto': return `${head}<div class="card qcard">${tag}<p class="q">번호 ${m.size}개씩 ${m.sets}세트를 고르세요 <small>(당첨 번호는 이미 추첨됨)</small></p>
      <div class="lt-sets" id="ltSets"></div>
      <div class="lt-grid" id="ltGrid">${Array.from({ length: m.max }, (_, i) => `<button type="button" data-n="${i + 1}" aria-pressed="false">${i + 1}</button>`).join('')}</div>
      <div class="btns lt-tools"><button class="btn" type="button" id="ltAuto">이 세트 자동</button><button class="btn" type="button" id="ltAll">빈 세트 모두 자동</button><button class="btn ghost" type="button" id="ltClr">이 세트 지우기</button></div>
      <div class="btns" style="justify-content:center"><button class="btn go big" type="button" id="ltGo" disabled>추첨 결과 보기</button></div><div id="ltRes" aria-live="polite"></div></div>`;
    case 'hunmin': return `${head}<div class="card qcard">${tag}${m.html}
      <div class="hm-box"><p>지금부터 <b>${S.stage}단계 보스가 끝날 때까지</b>, 입력한 답에 외래어가 섞이면 그 순간 실패입니다.</p>
        <ul><li>맞힌 정답은 검사하지 않습니다. (정답 자체가 외래어여도 괜찮아요)</li><li>틀린 답·오타에 외래어가 있으면 실패</li><li>정답을 낼 때 쓰는 영어 알파벳은 허용</li></ul>
        <p class="hint">외래어 예: ${esc(m.examples.join(', '))} …</p></div>
      <div class="btns" style="justify-content:center"><button class="btn go big" type="button" id="hmGo">훈민정음 시작</button></div></div>`;
    case 'hellroulette': return `${head}<div class="card qcard">${tag}${hellGradeHTML(m)}<div class="hr-log" id="hrLog"></div><div id="hrStep"></div></div>`;
    case 'multi': return `${head}<div class="card qcard">${tag}${m.html}
      <form id="mf" class="multi" autocomplete="off">${m.fields.map((f, i) => `<label><span>${esc(f.label)}</span><input data-i="${i}" placeholder="${esc(f.placeholder || '')}" aria-label="${esc(f.label)}" enterkeyhint="${i < m.fields.length - 1 ? 'next' : 'done'}"></label>`).join('')}
      <button class="btn go" type="submit">제출</button></form><p class="hint" id="mfMsg">${m.fields.length}칸 모두 맞아야 성공 · ${m.retry ? '틀리면 시간 안에 다시' : '한 번만 제출'}</p></div>`;
    case 'fivecode': return `${head}<div class="card qcard">${tag}<p class="q">숫자 5개를 말하면 <b>결과값</b>을 알려 줍니다 · 숨은 규칙을 찾으세요</p>
      <div class="fc-log" id="fcLog" aria-live="polite"><p class="ph">아직 말한 숫자가 없습니다.</p></div>
      <form id="fq" autocomplete="off"><div class="fc-in">${[0, 1, 2, 3, 4].map(i => `<input inputmode="numeric" maxlength="12" enterkeyhint="${i < 4 ? 'next' : 'send'}" aria-label="${i + 1}번째 숫자" data-i="${i}">`).join('')}</div>
      <button class="btn" type="submit" id="fqb">숫자 말하기 <small id="fqLeft">${m.queries}번 남음</small></button></form>
      <div class="fc-test"><p class="q">정답 제출 <small>(아래 ${m.tests}줄의 결과값 · 1회)</small></p><div id="fcTests"></div>
      <div class="btns" style="justify-content:center"><button class="btn go" type="button" id="fcGo">정답 제출</button></div>
      <p class="hint">숫자는 0 이상 정수(최대 12자리) · 결과값 ${m.tests}개를 모두 맞히면 성공</p></div></div>`;
    case 'baskin': return `${head}<div class="card qcard">${tag}<p class="q">베스킨라빈스 31 · 당신은 <b>${m.first === 'me' ? '선공' : '후공'}</b> · <b>31</b>을 부르면 패배${m.noRepeat ? '<br><small>상대가 직전에 부른 개수와 같은 개수 금지</small>' : ''}</p>
      <div class="bk-now"><small>마지막 숫자</small><b id="bkNow">0</b></div>
      <div class="bk-log" id="bkLog"></div>
      <p class="hint" id="bkTurn">${m.first === 'me' ? '내 차례' : '캡틴 차례…'}</p>
      <div class="bk-btns" id="bkBtns" style="grid-template-columns:repeat(${m.max === 3 ? 3 : 2},minmax(0,1fr))"></div></div>`;
    case 'hanoi': return `${head}<div class="card qcard">${tag}<p class="q">주제 <b>${esc(m.theme)}</b> · 블럭을 <b>${m.goal + 1}번째 봉</b>으로 모두 옮기세요</p>
      <div class="chips">${m.lens.map((n, i) => `<span>${i + 1}번 = ${n}글자</span>`).join('')}<span>같은 단어 다시 쓰기 금지</span></div>
      <div class="hanoi" id="hanoi"></div>
      <form class="answer" id="af" autocomplete="off" hidden><input id="ans" aria-label="단어" enterkeyhint="done"><button class="btn go" type="submit">옮기기</button><button class="btn ghost" type="button" id="hcancel">취소</button></form>
      <p class="hint" id="hmsg">옮길 블럭이 있는 봉을 누르세요.</p>
      <div class="found" id="used"></div></div>`;
    case 'coin': return `${head}<div class="card qcard">${tag}<p class="q big">동전 ${m.flips}번의 앞·뒷면을 예측하세요</p>
      <div class="coins" id="coins">${Array.from({ length: m.flips }, (_, i) => `<div class="cslot"><small>${i + 1}회</small><div class="coin" id="c${i}"><span>?</span></div>
        <div class="seg" data-i="${i}"><button type="button" data-v="H" aria-pressed="false">앞</button><button type="button" data-v="T" aria-pressed="false">뒤</button></div></div>`).join('')}</div>
      <div class="btns" style="justify-content:center"><button class="btn go big" type="button" id="toss" disabled>던지기 <small id="cleft">${m.flips}개 더 예측하세요</small></button></div>
      <p class="hint">${m.flips}번 중 ${m.need}번 이상 맞히면 성공</p></div>`;
    case 'endword': { const r = m.rounds[(S.cur && S.cur.pick) || 0];
      return `${head}<div class="card qcard">${tag}<p class="q">캡틴이 말한 단어의 <b>첫 글자로 끝나는</b> 단어를 말하세요</p>
      <div class="cap-word"><small>캡틴</small><b>${esc(r.word)}</b></div>${answerBox(`「${[...r.word][0]}」(으)로 끝나는 단어`, '말하기')}
      <p class="hint">${esc(m.dict || '국어사전')}에 있는 단어만 인정 · 틀리면 시간 안에 다시 말할 수 있습니다.</p></div>`; }
    case 'equation': return `${head}<div class="card qcard">${tag}${m.image ? `<p class="q">퍼즐 속 숫자로 <b class="tgt">${m.target}</b>을(를) 만드세요 · 같은 색깔 = 같은 숫자</p>
      <div class="puz" id="puz"><img src="${esc(m.image)}" alt="흩어진 퍼즐 조각. 빨강·청록·보라·검정 숫자 조각이 섞여 있다"></div><p class="hint">사진을 누르면 크게 볼 수 있습니다.</p>` : m.html}
      ${answerBox('예: (1 + 2) × 3', '제출')}<div class="eq-now" id="eqNow">&nbsp;</div>
      <div class="keys" id="keys">${['7', '8', '9', '+', '(', '4', '5', '6', '−', ')', '1', '2', '3', '×', '⌫', '0', '÷', 'C'].map(k => `<button class="btn" type="button" data-k="${k}">${k}</button>`).join('')}</div></div>`;
    default: return `${head}<div class="card qcard">${tag}${m.html}${answerBox(m.placeholder || '정답', '제출')}${m.once ? '<p class="hint">한 번 틀리면 실패입니다.</p>' : ''}</div>`;
  }
};
const pyrHTML = (m, still) => `<div class="pyr">${[...new Set(m.cells.map(c => c.row))].map(r => `<div class="pyr-row">${m.cells.map((c, i) => c.row !== r ? '' : `<${still ? 'div' : 'button type="button"'} class="hex" data-i="${i}"><small>${c.id}</small>${c.op} ${c.n}</${still ? 'div' : 'button'}>`).join('')}</div>`).join('')}</div>`;
/* TIME RACE panels: spin (roulette until success), order, typing, answer */
const trBody = (k, i) => {
  const form = (ph, im) => `<form class="answer tr-ans" data-i="${i}" autocomplete="off"><input placeholder="${esc(ph)}" aria-label="${esc(k.key)} 답" ${im ? `inputmode="${im}"` : ''} enterkeyhint="done"><button class="btn go" type="submit">제출</button></form>`;
  if (k.type === 'spin') return `<p class="q">성공 ${k.win} · 실패 ${k.lose} 룰렛 · 성공이 나올 때까지</p><div class="tr-wheel">${wheelSVG(k)}</div><div class="btns" style="justify-content:center"><button class="btn go" type="button" id="trSpin">돌리기</button></div>`;
  if (k.type === 'order') return `${k.html}<div class="pick" id="trPick">${k.items.map((x, j) => `<button type="button" data-j="${j}">${esc(x)}</button>`).join('')}</div><div class="picked" id="trPicked"><span class="ph">순서대로 누르세요</span></div><div class="btns" style="justify-content:center"><button class="btn" type="button" id="trOclr">다시 고르기</button><button class="btn go" type="button" id="trOgo" disabled>제출</button></div>`;
  if (k.type === 'typing') return `<p class="q">아래 문장을 그대로</p><div class="target">${esc(k.text)}</div>${form('문장 입력')}`;
  return `${k.html}${form(k.placeholder || '정답', k.numeric ? 'decimal' : '')}`;
};
const olPos = (g, i) => [12 + (i % g.C) * 28, 12 + Math.floor(i / g.C) * 28];
const olSVG = (g, live) => `<svg class="olsvg" viewBox="0 0 ${24 + (g.C - 1) * 28} ${24 + (g.R - 1) * 28}" role="img" aria-label="점 ${g.R * g.C}개, 선 ${g.E.length}개 한붓그리기 도형">${g.E.map(([a, b]) => { const [x1, y1] = olPos(g, a), [x2, y2] = olPos(g, b); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" data-k="${a < b ? `${a}-${b}` : `${b}-${a}`}"/>`; }).join('')}${Array.from({ length: g.R * g.C }, (_, i) => { const [x, y] = olPos(g, i); return `<circle class="nd" cx="${x}" cy="${y}" r="${live ? 4.2 : 3.4}" data-n="${i}"/>`; }).join('')}</svg>`;
const answerBox = (ph, label) => `<form class="answer" id="af" autocomplete="off"><input id="ans" placeholder="${esc(ph)}" aria-label="${esc(ph)}" enterkeyhint="done"><button class="btn go" type="submit">${label}</button></form>`;
const boardHTML = (m, isStatic) => `<div class="board ${isStatic ? 'static' : ''} ${m.cols ? 'wide' : ''}" id="board" ${m.cols ? `style="--cols:${m.cols}"` : ''}>${m.board.map((c, i) => `<button type="button" data-i="${i}" ${isStatic ? 'disabled' : ''}>${esc(c)}</button>`).join('')}</div>`;

BIND.play = t => {
  const m = mission(t); finished = false;
  if (m.time && !powered()) runTimer(m.time, () => {
    /* time's up: a typed but unsent answer still counts as the one submission */
    const inp = $('#ans');
    if (inp && inp.value.trim() && (m.kind === 'answer' || m.kind === 'chosung')) return judge(t, inp.value, true);
    if (inp && inp.value.trim() && m.kind === 'endword' && endwordOK(m, inp.value) === true) return end(t, 'success', `시간 종료 직전 「${norm(inp.value)}」`);
    if (m.kind === 'category' && PLAY.category.last && PLAY.category.last(true)) return;
    if (m.kind === 'pyramid') return end(t, 'fail', `시간 초과 · 찾은 조합 ${PLAY.pyramid.n()}/${m.need}`);
    if (m.kind === 'timerace') return end(t, 'fail', `시간 초과 · ${PLAY.timerace.report()}`);
    if (m.kind === 'multi' && PLAY.multi.grade && PLAY.multi.grade().every(Boolean)) return end(t, 'success', '시간 종료 직전 정답');
    if (m.kind === 'fivecode') { if ([...document.querySelectorAll('#fcTests input')].every(x => /^\d+$/.test(x.value.trim()))) return PLAY.fivecode.grade(true); return end(t, 'fail', '시간 초과'); }
    if (m.kind === 'seaturtle' && inp && inp.value.trim() && PLAY.seaturtle.score(inp.value).length >= m.need) return end(t, 'success', '시간 종료 직전 제출');
    end(t, 'fail', '시간 초과');
  });
  const inp = $('#ans'); if (inp) setTimeout(() => inp.focus(), 50);
  PLAY[m.kind](t, m);
};
const dieFace = n => {
  const P = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[n] || [];
  return `<div class="pips ${n ? '' : 'blank'}">${Array.from({ length: 9 }, (_, i) => `<i class="${P.includes(i) ? 'on' : ''}"></i>`).join('')}</div>${n ? '' : '<span>?</span>'}`;
};
/* still = a picture only (the rule example): plain divs, no tap targets */
const hanoiHTML = (m, pegs, sel, still) => `<div class="pegs ${still ? 'mini' : ''}">${pegs.map((pg, i) => `<${still ? 'div' : 'button type="button"'} class="peg ${sel === i ? 'sel' : ''}" ${still ? '' : `data-p="${i}"`} aria-label="${i + 1}번째 봉${pg.length ? ', 맨 위 ' + pg[pg.length - 1] + '번' : ', 비어 있음'}">
  <span class="rod"></span>${pg.map((d, k) => `<span class="disk d${d} ${sel === i && k === pg.length - 1 ? 'up' : ''}" style="--w:${30 + d * 22}%">${d}번 · ${m.lens[d - 1]}글자</span>`).join('')}<em>${i + 1}${i === m.goal ? ' 🎯' : ''}</em></${still ? 'div' : 'button'}>`).join('')}</div>`;
/* Hanoi rule example: a worked solve on a different theme, stepped with ◀ ▶ */
function hanoiExampleHTML(m) {
  const ex = m.example;
  return `<div class="ex" id="hex"><div class="ex-h">예시 · 주제가 <b>‘${esc(ex.theme)}’</b>라면</div>
    <div id="hexPic"></div><p class="ex-cap" id="hexCap"></p><div class="found" id="hexUsed"></div>
    <div class="ex-nav"><button class="btn ghost" type="button" id="hexPrev">◀ 이전</button><span id="hexNo"></span><button class="btn" type="button" id="hexNext">다음 ▶</button></div>
    <div class="ex-how"><b>조작</b> 옮길 블럭이 있는 봉 누르기 → 놓을 봉 누르기 → 단어 입력 후 ‘옮기기’</div>
    <div class="ex-no"><b>이러면 안 옮겨져요</b> (실패는 아니고, 시간 안에 다시 하면 됩니다)<ul>${ex.wrong.map(([a, b]) => `<li><span>✕ ${esc(a)}</span><small>${esc(b)}</small></li>`).join('')}</ul></div></div>`;
}
function equationExampleHTML(m) {
  const ex = m.example;
  return `<div class="ex"><div class="ex-h">예시 · 목표 숫자 <b>${ex.target}</b></div>
    <div class="puz static"><img src="${esc(ex.image)}" alt="예시 퍼즐 조각: 빨강 13, 청록 5, 보라 9, 검정 3이 흩어져 있다"></div>
    <p class="ex-cap">조각을 맞춰 보면 <b>${esc(ex.numbers)}</b><br>정답 예: <b>${esc(ex.answer)} = ${ex.target}</b></p>
    <div class="ex-how"><b>방법</b> 조각에 숨은 숫자를 찾아 + − × ÷ 와 괄호로 목표 숫자를 만든 뒤 제출합니다. 계산이 맞지 않으면 시간 안에 다시 낼 수 있어요.</div></div>`;
}
function bindHanoiExample(m) {
  const ex = m.example, n = ex.moves.length; let k = 0;
  const draw = () => {
    const pegs = [[], [], []]; pegs[m.start] = m.lens.map((_, i) => m.lens.length - i);
    ex.moves.slice(0, k).forEach(([a, b]) => pegs[b].push(pegs[a].pop()));
    $('#hexPic').innerHTML = hanoiHTML(m, pegs, -1, true);
    let cap;
    if (k === 0) cap = `시작: 블럭 ${m.lens.length}개가 <b>${m.start + 1}번째 봉</b>에 있어요. 모두 <b>🎯 ${m.goal + 1}번째 봉</b>으로 옮기면 성공.`;
    else {
      const [a, b, w] = ex.moves[k - 1], d = pegs[b][pegs[b].length - 1];
      cap = `${a + 1}번 봉 → ${b + 1}번 봉 · <b>${d}번 블럭</b>은 ${m.lens[d - 1]}글자 → “<b>${esc(w)}</b>” ✓${k === n ? `<br><b class="ok">${n}번 만에 완성!</b>` : ''}`;
    }
    $('#hexCap').innerHTML = cap;
    $('#hexUsed').innerHTML = k ? `<small>말한 단어</small>${ex.moves.slice(0, k).map(x => `<span>${esc(x[2])}</span>`).join('')}` : '';
    $('#hexNo').textContent = `${k} / ${n}`;
    $('#hexPrev').disabled = k === 0; $('#hexNext').textContent = k === n ? '처음부터 ↺' : '다음 ▶';
  };
  $('#hexPrev').onclick = () => { if (k > 0) { k--; draw(); } };
  $('#hexNext').onclick = () => { k = k === n ? 0 : k + 1; draw(); };
  draw();
}
/* ---- 훈민정음 (9단계 반응): from its start until that stage's boss ends, a wrong answer holding a loanword fails it */
let hunminNote = '';
function hunminCheck(text, ok) {
  const h = S && S.hunmin; if (!h || ok) return;
  const m = STAGES[h.stage] && STAGES[h.stage].missions[h.type]; if (!m || !m.words) return;
  const cs = [...norm(text)], H = new Set(m.words);
  for (let i = 0; i < cs.length; i++) for (let j = i + 2; j <= Math.min(cs.length, i + 8); j++) {
    const w = cs.slice(i, j).join(''); if (H.has(hash(w))) return hunminSettle('fail', `「${w}」 입력 (${curType()})`);
  }
}
function hunminSettle(outcome, why) {
  const h = S.hunmin; if (!h) return; S.hunmin = null;
  const x = S.weeks[h.stage] && S.weeks[h.stage].results[h.type]; if (!x) return;
  let r = outcome, d = 0;
  if (outcome === 'success' && h.mind) { heal(1, `${h.type} 성공 · 마인드 스톤`); x.mind = true; S.stats.normalWin++; }
  else if (outcome === 'success') { d = 1; S.stats.normalWin++; }
  else if (h.shield) r = 'shield';
  else { d = -1; S.stats.normalFail++; }
  S.level += d; x.r = r; x.delta = d; x.why = why;
  if (h.caesar && r === 'success') applyCaesar(h.type, x);
  log(`${h.type}(훈민정음): ${R_LABEL[r]} · ${why}`);
  hunminNote = r === 'success' ? `🗣️ 훈민정음 성공 · 끝까지 외래어를 쓰지 않았습니다 (${x.mind ? '🟡 +1 HP' : '+1 Level'}${x.caesar ? ` · ☀️ 1~6단계 ${h.type} → 패스 (Level ${fmtLv(x.caesar.d)})` : ''})`
    : r === 'shield' ? `🗣️ 훈민정음 실패 · ${why} → 🛡️ 방패로 패스 처리` : `🗣️ 훈민정음 실패 · ${why} (−1 Level)`;
  if (r !== 'success') toast(hunminNote);
  save(); if (view !== 'boot') hud();
}
function applyCaesar(t, wr) {
  let n = 0, d = 0;
  for (let k = 1; k <= 6; k++) { const x = S.weeks[k] && S.weeks[k].results[t]; if (x && (x.r === 'success' || x.r === 'fail')) { d -= x.delta || 0; x.r = 'pass'; x.delta = 0; x.caesar = true; n++; } }
  S.level += d; wr.caesar = { n, d }; log(`카이사르의 달력: 1~6단계 ${t} ${n}개 → 패스 (Level ${fmtLv(d)})`);
}

/* ---- 지옥의 룰렛 (9단계 보스) */
let hellInfo = null;
const boxKind = m => m.kind === 'hellroulette' && S.items.box > 0 && S.boxKind ? S.boxKind : null;
const comboTxt = c => `${c[0]}성공${c[1] ? c[1] + '패스' : ''}${c[2] ? c[2] + '실패' : ''}`;
const hellName = tg => tg.w ? `${tg.w}단계` : `테마 ${tg.t}`;
const hellRecs = tg => tg.w ? Object.entries((S.weeks[tg.w] || { results: {} }).results).map(([t, x]) => ({ k: tg.w, t, x }))
  : Array.from({ length: 8 }, (_, i) => i + 1).map(k => ({ k, t: tg.t, x: S.weeks[k] && S.weeks[k].results[tg.t] })).filter(r => r.x);
const hellSum = tg => hellRecs(tg).reduce((a, r) => a + (r.x.delta || 0), 0);
/* the combo always counts 10 records; with fewer (a theme has 8), the extra ones come off the successes first.
   Records keep their result where the combo still has room for it; the rest are rewritten best-first. */
function hellPlan(tg, combo) {
  const recs = hellRecs(tg); let over = Math.max(0, 10 - recs.length); const need = {};
  [['s', combo[0]], ['p', combo[1]], ['f', combo[2]]].forEach(([c, n]) => { const z = Math.min(n, over); over -= z; need[c] = n - z; });
  const cls = x => x.r === 'success' ? 's' : x.r === 'fail' ? 'f' : 'p', R = { s: 'success', p: 'pass', f: 'fail' }, D = { s: 1, p: 0, f: -1 };
  const label = comboTxt([need.s, need.p, need.f]);
  const free = recs.filter(r => { const c = cls(r.x); if (need[c] > 0) { need[c]--; return false; } return true; });
  const ch = free.map(r => { const c = need.s > 0 ? 's' : need.p > 0 ? 'p' : 'f'; need[c]--; return { ...r, r: R[c], to: D[c] }; });
  return { n: recs.length, label, ch, d: ch.reduce((a, c) => a + c.to - (c.x.delta || 0), 0) };
}
function hellGradeHTML(m) {
  return `<div class="hr-flow"><span>① 등급 <small>희망·보통·절망</small></span><span>② 종류 <small>레벨·단계·테마</small></span><span>③ 그 룰렛 <small>단계·테마는 결과 룰렛까지</small></span></div>`;
}
function hellBriefHTML(m) {
  const kind = boxKind(m);
  return `${hellGradeHTML(m)}
    ${kind ? `<div class="boxpick"><p>📦 <b>슈뢰딩거의 상자 · ${kind === 'hope' ? '희망편' : '절망편'}</b></p>
      <p>${kind === 'hope' ? 'YES: 지옥의 룰렛에 도전하고 보스 <b>성공</b> 처리(+1 Level · +1 HP) + 룰렛 재도전 1회 · NO: 룰렛 없이 보스 <b>패스</b>' : 'YES: 지옥의 룰렛에 도전하고 보스 <b>패스</b> 처리 · NO: 룰렛 없이 보스 <b>실패</b> (−1 Level · −1 HP)'}</p></div>`
    : '<p class="hint">마지막 보스라 보상 아이템이 없습니다. 상자가 없으면 룰렛만 돌리고 보스는 패스 처리됩니다.</p>'}`;
}
/* a wheel with text labels; radial = the label runs along the radius (for long labels) */
function labelWheelSVG(labels, colors, id, radial) {
  const n = labels.length, seg = 360 / n, R = 100, pt = a => [R + R * Math.sin(a * Math.PI / 180), R - R * Math.cos(a * Math.PI / 180)];
  let s = '';
  labels.forEach((lb, k) => {
    const a0 = k * seg, a1 = a0 + seg, [x0, y0] = pt(a0), [x1, y1] = pt(a1), mid = (a0 + a1) / 2, rr = radial ? 60 : 66;
    const tx = R + rr * Math.sin(mid * Math.PI / 180), ty = R - rr * Math.cos(mid * Math.PI / 180), rot = radial ? (mid <= 180 ? mid - 90 : mid + 90) : mid;
    s += `<path d="M${R} ${R} L${x0} ${y0} A${R} ${R} 0 0 1 ${x1} ${y1} Z" fill="${colors[k]}" stroke="#090b16" stroke-width="1.5"/>`;
    s += `<text x="${tx}" y="${ty}" fill="#fff" font-size="${radial ? 8.5 : 17}" font-weight="700" text-anchor="middle" dominant-baseline="middle" transform="rotate(${rot} ${tx} ${ty})" font-family="IBM Plex Sans KR, sans-serif">${esc(lb)}</text>`;
  });
  return `<div class="wheel-wrap hr-wheel"><div class="pointer"></div><div class="wclip"><svg id="${id}" viewBox="0 0 200 200" aria-label="${esc(labels.join(', '))} 룰렛">${s}<circle cx="100" cy="100" r="14" fill="#090b16" stroke="#ffc94a" stroke-width="3"/></svg></div></div>`;
}

const PLAY = {
  answer(t) { $('#af').onsubmit = e => { e.preventDefault(); judge(t, $('#ans').value); }; },
  chosung(t) { $('#af').onsubmit = e => { e.preventDefault(); judge(t, $('#ans').value); }; },
  typing(t, m) {
    /* a '\n' in the text is a card line break: the space there is optional */
    const tl = x => x.replace(/[～〜∼]/g, '~'), inp = $('#ans'), tgt = $('#tgt');
    const segs = tl(m.text).split('\n').map(x => x.replace(/\s+/g, ' ').trim());
    const variants = Array.from({ length: 1 << (segs.length - 1) }, (_, mask) => {
      let v = segs[0]; const br = [];
      for (let i = 1; i < segs.length; i++) { if (mask >> (i - 1) & 1) v += ' '; br.push(v.length); v += segs[i]; }
      return { v, br };
    });
    const ok = got => variants.some(x => x.v === got);
    inp.addEventListener('paste', e => { e.preventDefault(); toast('붙여넣기는 사용할 수 없습니다.'); });
    inp.addEventListener('drop', e => e.preventDefault());
    const submit = () => { if (finished) return; const got = tl(inp.value.replace(/\s+/g, ' ').trim()); if (!got) return; hunminCheck(got, ok(got)); end(t, ok(got) ? 'success' : 'fail', ok(got) ? '' : `제출한 문장: ${got}`); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (m.once) submit(); } });
    if (m.once) $('#tsub').onclick = submit;
    inp.addEventListener('input', () => {
      const got = tl(inp.value.replace(/\s+/g, ' ').replace(/^ /, ''));
      /* colour against the variant that matches the typed text the longest */
      const pre = v => { let k = 0; while (k < got.length && got[k] === v[k]) k++; return k; };
      const { v: want, br } = variants.reduce((a, x) => pre(x.v) > pre(a.v) ? x : a, variants[0]);
      let html = '';
      for (let i = 0; i < want.length; i++) {
        if (br.includes(i)) html += '<br>';
        const c = esc(want[i]);
        if (i < got.length) html += `<span class="${got[i] === want[i] ? 'ok' : 'bad'}">${c}</span>`;
        else html += i === got.length ? `<span class="cur">${c}</span>` : c;
      }
      tgt.innerHTML = html;
      if (ok(got.trim())) end(t, 'success');
    });
  },
  roulette(t, m) {
    const ws = wheels(m); let wi = 0;
    $('#spin').onclick = e => {
      e.currentTarget.disabled = true;
      const sl = ws[wi], n = sl.win + sl.lose, k = rand(n), win = k < sl.win, seg = 360 / n;
      /* slice k is centred at k*seg + seg/2 (clockwise from the top pointer); turn so it ends under the pointer */
      const deg = 360 * 6 + (360 - (k * seg + seg / 2)) + (rand(60) - 30) / 100 * seg;
      const svg = $('#wheel'); svg.style.transform = `rotate(${deg}deg)`;
      let done = false;
      const fin = () => {
        if (done || finished) return; done = true;
        const tagN = ws.length > 1 ? `${wi + 1}차 ` : '';
        if (win && wi < ws.length - 1) {
          wi++; toast(`${tagN}성공! 이어서 ${wi + 1}차 룰렛`);
          $('#rq').innerHTML = `${wi + 1}차 룰렛을 돌리세요 <small>(1차 성공 ✓)</small>`;
          $('#wbox').innerHTML = wheelSVG(ws[wi]); $('#spin').disabled = false; return;
        }
        end(t, win ? 'success' : 'fail', win ? (ws.length > 1 ? `${ws.length}번 연속 성공 칸!` : '성공 칸!') : `${tagN}룰렛이 실패 칸에 멈췄습니다`);
      };
      svg.addEventListener('transitionend', fin, { once: true });
      setTimeout(fin, matchMedia('(prefers-reduced-motion: reduce)').matches ? 900 : 4000);
    };
  },
  order(t, m) {
    const picked = [];
    const draw = () => {
      $('#picked').innerHTML = picked.length ? picked.map((i, k) => `<button type="button" data-k="${k}"><b>${k + 1}</b>${esc(m.items[i])}</button>`).join('') : '<span class="ph">순서대로 누르세요</span>';
      document.querySelectorAll('#pick button').forEach(b => { b.disabled = picked.includes(+b.dataset.i); });
      $('#osub').disabled = picked.length !== m.items.length;
    };
    $('#pick').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; picked.push(+b.dataset.i); draw(); };
    $('#picked').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; picked.splice(+b.dataset.k, 1); draw(); };
    $('#oclr').onclick = () => { picked.length = 0; draw(); };
    $('#osub').onclick = () => judge(t, picked.map(i => m.items[i]).join('|'));
  },
  dice(t, m) {
    const chosen = new Set();
    $('#dpick').onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return; const n = +b.dataset.n;
      if (chosen.has(n)) chosen.delete(n); else if (chosen.size < m.pick) chosen.add(n);
      document.querySelectorAll('#dpick button').forEach(x => x.setAttribute('aria-pressed', chosen.has(+x.dataset.n)));
      const left = m.pick - chosen.size; $('#roll').disabled = left > 0;
      $('#dleft').textContent = left > 0 ? `${left}개 더 고르세요` : `고른 숫자: ${[...chosen].sort().join(', ')}`;
    };
    $('#roll').onclick = e => {
      e.currentTarget.disabled = true; document.querySelectorAll('#dpick button').forEach(x => { x.disabled = true; });
      const final = rand(6) + 1, die = $('#die'); let k = 0;
      die.classList.add('rolling');
      const spin = () => {
        if (finished) return;
        if (k++ < 14) { die.innerHTML = dieFace(rand(6) + 1); return setTimeout(spin, 60 + k * 9); }
        die.classList.remove('rolling'); die.innerHTML = dieFace(final);
        const win = chosen.has(final);
        setTimeout(() => end(t, win ? 'success' : 'fail', `주사위 ${final} · 고른 숫자 ${[...chosen].sort().join(', ')}`), 700);
      };
      spin();
    };
  },
  baskin(t, m) {
    /* classic: the captain grabs the next multiple of 5 when it can (5, 10, … 30), otherwise says one number.
       noRepeat: nobody may say as many numbers as the opponent just did; the captain then plays the solved game */
    const max = m.max || 4, ban = !!m.noRepeat;
    let n = 0, lastCap = 0, lastMe = 0; const log = [], memo = {};
    const wins = (x, f) => { /* the side to move at x (forbidden count f) can force the other side to say m.lose */
      const key = x * 8 + f; if (key in memo) return memo[key];
      let r = false; for (let k = 1; k <= max && !r; k++) if (k !== f && x + k < m.lose && !wins(x + k, k)) r = true;
      return (memo[key] = r);
    };
    const draw = () => {
      $('#bkNow').textContent = n;
      $('#bkLog').innerHTML = log.map(x => `<span class="${x.who}">${x.who === 'cap' ? '캡틴' : '나'} ${x.nums.join(' ')}</span>`).join('');
      $('#bkLog').scrollLeft = 1e6;
    };
    const say = (who, k) => { const nums = []; for (let i = 0; i < k && n < m.lose; i++) nums.push(++n); log.push({ who, nums }); draw(); return nums.includes(m.lose); };
    const playerTurn = () => {
      if (finished) return;
      $('#bkTurn').innerHTML = ban && lastCap ? `내 차례 · 캡틴이 방금 <b>${lastCap}개</b> → <b>${lastCap}개는 금지</b>` : '내 차례 · 몇 개를 부를까요?';
      $('#bkBtns').innerHTML = Array.from({ length: max }, (_, i) => i + 1).filter(k => n + k <= m.lose).map(k => `<button class="btn" type="button" data-k="${k}">${Array.from({ length: k }, (_, i) => n + 1 + i).join(' ')}</button>`).join('');
      if (!powered()) runTimer(m.turnTime, () => end(t, 'fail', `시간 초과 · 마지막 숫자 ${n}`));
    };
    const capTurn = () => {
      if (finished) return;
      $('#bkTurn').textContent = '캡틴 차례…'; $('#bkBtns').innerHTML = '';
      setTimeout(() => {
        if (finished || view !== 'play') return;
        let k;
        if (ban) {
          const legal = [1, 2, 3, 4].filter(x => x <= max && x !== lastMe && n + x < m.lose);
          if (!legal.length) { say('cap', m.lose - n); return end(t, 'success', `캡틴이 ${m.lose}을 부를 수밖에 없습니다 (${lastMe}개 금지)`); }
          const good = legal.filter(x => !wins(n + x, x));
          k = (good.length ? good : legal)[rand(good.length ? good.length : legal.length)];
        } else { const key = Math.ceil((n + 1) / 5) * 5; k = key - n <= 4 && key <= m.lose - 1 ? key - n : 1; }
        lastCap = k;
        if (say('cap', k)) return end(t, 'success', `캡틴이 ${m.lose}을 불렀습니다`);
        playerTurn();
      }, 900);
    };
    $('#bkBtns').onclick = e => {
      const b = e.target.closest('[data-k]'); if (!b || finished) return;
      stopTimer(); const k = +b.dataset.k;
      if (ban && k === lastCap) return end(t, 'fail', `개수 룰 위반 · 캡틴이 직전에 ${k}개를 불러서 ${k}개는 금지 (마지막 숫자 ${n})`);
      lastMe = k;
      if (say('me', k)) return end(t, 'fail', `${m.lose}을 불렀습니다`);
      capTurn();
    };
    draw(); if (m.first === 'me') playerTurn(); else capTurn();
  },
  dicesum(t, m) {
    const chosen = new Set();
    $('#dpick').onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return; const n = +b.dataset.n;
      if (chosen.has(n)) chosen.delete(n); else if (chosen.size < m.pick) chosen.add(n);
      document.querySelectorAll('#dpick button').forEach(x => x.setAttribute('aria-pressed', chosen.has(+x.dataset.n)));
      const left = m.pick - chosen.size; $('#roll').disabled = left > 0;
      $('#dleft').textContent = left > 0 ? `${left}개 더 고르세요` : `고른 숫자: ${[...chosen].sort((a, b) => a - b).join(', ')}`;
    };
    $('#roll').onclick = e => {
      e.currentTarget.disabled = true; document.querySelectorAll('#dpick button').forEach(x => { x.disabled = true; });
      const final = Array.from({ length: m.count }, () => rand(6) + 1), dice = [...document.querySelectorAll('#dice3 .die')]; let k = 0;
      dice.forEach(d => d.classList.add('rolling'));
      const spin = () => {
        if (finished || !$('#dice3')) return;
        if (k++ < 14) { dice.forEach(d => { d.innerHTML = dieFace(rand(6) + 1); }); return setTimeout(spin, 60 + k * 9); }
        dice.forEach((d, i) => { d.classList.remove('rolling'); d.innerHTML = dieFace(final[i]); });
        const sum = final.reduce((a, x) => a + x, 0), win = chosen.has(sum);
        $('#dsum').innerHTML = `${final.join(' + ')} = <b>${sum}</b>`;
        setTimeout(() => end(t, win ? 'success' : 'fail', `주사위 ${final.join(' · ')} = ${sum} · 고른 숫자 ${[...chosen].sort((a, b) => a - b).join(', ')}`), 900);
      };
      spin();
    };
  },
  pyramid(t, m) {
    /* first cell's sign is ignored; × ÷ before + − */
    const calc = ix => {
      const st = [m.cells[ix[0]].n], so = [];
      ix.slice(1).forEach(i => { const { op, n } = m.cells[i]; if (op === '×') st.push(st.pop() * n); else if (op === '÷') st.push(st.pop() / n); else { so.push(op); st.push(n); } });
      return st.reduce((a, x, k) => k === 0 ? x : so[k - 1] === '+' ? a + x : a - x, 0);
    };
    const expr = ix => ix.map((i, k) => (k ? `${m.cells[i].op} ` : '') + m.cells[i].n).join(' ');
    const sel = [], found = [];
    const draw = () => {
      document.querySelectorAll('#pyr .hex, .pyr .hex').forEach(b => { const k = sel.indexOf(+b.dataset.i); b.classList.toggle('on', k >= 0); b.dataset.k = k >= 0 ? k + 1 : ''; });
      $('#pyrNow').innerHTML = sel.length ? `<b>${sel.map(i => m.cells[i].id).join(' ')}</b> · ${expr(sel)}${sel.length === 3 ? ` = ${fmtNum(calc(sel))}` : ''}` : '칸을 순서대로 3개 누르세요';
      $('#pyrGo').disabled = sel.length !== 3;
      $('#found').innerHTML = found.map(f => `<span>${f}</span>`).join('') + Array.from({ length: m.need - found.length }, () => '<span class="need">?</span>').join('');
    };
    document.querySelector('.pyr').onclick = e => {
      const b = e.target.closest('.hex'); if (!b || finished) return; const i = +b.dataset.i, k = sel.indexOf(i);
      if (k >= 0) sel.splice(k); else if (sel.length < 3) sel.push(i);
      draw();
    };
    $('#pyrClr').onclick = () => { sel.length = 0; draw(); };
    $('#pyrGo').onclick = () => {
      if (finished || sel.length !== 3) return;
      const key = sel.map(i => m.cells[i].id).join(''), v = calc(sel);
      if (found.includes(key)) { toast('이미 찾은 조합입니다.'); sel.length = 0; return draw(); }
      if (Math.abs(v - m.target) > 1e-9) return end(t, 'fail', `${key} = ${expr(sel)} = ${fmtNum(v)} · 찾은 조합 ${found.length}/${m.need}`);
      found.push(key); sel.length = 0; draw(); toast(`${key} ✓ (${found.length}/${m.need})`);
      if (found.length >= m.need) end(t, 'success', `찾은 조합 ${found.join(', ')}`);
    };
    PLAY.pyramid.n = () => found.length;
    draw();
  },
  pongdang(t, m) {
    const ph = [...m.phrase], nx = {}, pv = {};
    ph.forEach((x, i) => { if (i < ph.length - 1) (nx[x] = nx[x] || new Set()).add(ph[i + 1]); if (i > 0) (pv[x] = pv[x] || new Set()).add(ph[i - 1]); });
    const Q = [...Object.keys(nx).map(x => ({ x, d: 'next', a: nx[x] })), ...Object.keys(pv).map(x => ({ x, d: 'prev', a: pv[x] }))];
    const label = q => q.d === 'next' ? `${q.x}-` : `-${q.x}`;
    let ok = 0, cur = null, last = null; const got = new Set();
    const ask = () => {
      if (finished || view !== 'play') return;
      let q; do { q = Q[rand(Q.length)]; } while (q === last);
      last = cur = q; got.clear();
      document.querySelectorAll('#pdBtns .btn').forEach(b => b.classList.remove('on'));
      $('#pdQ').textContent = label(q); $('#pdHint').textContent = q.d === 'next' ? '다음 음절은?' : '이전 음절은?';
      if (!powered()) runTimer(m.turnTime, () => end(t, 'fail', `시간 초과 · ${label(q)} → ${[...q.a].join(', ')}${got.size ? ` (${[...got].join(', ')}만 누름)` : ''}`));
    };
    $('#pdBtns').onclick = e => {
      const b = e.target.closest('[data-s]'); if (!b || finished || !cur) return; const x = b.dataset.s;
      if (!cur.a.has(x)) { stopTimer(); return end(t, 'fail', `${label(cur)} → ${[...cur.a].join(', ')} (${x} 누름)`); }
      got.add(x); b.classList.add('on');
      if (got.size < cur.a.size) return;
      stopTimer(); ok++; cur = null;
      document.querySelectorAll('#pdDots i').forEach((d, i) => d.classList.toggle('on', i < ok));
      if (ok >= m.need) return end(t, 'success', `${m.need}번 연속 성공`);
      setTimeout(ask, 250);
    };
    PLAY.pongdang.cur = () => cur;
    ask();
  },
  timerace(t, m) {
    const st = m.tasks.map(() => null); /* null = not yet, true/false = last submission correct */
    const mark = (i, txt) => { st[i] !== null && ($(`#trS${i}`).textContent = txt); $(`#tr${i}`).classList.toggle('sent', st[i] !== null); if (st.every(Boolean)) end(t, 'success', m.tasks.map(k => `${k.key} ✓`).join(' · ')); };
    PLAY.timerace.report = () => m.tasks.map((k, i) => `${k.key} ${st[i] === true ? '✓' : st[i] === false ? '✗' : '미제출'}`).join(' · ');
    m.tasks.forEach((k, i) => {
      if (k.type === 'spin') {
        const btn = $('#trSpin'); let busy = false;
        btn.onclick = () => {
          if (busy || finished || st[i]) return; busy = true; btn.disabled = true;
          const n = k.win + k.lose, j = rand(n), seg = 360 / n, win = j < k.win, svg = $(`#tr${i} svg`);
          const base = (+svg.dataset.deg || 0) + 360 * 3, deg = base + (360 - ((base % 360) + j * seg + seg / 2) % 360) + (rand(60) - 30) / 100 * seg;
          svg.dataset.deg = deg; svg.style.transform = `rotate(${deg}deg)`;
          setTimeout(() => {
            if (finished || !$(`#tr${i}`)) return; busy = false;
            st[i] = win ? true : st[i]; $(`#trS${i}`).textContent = win ? '성공 ✓' : '실패 · 다시 돌리세요';
            $(`#tr${i}`).classList.toggle('sent', win); btn.disabled = win; if (win) mark(i, '성공 ✓');
          }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 700 : 1900);
        };
      } else if (k.type === 'order') {
        const picked = [];
        const draw = () => {
          $('#trPicked').innerHTML = picked.length ? picked.map((j, n) => `<button type="button" data-n="${n}"><b>${n + 1}</b>${esc(k.items[j])}</button>`).join('') : '<span class="ph">순서대로 누르세요</span>';
          document.querySelectorAll('#trPick button').forEach(b => { b.disabled = picked.includes(+b.dataset.j); });
          $('#trOgo').disabled = picked.length !== k.items.length;
        };
        $('#trPick').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; picked.push(+b.dataset.j); draw(); };
        $('#trPicked').onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; picked.splice(+b.dataset.n, 1); draw(); };
        $('#trOclr').onclick = () => { picked.length = 0; draw(); };
        $('#trOgo').onclick = () => { if (finished) return; st[i] = k.hash === hash(picked.map(j => k.items[j]).join('|')); mark(i, `제출함 · ${picked.map(j => k.items[j]).join(' → ')}`); };
      } else {
        const f = document.querySelector(`.tr-ans[data-i="${i}"]`), inp = f.querySelector('input');
        if (k.type === 'typing') { inp.addEventListener('paste', e => { e.preventDefault(); toast('붙여넣기는 사용할 수 없습니다.'); }); inp.addEventListener('drop', e => e.preventDefault()); }
        f.onsubmit = e => {
          e.preventDefault(); if (finished || !inp.value.trim()) return;
          if (k.type === 'typing') st[i] = inp.value.replace(/\s+/g, ' ').trim() === k.text.replace(/\s+/g, ' ').trim();
          else { let v = norm(inp.value); if (k.numeric) { const d = v.match(/-?\d+(\.\d+)?/); v = d ? d[0] : v; } st[i] = [].concat(k.hash).includes(hash(v)); }
          mark(i, '제출함'); inp.blur();
        };
      }
    });
  },
  updown(t, m) {
    const target = 1 + rand(m.max), inp = $('#ans'), lg = $('#udLog'); let left = m.tries, over = false;
    $('#af').onsubmit = e => {
      e.preventDefault(); if (finished || over) return;
      const raw = inp.value.trim(), v = +raw;
      if (!/^\d+$/.test(raw) || v < 1 || v > m.max) { toast(`1~${m.max} 사이 정수를 넣으세요.`); return inp.select(); }
      left--; inp.value = ''; const ph = lg.querySelector('.ph'); if (ph) ph.remove();
      if (v === target) { over = true; lg.insertAdjacentHTML('beforeend', `<span class="hit">${v} ✓</span>`); return setTimeout(() => end(t, 'success', `${m.tries - left}번 만에 ${target}!`), 500); }
      const up = v < target;
      lg.insertAdjacentHTML('beforeend', `<span class="${up ? 'up' : 'down'}">${v} ${up ? 'UP ▲' : 'DOWN ▼'}</span>`);
      $('#udLeft').textContent = left ? `${left}번 남음` : '끝';
      if (!left) { over = true; return setTimeout(() => end(t, 'fail', `숨은 숫자는 ${target}`), 600); }
      inp.focus();
    };
  },
  oneline(t, m) {
    const g = m.rounds[(S.cur && S.cur.pick) || 0], used = new Set(), path = [];
    const key = (a, b) => a < b ? `${a}-${b}` : `${b}-${a}`, edges = new Set(g.E.map(([a, b]) => key(a, b)));
    const svg = $('#ol svg'), msg = s => { $('#olMsg').textContent = s; };
    const draw = () => {
      svg.querySelectorAll('line').forEach(l => l.classList.toggle('on', used.has(l.dataset.k)));
      svg.querySelectorAll('.nd').forEach(c => { const n = +c.dataset.n; c.classList.toggle('cur', n === path[path.length - 1]); c.classList.toggle('st', n === path[0]); });
      msg(path.length ? `${used.size} / ${g.E.length}개 선` : '시작할 점을 누르세요. 점을 차례로 누르거나, 누른 채로 이어 그으세요.');
    };
    const visit = (n, quiet) => {
      if (finished || n < 0) return;
      if (!path.length) { path.push(n); return draw(); }
      const last = path[path.length - 1]; if (n === last) return;
      const k = key(last, n);
      if (!edges.has(k)) return quiet ? null : toast('선으로 바로 이어진 점만 갈 수 있어요.');
      if (used.has(k)) return quiet ? null : toast('이미 지난 선이에요.');
      used.add(k); path.push(n); draw();
      if (used.size === g.E.length) end(t, 'success', `선 ${g.E.length}개를 한 번에!`);
    };
    /* nearest dot within reach of the pointer, in SVG units */
    const at = e => {
      const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      let best = -1, bd = 9 * 9;
      for (let i = 0; i < g.R * g.C; i++) { const [x, y] = olPos(g, i), d = (x - pt.x) ** 2 + (y - pt.y) ** 2; if (d < bd) { bd = d; best = i; } }
      return best;
    };
    let drag = false;
    svg.addEventListener('pointerdown', e => { e.preventDefault(); drag = true; try { svg.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ } visit(at(e), false); });
    svg.addEventListener('pointermove', e => { if (drag) visit(at(e), true); });
    const stop = () => { drag = false; };
    svg.addEventListener('pointerup', stop); svg.addEventListener('pointercancel', stop);
    $('#olUndo').onclick = () => { if (finished || !path.length) return; if (path.length > 1) used.delete(key(path[path.length - 2], path[path.length - 1])); path.pop(); draw(); };
    $('#olReset').onclick = () => { if (finished) return; used.clear(); path.length = 0; draw(); };
    PLAY.oneline.visit = visit;
    draw();
  },
  gobackjump(t, m) {
    /* player first from 1. A number with 3·6·9 is not said: its speaker calls 고 (go on), 백 (reverse) or 점프 (skip the next number) */
    let n = 1, dir = 1, mine = 0, myTurn = false; const hist = [];
    const has = x => /[369]/.test(String(x));
    const step = a => { if (a === '백') dir = -dir; let nx = n + (a === '점프' ? 2 * dir : dir); if (nx < 1) { dir = 1; nx = 2 - nx; } n = nx; };
    const show = (who, say) => {
      $('#gbjWho').textContent = who === 'cap' ? '캡틴' : '나'; $('#gbjSay').textContent = say; hist.push({ who, say });
      $('#gbjLog').innerHTML = hist.slice(-12).map(x => `<span class="${x.who}">${x.who === 'cap' ? '캡틴' : '나'} ${esc(x.say)}</span>`).join(''); $('#gbjLog').scrollLeft = 1e6;
    };
    const playerTurn = () => {
      if (finished) return;
      const pool = [n - dir, n + dir, n + 2 * dir, n - 2 * dir, n + 1, n - 1].filter((x, i, a) => x >= 1 && x !== n && a.indexOf(x) === i);
      for (let i = pool.length - 1; i > 0; i--) { const j = rand(i + 1); [pool[i], pool[j]] = [pool[j], pool[i]]; }
      const nums = [n, ...pool.slice(0, 2)].sort((a, b) => a - b);
      $('#gbjBtns').innerHTML = nums.map(x => `<button class="btn" type="button" data-a="${x}">${x}</button>`).join('') + ['고', '백', '점프'].map(a => `<button class="btn act" type="button" data-a="${a}">${a}</button>`).join('');
      $('#gbjTurn').textContent = `내 차례 · ${mine + 1} / ${m.turns}`; myTurn = true;
      if (!powered()) runTimer(m.turnTime, () => { myTurn = false; end(t, 'fail', `시간 초과 · 이번 숫자 ${n}${has(n) ? ' (3·6·9 → 고/백/점프)' : ''}`); });
    };
    const capTurn = () => {
      $('#gbjBtns').innerHTML = ''; $('#gbjTurn').textContent = '캡틴 차례…';
      setTimeout(() => {
        if (finished || view !== 'play') return;
        const a = has(n) ? ['고', '백', '점프'][rand(3)] : 'num';
        show('cap', a === 'num' ? String(n) : a + '!'); step(a); playerTurn();
      }, m.capDelay || 700);
    };
    $('#gbjBtns').onclick = e => {
      const b = e.target.closest('[data-a]'); if (!b || finished || !myTurn) return; myTurn = false; stopTimer();
      const a = b.dataset.a, num = /^\d+$/.test(a);
      if (has(n) && num) return end(t, 'fail', `${n}에는 3·6·9가 있어 숫자 대신 고/백/점프를 해야 합니다 (${a} 선택)`);
      if (!has(n) && !num) return end(t, 'fail', `${n}에는 3·6·9가 없어 숫자 ${n}을(를) 말해야 합니다 (${a} 선택)`);
      if (num && +a !== n) return end(t, 'fail', `이번 숫자는 ${n} (${a} 선택)`);
      show('me', num ? a : a + '!'); step(num ? 'num' : a); mine++;
      if (mine >= m.turns) return end(t, 'success', `${m.turns}번 모두 버텼습니다`);
      capTurn();
    };
    PLAY.gobackjump.now = () => n;
    playerTurn();
  },
  lotto(t, m) {
    const win = []; while (win.length < m.size) { const n = 1 + rand(m.max); if (!win.includes(n)) win.push(n); } win.sort((a, b) => a - b);
    const sets = Array.from({ length: m.sets }, () => []); let cur = 0, over = false;
    const full = s => s.length === m.size, srt = s => s.slice().sort((a, b) => a - b);
    const draw = () => {
      $('#ltSets').innerHTML = sets.map((s, i) => `<button type="button" data-s="${i}" class="${i === cur ? 'on' : ''} ${full(s) ? 'full' : ''}"><b>${i + 1}세트</b><small>${s.length ? srt(s).join(' ') : '–'}</small></button>`).join('');
      document.querySelectorAll('#ltGrid button').forEach(b => { b.setAttribute('aria-pressed', sets[cur].includes(+b.dataset.n)); b.disabled = over; });
      $('#ltGo').disabled = over || !sets.every(full);
    };
    const auto = s => { while (s.length < m.size) { const n = 1 + rand(m.max); if (!s.includes(n)) s.push(n); } };
    const nextOpen = () => { const j = sets.findIndex(s => !full(s)); if (j >= 0) cur = j; };
    $('#ltSets').onclick = e => { const b = e.target.closest('[data-s]'); if (!b || over) return; cur = +b.dataset.s; draw(); };
    $('#ltGrid').onclick = e => {
      const b = e.target.closest('[data-n]'); if (!b || over) return; const n = +b.dataset.n, s = sets[cur];
      if (s.includes(n)) s.splice(s.indexOf(n), 1); else if (!full(s)) { s.push(n); if (full(s)) nextOpen(); } else return toast(`${cur + 1}세트는 이미 ${m.size}개입니다.`);
      draw();
    };
    $('#ltAuto').onclick = () => { if (over) return; auto(sets[cur]); nextOpen(); draw(); };
    $('#ltAll').onclick = () => { if (over) return; sets.forEach(auto); draw(); };
    $('#ltClr').onclick = () => { if (over) return; sets[cur].length = 0; draw(); };
    $('#ltGo').onclick = () => {
      if (over || finished || !sets.every(full)) return; over = true; draw();
      const hits = sets.map(s => s.filter(n => win.includes(n)).length), best = Math.max(...hits), ok = best >= m.need;
      $('#ltRes').innerHTML = `<p class="q" style="margin-top:14px">당첨 번호</p><div class="balls">${win.map(n => `<span class="ball">${n}</span>`).join('')}</div>
        <div class="lt-res">${sets.map((s, i) => `<p class="${hits[i] >= m.need ? 'win' : ''}"><small>${i + 1}</small>${srt(s).map(n => `<span class="${win.includes(n) ? 'hit' : ''}">${n}</span>`).join('')}<b>${hits[i]}개</b></p>`).join('')}</div>`;
      $('#ltRes').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      setTimeout(() => end(t, ok ? 'success' : 'fail', `당첨 번호 ${win.join(' ')} · 가장 많이 맞은 세트 ${best}개`), 1800);
    };
    draw();
  },
  hunmin(t) {
    $('#hmGo').onclick = () => {
      if (finished) return; finished = true; stopTimer();
      const c = S.cur || {};
      S.hunmin = { stage: S.stage, type: t, shield: !!c.shield, mind: !!c.mind, caesar: !!c.caesar };
      log(`${t}: 훈민정음 시작`); record(t, 'hunmin', 0); go('result', { t, r: 'hunmin' });
    };
  },
  hellroulette(t, m) {
    /* ① 등급 룰렛 (희망·보통·절망) → ② 종류 룰렛 (레벨·단계·테마) → ③ 레벨 룰렛, 또는 단계/테마 룰렛 + 결과 룰렛 */
    const box = S.cur && S.cur.box, step = $('#hrStep'), lg = $('#hrLog'), GK = ['hope', 'normal', 'despair'];
    const KINDS = [['level', '레벨'], ['week', '단계'], ['theme', '테마']];
    let retry = box === 'hope' ? 1 : 0, g = null, kind = null, lvD = 0, target = null, combo = null, plan = null;
    const say = html => { lg.insertAdjacentHTML('beforeend', `<p>${html}</p>`); };
    const spin = (id, n, k, done) => {
      const svg = $('#' + id), seg = 360 / n, base = (+svg.dataset.deg || 0) + 360 * 5;
      const deg = base + (360 - ((base % 360) + k * seg + seg / 2) % 360) + (rand(60) - 30) / 100 * seg;
      svg.dataset.deg = deg; svg.style.transform = `rotate(${deg}deg)`;
      let fired = false; const fin = () => { if (fired || finished) return; fired = true; done(); };
      svg.addEventListener('transitionend', fin, { once: true });
      setTimeout(fin, matchMedia('(prefers-reduced-motion: reduce)').matches ? 900 : 4000);
    };
    /* one wheel step: title, labels, colours → on spin, done(k) */
    const wheelStep = (title, labels, colors, radial, done, extra = '') => {
      const id = 'hrW' + rand(1e6);
      step.innerHTML = `<p class="q">${title}</p>${labelWheelSVG(labels, colors, id, radial)}${extra}
        <div class="btns" style="justify-content:center"><button class="btn go big" type="button" id="hrSp">돌리기</button></div><div id="hrOut" aria-live="polite"></div>`;
      $('#hrSp').onclick = e => { e.currentTarget.disabled = true; const k = rand(labels.length); spin(id, labels.length, k, () => done(k)); };
    };
    const next = f => setTimeout(() => { if (!finished) f(); }, 900);
    const alt = (a, b) => (_, i) => i % 2 ? a : b;
    const one = () => {
      g = kind = target = combo = plan = null; lvD = 0; lg.innerHTML = '';
      wheelStep('① 등급 룰렛', GK.map(k => m.grades[k].name), ['#1f8a6a', '#c79a2a', '#d8344a'], false, k => {
        g = m.grades[GK[k]]; g.key = GK[k]; say(`① 등급 룰렛 <b class="hr-${GK[k]}">${g.name}</b>`); next(two);
      });
    };
    const two = () => wheelStep(`② 종류 룰렛 <small>(${g.name})</small>`, KINDS.map(x => x[1]), ['#7a5aa8', '#1d6e8a', '#26869f'], false, k => {
      kind = KINDS[k][0]; say(`② 종류 룰렛 <b>${KINDS[k][1]}</b>`); next(kind === 'level' ? lvStep : kind === 'week' ? weekStep : themeStep);
    });
    const lvStep = () => wheelStep(`③ 레벨 룰렛 <small>(${g.name})</small>`, g.lv.map(fmtLv), g.lv.map((v, i) => v > 0 ? (i % 2 ? '#1d6e8a' : '#26869f') : (i % 2 ? '#b02a3e' : '#d8344a')), false, k => {
      lvD = g.lv[k]; say(`③ 레벨 룰렛 <b>${fmtLv(lvD)} Level</b>`); four();
    });
    const weekStep = () => {
      const ws = Array.from({ length: 8 }, (_, i) => i + 1).filter(w => hellRecs({ w }).length);
      if (!ws.length) { say('③ 다시 쓸 단계 기록이 없습니다.'); return four(); }
      wheelStep(`③ 단계 룰렛 <small>(1~8단계)</small>`, ws.map(w => `${w}단계`), ws.map(alt('#1d6e8a', '#26869f')), false, k => {
        target = { w: ws[k] }; say(`③ 단계 룰렛 <b>${ws[k]}단계</b> (지금 ${fmtLv(hellSum(target))})`); next(comboStep);
      });
    };
    const themeStep = () => {
      const ts = m.themes.filter(x => hellRecs({ t: x }).length);
      if (!ts.length) { say('③ 다시 쓸 테마 기록이 없습니다.'); return four(); }
      wheelStep(`③ 테마 룰렛 <small>(보스·행운 제외)</small>`, ts, ts.map(alt('#7a5aa8', '#6a4a98')), false, k => {
        target = { t: ts[k] }; say(`③ 테마 룰렛 <b>${ts[k]}</b> (1~8단계 ${hellRecs(target).length}개 · 지금 ${fmtLv(hellSum(target))})`); next(comboStep);
      });
    };
    const comboStep = () => {
      /* labels follow the number of records (a theme has 8: the extra successes come off) */
      const labs = g.combos.map(c => hellPlan(target, c).label);
      const sc = c => c[0] - c[2], col = c => sc(c) >= 9 ? '#1f8a6a' : sc(c) >= 7 ? '#26869f' : sc(c) >= 5 ? '#1d6e8a' : sc(c) >= 3 ? '#7a5aa8' : '#d8344a';
      wheelStep(`④ 결과 룰렛 <small>(${g.name} · ${esc(hellName(target))})</small>`, labs, g.combos.map(col), true, k => {
        combo = g.combos[k]; $(`#hrList [data-i="${k}"]`).classList.add('on'); say(`④ 결과 룰렛 <b>${labs[k]}</b>`); four();
      }, `<ul class="hr-list" id="hrList">${labs.map((l, i) => `<li data-i="${i}">${l}</li>`).join('')}</ul>`);
    };
    const four = () => {
      plan = target && combo ? hellPlan(target, combo) : { n: 0, label: '', ch: [], d: 0 };
      const tot = lvD + plan.d, sp = $('#hrSp'); if (sp) sp.parentNode.remove();
      const out = $('#hrOut'); out.innerHTML = `<div class="hr-sum">${target ? `<p>${esc(hellName(target))} 기록 ${plan.n}개 → <b>${plan.label}</b></p>
        ${plan.ch.length ? `<ul class="hr-ch">${plan.ch.map(c => `<li>${c.k}단계 ${esc(c.t)} · ${R_LABEL[c.x.r]} → <b class="r-${c.r}">${R_LABEL[c.r]}</b></li>`).join('')}</ul>` : '<p class="hint">바뀌는 기록이 없습니다.</p>'}` : ''}
        <p class="hr-tot">${kind === 'level' ? `레벨 룰렛 ${fmtLv(lvD)}` : `기록 변화 ${fmtLv(plan.d)}`} → 누적 Level ${fmtLv(S.level)} → <b>${fmtLv(S.level + tot)}</b></p></div>
        <div class="btns" style="justify-content:center"><button class="btn go big" type="button" id="hrOk">이대로 확정</button>${retry ? '<button class="btn big" type="button" id="hrRe">📦 룰렛 재도전 (1회)</button>' : ''}</div>`;
      out.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      $('#hrOk').onclick = () => {
        if (finished) return;
        S.level += tot;
        const touched = new Set();
        plan.ch.forEach(c => { c.x.r = c.r; c.x.delta = c.to; c.x.hell = true; touched.add(c.k); });
        touched.forEach(k => { const w = S.weeks[k]; if (w && w.closed) w.level = Object.values(w.results).reduce((a, x) => a + (x.delta || 0), 0); });
        const what = kind === 'level' ? `레벨 룰렛 ${fmtLv(lvD)}` : target ? `${hellName(target)} → ${plan.label} (기록 ${fmtLv(plan.d)})` : '바뀐 기록 없음';
        hellInfo = { grade: g.name, kind, lv: lvD, name: target ? hellName(target) : '', combo: plan.label, d: plan.d, n: plan.ch.length, what };
        log(`지옥의 룰렛: ${g.name} · ${what}`);
        end(t, box === 'hope' ? 'success' : 'pass', `${g.name} · ${what}`);
      };
      const re = $('#hrRe'); if (re) re.onclick = () => { retry--; toast('📦 희망편 · 룰렛을 처음부터 다시 돌립니다.'); one(); };
    };
    one();
  },
  multi(t, m) {
    const ins = [...document.querySelectorAll('#mf input')];
    ins.forEach((x, i) => x.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && i < ins.length - 1) { e.preventDefault(); ins[i + 1].focus(); } }));
    const val = (x, f) => { if (f.prep) return f.prep(x.value); let v = norm(x.value); if (f.numeric) { const d = v.match(/\d+/); v = d ? d[0] : v; } return v; };
    const grade = () => ins.map((x, i) => [].concat(m.fields[i].hash).includes(hash(val(x, m.fields[i]))));
    PLAY.multi.grade = grade;
    $('#mf').onsubmit = e => {
      e.preventDefault(); if (finished) return;
      const empty = ins.findIndex(x => !x.value.trim()); if (empty >= 0) { toast('모든 칸을 채우세요.'); return ins[empty].focus(); }
      const ok = grade(), k = ok.filter(Boolean).length, sum = ins.map(x => x.value.trim()).join(' · ');
      hunminCheck(ins.map(x => x.value).join(' '), k === ins.length);
      if (k === ins.length) return end(t, 'success', sum);
      if (!m.retry) return end(t, 'fail', `${k}/${ins.length}칸 맞음 · ${sum}`);
      toast(`${k}/${ins.length}칸 맞았어요. 다시!`); $('#mfMsg').textContent = `방금 제출: ${k}/${ins.length}칸 맞음 · 틀리면 시간 안에 다시`;
      const f = $('#mf'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake');
    };
    setTimeout(() => ins[0].focus(), 50);
  },
  fivecode(t, m) {
    /* hidden rule m.f(list of 5 canonical number strings) → number; ask up to m.queries times, then predict m.tests rows */
    const canon = x => x.replace(/^0+(?=\d)/, '');
    const gen = () => Array.from({ length: 5 }, () => String(rand(10) < 7 ? rand(10) : 10 + rand(90)));
    let tests; do { tests = Array.from({ length: m.tests }, gen); } while (new Set(tests.map(m.f)).size < 2);
    let left = m.queries, k = 0;
    $('#fcTests').innerHTML = tests.map((r, i) => `<label class="fc-row"><span class="fc-nums">${r.map(x => `<b>${x}</b>`).join('')}</span><em>=</em><input inputmode="numeric" maxlength="3" aria-label="${i + 1}번째 줄 결과값" data-t="${i}"></label>`).join('');
    const boxes = [...document.querySelectorAll('.fc-in input')];
    boxes.forEach((b, i) => {
      b.addEventListener('input', () => {
        /* "1 2 3 4 5" typed or pasted into one box spreads across the boxes */
        const parts = b.value.split(/\D+/).filter(Boolean);
        if (parts.length > 1 || /\D/.test(b.value)) { parts.slice(0, 5 - i).forEach((p, j) => { boxes[i + j].value = p.slice(0, 12); }); if (parts.length <= 1) b.value = parts[0] || ''; (boxes[Math.min(4, i + parts.length)] || b).focus(); }
      });
      b.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && i < 4) { e.preventDefault(); boxes[i + 1].focus(); } });
    });
    $('#fq').onsubmit = e => {
      e.preventDefault(); if (finished || left <= 0) return;
      const nums = boxes.map(b => b.value.trim());
      const miss = nums.findIndex(x => !/^\d{1,12}$/.test(x));
      if (miss >= 0) { toast(`${miss + 1}번째 칸에 숫자를 넣으세요.`); return boxes[miss].focus(); }
      const c = nums.map(canon), v = m.f(c); left--; k++;
      const lg = $('#fcLog'), ph = lg.querySelector('.ph'); if (ph) ph.remove();
      lg.insertAdjacentHTML('beforeend', `<p><span class="qn">${k}번째</span><span class="fc-nums">${c.map(x => `<b>${x}</b>`).join('')}</span><em>→</em><strong>${v}</strong></p>`);
      lg.scrollTop = lg.scrollHeight;
      boxes.forEach(b => { b.value = ''; });
      $('#fqLeft').textContent = left ? `${left}번 남음` : '다 썼어요';
      if (!left) { $('#fqb').disabled = true; boxes.forEach(b => { b.disabled = true; }); toast('숫자 말하기를 다 썼어요. 이제 정답을 내세요.'); }
      else boxes[0].focus();
    };
    const grade = timeout => {
      const ins = [...document.querySelectorAll('#fcTests input')], got = ins.map(x => x.value.trim());
      if (!timeout && got.some(x => !/^\d+$/.test(x))) { toast('세 줄 모두 결과값을 넣으세요.'); return false; }
      const want = tests.map(m.f), hit = want.filter((w, i) => String(w) === String(+got[i])).length;
      const why = `${timeout ? '시간 종료 · ' : ''}${hit}/${tests.length} 맞힘 · ` + tests.map((r, i) => `${r.join(' ')} = ${want[i]}${m.explain ? ` (${m.explain(r)})` : ''}${got[i] ? ` · 내 답 ${got[i]}` : ''}`).join(' / ');
      end(t, hit === tests.length ? 'success' : 'fail', why); return true;
    };
    $('#fcGo').onclick = () => { if (!finished) grade(false); };
    PLAY.fivecode.grade = grade;
    boxes[0].focus();
  },
  hanoi(t, m) {
    const pegs = [[], [], []]; pegs[m.start] = m.lens.map((_, k) => m.lens.length - k);
    const words = new Set(m.words), used = [];
    let sel = -1, pending = null;
    const msg = s => { $('#hmsg').textContent = s; };
    const draw = () => {
      $('#hanoi').innerHTML = hanoiHTML(m, pegs, sel);
      $('#used').innerHTML = used.map(u => `<span>${u.d}번 ${esc(u.w)}</span>`).join('');
    };
    const form = $('#af'), inp = $('#ans');
    const closeForm = () => { form.hidden = true; pending = null; sel = -1; draw(); msg('옮길 블럭이 있는 봉을 누르세요.'); };
    $('#hanoi').onclick = e => {
      const b = e.target.closest('[data-p]'); if (!b || finished || pending) return; const p = +b.dataset.p;
      if (sel < 0) { if (!pegs[p].length) return; sel = p; draw(); return msg(`${pegs[p][pegs[p].length - 1]}번 블럭을 어느 봉으로 옮길까요?`); }
      if (p === sel) { sel = -1; draw(); return msg('옮길 블럭이 있는 봉을 누르세요.'); }
      const d = pegs[sel][pegs[sel].length - 1], top = pegs[p][pegs[p].length - 1];
      if (top && top < d) { toast('작은 블럭 위에 큰 블럭을 올릴 수 없습니다.'); return; }
      pending = { from: sel, to: p, d };
      form.hidden = false; inp.value = ''; inp.placeholder = `${m.lens[d - 1]}글자 ${m.theme}`; setTimeout(() => inp.focus(), 30);
      msg(`${d}번 블럭 → ${p + 1}번째 봉 · ${m.lens[d - 1]}글자 ${m.theme} 이름을 말하세요`);
    };
    $('#hcancel').onclick = closeForm;
    form.onsubmit = e => {
      e.preventDefault(); if (!pending || finished) return;
      const w = norm(inp.value), need = m.lens[pending.d - 1];
      const bad = s => { toast(s); form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake'); };
      if (!w) return;
      if ([...w].length !== need) return bad(`${need}글자여야 합니다.`);
      if (used.some(u => u.w === w)) return bad('이미 말한 단어입니다.');
      if (!words.has(w)) return bad(`「${w}」은(는) ${m.theme} 목록에 없습니다.`);
      pegs[pending.to].push(pegs[pending.from].pop()); used.push({ d: pending.d, w });
      form.hidden = true; pending = null; sel = -1; draw();
      if (pegs[m.goal].length === m.lens.length) return end(t, 'success', `${used.length}번 만에 완성 · ${used.map(u => u.w).join(', ')}`);
      msg('옮길 블럭이 있는 봉을 누르세요.');
    };
    draw();
  },
  coin(t, m) {
    const pred = Array(m.flips).fill(null);
    $('#coins').onclick = e => {
      const b = e.target.closest('.seg button'); if (!b || b.disabled) return; const i = +b.closest('.seg').dataset.i;
      pred[i] = b.dataset.v;
      b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      const left = pred.filter(x => !x).length; $('#toss').disabled = left > 0;
      $('#cleft').textContent = left ? `${left}개 더 예측하세요` : `예측: ${pred.map(x => x === 'H' ? '앞' : '뒤').join('')}`;
    };
    $('#toss').onclick = e => {
      e.currentTarget.disabled = true; document.querySelectorAll('.seg button').forEach(x => { x.disabled = true; });
      const res = pred.map(() => rand(2) ? 'H' : 'T'), fast = matchMedia('(prefers-reduced-motion: reduce)').matches;
      let i = 0, hits = 0;
      const next = () => {
        if (finished) return;
        if (i >= m.flips) {
          const win = hits >= m.need, say = v => v === 'H' ? '앞' : '뒤';
          return setTimeout(() => end(t, win ? 'success' : 'fail', `${hits}번 맞힘 · 예측 ${pred.map(say).join('')} / 결과 ${res.map(say).join('')}`), 600);
        }
        const c = $('#c' + i), k = i; c.classList.add('flip');
        setTimeout(() => {
          if (finished) return;
          const ok = res[k] === pred[k]; if (ok) hits++;
          c.classList.remove('flip'); c.classList.add(res[k] === 'H' ? 'head' : 'tail', ok ? 'hit' : 'miss');
          c.innerHTML = `<span>${res[k] === 'H' ? '앞' : '뒤'}</span><i>${ok ? '✓' : '✗'}</i>`;
          i++; setTimeout(next, fast ? 150 : 350);
        }, fast ? 150 : 900);
      };
      next();
    };
  },
  endword(t, m) {
    $('#af').onsubmit = e => {
      e.preventDefault(); if (finished) return;
      const inp = $('#ans'), r = endwordOK(m, inp.value);
      if (r === true) return end(t, 'success', `캡틴 「${m.rounds[S.cur.pick || 0].word}」 → 「${norm(inp.value)}」`);
      if (!r) return;
      toast(r); const f = $('#af'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); inp.select();
    };
  },
  equation(t, m) {
    const inp = $('#ans'), now = $('#eqNow');
    if (matchMedia('(pointer: coarse)').matches) inp.setAttribute('inputmode', 'none'); /* phones: the keypad below replaces the system keyboard */
    const show = () => { const v = evalExpr(inp.value); now.textContent = v.ok ? `= ${fmtNum(v.value)}` : inp.value.trim() ? '…' : '\u00a0'; };
    inp.addEventListener('input', show);
    $('#keys').onclick = e => {
      const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k;
      if (k === 'C') inp.value = ''; else if (k === '⌫') inp.value = inp.value.replace(/\s*\S\s*$/, ''); else inp.value += /[0-9]/.test(k) ? k : ` ${k} `;
      inp.value = inp.value.replace(/\s+/g, ' ').replace(/^ /, ''); show();
    };
    if ($('#puz')) $('#puz').onclick = () => $('#puz').classList.toggle('zoom');
    $('#af').onsubmit = e => {
      e.preventDefault(); if (finished) return;
      const v = evalExpr(inp.value), bad = s => { toast(s); const f = $('#af'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); };
      if (!inp.value.trim()) return;
      if (!v.ok) return bad('수식을 읽을 수 없습니다. 숫자와 + − × ÷ ( )만 쓰세요.');
      if (m.numbers) {
        const a = v.nums.slice().sort((x, y) => x - y).join(','), b = m.numbers.slice().sort((x, y) => x - y).join(',');
        if (a !== b) return bad(m.image ? '퍼즐 속 숫자를 정확히 한 번씩 써야 합니다.' : `${m.numbers.join(', ')}를 정확히 한 번씩 써야 합니다.`);
      }
      const ops = inp.value.replace(/[−–]/g, '-').replace(/[×xX*]/g, '*').replace(/[÷/]/g, '/');
      if (m.ops && [...'+-*/'].some(o => !ops.includes(o))) return bad('+ − × ÷를 모두 써야 합니다.');
      if (m.parens && !ops.includes('(')) return bad('괄호를 써야 합니다.');
      if (m.once && Math.abs(v.value - m.target) > 1e-9) return end(t, 'fail', `${inp.value.trim()} = ${fmtNum(v.value)}`);
      if (Math.abs(v.value - m.target) > 1e-9) return bad(`계산 결과가 ${fmtNum(v.value)}입니다. ${m.target}이(가) 되어야 합니다.`);
      end(t, 'success', `${inp.value.trim()} = ${m.target}`);
    };
  },
  category(t, m) {
    const r = m.rounds[(S.cur && S.cur.pick) || 0], words = new Set(r.words.map(norm)), found = [], inp = $('#ans');
    const draw = () => { $('#found').innerHTML = found.map(w => `<span>${esc(w)}</span>`).join('') + Array.from({ length: m.need - found.length }, () => '<span class="need">?</span>').join(''); };
    const bad = s => { toast(s); const f = $('#af'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); inp.select(); };
    /* returns true when this word finished the mission; quiet = called by the timeout with a typed but unsent word */
    const take = quiet => {
      const w = norm(inp.value); if (!w || finished) return false;
      if (found.includes(w)) { if (!quiet) bad('이미 말한 단어입니다.'); return false; }
      if (!words.has(w)) { if (!quiet) bad(`「${w}」은(는) ${r.topic} 목록에 없습니다.`); return false; }
      found.push(w); inp.value = ''; draw();
      if (found.length >= m.need) { end(t, 'success', `${r.topic}: ${found.join(', ')}`); return true; }
      return false;
    };
    PLAY.category.last = quiet => take(quiet);
    $('#af').onsubmit = e => { e.preventDefault(); take(false); };
    draw();
  },
  ladder(t, m) {
    /* random rungs between neighbouring lines, outcomes shuffled; the player taps a top number and the path is traced */
    const n = m.n, W = 320, H = 300, top = 40, bot = 250, rows = 9, xs = i => 30 + i * (W - 60) / Math.max(1, n - 1);
    const rungs = [];
    for (let r = 0; r < rows; r++) for (let g = 0; g < n - 1; g++) if (rand(100) < (n === 2 ? 55 : 42) && !rungs.some(x => x.r === r && Math.abs(x.g - g) === 1)) rungs.push({ r, g });
    if (!rungs.length) rungs.push({ r: rand(rows), g: rand(n - 1) });
    const ry = r => top + 18 + r * (bot - top - 36) / (rows - 1);
    const outs = Array.from({ length: n }, (_, i) => i < m.win); for (let i = n - 1; i > 0; i--) { const j = rand(i + 1); [outs[i], outs[j]] = [outs[j], outs[i]]; }
    const draw = (path, done) => {
      let g = '';
      for (let i = 0; i < n; i++) g += `<line x1="${xs(i)}" y1="${top}" x2="${xs(i)}" y2="${bot}" class="lv"/>`;
      rungs.forEach(x => { g += `<line x1="${xs(x.g)}" y1="${ry(x.r)}" x2="${xs(x.g + 1)}" y2="${ry(x.r)}" class="lv"/>`; });
      if (path) g += `<polyline points="${path.map(p => p.join(',')).join(' ')}" class="lp" pathLength="1"/>`;
      for (let i = 0; i < n; i++) {
        g += `<g class="lt" data-c="${i}" role="button" aria-label="${i + 1}번 줄"><circle cx="${xs(i)}" cy="${top - 20}" r="16"/><text x="${xs(i)}" y="${top - 20}">${i + 1}</text></g>`;
        g += `<g class="lo ${done ? (outs[i] ? 'win' : 'lose') : ''}"><rect x="${xs(i) - 26}" y="${bot + 8}" width="52" height="30" rx="8"/><text x="${xs(i)}" y="${bot + 23}">${done ? (outs[i] ? '성공' : '실패') : '?'}</text></g>`;
      }
      $('#ladder').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${n}줄 사다리">${g}</svg>`;
    };
    draw(null, false);
    let busy = false;
    $('#ladder').onclick = e => {
      const b = e.target.closest('[data-c]'); if (!b || busy || finished) return; busy = true;
      let c = +b.dataset.c; const start = c, path = [[xs(c), top]];
      for (let r = 0; r < rows; r++) {
        const y = ry(r);
        if (rungs.some(x => x.r === r && x.g === c)) { path.push([xs(c), y]); c++; path.push([xs(c), y]); }
        else if (rungs.some(x => x.r === r && x.g === c - 1)) { path.push([xs(c), y]); c--; path.push([xs(c), y]); }
      }
      path.push([xs(c), bot]);
      $('#lq').textContent = `${start + 1}번 줄을 탑니다…`;
      draw(path, false);
      const fast = matchMedia('(prefers-reduced-motion: reduce)').matches;
      setTimeout(() => {
        if (finished || !$('#ladder')) return; draw(path, true);
        setTimeout(() => end(t, outs[c] ? 'success' : 'fail', `${start + 1}번 줄 → ${c + 1}번 칸 (${outs[c] ? '성공' : '실패'})`), fast ? 300 : 900);
      }, fast ? 200 : 2000);
    };
  },
  asym(t, m) {
    const r = m.rounds[(S.cur && S.cur.pick) || 0], me = [];
    const HAN = ['일', '이', '삼', '사', '오'], val = x => /\d/.test(x) ? +x : HAN.indexOf(x) + 1;
    const draw = () => document.querySelectorAll('#asymMe span').forEach((s, i) => { s.textContent = me[i] || ''; s.classList.toggle('on', i === me.length); });
    draw();
    $('#asymPad').onclick = e => {
      const b = e.target.closest('[data-k]'); if (!b || finished) return; const k = b.dataset.k;
      if (k === '⌫') { me.pop(); return draw(); }
      if (me.length >= r.length) return;
      me.push(k); draw();
      if (me.length === r.length) {
        const bad = r.map((x, i) => (/\d/.test(x) === /\d/.test(me[i]) ? '표기 그대로' : val(x) === val(me[i]) ? '같은 값' : ''))
          .map((w, i) => w ? `${i + 1}번째 ${r[i]}→${me[i]} ${w}` : '').filter(Boolean);
        end(t, bad.length ? 'fail' : 'success', `캡틴 ${r.join(' ')} → 나 ${me.join(' ')}${bad.length ? ' · ' + bad.join(', ') : ''}`);
      }
    };
  },
  seaturtle(t, m) {
    const qn = s => String(s).normalize('NFC').toLowerCase().replace(/c\s*-\s*lock|씨\s*락|클\s*락/g, 'clock').replace(/time\s*island|타임\s*아일랜드/g, '타임아일랜드').replace(/[\s.,!?'"~·:;\-–—()\[\]「」『』<>]/g, '');
    const L = { Y: '예', N: '아니오', '-': '상관없음' };
    /* the bank entry whose keyword groups all appear and that matches the most text wins */
    const ask = raw => {
      const q = qn(raw); if (q.length < 2) return null;
      let best = null, score = 0;
      for (const e of m.bank) {
        let sc = e.k.length * 2, ok = true;
        for (const g of e.k) { const hit = Math.max(0, ...g.map(k => q.includes(qn(k)) ? qn(k).length : 0)); if (!hit) { ok = false; break; } sc += hit; }
        if (ok && sc > score) { score = sc; best = e; }
      }
      if (!best) return { a: '?', txt: '음… 잘 모르겠어요. 다르게 물어봐 주세요.' };
      let a = best.a;
      /* a negative question ("…지 않았나요?") flips a yes/no answer */
      const neg = (a === 'Y' || a === 'N') && /않|(^|\s)안\s|(^|\s)못\s|아니(었|였|지|죠|에|야|니|라)/.test(raw);
      if (neg) a = a === 'Y' ? 'N' : 'Y';
      return { a, txt: (L[a] || a) + (best.note && !neg ? ` · ${best.note}` : '') };
    };
    const logEl = $('#stLog'); let n = 0;
    const put = (q, r) => {
      const ph = logEl.querySelector('.ph'); if (ph) ph.remove();
      n++; logEl.insertAdjacentHTML('beforeend', `<p><span class="qn">Q${n}</span><span class="qt">${esc(q)}</span><b class="a-${r.a === 'Y' ? 'y' : r.a === 'N' ? 'n' : r.a === '-' ? 'x' : 'u'}">${esc(r.txt)}</b></p>`);
      logEl.scrollTop = logEl.scrollHeight;
    };
    $('#sq').onsubmit = e => { e.preventDefault(); if (finished) return; const i = $('#sqi'), q = i.value.trim(), r = ask(q); if (!r) return; put(q, r); i.value = ''; i.focus(); };
    document.querySelector('.st-ex').onclick = e => { const b = e.target.closest('.chip'); if (!b || finished) return; put(b.textContent, ask(b.textContent)); };
    const score = raw => { const q = qn(raw); return m.parts.filter(p => p.any.some(alt => [].concat(alt).every(k => q.includes(qn(k))))); };
    PLAY.seaturtle.score = score;
    if (DEBUG) PLAY.seaturtle.ask = ask;
    $('#af').onsubmit = e => {
      e.preventDefault(); if (finished) return;
      const raw = $('#ans').value.trim(); if (!raw) return;
      const hit = score(raw);
      if (hit.length >= m.need) return end(t, 'success', `핵심 ${hit.length}/${m.parts.length} (${hit.map(p => p.name).join('·')}) · “${raw}”`);
      $('#stScore').innerHTML = `방금 제출: 핵심 <b>${hit.length} / ${m.parts.length}</b> · ${m.need}개 이상이면 성공`;
      toast(`핵심 ${hit.length}/${m.parts.length} · 조금 더!`); const f = $('#af'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake');
    };
  },
  searchchain(t, m) {
    const rows = [...document.querySelectorAll('.sc-row')];
    const tn = s => String(s).normalize('NFC').toLowerCase().replace(/[\s%.,!?'"~·:\-–—()\[\]「」『』<>]/g, '');
    const lists = m.topics.map(x => { const map = new Map(); (x.items || []).forEach(it => [].concat(it).forEach(a => map.set(tn(a), [].concat(it)[0]))); return map; });
    const read = () => rows.map(row => {
      const k = row.querySelector('select').value, title = row.querySelector('input:not([type])').value.trim(), w = tn(title);
      const topic = k === '' ? null : m.topics[+k], known = topic ? lists[+k].get(w) : null;
      return { row, k: k === '' ? -1 : +k, title, w, topic, known, own: row.querySelector('.sc-own input').checked };
    });
    const draw = () => {
      const v = read();
      v.forEach(x => {
        const own = x.row.querySelector('.sc-own'), st = x.row.querySelector('.sc-st');
        own.hidden = !(x.topic && x.w && !x.known && !x.topic.strict);
        st.className = 'sc-st';
        if (!x.topic || !x.w) { st.textContent = ''; return; }
        if (x.known) { st.textContent = `✓ ${x.known}`; st.classList.add('ok'); }
        else if (x.topic.strict) { st.textContent = `✕ ${x.topic.name} 목록에 없음`; st.classList.add('bad'); }
        else { st.textContent = x.own ? '✓ 직접 인정' : '목록에 없음 · 맞으면 체크'; st.classList.add(x.own ? 'ok' : 'warn'); }
      });
      $('#scChain').innerHTML = v.filter(x => x.w).map((x, i, a) => {
        const nx = a[i + 1], link = nx ? chainLink(x.w, nx.w) : null;
        return `<span>${esc(x.title)}</span>${nx ? `<i class="${link ? 'ok' : 'bad'}">${link ? '→' : '✕'}</i>` : ''}`;
      }).join('');
    };
    $('#scRows').addEventListener('input', draw); $('#scRows').addEventListener('change', draw);
    rows.forEach((row, i) => row.querySelector('input:not([type])').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); const nx = rows[i + 1]; if (nx) nx.querySelector('select').focus(); else $('#scGo').click(); } }));
    $('#scGo').onclick = () => {
      if (finished) return;
      const v = read(), bad = s => { toast(s); const c = $('#scRows'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); };
      if (v.some(x => !x.topic || !x.w)) return bad('칸마다 주제를 고르고 제목을 쓰세요.');
      if (new Set(v.map(x => x.k)).size !== v.length) return bad(`서로 다른 주제 ${m.need}개를 써야 합니다.`);
      if (new Set(v.map(x => x.w)).size !== v.length) return bad('같은 제목을 두 번 쓸 수 없습니다.');
      const miss = v.find(x => !x.known && (x.topic.strict || !x.own));
      if (miss) return bad(miss.topic.strict ? `「${miss.title}」은(는) ${miss.topic.name} 목록에 없습니다.` : `「${miss.title}」이(가) ‘${miss.topic.name}’ 주제가 맞으면 체크하세요.`);
      for (let i = 0; i < v.length - 1; i++) if (!chainLink(v[i].w, v[i + 1].w)) return bad(`「${v[i].title}」의 끝 글자로 「${v[i + 1].title}」이(가) 시작하지 않습니다.`);
      end(t, 'success', v.map(x => `${x.title}(${x.topic.name})`).join(' → '));
    };
    draw();
  },
  board(t, m) {
    const inp = $('#ans'), found = [], sel = [];
    const words = new Set(m.words);
    const drawFound = () => { $('#found').innerHTML = found.map(w => `<span>${esc(w)}</span>`).join('') + Array.from({ length: m.need - found.length }, () => '<span class="need">?</span>').join(''); };
    const drawSel = () => document.querySelectorAll('#board button').forEach(b => b.classList.toggle('on', sel.includes(+b.dataset.i)));
    drawFound();
    $('#board').onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i;
      if (sel.includes(i)) { sel.splice(sel.indexOf(i), 1); } else if (!m.len || sel.length < m.len) sel.push(i);
      inp.value = sel.map(k => m.board[k]).join(''); drawSel();
    };
    inp.addEventListener('input', () => { sel.length = 0; drawSel(); });
    $('#bclr').onclick = () => { inp.value = ''; sel.length = 0; drawSel(); inp.focus(); };
    $('#af').onsubmit = e => {
      e.preventDefault(); const w = norm(inp.value);
      const bad = msg => { toast(msg); const f = $('#af'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); };
      if (!w) return;
      if (m.len && w.length !== m.len) return bad(`${m.len}글자 단어를 내세요.`);
      if (found.includes(w)) return bad('이미 낸 단어입니다.');
      if (!words.has(w)) return bad(m.badMsg ? m.badMsg.replace('{w}', w) : `「${w}」은(는) 판의 글자로 만든 사전 단어가 아닙니다.`);
      found.push(w); inp.value = ''; sel.length = 0; drawSel(); drawFound(); toast(`✔ ${w}`);
      if (found.length >= m.need) end(t, 'success', `찾은 단어: ${found.join(', ')}`);
    };
  },
};
function judge(t, raw, timeout) {
  if (finished) return;
  const m = mission(t);
  let v = norm(raw);
  if (m.numeric) { const d = v.match(/\d+/); v = d ? d[0] : v; }
  let ok;
  if (m.kind === 'chosung') ok = m.words.includes(v);
  else if (m.contains) { const cs = [...v], H = [].concat(m.hash); ok = false; for (let i = 0; i < cs.length && !ok; i++) for (let j = i + 1; j <= Math.min(cs.length, i + 12) && !ok; j++) ok = H.includes(hash(cs.slice(i, j).join(''))); }
  else ok = [].concat(m.hash).includes(hash(m.kind === 'order' ? raw : v));
  if (v) hunminCheck(raw, ok);
  if (!ok && m.retry && !timeout) {
    if (!v) return;
    toast(hunminNote && !S.hunmin ? `${hunminNote} · 답도 틀렸어요, 다시!` : '틀렸습니다. 시간 안에 다시 내세요.'); const f = $('#af'); if (f) { f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); }
    const i = $('#ans'); if (i) i.select(); return;
  }
  end(t, ok ? 'success' : 'fail', ok ? '' : `${timeout ? '시간 초과 · ' : ''}제출한 답: ${raw}`);
}

/* 앞말로 끝내기: true when accepted, otherwise the reason to show (empty input → '') */
function endwordOK(m, raw) {
  const r = m.rounds[(S.cur && S.cur.pick) || 0], w = norm(raw), first = [...r.word][0];
  if (!w) return '';
  if (!/^[가-힣]+$/.test(w)) return '한글 단어로 말하세요.';
  if ([...w].length < 2) return '두 글자 이상이어야 합니다.';
  if ([...w].pop() !== first) return `「${first}」(으)로 끝나는 단어여야 합니다.`;
  if (w === r.word) return '캡틴이 말한 단어는 쓸 수 없습니다.';
  if (!r.words.includes(w)) return `「${w}」은(는) ${m.dict || '국어사전'}에 없습니다.`;
  return true;
}
/* 끝말잇기 link: b starts with a's last syllable, or its 두음법칙 form (력→역, 녀→여, 라→나) */
function chainLink(a, b) {
  const last = [...a].pop(), first = [...b][0]; if (!last || !first) return false;
  if (last === first) return true;
  const c = last.charCodeAt(0) - 0xac00; if (c < 0 || c > 11171) return false;
  const ini = Math.floor(c / 588), med = Math.floor((c % 588) / 28), fin = c % 28;
  const mk = i => String.fromCharCode(0xac00 + i * 588 + med * 28 + fin);
  const yi = [2, 6, 7, 12, 17, 20].includes(med); /* ㅑ ㅕ ㅖ ㅛ ㅠ ㅣ */
  const alt = ini === 5 ? (yi ? [mk(11)] : [mk(2)]) : ini === 2 && yi ? [mk(11)] : [];  /* ㄹ→ㅇ/ㄴ, ㄴ→ㅇ */
  return alt.includes(first);
}
/* tiny arithmetic parser (no eval): numbers, + − × ÷ (also - * / x), parentheses, unary minus */
function evalExpr(src) {
  const s = String(src).replace(/[−–]/g, '-').replace(/[×xX*]/g, '*').replace(/[÷/]/g, '/').replace(/\s+/g, '');
  const nums = []; let i = 0;
  const peek = () => s[i];
  function num() {
    const mt = /^\d+(\.\d+)?/.exec(s.slice(i)); if (!mt) throw 0;
    i += mt[0].length; nums.push(+mt[0]); return +mt[0];
  }
  function atom() {
    if (peek() === '(') { i++; const v = expr(); if (peek() !== ')') throw 0; i++; return v; }
    if (peek() === '-') { i++; return -atom(); }
    return num();
  }
  function term() { let v = atom(); while (peek() === '*' || peek() === '/') { const o = s[i++], r = atom(); if (o === '/' && r === 0) throw 0; v = o === '*' ? v * r : v / r; } return v; }
  function expr() { let v = term(); while (peek() === '+' || peek() === '-') { const o = s[i++], r = term(); v = o === '+' ? v + r : v - r; } return v; }
  try { if (!s) throw 0; const v = expr(); if (i !== s.length || !isFinite(v)) throw 0; return { ok: true, value: v, nums }; } catch (e) { return { ok: false, nums }; }
}
const fmtNum = v => Number.isInteger(v) ? String(v) : String(Math.round(v * 1000) / 1000);

/* timer: requestAnimationFrame for the bar, setTimeout for the deadline (keeps working in a background tab) */
function runTimer(sec, onEnd) {
  const tm = $('#tm'); if (!tm) return;
  const bar = tm.querySelector('.bar i'), out = tm.querySelector('.sec'), t0 = performance.now(), ms = sec * 1000;
  const frame = () => {
    const left = Math.max(0, ms - (performance.now() - t0));
    bar.style.transform = `scaleX(${left / ms})`; out.textContent = Math.ceil(left / 1000);
    tm.classList.toggle('low', left < Math.min(5000, ms * 0.3));
    if (left > 0 && timer) timer.raf = requestAnimationFrame(frame);
  };
  timer = { raf: requestAnimationFrame(frame), to: setTimeout(() => { if (timer) { stopTimer(); onEnd(); } }, ms) };
}

/* ------------------------------------------------------------------ outcomes */
function record(t, r, delta) { week().results[t] = { r, delta, at: Date.now() }; S.cur = null; S.idx = seq().findIndex(x => !week().results[x]); if (S.idx < 0) S.idx = seq().length; save(); }
function end(t, outcome, why) {
  if (finished) return; finished = true; stopTimer();
  const boss = t === BOSS, shield = S.cur && S.cur.shield, mind = S.cur && S.cur.mind, caesar = S.cur && S.cur.caesar, pick = S.cur ? S.cur.pick : null;
  /* stones declared for this attempt; a time-stone rewind replays them without spending them again */
  const decl = S.cur ? { mind: !!S.cur.mind, power: !!S.cur.power, caesar: !!S.cur.caesar } : null;
  let r = outcome, delta = 0, chronosPaid = false, mindMax = false;
  const k = STAGES[S.stage].bossReward;
  if (outcome === 'pass') r = 'pass';
  else if (outcome === 'success' && mind && !boss) { mindMax = S.hp >= HP_MAX; heal(1, `${t} 성공 · 마인드 스톤`); S.stats.normalWin++; }
  else if (outcome === 'success') {
    delta = 1; S.level += 1;
    if (boss) { S.stats.bossWin++; heal(1, '보스 성공'); if (k) { S.items[k] = (S.items[k] || 0) + 1; log(`보스 성공 · ${ITEMS[k].name} 획득`); } }
    else S.stats.normalWin++;
  } else if (shield) { r = 'shield'; }
  else {
    delta = -1; S.level -= 1;
    if (boss) {
      S.stats.bossFail++; hurt(1, '보스 실패');
      if (k && S.items.chronos > 0) { S.items.chronos--; S.items[k] = (S.items[k] || 0) + 1; chronosPaid = true; log(`크로노스의 눈 사용 · 보스 실패에도 ${ITEMS[k].name} 획득`); }
    } else S.stats.normalFail++;
  }
  log(`${t}: ${R_LABEL[r]}${why ? ' · ' + why : ''}`);
  record(t, r, delta);
  if (mind && r === 'success') week().results[t].mind = mindMax ? 'max' : true;
  if (r === 'fail' && !boss && decl && (decl.mind || decl.power || decl.caesar)) week().results[t].decl = decl;
  if (chronosPaid) week().results[t].chronos = true;
  if (boss && STAGES[S.stage].bossReward === 'box') { S.items.box = 1; S.boxKind = r === 'success' || chronosPaid ? 'hope' : 'despair'; log(`슈뢰딩거의 상자 · ${S.boxKind === 'hope' ? '희망편' : '절망편'}`); }
  if (caesar && r === 'success') applyCaesar(t, week().results[t]);
  if (pick != null) week().results[t].pick = pick;
  if (boss && hellInfo) { week().results[t].roulette = hellInfo; hellInfo = null; }
  if (boss && S.hunmin && S.hunmin.stage === S.stage) hunminSettle('success', '보스가 끝날 때까지 외래어 없음');
  save();
  go('result', { t, r, why });
}
SCREENS.result = ({ t, r, why }) => {
  const m = mission(t), boss = t === BOSS, wr = week().results[t];
  const big = { success: 'SUCCESS', fail: 'FAIL', pass: 'PASS', shield: 'SAFE', space: 'PASS', hunmin: 'START' }[r];
  const delta = { success: boss ? '+1 Level · +1 HP' : '+1 Level', fail: boss ? '−1 Level · −1 HP' : '−1 Level', pass: 'Level 변화 없음', shield: '🛡️ 방패로 패스 처리 · Level 변화 없음', space: '🔷 실패 무효 · 패스 처리', hunmin: '보스가 끝날 때까지 외래어 금지' }[r];
  const deltaTxt = wr && wr.mind && r === 'success' ? (wr.mind === 'max' ? '🟡 마인드 스톤 · HP가 이미 최대라 변화 없음 (Level 대신)' : '🟡 마인드 스톤 · +1 HP (Level 대신)') : delta;
  const canSpace = r === 'fail' && !boss && !FIN() && S.items.space > 0 && wr && wr.r === 'fail';
  const canTime = r === 'fail' && !boss && !FIN() && S.items.time > 0 && wr && wr.r === 'fail';
  let reveal = '';
  if ((r === 'fail' || r === 'shield' || r === 'space') && m.reveal) reveal = `<div class="reveal">정답 <b>${esc(m.reveal)}</b></div>`;
  if ((r === 'fail' || r === 'shield' || r === 'space') && m.kind === 'chosung') reveal = `<div class="reveal">인정 단어 예 <b>${esc(m.words.filter((_, i) => i % 5 === 0).slice(0, 4).join(', '))}</b> 외 ${m.words.length - 4}개</div>`;
  if ((r === 'fail' || r === 'shield' || r === 'space') && m.kind === 'board') reveal = `<div class="reveal">가능한 단어 예 <b>${esc((m.examples || m.words.slice(0, 4)).join(', '))}</b> 외 ${m.words.length - 4}개</div>`;
  if ((r === 'fail' || r === 'shield' || r === 'space') && m.kind === 'endword') { const rd = m.rounds[(wr && wr.pick) || 0], ex = ['배우', '경우', '나무', '업무', '장소', '청소', '사고', '창고', '가수', '박수'].filter(w => rd.words.includes(w)); reveal = `<div class="reveal">「${esc(rd.word)}」 → 인정 단어 예 <b>${esc(ex.concat(rd.words.slice(0, 3 - Math.min(ex.length, 3))).slice(0, 3).join(', '))}</b> 외 ${rd.words.length - 3}개</div>`; }
  if (m.kind === 'seaturtle' && m.story) reveal = `<div class="reveal st-story"><small>전말</small>${m.story.map(x => `<p>${esc(x)}</p>`).join('')}</div>`;
  if ((r === 'fail' || r === 'shield' || r === 'space') && m.kind === 'category') { const rd = m.rounds[(wr && wr.pick) || 0]; reveal = `<div class="reveal">${esc(rd.topic)} 예 <b>${esc(rd.words.slice(0, 6).join(', '))}</b> 외 ${rd.words.length - 6}개</div>`; }
  if ((r === 'fail' || r === 'shield' || r === 'space') && m.kind === 'hanoi') reveal = `<div class="reveal">${m.lens.map((n, i) => `${i + 1}번(${n}글자) 예 <b>${esc(m.words.filter(w => [...w].length === n).slice(0, 3).join(', '))}</b>`).join('<br>')}</div>`;
  const reward = boss && STAGES[S.stage].bossReward && (r === 'success' || (wr && wr.chronos)) ? (() => { const k = STAGES[S.stage].bossReward; return `<p class="note">${r === 'success' ? '' : '⏳ 크로노스의 눈 덕분에 '}${ITEMS[k].icon} <b>${ITEMS[k].name}</b> 획득 — ${esc(ITEMS[k].desc)}</p>`; })() : '';
  const box = boss && STAGES[S.stage].bossReward === 'box' && S.boxKind ? `<p class="note">📦 <b>슈뢰딩거의 상자</b> ${esc(BOX_TXT[S.boxKind])}</p>` : '';
  const rl = wr && wr.roulette, hl = rl ? `<p class="note">🌀 지옥의 룰렛 (${esc(rl.grade)}) · ${rl.what ? esc(rl.what) + (rl.n ? ` · 기록 ${rl.n}개 바뀜` : '') : `레벨 룰렛 ${fmtLv(rl.lv)} · ${esc(rl.name)} → ${esc(rl.combo)} · 기록 ${rl.n}개 바뀜 (Level ${fmtLv(rl.d)})`}</p>` : '';
  const hm = hunminNote ? `<p class="note">${esc(hunminNote)}</p>` : ''; hunminNote = '';
  const hmLive = r === 'hunmin' ? '<p class="note">🗣️ 지금부터 입력한 답에 외래어가 섞이면 즉시 실패합니다. 결과는 보스가 끝난 뒤 정해집니다.</p>' : '';
  const cz = wr && wr.caesar ? `<p class="note">☀️ 카이사르의 달력 · 1~6단계 ${esc(t)} 결과 ${wr.caesar.n}개를 패스로 바꿨습니다 (Level ${wr.caesar.d >= 0 ? '+' : ''}${wr.caesar.d})</p>` : '';
  const last = allDone();
  return `<div class="card result ${r}"><div class="eyebrow">${stLabel()} · ${t}</div><div class="word">${big}</div>
    <div class="delta">${deltaTxt}</div>${why ? `<p class="why">${esc(why)}</p>` : ''}${reveal}${box || reward}${hl}${cz}${hm}${hmLive}
    ${S.out ? '<p class="note">HP가 0이 되었습니다.</p>' : ''}
    <div class="btns">${canTime ? `<button class="btn" type="button" id="useTime">🟢 타임 스톤 · 같은 문제 재도전 <small>(${S.items.time})</small></button>` : ''}${canSpace ? `<button class="btn" type="button" id="useSpace">🔷 스페이스 스톤 사용 <small>(${S.items.space})</small></button>` : ''}
      <button class="btn go big" type="button" id="next">${S.out ? '결과 보기' : last ? (FIN() ? '회차 결산' : '단계 결산') : FIN() ? '다음 문제' : '다음 미션'}</button></div></div>`;
};
BIND.result = ({ t }) => {
  $('#next').onclick = () => {
    if (S.out) return go('out');
    if (allDone()) return finishWeek();
    go('brief');
  };
  const tb = $('#useTime');
  if (tb) tb.onclick = () => {
    const wr = week().results[t]; if (!wr || wr.r !== 'fail' || S.items.time <= 0) return;
    /* rewind: undo the failure, then run the same mission (same drawn word/topic) again */
    S.items.time--; S.level += 1; S.stats.normalFail--; delete week().results[t];
    S.idx = seq().indexOf(t); S.cur = { type: t, pick: wr.pick != null ? wr.pick : null };
    /* the stones declared for the failed attempt were already spent: the rewound attempt keeps them */
    const keep = wr.decl ? { mind: wr.decl.mind, power: wr.decl.power && timed(mission(t)), caesar: wr.decl.caesar } : null;
    const kept = keep ? [keep.mind && '🟡 마인드', keep.power && '🟣 파워', keep.caesar && '☀️ 카이사르'].filter(Boolean).join(' · ') : '';
    log(`${t}: 타임 스톤으로 재도전${kept ? ` (${kept} 유지)` : ''}`); save(); toast(`🟢 시간을 되돌립니다. 같은 문제로 재도전!${kept ? ` (${kept} 유지)` : ''}`); challenge(t, keep);
  };
  const sp = $('#useSpace');
  if (sp) sp.onclick = () => {
    const wr = week().results[t]; if (!wr || wr.r !== 'fail' || S.items.space <= 0) return;
    S.items.space--; S.level += 1; S.stats.normalFail--; wr.r = 'space'; wr.delta = 0; log(`${t}: 스페이스 스톤으로 실패 무효`); save();
    go('result', { t, r: 'space' });
  };
};

/* ---- 단계 결산: negative stage level costs 1 HP */
function finishWeek() {
  const w = week();
  if (!w.closed) {
    w.level = weekLevel(); w.closed = true;
    if (w.level < 0 && !FIN()) hurt(1, `${S.stage}단계 Level 합 ${w.level}`);
    S.phase = 'weekEnd'; save();
  }
  go(S.out ? 'out' : 'weekEnd');
}
SCREENS.weekEnd = () => {
  const w = week(), res = w.results;
  const rows = seq().map((t, i) => { const r = res[t] || { r: '', delta: 0 }; return `<tr><td>${i + 1}</td><td>${t}</td><td class="r-${r.r}">${R_LABEL[r.r] || '-'}</td><td class="num">${r.delta > 0 ? '+' : ''}${r.delta}</td></tr>`; }).join('');
  const hpRows = w.hp.map(h => `<li>${h.d > 0 ? '+' : ''}${h.d} HP · ${esc(h.why)}</li>`).join('') || '<li>변화 없음</li>';
  const hasNext = S.stage < LAST_STAGE, nextReady = !!STAGES[S.stage + 1];
  if (FIN()) return `<div class="card"><div class="eyebrow">${stLabel()} 결산</div><h2 style="margin-top:6px">이번 회차 Level ${fmtLv(w.level)} · 누적 Level ${fmtLv(S.level)}</h2>
    <table class="sum"><thead><tr><th>#</th><th>테마</th><th>결과</th><th style="text-align:right">Level</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="hint">최종장은 HP가 변하지 않습니다. (HP ${S.hp})</p>
    <div class="btns">${S.stage < FIN_LAST && STAGES[S.stage + 1] ? `<button class="btn go big" type="button" id="nextStage">${S.stage + 1 - LAST_STAGE}회차로</button>` : '<button class="btn go big" type="button" id="toEnding">최종 Level 확정</button>'}</div></div>`;
  return `<div class="card"><div class="eyebrow">${S.stage}단계 결산</div><h2 style="margin-top:6px">이번 단계 Level ${w.level > 0 ? '+' : ''}${w.level} · 누적 Level ${S.level > 0 ? '+' : ''}${S.level}</h2>
    <table class="sum"><thead><tr><th>#</th><th>미션</th><th>결과</th><th style="text-align:right">Level</th></tr></thead><tbody>${rows}</tbody></table>
    <h3 style="margin-top:18px;font-size:16px">HP 변화</h3><ul>${hpRows}</ul>
    <div class="btns">${hasNext ? `<button class="btn go big" type="button" id="nextStage">${S.stage + 1}단계로</button>` : '<button class="btn go big" type="button" id="toFinal">최종 결과</button>'}</div>
    ${hasNext && !nextReady ? `<p class="hint">${S.stage + 1}단계 문제는 아직 준비 중입니다. 진행 상황은 저장되어 있으니 나중에 이어서 할 수 있어요.</p>` : ''}</div>`;
};
BIND.weekEnd = () => {
  const n = $('#nextStage');
  if (n) n.onclick = () => { S.stage++; S.phase = 'order'; S.order = FIN() ? FTHEMES() : NORMAL.slice(); S.idx = 0; save(); go(STAGES[S.stage] ? 'order' : 'wait'); };
  const f = $('#toFinal'); if (f) f.onclick = () => { S.phase = 'final'; save(); go('final'); };
  const e = $('#toEnding'); if (e) e.onclick = () => { S.phase = 'ending'; S.finalLevel = S.level; S.ended = Date.now(); log(`최종장 완주 · 최종 Level ${fmtLv(S.level)} 확정`); save(); go('ending'); };
};
SCREENS.wait = () => `<div class="card brief"><div class="eyebrow">${S.stage}단계</div><div class="type" style="font-size:56px">준비 중</div>
  <p class="desc">${S.stage}단계 문제는 아직 준비되지 않았습니다. 지금까지의 진행 상황은 저장되어 있어요.</p>
  <div class="btns"><a class="btn" href="../index.html">메인 메뉴</a><button class="btn ghost" type="button" id="toHome">Stage 90 처음 화면</button></div></div>`;
BIND.wait = () => { $('#toHome').onclick = () => go('home'); };
SCREENS.out = () => `<div class="card result fail"><div class="eyebrow">STAGE 90</div><div class="word">OUT</div>
  <p class="desc">HP가 0이 되어 Stage 90에서 퇴장합니다. ${S.stage}단계 · 최종 Level ${S.level > 0 ? '+' : ''}${S.level}</p>
  <div class="btns" style="justify-content:center"><button class="btn go big" type="button" id="again">새로 시작</button><button class="btn ghost" type="button" id="toHome">처음 화면</button></div></div>`;
BIND.out = () => { $('#again').onclick = start; $('#toHome').onclick = () => go('home'); };
/* per-stage summary rows (1~9단계, then the final chapter's rounds) */
const stageRows = ks => ks.filter(k => S.weeks[k]).map(k => { const xs = Object.values(S.weeks[k].results), c = r => xs.filter(x => r.includes(x.r)).length, lv = xs.reduce((a, x) => a + (x.delta || 0), 0);
  return `<tr><td>${stLabel(k)}</td><td>${c(['success'])} · ${c(['pass', 'shield', 'space'])} · ${c(['fail'])}${xs.some(x => x.hell === true) ? ' 🌀' : ''}</td><td class="num">${fmtLv(lv)}</td></tr>`; }).join('');
const hellRow = () => { const h = Object.values(S.weeks).map(w => w.results[BOSS] && w.results[BOSS].roulette).find(Boolean); return h ? `<tr><td colspan="2">🌀 지옥의 룰렛 · 레벨 룰렛</td><td class="num">${fmtLv(h.lv)}</td></tr>` : ''; };
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const canFinal = () => !!S && !S.out && S.hp > 0 && !!STAGES[FIN_FIRST];
SCREENS.final = () => `<div class="card result success"><div class="eyebrow">90 STAGES CLEAR</div><div class="word">FINISH</div>
  <div class="delta">최종 Level ${S.level > 0 ? '+' : ''}${S.level} · HP ${S.hp}</div>
  <p class="why">90개의 스테이지를 모두 지나왔습니다. 도르마무와의 거래도 끝났습니다.</p>
  <table class="sum"><thead><tr><th>단계</th><th>성공 · 패스 · 실패</th><th style="text-align:right">Level</th></tr></thead><tbody>${stageRows(range(1, LAST_STAGE))}${hellRow()}</tbody></table>
  <p class="why">보스 성공 ${S.stats.bossWin} · 일반 성공 ${S.stats.normalWin} · 패스 ${S.stats.passes} · 물약 ${S.items.potion}${Object.values(S.weeks).some(w => Object.values(w.results).some(x => x.hell === true)) ? ' · 🌀 지옥의 룰렛으로 바뀐 기록 포함' : ''}</p>
  ${canFinal() ? `<div class="fin-gate"><div class="eyebrow">TIME PRIZON · 최종장</div><p>HP를 지킨 채 9단계까지 완주했습니다. <b>최종장</b>에 도전할 수 있습니다.</p>
    <div class="btns" style="justify-content:center"><button class="btn go big" type="button" id="toFin">최종장 도전</button></div></div>` : ''}
  <div class="btns" style="justify-content:center"><button class="btn ghost" type="button" id="toHome">처음 화면</button></div></div>`;
BIND.final = () => {
  $('#toHome').onclick = () => go('home');
  const f = $('#toFin'); if (f) f.onclick = () => { S.phase = 'finIntro'; log('최종장 입장'); save(); go('finIntro'); };
};

/* ---- 최종장: intro (rules + time table) → 연습 1·2 (no score) → round 1~4 → 최종 Level 확정 */
SCREENS.finIntro = () => {
  const rs = range(FIN_FIRST, FIN_LAST).filter(k => STAGES[k]), th = FTHEMES();
  return `<div class="card"><div class="eyebrow">TIME PRIZON · 최종장</div><h2 style="margin-top:6px">${th.length}개 테마 × ${rs.length}회차</h2>
    <ul class="fin-rules"><li>회차마다 ${th.map(esc).join('·')} 테마를 한 문제씩, 원하는 순서로 풉니다.</li>
      <li>성공 <b>+1 Level</b> · 실패 <b>−1 Level</b>. 보스가 없고 <b>패스·아이템을 쓸 수 없으며 HP는 변하지 않습니다.</b></li>
      <li>대부분 한 번만 제출할 수 있습니다. 시간이 끝날 때 입력칸에 적어 둔 답은 제출한 것으로 봅니다.</li>
      <li>${rs.length}회차를 모두 마치면 <b>최종 Level이 확정</b>됩니다. 지금 Level ${fmtLv(S.level)}에서 시작합니다.</li></ul>
    <div class="fin-tt"><table class="sum"><thead><tr><th>테마</th>${rs.map(k => `<th class="num">${k - LAST_STAGE}회차</th>`).join('')}</tr></thead>
      <tbody>${th.map(t => `<tr><td>${esc(t)}</td>${rs.map(k => `<td class="num">${STAGES[k].missions[t].time}초</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="btns"><button class="btn go big" type="button" id="toPrac">연습 문제 풀기</button><button class="btn big" type="button" id="skipPrac">연습 건너뛰고 시작</button></div></div>`;
};
BIND.finIntro = () => { $('#toPrac').onclick = () => go('practice', 0); $('#skipPrac').onclick = startFinal; };
const pracList = () => Object.values((STAGES[FIN_FIRST] && STAGES[FIN_FIRST].practice) || {});
SCREENS.practice = i => {
  const m = pracList()[i];
  return `<div class="card qcard"><div class="tag">최종장 · ${esc(m.name)} (${i + 1}/${pracList().length}) · 점수 없음 · 시간 제한 없음</div>${m.html}
    ${answerBox(m.placeholder || '정답', '제출')}<div id="pracRes" aria-live="polite"></div>
    <div class="btns"><button class="btn ${i + 1 < pracList().length ? '' : 'go big'}" type="button" id="pracNext">${i + 1 < pracList().length ? '다음 연습' : '최종장 1회차 시작'}</button></div></div>`;
};
BIND.practice = i => {
  const m = pracList()[i];
  $('#af').onsubmit = e => {
    e.preventDefault(); const v = norm($('#ans').value); if (!v) return;
    const ok = [].concat(m.hash).includes(hash(v));
    $('#pracRes').innerHTML = `<div class="reveal ${ok ? 'ok' : ''}">${ok ? '⭕ 정답!' : '❌ 오답'} · 정답 <b>${esc(m.reveal)}</b></div>`;
  };
  $('#pracNext').onclick = () => i + 1 < pracList().length ? go('practice', i + 1) : startFinal();
};
function startFinal() { S.stage = FIN_FIRST; S.phase = 'order'; S.order = FTHEMES(); S.idx = 0; S.finStart = S.level; log('최종장 1회차 시작'); save(); go('order'); }
SCREENS.ending = () => {
  const fl = S.finalLevel != null ? S.finalLevel : S.level, gain = S.finStart != null ? fl - S.finStart : null;
  return `<div class="card result success"><div class="eyebrow">TIME PRIZON · 최종장 CLEAR</div><div class="word">FINAL</div>
  <div class="delta">최종 Level ${fmtLv(fl)} 확정</div>
  <p class="why">90 Stage와 최종장 36문제를 모두 마쳤습니다.${gain != null ? ` 최종장에서 ${fmtLv(gain)} Level.` : ''} 이 기록이 마지막 Level입니다.</p>
  <table class="sum"><thead><tr><th>단계</th><th>성공 · 패스 · 실패</th><th style="text-align:right">Level</th></tr></thead><tbody>${stageRows(range(1, LAST_STAGE))}${hellRow()}${stageRows(range(FIN_FIRST, FIN_LAST))}
    <tr><td colspan="2"><b>최종 Level</b></td><td class="num"><b>${fmtLv(fl)}</b></td></tr></tbody></table>
  <div class="btns" style="justify-content:center"><button class="btn ghost" type="button" id="toHome">처음 화면</button><a class="btn" href="../index.html">메인 메뉴</a></div></div>`;
};
BIND.ending = () => { $('#toHome').onclick = () => go('home'); };

/* ------------------------------------------------------------------ roulette art */
const wheels = m => m.wheels || [m.slices];
function wheelSVG(sl) {
  const n = sl.win + sl.lose, seg = 360 / n, R = 100;
  const pt = a => [R + R * Math.sin(a * Math.PI / 180), R - R * Math.cos(a * Math.PI / 180)];
  let s = '';
  for (let k = 0; k < n; k++) {
    const a0 = k * seg, a1 = a0 + seg, [x0, y0] = pt(a0), [x1, y1] = pt(a1), win = k < sl.win;
    const mid = (a0 + a1) / 2, tx = R + 64 * Math.sin(mid * Math.PI / 180), ty = R - 64 * Math.cos(mid * Math.PI / 180);
    s += `<path d="M${R} ${R} L${x0} ${y0} A${R} ${R} 0 0 1 ${x1} ${y1} Z" fill="${win ? (k % 2 ? '#1d6e8a' : '#26869f') : '#d8344a'}" stroke="#090b16" stroke-width="1.5"/>`;
    s += `<text x="${tx}" y="${ty}" fill="#fff" font-size="15" font-weight="700" text-anchor="middle" dominant-baseline="middle" transform="rotate(${mid} ${tx} ${ty})" font-family="IBM Plex Sans KR, sans-serif">${win ? '성공' : '실패'}</text>`;
  }
  return `<div class="wheel-wrap"><div class="pointer"></div><div class="wclip"><svg id="wheel" viewBox="0 0 200 200" aria-label="성공 ${sl.win}칸, 실패 ${sl.lose}칸 룰렛">${s}<circle cx="100" cy="100" r="14" fill="#090b16" stroke="#ffc94a" stroke-width="3"/></svg></div></div>`;
}

/* ------------------------------------------------------------------ boot */
/* a mission that was running when the page closed counts as a failure (no peeking by reloading) */
if (S && S.cur && S.cur.live) {
  const t = S.cur.type; finished = false;
  view = 'boot'; end(t, 'fail', '도전 중에 페이지를 떠나 실패 처리되었습니다');
  toast('진행 중이던 미션은 실패로 처리됐습니다.');
} else if (S && S.cur && S.cur.reality) {
  view = 'boot'; go('reality');
} else go('home');

addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });
if (DEBUG) window.__s90 = { get S() { return S; }, STAGES, go, end, judge, hash, norm, resume, fresh: () => { S = fresh(); save(); } };
})();
