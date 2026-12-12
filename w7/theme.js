/* SECRET CONVERSATION (7주차): 결속의 방 · 비밀 대화 창구. Theme data and room for the Back Stage engine.
   Room: x -6..6, z -5.5 (front: round sunset window, VILLA / RESORT doorways, the 창구 cabinet) .. 5.5 (back: exit door), ceiling 4.4.
   Left wall = bookshelf (GIF photo frame), armchair + album box, writing desk (poem, kite). Right wall = bookshelf, armchair + camera bag,
   photo-strip frame, desk with the translator laptop, red mailbox in the corner. Back wall = easel (drawing paper), music box cabinet, corkboard. */
(() => {
'use strict';
const api = BackStage.api;
const { THREE, scene, TAU, DIGITS, AZ, M, Bm, bx, cy, mesh, grp, collide, rng, tex, imgTex, plane, rrect, glow, glowText, buildDust,
  zl, V3, props, locks3d, tickers, padlock, keypadTex, makeInteract, exitDoor, poster, framed, tween, ease, P, ptext, kid, SKIN, PW, PH } = api;

/* ---------------------------------------------------------------- puzzle data */
const CAFE = 'https://cafe.naver.com/f-e/cafes/20028811/articles/128903?boardtype=L&referrerAllArticles=true&inCafeSearch=true&query=time%20island&art=aW50ZXJuYWwtY2FmZS1hcnRpY2xlLXJlYWQtaW5DYWZlLXNlYXJjaC1saXN0.eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJjYWZlVHlwZSI6IkNBRkVfSUQiLCJhcnRpY2xlSWQiOjEyODkwMywiaXNzdWVkQXQiOjE3OTQxOTI5NjYxNzMsImNhZmVJZCI6MjAwMjg4MTF9.uWlubHOBBYv0MhQp9WAkgLw6yNCf2tB4czEmeJP4Ins&page=3';
const ARABIC = 'تايم آيلاندو جينهينغ شي جاك نالتشا يودول غولزا';

const LOCKS = [
  { id: 'L1', no: 1, reveal: 'WU9MTw==', name: '사진 앨범 상자', type: '대문자 4자리', mech: 'dial', set: AZ, len: 4, hash: '1050au8', related: null,
    hints: ['연관 단서 없이 방 안 단서 하나로 풀립니다. 오른쪽 벽에 걸린 「네컷 사진」을 보세요.', '친구 넷이 칸마다 몸으로 알파벳 한 글자를 만들고 있습니다. 누워서 만든 원, 선 사람과 앉은 줄이 만든 꺾인 선도 글자예요. 위 칸부터 읽으세요.'] },
  { id: 'L2', no: 2, reveal: 'U05BUA==', name: '카메라 가방', type: '대문자 4자리', mech: 'dial', set: AZ, len: 4, hash: '1b9uu79', related: null,
    hints: ['연관 단서 없이 풀립니다. 뒷벽 코르크 보드의 「알파벳 순서도」를 보세요.', '키보드 왼쪽의 QWE / ASD / ZXC 아홉 키를 3×3 점으로 보고, 화살표 순서대로 선을 그어 보세요. 줄마다 알파벳 한 글자가 그려집니다.'] },
  { id: 'L3', no: 3, reveal: 'TUVNT1JZ', name: '오르골 상자', type: '대문자 6자리', mech: 'dial', set: AZ, len: 6, hash: '1r1uyme', related: null,
    hints: ['연관 단서 없이 풀립니다. 왼쪽 책장의 「깜빡이는 디지털 액자」를 한 바퀴 끝까지 지켜보세요.', '빈 화면 사이에 글자 여섯 개가 한 번씩 아주 잠깐 나타납니다. 나온 순서 그대로는 단어가 아니니, 여섯 글자를 다시 배열하세요.'] },
  { id: 'L4', no: 4, reveal: 'MjAyNTA3Mjc=', name: 'RESORT 체크인 단말기', type: '숫자 키패드', mech: 'keypad', set: DIGITS, hash: '1wps04o', related: 'island',
    hints: ['연관 단서의 낯선 글자는 오른쪽 책상 노트북의 「구글 번역기」와 짝입니다.', '아랍 문자는 아랍어가 아니라 한국어를 소리 나는 대로 적은 것입니다. 번역기 발음 표기로 읽으면 "타임 아일랜드 진행 시작 날짜, 여덟 글자"입니다. 예전에 진행했던 타임아일랜드(함께 걸린 링크 글)의 시작 날짜를 연·월·일 여덟 자리 숫자로 적으세요.'] },
  { id: 'L5', no: 5, reveal: '66eI64uI65iQ', name: '빨간 우체통', type: '한글 키패드', mech: 'text', label: '한글로 입력', hash: 'loz1u7', related: 'thread',
    hints: ['연관 단서 「흩어진 두 실」은 왼쪽 책상의 「연날리기 시」와 짝입니다.', '시에 \'실\'이라는 글자가 두 번 나옵니다. 두 \'실\'을 자로 잇듯 직선으로 연결하고, 그 선이 두 실 사이에서 지나는 글자를 위에서부터 읽으세요.'] },
  { id: 'L6', no: 6, reveal: 'TkVBUg==', name: '비밀 대화 창구', type: '대문자 4자리', mech: 'dial', set: AZ, len: 4, hash: 'rqbkjb', related: 'calli',
    hints: ['연관 단서 붓글씨는 뒤쪽 이젤의 「도화지」와 짝입니다.', '도화지 사진을 열어 크게 확대해 보세요. 아주 작은 알파벳 네 개가 숨어 있습니다. 네 글자를 다시 배열해 영어 단어를 만드세요.'] },
];

const CAPTIONS = {
  L1: ['앨범 상자가 열렸다. 넷이 몸으로 글자를 만들던 그날 사진이 끼워져 있다.', '안락의자 위 카메라 가방에 불빛이 옮겨붙었다.'],
  L2: ['카메라 가방이 열렸다. 찰칵, 그때 쓰던 필름 카메라다.', '뒤편 장식장 위 오르골 상자가 희미하게 빛난다.'],
  L3: ['오르골이 돌아가며 귀에 익은 멜로디가 흐른다.', 'RESORT 문 옆 액자에 낯선 글자가 떠올랐다.'],
  L4: ['체크인 단말기가 초록불로 바뀌었다. 섬으로 가는 표가 출력된다.', '우체통 위 벽에 쪽지 한 장이 내려앉았다.'],
  L5: ['우체통이 열리자 이름 없는 선물 쪽지들이 쏟아졌다.', '창구 옆 벽에 붓글씨 액자가 걸렸다.'],
  L6: ['창구 셔터가 올라가고, 오래 묵혀 둔 대화창에 불이 들어왔다.', '출입문 위 램프가 하나씩 초록으로 바뀐다.'],
};

const CLUES = {
  c_photo: { title: '네컷 사진', where: '오른쪽 벽 · 액자', media: [{ type: 'img', src: 'assets/photos.webp', alt: '친구 넷이 네 칸에 걸쳐 몸으로 포즈를 잡은 네컷 사진. 두 팔 벌리기, 바닥에 누워 둥글게, 선 사람과 앉은 셋, 팔로 만든 둥근 모양.' }] },
  c_keys: { title: '알파벳 순서도', where: '뒷벽 · 코르크 보드', media: [{ type: 'img', src: 'assets/keys.webp', alt: '1. E→W→A→S→D→X→Z / 2. Q→A→Z→S→E→D→C / 3. Z→S→E→D→S→D→C / 4. Q→W→E→D→S→A→Z→A→Q' }] },
  c_gif: { title: '깜빡이는 디지털 액자', where: '왼쪽 책장', media: [{ type: 'img', src: 'assets/blink.gif', alt: '하얀 화면에 무언가가 아주 잠깐씩 깜빡이는 움직이는 그림', caption: '움직이는 그림(GIF)이에요. 한 바퀴는 약 4초입니다.' }] },
  c_poem: { title: '연날리기 시', where: '왼쪽 책상', media: [{ type: 'img', src: 'assets/poem.webp', alt: '연날리기에 관한 시. 줄마다 들여쓰기가 계단처럼 오른쪽 아래로 내려간다.' }] },
  c_translate: { title: '구글 번역기', where: '오른쪽 책상 · 노트북', media: [
    { type: 'link', href: 'https://translate.google.com/', label: 'translate.google.com', title: '노트북에 열려 있던 링크', note: '새 탭에서 열립니다.' }] },
  c_paper: { title: '도화지', where: '뒤쪽 · 이젤', media: [{ type: 'img', src: 'assets/paper.webp', alt: '거의 아무것도 없는 하얀 도화지', caption: '사진을 누르면 크게 볼 수 있어요.' }] },
  c_notice: { title: '환영 쪽지', where: '가운데 둥근 탁자', media: [{ type: 'text', html: '<div class="welcome"><p>비밀 대화 창구에 온 걸 환영해.</p><p>여기 흩어진 단서만으로 풀 수 있는 암호가 <b>3개</b> 있어. 틀렸다면, 다른 자물쇠에도 넣어 봐.</p></div>' }] },
};

const RELATED = {
  island: { title: '낯선 글자', media: [
    { type: 'text', html: `<p class="qq">??</p><p class="arabic" dir="rtl" lang="ar">${ARABIC}</p>` },
    { type: 'link', href: CAFE, label: 'LINK', title: '함께 걸려 있던 링크', note: '네이버 카페 글이라 로그인해야 보일 수 있어요.',
      fallback: '글 제목: 「Psygenie Game Series 1: TIME ISLAND 모집 시작 및 간단 소개」. 첨부된 소개 PDF에 적힌 진행 날짜: 2025.07.27.(일)' }] },
  thread: { title: '흩어진 두 실', media: [{ type: 'img', src: 'assets/thread.webp', alt: '흩어진 두 실을 하나의 직선으로 이어보라.' }] },
  calli: { title: '붓글씨 액자', media: [{ type: 'img', src: 'assets/calli.webp', alt: '붓글씨: 자세히 보아야 예쁘다 / 크게 보아야 사랑스럽다' }] },
};

/* ---------------------------------------------------------------- textures */
const HH = 4.4;
function drawStone(g, w, h) {
  const r = rng(7);
  g.fillStyle = '#3a2c22'; g.fillRect(0, 0, w, h);
  const rows = 9, rh = h / rows;
  for (let j = 0; j < rows; j++) {
    let x = -(j % 2) * 60 - r() * 30;
    while (x < w) { const bw = 90 + r() * 90, v = 52 + r() * 22; g.fillStyle = `rgb(${v + 14},${v},${v - 12})`; g.fillRect(x + 3, j * rh + 3, bw - 6, rh - 6);
      g.fillStyle = 'rgba(255,220,170,.05)'; g.fillRect(x + 3, j * rh + 3, bw - 6, 4); x += bw; }
  }
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(20,12,6,${r() * 0.16})`; g.fillRect(r() * w, r() * h, 2 + r() * 26, 1 + r() * 8); }
}
function drawFloor(g, w, h) {
  const r = rng(11), n = 6, s = w / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const v = 60 + r() * 26; g.fillStyle = `rgb(${v + 22},${v + 10},${v - 4})`; g.fillRect(i * s + 3, j * s + 3, s - 6, s - 6);
    for (let k = 0; k < 10; k++) { g.fillStyle = `rgba(30,18,8,${r() * 0.14})`; g.fillRect(i * s + r() * s, j * s + r() * s, 4 + r() * 40, 2 + r() * 6); }
  }
}
function drawWood(g, w, h, base = '#4a2e1a') {
  const r = rng(19); g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(20,10,4,${0.08 + r() * 0.12})`; g.lineWidth = 1 + r() * 2; const y = r() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 20, w * 0.6, y + (r() - 0.5) * 20, w, y + (r() - 0.5) * 10); g.stroke(); }
}
function signTex(text, w = 1024, h = 128, size = 72) {
  return tex(w, h, (g) => {
    drawWood(g, w, h, '#3a2414');
    g.strokeStyle = '#b8893f'; g.lineWidth = 6; rrect(g, 8, 8, w - 16, h - 16, 14); g.stroke();
    glowText(g, text, w / 2, h / 2 + 4, `700 ${size}px Cinzel, serif`, '#f2cf86', 10);
  });
}
function drawWindow(g, w, h) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5a7ab0'); gr.addColorStop(0.45, '#f2b46a'); gr.addColorStop(0.62, '#ffcf86'); gr.addColorStop(0.63, '#7a5a5a'); gr.addColorStop(1, '#2a3048');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const sun = g.createRadialGradient(w / 2, h * 0.6, 4, w / 2, h * 0.6, 160); sun.addColorStop(0, 'rgba(255,250,220,1)'); sun.addColorStop(0.2, 'rgba(255,220,140,.8)'); sun.addColorStop(1, 'rgba(255,180,90,0)');
  g.fillStyle = sun; g.fillRect(0, 0, w, h);
  g.fillStyle = '#3a2a3a'; g.beginPath(); g.moveTo(0, h * 0.64); g.quadraticCurveTo(w * 0.2, h * 0.55, w * 0.38, h * 0.63); g.lineTo(0, h * 0.66); g.fill();
  g.beginPath(); g.moveTo(w, h * 0.63); g.quadraticCurveTo(w * 0.8, h * 0.56, w * 0.62, h * 0.63); g.lineTo(w, h * 0.66); g.fill();
  const r = rng(3); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,220,150,${0.1 + r() * 0.3})`; g.fillRect(w / 2 - 120 + r() * 240, h * 0.66 + r() * h * 0.3, 10 + r() * 40, 2); }
  for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(255,230,200,.35)'; const x = r() * w, y = h * 0.1 + r() * h * 0.25; g.beginPath(); g.ellipse(x, y, 60 + r() * 50, 10 + r() * 8, 0, 0, TAU); g.fill(); }
  /* plants silhouettes at the bottom */
  g.fillStyle = '#1a2418'; for (let i = 0; i < 14; i++) { const x = i * w / 13; g.beginPath(); g.ellipse(x, h, 40 + r() * 30, 40 + r() * 50, 0, 0, TAU); g.fill(); }
  /* mullions: a ring and spokes, like the poster's round window */
  g.strokeStyle = '#2a1a10'; g.lineWidth = 10;
  g.beginPath(); g.arc(w / 2, h / 2, w * 0.3, 0, TAU); g.stroke();
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * w * 0.3, h / 2 + Math.sin(a) * w * 0.3); g.lineTo(w / 2 + Math.cos(a) * w * 0.5, h / 2 + Math.sin(a) * w * 0.5); g.stroke(); }
}
function drawClock(g, w) {
  const c = w / 2;
  g.fillStyle = '#2a1a10'; g.beginPath(); g.arc(c, c, c, 0, TAU); g.fill();
  g.fillStyle = '#f4ead2'; g.beginPath(); g.arc(c, c, c - 14, 0, TAU); g.fill();
  g.fillStyle = '#2a1a10'; g.font = '700 24px Cinzel, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const RN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  RN.forEach((s, i) => { const a = i / 12 * TAU; g.fillText(s, c + Math.sin(a) * (c - 40), c - Math.cos(a) * (c - 40)); });
  const hand = (a, len, wd) => { g.strokeStyle = '#1a100a'; g.lineWidth = wd; g.lineCap = 'round'; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.sin(a) * len, c - Math.cos(a) * len); g.stroke(); };
  hand(11 / 12 * TAU + 0.05, 52, 8); hand(0.5, 84, 5);
}
function drawRug(g, w, h) {
  const c = w / 2;
  g.clearRect(0, 0, w, h);
  g.fillStyle = '#1c2630'; g.beginPath(); g.arc(c, c, c - 2, 0, TAU); g.fill();
  g.strokeStyle = '#b8893f'; g.lineWidth = 6; for (const rr of [c - 10, c - 120, c - 140]) { g.beginPath(); g.arc(c, c, rr, 0, TAU); g.stroke(); }
  /* ring text: the top arc and the bottom arc both read upright for someone standing at the bottom edge */
  const ring = (text, span, rad, top) => {
    g.save(); g.translate(c, c); g.font = '700 56px Cinzel, serif'; g.fillStyle = '#e2c27a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const chars = [...text], n = chars.length;
    chars.forEach((ch, i) => {
      const th = top ? -Math.PI / 2 - span / 2 + span * (i + 0.5) / n : Math.PI / 2 + span / 2 - span * (i + 0.5) / n;
      g.save(); g.translate(Math.cos(th) * rad, Math.sin(th) * rad); g.rotate(top ? th + Math.PI / 2 : th - Math.PI / 2); g.fillText(ch, 0, 0); g.restore();
    });
    g.restore();
  };
  ring('WE ARE STILL WRITING', 2.5, c - 66, true);
  ring('OUR OWN STORIES', 2.0, c - 66, false);
  /* compass rose */
  g.save(); g.translate(c, c);
  const star = (n, R, r0, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU - Math.PI / 2, rr = i % 2 ? r0 : R; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); };
  g.rotate(Math.PI / 8); star(8, 260, 60, '#6e5530'); g.rotate(-Math.PI / 8); star(4, 360, 70, '#c9a256');
  g.fillStyle = '#e8d29a'; g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.fill();
  g.fillStyle = '#c9a256'; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; g.beginPath(); g.arc(Math.cos(a) * (c - 130), Math.sin(a) * (c - 130), 6, 0, TAU); g.fill(); }
  g.restore();
}
function drawBooks(seed) {
  return tex(512, 128, (g, w, h) => {
    const r = rng(seed); g.fillStyle = '#1a100a'; g.fillRect(0, 0, w, h);
    let x = 4;
    const cols = ['#6a2a1e', '#2a3a5a', '#3a5a3a', '#7a5a2a', '#4a2a3a', '#8a6a3a', '#2a2a2a', '#5a3a1e', '#9a7a4a'];
    while (x < w - 10) {
      const bw = 12 + r() * 20, bh = h * (0.62 + r() * 0.36), col = cols[(r() * cols.length) | 0];
      if (r() < 0.07) { x += 18; continue; }
      g.fillStyle = col; g.fillRect(x, h - bh, bw - 2, bh);
      g.fillStyle = 'rgba(230,190,110,.55)'; g.fillRect(x + 2, h - bh + 10, bw - 6, 3); g.fillRect(x + 2, h - 18, bw - 6, 3);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + bw - 4, h - bh, 2, bh);
      x += bw;
    }
  });
}
function noteTex(text, color = '#f6e27a', w = 128, h = 128) {
  return tex(w, h, (g) => { g.fillStyle = color; g.fillRect(0, 0, w, h); g.fillStyle = '#3a2a10'; g.font = '700 30px Gaegu, cursive'; g.textAlign = 'center'; g.textBaseline = 'middle'; text.split('\n').forEach((s, i, a) => g.fillText(s, w / 2, h / 2 + (i - (a.length - 1) / 2) * 34)); });
}
function doorwayTex(kind) {
  return tex(512, 900, (g, w, h) => {
    const villa = kind === 'villa';
    g.fillStyle = villa ? '#6a4a2a' : '#5a4632'; g.fillRect(0, 0, w, h);
    /* back wall + floor in perspective */
    g.fillStyle = villa ? '#c89a5a' : '#d8b88a'; g.fillRect(90, 120, w - 180, h * 0.58);
    g.fillStyle = villa ? '#7a5634' : '#8a7458'; g.beginPath(); g.moveTo(0, h); g.lineTo(90, 120 + h * 0.58); g.lineTo(w - 90, 120 + h * 0.58); g.lineTo(w, h); g.fill();
    g.strokeStyle = 'rgba(40,24,10,.35)'; g.lineWidth = 3; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(i * w / 6, h); g.lineTo(90 + i * (w - 180) / 6, 120 + h * 0.58); g.stroke(); }
    if (villa) {
      g.fillStyle = '#4a2a1a'; g.fillRect(160, 470, 190, 130); g.fillRect(140, 420, 40, 180); g.fillRect(330, 420, 40, 180); /* armchair */
      g.fillStyle = '#3a2a1e'; for (let i = 0; i < 3; i++) { g.fillRect(130 + i * 90, 170, 70, 90); g.fillStyle = '#d8c090'; g.fillRect(136 + i * 90, 176, 58, 78); g.fillStyle = '#3a2a1e'; } /* frames */
      const lg = g.createRadialGradient(400, 380, 4, 400, 380, 120); lg.addColorStop(0, 'rgba(255,230,160,.95)'); lg.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = lg; g.fillRect(250, 240, 300, 300);
      g.fillStyle = '#f6d08a'; g.beginPath(); g.moveTo(370, 360); g.lineTo(430, 360); g.lineTo(418, 395); g.lineTo(382, 395); g.fill(); g.fillStyle = '#2a1a10'; g.fillRect(397, 395, 6, 120);
    } else {
      const sea = g.createLinearGradient(0, 140, 0, 520); sea.addColorStop(0, '#f0a868'); sea.addColorStop(0.5, '#ffd79a'); sea.addColorStop(0.52, '#3a7a9a'); sea.addColorStop(1, '#1a4a6a');
      g.fillStyle = sea; g.fillRect(120, 150, w - 240, 370); g.strokeStyle = '#3a2a1e'; g.lineWidth = 10; g.strokeRect(120, 150, w - 240, 370); g.beginPath(); g.moveTo(w / 2, 150); g.lineTo(w / 2, 520); g.stroke();
      g.fillStyle = '#2a2a1a'; g.fillRect(150, 300, 8, 220); g.beginPath(); g.ellipse(154, 300, 60, 18, -0.3, 0, TAU); g.fill(); g.beginPath(); g.ellipse(154, 300, 60, 18, 0.4, 0, TAU); g.fill();
      for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(255,226,150,.95)'; g.beginPath(); g.arc(100 + i * 28, 110 + Math.sin(i * 0.8) * 14, 6, 0, TAU); g.fill(); }
      g.fillStyle = '#5a3a24'; g.beginPath(); g.ellipse(w / 2, 640, 70, 18, 0, 0, TAU); g.fill(); g.fillRect(w / 2 - 6, 640, 12, 80);
    }
    const vg = g.createRadialGradient(w / 2, h / 2, 100, w / 2, h / 2, 600); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = vg; g.fillRect(0, 0, w, h);
  });
}
function laptopTex() {
  return tex(512, 320, (g, w, h) => {
    g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e1e5ea'; g.fillRect(0, 0, w, 36); g.fillStyle = '#ffffff'; rrect(g, 60, 8, w - 120, 20, 10); g.fill();
    g.fillStyle = '#5a6470'; g.font = '500 13px "IBM Plex Mono", monospace'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('translate.google.com', 74, 18);
    g.fillStyle = '#3a4450'; g.font = '600 20px "IBM Plex Sans KR", sans-serif'; g.fillText('번역', 24, 62);
    g.font = '500 14px "IBM Plex Sans KR", sans-serif'; g.fillStyle = '#2a6ad8'; g.fillText('언어 감지', 30, 98); g.fillText('한국어', w / 2 + 16, 98);
    g.fillStyle = '#9aa4b0'; g.fillText('⇄', w / 2 - 12, 98);
    g.strokeStyle = '#cfd6de'; g.lineWidth = 2; rrect(g, 20, 114, w / 2 - 30, h - 140, 8); g.stroke(); g.fillStyle = '#eef1f4'; rrect(g, w / 2 + 10, 114, w / 2 - 30, h - 140, 8); g.fill();
    g.fillStyle = '#8a949e'; g.font = '400 14px "IBM Plex Sans KR", sans-serif'; g.fillText('텍스트 입력', 34, 140);
    g.fillStyle = '#2a6ad8'; g.fillRect(34, 150, 2, 18);
  });
}
function calendarTex() {
  return tex(256, 256, (g, w, h) => {
    g.fillStyle = '#f4ead6'; g.fillRect(0, 0, w, h); g.fillStyle = '#b8402a'; g.fillRect(0, 0, w, 60);
    g.fillStyle = '#fff'; g.font = '700 34px Cinzel, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('D-DAY', w / 2, 32);
    g.fillStyle = '#3a2416'; g.font = '700 58px Cinzel, serif'; g.fillText('TODAY', w / 2, 150);
    g.strokeStyle = '#3a2416'; g.lineWidth = 3; g.beginPath(); g.moveTo(40, 200); g.lineTo(w - 40, 200); g.stroke();
  });
}
function bookTex() {
  return tex(768, 480, (g, w, h) => {
    g.fillStyle = '#efe3c4'; g.fillRect(0, 0, w, h);
    const sh = g.createLinearGradient(w / 2 - 40, 0, w / 2 + 40, 0); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(0.5, 'rgba(60,40,20,.35)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(w / 2 - 40, 0, 80, h);
    g.fillStyle = '#2a1c10'; g.font = 'italic 600 44px Cinzel, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('The end is', w * 0.25, h * 0.42); g.fillText('not the end,', w * 0.25, h * 0.58);
    g.fillText('but a', w * 0.75, h * 0.42); g.fillText('new start.', w * 0.75, h * 0.58);
  });
}
function welcomeTex() {
  return tex(256, 192, (g, w, h) => { g.fillStyle = '#f2e6cc'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a2416'; g.font = '700 26px Gaegu, cursive'; g.textAlign = 'center'; g.fillText('환영해!', w / 2, 52); g.font = '700 20px Gaegu, cursive'; g.fillText('단서만으로 풀리는', w / 2, 100); g.fillText('암호가 3개', w / 2, 132); g.fillStyle = 'rgba(138,58,20,.6)'; g.fillRect(60, 150, 136, 3); });
}
function leafTex() {
  return tex(256, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h); const r = rng(29);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgb(${40 + r() * 30},${80 + r() * 50},${30 + r() * 20})`; const x = r() * w, y = r() * h * (0.3 + 0.7 * (x / w > 0.5 ? 1 : 0.6)); g.save(); g.translate(x, y); g.rotate(r() * TAU); g.beginPath(); g.ellipse(0, 0, 9, 5, 0, 0, TAU); g.fill(); g.restore(); }
  });
}
function kiteTex() {
  return tex(256, 320, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.beginPath(); g.moveTo(w / 2, 6); g.lineTo(w - 10, h * 0.42); g.lineTo(w / 2, h - 6); g.lineTo(10, h * 0.42); g.closePath();
    g.save(); g.clip();
    g.fillStyle = '#d84a3a'; g.fillRect(0, 0, w / 2, h * 0.42); g.fillStyle = '#f2c84a'; g.fillRect(w / 2, 0, w / 2, h * 0.42);
    g.fillStyle = '#3a7ab8'; g.fillRect(0, h * 0.42, w / 2, h); g.fillStyle = '#f4f0e4'; g.fillRect(w / 2, h * 0.42, w / 2, h);
    g.restore();
    g.strokeStyle = '#3a2416'; g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2, 6); g.lineTo(w / 2, h - 6); g.moveTo(10, h * 0.42); g.lineTo(w - 10, h * 0.42); g.stroke();
  });
}

