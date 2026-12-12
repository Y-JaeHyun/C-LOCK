/* T-GATE (9주차): 출발지이자 도착지. Theme data and room for the Back Stage engine.
   Room: x -6..6, z -5.5 (front: the T-GATE, the exit) .. 5.5 (back), ceiling 5.2. The hall where every past room meets.
   Left wall = CLASSROOM and TAVERN corners, punch clock (L3). Right wall = STUDY ROOM and MONITOR corners (a time card in each),
   manuscript desk (L4). Back = wall safe (L5), calligraphy, poster, the "지나온 이야기" bookshelf. Front = grandfather clock (L1),
   step chest (L2), the gate and its sign-in stand (L6). Floor = the PAST / PRESENT / FUTURE compass from the theme image.
   This week the theme image IS a clue (posterClue): the floor compass answers L2. */
(() => {
'use strict';
const api = BackStage.api;
const { THREE, scene, TAU, DIGITS, AZ, M, Bm, bx, cy, mesh, grp, collide, rng, tex, imgTex, plane, rrect, glow, glowText, buildDust,
  zl, V3, props, locks3d, tickers, padlock, keypadTex, makeInteract, exitDoor, poster, framed, P, ptext, kid, PW, PH } = api;

/* ---------------------------------------------------------------- the sign-in stand (L6): write your own name
   Any name opens it. The value sent to the hash check is a fixed token once a name is written. */
let playerName = '';
function signDevice(root, L, solved, ctx) {
  root.className = 'sign';
  const head = '<div class="sg-head">T-GATE · 출입 서명부</div><div class="sg-sub">이 문은 자기 이름으로만 열립니다.</div>';
  if (solved) { root.innerHTML = head + `<div class="sg-done">${ctx.esc(playerName || '나')}, 끝까지 수고했어.</div>`; return null; }
  root.innerHTML = head + `<div class="sg-row"><span>1주차</span><b>CLASSROOM · 통과</b></div><div class="sg-row"><span>2~4주차</span><b>PUB · DESK · MONITOR · 통과</b></div><div class="sg-row"><span>5~8주차</span><b>STAGE · CASINO · CONVERSATION · VAULT · 통과</b></div>`;
  const inp = ctx.textField(root, '이름(닉네임)', 0, false, false);
  inp.placeholder = '당신의 이름'; inp.maxLength = 20;
  setTimeout(() => inp.focus({ preventScroll: true }), 40);
  return {
    typing: true,
    before() {
      const v = inp.value.trim();
      if (!v) { ctx.feedback('이름을 적어 주세요.', false); return false; }
      playerName = v.slice(0, 20); return true;
    },
    value: () => inp.value.trim() ? 'TGATE-NAME' : '',
  };
}

/* ---------------------------------------------------------------- puzzle data */
const LOCKS = [
  { id: 'L1', no: 1, name: '괘종시계', type: '대문자 5자리', mech: 'dial', set: AZ, len: 5, hash: '1pvsh9j', related: null,
    hints: ['연관 단서 없이 방 안 「붓글씨」 하나로 풀립니다.', '억겁의 시간 = CLOCK. 끝없는 순환(O)을 지우고 나(I)를 채우면? 그때 울리는 소리, 다섯 글자입니다.'] },
  { id: 'L2', no: 2, name: '발판 상자', type: '대문자 4자리', mech: 'dial', set: AZ, len: 4, hash: '1j8mg7b', related: 'days',
    hints: ['연관 단서의 세 문장은 테마 포스터와 짝입니다. 이번 주는 테마 이미지가 단서예요. 방 바닥의 나침반도 같은 그림입니다.', '3 days ago는 PAST, After …는 FUTURE, Today는 PRESENT. 문장 속 숫자번째 글자를 차례로 뽑으세요(PAST의 3번째, FUTURE의 3번째와 6번째, PRESENT의 1번째).'] },
  { id: 'L3', no: 3, name: '타임카드 기록기', type: '숫자 4자리', mech: 'dial', set: DIGITS, len: 4, hash: 'vhepju', related: 'times',
    hints: ['기록기의 카드꽂이가 비어 있습니다. 홀 양쪽의 네 코너(교실·술집·책상·모니터)에 흩어진 타임카드 네 장을 찾으세요.', '카드마다 찍힌 IN 시각을 네 자리 숫자로 읽어(예: 08:05 → 0805) 모두 더하세요.'] },
  { id: 'L4', no: 4, name: '원고함', type: '한글 5자리', mech: 'text', len: 5, hash: '1uir1on', related: 'symbols',
    hints: ['연관 단서의 특수문자는 책장 「지나온 이야기」 다섯 권 속에 숨어 있습니다. *는 아무 글자 한 자, 즉 특수문자 바로 앞 글자입니다.', '특수문자 바로 앞 글자를 순서대로 모으면 다섯 글자가 됩니다. %로 얻은 글자에는 「미음 안 받을 용기」(ㅁ을 받지 않음), &로 얻은 글자에는 「기역 안 하는 법」(ㄱ을 쓰지 않음)을 적용해 받침을 빼세요.'] },
  { id: 'L5', no: 5, name: '벽금고', type: '숫자 키패드', mech: 'keypad', set: DIGITS, hash: 'wkektb', related: 'count',
    hints: ['연관 단서의 지시문은 강대 위 「시를 쓸 수 있는 시간」(시)과 짝입니다. 제목도 시의 일부입니다.', '두 번 이상 나온 명사는 셋입니다(시, 시간, 내일). 많이 나온 것부터 횟수를 이어 쓰세요.'] },
  { id: 'L6', no: 6, name: '출입 서명대', type: '기타 장치', mech: 'custom', build: signDevice, hash: '1dxtdvs', related: null,
    note: '마지막 장치입니다. 풀 암호는 없습니다. 여기까지 걸어온 사람의 이름을 적으세요.',
    kbhint: '이름(닉네임)을 적고 Enter(또는 열어 보기)를 누르세요. 어떤 이름이든 괜찮습니다.',
    hints: ['정답은 따로 없습니다. 당신의 이름을 적으세요.', '닉네임이든 본명이든, 이 문은 자기 이름으로 엽니다.'] },
];

const CAPTIONS = {
  L1: ['괘종시계 문이 딸깍 열렸다. 멈춰 있던 진자가 다시 흔들린다.', '게이트 옆 벽에 메모 한 장이 내려앉았다.'],
  L2: ['발판 상자가 열렸다. 낡은 운동화 한 켤레가 들어 있다. 한 걸음씩, 여기까지 걸어왔다.', '왼쪽 벽 타임카드 기록기 옆에 메모가 나타났다.'],
  L3: ['기록기가 카드 네 장을 차례로 삼켰다. 교실에서 모니터 앞까지, 지나온 시간이 한 줄로 찍혀 나온다.', '오른쪽 책상 위 벽에 액자가 떠올랐다.'],
  L4: ['원고함이 열렸다. 남의 이야기가 아니라, 처음부터 끝까지 내 이야기였다.', '뒤쪽 벽에 종이 한 장이 붙었다.'],
  L5: ['벽금고가 열렸다. 쓰다 만 시 한 편이 접혀 있다. 내일은 이어 쓸 수 있을 것 같다.', '게이트 앞 서명대에 불이 들어왔다.'],
  L6: ['이름을 적자 T-GATE의 빗장이 풀렸다.', '문틈으로 햇살이 쏟아진다.'],
};

/* L3: four punched time cards, one left in each corner of the hall that stands for a past room (weeks 1~4).
   The original game summed the posting times of the four blog posts; the cards carry those times. */
const CARDS = [
  { id: 'c_card1', label: 'CLASSROOM', name: '교실', wk: 1, time: '17:40', side: -1, z: -2.6, spot: '교실 책상 위' },
  { id: 'c_card2', label: 'TAVERN', name: '술집', wk: 2, time: '00:43', side: -1, z: 0.9, spot: '술집 카운터 위' },
  { id: 'c_card3', label: 'STUDY ROOM', name: '책상', wk: 3, time: '23:26', side: 1, z: -2.6, spot: '스탠드 아래' },
  { id: 'c_card4', label: 'MONITOR', name: '모니터', wk: 4, time: '23:56', side: 1, z: 0.9, spot: '키보드 옆' },
];

/* the five answer-form stories of weeks 5~9, kept as the originals wrote them (symbols included) */
const STORIES = [
  ['5. STAGE', '모니터 앞에서 한 번 무너지고 나니까 오히려 내 모습을 제대로 보게 됐다.\n돌이켜보면 난 늘 남%들이 괜찮다고 하는 길만 따라가려고 했다.\n세상이 정해준 기준에 맞춰 살아가면 언젠가 성공한 삶을 살 수 있을 거라고 믿었으니까.\n그러다 보니 정작 내가 원하는 방식은 점점 뒤로 밀려 있었다.\n결국 나는 나다운 삶을 잊은 채 살아가고 있었다. 그래서 이번만큼은 남들이 정해놓은 답을 찾기보다 내 발걸음이 향하는 방향을 따라가 보기로 했다.'],
  ['6. 시계탑 게임룸 & 카지노', '花樣年華: 인생에서 꽃과 같이 가장 아름답고 행복한 시간\n학교를 떠올리면 공부만 했던 시간으로 기억하고 있었다.\n하지만 다시 생각해 보니 꼭 그랬던 것 만은 아니었다.\n쉬는 시간마다 별것도 아닌 걸로 친구들과 내기를 하고 시간 가는 줄 모르고 웃고 떠들며 놀던 순간들도 분명 있었다.\n그런데 앞만 보고 달려오다 보니 그런 기!억들마저 잊고 살아가고 있었다.\n이제는 다시 그때처럼 사소한 즐거움도 놓치지 않고 살아가 보려 한다.'],
  ['7. 결속의 방 & 비밀 대화 창구', '\'마! 친구 아이가\'\n대학생 때 술집에서 호기롭게 큰소리쳤던 게 부끄러워서 일이 잘 풀리지 않을 때는 일부러 친구들 연락을 피했다.\n괜한 자격지심에 알림도 꺼두고 혼자 끙끙댔던 것 같다. 그런데 구석에 밀어뒀던 예전 대화창들을 다시 열어보니 친구들은 내가 했던 거창한 약&속이나 결과 같은 건 애초에 신경 쓰지 않았다.\n그저 시시콜콜한 농담으로 안부를 묻고 예전처럼 말을 걸어주고 있었다. 혼자 버티고 있다고 생각한 건 나뿐이었다.'],
  ['8. 시간도둑 & T-bank', '\'그대로 남아있네\'\n초기 기획이 엎어졌을 땐 그 시간들이 전부 흔적도 없이 날아간 줄 알았다.\n아무리 애를 써도 결과가 나오지 않으니 아까운 내 시간만 뺏겼다고 생각했다.\n그런데 이제 돌아보니 꼭 그런 것 만은 아니었다.\n며칠 밤을 새우며 고민하고 썼다 지웠던 수많은 과정들이 알게 모르게 내 안에 다 쌓여 있었다.\n허무하게 낭비했다고 자책했던 그 시간들도 결국은 지금의* 나를 위한 든든한 밑천으로 남아 있었던 거다.'],
  ['9. T-gate', '- 출발지이자 도착지 -\n마침내 여기까지 왔다. 교실과 술집 그리고 책상 앞에서 수없이 엎어졌던 시간들까지 전부 지나왔다.\n한때는 이 부끄러운 흔적들을 어떻게든 지우거나 그럴듯하게 포장하고 싶었지만 이제는 알 것 같다.\n서툴렀던 시간들까지 모두 나를 이루는 일부였다는 것을.\n굳이 나 답지 않은 모습을 위해 애쓰지 않고 내가 지나온 궤적을 그대로 받아들인다. 이(제 내 발로 문을 연다.\n문밖에는 또 다시 쉽지 않은 일상이 기다리고 있겠지만 괜찮다.\n이야기는 아직 끝나지 않았고, 우리는 오늘도 각자의 이야기를 써나갈 테니까.\n\'끝까지 수고했어 이제 나가자.\''],
];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const CLUES = {
  c_calli: { title: '붓글씨', where: '뒤쪽 벽 · 액자', media: [{ type: 'img', src: 'assets/calli.webp', alt: '붓글씨: 억겁의 시간 속, 끝없는 순환을 지우고 나를 채웠을 때 울리는 소리' }] },
  c_poem: { title: '시를 쓸 수 있는 시간', where: '강대 위', media: [{ type: 'img', src: 'assets/poem.webp', alt: '시 「시를 쓸 수 있는 시간」. 시를 쓸 수 있는 시간은 많이 없다 / 지금도 시를 위한 시간은 아니다 …' }] },
  c_story: { title: '지나온 이야기', where: '뒤쪽 책장 · 다섯 권', media: [{ type: 'text', html: '<div class="stories">' + STORIES.map(([t, b]) => `<article><h3>${esc(t)}</h3><p>${esc(b)}</p></article>`).join('') + '</div>' }] },
};
CARDS.forEach(c => {
  CLUES[c.id] = { title: `타임카드 · ${c.label}`, where: `${c.side < 0 ? '왼쪽' : '오른쪽'} · ${c.spot}`, media: [{ type: 'text', html:
    `<div class="tcard"><div class="tc-h"><b>TIME CARD</b><span>No. 0${c.wk}</span></div><div class="tc-r"><span>장소</span><b>${c.name} · ${c.label}</b></div>`
    + `<table><tr><th>IN</th><th>OUT</th></tr><tr><td class="stamp">${c.time}</td><td></td></tr><tr><td></td><td></td></tr></table></div>` }] };
});

const RELATED = {
  days: { title: '세 개의 시간', media: [{ type: 'img', src: 'assets/days.webp', alt: '3 days ago / After 3 days and 6 hours / Today at 1 PM' }] },
  times: { title: '기록기 옆 메모', media: [{ type: 'img', src: 'assets/times.webp', alt: '교실에 도착한 시각 + 술집에 입장한 시각 + 책상 앞에 앉은 시각 + 모니터를 켠 시각 = [ ? ]' }] },
  symbols: { title: '특수문자와 두 권의 책', media: [{ type: 'img', src: 'assets/symbols-set.webp', alt: '왼쪽: *% / ** / *( / *& / *!. 오른쪽: % → 책 표지 「미음 안 받을 용기」, & → 책 표지 「살인자의 기역 안 하는 법」', caption: '사진을 누르면 크게 볼 수 있어요.' }] },
  count: { title: '지시문', media: [{ type: 'img', src: 'assets/count.webp', alt: '한 번 머문 명사는 흘려보내고, 여러번 머문 명사만 헤아리라. 많이 머문 것부터 그 횟수를 고하라.' }] },
};

/* ---------------------------------------------------------------- textures and helpers */
const HH = 5.2;
const brass = () => M(0xc99a48, { metalness: 0.75, roughness: 0.32 });
const darkWood = () => M(0x4a2e18, { roughness: 0.6 });
function drawTiles(g, w, h) {
  const r = rng(11), n = 6, s = w / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const v = 120 + r() * 26; g.fillStyle = `rgb(${v + 40},${v + 24},${v - 4})`; g.fillRect(i * s, j * s, s, s);
    for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(80,50,20,${r() * 0.08})`; g.fillRect(i * s + r() * s, j * s + r() * s, 4 + r() * 30, 2 + r() * 6); }
    g.strokeStyle = 'rgba(60,40,20,.5)'; g.lineWidth = 3; g.strokeRect(i * s, j * s, s, s);
  }
}
function drawStone(g, w, h) {
  const r = rng(9); g.fillStyle = '#5a4630'; g.fillRect(0, 0, w, h);
  const rows = 8, rh = h / rows;
  for (let j = 0; j < rows; j++) { let x = -(j % 2) * 80 - r() * 30; while (x < w) { const bw = 120 + r() * 80, v = 150 + r() * 26; g.fillStyle = `rgb(${v + 26},${v + 10},${v - 22})`; g.fillRect(x + 2, j * rh + 2, bw - 4, rh - 4); x += bw; } }
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(60,36,14,${r() * 0.1})`; g.fillRect(r() * w, r() * h, 2 + r() * 30, 1 + r() * 6); }
}
function goldSign(text, w = 1024, h = 150, size = 84, bg = '#24304a', font = 'Cinzel, serif') {
  return tex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d8a850'; g.lineWidth = 6; rrect(g, 8, 8, w - 16, h - 16, 14); g.stroke();
    glowText(g, text, w / 2, h / 2 + 4, `700 ${size}px ${font}`, '#f4d28a', 8);
  });
}
function woodSign(lines, w = 512, h = 512) {
  return tex(w, h, (g) => {
    const n = lines.length, ph = h / n;
    for (let i = 0; i < n; i++) { const v = 110 + i * 7; g.fillStyle = `rgb(${v + 30},${v},${v - 40})`; g.fillRect(0, i * ph + 3, w, ph - 6);
      g.fillStyle = 'rgba(40,20,8,.25)'; for (let k = 0; k < 6; k++) g.fillRect(0, i * ph + 10 + k * 9, w, 1);
      g.fillStyle = '#2a1a0c'; g.font = `600 ${Math.floor(ph * 0.42)}px Gaegu, cursive`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(lines[i], w / 2, i * ph + ph / 2 + 2); }
  });
}
function banner(text) {
  return tex(256, 640, (g, w, h) => {
    g.fillStyle = '#25385e'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h - 60); g.lineTo(w / 2, h); g.lineTo(0, h - 60); g.closePath(); g.fill();
    g.strokeStyle = '#d8a850'; g.lineWidth = 8; g.stroke();
    g.fillStyle = '#f2cf86'; g.font = '700 38px Cinzel, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    text.split('\n').forEach((s, i, a) => g.fillText(s, w / 2, 70 + i * 62 + (6 - a.length) * 20));
    g.font = '40px serif'; g.fillText('★', w / 2, h - 110);
  });
}
function clockTex() {
  return tex(512, 512, (g, w) => {
    const c = w / 2; g.fillStyle = '#f4ecd8'; g.beginPath(); g.arc(c, c, c - 4, 0, TAU); g.fill();
    g.strokeStyle = '#3a2a16'; g.lineWidth = 8; g.beginPath(); g.arc(c, c, c - 20, 0, TAU); g.stroke();
    g.fillStyle = '#1a120a'; g.font = '700 48px Cinzel, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((s, i) => { const a = i / 12 * TAU; g.fillText(s, c + Math.sin(a) * (c - 80), c - Math.cos(a) * (c - 80)); });
  });
}
function compassTex() {
  return tex(1024, 1024, (g, w) => {
    const c = w / 2; g.clearRect(0, 0, w, w);
    g.fillStyle = '#26365a'; g.beginPath(); g.arc(c, c, c - 6, 0, TAU); g.fill();
    g.strokeStyle = '#d8a850'; g.lineWidth = 14; g.beginPath(); g.arc(c, c, c - 12, 0, TAU); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.arc(c, c, c - 150, 0, TAU); g.stroke();
    g.fillStyle = '#e8b64c';
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, L = i % 2 ? c - 230 : c - 160, s = i % 2 ? 40 : 60;
      g.beginPath(); g.moveTo(c + Math.sin(a) * L, c - Math.cos(a) * L); g.lineTo(c + Math.sin(a + Math.PI / 2) * s, c - Math.cos(a + Math.PI / 2) * s); g.lineTo(c, c); g.lineTo(c + Math.sin(a - Math.PI / 2) * s, c - Math.cos(a - Math.PI / 2) * s); g.closePath();
      g.fillStyle = i % 2 ? '#c99a48' : '#f0c870'; g.fill(); }
    g.fillStyle = '#26365a'; g.beginPath(); g.arc(c, c, 26, 0, TAU); g.fill(); g.strokeStyle = '#d8a850'; g.lineWidth = 6; g.stroke();
    /* words around the ring, as on the theme image: PAST (left), PRESENT (right), FUTURE (near side) */
    g.font = '700 74px Cinzel, serif'; g.fillStyle = '#f2cf86'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const word = (s, a) => { g.save(); g.translate(c + Math.sin(a) * (c - 80), c - Math.cos(a) * (c - 80)); g.rotate(a + (Math.abs(a) > Math.PI / 2 ? Math.PI : 0)); g.fillText(s, 0, 0); g.restore(); };
    word('PAST', -Math.PI / 2); word('PRESENT', Math.PI / 2); word('FUTURE', Math.PI);
  });
}
function chandelier(x, z, y = HH - 1.0) {
  const g = grp(x, y, z, 0), b = brass();
  mesh(cy(0.012, 0.012, 1.0, 6), b, 0, 0.5, 0, g);
  mesh(new THREE.TorusGeometry(0.46, 0.02, 8, 40), b, 0, 0, 0, g).rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe2a8, toneMapped: false }), Math.cos(a) * 0.46, 0.06, Math.sin(a) * 0.46, g); }
  glow(1, 0xffc878, 1.6, 1.6, 0, 0.05, 0, 0, 0.35, g);
  const l = new THREE.PointLight(0xffc27a, 0.7, 9, 1.2); l.position.set(0, -0.1, 0); g.add(l); zl(1, l);
}
function column(x, z) {
  const st = M(0xd8c4a0, { roughness: 0.5 });
  mesh(bx(0.66, 0.3, 0.66), st, x, 0.15, z); mesh(cy(0.24, 0.26, HH - 0.6, 24), st, x, HH / 2, z); mesh(bx(0.66, 0.3, 0.66), st, x, HH - 0.15, z);
  collide(x, z, 0.66, 0.66);
}

