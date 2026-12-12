/* CORE TIME VAULT (8주차): 그대로 남아 있네. Theme data and room for the Back Stage engine.
   Room: x -6..6, z -5.5 (front: the round CORE TIME VAULT door, the keeper statue, the vault terminal) .. 5.5 (back: exit door), ceiling 4.6.
   Left wall = vault blueprint (maze), safe-deposit lockers (L1), sketchbook desk (poem). Right wall = teller counter with the ledger (L2),
   ATM (L4), backup server desk (capacity log). Back = filing cabinet (L3), poster, exit door. Center = waiting bench with a phone (chat). */
(() => {
'use strict';
const api = BackStage.api;
const { THREE, scene, TAU, DIGITS, AZ, M, Bm, bx, cy, mesh, grp, collide, rng, tex, imgTex, plane, rrect, glow, glowText, buildDust,
  zl, V3, props, locks3d, tickers, padlock, keypadTex, makeInteract, exitDoor, poster, framed, P, ptext, kid, SKIN, PW, PH } = api;

/* ---------------------------------------------------------------- optical overlay puzzle (L1 related)
   Ported from the original Google Sites embed: a 16×16 letter sheet and an opaque mask with five windows. The mask is printed
   upside down, so the windows only land on the code after turning it 180° (they then form a J). The sheet letters are seeded so
   every player sees the same sheet. */
const OV = { RES: 1200, GRID: 16, PAD: 108, CH: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', TURN: 180,
  cells: [[11, 2], [13, 6], [12, 13], [7, 13], [2, 13]], code: '26LOG' };
let ovSheet = null, ovMask = null;
function ovCell() { return (OV.RES - OV.PAD * 2) / OV.GRID; }
function ovBuild() {
  const r = rng(3737), grid = Array.from({ length: OV.GRID }, () => Array.from({ length: OV.GRID }, () => OV.CH[Math.floor(r() * OV.CH.length)]));
  OV.cells.forEach(([y, x], i) => { grid[y][x] = OV.code[i]; });
  const cs = ovCell();
  ovSheet = document.createElement('canvas'); ovSheet.width = ovSheet.height = OV.RES;
  const b = ovSheet.getContext('2d');
  b.fillStyle = '#fcfbf9'; b.fillRect(0, 0, OV.RES, OV.RES);
  b.strokeStyle = '#1e293b'; b.lineWidth = 4; b.strokeRect(36, 36, OV.RES - 72, OV.RES - 72);
  b.font = `800 ${Math.round(cs * 0.52)}px "JetBrains Mono", "IBM Plex Mono", monospace`; b.textAlign = 'center'; b.textBaseline = 'middle';
  for (let y = 0; y < OV.GRID; y++) for (let x = 0; x < OV.GRID; x++) {
    const px = OV.PAD + x * cs, py = OV.PAD + y * cs;
    b.strokeStyle = '#94a3b8'; b.lineWidth = 1.5; b.strokeRect(px, py, cs, cs);
    b.strokeStyle = '#475569'; b.lineWidth = 2; const k = 6;
    for (const [ax, ay, dx, dy] of [[px, py, 1, 1], [px + cs, py, -1, 1], [px, py + cs, 1, -1], [px + cs, py + cs, -1, -1]]) { b.beginPath(); b.moveTo(ax, ay + dy * k); b.lineTo(ax, ay); b.lineTo(ax + dx * k, ay); b.stroke(); }
    b.fillStyle = '#0f172a'; b.save(); b.translate(px + cs / 2, py + cs / 2 + 2); if (grid[y][x] === 'O') b.scale(1.3, 1); b.fillText(grid[y][x], 0, 0); b.restore();
  }
  ovMask = document.createElement('canvas'); ovMask.width = ovMask.height = OV.RES;
  const a = ovMask.getContext('2d');
  a.save(); a.translate(OV.RES / 2, OV.RES / 2); a.rotate(-OV.TURN * Math.PI / 180); a.translate(-OV.RES / 2, -OV.RES / 2);
  a.fillStyle = '#0f1117'; a.fillRect(0, 0, OV.RES, OV.RES);
  a.strokeStyle = '#334155'; a.lineWidth = 4; a.strokeRect(36, 36, OV.RES - 72, OV.RES - 72);
  OV.cells.forEach(([y, x]) => {
    const cx = OV.PAD + x * cs + cs / 2, cy2 = OV.PAD + y * cs + cs / 2, w = cs * 0.88;
    a.save(); a.globalCompositeOperation = 'destination-out'; a.fillRect(cx - w / 2, cy2 - w / 2, w, w); a.restore();
    a.strokeStyle = '#64748b'; a.lineWidth = 1.5; a.strokeRect(cx - w / 2, cy2 - w / 2, w, w);
  });
  a.restore();
}
function overlayWidget(el) {
  el.innerHTML = `<div class="ov"><div class="ov-stage"><canvas class="ov-b" aria-label="알파벳과 숫자가 16×16칸에 적힌 기록 시트"></canvas><canvas class="ov-a" aria-label="구멍 다섯 개가 뚫린 검은 마스크"></canvas></div>
    <div class="ov-bar"><button type="button" data-r="-15">↺ 15°</button><button type="button" data-r="15">↻ 15°</button><button type="button" data-reset>처음 위치</button><span class="ov-ang">0°</span></div>
    <p class="ov-help">검은 마스크를 끌어서 옮기고, 마우스 휠 · 우클릭(또는 Shift) 드래그 · 두 손가락으로 돌릴 수 있어요. 칸에 가까워지면 딱 맞게 붙습니다.</p></div>`;
  const stage = el.querySelector('.ov-stage'), cb = el.querySelector('.ov-b'), ca = el.querySelector('.ov-a'), ang = el.querySelector('.ov-ang');
  const draw = () => { if (!ovSheet) ovBuild(); cb.width = ca.width = OV.RES; cb.height = ca.height = OV.RES; cb.getContext('2d').drawImage(ovSheet, 0, 0); ca.getContext('2d').drawImage(ovMask, 0, 0); };
  draw();
  document.fonts?.load('800 40px "JetBrains Mono"').then(() => { if (!OV.fontsDone) { OV.fontsDone = true; ovSheet = null; } draw(); }).catch(() => {});
  /* position in units of the stage width, so it survives resizing (and pinned cards) */
  const S = { x: -0.06, y: 0.05, rot: 0 };
  const W = () => stage.getBoundingClientRect().width || 1;
  const apply = () => { const w = W(); ca.style.transform = `translate(${S.x * w}px, ${S.y * w}px) rotate(${S.rot}deg)`; const d = ((Math.round(S.rot) % 360) + 360) % 360; ang.textContent = d + '°'; };
  const lim = 0.35, clamp = v => Math.max(-lim, Math.min(lim, v));
  const cellW = () => 0.9 * ovCell() / OV.RES;   /* one sheet cell as a fraction of the stage width */
  function snap() {
    const q = Math.round(S.rot / 90) * 90; if (Math.abs(S.rot - q) < 4) S.rot = q;
    const c = cellW();
    for (const k of ['x', 'y']) { const n = Math.round(S[k] / c) * c; if (Math.abs(S[k] - n) < c * 0.28) S[k] = n; }
    apply();
  }
  const pts = new Map(); let mode = null, start = null;
  const center = () => { const r = ca.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const angOf = (p, c) => Math.atan2(p.y - c.y, p.x - c.x) * 180 / Math.PI;
  ca.addEventListener('contextmenu', e => e.preventDefault());
  ca.addEventListener('pointerdown', e => {
    e.preventDefault(); ca.setPointerCapture?.(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); ca.classList.add('drag');
    if (pts.size === 2) { const [p, q] = [...pts.values()]; mode = 'pinch'; start = { a: Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI, rot: S.rot }; }
    else if (e.button === 2 || e.shiftKey) { mode = 'rot'; start = { a: angOf({ x: e.clientX, y: e.clientY }, center()), rot: S.rot }; }
    else { mode = 'move'; start = { x: e.clientX, y: e.clientY, sx: S.x, sy: S.y }; }
  });
  ca.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY;
    if (mode === 'pinch' && pts.size >= 2) { const [a, b] = [...pts.values()]; S.rot = Math.round((start.rot + Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI - start.a) * 10) / 10; }
    else if (mode === 'rot') S.rot = Math.round((start.rot + angOf(p, center()) - start.a) * 10) / 10;
    else if (mode === 'move') { const w = W(); S.x = clamp(start.sx + (e.clientX - start.x) / w); S.y = clamp(start.sy + (e.clientY - start.y) / w); }
    apply();
  });
  const up = e => { if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); if (pts.size === 1 && mode === 'pinch') { const [p] = [...pts.values()]; mode = 'move'; start = { x: p.x, y: p.y, sx: S.x, sy: S.y }; return; } if (!pts.size) { mode = null; ca.classList.remove('drag'); snap(); } };
  ca.addEventListener('pointerup', up); ca.addEventListener('pointercancel', up);
  ca.addEventListener('wheel', e => { e.preventDefault(); S.rot += Math.sign(e.deltaY) * 5; apply(); clearTimeout(OV.wt); OV.wt = setTimeout(snap, 250); }, { passive: false });
  el.querySelectorAll('[data-r]').forEach(b => b.addEventListener('click', () => { S.rot += +b.dataset.r; snap(); }));
  el.querySelector('[data-reset]').addEventListener('click', () => { S.x = -0.06; S.y = 0.05; S.rot = 0; apply(); });
  const ro = new ResizeObserver(apply); ro.observe(stage);
  apply();
  window.__ov = S;   /* handy for checking (only read in #debug sessions) */
  return () => ro.disconnect();
}