/* ---------------------------------------------------------------- furniture helpers */
const leather = () => M(0x5a3420, { roughness: 0.55 });
function armchair(x, z, ry) {
  const g = grp(x, 0, z, ry), m = leather();
  mesh(bx(0.95, 0.42, 0.85), m, 0, 0.21, 0, g);
  mesh(bx(0.8, 0.14, 0.72), M(0x6a3e26, { roughness: 0.5 }), 0, 0.49, 0.04, g);
  mesh(bx(0.95, 0.75, 0.2), m, 0, 0.78, -0.33, g);
  for (const s of [-1, 1]) mesh(bx(0.16, 0.32, 0.8), m, s * 0.42, 0.56, 0.02, g);
  for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(0.018, 8, 6), M(0x2a160c), -0.3 + (i % 3) * 0.3, 0.7 + Math.floor(i / 3) * 0.25, -0.225, g);
  collide(x, z, 0.95, 0.95);
  return g;
}
function sideTable(x, z) {
  const g = grp(x, 0, z, 0), wood = M(0x4a2c18, { roughness: 0.6 });
  mesh(cy(0.32, 0.32, 0.04, 28), wood, 0, 0.62, 0, g);
  mesh(cy(0.05, 0.06, 0.6, 12), wood, 0, 0.31, 0, g);
  mesh(cy(0.2, 0.24, 0.04, 20), wood, 0, 0.02, 0, g);
  collide(x, z, 0.62, 0.62);
  return g;
}
function lamp(parent, x, y, z, intensity = 0.9) {
  mesh(cy(0.08, 0.1, 0.04, 16), M(0x6a4a24, { metalness: 0.6, roughness: 0.4 }), x, y + 0.02, z, parent);
  mesh(cy(0.015, 0.015, 0.4, 8), M(0x6a4a24, { metalness: 0.6, roughness: 0.4 }), x, y + 0.22, z, parent);
  mesh(cy(0.1, 0.18, 0.2, 20, true), M(0xf2d29a, { side: THREE.DoubleSide, emissive: 0xc88a3a, emissiveIntensity: 0.9, roughness: 0.9 }), x, y + 0.48, z, parent);
  if (!intensity) return null;
  const l = new THREE.PointLight(0xffb866, intensity, 5.5, 1.2); l.position.set(x, y + 0.42, z); parent.add(l); zl(1, l);
  return l;
}
function bookshelf(x, z, ry, len, seed) {
  const g = grp(x, 0, z, ry), wood = M(0x3a2212, { roughness: 0.7 });
  const H = 3.0, D = 0.42;
  mesh(bx(len, H, 0.04), wood, 0, H / 2, -D / 2, g);
  for (const s of [-1, 1]) mesh(bx(0.06, H, D), wood, s * len / 2, H / 2, 0, g);
  const shelves = 6;
  for (let i = 0; i <= shelves; i++) mesh(bx(len, 0.04, D), wood, 0, 0.06 + i * (H - 0.1) / shelves, 0, g);
  for (let i = 0; i < shelves; i++) {
    const y0 = 0.08 + i * (H - 0.1) / shelves, sh = (H - 0.1) / shelves - 0.05;
    const p = plane(drawBooks(seed + i), len - 0.1, sh * 0.92, true, { roughness: 0.8 }); p.position.set(0, y0 + sh * 0.46, 0.02); g.add(p);
  }
  return g;
}
function figurines(parent, y) {
  const n = 10, R = 0.3, mat = M(0xd8b07a, { roughness: 0.6 });
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, x = Math.cos(a) * R, z = Math.sin(a) * R;
    mesh(cy(0.035, 0.045, 0.13, 10), mat, x, y + 0.065, z, parent);
    mesh(new THREE.SphereGeometry(0.032, 12, 10), mat, x, y + 0.165, z, parent);
  }
  const arms = mesh(new THREE.TorusGeometry(R, 0.009, 6, 60), mat, 0, y + 0.11, 0, parent); arms.rotation.x = Math.PI / 2;
  const orb = mesh(new THREE.SphereGeometry(0.1, 24, 18), new THREE.MeshBasicMaterial({ color: 0xffe0a0, toneMapped: false }), 0, y + 0.14, 0, parent);
  const l = new THREE.PointLight(0xffc878, 1.0, 4.5, 1.3); l.position.set(0, y + 0.3, 0); parent.add(l); zl(1, l);
  glow(1, 0xffc070, 0.9, 0.9, 0, y + 0.15, 0, 0, 0.55, parent);
  tickers.push(t => { const k = 0.9 + Math.sin(t * 1.7) * 0.1; orb.scale.setScalar(k); l.intensity = 0.85 + Math.sin(t * 1.7) * 0.15; });
}