/* ---------------------------------------------------------------- room */
let gate = null, pend = null, sun = null;
function buildRoom() {
  scene.add(new THREE.HemisphereLight(0xffe8c0, 0x20160c, 0.26));
  scene.add(new THREE.AmbientLight(0xffecd0, 0.08));

  mesh(new THREE.PlaneGeometry(12, 11), M(0xffffff, { map: tex(1024, 1024, drawTiles, [2, 2]), roughness: 0.35, metalness: 0.05 }), 0, 0, 0).rotation.x = -Math.PI / 2;
  const wall = (w, x, z, ry, rep) => { const t = tex(1024, 512, drawStone); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, 1.4); const m = mesh(new THREE.PlaneGeometry(w, HH), M(0xffffff, { map: t, roughness: 0.9 }), x, HH / 2, z); m.rotation.y = ry; return m; };
  wall(12, 0, -5.5, 0, 3); wall(12, 0, 5.5, Math.PI, 3); wall(11, -6, 0, Math.PI / 2, 3); wall(11, 6, 0, -Math.PI / 2, 3);
  mesh(new THREE.PlaneGeometry(12, 11), M(0x3a2c1c, { roughness: 1 }), 0, HH, 0).rotation.x = Math.PI / 2;
  const beam = M(0x4a3420, { roughness: 0.7 });
  for (const z of [-3, 0, 3]) mesh(bx(12, 0.22, 0.26), beam, 0, HH - 0.11, z);
  for (const [w, x, z, ry] of [[12, 0, -5.47, 0], [12, 0, 5.47, 0], [11, -5.97, 0, Math.PI / 2], [11, 5.97, 0, Math.PI / 2]]) { mesh(bx(w, 0.18, 0.05), beam, x, 0.09, z).rotation.y = ry; mesh(bx(w, 0.06, 0.06), brass(), x, HH - 0.36, z).rotation.y = ry; }
  /* the floor compass from the theme image (L2 reads it) */
  { const m = mesh(new THREE.CircleGeometry(2.1, 64), M(0xffffff, { map: compassTex(), transparent: true, roughness: 0.3, metalness: 0.2 }), 0, 0.006, -0.4); m.rotation.x = -Math.PI / 2; }

  buildFront(); buildLeft(); buildRight(); buildBack(); buildScatter();
  chandelier(-2.6, 0.4); chandelier(2.6, 0.4); chandelier(0, 3.4);
  buildDust(0xffe0a8, 260, 11, 10);
}