/* ---------------------------------------------------------------- the loop device (L6): time-deposit terminal
   The vault does not throw failed attempts away: every "도전" is printed into a passbook as a deposit (the original form's ten
   lines, 도전1회차실패 … 10번째도전), and the clock rewinds for another try. After the tenth try the terminal asks for the words
   that end the loop: "I'll break the ____", four lowercase letters on a dial. */
const LOOP_STEPS = ['도전1회차실패', '또2회차실패', '다시3회차실패', '그리고4회차실패', '역시5회차실패', '한번더6회차실패', '성공인줄알았으나7회차실패', '게다가8회차실패', '심지어9회차실패', '10번째도전'];
let loopAt = 0;
function loopDevice(root, L, solved, ctx) {
  root.className = 'tdep';
  const head = '<div class="td-head"><b>TIME DEPOSIT</b><span>CORE TIME VAULT · 시간 적립 단말기</span><small>실패한 시간도 버려지지 않습니다. 모두 이 통장에 적립됩니다.</small></div>';
  if (solved) { root.innerHTML = head + '<div class="td-done">루프가 끊어졌습니다. 적립된 시간 10회분을 모두 찾아갑니다.</div>'; return null; }
  root.innerHTML = head + '<div class="td-book"><div class="td-row td-th"><span>회차</span><span>기록</span><span>적립</span></div><div class="td-rows"></div></div><div class="td-act"></div>';
  const rows = root.querySelector('.td-rows'), act = root.querySelector('.td-act');
  let dial = null;
  const row = (i, fresh) => {
    const d = document.createElement('div'); d.className = 'td-row' + (fresh ? ' fresh' : '');
    const last = i === LOOP_STEPS.length - 1;
    d.innerHTML = `<span>${String(i + 1).padStart(2, '0')}</span><span>${ctx.esc(LOOP_STEPS[i])}</span><span class="${last ? 'go' : 'st'}">${last ? '도전 중' : '실패 · 적립'}</span>`;
    rows.appendChild(d); rows.scrollTop = rows.scrollHeight;
  };
  for (let i = 0; i < loopAt; i++) row(i, false);
  function renderAct() {
    if (loopAt < LOOP_STEPS.length) {
      act.innerHTML = `<button type="button" class="td-btn"><span class="td-clock">⟲</span>${loopAt ? '다시 도전하기' : '도전하기'} <em>${loopAt} / ${LOOP_STEPS.length}</em></button><p class="td-note">${loopAt ? '시간이 되감겼습니다. 같은 순간으로 돌아왔습니다.' : '버튼을 누르면 도전이 기록됩니다.'}</p>`;
      act.querySelector('.td-btn').addEventListener('click', press);
    } else {
      act.innerHTML = `<p class="td-final">수 없이 많은 도전 끝에,<br><b>I'll break the</b></p><div class="td-dial"></div>`;
      dial = ctx.dial(act.querySelector('.td-dial'), api.az, 4);
      setTimeout(() => act.scrollIntoView({ block: 'end', behavior: 'smooth' }), 60);
    }
  }
  function press() {
    if (loopAt >= LOOP_STEPS.length) return;
    row(loopAt, true); loopAt++; ctx.sfx.tick();
    const c = act.querySelector('.td-clock'); if (c) { c.classList.remove('spin'); void c.offsetWidth; c.classList.add('spin'); }
    ctx.feedback(loopAt < LOOP_STEPS.length ? `${loopAt}회차 도전 실패. 그 시간도 적립되었습니다.` : '열 번째 도전. 이번에는 끝낼 수 있을까요?', loopAt >= LOOP_STEPS.length);
    if (loopAt < LOOP_STEPS.length) renderAct(); else setTimeout(renderAct, 250);
  }
  renderAct();
  return {
    value: () => dial ? dial.value() : '',
    key: e => dial ? dial.key(e) : false,
    before() { if (loopAt < LOOP_STEPS.length) { press(); return false; } return true; },
  };
}

/* ---------------------------------------------------------------- puzzle data */
const MIX = DIGITS + AZ;
const LOCKS = [
  { id: 'L1', no: 1, name: '대여 금고함', type: '숫자+대문자 5자리', mech: 'dial', set: MIX, len: 5, hash: '1imozhp', related: 'overlay',
    hints: ['연관 단서 「투명 마스크」는 벤치 위 휴대폰의 「대화」와 짝입니다.', '"쟤 제이야" = J. 마스크를 180° 돌려 구멍 다섯 개가 J 모양이 되게 시트에 맞추고, J의 갈고리 끝(왼쪽 아래)부터 위로 따라 읽으세요.'] },
  { id: 'L2', no: 2, name: '은행 창구 금전함', type: '대문자 5자리', mech: 'dial', set: AZ, len: 5, hash: '14u2zvn', related: 'calli',
    hints: ['연관 단서 붓글씨는 왼쪽 벽의 「금고 설계도(미로)」와 짝입니다.', '미로의 위쪽 입구에서 아래쪽 출구까지 길을 따라가며, 지나는 칸의 알파벳을 순서대로 모으세요. 다섯 글자, 지금의 나를 위한 \'밑천\'입니다.'] },
  { id: 'L3', no: 3, name: '서류 보관 캐비닛', type: '숫자 4자리', mech: 'dial', set: DIGITS, len: 4, hash: 'nlnhgv', related: null,
    hints: ['연관 단서 없이 방 안 단서 하나로 풀립니다. 오른쪽 뒤 백업 서버의 「용량 기록」을 보세요.', '회차마다 늘어난 양(0, 4, 5, 10)을 보세요. 다음 증가량은 "앞의 두 증가량의 합 + 1"입니다. 6회차와 7회차의 용량을 이어 쓰세요.'] },
  { id: 'L4', no: 4, name: 'ATM', type: '숫자 키패드', mech: 'keypad', set: DIGITS, hash: '373ba', related: null,
    hints: ['연관 단서 없이 풀립니다. 창구 위 「계좌 ID 장부」를 보세요.', '[ID: a, b] = a × b × (a + b)입니다. [9, 6]과 [8, 5]를 각각 계산해 더하세요.'] },
  { id: 'L5', no: 5, name: '시계지기 동상 받침대', type: '대문자 5자리', mech: 'dial', set: AZ, len: 5, hash: '1sr8yra', related: 'write',
    hints: ['연관 단서 「WRITE」는 왼쪽 책상의 「스케치북의 시」와 짝입니다.', '시처럼 "그리고, 지우고"를 번갈아 하세요. WRITE에 T를 그리고(더하고), W를 지우고(빼고), A를 그리고, I를 지우고, C를 그리고, T를 지웁니다. 남은 다섯 글자를 시 속 \'자국\'이라는 뜻의 영어 단어로 배열하세요.'] },
  { id: 'L6', no: 6, name: '시간 적립 단말기', type: '기타 장치', mech: 'custom', build: loopDevice, hash: '1eqi0dv', related: 'loop',
    kbhint: '도전하기(또는 Enter)를 눌러 도전을 기록하세요. 마지막 단계에서는 소문자 다이얼을 돌려 열어 보기를 누릅니다.',
    hints: ['연관 단서 영상과 단말기가 짝입니다. 단말기는 실패할 때마다 시간을 되감아 같은 순간으로 돌려보냅니다. 끝까지 도전해 보세요.', '열 번째 도전 뒤에 나오는 문장은 영상 속 닥터 스트레인지의 대사입니다. 도르마무를 시간의 고리에 가둔 그가 마지막에 "… and I\'ll break the ____."라고 말합니다. 네 글자를 넣으세요.'] },
];

const CAPTIONS = {
  L1: ['대여 금고함이 열렸다. 오래전 써 두고 잊은 기획서 묶음이 그대로 들어 있다.', '창구 옆 벽에 붓글씨 액자가 내려앉았다.'],
  L2: ['금전함이 열렸다. 지폐 대신, 밤새 고쳐 쓴 메모가 다발로 묶여 있다.', '뒤편 서류 캐비닛 손잡이가 희미하게 빛난다.'],
  L3: ['캐비닛이 열렸다. 엎어진 기획의 버전 기록이 차곡차곡 쌓여 있다.', 'ATM 화면에 불이 들어왔다.'],
  L4: ['ATM이 잔액을 보여 준다. 낭비라 여겼던 시간이 고스란히 쌓여 있다.', '출구 옆 벽에 액자 하나가 떠올랐다.'],
  L5: ['받침대가 열리자 시계지기가 든 시계가 한 번 더 크게 빛났다.', '금고 옆 화면이 켜지며 영상이 재생된다.'],
  L6: ['열 번의 실패를 모두 적립한 끝에, 고리를 끊었다. 금고 문이 천천히 돌아간다.', '출입문 위 램프가 하나씩 초록으로 바뀐다.'],
};