/* ---------------------------------------------------------------- room */
function buildRoom() {
  scene.add(new THREE.HemisphereLight(0xffd8a8, 0x1a1008, 0.16));
  scene.add(new THREE.AmbientLight(0xffe6c8, 0.05));
  const pl = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.2); l.position.set(x, y, z); scene.add(l); return zl(1, l); };
  pl(0xffa860, 0.9, 7, 0, 2.4, -4.4);     /* sunset through the round window */
  pl(0xffc890, 0.35, 9, 0, 3.6, 0.5);     /* soft ceiling fill */
  pl(0xffc890, 0.45, 8, 0, 3.4, 4.2);

  mesh(new THREE.PlaneGeometry(12, 11), M(0xffffff, { map: tex(1024, 1024, drawFloor, [3, 3]), roughness: 0.85 }), 0, 0, 0).rotation.x = -Math.PI / 2;
  const wall = (w, x, z, ry, rep) => { const t = tex(1024, 512, drawStone); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, 1.2); const m = mesh(new THREE.PlaneGeometry(w, HH), M(0xffffff, { map: t, roughness: 0.95 }), x, HH / 2, z); m.rotation.y = ry; return m; };
  wall(12, 0, -5.5, 0, 3); wall(12, 0, 5.5, Math.PI, 3); wall(11, -6, 0, Math.PI / 2, 3); wall(11, 6, 0, -Math.PI / 2, 3);
  mesh(new THREE.PlaneGeometry(12, 11), M(0x24160c, { roughness: 1 }), 0, HH, 0).rotation.x = Math.PI / 2;
  const beam = M(0x2e1a0c, { roughness: 0.8 });
  for (const z of [-3.5, -0.5, 2.5]) mesh(bx(12, 0.22, 0.26), beam, 0, HH - 0.11, z);
  /* skirting */
  for (const [w, x, z, ry] of [[12, 0, -5.48, 0], [12, 0, 5.48, 0], [11, -5.98, 0, Math.PI / 2], [11, 5.98, 0, Math.PI / 2]]) mesh(bx(w, 0.16, 0.04), beam, x, 0.08, z).rotation.y = ry;

  buildFront();
  buildLeft();
  buildRight();
  buildBack();
  buildCenter();
  buildDust(0xffd9a0, 260, 11, 10);
}