function buildFront() {
  const Z = -5.5;
  /* the gate: exit door in a stone arch, T-GATE sign, the clock, sunlight */
  gate = exitDoor({ x: 0, z: Z, ry: Math.PI, leaf: 0x7a4e24, frame: 0xc99a48, sign: 'OPEN' });
  const st = M(0xcbb48c, { roughness: 0.6 });
  for (const s of [-1, 1]) { mesh(bx(0.6, 3.8, 0.6), st, s * 1.45, 1.9, Z + 0.3); mesh(bx(0.76, 0.24, 0.76), st, s * 1.45, 3.9, Z + 0.3); }
  mesh(new THREE.TorusGeometry(1.45, 0.3, 10, 40, Math.PI), st, 0, 3.9, Z + 0.3);
  { const s = plane(goldSign('T-GATE', 1024, 220, 150), 2.0, 0.43, true, { emissive: 0x201004, roughness: 0.5 }); s.position.set(0, 4.15, Z + 0.62); scene.add(s); }
  { const c = mesh(new THREE.CircleGeometry(0.42, 48), M(0xffffff, { map: clockTex(), roughness: 0.5 }), 0, 4.72, Z + 0.06); void c;
    mesh(new THREE.TorusGeometry(0.44, 0.04, 8, 48), brass(), 0, 4.72, Z + 0.08);
    const hm = new THREE.MeshBasicMaterial({ color: 0x1a120a });
    const h1 = grp(0, 4.72, Z + 0.1, 0); mesh(bx(0.03, 0.22, 0.01), hm, 0, 0.11, 0, h1); h1.rotation.z = -0.9;
    const h2 = grp(0, 4.72, Z + 0.11, 0); mesh(bx(0.02, 0.32, 0.01), hm, 0, 0.16, 0, h2); h2.rotation.z = 1.9; }
  /* banners */
  [[-3.5, 'EVERY\nFALL\nWAS\nPART OF\nTHE STORY'], [3.5, 'THE END\nIS NOT\nTHE END,\nBUT A\nNEW START.']].forEach(([x, t]) => {
    const b = plane(banner(t), 0.9, 2.25, true, { roughness: 0.9, side: THREE.DoubleSide }); b.position.set(x, 3.75, Z + 0.06); scene.add(b);
    mesh(cy(0.025, 0.025, 1.1, 8), brass(), x, 4.9, Z + 0.1).rotation.z = Math.PI / 2;
  });
  /* sunlight leaking from the gate */
  sun = new THREE.PointLight(0xffd9a0, 0.6, 8, 1.2); sun.position.set(0, 1.8, Z + 1.2); scene.add(sun); zl(1, sun);
  glow(1, 0xffe0a0, 3.2, 3.8, 0, 1.6, Z + 0.25, 0, 0.18);

  /* L1: grandfather clock, front-left corner */
  { const g = grp(-5.0, 0, Z + 0.55, 0.5), wd = darkWood(), b = brass();
    mesh(bx(0.7, 2.3, 0.45), wd, 0, 1.15, 0, g);
    mesh(bx(0.8, 0.12, 0.52), wd, 0, 2.36, 0, g); mesh(bx(0.8, 0.12, 0.52), wd, 0, 0.06, 0, g);
    const face = mesh(new THREE.CircleGeometry(0.24, 40), M(0xffffff, { map: clockTex(), roughness: 0.5 }), 0, 1.98, 0.23, g); void face;
    mesh(new THREE.TorusGeometry(0.25, 0.025, 8, 40), b, 0, 1.98, 0.235, g);
    mesh(bx(0.46, 1.0, 0.02), new THREE.MeshStandardMaterial({ color: 0x1a120a, transparent: true, opacity: 0.55, roughness: 0.1 }), 0, 1.05, 0.23, g);
    const pv = grp(0, 1.55, 0.12, 0, g); mesh(cy(0.008, 0.008, 0.7, 6), b, 0, -0.35, 0, pv); mesh(cy(0.09, 0.09, 0.02, 24), b, 0, -0.72, 0, pv).rotation.x = Math.PI / 2;
    pend = { pv, run: false };
    tickers.push(t => { pv.rotation.z = pend.run ? Math.sin(t * 2.6) * 0.22 : 0.04; });
    locks3d.L1 = padlock(g, 0.22, 0.75, 0.26, 0.55);
    makeInteract(g, 'lock', 'L1', '괘종시계', 2.7);
    collide(-5.0, Z + 0.55, 0.9, 0.8); }
  /* L2: step chest near the gate (left) */
  { const g = grp(-2.35, 0, Z + 1.05, 0.15), wd = M(0x6a4422, { roughness: 0.6 }), b = brass();
    mesh(bx(0.95, 0.42, 0.55), wd, 0, 0.21, 0, g); mesh(bx(0.98, 0.06, 0.58), M(0x5a3818, { roughness: 0.55 }), 0, 0.45, 0, g);
    mesh(bx(0.6, 0.3, 0.4), wd, -0.05, 0.63, -0.04, g);
    for (const s of [-1, 1]) mesh(bx(0.04, 0.42, 0.57), b, s * 0.4, 0.21, 0, g);
    const lab = plane(goldSign('STEP BY STEP', 768, 110, 60, '#3a2414'), 0.5, 0.07, true, { emissive: 0x1a0c04 }); lab.position.set(0, 0.35, 0.28); g.add(lab);
    locks3d.L2 = padlock(g, 0, 0.17, 0.3, 0.5);
    makeInteract(g, 'lock', 'L2', '발판 상자', 1.2);
    collide(-2.35, Z + 1.05, 1.1, 0.75); }
  /* L2 related: a note on the front wall left of the arch */
  { const fr = framed(scene, imgTex('assets/days.webp'), 0.84, 0.56, -3.5, 1.55, Z + 0.04, 0, 0x3a2414, 0.04); fr.visible = false; props.L2 = { kind: 'fade', m: fr, drop: 0.25 }; }
  /* L6: sign-in stand right of the gate */
  { const g = grp(2.05, 0, Z + 1.25, -0.3), wd = darkWood(), b = brass();
    mesh(cy(0.05, 0.08, 1.0, 12), b, 0, 0.5, 0, g); mesh(cy(0.22, 0.26, 0.04, 20), b, 0, 0.02, 0, g);
    const top = grp(0, 1.04, 0, 0, g); top.rotation.x = -0.4;
    mesh(bx(0.62, 0.05, 0.44), wd, 0, 0, 0, top);
    const book = plane(tex(512, 360, (c, w, h) => { c.fillStyle = '#f3ead6'; c.fillRect(0, 0, w, h); c.fillStyle = '#c8b48a'; c.fillRect(w / 2 - 2, 0, 4, h);
      c.fillStyle = '#5a3a14'; c.font = '700 30px Cinzel, serif'; c.textAlign = 'center'; c.fillText('GUEST BOOK', w / 4, 46);
      c.font = '600 24px Gaegu, cursive'; c.textAlign = 'left'; for (let i = 0; i < 6; i++) { c.fillStyle = '#c8b48a'; c.fillRect(30, 100 + i * 42, w / 2 - 60, 2); c.fillRect(w / 2 + 30, 60 + i * 42, w / 2 - 60, 2); }
      c.fillStyle = '#3a2a14'; c.fillText('1주차 · 통과', 34, 94); c.fillText('5주차 · 통과', w / 2 + 34, 54); c.fillText('8주차 · 통과', w / 2 + 34, 138); }), 0.56, 0.39, true, { roughness: 0.9 });
    book.rotation.x = -Math.PI / 2; book.position.set(0, 0.03, 0); top.add(book);
    const quill = mesh(cy(0.006, 0.012, 0.3, 6), M(0xf4f0e8), 0.22, 0.09, 0.05, top); quill.rotation.z = -1.1; quill.rotation.y = 0.4;
    locks3d.L6 = { keypad: book };
    makeInteract(g, 'lock', 'L6', '출입 서명대', 1.6);
    collide(2.05, Z + 1.25, 0.6, 0.6); }
  /* wooden sign: I open the door with my own feet. */
  { const g = grp(4.4, 0, Z + 1.3, -0.4); mesh(bx(0.08, 1.2, 0.08), darkWood(), 0, 0.6, 0, g);
    const s = plane(woodSign(['I open', 'the door', 'with my', 'own feet.']), 0.75, 0.9, true, { roughness: 0.9 }); s.position.set(0, 1.25, 0.05); g.add(s); collide(4.4, Z + 1.3, 0.5, 0.5); }
  column(-5.3, 4.95); column(5.3, 4.95);
}