const CLUES = {
  c_maze: { title: '금고 설계도', where: '왼쪽 벽 · 액자', media: [{ type: 'img', src: 'assets/maze.webp', alt: '알파벳이 흩어진 미로. 입구는 위쪽 가운데, 출구는 아래쪽 Y 옆.', caption: '사진을 누르면 크게 볼 수 있어요.' }] },
  c_rule: { title: '계좌 ID 장부', where: '은행 창구 위', media: [{ type: 'img', src: 'assets/rule.webp', alt: '[ID: 1, 2] = 6 / [ID: 2, 4] = 48 / [ID: 3, 5] = 120 / [ID: 4, 1] = 20 / [ID: 6, 3] = 162 / [9, 6] + [8, 5] = ?' }] },
  c_poem: { title: '스케치북의 시', where: '왼쪽 책상', media: [{ type: 'img', src: 'assets/poem.webp', alt: '시 「하얀 스케치북에 인생을 담아」. 그리고 지우고 그리고 지우고, 계속해서 인생을 그리고 지운다 …' }] },
  c_size: { title: '용량 기록', where: '오른쪽 뒤 · 백업 서버', media: [{ type: 'img', src: 'assets/size.webp', alt: '1회차 1 MB, 2회차 1 MB, 3회차 5 MB, 4회차 10 MB, 5회차 20 MB, 6회차 ?? MB, 7회차 ?? MB' }] },
  c_talk: { title: '대화', where: '대기석 벤치 · 휴대폰', media: [{ type: 'text', html: '<div class="chat"><div class="msg"><span class="who">ㅁ</span><span class="bub">Psygenie의 MBTI의 끝자리 알아?</span></div><div class="msg me"><span class="who">ㅇ</span><span class="bub">아~ 쟤제이야</span></div></div>' }] },
};

const RELATED = {
  overlay: { title: '투명 마스크', media: [{ type: 'widget', mount: overlayWidget }] },
  calli: { title: '붓글씨 액자', media: [{ type: 'img', src: 'assets/calli.webp', alt: '붓글씨: 당신이 지나온 길을 되짚어 보아라.' }] },
  write: { title: 'WRITE', media: [{ type: 'img', src: 'assets/write.webp', alt: 'WRITE / T → W → A → I → C → T' }] },
  loop: { title: '금고 옆 화면', media: [
    { type: 'youtube', id: 'iNq-5nVTGbQ', start: 5, title: '닥터 스트레인지 vs 도르마무 무한 거래 장면', note: '금고 옆 화면에서 재생되던 영상입니다.' }] },
};

