/* Stage 90 — 6단계 문제. Source: the 6단계 problem cards (stage90.zip folder 6, 1~30.png).
   Answers are salted hashes (S90.hash).
   암호: the card writes green as "7 20 5 5 14"; r is 18, so the card is shown fixed (7 18 5 5 14).
   반응 (금지 베스킨라빈스 31): the "same count as the opponent's last turn" ban binds both sides; the player starts,
   the captain plays the solved game (the first player can always win with the right moves).
   보스 (크로노스 · 파이브 코드): the hidden rule is the number of ㅇ in the Korean (Sino) reading of the five numbers. */
(() => {
const DIGIT = ['영', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'], SMALL = ['', '십', '백', '천'], BIG = ['', '만', '억'];
/* "105" → 백오, "10000" → 만, "0" → 영 (up to 12 digits) */
const read = s => {
  if (/^0+$/.test(s)) return DIGIT[0];
  const groups = [];
  for (let i = s.length; i > 0; i -= 4) groups.unshift(s.slice(Math.max(0, i - 4), i).padStart(4, '0'));
  return groups.map((g, gi) => {
    let part = '';
    [...g].forEach((c, i) => { const d = +c, p = 3 - i; if (d) part += (d === 1 && p > 0 ? '' : DIGIT[d]) + SMALL[p]; });
    if (!part) return '';
    const unit = BIG[groups.length - 1 - gi];
    return (unit === '만' && part === '일' ? '' : part) + unit;
  }).join('');
};
/* ㅇ as initial (index 11) or final (index 21) consonant */
const ieung = w => [...w].reduce((a, ch) => { const c = ch.charCodeAt(0) - 0xac00; return c < 0 || c > 11171 ? a : a + (Math.floor(c / 588) === 11) + (c % 28 === 21); }, 0);

(window.S90_STAGES = window.S90_STAGES || {})[6] = {
  no: 6,
  bossReward: 'chronos',
  missions: {
    행운: {
      kind: 'ladder', lv: 6, name: '사다리 타기 2', n: 5, win: 2,
      brief: '톡방 전원(5명)이 사다리를 탑니다. 아래 칸은 성공 2개 · 실패 3개. 내 줄이 성공에 닿으면 성공.',
      rules: ['제한 시간 없음', '1회', '내가 성공이면 성공'],
    },
    수리: {
      kind: 'answer', lv: 6, time: 25, once: true, numeric: true,
      brief: '수열의 규칙을 찾아 A + B를 구합니다. 숫자로 답하세요.',
      rules: ['제한 시간 25초', '1회 오답 시 실패'],
      html: `<p class="q">다음 규칙을 만족할 때, A + B의 값은?</p><p class="q big">13 → 4 → 17 → 21 → A → 59 → B</p>`,
      placeholder: '숫자', hash: 'pygacm', reveal: '135 (앞의 두 수의 합: A = 17 + 21 = 38, B = 38 + 59 = 97)',
    },
    타자: {
      kind: 'typing', lv: 6, time: 20, once: true,
      brief: '화면에 나오는 문장을 그대로 입력하고 제출합니다. 이상한 띄어쓰기까지 똑같이! 틀린 채로 제출하면 실패.',
      rules: ['제한 시간 20초', '1회 오답 시 실패', '줄바꿈 자리는 띄어쓰기 자유'],
      text: '정 말 로죄 송한 데제가 지 금가\n는중 이라서 요 조 금만 기 다려주\n시면 감 사하겠 습니다.',
    },
    암호: {
      kind: 'answer', lv: 6, time: 40, once: true,
      brief: '단어와 숫자의 규칙을 찾아 마지막 단어의 숫자를 입력합니다.',
      rules: ['제한 시간 40초', '1회 오답 시 실패'],
      html: `<div class="numgrid"><p>8 9          → hi</p><p>2 5 5        → bee</p><p>7 18 5 5 14  → green</p><p>? ? ? ? ?    → start</p></div>`,
      placeholder: '숫자 5개 (띄어쓰기로 구분)', hash: ['1b8tntt', 'a2aylb'], reveal: '19 20 1 18 20 (알파벳 순서: a=1 … z=26)',
    },
    눈치: {
      kind: 'answer', lv: 6, time: 5, once: true, numeric: true,
      brief: '짧은 문제입니다. 빨리 읽고 답하세요.',
      rules: ['제한 시간 5초', '1회 오답 시 실패'],
      html: `<p class="q big">100m 달리기에서 1등은 10초,<br>꼴찌는 20초가 걸렸습니다.<br>꼴찌는 1등보다 몇 미터를 더 달렸습니까?</p>`,
      placeholder: '숫자', hash: ['1cc7yvl', '1p1sb4e', 'v8blu2', '1waid21', 'pz38ep', '1fifn3b', '1lbjd52', 'f8j6da', '1y0r9df', 'rpttkb', '1jrvyeu'],
      reveal: '0m (둘 다 100m를 달렸습니다)',
    },
    두뇌: {
      kind: 'answer', lv: 6, time: 30, once: true, numeric: true,
      brief: '조건을 모두 만족하는 배치를 찾아 E의 숫자를 맞힙니다.',
      rules: ['제한 시간 30초', '1회 오답 시 실패'],
      html: `<p class="q">1부터 6까지의 숫자 카드를 A~F에 하나씩 배치한다.</p><p class="q big">A + B = 9<br>C + D = 7<br>E &gt; A</p><p class="q">모두 만족할 때, E에 놓이는 숫자는?</p>`,
      placeholder: '숫자', hash: '1dg6dnh', reveal: '4 (A+B=9는 3·6, C+D=7은 2·5, 남은 1·4 중 E > A=3이므로 E=4)',
    },
    반응: {
      kind: 'baskin', lv: 6, name: '금지 베스킨라빈스 31', turnTime: 5, lose: 31, max: 3, first: 'me', noRepeat: true,
      brief: '캡틴과 베스킨라빈스 31. 당신이 먼저, 한 번에 1~3개의 연속된 숫자를 부릅니다. 직전에 상대가 부른 개수와 똑같은 개수는 부를 수 없습니다(캡틴도 마찬가지). 31을 부르거나 개수 룰을 어기면 패배.',
      rules: ['선턴 스타트', '한 번에 1~3개', '상대가 직전에 부른 개수 금지', '각 차례 5초'],
    },
    순서: {
      kind: 'order', lv: 6, time: 30,
      brief: '보기를 기준에 맞는 순서대로 나열합니다. 검색해도 됩니다.',
      rules: ['제한 시간 30초', '1회 제출 시 종료', '검색 허용'],
      html: `<p class="q">태양계 행성들을 <b>크기(반지름)가 큰 순서대로</b> 나열하시오.</p>`,
      items: ['금성', '수성', '지구', '화성'],
      hash: '1osguoo', reveal: '지구(6,371km) → 금성(6,052km) → 화성(3,390km) → 수성(2,440km)',
    },
    지식: {
      kind: 'answer', lv: 6, time: 10, once: true,
      brief: '설명을 읽고 무엇인지 맞힙니다.',
      rules: ['제한 시간 10초', '1회 오답 시 실패'],
      html: `<p class="q big">작품에서 중요해 보이지만<br>실제 사건의 해결이나 전개에는<br>큰 영향을 주지 않는 장치</p>`,
      placeholder: '정답', hash: ['13bbtga', '1ibyf5q', 'chfemi', '1bcchjt', '1ohsxio', '14byt4f', 'mon45i'], reveal: '맥거핀 (MacGuffin)',
    },
    보스: {
      kind: 'fivecode', lv: 6, time: 180, name: '크로노스 · 파이브 코드', queries: 4, tests: 3,
      brief: '숫자 5개를 말하면 크로노스가 숨은 수식의 결과값을 알려 줍니다. 최대 4번 물어본 뒤, 규칙을 찾아 테스트 3줄의 결과값을 모두 맞히면 성공.',
      rules: ['제한 시간 3분 (정답 제출 포함)', '숫자 말하기 최대 4번', '숫자 길이 제한 없음 (최대 12자리)', '정답 제출 1회', '패스·아이템 사용 불가'],
      exHTML: `<div class="ex"><div class="ex-h">예시</div><p class="ex-cap">규칙이 <b>홀수의 개수</b>라면 → 1 2 3 4 5 = <b>3</b></p>
        <div class="ex-how"><b>방법</b> 숫자 5칸을 채워 ‘숫자 말하기’ → 결과값이 기록됩니다. 규칙을 찾았으면 테스트 3줄에 결과값을 적고 ‘정답 제출’. (실제 규칙은 예시와 다릅니다)</div></div>`,
      f: nums => nums.reduce((a, x) => a + ieung(read(x)), 0),
      explain: nums => nums.map(read).join(' '),
      reveal: '숫자를 한글로 읽었을 때 ㅇ의 개수 (영 = 2개, 일·이·오·육 = 1개, 삼·사·칠·팔·구 = 0개)',
    },
  },
};
})();
