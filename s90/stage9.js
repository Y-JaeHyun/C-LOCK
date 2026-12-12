/* Stage 90 — 9단계 문제 (마지막 단계). Source: the 9단계 problem cards (stage90.zip folder 9, 01~28.png, 29.jpg).
   Answers are salted hashes (S90.hash).
   행운 (가상 로또): numbers 1~45 like the Korean lotto (the card gives no range); the winning numbers are drawn first.
   수리: three fields — the two weights compared, their sum, and A·C·E·F (letters are read and sorted, so the order is free).
   암호 has no wrong-answer rule on the card, so it can be resubmitted within the time.
   반응 (훈민정음): from its start until this stage's boss ends, a typed answer that is wrong and holds a word from
   the loanword list below fails it at once (correct answers are never checked; English letters for answers are allowed).
   순서: population density at the end of 2025 (아산 and 군산 swap places with 2023~2024 data).
   보스 (도르마무 · 지옥의 룰렛): ① a wheel picks the grade (희망·보통·절망), ② a wheel picks 레벨·단계·테마,
     ③ 레벨 → the grade's level wheel; 단계 → a 1~8단계 wheel, then the grade's result wheel rewrites that stage;
     테마 → a theme wheel (보스·행운 제외), then the same result wheel scaled to its 8 records.
     슈뢰딩거의 상자 (from the 8단계 boss) decides the boss result: 희망편 YES = success + one roulette retry,
     희망편 NO = pass, 절망편 YES = pass, 절망편 NO = fail (no roulette). No reward: the game ends here. */