/* ---------------------------------------------------------------- textures */
const HH = 4.6;
function drawMarble(g, w, h) {
  const r = rng(5), n = 4, s = w / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const dark = (i + j) % 2; const v = dark ? 46 + r() * 10 : 150 + r() * 18;
    g.fillStyle = dark ? `rgb(${v + 8},${v + 2},${v - 6})` : `rgb(${v + 30},${v + 18},${v - 6})`; g.fillRect(i * s, j * s, s, s);
    for (let k = 0; k < 14; k++) {
      g.strokeStyle = dark ? `rgba(210,170,100,${0.05 + r() * 0.12})` : `rgba(90,60,30,${0.05 + r() * 0.12})`; g.lineWidth = 0.6 + r() * 1.6;
      const x0 = i * s + r() * s, y0 = j * s + r() * s; g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo(x0 + (r() - 0.5) * 120, y0 + (r() - 0.5) * 120, x0 + (r() - 0.5) * 160, y0 + (r() - 0.5) * 160, x0 + (r() - 0.5) * 200, y0 + (r() - 0.5) * 200); g.stroke();
    }
    g.strokeStyle = 'rgba(20,14,8,.5)'; g.lineWidth = 2; g.strokeRect(i * s, j * s, s, s);
  }
}
function drawStone(g, w, h) {
  const r = rng(9); g.fillStyle = '#4a3c2a'; g.fillRect(0, 0, w, h);
  const rows = 8, rh = h / rows;
  for (let j = 0; j < rows; j++) { let x = -(j % 2) * 80 - r() * 30; while (x < w) { const bw = 120 + r() * 80, v = 120 + r() * 24; g.fillStyle = `rgb(${v + 22},${v + 8},${v - 18})`; g.fillRect(x + 2, j * rh + 2, bw - 4, rh - 4); g.fillStyle = 'rgba(255,230,180,.06)'; g.fillRect(x + 2, j * rh + 2, bw - 4, 4); x += bw; } }
  for (let i = 0; i < 220; i++) { g.fillStyle = `rgba(40,26,12,${r() * 0.12})`; g.fillRect(r() * w, r() * h, 2 + r() * 30, 1 + r() * 6); }
}
function drawWood(g, w, h, base = '#4a2e1a') {
  const r = rng(19); g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(20,10,4,${0.08 + r() * 0.12})`; g.lineWidth = 1 + r() * 2; const y = r() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 20, w * 0.6, y + (r() - 0.5) * 20, w, y + (r() - 0.5) * 10); g.stroke(); }
}
function goldSign(text, w = 1024, h = 140, size = 80, bg = '#2a2014') {
  return tex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c99a48'; g.lineWidth = 6; rrect(g, 8, 8, w - 16, h - 16, 14); g.stroke();
    glowText(g, text, w / 2, h / 2 + 4, `700 ${size}px Cinzel, serif`, '#f2cf86', 10);
  });
}
function clockTex(glowing) {
  return tex(512, 512, (g, w) => {
    const c = w / 2;
    if (glowing) { const gr = g.createRadialGradient(c, c, 20, c, c, c); gr.addColorStop(0, '#fff1c8'); gr.addColorStop(0.75, '#f0c870'); gr.addColorStop(1, '#c88a30'); g.fillStyle = gr; }
    else g.fillStyle = '#f2ead6';
    g.beginPath(); g.arc(c, c, c - 4, 0, TAU); g.fill();
    g.strokeStyle = glowing ? '#7a4a14' : '#3a2a16'; g.lineWidth = 8; g.beginPath(); g.arc(c, c, c - 20, 0, TAU); g.stroke();
    g.fillStyle = glowing ? '#5a3410' : '#1a120a'; g.font = '700 48px Cinzel, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((s, i) => { const a = i / 12 * TAU; g.fillText(s, c + Math.sin(a) * (c - 80), c - Math.cos(a) * (c - 80)); });
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, r0 = c - 30, r1 = i % 5 ? c - 40 : c - 50; g.lineWidth = i % 5 ? 2 : 5; g.beginPath(); g.moveTo(c + Math.sin(a) * r0, c - Math.cos(a) * r0); g.lineTo(c + Math.sin(a) * r1, c - Math.cos(a) * r1); g.stroke(); }
  });
}
function screenTex(lines, accent = '#7ad0ff') {
  return tex(512, 320, (g, w, h) => {
    g.fillStyle = '#0a1420'; g.fillRect(0, 0, w, h);
    g.fillStyle = accent; g.font = '600 26px "IBM Plex Mono", monospace'; g.textAlign = 'left'; g.textBaseline = 'top';
    lines.forEach((s, i) => g.fillText(s, 28, 30 + i * 40));
    g.fillStyle = 'rgba(122,208,255,.08)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
  });
}
function phoneTex() {
  return tex(256, 480, (g, w, h) => {
    g.fillStyle = '#111'; rrect(g, 0, 0, w, h, 30); g.fill();
    g.fillStyle = '#b8c8dc'; g.fillRect(14, 40, w - 28, h - 80);
    g.fillStyle = '#fff'; rrect(g, 26, 120, 170, 46, 14); g.fill();
    g.fillStyle = '#ffe36b'; rrect(g, 70, 190, 160, 46, 14); g.fill();
    g.fillStyle = '#6a5a40'; g.beginPath(); g.arc(30, 110, 12, 0, TAU); g.fill();
  });
}

/* ---------------------------------------------------------------- furniture helpers */
const brass = () => M(0xc99a48, { metalness: 0.75, roughness: 0.32 });
const darkWood = () => M(0x3a2414, { roughness: 0.55 });
function column(x, z, h = HH) {
  const st = M(0xd8c8a8, { roughness: 0.5 });
  mesh(bx(0.62, 0.3, 0.62), st, x, 0.15, z); mesh(cy(0.22, 0.24, h - 0.6, 24), st, x, h / 2, z); mesh(bx(0.62, 0.3, 0.62), st, x, h - 0.15, z);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; mesh(bx(0.02, h - 0.62, 0.02), M(0xbfae8c, { roughness: 0.6 }), x + Math.cos(a) * 0.235, h / 2, z + Math.sin(a) * 0.235); }
  collide(x, z, 0.62, 0.62);
}
function chandelier(x, z) {
  const g = grp(x, HH - 0.9, z, 0), b = brass();
  mesh(cy(0.012, 0.012, 0.9, 6), b, 0, 0.45, 0, g);
  mesh(new THREE.TorusGeometry(0.42, 0.02, 8, 40), b, 0, 0, 0, g).rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe2a8, toneMapped: false }), Math.cos(a) * 0.42, 0.06, Math.sin(a) * 0.42, g); }
  glow(1, 0xffc878, 1.6, 1.6, 0, 0.05, 0, 0, 0.35, g);
  const l = new THREE.PointLight(0xffc27a, 0.75, 9, 1.2); l.position.set(0, -0.1, 0); g.add(l); zl(1, l);
  return g;
}
function bench(x, z, ry) {
  const g = grp(x, 0, z, ry), wd = darkWood(), b = brass();
  mesh(bx(1.6, 0.08, 0.5), wd, 0, 0.46, 0, g);
  mesh(bx(1.6, 0.5, 0.06), wd, 0, 0.78, -0.22, g).rotation.x = -0.12;
  for (const s of [-1, 1]) { mesh(bx(0.06, 0.46, 0.46), b, s * 0.72, 0.23, 0, g); }
  return g;
}

/* ---------------------------------------------------------------- room */
function buildRoom() {
  scene.add(new THREE.HemisphereLight(0xffe2b0, 0x1a1208, 0.2));
  scene.add(new THREE.AmbientLight(0xffe8c8, 0.06));
  const pl = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.2); l.position.set(x, y, z); scene.add(l); return zl(1, l); };
  pl(0xffb060, 0.8, 7, 0, 2.6, -3.6);
  pl(0xffd8a0, 0.35, 9, 0, 3.8, 3.8);

  mesh(new THREE.PlaneGeometry(12, 11), M(0xffffff, { map: tex(1024, 1024, drawMarble, [3, 3]), roughness: 0.22, metalness: 0.08 }), 0, 0, 0).rotation.x = -Math.PI / 2;
  const wall = (w, x, z, ry, rep) => { const t = tex(1024, 512, drawStone); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, 1.3); const m = mesh(new THREE.PlaneGeometry(w, HH), M(0xffffff, { map: t, roughness: 0.9 }), x, HH / 2, z); m.rotation.y = ry; return m; };
  wall(12, 0, -5.5, 0, 3); wall(12, 0, 5.5, Math.PI, 3); wall(11, -6, 0, Math.PI / 2, 3); wall(11, 6, 0, -Math.PI / 2, 3);
  mesh(new THREE.PlaneGeometry(12, 11), M(0x2a2014, { roughness: 1 }), 0, HH, 0).rotation.x = Math.PI / 2;
  /* coffered ceiling beams and a brass cornice */
  const beam = M(0x3a2c1a, { roughness: 0.7 }), b = brass();
  for (const z of [-3.2, 0, 3.2]) mesh(bx(12, 0.2, 0.24), beam, 0, HH - 0.1, z);
  for (const x of [-3, 0, 3]) mesh(bx(0.24, 0.2, 11), beam, x, HH - 0.1, 0);
  for (const [w, x, z, ry] of [[12, 0, -5.47, 0], [12, 0, 5.47, 0], [11, -5.97, 0, Math.PI / 2], [11, 5.97, 0, Math.PI / 2]]) {
    mesh(bx(w, 0.16, 0.05), beam, x, 0.08, z).rotation.y = ry;
    mesh(bx(w, 0.06, 0.06), b, x, HH - 0.32, z).rotation.y = ry;
  }
  /* T BANK floor inlay */
  { const t = tex(512, 512, (g, w) => { g.clearRect(0, 0, w, w); g.strokeStyle = '#c99a48'; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 12, 0, TAU); g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 40, 0, TAU); g.stroke();
      glowText(g, 'T', w / 2, w / 2 + 10, '700 230px Cinzel, serif', '#e2b35a', 6); });
    const m = mesh(new THREE.CircleGeometry(1.1, 48), M(0xffffff, { map: t, transparent: true, roughness: 0.3, metalness: 0.4 }), 0, 0.006, 0.4); m.rotation.x = -Math.PI / 2; }

  buildFront();
  buildLeft();
  buildRight();
  buildBack();
  buildCenter();
  chandelier(0, -1.6); chandelier(0, 2.6);
  buildDust(0xffd9a0, 240, 11, 10);
}

let vault = null, keeper = null, vaultScreen = null;
function buildFront() {
  const Z = -5.5, b = brass();
  /* stone arch with the CORE TIME VAULT sign */
  const st = M(0x6a5a44, { roughness: 0.85 });
  for (const s of [-1, 1]) mesh(bx(0.5, 3.6, 0.5), st, s * 2.0, 1.8, Z + 0.25);
  { const arch = mesh(new THREE.TorusGeometry(2.0, 0.25, 10, 40, Math.PI), st, 0, 3.6, Z + 0.25); void arch; }
  { const s = plane(goldSign('CORE TIME VAULT', 1280, 150, 84, '#2a2116'), 2.6, 0.32, true, { emissive: 0x2a1406, roughness: 0.5 }); s.position.set(0, 4.15, Z + 0.52); s.rotation.x = 0.12; scene.add(s); }
  /* round vault door: steel disc, brass rim, spokes and a handle wheel */
  { const g = grp(0, 2.0, Z + 0.06, 0);
    const steel = M(0x8a8a86, { metalness: 0.85, roughness: 0.35 });
    mesh(cy(1.5, 1.5, 0.22, 64), M(0x1a140c, { roughness: 0.9 }), 0, 0, 0, g).rotation.x = Math.PI / 2;
    /* what the vault keeps: warm light and stacks of old drafts, shown as the door swings away */
    const innerT = tex(512, 512, (c, w) => { const gr = c.createRadialGradient(w / 2, w / 2, 10, w / 2, w / 2, w / 2); gr.addColorStop(0, '#fff0c0'); gr.addColorStop(0.55, '#e8a840'); gr.addColorStop(1, '#3a2008'); c.fillStyle = gr; c.fillRect(0, 0, w, w);
      const r = rng(88); for (let i = 0; i < 22; i++) { const x = 70 + (i % 6) * 64 + r() * 10, n = 3 + Math.floor(r() * 6), y0 = 400 - Math.floor(i / 6) * 14; for (let k = 0; k < n; k++) { c.fillStyle = k % 2 ? '#f4ead2' : '#e2d4b0'; c.fillRect(x, y0 - k * 12, 52, 10); c.fillStyle = 'rgba(90,60,20,.35)'; c.fillRect(x, y0 - k * 12 + 9, 52, 1); } } });
    const inner = mesh(new THREE.CircleGeometry(1.3, 48), new THREE.MeshBasicMaterial({ map: innerT, toneMapped: false, transparent: true, opacity: 0 }), 0, 0, 0.115, g);
    const door = grp(0, 0, 0.12, 0, g);
    mesh(cy(1.32, 1.32, 0.18, 64), steel, 0, 0, 0, door).rotation.x = Math.PI / 2;
    mesh(new THREE.TorusGeometry(1.34, 0.06, 10, 64), b, 0, 0, 0.09, door);
    mesh(new THREE.TorusGeometry(0.95, 0.025, 8, 64), b, 0, 0, 0.1, door);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; mesh(cy(0.05, 0.05, 0.06, 12), b, Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0.1, door).rotation.x = Math.PI / 2; }
    const wheel = grp(0, 0, 0.18, 0, door);
    mesh(cy(0.16, 0.16, 0.1, 24), b, 0, 0, 0, wheel).rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) { const spoke = mesh(cy(0.035, 0.035, 1.2, 10), b, 0, 0, 0.03, wheel); spoke.rotation.z = i / 3 * Math.PI; }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; mesh(new THREE.SphereGeometry(0.06, 12, 10), b, Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.03, wheel); }
    const dial = plane(clockTex(false), 0.5, 0.5, true, { roughness: 0.4 }); dial.position.set(0, 0.7, 0.1); door.add(dial);
    glow(1, 0xffc070, 3.6, 3.6, 0, 0, 0.3, 0, 0.12, g);
    vault = { door, wheel, inner, open: 0 };
    if (location.hash === '#debug') window.__w8 = { get vault() { return vault; }, get loopAt() { return loopAt; } }; }
  collide(0, Z + 0.3, 4.6, 0.7);

  /* the hooded keeper holding the glowing clock (left of the vault) — L5 on its plinth */
  { const g = grp(-3.15, 0, Z + 1.15, 0.35);
    const stone = M(0x6e6050, { roughness: 0.7 }), robe = M(0x2a241e, { roughness: 0.9 });
    mesh(bx(1.0, 0.7, 0.8), stone, 0, 0.35, 0, g);
    mesh(bx(1.08, 0.06, 0.88), M(0x8a7a62, { roughness: 0.6 }), 0, 0.72, 0, g);
    const plate = plane(tex(512, 96, (c, w, h) => { c.fillStyle = '#2a2014'; c.fillRect(0, 0, w, h); c.fillStyle = '#e2b35a'; c.font = '700 44px Cinzel, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('KEEPER OF TIME', w / 2, h / 2 + 3); }), 0.6, 0.11, true, { emissive: 0x1a0c04 });
    plate.position.set(0, 0.52, 0.405); g.add(plate);
    locks3d.L5 = padlock(g, 0, 0.26, 0.42, 0.65);
    /* kneeling robed figure */
    const fig = grp(0, 0.75, -0.1, 0, g);
    mesh(cy(0.3, 0.5, 1.05, 18), robe, 0, 0.52, 0, fig);
    mesh(new THREE.SphereGeometry(0.21, 18, 14), robe, 0, 1.18, 0.02, fig);
    const hood = mesh(new THREE.ConeGeometry(0.27, 0.5, 18, 1, true), robe, 0, 1.3, -0.04, fig); hood.rotation.x = -0.25;
    mesh(new THREE.SphereGeometry(0.15, 14, 10), M(0x0a0806, { roughness: 1 }), 0, 1.16, 0.1, fig);
    for (const s of [-1, 1]) { const arm = mesh(cy(0.08, 0.1, 0.62, 10), robe, s * 0.32, 0.75, 0.24, fig); arm.rotation.x = -1.1; arm.rotation.z = s * 0.3; }
    /* glowing clock orb */
    const orbG = grp(0, 0.7, 0.55, 0, fig);
    mesh(new THREE.SphereGeometry(0.36, 32, 24), new THREE.MeshStandardMaterial({ color: 0xffd890, transparent: true, opacity: 0.32, roughness: 0.1, metalness: 0.1, emissive: 0xffa040, emissiveIntensity: 0.5 }), 0, 0, 0, orbG);
    const face = mesh(new THREE.CircleGeometry(0.27, 48), new THREE.MeshBasicMaterial({ map: clockTex(true), toneMapped: false }), 0, 0, 0.02, orbG); void face;
    const hands = grp(0, 0, 0.04, 0, orbG);
    const hm = new THREE.MeshBasicMaterial({ color: 0x4a2a0a });
    const hr = mesh(bx(0.014, 0.13, 0.005), hm, 0, 0.065, 0, grp(0, 0, 0, 0, hands)); const mn = mesh(bx(0.01, 0.2, 0.005), hm, 0, 0.1, 0.002, grp(0, 0, 0, 0, hands));
    glow(1, 0xffb050, 1.6, 1.6, 0, 0, 0.1, 0, 0.6, orbG);
    const l = new THREE.PointLight(0xffb860, 1.0, 5, 1.3); l.position.set(0, 0, 0.4); orbG.add(l); zl(1, l);
    keeper = { orbG, l, hr: hr.parent, mn: mn.parent, burst: 0 };
    makeInteract(g, 'lock', 'L5', '시계지기 동상 받침대', 1.0);
    collide(-3.15, Z + 1.15, 1.2, 1.0); }

  /* time-deposit terminal on a brass pedestal (right of the vault) — L6 */
  { const g = grp(2.95, 0, Z + 1.1, -0.35);
    mesh(cy(0.16, 0.22, 1.0, 20), brass(), 0, 0.5, 0, g);
    const head = grp(0, 1.08, 0, 0, g); head.rotation.x = -0.45;
    mesh(bx(0.6, 0.42, 0.08), M(0x1a1612, { metalness: 0.4, roughness: 0.4 }), 0, 0, 0, head);
    const scr = plane(tex(512, 360, (c, w, h) => { c.fillStyle = '#0d1a14'; c.fillRect(0, 0, w, h); c.fillStyle = '#e2b35a'; c.font = '700 40px Cinzel, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TIME DEPOSIT', w / 2, 46);
      c.strokeStyle = 'rgba(226,179,90,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(30, 80); c.lineTo(w - 30, 80); c.stroke();
      c.font = '600 22px "IBM Plex Mono", monospace'; c.textAlign = 'left'; for (let i = 0; i < 5; i++) { c.fillStyle = i < 4 ? 'rgba(180,220,190,.75)' : '#ffd27a'; c.fillText(`${String(i + 1).padStart(2, '0')}  ··········  ${i < 4 ? '+ 적립' : '도전 ⟲'}`, 40, 115 + i * 44); } }), 0.54, 0.36, true, { emissive: 0x1a2a20, emissiveIntensity: 0.6, roughness: 0.4 });
    scr.position.set(0, 0, 0.042); head.add(scr);
    locks3d.L6 = { keypad: scr };
    const lab = plane(goldSign('DEPOSIT', 512, 110, 64), 0.34, 0.075, true, { emissive: 0x1a0c04 }); lab.position.set(0, 0.8, 0.17); g.add(lab);
    makeInteract(g, 'lock', 'L6', '시간 적립 단말기', 1.55);
    collide(2.95, Z + 1.1, 0.6, 0.6); }
  /* L6 related: a wall screen right of the arch, wakes after L5 */
  { const g = grp(4.35, 2.15, Z + 0.05, 0);
    mesh(bx(1.3, 0.8, 0.06), M(0x111111, { roughness: 0.3, metalness: 0.4 }), 0, 0, 0, g);
    const offT = tex(64, 40, (c, w, h) => { c.fillStyle = '#05070a'; c.fillRect(0, 0, w, h); });
    const onT = tex(512, 300, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2a1a4a'); gr.addColorStop(1, '#a8541a'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(255,200,120,.5)'; c.lineWidth = 3; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(w / 2, h / 2, 20 + i * 18, i, i + 4); c.stroke(); }
      c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.arc(w / 2, h / 2, 46, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(w / 2 - 14, h / 2 - 22); c.lineTo(w / 2 + 24, h / 2); c.lineTo(w / 2 - 14, h / 2 + 22); c.fill();
      c.fillStyle = '#fff'; c.font = '700 30px Cinzel, serif'; c.textAlign = 'center'; c.fillText('LOOP?', w / 2, h - 30); });
    const mat = Bm(0xffffff, { map: offT }); const s = mesh(new THREE.PlaneGeometry(1.2, 0.7), mat, 0, 0, 0.035, g); void s;
    vaultScreen = { mat, on: onT };
    props.L6 = { kind: 'screen', mat, on: onT }; }
  /* a big clock high on the wall left of the arch, as on the T BANK facade */
  { const c = mesh(new THREE.CircleGeometry(0.55, 48), M(0xffffff, { map: clockTex(false), roughness: 0.5 }), -4.3, 3.2, Z + 0.03); void c;
    mesh(new THREE.TorusGeometry(0.57, 0.04, 8, 48), brass(), -4.3, 3.2, Z + 0.05); }
  column(-5.3, Z + 0.45); column(5.3, Z + 0.45);
}

function buildLeft() {
  const X = -6;
  /* vault blueprint (maze) — c_maze */
  { const g = framed(scene, imgTex('assets/maze.webp'), 1.0, 0.98, X + 0.04, 1.85, -3.2, Math.PI / 2, 0x2a1a0c, 0.05);
    const lab = plane(goldSign('BLUEPRINT', 512, 110, 60), 0.5, 0.11, true, { emissive: 0x1a0c04 }); lab.position.set(X + 0.05, 2.5, -3.2); lab.rotation.y = Math.PI / 2; scene.add(lab);
    makeInteract(g, 'clue', 'c_maze', CLUES.c_maze.title, 0.7); }
  /* safe-deposit lockers — L1 */
  { const g = grp(X + 0.3, 0, -0.6, Math.PI / 2), steel = M(0x9a8a6a, { metalness: 0.7, roughness: 0.35 }), b = brass();
    mesh(bx(2.2, 2.4, 0.5), M(0x5a4a32, { metalness: 0.4, roughness: 0.5 }), 0, 1.2, -0.05, g);
    const cols = 6, rows = 7;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = -0.9 + i * 0.36, y = 0.3 + j * 0.31;
      mesh(bx(0.33, 0.28, 0.03), steel, x, y, 0.21, g);
      mesh(cy(0.018, 0.018, 0.02, 10), b, x + 0.1, y, 0.235, g).rotation.x = Math.PI / 2;
      const n = plane(tex(64, 32, (c, w, h) => { c.fillStyle = '#e8d8b0'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a2a14'; c.font = '700 20px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(100 + j * cols + i), w / 2, h / 2 + 1); }), 0.08, 0.04, true);
      n.position.set(x - 0.06, y + 0.08, 0.227); g.add(n);
    }
    locks3d.L1 = padlock(g, -0.18 + 0.36 * 0, 0.3 + 0.31 * 3 - 0.02, 0.27, 0.6);
    const lab = plane(goldSign('SAFE DEPOSIT', 768, 110, 62), 1.2, 0.17, true, { emissive: 0x1a0c04 }); lab.position.set(0, 2.55, 0.21); g.add(lab);
    makeInteract(g, 'lock', 'L1', '대여 금고함', 1.6);
    collide(X + 0.3, -0.6, 0.6, 2.25); }
  /* writing desk with the sketchbook poem — c_poem */
  { const g = grp(X + 0.45, 0, 2.7, Math.PI / 2), wd = darkWood();
    mesh(bx(1.5, 0.05, 0.7), wd, 0, 0.76, 0, g);
    for (const [lx, lz] of [[-0.7, -0.3], [0.7, -0.3], [-0.7, 0.3], [0.7, 0.3]]) mesh(bx(0.05, 0.76, 0.05), wd, lx, 0.38, lz, g);
    mesh(bx(0.62, 0.025, 0.46), M(0xf4f2ea, { roughness: 0.9 }), -0.05, 0.795, 0.04, g);
    const p = plane(imgTex('assets/poem.webp'), 0.33, 0.44, true, { roughness: 0.9 }); p.rotation.x = -Math.PI / 2; p.rotation.z = 0.05; p.position.set(-0.05, 0.81, 0.04); g.add(p);
    for (let i = 0; i < 5; i++) { const c = mesh(new THREE.IcosahedronGeometry(0.05, 0), M(0xeeeae0, { roughness: 1 }), 0.42 + (i % 3) * 0.08, 0.83, -0.15 + i * 0.06, g); c.rotation.set(i, i * 2, i); }
    const pencil = mesh(cy(0.006, 0.006, 0.18, 6), M(0xe8b030), 0.25, 0.805, 0.2, g); pencil.rotation.z = Math.PI / 2; pencil.rotation.y = 0.4;
    const er = mesh(bx(0.06, 0.02, 0.03), M(0xf2a8b8), 0.3, 0.805, 0.1, g); void er;
    const lampL = new THREE.PointLight(0xffc070, 0.55, 3.2, 1.3); lampL.position.set(-0.55, 1.3, -0.1); g.add(lampL); zl(1, lampL);
    mesh(cy(0.08, 0.12, 0.14, 14, true), M(0x2a5a3a, { side: THREE.DoubleSide, emissive: 0x1a3a1a, roughness: 0.5 }), -0.55, 1.18, -0.1, g);
    mesh(cy(0.012, 0.012, 0.4, 6), brass(), -0.55, 0.98, -0.1, g);
    makeInteract(g, 'clue', 'c_poem', CLUES.c_poem.title, 1.25);
    collide(X + 0.45, 2.7, 0.8, 1.55); }
}

function buildRight() {
  const X = 6;
  /* teller counter with glass, cash drawer (L2) and the ledger (c_rule) */
  { const g = grp(X - 0.55, 0, -2.6, -Math.PI / 2), wd = darkWood(), b = brass();
    mesh(bx(2.4, 1.05, 0.6), wd, 0, 0.525, 0, g);
    mesh(bx(2.5, 0.06, 0.7), M(0x2a1e12, { roughness: 0.35 }), 0, 1.08, 0.02, g);
    for (const s of [-1, 0, 1]) mesh(bx(0.04, 0.7, 0.04), b, s * 1.2, 1.45, -0.15, g);
    const gl = mesh(bx(2.4, 0.7, 0.01), new THREE.MeshStandardMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.2 }), 0, 1.45, -0.15, g); void gl;
    mesh(bx(2.44, 0.05, 0.06), b, 0, 1.82, -0.15, g);
    const sign = plane(goldSign('TELLER', 512, 110, 66), 0.6, 0.13, true, { emissive: 0x1a0c04 }); sign.position.set(0, 1.98, -0.15); g.add(sign);
    /* cash drawer front with padlock */
    mesh(bx(0.7, 0.24, 0.03), M(0x5a3a1e, { roughness: 0.45 }), 0.55, 0.78, 0.31, g);
    mesh(bx(0.18, 0.03, 0.03), b, 0.55, 0.82, 0.335, g);
    locks3d.L2 = padlock(g, 0.55, 0.7, 0.35, 0.55);
    makeInteract(g, 'lock', 'L2', '은행 창구 금전함', 1.25);
    collide(X - 0.55, -2.6, 0.75, 2.55); }
  { const g = grp(X - 0.55, 1.115, -3.15, -Math.PI / 2);
    mesh(bx(0.5, 0.04, 0.34), M(0x4a1a14, { roughness: 0.6 }), 0, 0, 0, g);
    const p = plane(imgTex('assets/rule.webp'), 0.46, 0.307, true, { roughness: 0.9 }); p.rotation.x = -Math.PI / 2; p.position.set(0, 0.022, 0); g.add(p);
    makeInteract(g, 'clue', 'c_rule', CLUES.c_rule.title, 0.35); }
  /* L2 related: calligraphy frame on the wall beside the counter */
  { const fr = framed(scene, imgTex('assets/calli.webp'), 0.96, 0.64, X - 0.04, 1.9, -0.55, -Math.PI / 2, 0x2a160c, 0.04); fr.visible = false;
    props.L2 = { kind: 'fade', m: fr, drop: 0.25 }; }
  /* ATM — L4 */
  { const g = grp(X - 0.32, 0, 1.25, -Math.PI / 2);
    mesh(bx(0.9, 1.8, 0.6), M(0x2a3038, { metalness: 0.5, roughness: 0.4 }), 0, 0.9, 0, g);
    mesh(bx(0.92, 0.3, 0.62), M(0x1c4a7a, { roughness: 0.4 }), 0, 1.95, 0, g);
    const top = plane(tex(512, 128, (c, w, h) => { c.fillStyle = '#1c4a7a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '700 70px Cinzel, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('T BANK ATM', w / 2, h / 2 + 4); }), 0.86, 0.22, true, { emissive: 0x0a2440 });
    top.position.set(0, 1.95, 0.312); g.add(top);
    const sc = plane(screenTex(['T BANK', '카드를 넣지 마세요.', '', '계좌 ID를 입력하세요']), 0.5, 0.31, false); sc.position.set(0, 1.42, 0.302); g.add(sc);
    const kp = plane(keypadTex(false), 0.24, 0.3, true, { roughness: 0.5 }); kp.position.set(0, 0.98, 0.33); kp.rotation.x = -0.5; g.add(kp);
    mesh(bx(0.4, 0.04, 0.14), M(0x111111), 0, 0.82, 0.32, g);
    locks3d.L4 = { keypad: kp };
    makeInteract(g, 'lock', 'L4', 'ATM', 2.2);
    collide(X - 0.32, 1.25, 0.65, 0.95); }
  /* backup server desk with the capacity log — c_size */
  { const g = grp(X - 0.45, 0, 3.6, -Math.PI / 2), wd = darkWood();
    mesh(bx(1.4, 0.05, 0.7), wd, 0, 0.76, 0, g);
    for (const [lx, lz] of [[-0.65, -0.3], [0.65, -0.3], [-0.65, 0.3], [0.65, 0.3]]) mesh(bx(0.05, 0.76, 0.05), wd, lx, 0.38, lz, g);
    const rack = grp(0.45, 0, -0.05, 0, g);
    mesh(bx(0.4, 0.72, 0.5), M(0x16181c, { metalness: 0.5, roughness: 0.4 }), 0, 0.37, 0, rack);
    const leds = [];
    for (let i = 0; i < 6; i++) { const m = mesh(bx(0.02, 0.02, 0.01), new THREE.MeshBasicMaterial({ color: 0x3aff7a, toneMapped: false }), -0.12 + (i % 3) * 0.05, 0.6 - Math.floor(i / 3) * 0.2, 0.255, rack); leds.push(m); }
    tickers.push(t => leds.forEach((m, i) => { m.visible = Math.sin(t * (3 + i) + i * 2) > -0.3; }));
    const mon = grp(-0.2, 0.785, -0.12, 0, g);
    mesh(bx(0.08, 0.2, 0.08), M(0x222222), 0, 0.1, 0, mon);
    mesh(bx(0.64, 0.44, 0.04), M(0x111111, { roughness: 0.3 }), 0, 0.42, 0, mon);
    const s = plane(imgTex('assets/size.webp'), 0.58, 0.387, false); s.position.set(0, 0.42, 0.022); mon.add(s);
    const lab = plane(goldSign('BACKUP', 512, 110, 66), 0.4, 0.09, true, { emissive: 0x1a0c04 }); lab.position.set(-0.2, 1.42, -0.12); g.add(lab);
    makeInteract(g, 'clue', 'c_size', CLUES.c_size.title, 1.45);
    collide(X - 0.45, 3.6, 0.8, 1.45); }
  column(5.3, 5.0);
}

function buildBack() {
  const Z = 5.5;
  /* filing cabinet — L3 */
  { const g = grp(-4.9, 0, Z - 0.4, Math.PI), steel = M(0x6a6a5a, { metalness: 0.55, roughness: 0.45 }), b = brass();
    mesh(bx(0.9, 1.5, 0.6), steel, 0, 0.75, 0, g);
    for (let i = 0; i < 4; i++) { mesh(bx(0.82, 0.32, 0.02), M(0x7a7a6a, { metalness: 0.5, roughness: 0.4 }), 0, 0.22 + i * 0.36, 0.305, g); mesh(bx(0.22, 0.03, 0.04), b, 0, 0.3 + i * 0.36, 0.33, g);
      const lb = plane(tex(128, 48, (c, w, h) => { c.fillStyle = '#efe6cc'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a2a14'; c.font = '600 24px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('v' + (i + 1) + '.0', w / 2, h / 2 + 1); }), 0.1, 0.04, true);
      lb.position.set(0, 0.36 + i * 0.36, 0.318); g.add(lb); }
    for (let i = 0; i < 4; i++) { const f = mesh(bx(0.3, 0.04, 0.22), M([0xc8b07a, 0xd8c090, 0xb8a06a, 0xe0d0a8][i]), -0.15 + (i % 2) * 0.2, 1.52 + i * 0.04, 0, g); f.rotation.y = i * 0.2; }
    locks3d.L3 = padlock(g, 0.3, 0.9, 0.36, 0.55);
    makeInteract(g, 'lock', 'L3', '서류 보관 캐비닛', 1.8);
    collide(-4.9, Z - 0.4, 1.0, 0.7); }
  /* L5 related: the WRITE frame on the back wall, wakes after L4 */
  { const fr = framed(scene, imgTex('assets/write.webp'), 0.96, 0.64, -3.2, 1.85, Z - 0.04, Math.PI, 0x2a160c, 0.04); fr.visible = false;
    props.L5 = { kind: 'fade', m: fr, drop: 0.25 }; }
  poster({ x: -1.0, z: Z - 0.04, ry: Math.PI, y: 2.15, w: 0.9, h: 1.12 });
  exitDoor({ x: 2.6, z: Z, ry: 0, leaf: 0x3a2414, frame: 0xc99a48 });
}

function buildCenter() {
  /* waiting bench with a phone (c_talk), and a queue-number display stand */
  { const g = bench(-2.7, 1.3, Math.PI); collide(-2.7, 1.3, 1.7, 0.6); void g; }
  { const g = grp(-2.35, 0.5, 1.3, Math.PI);
    const ph = plane(phoneTex(), 0.09, 0.17, true, { roughness: 0.3 }); ph.rotation.x = -Math.PI / 2; ph.rotation.z = 0.5; ph.position.set(0, 0.006, 0); g.add(ph);
    const sl = plane(tex(32, 32, (c, w, h) => { c.fillStyle = '#b8c8dc'; c.fillRect(0, 0, w, h); }), 0.07, 0.13, false); sl.rotation.x = -Math.PI / 2; sl.rotation.z = 0.5; sl.position.set(0, 0.008, 0); void sl;
    glow(1, 0xa8d0ff, 0.4, 0.4, 0, 0.02, 0, 0, 0.35, g).rotation.x = -Math.PI / 2;
    makeInteract(g, 'clue', 'c_talk', CLUES.c_talk.title, 0.4); }
  { const g = grp(1.6, 0, -0.6, 0), b = brass();
    mesh(cy(0.18, 0.22, 0.04, 20), b, 0, 0.02, 0, g); mesh(cy(0.025, 0.025, 1.3, 8), b, 0, 0.66, 0, g);
    const d = plane(tex(256, 128, (c, w, h) => { c.fillStyle = '#100c08'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff5a3a'; c.font = '700 64px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('0008', w / 2, h / 2 + 4); }), 0.42, 0.21, false);
    d.position.set(0, 1.42, 0); g.add(d);
    const d2 = d.clone(); d2.rotation.y = Math.PI; g.add(d2);
    collide(1.6, -0.6, 0.4, 0.4); }
  /* velvet rope posts leading to the vault */
  const b = brass();
  const posts = [[-1.5, -2.5], [-1.5, -1.0], [1.5, -2.5]];
  posts.forEach(([x, z]) => { mesh(cy(0.13, 0.16, 0.04, 18), b, x, 0.02, z); mesh(cy(0.025, 0.025, 0.9, 8), b, x, 0.47, z); mesh(new THREE.SphereGeometry(0.05, 12, 10), b, x, 0.95, z); collide(x, z, 0.3, 0.3); });
  const rope = new THREE.CatmullRomCurve3([V3(-1.5, 0.88, -2.5), V3(-1.5, 0.68, -1.75), V3(-1.5, 0.88, -1.0)]);
  mesh(new THREE.TubeGeometry(rope, 20, 0.018, 6), M(0x8a1a1a, { roughness: 0.8 }), 0, 0, 0);
  collide(-1.5, -1.75, 0.2, 1.5);
}

/* ---------------------------------------------------------------- per-frame */
function animate(t, dt) {
  dt = Math.max(0, Math.min(0.1, dt || 0));
  if (keeper) {
    const pulse = 1 + Math.sin(t * 1.6) * 0.04 + keeper.burst * 0.25;
    keeper.orbG.scale.setScalar(pulse); keeper.l.intensity = 0.9 + Math.sin(t * 1.6) * 0.15 + keeper.burst * 1.5;
    keeper.burst = Math.max(0, keeper.burst - dt * 0.5);
    keeper.mn.rotation.z = -t * 0.6; keeper.hr.rotation.z = -t * 0.05;
  }
  if (vault && vault.open > 0) {
    vault.open = Math.min(1, vault.open + dt * 0.25);
    vault.wheel.rotation.z = -vault.open * TAU * 1.5;
    vault.inner.material.opacity = Math.min(1, Math.max(0, vault.open - 0.4) * 2);
    vault.door.rotation.y = 0; vault.door.position.x = 0;
    if (vault.open > 0.5) { const u = (vault.open - 0.5) * 2; vault.door.position.z = 0.12 + u * 0.35; vault.door.position.x = -u * 1.0; }
  }
}

/* ---------------------------------------------------------------- story scenes (pixel art) */
function makeScenes() {
  const pixG = api.pixG;
  const lampGlow = (x, y, r, col) => { r = Math.max(2, r); const gl = pixG.createRadialGradient(x, y, 1, x, y, r); gl.addColorStop(0, col); gl.addColorStop(1, 'rgba(0,0,0,0)'); pixG.fillStyle = gl; pixG.fillRect(x - r, y - r, r * 2, r * 2); };
  function desk(t, lit) {
    P('#0e0c12', 0, 0, PW, PH); P('#1a1622', 0, 74, PW, 34);
    P('#14182a', 132, 12, 40, 28); P('#0a0e1c', 134, 14, 36, 24); P('#e8ecf2', 160, 18, 2, 2);
    lampGlow(60, 52, 36, lit ? 'rgba(255,200,120,.45)' : 'rgba(255,200,120,.2)');
    P('#3a2a1e', 20, 66, 120, 5); P('#2a1e14', 24, 71, 3, 22); P('#2a1e14', 133, 71, 3, 22);
    P('#2a5a3a', 52, 46, 12, 5); P('#c99a48', 57, 51, 2, 15);
    P('#f4f2ea', 78, 60, 30, 6);
  }
  return {
    night(t) {
      desk(t, true);
      kid(96, 52, '#3a4a7a', '#1a120c', t, { back: true });
      for (let i = 0; i < Math.min(6, Math.floor(t * 2)); i++) P('#eeeae0', 30 + i * 9 + (i % 2) * 3, 62 - (i % 3), 5, 4);
      ptext('기획서 v' + (1 + Math.min(9, Math.floor(t * 2))) , 93, 30, '#ffd27a', 6);
    },
    scrap(t) {
      desk(t, false);
      P('#f4f2ea', 70, 18, 52, 36); ptext('기획안', 96, 26, '#2a2a2a', 6);
      for (let i = 0; i < 4; i++) P('#c8c8c8', 76, 32 + i * 5, 40, 1);
      if (t > 0.4) { pixG.save(); pixG.strokeStyle = '#e03a2a'; pixG.lineWidth = 3; pixG.beginPath(); pixG.moveTo(72, 20); pixG.lineTo(120, 52); pixG.moveTo(120, 20); pixG.lineTo(72, 52); pixG.stroke(); pixG.restore(); }
      kid(140, 60, '#3a4a7a', '#1a120c', t, {});
      if (t > 1.2) { P('#fff', 148, 34, 40, 12); ptext('다 낭비였어', 168, 40, '#2a1a10', 6); }
    },
    lookback(t) {
      P('#14100a', 0, 0, PW, PH); P('#221a10', 0, 78, PW, 30);
      lampGlow(96, 60, 60, 'rgba(255,200,110,.35)');
      const n = Math.min(10, Math.floor(t * 4));
      for (let i = 0; i < n; i++) { P(['#eeeae0', '#e8dcc0', '#f4f2ea'][i % 3], 70 + (i % 2) * 3, 74 - i * 4, 34, 3); P('#c8b890', 70 + (i % 2) * 3, 77 - i * 4, 34, 1); }
      kid(140, 60, '#3a4a7a', '#1a120c', t, { smile: t > 1.5 });
      if (t > 1.8) { P('#fff', 136, 30, 46, 12); ptext('그대로 남아 있네', 159, 36, '#2a1a10', 6); }
    },
    vault(t) {
      P('#1a140c', 0, 0, PW, PH); P('#3a2e1e', 0, 80, PW, 28);
      for (let i = 0; i < 6; i++) P(i % 2 ? '#5a4a34' : '#2a2216', i * 32, 80, 32, 28);
      P('#5a4a36', 46, 6, 100, 10); ptext('CORE TIME VAULT', 96, 11, '#ffd27a', 6);
      pixG.fillStyle = '#6a6a66'; pixG.beginPath(); pixG.arc(96, 50, 28, 0, TAU); pixG.fill();
      pixG.strokeStyle = '#c99a48'; pixG.lineWidth = 3; pixG.beginPath(); pixG.arc(96, 50, 28, 0, TAU); pixG.stroke();
      pixG.save(); pixG.translate(96, 50); pixG.rotate(t * 0.2); P('#c99a48', -12, -1, 24, 2); P('#c99a48', -1, -12, 2, 24); pixG.restore();
      lampGlow(46, 62, 14, 'rgba(255,190,90,.8)'); P('#2a241e', 40, 58, 12, 22);
      kid(96, 88 - Math.min(6, t * 2), '#3a4a7a', '#1a120c', t, { back: true });
      const lit = Math.min(6, Math.floor(t * 1.6)); for (let i = 0; i < 6; i++) P(i < lit ? '#ffd27a' : '#4a3a24', 78 + i * 6, 100, 4, 3);
    },
    open(t) {
      P('#1a140c', 0, 0, PW, PH); P('#3a2e1e', 0, 80, PW, 28);
      lampGlow(96, 50, 30 + Math.min(40, t * 25), 'rgba(255,220,140,.9)');
      pixG.fillStyle = '#6a6a66'; pixG.beginPath(); pixG.arc(96 - Math.min(40, t * 20), 50, 28, 0, TAU); pixG.fill();
      kid(96, 72, '#3a4a7a', '#1a120c', t, { back: true });
    },
    pile(t) {
      P('#2a200e', 0, 0, PW, PH); lampGlow(96, 54, 70, 'rgba(255,210,120,.5)');
      const n = Math.min(14, Math.floor(t * 6));
      for (let i = 0; i < n; i++) { const x = 40 + (i * 37) % 110, y = 78 - Math.floor(i / 4) * 8; P('#eeeae0', x, y, 22, 6); P('#d8c8a0', x, y + 6, 22, 1); }
      for (let i = 0; i < 8; i++) P('#ffd27a', 30 + i * 18, 92 + (i % 2) * 2, 6, 3);
      kid(150, 66, '#3a4a7a', '#1a120c', t, { smile: true, armsUp: t > 1.2 });
      if (t > 1.0) { P('#fff', 20, 14, 70, 12); ptext('전부 내 밑천이었다', 55, 20, '#2a1a10', 6); }
    },
    dusk(t) {
      const gr = pixG.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, '#3a2a4a'); gr.addColorStop(0.6, '#e8a050'); gr.addColorStop(1, '#2a1e12'); pixG.fillStyle = gr; pixG.fillRect(0, 0, PW, PH);
      P('#d8c8a0', 40, 20, 70, 70); P('#b8a880', 40, 20, 70, 6); ptext('T BANK', 75, 34, '#6a4a14', 6);
      for (let i = 0; i < 3; i++) P('#c8b890', 48 + i * 22, 44, 8, 46);
      pixG.fillStyle = '#f2ead6'; pixG.beginPath(); pixG.arc(75, 12, 7, 0, TAU); pixG.fill();
      P('#2a1e12', 0, 90, PW, 18);
      kid(140 + Math.min(30, t * 8), 78, '#3a4a7a', '#1a120c', t, { back: false, smile: true });
    },
  };
}

BackStage.run({
  id: 'w8', week: 8, title: 'CORE TIME VAULT', titleHTML: 'CORE TIME<em>VAULT</em>', tag: '그대로 남아 있네 · T BANK', docTitle: 'Core Time Vault',
  brand: 'CORE TIME VAULT',
  poster: 'assets/poster.webp', posterAlt: '시계탑이 달린 T BANK 건물 옆, CORE TIME VAULT라고 적힌 아치 아래에서 두건 쓴 인물이 빛나는 시계를 품고 무릎 꿇고 있다',
  intro: ['\'그대로 남아 있네\'',
    '초기 기획이 엎어졌을 땐 그 시간들이 전부 낭비인 줄 알았다. 아무리 애를 써도 결과가 나오지 않으니 아까운 내 시간만 뺏겼다고 생각했다.',
    '그런데 이제 돌아보니 꼭 그런 것만은 아니었다. 며칠 밤을 새우며 고민하고 썼다 지웠던 수많은 과정들이 알게 모르게 내 안에 다 쌓여 있었다.',
    '허무하게 낭비했다고 자책했던 그 시간들도 결국은 지금의 나를 위한 든든한 밑천으로 남아 있었던 거다.'],
  fonts: ['700 32px Cinzel', '700 32px Gaegu', '800 32px "JetBrains Mono"'],
  fontSample: 'CORE TIME VAULT T BANK ATM TELLER BACKUP BLUEPRINT SAFE DEPOSIT KEEPER OF TIME ACCESS LOOP? XII I II III IV V VI VII VIII IX X XI 0123456789 v1.0 자물쇠 카드를 넣지 마세요 계좌 ID를 입력하세요',
  sky: 0x0d0a06, fog: [9, 22], exposure: 1.1,
  player: { x: 0, z: 4.2, yaw: 0, pitch: -0.04 },
  bounds: [-5.65, 5.65, -5.15, 5.15],
  locks: LOCKS, clues: CLUES, related: RELATED, captions: CAPTIONS,
  cut: {
    L2: { at: [5.92, 1.9, -0.55], view: [3.4, 1.7, -0.5], color: 0xffd27a },
    L3: { at: [-4.6, 0.95, 4.75], view: [-2.8, 1.7, 2.6], color: 0xffd27a },
    L4: { at: [5.3, 1.0, 1.25], view: [3.2, 1.7, 1.2], color: 0x7ad0ff },
    L5: { at: [-3.2, 1.85, 5.42], view: [-2.6, 1.7, 2.6], color: 0xffe9b0 },
    L6: { at: [4.35, 2.15, -5.4], view: [3.0, 1.8, -2.2], color: 0xffd27a },
  },
  focus: {
    L1: [[-4.4, 4.2, -0.6], [-5.6, 1.2, -0.6]], L2: [[4.0, 4.2, -2.6], [5.4, 0.9, -2.6]], L3: [[-3.8, 4.2, 3.6], [-4.9, 0.9, 5.0]],
    L4: [[4.2, 4.2, 1.25], [5.5, 1.1, 1.25]], L5: [[-2.4, 4.2, -2.8], [-3.15, 0.9, -4.3]], L6: [[2.2, 4.2, -2.8], [2.95, 1.0, -4.4]],
    start: [[0, 4.2, -2.0], [0, 1.6, -5.3]],
  },
  focusIntensity: 0.8,
  prologue: [
    { scene: 'night', text: '며칠 밤을 새우며 기획서를 썼다 지우고, 또 썼다 지웠다.' },
    { scene: 'scrap', text: '초기 기획이 엎어졌다. 아무리 애써도 결과가 없으니, 아까운 시간만 날렸다고 생각했다.' },
    { scene: 'lookback', text: '그런데 돌아보니, 썼다 지운 그 과정들이 알게 모르게 다 쌓여 있었다.' },
    { scene: 'vault', text: 'T BANK의 CORE TIME VAULT. 지나온 길을 되짚으며 자물쇠 여섯 개를 열고, 남아 있는 시간을 찾으러 가자.' },
  ],
  epilogue: [
    { scene: 'open', text: '수없이 실패한 끝에, 고리를 끊고 금고 문이 열렸다.' },
    { scene: 'pile', text: '금고 안에는 낭비라 여겼던 시간들이 고스란히, 든든한 밑천으로 쌓여 있었다.' },
    { scene: 'dusk', text: '그대로 남아 있네. 이 밑천으로, 다음 기획을 시작한다.' },
  ],
  scenes: makeScenes,
  exitCaption: '출입문이 열렸다. 쌓아 둔 시간을 품고 은행을 나선다.',
  finalGoal: '출입문이 풀렸습니다. 뒤쪽 출입문으로 나가세요.',
  build() { buildRoom(); },
  animate(t, dt) { animate(t, dt); },
  onSolved(L) {
    if (L.id === 'L5' && keeper) keeper.burst = 1;
    if (L.id === 'L6' && vault) vault.open = 0.001;
  },
});
})();