function cardTex(c) {
  return tex(256, 400, (g, w, h) => {
    g.fillStyle = '#efe4c8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3a2a14'; g.font = '700 34px Cinzel, serif'; g.textAlign = 'center'; g.fillText('TIME CARD', w / 2, 46);
    g.font = '600 22px "IBM Plex Mono", monospace'; g.fillText(`No. 0${c.wk} · ${c.label}`, w / 2, 82);
    g.strokeStyle = '#a8946a'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(16, 110 + i * 46); g.lineTo(w - 16, 110 + i * 46); g.stroke(); }
    g.beginPath(); g.moveTo(w / 2, 110); g.lineTo(w / 2, 340); g.stroke();
    g.fillStyle = '#6a5638'; g.font = '600 20px "IBM Plex Mono", monospace'; g.fillText('IN', w / 4, 140); g.fillText('OUT', w * 3 / 4, 140);
    g.fillStyle = '#b02a3a'; g.font = '700 34px "IBM Plex Mono", monospace'; g.fillText(c.time, w / 4, 190);
  });
}
function cardOn(parent, c, x, y, z, ry = 0) {
  const g = grp(x, y, z, ry, parent);
  const m = plane(cardTex(c), 0.12, 0.19, true, { roughness: 0.9 }); m.rotation.x = -Math.PI / 2; m.position.y = 0.004; g.add(m);
  makeInteract(g, 'clue', c.id, CLUES[c.id].title, 0.35);
  return g;
}
function corner(c) {
  const X = c.side * 6, ry = -c.side * Math.PI / 2;
  const g = grp(X - c.side * 0.5, 0, c.z, ry);   /* local +z faces into the room, the wall is at local z = -0.5 */
  const sign = plane(goldSign(c.label, 768, 130, 74), 1.2, 0.2, true, { emissive: 0x101828 }); sign.position.set(0, 2.95, -0.47); g.add(sign);
  const wd = darkWood(), metal = M(0x5a5a5a, { metalness: 0.6, roughness: 0.4 }), b = brass();
  if (c.wk === 1) {
    /* classroom: chalkboard, a school desk and chair */
    mesh(bx(1.5, 0.9, 0.05), M(0x6a4a2a), 0, 1.75, -0.47, g);
    const bd = plane(tex(512, 300, (t, w, h) => { t.fillStyle = '#2e4a36'; t.fillRect(0, 0, w, h); t.fillStyle = 'rgba(240,240,220,.9)'; t.font = '700 70px Gaegu, cursive'; t.textAlign = 'center'; t.fillText('Try Again!', w / 2, h / 2 + 20); t.font = '30px Gaegu'; t.fillText('3학년 4반', 90, 50); }), 1.4, 0.8, true, { roughness: 0.95 });
    bd.position.set(0, 1.75, -0.44); g.add(bd);
    const d = grp(0, 0, 0.05, 0, g);
    mesh(bx(0.7, 0.04, 0.48), M(0xc8a46a, { roughness: 0.6 }), 0, 0.74, 0, d); mesh(bx(0.66, 0.16, 0.42), metal, 0, 0.64, -0.02, d);
    for (const [lx, lz] of [[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2]]) mesh(cy(0.015, 0.015, 0.56, 6), metal, lx, 0.28, lz, d);
    const ch = grp(0.05, 0, 0.55, 0.2, g); mesh(bx(0.4, 0.04, 0.38), M(0xc8a46a), 0, 0.44, 0, ch); mesh(bx(0.4, 0.34, 0.03), M(0xc8a46a), 0, 0.64, 0.18, ch);
    for (const [lx, lz] of [[-0.17, -0.16], [0.17, -0.16], [-0.17, 0.16], [0.17, 0.16]]) mesh(cy(0.012, 0.012, 0.44, 6), metal, lx, 0.22, lz, ch);
    mesh(bx(0.2, 0.03, 0.26), M(0x2a5a8a), -0.18, 0.775, 0.02, d);
    cardOn(d, c, 0.14, 0.76, 0.04, 0.3);
  } else if (c.wk === 2) {
    /* tavern: a short bar counter, bottles on a wall shelf, two stools */
    mesh(bx(1.5, 1.02, 0.5), M(0x4a2a16, { roughness: 0.5 }), 0, 0.51, -0.05, g);
    mesh(bx(1.56, 0.05, 0.58), M(0x2a180c, { roughness: 0.3 }), 0, 1.045, -0.04, g);
    mesh(bx(1.4, 0.04, 0.2), wd, 0, 1.75, -0.38, g);
    const r = rng(23); for (let i = 0; i < 7; i++) { const col = [0x2a6a3a, 0x8a5a1a, 0x5a1a1a, 0x1a3a5a][i % 4]; mesh(cy(0.035, 0.04, 0.24 + r() * 0.08, 10), new THREE.MeshStandardMaterial({ color: col, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 }), -0.6 + i * 0.2, 1.9, -0.38, g); }
    for (const sx of [-0.4, 0.4]) { const st = grp(sx, 0, 0.55, 0, g); mesh(cy(0.18, 0.18, 0.06, 16), M(0x6a1a14, { roughness: 0.6 }), 0, 0.72, 0, st); mesh(cy(0.03, 0.03, 0.7, 8), b, 0, 0.36, 0, st); mesh(cy(0.16, 0.18, 0.03, 16), b, 0, 0.02, 0, st); }
    mesh(cy(0.04, 0.03, 0.12, 12), new THREE.MeshStandardMaterial({ color: 0xffd27a, transparent: true, opacity: 0.6, roughness: 0.1 }), -0.45, 1.13, 0.05, g);
    const lt = new THREE.PointLight(0xff9a50, 0.35, 2.6, 1.4); lt.position.set(0, 1.9, 0.3); g.add(lt); zl(1, lt);
    cardOn(g, c, 0.25, 1.07, 0.02, -0.4);
  } else if (c.wk === 3) {
    /* study room: a bookcase and a side table with a desk lamp */
    mesh(bx(1.3, 1.9, 0.36), wd, 0, 0.95, -0.3, g);
    const r = rng(31), cols = [0x7a2a1a, 0x2a4a6a, 0x3a5a2a, 0x6a4a1a, 0x8a6a2a];
    for (let sft = 0; sft < 4; sft++) { mesh(bx(1.22, 0.03, 0.32), M(0x3a2414), 0, 0.28 + sft * 0.44, -0.28, g); let x = -0.56; while (x < 0.5) { const w = 0.05 + r() * 0.05, h = 0.26 + r() * 0.1; mesh(bx(w, h, 0.22), M(cols[Math.floor(r() * cols.length)], { roughness: 0.7 }), x + w / 2, 0.3 + sft * 0.44 + h / 2, -0.25, g); x += w + 0.01; } }
    const tb = grp(0.15, 0, 0.35, 0, g); mesh(cy(0.3, 0.3, 0.04, 20), wd, 0, 0.66, 0, tb); mesh(cy(0.03, 0.04, 0.64, 8), wd, 0, 0.32, 0, tb); mesh(cy(0.2, 0.22, 0.03, 16), wd, 0, 0.015, 0, tb);
    mesh(cy(0.012, 0.012, 0.36, 6), b, -0.12, 0.86, -0.05, tb); mesh(cy(0.06, 0.11, 0.12, 14, true), M(0x2a5a3a, { side: THREE.DoubleSide, emissive: 0x1a3a1a }), -0.12, 1.06, -0.05, tb);
    const lt = new THREE.PointLight(0xffc070, 0.45, 2.4, 1.4); lt.position.set(-0.12, 1.0, 0); tb.add(lt); zl(1, lt);
    mesh(bx(0.18, 0.05, 0.24), M(0x6a4a1a), 0.12, 0.705, 0.08, tb);
    cardOn(tb, c, -0.06, 0.68, 0.1, 0.5);
  } else {
    /* monitor: a PC desk with a lit screen and a keyboard */
    const d = grp(0, 0, 0, 0, g);
    mesh(bx(1.4, 0.05, 0.65), wd, 0, 0.76, 0, d);
    for (const [lx, lz] of [[-0.64, -0.28], [0.64, -0.28], [-0.64, 0.28], [0.64, 0.28]]) mesh(bx(0.05, 0.76, 0.05), wd, lx, 0.38, lz, d);
    mesh(bx(0.08, 0.22, 0.08), M(0x222222), 0, 0.89, -0.18, d);
    mesh(bx(0.78, 0.48, 0.04), M(0x111111, { roughness: 0.3 }), 0, 1.24, -0.2, d);
    const sc = plane(tex(512, 300, (t, w, h) => { t.fillStyle = '#0c1424'; t.fillRect(0, 0, w, h); t.fillStyle = '#7ad0ff'; t.font = '600 22px "IBM Plex Mono", monospace'; ['기획서_v7_최종.docx', '피드백: 스토리라인 흥미로움', '', '다시 씁니다.'].forEach((s2, i) => t.fillText(s2, 24, 50 + i * 40)); }), 0.72, 0.42, false);
    sc.position.set(0, 1.24, -0.177); d.add(sc);
    mesh(bx(0.46, 0.02, 0.16), M(0x2a2a2a), -0.05, 0.795, 0.08, d);
    mesh(bx(0.06, 0.02, 0.1), M(0x2a2a2a), 0.32, 0.795, 0.1, d);
    const lt = new THREE.PointLight(0x7ab8ff, 0.3, 2.2, 1.4); lt.position.set(0, 1.2, 0.3); d.add(lt); zl(1, lt);
    cardOn(d, c, 0.4, 0.785, -0.02, -0.3);
  }
  collide(X - c.side * 0.5, c.z, 1.3, 1.7);
}

