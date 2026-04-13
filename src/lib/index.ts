// ── Routes ──────────────────────────────────────────────────────────────
export const ROUTE_PATHS = {
  HOME: '/',
} as const;

// ── Types ────────────────────────────────────────────────────────────────
export interface GeneratedTitle {
  id: string;
  title: string;
  strategy: string;
  strategyIcon: string;
  category: string;
  reason: string;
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
  {
    id: 'beneficiary',
    name: '수혜자 시각',
    icon: '💰',
    description: '피해자가 아닌 조용히 돈 번 쪽 시각',
    color: 'from-yellow-500 to-orange-500',
  },
  {
    id: 'history',
    name: '역사 비교',
    icon: '📜',
    description: '과거 유사 사건과 현재 비교',
    color: 'from-amber-500 to-yellow-600',
  },
  {
    id: 'myth_bust',
    name: '통념 뒤집기',
    icon: '🔄',
    description: '상식과 반대되는 진실 폭로',
    color: 'from-pink-500 to-rose-500',
  },
  {
    id: 'everyday',
    name: '일상 연결',
    icon: '🏠',
    description: '거시 경제를 개인 삶에 연결',
    color: 'from-blue-500 to-cyan-500',
  },
  {
    id: 'meta',
    name: '메타 인식',
    icon: '🧠',
    description: '왜 예측이 틀리는지, 구조적 분석',
    color: 'from-purple-500 to-violet-500',
  },
  {
    id: 'mechanism',
    name: '메커니즘 해부',
    icon: '⚙️',
    description: '눈에 안 보이는 작동 원리 설명',
    color: 'from-green-500 to-teal-500',
  },
  {
    id: 'thirdparty',
    name: '제3자 시각',
    icon: '🌍',
    description: '당사자 말고 제3국·외부 시각',
    color: 'from-indigo-500 to-blue-600',
  },
  {
    id: 'paradox',
    name: '역설·아이러니',
    icon: '🎭',
    description: '싸우면서 협력하는 아이러니 구조',
    color: 'from-red-500 to-pink-600',
  },
];

// ── Generation Logic ──────────────────────────────────────────────────────
interface TitleTemplate {
  strategy: string;
  strategyIcon: string;
  templates: string[];
  reason: string;
}

function extractKeywords(input: string): { topic: string; subject: string; verb: string } {
  const text = input.trim();
  // 간단 키워드 추출
  const topic = text.length > 30 ? text.slice(0, 30) + '...' : text;
  const subject = text.split(' ').slice(0, 3).join(' ');
  const verb = text.includes('전쟁') || text.includes('war') ? '전쟁'
    : text.includes('경제') || text.includes('economy') ? '경제'
    : text.includes('AI') || text.includes('인공지능') ? 'AI'
    : text.includes('부동산') ? '부동산'
    : text.includes('주식') || text.includes('투자') ? '투자'
    : text.includes('관세') ? '관세'
    : text.includes('금리') ? '금리'
    : '이슈';

  return { topic, subject, verb };
}

function getCategory(input: string): string {
  const lower = input.toLowerCase();
  if (lower.includes('관세') || lower.includes('tariff') || lower.includes('무역')) return '무역/관세';
  if (lower.includes('ai') || lower.includes('인공지능') || lower.includes('반도체')) return 'AI/기술';
  if (lower.includes('부동산') || lower.includes('집값') || lower.includes('아파트')) return '부동산';
  if (lower.includes('주식') || lower.includes('투자') || lower.includes('코스피')) return '주식/투자';
  if (lower.includes('금리') || lower.includes('환율') || lower.includes('달러')) return '금융/통화';
  if (lower.includes('불평등') || lower.includes('빈부') || lower.includes('부자')) return '경제불평등';
  if (lower.includes('미중') || lower.includes('트럼프') || lower.includes('중국')) return '국제정치경제';
  return '경제일반';
}

