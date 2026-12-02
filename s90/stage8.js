/* Stage 90 — 8단계 문제. Source: the 8단계 problem cards (stage90.zip folder 8, 1~50.png, some numbers unused).
   Answers are salted hashes (S90.hash).
   수리 (컴플릿 수식피라미드, from 데블스 플랜: 데스룸): pick 3 cells, the first cell's sign is ignored, × ÷ first.
     "컴플릿" = find every combination that makes the target (5 of them), one wrong combination fails.
   타자: the card text is written backwards and typed as shown; a card line break may or may not be a space.
   암호 has no wrong-answer rule on the card, so it can be resubmitted within the time.
   반응 (퐁당퐁당): 1초 → 1.5초 with syllable buttons, like 7단계 고백점프.
   보스 (TIME RACE): CU price order 츄파춥스 → 미쯔 → 왕꿈틀이 → 마이구미 제로 (agent's research, low confidence).
   보상/패널티: 슈뢰딩거의 상자 희망편(성공) / 절망편(실패) — used before the 9단계 boss. */
(() => {
const W = (word, marks) => `<div class="wd-row">${[...marks].map(c => `<i class="wd-${c}"></i>`).join('')}<span>${word}</span></div>`;

(window.S90_STAGES = window.S90_STAGES || {})[8] = {
  no: 8,
  bossReward: 'box',
  missions: {
    행운: {
      kind: 'dicesum', lv: 8, name: '주사위 3개 합 맞추기', count: 3, pick: 2,
      brief: '주사위 3개의 예상 합계 숫자 2개(3~18)를 직접 고른 뒤, 주사위 3개를 굴려 합이 고른 숫자 중 하나면 성공.',
      rules: ['제한 시간 없음', '숫자 2개 선택 (3~18)', '합이 고른 숫자면 성공'],
    },
    수리: {
      kind: 'pyramid', lv: 8, time: 30, name: '컴플릿 수식피라미드', target: 68, need: 5,
      brief: '피라미드에서 칸 3개를 순서대로 골라 Target 68을 만듭니다. 첫 칸의 부호는 무시하고, 곱셈·나눗셈을 먼저 계산합니다. 가능한 조합을 모두(컴플릿) 찾으면 성공, 틀린 조합을 내면 실패.',
      rules: ['제한 시간 30초', '1회 오답 시 실패', '조합 5개 모두 찾기'],
      cells: [
        { id: 'A', op: '×', n: 7, row: 0 },
        { id: 'B', op: '+', n: 9, row: 1 }, { id: 'C', op: '+', n: 11, row: 1 },
        { id: 'D', op: '−', n: 13, row: 2 }, { id: 'E', op: '+', n: 8, row: 2 }, { id: 'F', op: '×', n: 14, row: 2 },
        { id: 'G', op: '×', n: 11, row: 3 }, { id: 'H', op: '×', n: 5, row: 3 }, { id: 'I', op: '÷', n: 5, row: 3 }, { id: 'J', op: '−', n: 12, row: 3 },
      ],
      exHTML: `<div class="ex"><div class="ex-h">예시</div><p class="ex-cap">B → A → C 를 고르면 <b>9 × 7 + 11 = 74</b> (B의 +는 무시, × 먼저)</p></div>`,
      reveal: 'DCH (13 + 11 × 5) · HBA (5 + 9 × 7) · IBA (5 + 9 × 7) · JEA (12 + 8 × 7) · JHE (12 × 5 + 8)',
    },
    타자: {
      kind: 'typing', lv: 8, time: 20, once: true,
      brief: '화면에 나오는 문장을 보이는 그대로(거꾸로 쓴 채로) 입력하고 제출합니다. 틀린 채로 제출하면 실패.',
      rules: ['제한 시간 20초', '1회 오답 시 실패', '화면 그대로 입력', '줄바꿈 자리는 띄어쓰기 자유'],
      text: '.다있 이들것 런그 튼무아 라더였\n뭐 또 구창화대밀비 ,크뱅티 ,노지\n카 ,룸이놀 탑계시 든만 이인주 의\nkcol-c 는에드랜일아 emit',
    },
    암호: {
      kind: 'answer', lv: 8, time: 50, retry: true,
      brief: '워들처럼 표시된 단서로 다섯 글자 영어 단어를 찾습니다. 카드에 오답 조건이 없어 시간 안에 다시 낼 수 있습니다.',
      rules: ['제한 시간 50초', '틀리면 시간 안에 다시'],
      html: `<p class="q">자리가 일치하면 🟢, 단어엔 있으나 자리가 다르면 🟡, 아무것도 없으면 ⚫. 정답 단어는?</p>
        <div class="wd">${W('habit', 'kyykk')}${W('Stand', 'kkykg')}${W('Catch', 'kykkk')}${W('steel', 'kkgkk')}${W('?????', 'ggggg')}</div>`,
      placeholder: '영어 단어', hash: '1vgoqjz', reveal: 'BREAD',
    },
    눈치: {
      kind: 'answer', lv: 8, time: 5, once: true, numeric: true,
      brief: '짧은 문제입니다. 빨리 읽고 답하세요.',
      rules: ['제한 시간 5초', '1회 오답 시 실패'],
      html: `<p class="q big">야구 배트와 야구공을 합친 가격은 11,000원입니다.<br>야구 배트가 야구공보다 10,000원 비싸다면<br>야구공의 가격은 얼마입니까?</p>`,
      placeholder: '가격', hash: ['aajt5m', 'iobe5o', '1o2vcms'], reveal: '500원 (공 500원 + 배트 10,500원)',
    },
    두뇌: {
      kind: 'answer', lv: 8, time: 15, once: true, numeric: true,
      brief: '조건을 모두 만족하는 세 자리 수를 찾습니다.',
      rules: ['제한 시간 15초', '1회 오답 시 실패'],
      html: `<p class="q big">어떤 세 자리 자연수는<br>각 자리 숫자의 합이 15이고<br>백의 자리 &gt; 십의 자리 &gt; 일의 자리이며<br>7의 배수일 때 그 수는 무엇인가?</p>`,
      placeholder: '숫자', hash: '1vidi6c', reveal: '861 (8 + 6 + 1 = 15, 8 > 6 > 1, 7 × 123)',
    },
    반응: {
      kind: 'pongdang', lv: 8, name: '퐁당퐁당돌을던지자', turnTime: 1.5, need: 5, phrase: '퐁당퐁당돌을던지자누나몰래돌을던지자',
      brief: '구절의 한 음절이 "퐁-"처럼 나오면 다음 음절, "-당"처럼 나오면 이전 음절을 누릅니다. 다음·이전 음절이 둘이면 둘 다 누릅니다. 쉬지 않고 5번 연속 맞히면 성공.',
      rules: ['제시어마다 1.5초 (카드 1초)', '5번 연속 성공', '틀리면 즉시 실패'],
      exHTML: `<div class="ex"><div class="ex-h">예시</div><p class="ex-cap"><b>퐁-</b> → 당 · <b>-당</b> → 퐁 · <b>당-</b> → 퐁, 돌 (둘 다)</p></div>`,
    },
    순서: {
      kind: 'order', lv: 8, time: 30,
      brief: '보기를 기준에 맞는 순서대로 나열합니다. 검색해도 됩니다.',
      rules: ['제한 시간 30초', '1회 제출 시 종료', '검색 허용'],
      html: `<p class="q">한화 5만원, 1만원, 5천원, 1천원 지폐에 들어가는 위인을 <b>출생년도가 오래된 순서대로</b> 나열하시오.</p>`,
      items: ['신사임당', '세종대왕', '이이', '이황'],
      hash: 'ma96b3', reveal: '세종대왕(1397) → 이황(1501) → 신사임당(1504) → 이이(1536)',
    },
    지식: {
      kind: 'answer', lv: 8, time: 10, once: true,
      brief: '설명을 읽고 무엇인지 맞힙니다.',
      rules: ['제한 시간 10초', '1회 오답 시 실패'],
      html: `<p class="q big">복이 오거나 안 오거나를 뜻하며,<br>'사람의 운수'를 일컫는 말</p>`,
      placeholder: '정답', hash: ['14v9eg9', '13cf17o'], reveal: '복불복 (福不福)',
    },
    보스: {
      kind: 'timerace', lv: 8, time: 66, name: '슈뢰딩거의 고양이 · TIME RACE',
      brief: '66초 안에 행운·순서·타자·수리·지식 5개 미션을 모두 완수하면 성공. 5개가 한꺼번에 공개되고, 무엇부터 할지는 자유. 여러 번 제출해도 되지만 마지막 제출만 인정됩니다.',
      rules: ['제한 시간 66초', '5개 모두 완수', '마지막 제출만 인정', '패스·아이템 사용 불가'],
      exHTML: `<div class="ex"><div class="ex-h">연습 문제</div>
        <p class="ex-cap"><b>행운</b> 2명 사다리, 성공 나올 때까지 · <b>순서</b> 월드컵 우승 많은 순 → 브라질 · 이탈리아 · 스페인 · 한국 · <b>수리</b> 0.1 × 1 × 0.1 ÷ 1 × 10 × 0 = 0</p>
        <p class="ex-cap"><b>타자</b> 참깨빵 위에 순쇠고기 패티 두 장 특별한 소스 양상추 치즈 피클 양파까지 빠라라빠박 · <b>지식</b> 직각삼각형 빗변의 제곱 = 두 변 제곱의 합 → 피타고라스 정리</p></div>`,
      tasks: [
        { key: '행운', type: 'spin', win: 1, lose: 1 },
        { key: '순서', type: 'order', html: '<p class="q">CU 기준 <b>저렴한 순서</b></p>', items: ['미쯔', '왕꿈틀이', '츄파춥스', '마이구미 제로'], hash: '5oqc0r' },
        { key: '타자', type: 'typing', text: '슈뢰딩거의 고양이는 고양이일까 야옹이일까 애용일까 냐옹일까요 혹은 알짜고앵이 일수도 있겠군요' },
        { key: '수리', type: 'answer', html: '<p class="q big">(33 ÷ 3 + 30 × 0.3 + 5) × 3 − 6 ÷ 3</p>', placeholder: '숫자', numeric: true, hash: '1br8q5x' },
        { key: '지식', type: 'answer', html: '<p class="q">익숙한 단어, 글자, 사물 등을 반복해서 보거나 집중했을 때, 그것이 갑자기 낯설게 느껴지는 현상</p>', hash: ['ba0x6m', '16emxr1', '14ivj9e', '830in', 'll70kl'] },
      ],
      reveal: '순서 츄파춥스 → 미쯔 → 왕꿈틀이 → 마이구미 제로 · 수리 73 · 지식 게슈탈트 붕괴',
    },
  },
};
})();