function buildLeft() {
  const X = -6;
  CARDS.filter(c => c.side < 0).forEach(corner);
  /* L3: punch clock with a card rack */
  { const g = grp(X + 0.18, 0, 2.9, Math.PI / 2), b = brass();
    mesh(bx(0.5, 0.62, 0.3), M(0x3a4a3a, { metalness: 0.4, roughness: 0.4 }), 0, 1.55, 0, g);
    const face = mesh(new THREE.CircleGeometry(0.14, 32), M(0xffffff, { map: clockTex(), roughness: 0.5 }), 0, 1.68, 0.152, g); void face;
    mesh(bx(0.22, 0.04, 0.06), M(0x111111), 0, 1.38, 0.16, g);
    const lab = plane(goldSign('TIME CARD', 512, 110, 64, '#1a2a1a'), 0.36, 0.08, true, { emissive: 0x0a1a0a }); lab.position.set(0, 1.94, 0.152); g.add(lab);
    const rack = grp(0.62, 1.4, 0.02, 0, g); mesh(bx(0.4, 0.7, 0.04), darkWood(), 0, 0, 0, rack);
    for (let i = 0; i < 4; i++) { mesh(bx(0.085, 0.03, 0.03), M(0x2a1a0c), -0.13 + i * 0.087, 0.0, 0.035, rack);
      const n = plane(tex(64, 64, (t, w, h) => { t.fillStyle = '#e8dcc0'; t.fillRect(0, 0, w, h); t.fillStyle = '#3a2414'; t.font = '700 40px "IBM Plex Mono", monospace'; t.textAlign = 'center'; t.textBaseline = 'middle'; t.fillText(String(i + 1), w / 2, h / 2 + 2); }), 0.05, 0.05, true); n.position.set(-0.13 + i * 0.087, 0.22, 0.025); rack.add(n); }
    locks3d.L3 = padlock(g, -0.16, 1.3, 0.2, 0.45);
    makeInteract(g, 'lock', 'L3', '타임카드 기록기', 2.25);
    collide(X + 0.3, 2.9, 0.5, 1.4); }
  /* L3 related: memo next to the punch clock */
  { const fr = framed(scene, imgTex('assets/times.webp'), 0.81, 0.54, X + 0.04, 1.9, 4.35, Math.PI / 2, 0x3a2414, 0.04); fr.visible = false; props.L3 = { kind: 'fade', m: fr, drop: 0.25 }; }
  /* wooden sign: I won't erase it ... */
  { const g = grp(-3.3, 0, -3.5, 0.55); mesh(bx(0.08, 1.1, 0.08), darkWood(), 0, 0.55, 0, g);
    const s = plane(woodSign(["I won't erase it.", "I won't hide it.", 'I accept it.', "It's me."], 512, 560), 0.78, 0.86, true, { roughness: 0.9 }); s.position.set(0, 1.2, 0.05); g.add(s); collide(-3.3, -3.5, 0.5, 0.5); }
}