function buildFront() {
  const Z = -5.5, wood = M(0x3a2212, { roughness: 0.6 }), gold = M(0xb8893f, { metalness: 0.7, roughness: 0.35 });
  /* the arch: two pillars, a beam and the SECRET CONVERSATION sign */
  for (const s of [-1, 1]) { mesh(bx(0.3, 3.7, 0.3), wood, s * 2.6, 1.85, Z + 0.15); mesh(bx(0.36, 0.12, 0.36), gold, s * 2.6, 3.72, Z + 0.15); }
  mesh(bx(5.5, 0.22, 0.32), wood, 0, 3.62, Z + 0.16);
  { const s = plane(signTex('SECRET CONVERSATION', 1536, 160, 86), 4.3, 0.45, true, { emissive: 0x2a1406, roughness: 0.6 }); s.position.set(0, 4.0, Z + 0.06); scene.add(s); }
  /* round window with sunset and a clock */
  { const w = mesh(new THREE.CircleGeometry(1.05, 64), Bm(0xffffff, { map: tex(1024, 1024, drawWindow) }), 0, 2.3, Z + 0.02);
    void w;
    const ring = mesh(new THREE.TorusGeometry(1.08, 0.07, 12, 64), wood, 0, 2.3, Z + 0.05); void ring;
    mesh(new THREE.TorusGeometry(1.14, 0.025, 8, 64), gold, 0, 2.3, Z + 0.09);
    glow(1, 0xffa860, 3.0, 3.0, 0, 2.3, Z + 0.1, 0, 0.3);
    const ct = tex(256, 256, (g, w2) => drawClock(g, w2));
    mesh(new THREE.CircleGeometry(0.26, 40), Bm(0xffffff, { map: ct }), 0, 2.95, Z + 0.12);
    mesh(new THREE.TorusGeometry(0.27, 0.025, 8, 40), gold, 0, 2.95, Z + 0.12); }
  /* VILLA and RESORT doorways (lit rooms beyond) */
  for (const [x, kind, label] of [[-3.55, 'villa', 'VILLA'], [3.55, 'resort', 'RESORT']]) {
    const g = grp(x, 0, Z, 0);
    const p = plane(doorwayTex(kind), 1.3, 2.4, false); p.position.set(0, 1.2, 0.015); g.add(p);
    for (const s of [-1, 1]) mesh(bx(0.14, 2.6, 0.18), wood, s * 0.72, 1.3, 0.09, g);
    mesh(bx(1.6, 0.16, 0.2), wood, 0, 2.62, 0.1, g);
    const sg = plane(signTex(label, 512, 128, 70), 1.2, 0.3, true, { emissive: 0x2a1406 }); sg.position.set(0, 3.0, 0.03); g.add(sg);
    glow(1, 0xffc070, 1.8, 2.6, 0, 1.25, 0.05, 0, 0.18, g);
    const l = new THREE.PointLight(0xffc070, 0.45, 3.5, 1.4); l.position.set(0, 1.6, 0.6); g.add(l); zl(1, l);
    /* wall sconces */
    const sx = kind === 'villa' ? -1.2 : 1.2;
    mesh(bx(0.1, 0.18, 0.08), gold, sx, 2.25, 0.05, g);
    mesh(cy(0.06, 0.09, 0.16, 12, true), M(0xf2d29a, { side: THREE.DoubleSide, emissive: 0xd89a4a, emissiveIntensity: 1 }), sx, 2.42, 0.12, g);
    glow(1, 0xffb866, 0.7, 0.7, sx, 2.45, 0.16, 0, 0.45, g);
    /* ivy over the doorway */
    const iv = plane(leafTex(), 1.8, 0.7, true, { transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }); iv.position.set(0, 3.55, 0.08); g.add(iv);
  }
  /* RESORT check-in terminal: keypad on the wall, right of the doorway — L4 */
  { const g = grp(4.85, 0, Z + 0.04, 0);
    mesh(bx(0.34, 0.5, 0.06), M(0x2a2420, { roughness: 0.4, metalness: 0.3 }), 0, 1.35, 0, g);
    const lab = plane(tex(256, 64, (c, w, h) => { c.fillStyle = '#2a2420'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2cf86'; c.font = '700 30px Cinzel, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('CHECK-IN', w / 2, h / 2 + 2); }), 0.3, 0.075, true); lab.position.set(0, 1.65, 0.032); g.add(lab);
    const kp = plane(keypadTex(false), 0.26, 0.325, true, { roughness: 0.5 }); kp.position.set(0, 1.32, 0.032); g.add(kp);
    locks3d.L4 = { keypad: kp };
    makeInteract(g, 'lock', 'L4', 'RESORT 체크인 단말기', 1.85); }
  /* L4 related clue: a frame between the window and RESORT */
  { const t = tex(640, 420, (c, w, h) => { c.fillStyle = '#f4ead6'; c.fillRect(0, 0, w, h); c.fillStyle = '#6b4a1e'; c.font = '600 40px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('? ?', w / 2, 70);
      c.fillStyle = '#2a1c10'; c.direction = 'rtl'; c.font = '600 34px "Geeza Pro", "Noto Naskh Arabic", Arial, sans-serif'; c.fillText('تايم آيلاندو جينهينغ شي', w / 2, 180); c.fillText('جاك نالتشا يودول غولزا', w / 2, 250);
      c.direction = 'ltr'; c.fillStyle = '#2a6ad8'; c.font = '600 30px "IBM Plex Mono", monospace'; c.fillText('LINK', w / 2, 340); c.fillRect(w / 2 - 40, 360, 80, 3); });
    const fr = framed(scene, t, 0.8, 0.53, 1.95, 1.55, Z + 0.04, 0, 0x3a2212, 0.04); fr.visible = false;
    props.L4 = { kind: 'fade', m: fr, drop: 0.25 }; }
  /* L6 related clue: calligraphy frame between VILLA and the window */
  { const fr = framed(scene, imgTex('assets/calli.webp'), 0.84, 0.56, -1.95, 1.55, Z + 0.04, 0, 0x2a160c, 0.04); fr.visible = false;
    props.L6 = { kind: 'fade', m: fr, drop: 0.25 }; }
  /* 비밀 대화 창구: a wooden counter with a shutter and an old telephone — L6 */
  { const g = grp(0, 0, Z + 0.28, 0);
    mesh(bx(1.6, 0.9, 0.52), M(0x4a2a16, { roughness: 0.55 }), 0, 0.45, 0, g);
    mesh(bx(1.7, 0.05, 0.6), M(0x2e1a0c, { roughness: 0.45 }), 0, 0.925, 0.02, g);
    mesh(bx(0.86, 0.5, 0.04), gold, 0, 0.47, 0.27, g);
    const sh = plane(tex(256, 160, (c, w, h) => { c.fillStyle = '#6a5a48'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 12) { c.fillStyle = 'rgba(20,12,6,.45)'; c.fillRect(0, y, w, 3); c.fillStyle = 'rgba(255,240,210,.12)'; c.fillRect(0, y + 3, w, 2); } }), 0.78, 0.42, true, { metalness: 0.4, roughness: 0.5 });
    sh.position.set(0, 0.47, 0.295); g.add(sh);
    const plate = plane(tex(512, 96, (c, w, h) => { c.fillStyle = '#2a160c'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2cf86'; c.font = '600 46px "IBM Plex Sans KR", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('비밀 대화 창구', w / 2, h / 2 + 2); }), 0.62, 0.115, true, { emissive: 0x1a0c04 });
    plate.position.set(0, 0.8, 0.265); g.add(plate);
    locks3d.L6 = padlock(g, 0, 0.3, 0.33, 0.9);
    /* rotary telephone on top */
    const ph = grp(-0.45, 0.95, 0.02, 0.3, g);
    mesh(bx(0.26, 0.1, 0.22), M(0x1a1a1a, { roughness: 0.35 }), 0, 0.05, 0, ph);
    mesh(cy(0.07, 0.07, 0.01, 20), M(0xe8e0cc), 0, 0.105, 0.02, ph);
    const hs = mesh(bx(0.3, 0.05, 0.06), M(0x1a1a1a, { roughness: 0.35 }), 0, 0.14, -0.04, ph); void hs;
    /* brass bell */
    mesh(cy(0.06, 0.07, 0.015, 16), gold, 0.5, 0.96, 0.05, g);
    mesh(new THREE.SphereGeometry(0.05, 14, 8, 0, TAU, 0, Math.PI / 2), gold, 0.5, 0.965, 0.05, g);
    makeInteract(g, 'lock', 'L6', '비밀 대화 창구', 1.5);
    collide(0, Z + 0.28, 1.75, 0.65); }
}

