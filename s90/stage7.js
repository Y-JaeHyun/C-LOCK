/* Stage 90 — 7단계 문제. Source: the 7단계 problem cards (stage90.zip folder 7, 1~29.png).
   Answers are salted hashes (S90.hash).
   행운 (업다운): "표적 숫자보다 크면 업" is read the usual way — my number below the target → UP.
   두뇌 (한붓그리기): the card points at an outside app level; these three figures were made for the web
   (grid dots, one diagonal per cell at most, exactly two odd dots → a one-stroke path exists).
   반응 (고백점프): 1초 → 1.5초 with buttons; surviving 20 of my turns wins.
   암호 and 보스 have no wrong-answer rule on the card, so they can be resubmitted within the time. */
(() => {
const FIGURES = [
  { R: 3, C: 3, E: [[0, 1], [0, 3], [1, 2], [1, 4], [2, 5], [3, 4], [3, 6], [4, 5], [4, 7], [5, 8], [6, 7], [7, 8], [0, 4], [1, 5], [3, 7], [4, 8]] },
  { R: 3, C: 4, E: [[0, 1], [0, 4], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 8], [5, 6], [5, 9], [6, 7], [6, 10], [7, 11], [9, 10], [10, 11], [1, 4], [1, 6], [5, 8], [5, 10], [7, 10]] },
  { R: 4, C: 3, E: [[0, 1], [0, 3], [1, 2], [1, 4], [2, 5], [3, 4], [3, 6], [4, 7], [5, 8], [6, 7], [6, 9], [7, 8], [7, 10], [8, 11], [9, 10], [10, 11], [1, 3], [1, 5], [4, 8], [6, 10]] },
];

(window.S90_STAGES = window.S90_STAGES || {})[7] = {
  no: 7,
  bossReward: 'caesar',
  missions: {
    행운: {
      kind: 'updown', lv: 7, name: '업다운 게임', max: 100, tries: 5,
      brief: '1~100 중 숨은 숫자 1개를 5번 안에 맞히면 성공. 틀릴 때마다 내 숫자가 표적보다 작으면 UP, 크면 DOWN을 알려 줍니다.',
      rules: ['제한 시간 없음', '5번 안에 맞히기', '작으면 UP · 크면 DOWN'],
    },
    수리: {
      kind: 'equation', lv: 7, time: 40, once: true, target: 32, numbers: [2, 4, 10, 15, 16], ops: true, parens: true,
      brief: '숫자 다섯 개와 + − × ÷, 괄호를 모두 써서 32를 만듭니다. 계산이 틀린 식을 내면 실패.',
      rules: ['제한 시간 40초', '1회 오답 시 실패', '숫자 5개 · + − × ÷ · 괄호 모두 사용'],
      html: `<p class="q">숫자 <b>2, 4, 10, 15, 16</b>과<br>연산 기호(+, −, ×, ÷), 괄호를 <b>모두</b> 활용하여<br><b class="tgt">32</b>를 완성하시오.</p>`,
      reveal: '예: (15 × 4 − 16) ÷ 2 + 10 = 32 · (15 − 16 ÷ 4) × 2 + 10 = 32',
    },
    타자: {
      kind: 'typing', lv: 7, time: 20, once: true,
      brief: '화면에 나오는 문장을 그대로 입력하고 제출합니다. 기호까지 똑같이! 틀린 채로 제출하면 실패.',
      rules: ['제한 시간 20초', '1회 오답 시 실패', '띄어쓰기·기호까지 똑같이'],
      text: '<한정특가> 100% 국내산 무농약 햇고춧가루(500g) + 참기름(300ml) 세트가 단돈 39,900원! (계좌이체 시 10% 할인)',
    },
    암호: {
      kind: 'answer', lv: 7, time: 40, retry: true,
      brief: '암호를 풀어 원래 단어를 입력합니다. 카드에 오답 조건이 없어 시간 안에 다시 낼 수 있습니다.',
      rules: ['제한 시간 40초', '틀리면 시간 안에 다시'],
      html: `<p class="q big" style="letter-spacing:.2em">어사지섬</p>`,
      placeholder: '정답', hash: ['j9om9n', '1hx8n1'], reveal: '서바이벌 (자음을 한 칸씩 되돌리기: ㅇ→ㅅ, ㅅ→ㅂ, ㅈ→ㅇ, ㅁ→ㄹ)',
    },
    눈치: {
      kind: 'answer', lv: 7, time: 15, once: true, contains: true,
      brief: '짧은 추리 문제입니다. 이유를 짧게 쓰세요. (핵심만 맞으면 정답)',
      rules: ['제한 시간 15초', '1회 오답 시 실패'],
      html: `<p class="q">어느 낚시 모임에 아버지로 불리는 사람 2명과<br>아들로 불리는 사람 2명이 있었습니다.<br>그들이 각각 물고기를 한 마리씩 잡았을 때,<br>물고기는 총 3마리였습니다.</p><p class="q big">왜 3마리일까요?</p>`,
      placeholder: '이유 (짧게)',
      hash: ['1bidonn', '8vfjgo', '95dp3z', '19sgdk7', '2dteno', 'bsf9yx', '75gfsg', '1s98zn7', '1ynh1p', '1ayuggn', '7p3omd', 'uy1e1b'],
      reveal: '할아버지 · 아버지 · 아들, 3대 3명이라서 (가운데 사람은 아버지이자 아들)',
    },
    두뇌: {
      kind: 'oneline', lv: 7, time: 60, name: '한붓그리기', rounds: FIGURES,
      brief: '점과 선으로 된 도형을, 모든 선을 정확히 한 번씩만 지나도록 한 번에 그립니다. 막히면 처음부터 다시 그려도 됩니다.',
      rules: ['제한 시간 60초', '모든 선을 한 번씩', '다시 그리기 무제한'],
    },
    반응: {
      kind: 'gobackjump', lv: 7, name: '고백점프', turnTime: 1.5, turns: 20,
      brief: '캡틴과 369 게임. 당신이 먼저 1부터. 3·6·9가 들어간 숫자 차례엔 숫자 대신 고(그대로) · 백(방향 반대) · 점프(다음 숫자 건너뜀) 중 하나를 고릅니다. 규칙을 어기거나 시간이 지나면 패배, 내 차례 20번을 버티면 승리.',
      rules: ['선턴 스타트', '차례당 1.5초 (카드 1초)', '내 차례 20번 버티면 성공'],
      exHTML: `<div class="ex"><div class="ex-h">예시</div><p class="ex-cap">1 → 2 → <b>고!</b>(3) → 4 → 5 → <b>백!</b>(6) → 5 → 4 → <b>점프!</b>(3) → 1 → 2 …</p></div>`,
    },
    순서: {
      kind: 'order', lv: 7, time: 30,
      brief: '보기를 기준에 맞는 순서대로 나열합니다. 검색해도 됩니다.',
      rules: ['제한 시간 30초', '1회 제출 시 종료', '검색 허용'],
      html: `<p class="q">다음 한자 성씨(姓氏)의 <b>대한민국 인구수가 많은 순서대로</b> 나열하시오.</p>`,
      items: ['배', '안', '양', '한'],
      hash: '4okr8m', reveal: '한(약 77만) → 안(약 69만) → 양(약 46만) → 배(약 40만) · 2015 인구주택총조사',
    },
    지식: {
      kind: 'answer', lv: 7, time: 10, once: true,
      brief: '설명을 읽고 무엇인지 맞힙니다.',
      rules: ['제한 시간 10초', '1회 오답 시 실패'],
      html: `<p class="q big">하려는 일이 자신이 원하는 방향과 반대로,<br>안 좋은 쪽으로만 꼬이고 진행되는 현상</p>`,
      placeholder: '정답', hash: ['y7ngsr', 'bv4wkl', 't3z1qj', '1kqbiwk'], reveal: '머피의 법칙',
    },
    보스: {
      kind: 'multi', lv: 7, time: 180, name: '카이사르 · 암호문 해석', retry: true,
      brief: '괄호 속 숫자가 열쇠인 암호문 세 개를 풀고, 마지막 질문까지 네 칸을 모두 정확히 입력하면 성공.',
      rules: ['제한 시간 3분', '4칸 모두 정답', '틀리면 시간 안에 다시', '패스·아이템 사용 불가'],
      html: `<p class="q">암호문을 해석하시오</p><div class="numgrid"><p>KDF (1)</p><p>BME (2)</p><p>LTI (3)</p></div>`,
      fields: [
        { label: 'KDF', placeholder: '영어 단어', hash: ['1tlqdf9', 'gg8goi', '14cg8s3'] },
        { label: 'BME', placeholder: '영어 단어', hash: ['etvl9v', '1jxa0yt', '15zymce'] },
        { label: 'LTI', placeholder: '영어 단어', hash: ['1c8nd1j', 'snhq04', '7o4p'] },
        { label: 'BME의 KDF + LTI의 KDF', placeholder: '숫자', numeric: true, hash: ['1cw769j', '1os8sku'] },
      ],
      reveal: 'LEG · DOG · OWL · 6 (알파벳을 괄호 숫자만큼 뒤로 밀기 · 개 다리 4 + 부엉이 다리 2)',
    },
  },
};
})();