function buildRight() {
  const X = 6;
  CARDS.filter(c => c.side > 0).forEach(corner);
  /* L4: manuscript desk with a locked box */
  { const g = grp(X - 0.5, 0, 3.1, -Math.PI / 2), wd = darkWood(), b = brass();
    mesh(bx(1.6, 0.06, 0.72), wd, 0, 0.78, 0, g);
    for (const [lx, lz] of [[-0.74, -0.3], [0.74, -0.3], [-0.74, 0.3], [0.74, 0.3]]) mesh(bx(0.06, 0.78, 0.06), wd, lx, 0.39, lz, g);
    const box = grp(-0.3, 0.81, 0.02, 0, g);
    mesh(bx(0.56, 0.26, 0.38), M(0x6a2a1a, { roughness: 0.5 }), 0, 0.13, 0, box);
    mesh(bx(0.58, 0.04, 0.4), b, 0, 0.27, 0, box);
    const lab = plane(tex(512, 96, (c, w, h) => { c.fillStyle = '#f3ead6'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a2414'; c.font = '700 48px "Nanum Myeongjo", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('원고', w / 2, h / 2 + 2); }), 0.2, 0.04, true);
    lab.position.set(0, 0.19, 0.192); box.add(lab);
    locks3d.L4 = padlock(box, 0.12, 0.08, 0.2, 0.42);
    for (let i = 0; i < 5; i++) { const p = mesh(bx(0.2, 0.004, 0.28), M(0xf4f0e6), 0.35 + (i % 2) * 0.05, 0.815 + i * 0.006, -0.05 + i * 0.02, g); p.rotation.y = i * 0.15; }
    const note = plane(tex(256, 256, (c, w, h) => { c.fillStyle = '#ffe27a'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a2a14'; c.font = '700 40px Gaegu, cursive'; c.textAlign = 'center'; ['Mistakes', 'Make', 'You.'].forEach((s, i) => c.fillText(s, w / 2, 80 + i * 56)); }), 0.2, 0.2, true);
    note.position.set(0.55, 1.15, -0.34); g.add(note);
    const lampL = new THREE.PointLight(0xffc070, 0.5, 3, 1.3); lampL.position.set(0.6, 1.3, -0.1); g.add(lampL); zl(1, lampL);
    mesh(cy(0.08, 0.13, 0.14, 14, true), M(0x2a5a3a, { side: THREE.DoubleSide, emissive: 0x1a3a1a }), 0.6, 1.22, -0.1, g); mesh(cy(0.012, 0.012, 0.42, 6), b, 0.6, 1.0, -0.1, g);
    makeInteract(g, 'lock', 'L4', '원고함', 1.45);
    collide(X - 0.5, 3.1, 0.85, 1.7); }
  /* L4 related: symbols and the two book covers, framed above the desk */
  { const fr = framed(scene, imgTex('assets/symbols-set.webp'), 1.28, 0.72, X - 0.04, 2.25, 3.1, -Math.PI / 2, 0x3a2414, 0.04);
    fr.visible = false; props.L4 = { kind: 'fade', m: fr, drop: 0.25 }; }
}

function buildBack() {
  const Z = 5.5;
  /* L5: wall safe with keypad */
  { const g = grp(-4.2, 0, Z - 0.05, Math.PI), steel = M(0x5a5a56, { metalness: 0.7, roughness: 0.35 });
    mesh(bx(0.8, 0.8, 0.12), steel, 0, 1.45, 0, g); mesh(bx(0.7, 0.7, 0.04), M(0x6a6a66, { metalness: 0.7, roughness: 0.3 }), 0, 1.45, 0.07, g);
    mesh(cy(0.08, 0.08, 0.05, 20), brass(), 0.18, 1.45, 0.1, g).rotation.x = Math.PI / 2;
    const kp = plane(keypadTex(false), 0.2, 0.25, true, { roughness: 0.5 }); kp.position.set(-0.14, 1.45, 0.095); g.add(kp);
    locks3d.L5 = { keypad: kp };
    makeInteract(g, 'lock', 'L5', '벽금고', 2.1); }
  /* calligraphy (L1) */
  { const g = framed(scene, imgTex('assets/calli.webp'), 1.2, 0.8, -2.3, 2.0, Z - 0.04, Math.PI, 0x2a160c, 0.05); makeInteract(g, 'clue', 'c_calli', CLUES.c_calli.title, 2.75); }
  poster({ x: 0, z: Z - 0.04, ry: Math.PI, y: 2.3, w: 1.1, h: 1.47 });
  /* L5 related: the instruction sheet */
  { const fr = framed(scene, imgTex('assets/count.webp'), 1.05, 0.5, 2.0, 2.05, Z - 0.04, Math.PI, 0x3a2414, 0.04); fr.visible = false; props.L5 = { kind: 'fade', m: fr, drop: 0.25 }; }
  /* the "지나온 이야기" bookshelf with five spines (5~9주차) */
  { const g = grp(4.1, 0, Z - 0.3, Math.PI), wd = darkWood();
    mesh(bx(1.5, 2.3, 0.4), wd, 0, 1.15, 0, g);
    for (let i = 0; i < 4; i++) mesh(bx(1.42, 0.04, 0.36), M(0x3a2414), 0, 0.3 + i * 0.55, 0.02, g);
    const r = rng(4), cols = [0x7a2a1a, 0x2a4a6a, 0x3a5a2a, 0x6a4a1a, 0x4a2a5a, 0x8a6a2a];
    for (let s = 0; s < 3; s++) { let x = -0.66; while (x < 0.6) { const w = 0.05 + r() * 0.05, h = 0.32 + r() * 0.14; mesh(bx(w, h, 0.26), M(cols[Math.floor(r() * cols.length)], { roughness: 0.7 }), x + w / 2, 0.32 + s * 0.55 + h / 2, 0.05, g); x += w + 0.01; } }
    /* the five story books, gold spines on the top shelf */
    for (let i = 0; i < 5; i++) { const b = mesh(bx(0.11, 0.44, 0.28), M(0xc99a48, { metalness: 0.4, roughness: 0.4, emissive: 0x2a1a06 }), -0.35 + i * 0.13, 1.97 + 0.22, 0.06, g); void b;
      const n = plane(tex(64, 64, (c, w, h) => { c.fillStyle = '#2a1a08'; c.font = '700 44px Cinzel, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(5 + i), w / 2, h / 2 + 2); }), 0.07, 0.07, true); n.position.set(-0.35 + i * 0.13, 2.3, 0.205); g.add(n); }
    const lab = plane(goldSign('OUR STORIES', 768, 110, 60, '#3a2414'), 0.9, 0.13, true, { emissive: 0x1a0c04 }); lab.position.set(0, 2.42, 0.21); g.add(lab);
    makeInteract(g, 'clue', 'c_story', CLUES.c_story.title, 2.75);
    collide(4.1, Z - 0.3, 1.6, 0.6); }
  /* lectern with the poem */
  { const g = grp(-2.4, 0, 3.6, Math.PI), wd = darkWood();
    mesh(bx(0.5, 1.0, 0.4), wd, 0, 0.5, 0, g);
    const top = grp(0, 1.06, 0, 0, g); top.rotation.x = 0.45; mesh(bx(0.62, 0.04, 0.48), wd, 0, 0, 0, top);
    const p = plane(imgTex('assets/poem.webp'), 0.34, 0.44, true, { roughness: 0.9 }); p.rotation.x = -Math.PI / 2; p.position.set(0, 0.025, 0); top.add(p);
    makeInteract(g, 'clue', 'c_poem', CLUES.c_poem.title, 1.5);
    collide(-2.4, 3.6, 0.6, 0.55); }
}

function buildScatter() {
  /* crumpled paper and fallen books around the hall: every fall was part of the story */
  const r = rng(77);
  for (let i = 0; i < 26; i++) {
    const x = (r() - 0.5) * 10.6, z = (r() - 0.5) * 9.4; if (Math.hypot(x, z + 0.4) < 2.3 || (Math.abs(x) < 1.6 && z < -3.6)) continue;
    if (r() < 0.6) { const c = mesh(new THREE.IcosahedronGeometry(0.06 + r() * 0.03, 0), M(0xeeeae0, { roughness: 1 }), x, 0.06, z); c.rotation.set(r() * 3, r() * 3, r() * 3); }
    else { const n = mesh(bx(0.14, 0.004, 0.14), M([0xffe27a, 0xf2a8b8, 0xa8d8f0][Math.floor(r() * 3)], { roughness: 0.9 }), x, 0.004, z); n.rotation.y = r() * 3; }
  }
  for (const [x, z, n] of [[-5.3, -1.9, 4], [5.2, -0.9, 5], [3.0, 4.6, 3]]) {
    for (let i = 0; i < n; i++) { const b = mesh(bx(0.34, 0.06, 0.24), M([0x7a2a1a, 0x2a4a6a, 0x3a5a2a, 0x6a4a1a][i % 4], { roughness: 0.7 }), x, 0.03 + i * 0.06, z); b.rotation.y = i * 0.3; }
    collide(x, z, 0.5, 0.5);
  }
}

/* ---------------------------------------------------------------- per-frame */
function animate(t, dt) {
  if (sun) sun.intensity = 0.55 + Math.sin(t * 0.7) * 0.05;
}

/* ---------------------------------------------------------------- story scenes (pixel art) */
function makeScenes() {
  const pixG = api.pixG;
  const lampGlow = (x, y, r, col) => { r = Math.max(2, r); const gl = pixG.createRadialGradient(x, y, 1, x, y, r); gl.addColorStop(0, col); gl.addColorStop(1, 'rgba(0,0,0,0)'); pixG.fillStyle = gl; pixG.fillRect(x - r, y - r, r * 2, r * 2); };
  const door = (x, label, col) => { P('#3a2414', x, 30, 30, 50); P(col, x + 3, 33, 24, 44); P('#d8a850', x, 22, 30, 7); ptext(label, x + 15, 26, '#2a1a08', 5); };
  return {
    corridor(t) {
      P('#1a140e', 0, 0, PW, PH); P('#3a2c1c', 0, 80, PW, 28);
      door(10, '교실', '#4a6a8a'); door(56, '술집', '#7a3a2a'); door(102, '책상', '#5a4a2a'); door(148, '모니터', '#2a3a4a');
      kid(20 + Math.min(150, t * 40), 84, '#3a4a7a', '#2a1a0c', t, {});
    },
    erase(t) {
      P('#201812', 0, 0, PW, PH); P('#3a2c1c', 0, 80, PW, 28);
      P('#f4ecd8', 40, 18, 80, 56);
      for (let i = 0; i < 6; i++) P(i < 6 - Math.floor(t * 2) ? '#5a4a3a' : '#e8dcc0', 48, 26 + i * 8, 60, 3);
      kid(140, 70, '#3a4a7a', '#2a1a0c', t, {});
      if (t > 1.6) { P('#fff', 128, 32, 52, 12); ptext('지우면 될까?', 154, 38, '#2a1a10', 6); }
    },
    accept(t) {
      P('#2a2014', 0, 0, PW, PH); lampGlow(96, 54, 60, 'rgba(255,210,130,.35)');
      P('#f4ecd8', 40, 18, 80, 56); for (let i = 0; i < 6; i++) P('#5a4a3a', 48, 26 + i * 8, 60, 3);
      kid(140, 70, '#3a4a7a', '#2a1a0c', t, { smile: true });
      if (t > 1.0) { P('#fff', 120, 30, 68, 12); ptext('전부 나였구나', 154, 36, '#2a1a10', 6); }
    },
    gate(t) {
      P('#1a140e', 0, 0, PW, PH); P('#3a2c1c', 0, 80, PW, 28);
      pixG.fillStyle = '#26365a'; pixG.beginPath(); pixG.ellipse(96, 94, 46, 10, 0, 0, TAU); pixG.fill();
      P('#cbb48c', 66, 14, 8, 66); P('#cbb48c', 118, 14, 8, 66); P('#cbb48c', 66, 10, 60, 8); ptext('T-GATE', 96, 14, '#2a1a08', 6);
      P('#7a4e24', 74, 20, 44, 60);
      kid(96, 88 - Math.min(4, t * 2), '#3a4a7a', '#2a1a0c', t, { back: true });
    },
    open(t) {
      P('#1a140e', 0, 0, PW, PH);
      const g = pixG.createLinearGradient(0, 14, 0, 80); g.addColorStop(0, '#7ab8e8'); g.addColorStop(1, '#ffe2a0'); pixG.fillStyle = g; pixG.fillRect(74, 20, 44, 60);
      lampGlow(96, 50, 30 + Math.min(40, t * 25), 'rgba(255,230,160,.85)');
      P('#7a4e24', 74 - Math.min(20, t * 12), 20, 10, 60); P('#7a4e24', 108 + Math.min(20, t * 12), 20, 10, 60);
      P('#cbb48c', 60, 10, 72, 10); ptext('T-GATE', 96, 15, '#2a1a08', 6);
      kid(96, 86, '#3a4a7a', '#2a1a0c', t, { back: true, armsUp: t > 1.4 });
    },
    road(t) {
      const g = pixG.createLinearGradient(0, 0, 0, PH); g.addColorStop(0, '#6aa8e0'); g.addColorStop(0.55, '#ffe0a0'); g.addColorStop(1, '#6a8a4a'); pixG.fillStyle = g; pixG.fillRect(0, 0, PW, PH);
      lampGlow(96, 54, 26, 'rgba(255,250,220,.95)');
      pixG.fillStyle = '#d8c8a0'; pixG.beginPath(); pixG.moveTo(86, 60); pixG.lineTo(106, 60); pixG.lineTo(150, PH); pixG.lineTo(42, PH); pixG.fill();
      kid(96, 96 - Math.min(20, t * 6), '#3a4a7a', '#2a1a0c', t, { back: true });
      const nm = playerName || '나'; P('#fff', 10, 10, 92, 12); ptext(`${nm}의 이야기는 계속된다`, 56, 16, '#2a1a10', 6);
    },
  };
}

BackStage.run({
  id: 'w9', week: 9, title: 'T-GATE', titleHTML: 'T-<em>GATE</em>', tag: '출발지이자 도착지', docTitle: 'T-GATE',
  brand: 'T-GATE',
  poster: 'assets/poster.webp', posterAlt: '시계와 T-GATE 간판이 달린 커다란 문이 열리고, 배낭을 멘 사람이 햇살 속 길로 나서려 한다. 바닥에는 PAST, PRESENT, FUTURE가 적힌 나침반이 있다',
  posterClue: '이번 테마 이미지는 암호 풀이와 직접적인 관련이 있습니다.',
  intro: ['- 출발지이자 도착지 -',
    '마침내 여기까지 왔다. 교실과 술집 그리고 책상 앞에서 수없이 엎어졌던 시간들까지 전부 지나왔다.',
    '한때는 이 부끄러운 흔적들을 어떻게든 지우거나 그럴듯하게 포장하고 싶었지만 이제는 알 것 같다. 그 서툴렀던 시간들까지 모두 나를 이루는 일부였다는 것을.',
    '굳이 나 답지 않은 모습을 위해 애쓰지 않고 내가 지나온 궤적을 그대로 받아들인다. 이제 내 발로 문을 연다. 문밖에는 또다시 쉽지 않은 일상이 기다리고 있겠지만 괜찮다.',
    '이야기는 아직 끝나지 않았고 우리는 오늘도 각자의 이야기를 써나갈 테니까.',
    '\'끝까지 수고했어 이제 나가자\'',
    '(이번 테마 이미지는 암호 풀이와 직접적인 관련이 있습니다.)'],
  fonts: ['700 32px Cinzel', '700 32px Gaegu', '700 32px "Nanum Myeongjo"', '32px Bungee'],
  fontSample: "T-GATE CLASSROOM TAVERN STUDY ROOM MONITOR TIME CARD STEP BY STEP OUR STORIES GUEST BOOK EVERY FALL WAS PART OF THE STORY THE END IS NOT NEW START I won't erase it hide accept It's me I open the door with my own feet Mistakes Make You 원고 교실 술집 책상 모니터 통과 주차 0123456789 XII I II III IV V VI VII VIII IX X XI",
  sky: 0x120e0a, fog: [10, 24], exposure: 1.12,
  player: { x: 0, z: 4.0, yaw: 0, pitch: -0.02 },
  bounds: [-5.65, 5.65, -5.1, 5.15],
  locks: LOCKS, clues: CLUES, related: RELATED, captions: CAPTIONS,
  cut: {
    L2: { at: [-3.5, 1.55, -5.42], view: [-2.4, 1.7, -2.2], color: 0xffd98a },
    L3: { at: [-5.92, 1.9, 4.35], view: [-3.6, 1.7, 3.0], color: 0xffd98a },
    L4: { at: [5.92, 2.25, 3.1], view: [3.4, 1.8, 2.4], color: 0xffd98a },
    L5: { at: [2.0, 2.05, 5.42], view: [1.0, 1.7, 2.4], color: 0xffd98a },
    L6: { at: [2.05, 1.1, -4.25], view: [0.8, 1.8, -1.4], color: 0xffe9b0 },
  },
  focus: {
    L1: [[-4.0, 4.6, -3.6], [-5.0, 1.2, -4.95]], L2: [[-2.0, 4.6, -3.2], [-2.35, 0.4, -4.45]], L3: [[-4.4, 4.6, 2.9], [-5.8, 1.4, 2.9]],
    L4: [[4.2, 4.6, 3.1], [5.5, 0.9, 3.1]], L5: [[-3.6, 4.6, 3.6], [-4.2, 1.4, 5.4]], L6: [[1.6, 4.6, -2.8], [2.05, 1.0, -4.25]],
    start: [[0, 4.6, -1.6], [0, 1.6, -5.3]],
  },
  focusIntensity: 0.8,
  prologue: [
    { scene: 'corridor', text: '교실, 술집, 책상, 모니터. 수없이 엎어졌던 시간들을 전부 지나왔다.' },
    { scene: 'erase', text: '한때는 이 부끄러운 흔적들을 지우거나, 그럴듯하게 포장하고 싶었다.' },
    { scene: 'accept', text: '이제는 안다. 그 서툴렀던 시간들까지 모두 나를 이루는 일부였다는 것을.' },
    { scene: 'gate', text: '출발지이자 도착지, T-GATE. 지나온 궤적을 되짚어 자물쇠 여섯 개를 열고, 내 발로 문을 열자.' },
  ],
  epilogue: [
    { scene: 'open', text: '이름을 적자 문이 열렸다. 문밖에는 또다시 쉽지 않은 일상이 기다리고 있겠지만, 괜찮다.' },
    { scene: 'road', text: '이야기는 아직 끝나지 않았다. 우리는 오늘도 각자의 이야기를 써나갈 테니까. 끝까지 수고했어, 이제 나가자.' },
  ],
  scenes: makeScenes,
  exitCaption: 'T-GATE가 열렸다. 내 발로, 햇살 속으로 걸어 나간다.',
  finalGoal: 'T-GATE의 빗장이 풀렸습니다. 앞쪽 문으로 나가세요.',
  build() { buildRoom(); },
  animate(t, dt) { animate(t, dt); },
  onSolved(L) { if (L.id === 'L1' && pend) pend.run = true; },
});
})();
