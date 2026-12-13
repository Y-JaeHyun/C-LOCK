/* TIME PRIZON (최종장): 내가 만든 내면의 감옥. Theme data and room for the Back Stage engine.
   Room: x -6..6, z -5.5 (front: the iron gate, the exit) .. 5.5 (back), ceiling 5.6. An iron tower of the mind, as on the theme image.
   Left = the stage (0F) with the c-lock sign, red curtains and the round table (L1, TIME ISLAND roster).
   Back = steel locker (L2), the old TV (영상), the TIME PRIZON tile plate (L2 related), the album shelf (BTS) and record cabinet (L4).
   Right = chalkboard (뫼비우스·공자), poster, writer's desk (L3, arrows sheet), map stand (네이버 지도), suitcase (L5).
   Front = the barred gate, its bolt lock (L6) and the floor directory 1F~-3F (L6 related).
   The room opens only after weeks 1~9 are cleared (T.requires). */
(() => {
'use strict';
const api = BackStage.api;
const { THREE, scene, TAU, AZ, M, bx, cy, mesh, grp, collide, rng, tex, imgTex, plane, rrect, glow, glowText, buildDust,
  zl, props, locks3d, tickers, padlock, makeInteract, exitDoor, poster, framed, P, ptext, kid, PW, PH } = api;

/* ---------------------------------------------------------------- L2 related: the TIME PRIZON tile rack
   Same puzzle as the original Google Sites page: tap plates to flip them away; when only I M P R I is left ("I'M FREE"),
   the bars slide open and the code appears. The code is kept base64 so it is not greppable. */
const TP_CODE = 'QlJFQUs=';
function tileWidget(el) {
  const letters = ['T', 'I', 'M', 'E', 'P', 'R', 'I', 'Z', 'O', 'N'], off = letters.map(() => false);
  el.innerHTML = `<div class="tp"><div class="bars">${'<i></i>'.repeat(8)}</div><div class="ctl"><button type="button" data-reset>↺ 처음으로</button></div>
    <div class="rows"><div class="row" data-r="0"></div><div class="row" data-r="1"></div></div><div class="code" aria-live="polite"></div>
    <p class="tip">철판을 누르면 뒤집혀 사라지고, 다시 누르면 돌아옵니다.</p></div>`;
  const box = el.querySelector('.tp'), code = el.querySelector('.code');
  const draw = () => {
    const rows = el.querySelectorAll('.row'); rows.forEach(r => { r.innerHTML = ''; });
    letters.forEach((c, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pl' + (off[i] ? ' off' : ''); b.textContent = c;
      b.setAttribute('aria-label', `${c} 철판${off[i] ? ' (뒤집힘)' : ''}`);
      b.onclick = () => { off[i] = !off[i]; api.sfx && api.sfx.click && api.sfx.click(); draw(); check(); };
      rows[i < 4 ? 0 : 1].appendChild(b);
    });
  };
  const check = () => {
    const left = letters.filter((c, i) => !off[i]).join('');
    if (left === 'IMPRI' && !box.classList.contains('open')) { box.classList.add('open'); code.textContent = atob(TP_CODE); }
  };
  el.querySelector('[data-reset]').onclick = () => { off.fill(false); box.classList.remove('open'); code.textContent = ''; draw(); };
  draw();
}

/* ---------------------------------------------------------------- puzzle data */
const LOCKS = [
  { id: 'L1', no: 1, reveal: '7J247IOd7J2A7JWE66aE64uk7JuM', name: '원탁 명부함', type: '한글 7글자', mech: 'text', len: 7, label: '한글 7글자', hash: '15mxaay', related: null,
    hints: ['연관 단서 없이 무대 위 「TIME ISLAND 참가자 명부」 하나로 풀립니다.',
      '별 반 개는 1, 별 한 개는 2로 셉니다. 위에서부터 닉네임마다, 닉네임을 자음·모음으로 풀어 쓴 뒤 별 점수번째 자모를 가져오세요(예: 닉네임 ★★★ = 6 → ㄴㅣㄱㄴㅔㅇ의 ㅇ). 0은 「영」으로 읽고, ㅚ·ㅝ 같은 겹모음은 한 자로 셉니다. 모은 자모를 이어 쓰면 일곱 글자 문장이 됩니다.'] },
  { id: 'L2', no: 2, reveal: 'QlJFQUs=', name: '철제 사물함', type: '대문자 5자리', mech: 'dial', set: AZ, len: 5, hash: '7p6z74', related: 'tiles',
    hints: ['연관 단서 「TIME PRIZON 철판」은 뒤쪽 TV의 「영상」(진격의 거인, "자유다" 장면)과 짝입니다.',
      '"자유다" = I\'m free. 철판을 눌러 뒤집어 I · M · P · R · I만 남기면(아임 프리) 철창이 열리며 다섯 글자가 나타납니다.'] },
  { id: 'L3', no: 3, reveal: '7Jyg7KKF7J2Y66+4', name: '책상 서랍', type: '한글 4글자', mech: 'text', len: 4, label: '한글 4글자', hash: 'ju6arq', related: 'words',
    hints: ['연관 단서 「단어 카드 16장」은 오른쪽 벽 「화살표」 그림과 짝입니다.',
      '화살표 그림의 동그라미 16개를 단어 카드 16장 자리(4×4)에 겹치세요. 선으로 이어진 단어를 한자로 읽으면 의기양양·시종일관·장유유서·용두사미가 되고, 검은 동그라미가 가리키는 YOU · BELL · \'S · RICE를 한 글자씩 옮기면(유·종·의·미) 답입니다.'] },
  { id: 'L4', no: 4, reveal: 'U1RBWQ==', name: '레코드 진열장', type: '대문자 4자리', mech: 'dial', set: AZ, len: 4, hash: '1eiglew', related: 'transit',
    hints: ['연관 단서 「교통수단 석 장」은 앨범 선반의 「방탄소년단 앨범」과 짝입니다.',
      'BUS · TRAIN · SUBWAY의 첫 글자는 B · T · S. 앨범이 몇 번째 앨범인지가 글자 위치입니다. 화양연화 pt.1(3번째) → BUS의 3번째 S, O!RUL8,2?(1번째) → TRAIN의 1번째 T, LOVE YOURSELF 承 · MAP OF THE SOUL: PERSONA(5·6번째) → SUBWAY의 5·6번째 A · Y.'] },
  { id: 'L5', no: 5, reveal: 'UkVUVVJO', name: '여행 가방', type: '대문자 6자리', mech: 'dial', set: AZ, len: 6, hash: 'wg39wn', related: 'daejeon',
    hints: ['연관 단서 「대전 도보 나들이 계획」은 지도 거치대의 「네이버 지도」와 짝입니다.',
      '네이버 지도 길찾기(도보)에 각 줄의 장소를 출발지 → 경유지 → 도착지 순서로 넣어 보세요. 다섯 경로가 지도 위에 ㄹ · ㅣ · ㅌ · ㅓ · ㄴ을 그립니다. "리턴"을 영어 여섯 글자로 적으세요.'] },
  { id: 'L6', no: 6, reveal: '4oaRIOKGkCDihpEg4oaSIOKGkiDihpMg4oaSIOKGkSDihpEg4oaQIOKGkCDihpEgICjsnITCt+yZvMK37JyEwrfsmKTCt+yYpMK37JWEwrfsmKTCt+ychMK37JyEwrfsmbzCt+yZvMK37JyEKQ==',
    name: '철문 빗장', type: '방향 자물쇠', mech: 'dir', hash: '8rxqfc', related: 'floors',
    hints: ['연관 단서 「층별 안내도」는 칠판의 「뫼비우스의 띠와 공자의 격언」과 짝입니다.',
      '過而不改 是謂過矣: 잘못하고도 고치지 않는 것이 진짜 잘못이다. TIME PRIZON의 Z는 오타이고 맞는 철자는 S입니다. 안내도 -3F의 Z에서 출발해 선이 끊긴 곳(통로)만 지나 1F의 S까지 가는 길을 방향으로 입력하세요.'] },
];

const CAPTIONS = {
  L1: ['명부함이 열렸다. 낡은 쪽지 한 장. "인생은 아름다워."', '뒤쪽 벽에 TIME PRIZON 철판이 떠올랐다.'],
  L2: ['사물함이 덜컥 열렸다. 쇠사슬 한 줄이 끊어져 바닥에 떨어진다.', '오른쪽 책상 위 벽에 단어 카드가 붙었다.'],
  L3: ['서랍이 열렸다. 끝까지 써낸 원고 한 묶음. 마지막 장에 "유종의 미"라고 적혀 있다.', '뒤쪽 진열장 위 벽에 그림 석 장이 걸렸다.'],
  L4: ['진열장이 열리고 레코드가 돌기 시작한다. 곁에 머물러 준 사람들의 노래.', '오른쪽 벽 지도 거치대 옆에 나들이 계획표가 붙었다.'],
  L5: ['여행 가방이 열렸다. 돌아갈 길을 표시한 지도 한 장이 들어 있다.', '철문 옆 벽에 층별 안내도가 떠올랐다.'],
  L6: ['빗장이 풀렸다. Z가 아니라 S였다. 잘못을 알았으니 이제 고치면 된다.', '철창 문틈으로 바깥바람이 불어온다.'],
};

const CLUES = {
  c_mobius: { title: '뫼비우스의 띠와 공자의 격언', where: '오른쪽 벽 · 칠판', media: [
    { type: 'img', src: 'assets/mobius.webp', alt: '검은 바탕 위 은빛 뫼비우스의 띠' },
    { type: 'img', src: 'assets/confucius.webp', alt: '過而不改, 是謂過矣 (과이불개, 시위과의)' }] },
  c_arrows: { title: '화살표', where: '오른쪽 벽 · 구석 메모', media: [{ type: 'img', src: 'assets/arrows.webp', alt: '동그라미 16개(검은 동그라미 4개)가 선으로 이어진 그림. 4열로 놓인 동그라미들이 서로 엇갈린 선으로 연결되어 있다.' }] },
  c_map: { title: '네이버 지도', where: '오른쪽 앞 · 지도 거치대', media: [
    { type: 'link', href: 'https://map.naver.com/p/', label: '네이버 지도 열기', title: '거치대 화면에 켜져 있던 지도', note: '새 탭에서 열립니다. 길찾기 → 도보로 경로를 그려 볼 수 있어요.' }] },
  c_video: { title: '영상', where: '뒤쪽 · 낡은 TV', media: [
    { type: 'youtube', id: 'kD5e3hAGBLA', label: '영상 단서', title: '진격의 거인 · 에렌 "자유다" 장면', note: '낡은 TV에서 반복 재생되던 영상입니다.' }] },
  c_members: { title: 'TIME ISLAND 참가자 명부', where: '무대 위 · 보면대', media: [{ type: 'img', src: 'assets/members.webp', alt: '닉네임과 별점 목록. 닉네임 ★3, 기초시간수급자 ★1, 은혁 ★1.5, 시침이떼지마 ★0.5, 이익태 ★3.5, 0 ★0.5, 카이로스 ★1.5, 지니어스 ★4, 룰지안봄 ★4, 뇌우 ★1.5, 코난 ★2, 슈브르즈 ★2.5, 시스쿠드 ★2, 빅맥 ★2, 대머리 ★0.5, 스트렐카 ★4.5, 페이커 ★1.5, 태권히어로 ★2' }] },
  c_bts: { title: '방탄소년단 앨범', where: '뒤쪽 · 앨범 선반', media: [
    { type: 'img', src: 'assets/bts1.webp', alt: '방탄소년단 The 3rd Mini Album 화양연화 pt.1 표지', small: true },
    { type: 'img', src: 'assets/bts2.webp', alt: '방탄소년단 O!RUL8,2? 표지', small: true },
    { type: 'img', src: 'assets/bts3.webp', alt: 'LOVE YOURSELF 承 Her와 MAP OF THE SOUL: PERSONA 표지' },
    { type: 'link', href: 'https://namu.wiki/w/%EB%B0%A9%ED%83%84%EC%86%8C%EB%85%84%EB%8B%A8/%EC%9D%8C%EB%B0%98#s-2.2.3', label: '방탄소년단 음반 목록 (나무위키)', title: '선반에 꽂혀 있던 메모', note: '새 탭에서 열립니다.' }] },
};

const RELATED = {
  tiles: { title: 'TIME PRIZON 철판', media: [{ type: 'widget', mount: tileWidget }] },
  words: { title: '단어 카드 16장', media: [{ type: 'img', src: 'assets/words.webp', alt: '4×4 단어 카드. CHAPTER, POEM, \'S, DRAGON / BELL, FLAG, OIL, SECOND / DEATH, DAY, SHEEP, YOU / RICE, BOOK, PIPE, AMOUNT' }] },
  transit: { title: '교통수단 석 장', media: [{ type: 'img', src: 'assets/transit.webp', alt: '위에서부터 버스, 고속열차, 지하철 그림' }] },
  daejeon: { title: '대전 도보 나들이 계획', media: [{ type: 'img', src: 'assets/daejeon.webp', alt: '1. 바른초밥 둔산점 → 다사랑치킨 둔산점 → IBK 기업은행 대전 → 화이트리에 둔산점 → 만객 → 홈플러스익스프레스 탄방점. 2. 달빛포차 충남대점 → 아임일리터 궁동점. 3. 주디마리 대전은행점 → 중앙로역 대전1호선 → 성심당 본점 → 메가MGC커피 대전은행점 → 성심당 케익부띠끄 → 최종태전시관 → 은행반점앤포차. 4. 아미화 → 행복한 떡볶이 → 올리브팜 베이커리 → 팔천순대 점순이호떡 둔산점. 5. 일인칭 → 도프플레이스 → 온리유헤어' }] },
  floors: { title: '층별 안내도', media: [{ type: 'img', src: 'assets/floors.webp', alt: '1F~-3F 다섯 층, 다섯 칸의 격자. 1F 줄에 T S M I E, -3F 줄에 I Z R O N. 칸 사이 선 일부가 끊겨 통로가 나 있다.' }] },
};

/* ---------------------------------------------------------------- textures and helpers */
const HH = 5.6;
const iron = () => M(0x3a3d44, { metalness: 0.75, roughness: 0.42 });
const rust = () => M(0x5a3a26, { metalness: 0.4, roughness: 0.7 });
const darkWood = () => M(0x3a2414, { roughness: 0.62 });
const brass = () => M(0xb8904a, { metalness: 0.75, roughness: 0.35 });
function drawStone(g, w, h) {
  const r = rng(13); g.fillStyle = '#24262c'; g.fillRect(0, 0, w, h);
  const rows = 8, rh = h / rows;
  for (let j = 0; j < rows; j++) { let x = -(j % 2) * 80 - r() * 30; while (x < w) { const bw = 110 + r() * 90, v = 52 + r() * 22; g.fillStyle = `rgb(${v},${v + 2},${v + 8})`; g.fillRect(x + 3, j * rh + 3, bw - 6, rh - 6); x += bw; } }
  for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.18})`; g.fillRect(r() * w, r() * h, 2 + r() * 34, 1 + r() * 7); }
  for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(120,70,40,${r() * 0.1})`; g.fillRect(r() * w, r() * h * 0.3, 3 + r() * 6, 20 + r() * 120); }
}
function drawFloor(g, w, h) {
  const r = rng(5), n = 8, s = w / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const v = 40 + r() * 14; g.fillStyle = `rgb(${v},${v + 1},${v + 5})`; g.fillRect(i * s, j * s, s, s);
    g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 4; g.strokeRect(i * s, j * s, s, s);
    for (let k = 0; k < 4; k++) { g.fillStyle = `rgba(255,255,255,${r() * 0.03})`; g.fillRect(i * s + r() * s, j * s + r() * s, 10 + r() * 30, 2); }
  }
}
function steelSign(text, w = 1400, h = 230, size = 150) {
  return tex(w, h, (g) => {
    g.clearRect(0, 0, w, h);
    g.font = `900 ${size}px Cinzel, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(0,0,0,.65)'; g.fillText(text, w / 2 + 5, h / 2 + 9);
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f0ede6'); gr.addColorStop(0.55, '#a8a6a0'); gr.addColorStop(1, '#6a6862');
    g.fillStyle = gr; g.fillText(text, w / 2, h / 2 + 4);
  });
}
function neonSign(text) {
  return tex(768, 200, (g, w, h) => { g.fillStyle = '#1a1008'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a6a3a'; g.lineWidth = 8; rrect(g, 8, 8, w - 16, h - 16, 18); g.stroke();
    glowText(g, text, w / 2, h / 2 + 6, '700 110px Cinzel, serif', '#e8c27a', 18); });
}
function floorRing() {
  return tex(1024, 1024, (g, w) => {
    const c = w / 2; g.clearRect(0, 0, w, w);
    g.strokeStyle = 'rgba(200,180,140,.55)'; g.lineWidth = 6;
    for (const rr of [c - 20, c - 150, c - 270, c - 380]) { g.beginPath(); g.arc(c, c, rr, 0, TAU); g.stroke(); }
    g.fillStyle = 'rgba(220,200,160,.75)'; g.font = '700 60px Cinzel, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const lab = ['1F 외부', '0F 무대', '-1F 전의식', '-2F 무의식', '-3F 심연'];
    lab.forEach((s, i) => { const a = -Math.PI / 2 + i / lab.length * TAU, rr = c - 85; g.save(); g.translate(c + Math.cos(a) * rr, c + Math.sin(a) * rr); g.rotate(a + Math.PI / 2); g.font = '700 46px "Nanum Myeongjo", serif'; g.fillText(s, 0, 0); g.restore(); });
    g.fillStyle = 'rgba(10,10,12,.85)'; g.beginPath(); g.arc(c, c, 120, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(200,180,140,.6)'; g.lineWidth = 5; g.beginPath(); g.arc(c, c, 120, 0, TAU); g.stroke();
    g.fillStyle = 'rgba(230,210,170,.85)'; g.font = '900 58px Cinzel, serif'; g.fillText('∞', c, c + 4);
  });
}
function bars(x0, x1, z, y0 = 0, y1 = HH, step = 0.34, rx = 0) {
  /* vertical iron bars along x (or along z when rx is set), with two cross rails */
  const m = iron();
  for (let x = x0; x <= x1 + 1e-6; x += step) { const b = mesh(cy(0.028, 0.028, y1 - y0, 8), m, rx ? z : x, (y0 + y1) / 2, rx ? x : z); void b; }
  for (const y of [y0 + 0.25, y1 - 0.35]) { const r = mesh(bx(x1 - x0 + 0.1, 0.07, 0.07), m, rx ? z : (x0 + x1) / 2, y, rx ? (x0 + x1) / 2 : z); if (rx) r.rotation.y = Math.PI / 2; }
}
function chain(x, z, len, y = HH) {
  const g = grp(x, y, z, 0), m = rust();
  const n = Math.floor(len / 0.11);
  for (let i = 0; i < n; i++) { const l = mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 14), m, 0, -0.06 - i * 0.11, 0, g); l.rotation.y = i % 2 ? Math.PI / 2 : 0; }
  return g;
}
function candle(x, y, z, parent) {
  const g = grp(x, y, z, 0, parent);
  mesh(cy(0.035, 0.04, 0.16, 10), M(0xe8dcc0, { roughness: 0.8 }), 0, 0.08, 0, g);
  mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc070, toneMapped: false }), 0, 0.185, 0, g);
  return g;
}
function tvNoise() {
  return tex(256, 192, (g, w, h) => { const r = rng(3); g.fillStyle = '#1a1c22'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) { const v = 60 + r() * 160 | 0; g.fillStyle = `rgb(${v},${v},${v + 6})`; g.fillRect(r() * w, r() * h, 2, 2); }
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, h / 2 - 18, w, 36); g.fillStyle = '#e8e2d0'; g.font = '700 22px "IBM Plex Sans KR"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('▶ 자유다', w / 2, h / 2); });
}
function mapScreen() {
  return tex(384, 256, (g, w, h) => { g.fillStyle = '#eef2ea'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffffff'; g.lineWidth = 10; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, 30 + i * 42); g.lineTo(w, 10 + i * 46); g.stroke(); g.beginPath(); g.moveTo(30 + i * 66, 0); g.lineTo(60 + i * 60, h); g.stroke(); }
    g.fillStyle = '#cfe6c0'; g.fillRect(250, 30, 90, 60); g.fillStyle = '#c4dcef'; g.fillRect(20, 170, 120, 50);
    g.fillStyle = '#03c75a'; g.fillRect(0, 0, w, 34); g.fillStyle = '#fff'; g.font = '700 20px "IBM Plex Sans KR"'; g.fillText('NAVER 지도', 12, 24);
    g.fillStyle = '#03c75a'; g.beginPath(); g.arc(190, 130, 14, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(190, 130, 6, 0, TAU); g.fill(); });
}
function tilePlate() {
  return tex(900, 420, (g, w, h) => { g.fillStyle = '#121419'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(90,90,100,.35)'; g.fillRect(40 + i * 100, 0, 12, h); }
    const tile = (x, y, c) => { const gr = g.createLinearGradient(x, y, x + 70, y + 92); gr.addColorStop(0, '#363b46'); gr.addColorStop(1, '#15181f'); g.fillStyle = gr; rrect(g, x, y, 70, 92, 10); g.fill();
      g.strokeStyle = '#4a5060'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#eef0f4'; g.font = '800 52px "JetBrains Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c, x + 35, y + 48); };
    'TIME'.split('').forEach((c, i) => tile(300 + i * 80, 70, c)); 'PRIZON'.split('').forEach((c, i) => tile(220 + i * 80, 230, c)); });
}

/* ---------------------------------------------------------------- room */
let spot = null, tvLight = null, rec = null;
function buildRoom() {
  scene.add(new THREE.HemisphereLight(0xc8d0e8, 0x0c0a08, 0.24));
  scene.add(new THREE.AmbientLight(0xb0b8d0, 0.07));
  mesh(new THREE.PlaneGeometry(12, 11), M(0xffffff, { map: tex(1024, 1024, drawFloor, [2, 2]), roughness: 0.6, metalness: 0.25 }), 0, 0, 0).rotation.x = -Math.PI / 2;
  const wall = (w, x, z, ry, rep) => { const t = tex(1024, 512, drawStone); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, 1.5); const m = mesh(new THREE.PlaneGeometry(w, HH), M(0xffffff, { map: t, roughness: 0.92 }), x, HH / 2, z); m.rotation.y = ry; return m; };
  wall(12, 0, -5.5, 0, 3); wall(12, 0, 5.5, Math.PI, 3); wall(11, -6, 0, Math.PI / 2, 3); wall(11, 6, 0, -Math.PI / 2, 3);
  mesh(new THREE.PlaneGeometry(12, 11), M(0x101116, { roughness: 1 }), 0, HH, 0).rotation.x = Math.PI / 2;
  /* iron ring beams under the ceiling, as on the tower in the theme image */
  const ir = iron();
  for (const z of [-3.6, 0, 3.6]) mesh(bx(12, 0.2, 0.2), ir, 0, HH - 0.1, z);
  for (const [w, x, z, ry] of [[12, 0, -5.45, 0], [12, 0, 5.45, 0], [11, -5.95, 0, Math.PI / 2], [11, 5.95, 0, Math.PI / 2]]) { mesh(bx(w, 0.16, 0.08), ir, x, 0.08, z).rotation.y = ry; mesh(bx(w, 0.12, 0.1), ir, x, 4.4, z).rotation.y = ry; }
  /* the floor ring: 1F 외부 · 0F 무대 · -1F 전의식 · -2F 무의식 · -3F 심연 */
  { const m = mesh(new THREE.CircleGeometry(1.9, 64), M(0xffffff, { map: floorRing(), transparent: true, roughness: 0.5, metalness: 0.2 }), 0.3, 0.006, 0.6); m.rotation.x = -Math.PI / 2; }

  buildFront(); buildLeft(); buildBack(); buildRight();
  for (const [x, z, l] of [[-1.4, -1.6, 2.6], [1.8, -0.4, 2.0], [-0.6, 2.9, 2.3], [2.6, 2.2, 1.6], [0.9, -3.1, 1.8]]) chain(x, z, l);
  /* cold light from the high windows + a hanging lamp */
  glow(1, 0x9ab0d8, 4, 3, 0, 4.6, 5.4, Math.PI, 0.12);
  { const l = new THREE.PointLight(0xffd8a0, 0.55, 9, 1.3); l.position.set(0.3, 3.6, 0.6); scene.add(l); zl(1, l);
    mesh(cy(0.012, 0.012, 1.6, 6), iron(), 0.3, HH - 0.8, 0.6); mesh(cy(0.16, 0.3, 0.22, 16, true), M(0x2a2c32, { metalness: 0.7, roughness: 0.4, side: THREE.DoubleSide }), 0.3, 3.85, 0.6);
    mesh(new THREE.SphereGeometry(0.07, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffe2b0, toneMapped: false }), 0.3, 3.75, 0.6); }
  buildDust(0xc8d0e0, 220, 11, 10);
}

function buildFront() {
  const Z = -5.5;
  exitDoor({ x: 0, z: Z, ry: Math.PI, leaf: 0x2a2d34, frame: 0x6a6e78, sign: 'EXIT' });
  /* barred wall on both sides of the gate */
  bars(-5.75, -1.25, Z + 0.22, 0, 4.4); bars(1.25, 5.75, Z + 0.22, 0, 4.4);
  for (const s of [-1, 1]) mesh(bx(0.3, 4.4, 0.3), iron(), s * 1.18, 2.2, Z + 0.2);
  mesh(bx(2.66, 0.3, 0.3), iron(), 0, 4.4, Z + 0.2);
  /* TIME PRIZON, cast steel above the gate (the O is a clock) */
  { const s = plane(steelSign('TIME PRIZON'), 4.6, 0.76, true, { roughness: 0.4, metalness: 0.6, emissive: 0x0c0c10 }); s.position.set(0, 4.95, Z + 0.12); scene.add(s);
    glow(1, 0xc8d0e8, 5, 1.2, 0, 4.95, Z + 0.08, 0, 0.1); }
  /* L6: the bolt lock on a post right of the gate */
  { const g = grp(1.75, 0, Z + 0.75, -0.2), ir = iron();
    mesh(bx(0.14, 1.3, 0.14), ir, 0, 0.65, 0, g);
    mesh(bx(0.42, 0.42, 0.22), M(0x2a2d34, { metalness: 0.7, roughness: 0.35 }), 0, 1.4, 0, g);
    const arrows = plane(tex(256, 256, (c, w, h) => { c.fillStyle = '#16181e'; c.fillRect(0, 0, w, h); c.fillStyle = '#d8b26a'; c.font = '700 84px "IBM Plex Sans KR"'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('↑', w / 2, 52); c.fillText('↓', w / 2, h - 46); c.fillText('←', 50, h / 2); c.fillText('→', w - 50, h / 2); c.beginPath(); c.arc(w / 2, h / 2, 30, 0, TAU); c.fill(); }), 0.34, 0.34, true, { roughness: 0.5 });
    arrows.position.set(0, 1.4, 0.115); g.add(arrows);
    for (let i = 0; i < 9; i++) { const l = mesh(new THREE.TorusGeometry(0.05, 0.014, 6, 14), rust(), -0.55 + i * 0.075, 1.45 + Math.sin(i / 8 * Math.PI) * -0.12, 0.05, g); l.rotation.y = i % 2 ? Math.PI / 2 : 0; }
    locks3d.L6 = { keypad: arrows };
    makeInteract(g, 'lock', 'L6', '철문 빗장', 1.95);
    collide(1.75, Z + 0.75, 0.5, 0.5); }
  /* L6 related: the floor directory, left of the gate */
  { const fr = framed(scene, imgTex('assets/floors.webp'), 1.28, 0.96, -3.2, 2.0, Z + 0.32, 0, 0x2a2d34, 0.05); fr.visible = false; props.L6 = { kind: 'fade', m: fr, drop: 0.25 }; }
  /* candles on the floor by the gate */
  for (const [x, z] of [[-1.6, Z + 0.7], [-1.9, Z + 0.9], [-0.95, Z + 0.8]]) candle(x, 0, z);
  { const l = new THREE.PointLight(0xffb060, 0.35, 3.2, 1.5); l.position.set(-1.5, 0.5, Z + 0.9); scene.add(l); zl(1, l); }
}

function buildLeft() {
  const X = -6;
  /* 0F: the stage with red curtains, spotlights and the c-lock sign */
  const SX = -3.95, SZ = -0.3;
  mesh(cy(1.85, 1.95, 0.32, 48), M(0x2a1a10, { roughness: 0.55 }), SX, 0.16, SZ);
  mesh(new THREE.TorusGeometry(1.86, 0.03, 8, 64), brass(), SX, 0.32, SZ).rotation.x = Math.PI / 2;
  collide(SX + 0.2, SZ, 3.6, 3.7);
  for (const z of [-2.55, 1.95]) { const c = mesh(bx(0.18, 4.0, 1.0), M(0x6a0e12, { roughness: 0.85 }), X + 0.15, 2.0, z); void c;
    for (let i = 0; i < 6; i++) mesh(cy(0.06, 0.06, 4.0, 8), M(0x560a0e, { roughness: 0.85 }), X + 0.26, 2.0, z - 0.42 + i * 0.17); }
  mesh(bx(0.2, 0.5, 5.6), M(0x4a0a0c, { roughness: 0.85 }), X + 0.15, 4.2, SZ);
  { const s = plane(neonSign('c-lock'), 1.7, 0.44, true, { emissive: 0x1a0c04, roughness: 0.6 }); s.position.set(X + 0.27, 3.55, SZ); s.rotation.y = Math.PI / 2; scene.add(s); }
  for (const z of [-1.4, 0.8]) { const g = grp(X + 0.4, 4.4, z, 0); mesh(cy(0.08, 0.12, 0.2, 12), M(0x1a1a1e, { metalness: 0.6 }), 0, 0, 0, g).rotation.z = -0.8;
    mesh(new THREE.CircleGeometry(0.07, 12), new THREE.MeshBasicMaterial({ color: 0xffe2b0, toneMapped: false }), 0.1, -0.08, 0, g).rotation.y = Math.PI / 2; }
  spot = new THREE.SpotLight(0xffd6a0, 1.1, 9, 0.62, 0.55, 1.2); spot.position.set(X + 0.6, 4.4, SZ); spot.target.position.set(SX, 0.3, SZ); scene.add(spot); scene.add(spot.target); zl(1, spot);
  /* round table on the stage with chairs: the TIME ISLAND table (L1) */
  { const g = grp(SX, 0.32, SZ, 0), wd = darkWood();
    mesh(cy(0.78, 0.78, 0.05, 40), wd, 0, 0.74, 0, g); mesh(cy(0.08, 0.1, 0.72, 10), wd, 0, 0.36, 0, g); mesh(cy(0.36, 0.4, 0.04, 20), wd, 0, 0.02, 0, g);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.3, ch = grp(Math.cos(a) * 1.08, 0, Math.sin(a) * 1.08, -a + Math.PI / 2, g);
      mesh(bx(0.38, 0.04, 0.38), wd, 0, 0.46, 0, ch); mesh(bx(0.38, 0.46, 0.04), wd, 0, 0.7, 0.18, ch);
      for (const [lx, lz] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) mesh(bx(0.03, 0.46, 0.03), wd, lx, 0.23, lz, ch); }
    /* the roster box */
    const box = grp(0.05, 0.765, 0.05, 0.4, g);
    mesh(bx(0.42, 0.2, 0.3), M(0x5a2a16, { roughness: 0.5 }), 0, 0.1, 0, box); mesh(bx(0.44, 0.03, 0.32), brass(), 0, 0.21, 0, box);
    const lab = plane(tex(512, 110, (c, w, h) => { c.fillStyle = '#ece2c8'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a2414'; c.font = '700 52px Cinzel, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TIME ISLAND', w / 2, h / 2 + 2); }), 0.26, 0.056, true);
    lab.position.set(0, 0.11, 0.152); box.add(lab);
    locks3d.L1 = padlock(box, 0.13, 0.05, 0.16, 0.36);
    candle(-0.35, 0.765, -0.25, g); candle(0.4, 0.765, -0.3, g);
    makeInteract(box, 'lock', 'L1', '원탁 명부함', 0.62); }
  /* the roster on a music stand at the stage's front edge (L1 clue) */
  { const g = grp(-2.45, 0.32, -1.85, -0.9), ir = iron();
    mesh(cy(0.015, 0.015, 1.0, 6), ir, 0, 0.5, 0, g); mesh(cy(0.18, 0.2, 0.02, 12), ir, 0, 0.01, 0, g);
    const top = grp(0, 1.05, 0, 0, g); top.rotation.x = -0.35; mesh(bx(0.5, 0.36, 0.02), ir, 0, 0, 0, top);
    const p = plane(imgTex('assets/members.webp'), 0.27, 0.35, true, { roughness: 0.9 }); p.position.set(0, 0.01, 0.012); top.add(p);
    makeInteract(g, 'clue', 'c_members', CLUES.c_members.title, 1.5); }
}

function buildBack() {
  const Z = 5.5;
  /* L2: steel locker, back-left */
  { const g = grp(-4.7, 0, Z - 0.35, Math.PI), st = M(0x4a5058, { metalness: 0.6, roughness: 0.4 });
    mesh(bx(0.9, 1.95, 0.55), st, 0, 0.975, 0, g);
    for (const s of [-1, 1]) { mesh(bx(0.42, 1.85, 0.02), M(0x56606a, { metalness: 0.6, roughness: 0.4 }), s * 0.22, 0.975, 0.28, g);
      for (let i = 0; i < 4; i++) mesh(bx(0.22, 0.02, 0.01), M(0x1a1c20), s * 0.22, 1.7 - i * 0.05, 0.295, g); }
    locks3d.L2 = padlock(g, 0.08, 1.05, 0.31, 0.5);
    const c = chain(0, 0, 0.6, 1.5); c.position.set(-0.05, 1.45, 0.32); g.add(c);
    makeInteract(g, 'lock', 'L2', '철제 사물함', 2.3);
    collide(-4.7, Z - 0.35, 1.0, 0.7); }
  /* the old TV on a cart (영상) */
  { const g = grp(-2.6, 0, Z - 0.55, Math.PI), wd = darkWood();
    mesh(bx(0.9, 0.55, 0.55), wd, 0, 0.32, 0, g); for (const [lx, lz] of [[-0.38, -0.22], [0.38, -0.22], [-0.38, 0.22], [0.38, 0.22]]) mesh(cy(0.03, 0.03, 0.06, 8), iron(), lx, 0.03, lz, g);
    mesh(bx(0.78, 0.6, 0.52), M(0x2a2620, { roughness: 0.5 }), 0, 0.9, 0, g);
    const sc = plane(tvNoise(), 0.6, 0.45, false); sc.position.set(-0.04, 0.9, 0.262); g.add(sc);
    mesh(cy(0.04, 0.04, 0.02, 12), M(0x888888, { metalness: 0.7 }), 0.32, 1.0, 0.27, g).rotation.x = Math.PI / 2;
    tvLight = new THREE.PointLight(0xa8c0ff, 0.35, 3, 1.5); tvLight.position.set(0, 0.9, 0.8); g.add(tvLight); zl(1, tvLight);
    makeInteract(g, 'clue', 'c_video', CLUES.c_video.title, 1.55);
    collide(-2.6, Z - 0.55, 1.0, 0.7); }
  /* L2 related: the TIME PRIZON tile plate on the back wall */
  { const fr = framed(scene, tilePlate(), 1.5, 0.7, -0.35, 2.15, Z - 0.05, Math.PI, 0x1a1c22, 0.06); fr.visible = false; props.L2 = { kind: 'fade', m: fr, drop: 0.25 }; }
  /* album shelf with three covers and a record player (BTS) */
  { const g = grp(1.9, 0, Z - 0.28, Math.PI), wd = darkWood();
    mesh(bx(1.3, 0.9, 0.42), wd, 0, 0.45, 0, g); mesh(bx(1.36, 0.04, 0.46), M(0x2a180c), 0, 0.92, 0, g);
    const pl = grp(-0.25, 0.94, 0, 0, g); mesh(bx(0.42, 0.1, 0.34), M(0x1a1410, { roughness: 0.4 }), 0, 0.05, 0, pl);
    rec = mesh(cy(0.14, 0.14, 0.01, 30), M(0x0a0a0a, { roughness: 0.25 }), 0, 0.11, 0, pl);
    mesh(cy(0.045, 0.045, 0.012, 16), M(0xd8b26a), 0, 0.115, 0, pl);
    mesh(bx(0.4, 0.03, 0.18), wd, 0, 1.45, -0.12, g);
    [['assets/bts1.webp', -0.15, 1], ['assets/bts2.webp', 0.25, 1], ['assets/bts3.webp', 0.48, 2]].forEach(([s, x, a]) => {
      const p = plane(imgTex(s), 0.3 * (a === 2 ? 1.6 : 1), 0.3 * (a === 2 ? 0.8 : 1), true, { roughness: 0.6 }); p.position.set(x + (a === 2 ? 0.05 : 0), 1.12 + (a === 2 ? 0.0 : 0.05), 0.05); p.rotation.x = -0.12; g.add(p); });
    makeInteract(g, 'clue', 'c_bts', CLUES.c_bts.title, 1.7);
    collide(1.9, Z - 0.28, 1.4, 0.6); }
  /* L4: record cabinet, back-right */
  { const g = grp(4.4, 0, Z - 0.32, Math.PI), wd = M(0x4a2a16, { roughness: 0.5 });
    mesh(bx(1.0, 1.3, 0.5), wd, 0, 0.65, 0, g);
    mesh(bx(0.86, 0.9, 0.02), new THREE.MeshStandardMaterial({ color: 0x1a1410, transparent: true, opacity: 0.6, roughness: 0.1 }), 0, 0.72, 0.26, g);
    for (let i = 0; i < 9; i++) mesh(bx(0.02, 0.32, 0.32), M([0x8a2a2a, 0xe8e0d0, 0xe090a0, 0x2a2a2a][i % 4]), -0.36 + i * 0.09, 0.48, 0, g);
    for (let i = 0; i < 8; i++) mesh(bx(0.02, 0.32, 0.32), M([0xf0a0b0, 0x8a8aa0, 0xe8d0a0, 0x3a3a5a][i % 4]), -0.32 + i * 0.09, 0.92, 0, g);
    locks3d.L4 = padlock(g, 0.0, 0.18, 0.27, 0.45);
    makeInteract(g, 'lock', 'L4', '레코드 진열장', 1.75);
    collide(4.4, Z - 0.32, 1.1, 0.7); }
  /* L4 related: the three transit pictures above the cabinet */
  { const fr = framed(scene, imgTex('assets/transit.webp'), 0.75, 1.0, 4.4, 2.45, Z - 0.05, Math.PI, 0x2a1a10, 0.04); fr.visible = false; props.L4 = { kind: 'fade', m: fr, drop: 0.25 }; }
}

function buildRight() {
  const X = 6;
  /* chalkboard with the Möbius strip and the Confucius saying (L6 pair) */
  { const g = grp(X - 0.05, 0, -1.6, -Math.PI / 2);
    mesh(bx(2.3, 1.35, 0.06), M(0x4a3420), 0, 2.05, 0, g);
    const b = plane(tex(1024, 600, (c, w, h) => { c.fillStyle = '#1e2a24'; c.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`; c.fillRect(Math.random() * w, Math.random() * h, 30, 2); } }), 2.18, 1.24, true, { roughness: 0.95 });
    b.position.set(0, 2.05, 0.035); g.add(b);
    const m1 = plane(imgTex('assets/mobius.webp'), 0.72, 0.72, true, { roughness: 0.8 }); m1.position.set(-0.6, 2.1, 0.04); g.add(m1);
    const m2 = plane(imgTex('assets/confucius.webp'), 1.05, 0.35, true, { roughness: 0.8 }); m2.position.set(0.45, 2.1, 0.04); g.add(m2);
    mesh(bx(2.3, 0.05, 0.12), M(0x4a3420), 0, 1.35, 0.06, g);
    makeInteract(g, 'clue', 'c_mobius', CLUES.c_mobius.title, 3.0); }
  poster({ x: X - 0.04, z: 0.75, ry: -Math.PI / 2, y: 2.25, w: 0.95, h: 1.27 });
  /* writer's desk with a lamp and books (L3) */
  { const g = grp(X - 0.5, 0, 2.85, -Math.PI / 2), wd = darkWood(), b = brass();
    mesh(bx(1.6, 0.06, 0.74), wd, 0, 0.78, 0, g);
    mesh(bx(0.5, 0.6, 0.66), wd, 0.5, 0.45, 0, g);
    mesh(bx(0.44, 0.16, 0.02), M(0x2a180c), 0.5, 0.62, 0.34, g); mesh(bx(0.1, 0.02, 0.02), b, 0.5, 0.62, 0.36, g);
    for (const [lx, lz] of [[-0.74, -0.32], [-0.74, 0.32]]) mesh(bx(0.06, 0.78, 0.06), wd, lx, 0.39, lz, g);
    locks3d.L3 = padlock(g, 0.62, 0.56, 0.36, 0.38);
    const r = rng(8); for (let i = 0; i < 5; i++) { const bk = mesh(bx(0.3, 0.05, 0.22), M([0x5a2a1a, 0x2a3a5a, 0x3a4a2a, 0x6a4a1a][i % 4], { roughness: 0.7 }), -0.45, 0.835 + i * 0.05, -0.15, g); bk.rotation.y = r() * 0.3; }
    for (let i = 0; i < 4; i++) { const p = mesh(bx(0.21, 0.003, 0.29), M(0xf2ece0), -0.02 + i * 0.02, 0.815 + i * 0.004, 0.1, g); p.rotation.y = i * 0.2 - 0.2; }
    mesh(cy(0.012, 0.012, 0.42, 6), b, 0.55, 1.0, -0.2, g); mesh(cy(0.08, 0.13, 0.14, 14, true), M(0x2a4a3a, { side: THREE.DoubleSide, emissive: 0x0a1a0a }), 0.55, 1.22, -0.2, g);
    const lt = new THREE.PointLight(0xffc070, 0.55, 3.2, 1.3); lt.position.set(0.55, 1.2, 0); g.add(lt); zl(1, lt);
    candle(-0.7, 0.81, 0.25, g);
    makeInteract(g, 'lock', 'L3', '책상 서랍', 1.4);
    collide(X - 0.5, 2.85, 0.85, 1.7); }
  /* arrows sheet pinned in the back-right corner (L3 pair) */
  { const g = framed(scene, imgTex('assets/arrows.webp'), 1.0, 0.56, X - 0.04, 1.75, 4.65, -Math.PI / 2, 0x2a1a10, 0.03); makeInteract(g, 'clue', 'c_arrows', CLUES.c_arrows.title, 0.5); }
  /* L3 related: the word cards above the desk */
  { const fr = framed(scene, imgTex('assets/words.webp'), 1.2, 0.8, X - 0.04, 2.35, 2.75, -Math.PI / 2, 0x2a1a10, 0.04); fr.visible = false; props.L3 = { kind: 'fade', m: fr, drop: 0.25 }; }
  /* map stand with a tablet (네이버 지도) */
  { const g = grp(3.4, 0, -3.75, -0.5), ir = iron();
    mesh(cy(0.02, 0.02, 1.05, 8), ir, 0, 0.52, 0, g); mesh(cy(0.2, 0.22, 0.03, 16), ir, 0, 0.015, 0, g);
    const top = grp(0, 1.08, 0, 0, g); top.rotation.x = -0.5; mesh(bx(0.44, 0.3, 0.02), M(0x111111, { roughness: 0.3 }), 0, 0, 0, top);
    const sc = plane(mapScreen(), 0.4, 0.27, false); sc.position.set(0, 0, 0.012); top.add(sc);
    const l = new THREE.PointLight(0x9af0c0, 0.18, 1.6, 1.5); l.position.set(0, 1.25, 0.3); g.add(l); zl(1, l);
    makeInteract(g, 'clue', 'c_map', CLUES.c_map.title, 1.55);
    collide(3.4, -3.75, 0.5, 0.5); }
  /* L5: the suitcase */
  { const g = grp(4.75, 0, -4.2, -0.35), lt = M(0x6a3a1e, { roughness: 0.55 }), b = brass();
    mesh(bx(0.8, 0.56, 0.3), lt, 0, 0.3, 0, g); mesh(bx(0.82, 0.04, 0.32), M(0x4a2612), 0, 0.42, 0, g);
    for (const s of [-1, 1]) mesh(bx(0.04, 0.58, 0.32), b, s * 0.3, 0.3, 0, g);
    mesh(new THREE.TorusGeometry(0.08, 0.015, 6, 16, Math.PI), M(0x2a180c), 0, 0.6, 0, g);
    const tag = plane(tex(256, 128, (c, w, h) => { c.fillStyle = '#ece2c8'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a2414'; c.font = '700 44px Cinzel'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('DAEJEON', w / 2, h / 2); }), 0.16, 0.08, true);
    tag.position.set(-0.2, 0.36, 0.16); g.add(tag);
    locks3d.L5 = padlock(g, 0.08, 0.28, 0.16, 0.42);
    makeInteract(g, 'lock', 'L5', '여행 가방', 1.05);
    collide(4.75, -4.2, 0.95, 0.6); }
  /* L5 related: the walking plan on the right wall near the map stand */
  { const fr = framed(scene, imgTex('assets/daejeon.webp'), 1.35, 0.9, X - 0.04, 2.05, -3.75, -Math.PI / 2, 0x2a1a10, 0.04); fr.visible = false; props.L5 = { kind: 'fade', m: fr, drop: 0.25 }; }
}

/* ---------------------------------------------------------------- per-frame */
function animate(t) {
  if (tvLight) tvLight.intensity = 0.28 + Math.sin(t * 17) * 0.05 + Math.sin(t * 5.3) * 0.04;
  if (spot) spot.intensity = 1.05 + Math.sin(t * 0.8) * 0.05;
  if (rec && rec.userData.spin) rec.rotation.y += 0.05;
}

/* ---------------------------------------------------------------- story scenes (pixel art) */
function makeScenes() {
  const pixG = api.pixG;
  const lampGlow = (x, y, r, col) => { r = Math.max(2, r); const gl = pixG.createRadialGradient(x, y, 1, x, y, r); gl.addColorStop(0, col); gl.addColorStop(1, 'rgba(0,0,0,0)'); pixG.fillStyle = gl; pixG.fillRect(x - r, y - r, r * 2, r * 2); };
  const barsP = (x0, x1, y0, y1, col = '#3a3d44') => { for (let x = x0; x <= x1; x += 8) P(col, x, y0, 2, y1 - y0); P(col, x0, y0 + 4, x1 - x0 + 2, 2); };
  const stamp = (x, y, s, col) => { P(col, x - 1, y - 1, s.length * 6 + 4, 11); P('#14100c', x, y, s.length * 6 + 2, 9); ptext(s, x + s.length * 3 + 1, y + 5, col, 6); };
  return {
    fail(t) {
      P('#14161c', 0, 0, PW, PH); P('#23262e', 0, 80, PW, 28);
      kid(92, 66, '#3a4a6a', '#1a120a', t, {});
      if (t > 0.3) stamp(14, 14, 'C급', '#d84a4a');
      if (t > 0.9) stamp(70, 10, '준우승', '#d8b26a');
      if (t > 1.5) stamp(134, 16, '불합격', '#d84a4a');
    },
    question(t) {
      P('#0e1014', 0, 0, PW, PH); lampGlow(96, 60, 40, 'rgba(120,140,180,.25)');
      kid(92, 70, '#3a4a6a', '#1a120a', t, {});
      if (t > 0.8) { P('#fff', 50, 30, 92, 12); ptext('나는 패배자인가?', 96, 36, '#1a1a1a', 6); }
    },
    tower(t) {
      P('#0c0d12', 0, 0, PW, PH);
      const labs = ['1F 외부', '0F 무대', '-1F 전의식', '-2F 무의식', '-3F 심연'];
      labs.forEach((s, i) => { P(i === 1 ? '#3a1a14' : '#1a1c24', 40, 8 + i * 19, 112, 17); barsP(42, 150, 8 + i * 19, 25 + i * 19, '#2a2d36'); ptext(s, 22 + 1, 17 + i * 19, '#c8c0a8', 5); });
      const fl = Math.min(4, Math.floor(t * 1.3)); kid(120, 10 + fl * 19, '#3a4a6a', '#1a120a', t, {});
    },
    voice(t) {
      P('#0e1014', 0, 0, PW, PH); lampGlow(96, 50, 30 + Math.sin(t * 2) * 4, 'rgba(255,220,160,.35)');
      kid(92, 70, '#3a4a6a', '#1a120a', t, { smile: t > 1.2 });
      for (let i = 0; i < 6; i++) { const a = t * 0.8 + i; P('#e8d6a8', 96 + Math.cos(a) * 40, 52 + Math.sin(a) * 22, 2, 2); }
    },
    cell(t) {
      P('#0c0d12', 0, 0, PW, PH); P('#1c1e24', 0, 80, PW, 28);
      lampGlow(96, 50, 34, 'rgba(255,220,160,.2)');
      kid(92, 68, '#3a4a6a', '#1a120a', t, { back: true });
      const o = Math.min(40, Math.max(0, (t - 1.2) * 26)); barsP(40 - o, 92 - o, 10, 86); barsP(100 + o, 152 + o, 10, 86);
    },
    out(t) {
      const g = pixG.createLinearGradient(0, 0, 0, PH); g.addColorStop(0, '#4a6a9a'); g.addColorStop(0.55, '#e8c890'); g.addColorStop(1, '#3a3a3a'); pixG.fillStyle = g; pixG.fillRect(0, 0, PW, PH);
      lampGlow(96, 46, 30, 'rgba(255,245,220,.9)');
      barsP(4, 30, 0, PH, '#22242a'); barsP(162, 188, 0, PH, '#22242a');
      kid(92, 88 - Math.min(26, t * 7), '#3a4a6a', '#1a120a', t, { back: true, armsUp: t > 1.6 });
      if (t > 1.0) { P('#fff', 54, 8, 84, 12); ptext('다시 시작하자', 96, 14, '#1a1a1a', 6); }
    },
  };
}

const ALL = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8', 'w9'];
BackStage.run({
  id: 'w10', week: 10, weekLabel: '최종장', title: 'TIME PRIZON', titleHTML: 'TIME <em>PRIZON</em>', tag: '내가 만든 내면의 감옥', docTitle: 'TIME PRIZON · 최종장',
  brand: 'TIME PRIZON',
  requires: ALL, requiresNote: '최종장은 1~9주차 방을 모두 탈출해야 도전할 수 있습니다.',
  poster: 'assets/poster.webp', posterAlt: 'TIME-PRIZON이라 적힌 거대한 원통형 철창 탑. 안쪽 무대에는 c-lock 간판 아래 원탁에 사람들이 둘러앉아 있고, 아래층에는 책상 앞에서 글을 쓰는 사람, 철창 문을 여는 사람, 깃발을 든 무리가 보인다. 멀리 섬 위의 성이 빛난다',
  introNote: '시리즈의 마지막 방입니다. 지나온 아홉 개의 방을 떠올리며, 내가 만든 감옥을 나가세요.',
  fonts: ['900 32px Cinzel', '700 32px Gaegu', '700 32px "Nanum Myeongjo"', '32px Bungee', '800 32px "JetBrains Mono"'],
  fontSample: 'TIME PRIZON c-lock TIME ISLAND DAEJEON EXIT NAVER 지도 자유다 1F 외부 0F 무대 -1F 전의식 -2F 무의식 -3F 심연 ∞ ↑↓←→ C급 준우승 불합격 나는 패배자인가? 다시 시작하자 TIMEPRZON 0123456789',
  sky: 0x07080b, fog: [9, 22], exposure: 1.18,
  player: { x: 0.3, z: 3.9, yaw: 0, pitch: -0.02 },
  bounds: [-5.65, 5.65, -5.1, 5.15],
  locks: LOCKS, clues: CLUES, related: RELATED, captions: CAPTIONS,
  cut: {
    L2: { at: [-0.35, 2.15, 5.42], view: [-0.35, 1.75, 2.4], color: 0xc8d0e8 },
    L3: { at: [5.92, 2.35, 2.75], view: [3.2, 1.8, 2.2], color: 0xffd98a },
    L4: { at: [4.4, 2.45, 5.42], view: [3.4, 1.7, 2.4], color: 0xffd98a },
    L5: { at: [5.92, 2.05, -3.75], view: [3.0, 1.75, -2.4], color: 0x9af0c0 },
    L6: { at: [-3.2, 2.0, -5.15], view: [-2.2, 1.75, -2.2], color: 0xc8d0e8 },
  },
  focus: {
    L1: [[-3.9, 4.8, 0.6], [-3.9, 1.2, -0.25]], L2: [[-4.4, 4.8, 3.6], [-4.7, 1.2, 5.1]], L3: [[4.2, 4.8, 2.8], [5.4, 0.9, 2.85]],
    L4: [[4.0, 4.8, 3.6], [4.4, 0.8, 5.1]], L5: [[4.2, 4.6, -2.8], [4.75, 0.4, -4.2]], L6: [[1.4, 4.8, -3.0], [1.75, 1.4, -4.75]],
    start: [[0, 4.8, -1.2], [0, 2.0, -5.3]],
  },
  focusIntensity: 0.85,
  prologue: [
    { scene: 'fail', text: '혹평, 무관, 낙방. TIME ISLAND에서 C급 평가를 받고, GCL에서 여러번 우승에 실패하고, 수 년 간 시험에서 떨어졌다.' },
    { scene: 'question', text: '나는 패배자인가? 그러고 싶지 않다. 내가 해온 것이 진정으로 무가치한 것은 아니지 않을 것이다. 그래야만 한다.' },
    { scene: 'tower', text: '그래, 내가 거쳐온 삶의 의미를 돌아보자. 나를 포함한 현대인의 삶을 반영하는 4가지 삶의 무대 공간과, 외부(1F)-무대(0F)-전의식(-1F)-무의식(-2F)-심연(-3F)로 이뤄진 마음의 여정을 돌아 보았다.' },
    { scene: 'voice', text: '그랬더니 나의 내면에서 이런 목소리가 들려왔다. 너의 청춘은 있는 그대로 아름답단다. (화양연화) 너의 주변에는 좋은 친구들이 있단다. (마! 친구아이가)' },
    { scene: 'voice', text: '네가 해온 것들이 다 누적되어 그것 자체로 의미가 있단다. (그대로 남아있네) 너의 방어기제는 너를 보호하는 것이 아니라, 너를 가로막고 있다.' },
    { scene: 'cell', text: '또 실패해도 괜찮으니, 다시 한 번 도전의 문을 열어 보자. (끝까지 수고했어 이제 나가자.)' },
    { scene: 'cell', text: "그래 내가 만든 내면의 감옥, TIME PRIZON을 이제는 떠나는 거야. 무대에서 얻은 이 마음을 잊지 말고 '다시 시작하자.'" },
  ],
  epilogue: [
    { scene: 'cell', text: '빗장이 풀렸다. 내가 만든 감옥의 문은, 처음부터 안에서 열 수 있었다.' },
    { scene: 'out', text: "혹평도, 무관도, 낙방도 전부 나의 무대였다. 이 마음을 잊지 말고, '다시 시작하자.'" },
  ],
  scenes: makeScenes,
  exitCaption: 'TIME PRIZON의 철문이 열렸다. 다시 시작하러, 밖으로 나간다.',
  finalGoal: '철문 빗장이 풀렸습니다. 앞쪽 철문으로 나가세요.',
  build() { buildRoom(); },
  animate(t) { animate(t); },
  onSolved(L) { if (L.id === 'L4' && rec) rec.userData.spin = true; },
});
})();