export function generateTitles(inputTitle: string, selectedStrategies: string[]): GeneratedTitle[] {
  const { subject, verb } = extractKeywords(inputTitle);
  const category = getCategory(inputTitle);
  const results: GeneratedTitle[] = [];

  const allTemplates: TitleTemplate[] = [
    // 수혜자 시각
    {
      strategy: '수혜자 시각',
      strategyIcon: '💰',
      templates: [
        `${inputTitle.slice(0, 20)} 때 조용히 돈 번 나라들`,
        `${verb} 피해자 말고 수혜자가 된 기업의 공통점`,
        `모두가 손해 볼 때 웃은 ${verb} 수혜 산업 TOP5`,
        `${subject} 위기에서 오히려 급성장한 의외의 분야`,
      ],
      reason: '주류 피해 스토리 대신 숨은 수혜자를 조명 → 새로운 시각으로 차별화',
    },
    // 역사 비교
    {
      strategy: '역사 비교',
      strategyIcon: '📜',
      templates: [
        `1930년대에도 같은 일이 있었다 — ${subject}의 역사적 패턴`,
        `100년 전 같은 ${verb} 위기, 그때는 어떻게 끝났나`,
        `역사가 반복된다: ${subject}과 대공황의 닮은꼴`,
        `${verb} 위기 때마다 나타나는 역사적 공통 패턴`,
      ],
      reason: '역사 비교는 교육적이고 검색 경쟁이 낮음 → 유튜브 신규 주제',
    },
    // 통념 뒤집기
    {
      strategy: '통념 뒤집기',
      strategyIcon: '🔄',
      templates: [
        `${subject}이 나쁘다고? 오히려 좋아지는 이유`,
        `전문가들이 틀렸다: ${verb}에 대한 3가지 잘못된 상식`,
        `${inputTitle.slice(0, 15)} — 우리가 오해하고 있는 진짜 구조`,
        `${subject} 위기라는데, 데이터는 반대를 말한다`,
      ],
      reason: '통념 뒤집기 제목은 클릭률이 높고 논쟁을 유발해 알고리즘 유리',
    },
    // 일상 연결
    {
      strategy: '일상 연결',
      strategyIcon: '🏠',
      templates: [
        `${verb} 이슈가 내 월급에 미치는 진짜 영향`,
        `${subject} 때문에 편의점 가격이 오르는 메커니즘`,
        `내 통장 잔고와 ${verb}의 숨겨진 연결고리`,
        `${subject}, 직장인이 알아야 할 딱 3가지만`,
      ],
      reason: '거시 경제를 개인 삶으로 연결하면 비전공자 시청자층 대폭 확대',
    },
    // 메타 인식
    {
      strategy: '메타 인식',
      strategyIcon: '🧠',
      templates: [
        `${subject} 전망이 매번 틀리는 수학적 이유`,
        `왜 경제학자들은 ${verb}을 예측 못 했나`,
        `${subject} 분석 영상이 늘어날수록 더 모르게 되는 이유`,
        `${verb} 뉴스를 볼수록 손해 보는 투자자의 공통점`,
      ],
      reason: '메타 인식 콘텐츠는 구독자 충성도를 높이는 독창적 포지셔닝',
    },
    // 메커니즘 해부
    {
      strategy: '메커니즘 해부',
      strategyIcon: '⚙️',
      templates: [
        `${subject}이 작동하는 실제 메커니즘, 교과서엔 없는`,
        `${verb} 뉴스 뒤에 숨어있는 진짜 돈의 흐름`,
        `${subject} 결정이 내려지는 회의실에서 벌어지는 일`,
        `숫자로 보는 ${verb} 구조 — 아무도 안 알려준 공식`,
      ],
      reason: '메커니즘 해부는 교육적 가치가 높아 저장/공유율이 높음',
    },
    // 제3자 시각
    {
      strategy: '제3자 시각',
      strategyIcon: '🌍',
      templates: [
        `${subject}을 한국이 아닌 베트남이 보는 시각`,
        `유럽에서 바라본 ${verb} — 왜 반응이 다를까`,
        `${subject} 싸움에서 제일 웃는 제3국은 어디인가`,
        `한국 언론이 안 보여주는 ${verb}의 다른 면`,
      ],
      reason: '제3자 시각은 국내 유튜브에 거의 없는 희귀 포지션 → 알고리즘 독점',
    },
    // 역설·아이러니
    {
      strategy: '역설·아이러니',
      strategyIcon: '🎭',
      templates: [
        `싸우면서 협력하는 ${subject}의 아이러니 구조`,
        `${verb} 반대한다면서 오히려 키우는 정책들`,
        `${subject}을 막겠다고 만든 제도가 ${verb}를 키웠다`,
        `규제할수록 커지는 ${verb} — 역설의 경제학`,
      ],
      reason: '역설 구조는 호기심을 자극해 완시청률이 높고 댓글 유발',
    },
  ];

  const activeStrategies = selectedStrategies.length > 0
    ? allTemplates.filter(t =>
        selectedStrategies.some(s => {
          const found = STRATEGIES.find(st => st.id === s);
          return found?.name === t.strategy;
        })
      )
    : allTemplates;

  let counter = 0;
  for (const tmpl of activeStrategies) {
    for (const title of tmpl.templates) {
      results.push({
        id: `gen-${counter++}`,
        title,
        strategy: tmpl.strategy,
        strategyIcon: tmpl.strategyIcon,
        category,
        reason: tmpl.reason,
      });
    }
  }

  // 섞어서 다양하게
  return results.sort(() => Math.random() - 0.5);
}

// ── Sample inputs ─────────────────────────────────────────────────────────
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
