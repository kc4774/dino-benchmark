// ── Routes ──────────────────────────────────────────────────────────────
export const ROUTE_PATHS = {
  HOME: '/',
} as const;

// ── Types ────────────────────────────────────────────────────────────────
export type VerifyStatus = 'idle' | 'checking' | 'unique' | 'similar' | 'exists' | 'error';

export interface GeneratedTitle {
  id: string;
  title: string;
  strategy: string;
  strategyIcon: string;
  category: string;
  reason: string;
  verifyStatus: VerifyStatus;
  verifyDetail?: string;
  verifyCount?: number;
  verifyMethod?: string;   // 어떤 방식으로 검증 (YouTube API / Invidious / Suggest)
}

export interface Strategy {
  id: string;
  name: string;
  icon: string;
  description: string;
  color: string;
}

// ── Strategy Definitions ─────────────────────────────────────────────────
export const STRATEGIES: Strategy[] = [
  { id: 'beneficiary', name: '수혜자 시각',   icon: '💰', description: '피해자 아닌 조용히 돈 번 쪽', color: 'from-yellow-500 to-orange-500' },
  { id: 'history',     name: '역사 비교',     icon: '📜', description: '과거 유사 사건과 현재 비교',  color: 'from-amber-500 to-yellow-600' },
  { id: 'myth_bust',   name: '통념 뒤집기',   icon: '🔄', description: '상식과 반대되는 진실 폭로',  color: 'from-pink-500 to-rose-500'    },
  { id: 'everyday',   name: '일상 연결',     icon: '🏠', description: '거시경제를 개인 삶에 연결',  color: 'from-blue-500 to-cyan-500'    },
  { id: 'meta',        name: '메타 인식',     icon: '🧠', description: '예측 실패 구조 분석',       color: 'from-purple-500 to-violet-500'},
  { id: 'mechanism',   name: '메커니즘 해부', icon: '⚙️', description: '눈에 안 보이는 작동 원리',  color: 'from-green-500 to-teal-500'   },
  { id: 'thirdparty',  name: '제3자 시각',    icon: '🌍', description: '당사자 말고 제3국 시각',    color: 'from-indigo-500 to-blue-600'  },
  { id: 'paradox',     name: '역설·아이러니', icon: '🎭', description: '싸우면서 협력하는 구조',    color: 'from-red-500 to-pink-600'     },
];

// ── Category Detection ───────────────────────────────────────────────────
export function getCategory(input: string): string {
  const l = input.toLowerCase();
  if (l.includes('관세') || l.includes('tariff') || l.includes('무역'))  return '무역/관세';
  if (l.includes('ai') || l.includes('인공지능') || l.includes('반도체')) return 'AI/기술';
  if (l.includes('부동산') || l.includes('집값') || l.includes('아파트')) return '부동산';
  if (l.includes('주식') || l.includes('투자') || l.includes('코스피'))   return '주식/투자';
  if (l.includes('금리') || l.includes('환율') || l.includes('달러'))     return '금융/통화';
  if (l.includes('불평등') || l.includes('빈부') || l.includes('부자'))   return '경제불평등';
  if (l.includes('미중') || l.includes('트럼프') || l.includes('중국'))   return '국제정치경제';
  if (l.includes('세금') || l.includes('세수') || l.includes('재정'))     return '조세/재정';
  if (l.includes('복지') || l.includes('연금') || l.includes('보험'))     return '사회보장';
  return '경제일반';
}