let gifTex = null, gifPlane = null;
function buildLeft() {
  const X = -6;
  /* bookshelf with the blinking digital photo frame — c_gif */
  const sh = bookshelf(X + 0.24, -3.5, Math.PI / 2, 2.4, 40); void sh;
  collide(X + 0.24, -3.5, 0.5, 2.45);
  { const g = grp(X + 0.42, 1.73, -3.5, Math.PI / 2);
    mesh(bx(0.5, 0.34, 0.04), M(0x1a1410, { roughness: 0.4 }), 0, 0, 0, g);
    const white = plane(tex(64, 64, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); }), 0.44, 0.25); white.position.set(0, 0, 0.022); g.add(white);
    gifTex = imgTex('assets/blink-frames.png'); gifTex.repeat.set(1 / 6, 1);
    gifPlane = plane(gifTex, 0.44, 0.25, false, { transparent: true }); gifPlane.position.set(0, 0, 0.024); gifPlane.visible = false; g.add(gifPlane);
    mesh(bx(0.06, 0.2, 0.06), M(0x1a1410), 0, -0.2, -0.06, g).rotation.x = 0.4;
    makeInteract(g, 'clue', 'c_gif', CLUES.c_gif.title, 0.4); }
  /* armchair, side table with lamp and the album box — L1 */
  armchair(-3.1, -1.1, Math.PI / 2 - 0.35);
  { const g = sideTable(-4.35, -1.75);
    lamp(g, -0.12, 0.64, -0.12, 0.8);
    const box = grp(0.08, 0.64, 0.06, Math.PI / 2 - 0.3, g);
    mesh(bx(0.42, 0.14, 0.32), M(0x6a1e18, { roughness: 0.5 }), 0, 0.07, 0, box);
    mesh(bx(0.44, 0.03, 0.34), M(0x4a140f, { roughness: 0.5 }), 0, 0.15, 0, box);
    for (const s of [-1, 1]) mesh(bx(0.04, 0.16, 0.345), M(0xb8893f, { metalness: 0.7, roughness: 0.35 }), s * 0.15, 0.08, 0, box);
    const lbl = plane(tex(256, 64, (c, w, h) => { c.fillStyle = '#e8d8b0'; c.fillRect(0, 0, w, h); c.fillStyle = '#4a140f'; c.font = '700 34px Cinzel, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ALBUM', w / 2, h / 2 + 2); }), 0.16, 0.04, true); lbl.position.set(0, 0.08, 0.162); box.add(lbl);
    locks3d.L1 = padlock(box, 0, 0.05, 0.2, 0.55);
    makeInteract(g, 'lock', 'L1', '사진 앨범 상자', 1.25); }
  /* writing desk with the poem, a kite above — c_poem */
  { const g = grp(X + 0.42, 0, 1.6, Math.PI / 2), wood = M(0x4a2c18, { roughness: 0.6 });
    mesh(bx(1.6, 0.05, 0.7), wood, 0, 0.76, 0, g);
    for (const [lx, lz] of [[-0.74, -0.3], [0.74, -0.3], [-0.74, 0.3], [0.74, 0.3]]) mesh(bx(0.05, 0.76, 0.05), wood, lx, 0.38, lz, g);
    mesh(bx(0.5, 0.16, 0.6), wood, 0.5, 0.65, 0, g);
    const p = plane(imgTex('assets/poem.webp'), 0.56, 0.315, true, { roughness: 0.9 }); p.rotation.x = -Math.PI / 2; p.rotation.z = 0.06; p.position.set(-0.1, 0.787, 0.05); g.add(p);
    mesh(cy(0.035, 0.04, 0.06, 12), M(0x1a1a2a, { roughness: 0.2 }), 0.45, 0.81, -0.15, g);
    const quill = mesh(cy(0.004, 0.012, 0.3, 6), M(0xf4f0e4), 0.45, 0.92, -0.15, g); quill.rotation.z = 0.35;
    lamp(g, -0.6, 0.785, -0.2, 0);
    makeInteract(g, 'clue', 'c_poem', CLUES.c_poem.title, 1.25);
    collide(X + 0.42, 1.6, 0.8, 1.65);
    const kite = plane(kiteTex(), 0.6, 0.75, true, { transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }); kite.position.set(0.2, 2.45, -0.33); kite.rotation.z = 0.25; g.add(kite);
    const tail = new THREE.CatmullRomCurve3([V3(0.15, 2.1, -0.32), V3(0.0, 1.9, -0.31), V3(0.15, 1.7, -0.31), V3(-0.05, 1.5, -0.31)]);
    mesh(new THREE.TubeGeometry(tail, 24, 0.006, 5), M(0xd84a3a), 0, 0, 0, g); }
  /* plant in the back-left corner */
  { const g = grp(-5.4, 0, 3.2, 0);
    mesh(cy(0.2, 0.16, 0.42, 16), M(0x6a3a24, { roughness: 0.7 }), 0, 0.21, 0, g);
    for (let i = 0; i < 9; i++) { const lf = plane(leafTex(), 0.6, 0.5, true, { transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }); lf.position.set(0, 0.7 + i * 0.05, 0); lf.rotation.y = i * 0.7; g.add(lf); }
    collide(-5.4, 3.2, 0.45, 0.45); }
}