(() => {
const BOWL = [['X ', '52', '31 ', '28'], ['3/', '63', 'X41', '40'], ['X ', '05', '9/X', '40'], ['X ', '6/', '8/4', '??']];
const frame = s => `<span class="bw-f">${[...s].map(c => c === 'X' ? '<i class="x" aria-label="스트라이크"></i>' : c === '/' ? '<i class="sp" aria-label="스페어"></i>' : `<i>${c.trim()}</i>`).join('')}</span>`;
const bowlHTML = `<div class="bw" role="img" aria-label="점수표 네 줄, 마지막 줄의 값은 물음표">
  <div class="bw-row bw-head"><span>1</span><span>2</span><span>3</span><b></b></div>
  ${BOWL.map(r => `<div class="bw-row">${frame(r[0])}${frame(r[1])}${frame(r[2])}<b>${r[3]}</b></div>`).join('')}</div>`;
/* weights: letters A~F with numbers ("A1 C6 E5 F4", "A=1g, C=6g …") are sorted by letter; bare numbers are read as A·C·E·F */
const acef = s => {
  const p = [...String(s).toLowerCase().matchAll(/([a-f])\s*[=:]?\s*(\d+)/g)].filter(x => 'acef'.includes(x[1]));
  return p.length ? p.sort((a, b) => a[1] < b[1] ? -1 : 1).map(x => x[1] + x[2]).join('') : (String(s).match(/\d+/g) || []).join('');
};
const pair = s => (String(s).toLowerCase().match(/[a-f]/g) || []).sort().join('');
const C = (s, p, f) => [s, p, f];

(window.S90_STAGES = window.S90_STAGES || {})[9] = {
  no: 9,
  bossReward: null,
  missions: {
    행운: {
      kind: 'lotto', lv: 9, name: '가상 로또', max: 45, sets: 5, size: 6, need: 3,
      brief: '당첨 번호 6개는 미리 추첨되어 있습니다. 1~45 중 번호 6개씩 5세트를 고르고, 한 세트라도 당첨 번호와 3개 이상 같으면 성공. (순서 상관없음)',
      rules: ['제한 시간 없음', '6개 × 5세트', '한 세트라도 3개 이상 일치'],
    },
    수리: {
      kind: 'multi', lv: 9, time: 50, name: '추 6개의 무게',
      brief: '세 가지 정보와 한 번의 비교로 추 6개의 무게를 모두 알아냈습니다. 세 질문에 모두 답하세요. 한 번만 제출할 수 있습니다. (펜 사용 추천)',
      rules: ['제한 시간 50초', '1회 오답 시 실패', '3칸 모두 정답'],
      html: `<p class="q">무게가 1g, 2g, 3g, 4g, 5g, 6g인 서로 다른 추 <b>A, B, C, D, E, F</b>가 있다.</p>
        <p class="q big">① A + B &lt; E<br>② A + B + D = C<br>③ A + D &lt; E</p>
        <p class="q">위 세 정보를 아는 상태에서, 서로 다른 두 추를 골라 어느 쪽이 더 무거운지(정보 4)를 알아냈고, 이것으로 6개 추의 무게를 모두 알아낼 수 있었다.</p>`,
      fields: [
        { label: '1. 비교한 두 추', placeholder: '예: A와 B', prep: pair, hash: '12t34z1' },
        { label: '2. 두 추의 무게 합 (g)', placeholder: '숫자', numeric: true, hash: '1d66ryi' },
        { label: '3. 나머지 4개 추의 무게', placeholder: '예: A1 C2 E3 F4', prep: acef, hash: ['g3ze3s', 'xmah5l'] },
      ],
      reveal: 'B와 D · 5g · A=1g, C=6g, E=5g, F=4g (C = A+B+D라 C=6, A=1 → E=5, F=4, B·D는 2·3이라 둘을 비교해야 정해짐)',
    },
    타자: {
      kind: 'typing', lv: 9, time: 20, once: true,
      brief: '화면에 나오는 글을 그대로 입력하고 제출합니다. 띄어쓰기 없는 여섯 줄입니다. 틀린 채로 제출하면 실패.',
      rules: ['제한 시간 20초', '1회 오답 시 실패', '줄바꿈 자리는 띄어쓰기 자유'],
      text: '최고축구철구친구치약치마치과\n침대책장찻잔추구차고천국\n참치참외참기름참새창문창고\n찹쌀채소철봉책가방체육관\n칠면조치실칫솔청바지\n청소기초인종촛대찬장',
    },
    암호: {
      kind: 'answer', lv: 9, time: 50, retry: true, name: '조합 트렌스레터',
      brief: '각 글자에서 초성·중성·종성 중 하나씩만 바뀐 단어를 보고 원래 단어를 추론합니다. Q1~Q3을 푼 뒤, 따옴표 속 글자들이 정답에 맞게 바뀐 형태를 순서대로 조합해 Q4의 정답을 입력합니다.',
      rules: ['제한 시간 50초', '틀리면 시간 안에 다시', 'Q4 정답만 입력'],
      exHTML: `<div class="ex"><div class="ex-h">예시</div>
        <p class="ex-cap">Q1) 순<b>"땀"</b>시 / 주제: 음식 → <b>산딸기</b> · Q2) <b>"이"</b>셰추자 / 주제: 스포츠 → <b>기계체조</b></p>
        <p class="ex-cap">Q3) Q1의 "땀" + Q2의 "이" / 주제: 과일 → <b>살구</b> (딸 → 살, 기 → 구)</p></div>`,
      html: `<div class="tl"><p>Q1) 부붐파바사 <b>"아"</b> <small>주제: 음식</small></p><p>Q2) <b>"베"</b> 불르틀밴 <small>주제: 프로그램</small></p>
        <p>Q3) <b>"배"</b> 바누탤래콕티 <small>주제: 도구</small></p><p>Q4) Q1의 "아" + Q2의 "베" + Q3의 "배" <small>주제: 아이스크림</small></p></div>`,
      placeholder: 'Q4 정답', hash: 'rbszi5',
      reveal: '투게더 (Q1 투움바파스타 → 타, Q2 데블스플랜 → 데, Q3 대나무헬리콥터 → 대 · 타→투, 데→게, 대→더)',
    },
    눈치: {
      kind: 'answer', lv: 9, time: 5, once: true, numeric: true,
      brief: '짧은 문제입니다. 빨리 읽고 답하세요.',
      rules: ['제한 시간 5초', '1회 오답 시 실패'],
      html: `<p class="q big">숫자 30을 2분의 1로 나눈 뒤<br>−10을 빼면 얼마인가요?</p>`,
      placeholder: '숫자', hash: '1ax9x30', reveal: '70 (30 ÷ ½ = 60, 60 − (−10) = 70)',
    },
    두뇌: {
      kind: 'answer', lv: 9, time: 60, once: true, numeric: true, name: '??의 값은?',
      brief: '네 줄의 기호와 숫자, 오른쪽 결과값의 규칙을 찾아 ??를 맞힙니다.',
      rules: ['제한 시간 60초', '1회 오답 시 실패'],
      html: `<p class="q">??의 값은?</p>${bowlHTML}`,
      placeholder: '숫자', hash: 'e6tbu0', reveal: '52 (볼링 점수표 · ✕ 스트라이크, / 스페어, 3번 칸은 10프레임: 20 + 18 + 14)',
    },
    반응: {
      kind: 'hunmin', lv: 9, name: '훈민정음',
      brief: '시작하는 순간부터 9단계 보스가 끝날 때까지 외래어·외국어를 쓰면 즉시 실패, 끝까지 지키면 성공. 한자어는 괜찮고, 정답을 낼 때 쓰는 영어 알파벳도 괜찮습니다.',
      rules: ['시작부터 9단계 보스 종료까지', '외래어 입력 시 즉시 실패', '한자어·정답용 영어 허용'],
      html: `<p class="q big">훈민정음</p><p class="q">시작부터 단계 종료 전까지 외래어·외국어를 쓰면 즉시 실패 (한자어 허용 · 정답 제출용 영어 자모 허용)</p>`,
      /* loanword list as hashes (it holds some answers); every 2~8 syllable piece of a wrong answer is hashed and looked up.
         To add a word: node tools/hash.mjs s90 단어  → add the hash here. */
      examples: ['게임', '미션', '레벨', '패스', '오케이', '파이팅', '커피', '핸드폰', '컴퓨터', '버스'],
      words: [
        '13hm537', 'ryzddf', '1mqab5r', '1vgjkmr', '5p7723', '154kxol', 'md5byj', 'ax9kc7', '1etp3gf', '1rjpyri', '9dc2gf', '1fyu22h',
        'ommmf6', 'kdkqwa', 'yitivu', 'sm4zov', 'zlj98r', 'w6lvq1', 'cqmmj1', '1ga3za5', 'htei8f', 's64578', 'o1p5f8', '1xds11w',
        'dh6g4x', 'a48435', '7uyo3v', '1ycqcv', '1j7kz8l', 'fn0tmj', 'l2txnt', 'gy9kwz', 'v9214h', '5ha6wr', '8sffhb', 'swqc7t',
        '17teuc0', '101ffct', '12vqy25', 'rbszi5', '98z9dd', 'y2zjbj', 'jpxrdv', 'xtqmu9', '1rz26kf', '1s8c28p', 'v5ht8n', 'asrazl',
        'fennmz', 'jr1qt', 'x9l82j', 'bkl2k3', 'wab4ff', '1lbqlai', '1mmoasl', '11nkato', '1r84vo1', 'pqy0ip', 'piueg1', 'z68dnv',
        'ghabfi', '1gnex32', '186p72n', '1as18bb', '1a32i6', 'tfd43', '11byo6b', 'a9j985', 'dli9r1', 'gyldkh', '14c80sh', '1cs72nh',
        '1yysugh', '1ofvwyx', 'hdt61j', 'g232nt', 'ujsfb0', '16e873j', '13ngkyf', '11y3txr', '1yv40t2', '1foclvx', '17a9h9h', '1to77d',
        '1a3meb9', 'yh8kar', 'g62qc0', 'ivi4ob', 'ma022h', 'eta3qp', 'v8vp1', '12ba87d', '1i3eg39', '4ewkzv', 'ulradv', 'z4042',
        '1aasr53', '830in', 'frxgc1', '8n2g3l', '1ozy7mb', '15akj9j', 'y0i84n',
      ],
    },
    순서: {
      kind: 'order', lv: 9, time: 30,
      brief: '보기를 기준에 맞는 순서대로 나열합니다. 검색해도 됩니다.',
      rules: ['제한 시간 30초', '1회 제출 시 종료', '검색 허용'],
      html: `<p class="q">다음 대한민국 도시를 <b>면적 대비 인구가 많은 순서대로</b> 나열하시오.</p>`,
      items: ['군산', '속초', '아산', '거제'],
      hash: 'x6f70e', reveal: '속초(약 757명/㎢) → 아산(약 662) → 군산(약 642) → 거제(약 573) · 2025년 말 기준',
    },
    지식: {
      kind: 'answer', lv: 9, time: 10, once: true,
      brief: '설명을 읽고 무엇인지 맞힙니다.',
      rules: ['제한 시간 10초', '1회 오답 시 실패'],
      html: `<p class="q big">주시경 선생과 그의 제자들이<br>1911년경부터 정리를 시작한<br>대한민국 최초의 국어사전 원고</p>`,
      placeholder: '정답', hash: ['1e5v9vh', '1b94j7p', 'h1shud'], reveal: '말모이',
    },
    보스: {
      kind: 'hellroulette', lv: 9, name: '도르마무 · 지옥의 룰렛',
      brief: '도르마무가 거래를 제안합니다. 먼저 등급(희망·보통·절망)을, 다음으로 레벨·단계·테마 중 하나를 룰렛으로 뽑습니다. 레벨이 나오면 레벨 룰렛만큼 Level이 바뀌고, 단계나 테마가 나오면 룰렛으로 뽑힌 1~8단계 한 단계(또는 보스·행운을 뺀 테마 하나)의 기록을 결과 룰렛대로 다시 씁니다.',
      rules: ['제한 시간 없음', '등급 룰렛 → 종류 룰렛 → 레벨·단계·테마 룰렛', '단계·테마는 결과 룰렛까지', '패스·아이템 사용 불가'],
      grades: {
        hope: { name: '희망', lv: [6, 5, 4, 3, 2, 1, -1, -2],
          combos: [C(10, 0, 0), C(9, 1, 0), C(9, 0, 1), C(8, 2, 0), C(8, 1, 1), C(8, 0, 2), C(7, 2, 1), C(7, 1, 2)] },
        normal: { name: '보통', lv: [4, 3, 2, 1, -1, -2, -3, -4],
          combos: [C(9, 0, 1), C(8, 2, 0), C(8, 1, 1), C(8, 0, 2), C(7, 2, 1), C(7, 1, 2), C(7, 0, 3), C(6, 1, 3)] },
        despair: { name: '절망', lv: [2, 1, -1, -2, -3, -4, -5, -6],
          combos: [C(8, 1, 1), C(8, 0, 2), C(7, 2, 1), C(7, 1, 2), C(7, 0, 3), C(6, 1, 3), C(6, 0, 4), C(5, 2, 3)] },
      },
      themes: ['수리', '타자', '암호', '눈치', '두뇌', '반응', '순서', '지식'],
    },
  },
};
})();