// ── Title Generation ─────────────────────────────────────────────────────
function buildTitlePool(input: string): Omit<GeneratedTitle, 'id' | 'verifyStatus'>[] {
  const pool: Omit<GeneratedTitle, 'id' | 'verifyStatus'>[] = [];
  const cat = getCategory(input);

  // 핵심 명사 추출 (2글자 이상, 조사 제거)
  const stopWords = new Set(['이','가','은','는','을','를','에','의','도','와','과','로','으로','에서','부터','까지','이란','란','이다','다','가장','더','때','뒤','대한','위한','관한','같은','이런','저런']);
  const words = input.replace(/[?!.,—·]/g, ' ').split(/\s+/).filter(w => w.length >= 2 && !stopWords.has(w));
  const kw1 = words[0] ?? '이슈';
  const kw2 = words[1] ?? kw1;
  const kw3 = words[2] ?? kw2;

  const templates = [
    // 수혜자 시각
    { strategy:'수혜자 시각', strategyIcon:'💰', reason:'피해자 스토리 대신 숨은 수혜자 조명 → 새 시각으로 차별화',
      titles:[
        `${kw1} 때 조용히 돈 번 나라들`,
        `${kw1} 위기에서 오히려 급성장한 의외의 산업`,
        `모두가 손해 볼 때 웃은 ${kw2} 수혜 기업 공통점`,
        `${kw1} 피해국 말고 반사이익 본 나라 TOP5`,
      ]},
    // 역사 비교
    { strategy:'역사 비교', strategyIcon:'📜', reason:'역사 비교는 교육적이고 검색 경쟁 낮음 → 유튜브 신규 주제',
      titles:[
        `100년 전에도 ${kw1} 같은 일이 있었다 — 그때 결말은?`,
        `역사가 반복된다: ${kw1}과 1930년대의 닮은꼴`,
        `${kw1} 위기 때마다 등장하는 역사적 패턴 3가지`,
        `과거 ${kw2} 위기, 어떻게 끝났는지 아무도 안 알려준다`,
      ]},
    // 통념 뒤집기
    { strategy:'통념 뒤집기', strategyIcon:'🔄', reason:'통념 뒤집기는 클릭률 높고 논쟁 유발 → 알고리즘 유리',
      titles:[
        `${kw1}이 나쁘다는 건 오해다 — 오히려 좋아지는 이유`,
        `전문가들이 틀렸다: ${kw1}에 대한 3가지 잘못된 상식`,
        `${kw2}이 ${kw3}를 해친다는 신화의 진실`,
        `우리가 ${kw1}에 대해 잘못 알고 있는 것들`,
      ]},
    // 일상 연결
    { strategy:'일상 연결', strategyIcon:'🏠', reason:'거시경제를 개인 생활로 연결하면 비전공자 시청자 대폭 확대',
      titles:[
        `${kw1} 이슈가 내 월급에 미치는 진짜 영향`,
        `${kw1} 때문에 편의점 가격이 오르는 메커니즘`,
        `직장인이 ${kw1}에 대해 알아야 할 딱 3가지`,
        `내 통장 잔고와 ${kw2}의 숨겨진 연결고리`,
      ]},
    // 메타 인식
    { strategy:'메타 인식', strategyIcon:'🧠', reason:'메타 인식 콘텐츠는 구독자 충성도 높이는 독창적 포지셔닝',
      titles:[
        `${kw1} 전망이 매번 틀리는 수학적 이유`,
        `왜 경제학자들은 ${kw1}을 예측 못 했나`,
        `${kw1} 뉴스가 쏟아질수록 판단이 흐려지는 이유`,
        `${kw1} 분석이 넘칠수록 더 모르게 되는 역설`,
      ]},
    // 메커니즘 해부
    { strategy:'메커니즘 해부', strategyIcon:'⚙️', reason:'메커니즘 해부는 교육적 가치 높아 저장·공유율 높음',
      titles:[
        `${kw1}이 작동하는 실제 메커니즘, 교과서엔 없는`,
        `${kw1} 결정이 내려지는 회의실에서 벌어지는 일`,
        `숫자로 보는 ${kw1} 구조 — 아무도 안 알려준 공식`,
        `${kw1} 뒤에 숨어있는 진짜 돈의 흐름`,
      ]},
    // 제3자 시각
    { strategy:'제3자 시각', strategyIcon:'🌍', reason:'제3자 시각은 국내 유튜브에 거의 없는 희귀 포지션 → 알고리즘 독점',
      titles:[
        `${kw1}을 한국이 아닌 베트남이 보는 시각`,
        `유럽에서 바라본 ${kw1} — 왜 반응이 다를까`,
        `${kw1} 싸움에서 제일 웃는 제3국은 어디인가`,
        `한국 언론이 안 보여주는 ${kw1}의 다른 면`,
      ]},
    // 역설·아이러니
    { strategy:'역설·아이러니', strategyIcon:'🎭', reason:'역설 구조는 호기심 자극 → 완시청률 높고 댓글 유발',
      titles:[
        `싸우면서 협력하는 ${kw1}의 아이러니 구조`,
        `${kw1}을 막겠다고 만든 제도가 ${kw2}를 키웠다`,
        `규제할수록 커지는 ${kw1} — 역설의 경제학`,
        `${kw1} 반대하면서 오히려 키우는 정책들`,
      ]},
  ];

  for (const tmpl of templates) {
    for (const title of tmpl.titles) {
      pool.push({ title, strategy: tmpl.strategy, strategyIcon: tmpl.strategyIcon, category: cat, reason: tmpl.reason });
    }
  }
  return pool;
}

export function generateTitles(input: string, selectedStrategies: string[]): GeneratedTitle[] {
  const pool = buildTitlePool(input);
  const filtered = selectedStrategies.length > 0
    ? pool.filter(t => {
        const found = STRATEGIES.find(s => s.name === t.strategy);
        return found ? selectedStrategies.includes(found.id) : false;
      })
    : pool;

  return filtered
    .sort(() => Math.random() - 0.5)
    .map((t, i) => ({ ...t, id: `t-${Date.now()}-${i}`, verifyStatus: 'idle' as VerifyStatus }));
}

// ── Bulk verify shim (실제 검증 로직은 verify.ts에 있음) ──────────────────
export async function verifyTitlesInBatches(
  _titles: GeneratedTitle[],
  _onUpdate: (id: string, result: { status: VerifyStatus; detail: string; count: number }) => void,
  _concurrency = 2
): Promise<void> {
  // Home.tsx에서 직접 verifyTitleOnYouTube를 호출하므로 이 함수는 사용되지 않음
}

// ── Samples ──────────────────────────────────────────────────────────────
export const SAMPLE_TITLES = [
  '트럼프 관세 전쟁이 한국에 미치는 영향',
  'AI 반도체 전쟁 시작됐다',
  '부자는 더 부자가 되는 이유',
  '2025년 경제 전망 총정리',
  '미중 무역전쟁 현황',
  '집값이 오르는 진짜 이유',
  '금리 인하 시대 투자 전략',
  '달러 패권이 흔들린다',
];