function buildRight() {
  const X = 6;
  bookshelf(X - 0.24, -3.5, -Math.PI / 2, 2.4, 70);
  collide(X - 0.24, -3.5, 0.5, 2.45);
  /* sticky notes on the shelf frame */
  [['ㅋㅋㅋ', '#f6e27a'], ['밥 먹자', '#f2a8b8'], ['살아있냐?', '#a8d8f2']].forEach(([s, col], i) => {
    const n = plane(noteTex(s, col), 0.18, 0.18, true); n.position.set(X - 0.03, 1.2 + i * 0.45, -1.95 - (i % 2) * 0.1); n.rotation.y = -Math.PI / 2; n.rotation.x = (i - 1) * 0.08; scene.add(n); });
  /* photo strip frame on the wall — c_photo */
  { const g = framed(scene, imgTex('assets/photos.webp'), 0.6, 0.8, X - 0.04, 1.75, -0.9, -Math.PI / 2, 0x2a160c, 0.05);
    makeInteract(g, 'clue', 'c_photo', CLUES.c_photo.title, 0.65); }
  /* armchair with the camera bag — L2 */
  armchair(3.1, -1.1, -Math.PI / 2 + 0.35);
  { const g = grp(3.1, 0.56, -1.1, -Math.PI / 2 + 0.35);
    mesh(bx(0.38, 0.24, 0.18), M(0x2a2622, { roughness: 0.6 }), 0, 0.12, 0.08, g);
    mesh(bx(0.4, 0.05, 0.2), M(0x3a3430, { roughness: 0.6 }), 0, 0.255, 0.08, g);
    const strap = new THREE.CatmullRomCurve3([V3(-0.18, 0.2, 0.08), V3(-0.1, 0.45, 0.06), V3(0.1, 0.45, 0.06), V3(0.18, 0.2, 0.08)]);
    mesh(new THREE.TubeGeometry(strap, 16, 0.012, 5), M(0x5a3a1e), 0, 0, 0, g);
    mesh(cy(0.05, 0.05, 0.03, 16), M(0x111111, { roughness: 0.2 }), 0.1, 0.12, 0.185, g).rotation.x = Math.PI / 2;
    locks3d.L2 = padlock(g, -0.06, 0.1, 0.19, 0.5);
    makeInteract(g, 'lock', 'L2', '카메라 가방', 0.75); }
  /* side table with lamp, D-DAY calendar and a mug */
  { const g = sideTable(4.35, -1.75);
    lamp(g, 0.12, 0.64, -0.12, 0.8);
    const cal = grp(-0.1, 0.64, 0.08, -0.6, g);
    const cp = plane(calendarTex(), 0.18, 0.18, true); cp.position.set(0, 0.1, 0); cp.rotation.x = -0.25; cal.add(cp);
    mesh(cy(0.045, 0.04, 0.1, 14), M(0x1e3a5a, { roughness: 0.4 }), 0.12, 0.69, 0.14, g); }
  /* desk with the laptop showing the translator — c_translate */
  { const g = grp(X - 0.42, 0, 1.8, -Math.PI / 2), wood = M(0x4a2c18, { roughness: 0.6 });
    mesh(bx(1.6, 0.05, 0.7), wood, 0, 0.76, 0, g);
    for (const [lx, lz] of [[-0.74, -0.3], [0.74, -0.3], [-0.74, 0.3], [0.74, 0.3]]) mesh(bx(0.05, 0.76, 0.05), wood, lx, 0.38, lz, g);
    const lp = grp(0, 0.785, 0, 0, g);
    mesh(bx(0.46, 0.02, 0.32), M(0x8a8e94, { metalness: 0.6, roughness: 0.35 }), 0, 0.01, 0.02, lp);
    const lid = grp(0, 0.02, -0.14, 0, lp); lid.rotation.x = -0.25;
    mesh(bx(0.46, 0.3, 0.012), M(0x8a8e94, { metalness: 0.6, roughness: 0.35 }), 0, 0.15, 0, lid);
    const scr = plane(laptopTex(), 0.42, 0.26, false); scr.position.set(0, 0.15, 0.008); lid.add(scr);
    mesh(cy(0.045, 0.04, 0.1, 14), M(0xe8e0cc, { roughness: 0.4 }), 0.5, 0.835, 0.1, g);
    mesh(bx(0.24, 0.03, 0.32), M(0x2a3a5a), -0.5, 0.8, 0.05, g).rotation.y = 0.2;
    makeInteract(g, 'clue', 'c_translate', CLUES.c_translate.title, 1.35);
    collide(X - 0.42, 1.8, 0.8, 1.65); }
  /* red mailbox in the back-right corner — L5; the thread note lands on the wall above */
  { const g = grp(5.15, 0, 4.55, -Math.PI * 0.75);
    const red = M(0xb3261e, { roughness: 0.45 });
    mesh(cy(0.24, 0.26, 1.05, 24), red, 0, 0.6, 0, g);
    mesh(new THREE.SphereGeometry(0.245, 24, 12, 0, TAU, 0, Math.PI / 2), red, 0, 1.125, 0, g);
    mesh(cy(0.3, 0.3, 0.08, 24), M(0x1a1a1a), 0, 0.04, 0, g);
    mesh(bx(0.24, 0.03, 0.04), M(0x1a1a1a), 0, 0.9, 0.24, g);
    const tag = plane(tex(256, 96, (c, w, h) => { c.fillStyle = '#f4ead6'; c.fillRect(0, 0, w, h); c.fillStyle = '#b3261e'; c.font = '700 44px "IBM Plex Sans KR", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('우 체 통', w / 2, h / 2 + 2); }), 0.24, 0.09, true);
    tag.position.set(0, 0.72, 0.262); g.add(tag);
    locks3d.L5 = padlock(g, 0, 0.5, 0.28, 0.75);
    makeInteract(g, 'lock', 'L5', '빨간 우체통', 1.6);
    collide(5.15, 4.55, 0.65, 0.65); }
  { const fr = framed(scene, imgTex('assets/thread.webp'), 0.78, 0.52, X - 0.04, 2.05, 3.75, -Math.PI / 2, 0x2a160c, 0.04); fr.visible = false;
    props.L5 = { kind: 'fade', m: fr, drop: 0.25 }; }
}

function buildBack() {
  const Z = 5.5;
  /* easel with the drawing paper — c_paper */
  { const g = grp(-4.45, 0, 4.25, Math.PI - 0.6), wood = M(0x7a5232, { roughness: 0.6 });
    for (const s of [-1, 1]) { const leg = mesh(bx(0.05, 1.9, 0.05), wood, s * 0.45, 0.95, 0, g); leg.rotation.z = -s * 0.12; }
    const back = mesh(bx(0.05, 1.8, 0.05), wood, 0, 0.9, -0.4, g); back.rotation.x = -0.25;
    mesh(bx(1.1, 0.05, 0.12), wood, 0, 0.72, 0.03, g);
    const pp = plane(imgTex('assets/paper.webp'), 1.15, 0.65, true, { roughness: 0.95 }); pp.position.set(0, 1.08, 0.06); pp.rotation.x = -0.08; g.add(pp);
    makeInteract(g, 'clue', 'c_paper', CLUES.c_paper.title, 1.7);
    collide(-4.45, 4.25, 1.0, 0.8); }
  /* low cabinet with the music box — L3, theme poster above */
  { const g = grp(-1.9, 0, Z - 0.3, Math.PI), wood = M(0x3a2212, { roughness: 0.6 });
    mesh(bx(1.3, 0.85, 0.5), wood, 0, 0.425, 0, g);
    for (const s of [-1, 1]) mesh(bx(0.58, 0.7, 0.02), M(0x4a2c18), s * 0.31, 0.43, 0.26, g);
    const mb = grp(0, 0.85, 0.02, 0, g);
    mesh(bx(0.36, 0.18, 0.26), M(0x6a3a1e, { roughness: 0.4 }), 0, 0.09, 0, mb);
    mesh(bx(0.38, 0.04, 0.28), M(0x4a2412, { roughness: 0.4 }), 0, 0.2, 0, mb);
    mesh(cy(0.012, 0.012, 0.08, 8), M(0xb8893f, { metalness: 0.7, roughness: 0.3 }), 0.2, 0.09, 0, mb).rotation.z = Math.PI / 2;
    const crank = mesh(bx(0.012, 0.07, 0.012), M(0xb8893f, { metalness: 0.7, roughness: 0.3 }), 0.24, 0.12, 0, mb);
    const dancer = grp(0, 0.22, 0, 0, mb); dancer.visible = false;
    mesh(cy(0.005, 0.03, 0.08, 10), M(0xf2c8d8), 0, 0.04, 0, dancer); mesh(new THREE.SphereGeometry(0.014, 10, 8), M(0xf2d2b0), 0, 0.095, 0, dancer);
    locks3d.L3 = padlock(mb, 0, 0.09, 0.14, 0.5);
    makeInteract(g, 'lock', 'L3', '오르골 상자', 1.4);
    collide(-1.9, Z - 0.3, 1.4, 0.6);
    musicBox = { crank, dancer }; }
  poster({ x: -1.9, z: Z - 0.04, ry: Math.PI, y: 2.25, w: 0.9, h: 1.2 });
  /* corkboard with the keyboard arrow note — c_keys */
  { const g = grp(0.35, 0, Z - 0.03, Math.PI);
    mesh(bx(1.3, 0.9, 0.04), M(0xa87a4a, { roughness: 1 }), 0, 1.85, 0, g);
    mesh(bx(1.38, 0.98, 0.03), M(0x3a2212), 0, 1.85, -0.01, g);
    const k = plane(imgTex('assets/keys.webp'), 0.5, 0.42, true, { roughness: 0.9 }); k.position.set(-0.25, 1.86, 0.025); k.rotation.z = 0.04; g.add(k);
    for (const [px, py, col] of [[0.32, 2.05, '#f6e27a'], [0.38, 1.66, '#f2a8b8']]) { const n = plane(noteTex(col === '#f6e27a' ? '보고 싶다' : '연락 좀!', col), 0.22, 0.22, true); n.position.set(px, py, 0.025); n.rotation.z = (px - 0.35) * 2; g.add(n); }
    for (const [px, py] of [[-0.25, 2.06], [0.32, 2.15], [0.38, 1.76]]) mesh(new THREE.SphereGeometry(0.015, 8, 6), M(0xc8402a), px, py, 0.03, g);
    makeInteract(g, 'clue', 'c_keys', CLUES.c_keys.title, 2.55); }
  exitDoor({ x: 3.0, z: Z, ry: 0, leaf: 0x4a2c18, frame: 0x8a6a3a });
}

let musicBox = null;
function buildCenter() {
  /* compass rug */
  { const r = mesh(new THREE.CircleGeometry(2.3, 64), M(0xffffff, { map: tex(1024, 1024, drawRug), roughness: 0.95, transparent: true }), 0, 0.006, -0.4); r.rotation.x = -Math.PI / 2; }
  /* round table with ten figurines holding hands around a glowing orb, and the welcome note — c_notice */
  { const g = grp(0, 0, -3.35, 0), wood = M(0x4a2c18, { roughness: 0.55 });
    mesh(cy(0.72, 0.72, 0.06, 40), wood, 0, 0.74, 0, g);
    mesh(cy(0.1, 0.14, 0.7, 16), wood, 0, 0.36, 0, g);
    mesh(cy(0.4, 0.45, 0.05, 28), wood, 0, 0.025, 0, g);
    figurines(g, 0.77);
    const n = plane(welcomeTex(), 0.26, 0.195, true); n.rotation.x = -Math.PI / 2; n.rotation.z = 0.25; n.position.set(0.32, 0.775, 0.42); g.add(n);
    makeInteract(g, 'clue', 'c_notice', CLUES.c_notice.title, 1.35);
    collide(0, -3.35, 1.5, 1.5); }
  /* the open book: "The end is not the end, but a new start." */
  { const g = grp(0, 0, 2.15, Math.PI), wood = M(0x3a2212, { roughness: 0.6 });
    mesh(bx(0.9, 0.05, 0.6), wood, 0, 0.55, 0, g);
    for (const [lx, lz] of [[-0.4, -0.25], [0.4, -0.25], [-0.4, 0.25], [0.4, 0.25]]) mesh(bx(0.05, 0.55, 0.05), wood, lx, 0.275, lz, g);
    mesh(bx(0.66, 0.04, 0.42), M(0x5a1e14), 0, 0.595, 0, g);
    const p = plane(bookTex(), 0.64, 0.4, true, { roughness: 0.9 }); p.rotation.x = -Math.PI / 2; p.rotation.z = Math.PI; p.position.set(0, 0.62, 0); g.add(p);
    collide(0, 2.15, 1.0, 0.7); }
  /* mugs and stacked books near the armchairs */
  for (const [x, z] of [[-1.9, 0.6], [1.9, 0.6]]) {
    const g = grp(x, 0, z, 0), wood = M(0x3a2212);
    mesh(cy(0.3, 0.3, 0.04, 24), wood, 0, 0.45, 0, g); mesh(cy(0.04, 0.05, 0.43, 10), wood, 0, 0.22, 0, g);
    mesh(cy(0.045, 0.04, 0.1, 14), M(0x2a3a5a, { roughness: 0.4 }), 0.08, 0.52, 0.05, g);
    for (let i = 0; i < 3; i++) mesh(bx(0.22, 0.04, 0.16), M([0x6a2a1e, 0x2a3a5a, 0x3a5a3a][i]), -0.08, 0.49 + i * 0.04, -0.05, g).rotation.y = i * 0.3;
    collide(x, z, 0.6, 0.6);
  }
}

/* ---------------------------------------------------------------- per-frame */
const GIF_FRAMES = [5, 11, 17, 24, 30, 37];   /* the original GIF: 38 frames × 0.1 s, letters only on these */
function animate(t) {
  if (gifPlane) { const f = Math.floor(t * 10) % 38, k = GIF_FRAMES.indexOf(f); gifPlane.visible = k >= 0; if (k >= 0) gifTex.offset.x = k / 6; }
  if (musicBox && musicBox.on) { musicBox.crank.rotation.x = t * 3; musicBox.dancer.rotation.y = t * 2; }
}

/* ---------------------------------------------------------------- story scenes (pixel art) */
function makeScenes() {
  const pixG = api.pixG;
  const shirts = ['#1f3a6a', '#7a7a80', '#e8dcc0', '#1a1a1a'];
  function lounge(t) {
    P('#2a1c12', 0, 0, PW, PH); P('#3a2618', 0, 76, PW, 32);
    P('#4a3020', 40, 6, 112, 8); ptext('SECRET CONVERSATION', 96, 10, '#f2cf86', 6);
    const gr = pixG.createLinearGradient(0, 18, 0, 70); gr.addColorStop(0, '#6a7ab0'); gr.addColorStop(0.6, '#ffb870'); gr.addColorStop(1, '#3a3a5a');
    pixG.fillStyle = gr; pixG.beginPath(); pixG.arc(96, 44, 24, 0, TAU); pixG.fill();
    P('#ffe8b0', 92, 50, 8, 3); P('#2a1a10', 95, 21, 2, 46); P('#2a1a10', 73, 43, 46, 2);
    P('#6a4a2a', 16, 30, 22, 46); P('#d8a868', 18, 32, 18, 42); ptext('VILLA', 27, 26, '#f2cf86', 5);
    P('#6a4a2a', 154, 30, 22, 46); P('#e8c090', 156, 32, 18, 42); P('#5a9ac8', 158, 40, 14, 10); ptext('RESORT', 165, 26, '#f2cf86', 5);
    for (let i = 0; i < 6; i++) P('#d8b07a', 84 + i * 4, 72 + (i % 2), 2, 4);
    P('#ffe0a0', 94, 70, 4, 4);
  }
  function phone(x, y, w, h) { P('#111', x - 2, y - 4, w + 4, h + 8); P('#f4f0e8', x, y, w, h); }
  const AV = ['#1f3a6a', '#7a7a80', '#e8dcc0', '#1a1a1a'];
  function bubble(x, y, w, text, me, show, who = 0) {
    if (!show) return;
    if (me) { P('#ffe36b', x, y, w, 9); P('#c8b04a', x, y + 9, w, 1); }
    else { P(AV[who % 4], x - 6, y, 5, 5); P('#ffffff', x, y, w, 9); P('#c8c8c8', x, y + 9, w, 1); }
    ptext(text, x + w / 2, y + 5, '#2a2a2a', 6);
  }
  return {
    pub(t) {
      P('#2a160c', 0, 0, PW, PH); P('#4a2a16', 0, 70, PW, 38);
      for (let i = 0; i < 4; i++) {
        const x = 30 + i * 44, gl = pixG.createRadialGradient(x + 2.5, 12, 1, x + 2.5, 12, 24);
        gl.addColorStop(0, 'rgba(255,200,120,.35)'); gl.addColorStop(1, 'rgba(255,200,120,0)'); pixG.fillStyle = gl; pixG.fillRect(x - 22, 0, 50, 42);
        P('#3a2a1e', x + 2, 0, 1, 8); P('#c88a3a', x - 2, 8, 9, 3); P('#ffe0a0', x, 11, 5, 1);
      }
      P('#6a3a1e', 40, 72, 112, 5); P('#3a2010', 46, 77, 3, 20); P('#3a2010', 143, 77, 3, 20);
      [[58, 0], [80, 1], [112, 2], [134, 3]].forEach(([x, i]) => kid(x, 58, shirts[i], '#1a120c', t, { smile: true, bob: true }));
      kid(96, 52 - Math.abs(Math.sin(t * 3)) * 2, '#b3261e', '#1a120c', t, { armsUp: true, smile: true });
      for (let i = 0; i < 4; i++) { P('#ffd36b', 62 + i * 22, 66, 4, 6); P('#fff', 62 + i * 22, 65, 4, 1); }
      if (t > 0.6) { P('#fff', 104, 24, 72, 14); P('#fff', 110, 38, 4, 3); ptext('두고 봐, 크게 될 거야!', 140, 31, '#2a1a10', 6); }
    },
    alone(t) {
      P('#0c0e14', 0, 0, PW, PH); P('#151821', 0, 76, PW, 32);
      P('#1c2232', 20, 14, 40, 30); P('#0a1020', 22, 16, 36, 26); P('#1c2232', 39, 16, 2, 26); P('#e8ecf2', 48, 20, 3, 3);
      P('#3a2a1e', 70, 68, 70, 4); P('#2a1e14', 74, 72, 3, 20); P('#2a1e14', 133, 72, 3, 20);
      kid(94, 56, '#b3261e', '#1a120c', t, { back: true });
      P('#111', 114, 63, 9, 5); P(Math.floor(t * 2) % 2 ? '#5a6a8a' : '#2a3448', 115, 64, 7, 3);
      P('#ff5a4a', 120, 57, 10, 6); ptext(String(Math.min(99, 3 + Math.floor(t * 9))), 125, 60, '#fff', 5);
      P('#8a8f9a', 150, 22, 6, 2); P('#8a8f9a', 148, 24, 10, 8); P('#8a8f9a', 146, 32, 14, 2); P('#8a8f9a', 152, 34, 2, 2);
      pixG.save(); pixG.strokeStyle = '#ff5a4a'; pixG.lineWidth = 2; pixG.beginPath(); pixG.moveTo(144, 20); pixG.lineTo(162, 38); pixG.stroke(); pixG.restore();
      ptext('알림 끔', 153, 44, '#8a8f9a', 6);
    },
    chats(t) {
      P('#1a1410', 0, 0, PW, PH);
      phone(66, 8, 60, 92); P('#a8c0d8', 66, 8, 60, 92); P('#6a88a8', 66, 8, 60, 8); ptext('우리 넷 (4)', 96, 12, '#fff', 5);
      const L = [['살아는 있냐 ㅋㅋ', 0.3], ['밥은 먹고 다니냐', 0.9], ['이거 봐 ㅋㅋㅋ', 1.5], ['주말에 볼 사람?', 2.1], ['ㅋㅋㅋㅋ', 2.6]];
      L.forEach(([s, at], i) => bubble(75, 20 + i * 15, 46, s, false, t > at, i));
    },
    door(t) {
      lounge(t);
      kid(92, 84 - Math.min(8, t * 2), '#b3261e', '#1a120c', t, { back: true });
      const lit = Math.min(6, Math.floor(t * 1.6)); for (let i = 0; i < 6; i++) P(i < lit ? '#ffcf86' : '#4a3020', 78 + i * 6, 100, 4, 3);
    },
    reply(t) {
      P('#2a1c12', 0, 0, PW, PH);
      phone(66, 8, 60, 92); P('#a8c0d8', 66, 8, 60, 92); P('#6a88a8', 66, 8, 60, 8); ptext('우리 넷 (4)', 96, 12, '#fff', 5);
      bubble(75, 20, 46, '주말에 볼 사람?', false, true, 3);
      bubble(69, 36, 54, '나! 다들 잘 지냈지?', true, t > 0.4);
      bubble(75, 52, 46, '헐 드디어 ㅋㅋㅋ', false, t > 1.2, 0);
      bubble(75, 67, 46, '살아 있었네!', false, t > 1.8, 1);
      bubble(75, 82, 46, '치킨 콜?', false, t > 2.4, 2);
    },
    circle(t) {
      P('#1a1410', 0, 0, PW, PH); P('#2a1e14', 0, 80, PW, 28);
      const gl = pixG.createRadialGradient(96, 60, 2, 96, 60, 50); gl.addColorStop(0, 'rgba(255,220,150,.9)'); gl.addColorStop(1, 'rgba(255,180,90,0)'); pixG.fillStyle = gl; pixG.fillRect(40, 10, 112, 98);
      const xs = [52, 74, 96, 118, 140];
      xs.forEach((x, i) => kid(x, 64, i === 2 ? '#b3261e' : shirts[i % 4], '#1a120c', t, { smile: true, jump: t > 1 }));
      P(SKIN, 60, 72, 14, 1); P(SKIN, 82, 72, 14, 1); P(SKIN, 104, 72, 14, 1); P(SKIN, 126, 72, 14, 1);
    },
    sunset(t) {
      const gr = pixG.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, '#4a6aa8'); gr.addColorStop(0.55, '#ffb870'); gr.addColorStop(0.56, '#3a6a8a'); gr.addColorStop(1, '#1a3a5a'); pixG.fillStyle = gr; pixG.fillRect(0, 0, PW, PH);
      P('#ffe8b0', 88, 54, 16, 6); P('rgba(255,230,170,.5)', 80, 62, 32, 2);
      const kx = 120 + Math.sin(t * 1.3) * 6, ky = 22 + Math.cos(t * 1.1) * 3;
      P('#d84a3a', kx, ky, 4, 4); P('#f2c84a', kx + 4, ky, 4, 4); P('#3a7ab8', kx, ky + 4, 4, 4); P('#f4f0e4', kx + 4, ky + 4, 4, 4);
      pixG.save(); pixG.strokeStyle = 'rgba(255,255,255,.7)'; pixG.beginPath(); pixG.moveTo(kx + 4, ky + 8); pixG.quadraticCurveTo(110, 60, 96, 86); pixG.stroke(); pixG.restore();
      P('#2a1e18', 0, 88, PW, 20);
      [74, 87, 100, 113].forEach((x, i) => kid(x, 76, i === 1 ? '#b3261e' : shirts[i], '#1a120c', t, { back: true }));
    },
  };
}

BackStage.run({
  id: 'w7', week: 7, title: 'SECRET CONVERSATION', titleHTML: 'SECRET<em>CONVERSATION</em>', tag: '결속의 방 · 비밀 대화 창구', docTitle: 'Secret Conversation',
  brand: 'SECRET CONVERSATION',
  poster: 'assets/poster.webp', posterAlt: '등불이 켜진 서재. 둥근 창 너머 노을, VILLA와 RESORT 문, 손을 맞잡은 인형들, 나침반 무늬 바닥',
    fonts: ['700 32px Cinzel', '700 32px Gaegu'],
  fontSample: 'SECRET CONVERSATION VILLA RESORT CHECK-IN ALBUM D-DAY TODAY The end is not the end, but a new start. WE ARE STILL WRITING OUR OWN STORIES XII I II III IV V VI VII VIII IX X XI 비밀 대화 창구 우 체 통 환영해! 단서만으로 풀리는 암호가 3개 ㅋㅋㅋ 밥 먹자 살아있냐? 보고 싶다 연락 좀! 번역 언어 감지 한국어 텍스트 입력',
  sky: 0x0c0805, fog: [9, 22], exposure: 1.12,
  player: { x: 0, z: 4.3, yaw: 0, pitch: -0.05 },
  bounds: [-5.65, 5.65, -5.15, 5.15],
  locks: LOCKS, clues: CLUES, related: RELATED, captions: CAPTIONS,
  cut: {
    L2: { at: [3.1, 0.75, -1.1], view: [1.2, 1.7, 0.6], color: 0xffd36b },
    L3: { at: [-1.9, 1.0, 5.2], view: [-1.6, 1.8, 3.0], color: 0xffd36b },
    L4: { at: [1.95, 1.55, -5.42], view: [1.8, 1.7, -2.4], color: 0xffcf86 },
    L5: { at: [5.92, 2.05, 3.75], view: [3.6, 1.9, 3.4], color: 0xffe9b0 },
    L6: { at: [-1.95, 1.55, -5.42], view: [-1.8, 1.7, -2.4], color: 0xffcf86 },
  },
  focus: {
    L1: [[-3.3, 3.9, -0.4], [-4.35, 0.7, -1.75]], L2: [[2.2, 3.9, -0.3], [3.1, 0.7, -1.1]], L3: [[-1.9, 3.9, 3.4], [-1.9, 0.9, 5.2]],
    L4: [[3.8, 3.9, -3.3], [4.85, 1.35, -5.45]], L5: [[4.0, 3.9, 3.2], [5.15, 0.9, 4.55]], L6: [[0, 3.9, -3.0], [0, 0.6, -5.2]],
    start: [[0, 3.9, -1.2], [0, 0.8, -3.35]],
  },
  focusIntensity: 0.8,
  prologue: [
    { scene: 'pub', text: "'마! 친구 아이가' 대학생 때 술집에서 호기롭게 큰소리쳤던 게 부끄러워서, 일이 잘 풀리지 않을 때는 일부러 친구들 연락을 피했다." },
    { scene: 'alone', text: "괜한 자격지심에 알림도 꺼 두고 혼자 끙끙댔던 것 같다." },
    { scene: 'chats', text: "그런데 구석에 밀어 뒀던 예전 대화창들을 다시 열어 보니, 친구들은 내가 했던 거창한 약속이나 결과 같은 건 애초에 신경 쓰지 않았다." },
    { scene: 'chats', text: "그때처럼 시시콜콜한 농담으로 안부를 물으며 대화하고 있었다." },
    { scene: 'door', text: "혼자 버티고 있다고 생각한 건 나뿐이었다." },
  ],
  epilogue: [
    { scene: 'reply', text: "마지막 자물쇠가 열리자, 오래 묵혀 둔 대화창에 답장을 보냈다." },
    { scene: 'circle', text: "친구들은 아무 일 없었다는 듯 농담부터 던졌다. \"요즘 뭐 하고 지내?\"" },
    { scene: 'sunset', text: "엎어진 기획 얘기를 꺼내려다 멈칫했다. 그 시간들, 정말 다 날아가 버린 걸까." },
  ],
  scenes: makeScenes,
  exitCaption: '출입문이 열렸다. 문 너머에서 친구들 웃음소리가 들린다.',
  finalGoal: '출입문이 풀렸습니다. 뒤쪽 출입문으로 나가세요.',
  build() { buildRoom(); },
  animate(t) { animate(t); },
  onSolved(L) { if (L.id === 'L3' && musicBox) { musicBox.on = true; musicBox.dancer.visible = true; } },
});
})();
