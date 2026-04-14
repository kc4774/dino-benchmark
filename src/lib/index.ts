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

// ── Internal Deduplication Helpers ───────────────────────────────────────
const STOP_WORDS = new Set([
  '이','가','은','는','을','를','에','의','도','와','과','로','으로','에서',
  '부터','까지','이란','란','이다','다','가장','더','때','뒤','대한','위한',
  '관한','같은','이런','저런','그','왜','어떻게','진짜','아무도','우리가',
  '때문에','안','볼','번','왜냐면','한','하는','하는데','모두','매번','과연',
  '얼마나','어느','아무','정말','직장인','내','나라','시각','이유','결말',
  '패턴','역설','구조','영향','흐름','공식','메커니즘','신화','상식','분석',
]);

function extractKeySet(text: string): Set<string> {
  return new Set(
    text
      .replace(/[?!.,—·\[\]()\-\:「」『』]/g, ' ')
      .split(/\s+/)
      .map(w => w.trim())
      .filter(w => w.length >= 2 && !STOP_WORDS.has(w))
  );
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 1;
  const intersection = [...a].filter(w => b.has(w)).length;
  const union = new Set([...a, ...b]).size;
  return union === 0 ? 0 : intersection / union;
}

/**
 * 생성된 제목 배열에서 내부 중복(개념·단어 유사도 ≥ 0.45)을 제거.
 * 같은 전략 내에서는 더 엄격하게(≥ 0.35) 적용.
 */
function deduplicateTitles(
  titles: Omit<GeneratedTitle, 'id' | 'verifyStatus'>[]
): Omit<GeneratedTitle, 'id' | 'verifyStatus'>[] {
  const kept: Omit<GeneratedTitle, 'id' | 'verifyStatus'>[] = [];

  for (const candidate of titles) {
    const cWords = extractKeySet(candidate.title);
    const isDuplicate = kept.some(existing => {
      const eWords = extractKeySet(existing.title);
      const sim = jaccardSimilarity(cWords, eWords);
      // 같은 전략이면 더 엄격 (0.35), 다른 전략이면 느슨하게 (0.45)
      const threshold = existing.strategy === candidate.strategy ? 0.35 : 0.45;
      return sim >= threshold;
    });
    if (!isDuplicate) kept.push(candidate);
  }
  return kept;
}

// ── Title Generation ─────────────────────────────────────────────────────
function buildTitlePool(input: string): Omit<GeneratedTitle, 'id' | 'verifyStatus'>[] {
  const cat = getCategory(input);

  // 핵심 명사 추출 (2글자 이상, 조사 제거)
  const words = input.replace(/[?!.,—·]/g, ' ').split(/\s+/).filter(w => w.length >= 2 && !STOP_WORDS.has(w));
  const kw1 = words[0] ?? '이슈';
  const kw2 = words[1] ?? kw1;
  const kw3 = words[2] ?? kw2;

  // ── 전략별 4가지 각도: 모두 '다른 영상'이 될 수 있는 독립 콘셉트 ──────
  const templates = [
    // 수혜자 시각: ①국가수혜 ②산업수혜 ③개인수혜 ④간접수혜 — 4가지 다른 단위
    { strategy:'수혜자 시각', strategyIcon:'💰', reason:'피해자 스토리 대신 숨은 수혜자 조명 → 새 시각으로 차별화',
      titles:[
        `${kw1} 타격 받는 동안 조용히 성장한 나라들`,       // ① 국가 단위
        `${kw1} 직격탄 맞는 업계 옆에서 웃는 의외의 업종`,  // ② 산업 단위
        `${kw1} 여파로 오히려 연봉 오른 직군의 비밀`,        // ③ 개인/직군 단위
        `${kw2}에 베팅해서 수익 낸 기관투자자 전략`,         // ④ 투자/자본 단위
      ]},

    // 역사 비교: ①100년 전 ②50년 전 ③다른 나라 사례 ④비슷한 산업 사례
    { strategy:'역사 비교', strategyIcon:'📜', reason:'역사 비교는 교육적이고 검색 경쟁 낮음 → 유튜브 신규 주제',
      titles:[
        `1930년대에도 ${kw1}이 있었다 — 그 뒤 10년의 기록`,   // ① 대공황 시대
        `1970년대 ${kw2} 충격과 지금의 결정적 차이`,          // ② 오일쇼크 시대
        `일본이 같은 상황에서 선택한 길, 30년 후 결과`,       // ③ 타국 사례
        `반도체 전쟁도 이미 50년 전에 한 번 있었다`,          // ④ 유사 산업 역사
      ]},

    // 통념 뒤집기: ①상식 반박 ②전문가 오류 ③정책 역효과 ④통계 반전
    { strategy:'통념 뒤집기', strategyIcon:'🔄', reason:'통념 뒤집기는 클릭률 높고 논쟁 유발 → 알고리즘 유리',
      titles:[
        `${kw1}이 나쁘다고? 데이터가 정반대를 말한다`,        // ① 상식 반박
        `경제학자 90%가 ${kw1} 예측 틀린 진짜 이유`,         // ② 전문가 오류 구조
        `${kw1} 막으려고 만든 정책이 오히려 키운 역사`,       // ③ 정책 역효과
        `${kw2} 통계, 읽는 방향 바꾸면 전혀 다른 해석이 나온다`, // ④ 통계 해석 반전
      ]},

    // 일상 연결: ①월급/소득 ②소비/가격 ③자산/부동산 ④미래세대
    { strategy:'일상 연결', strategyIcon:'🏠', reason:'거시경제를 개인 생활로 연결하면 비전공자 시청자 대폭 확대',
      titles:[
        `${kw1}이 내 월급명세서에 어디 숨어 있나`,             // ① 소득 연결
        `${kw1} 이후 장바구니 물가가 바뀌는 순서`,            // ② 소비 가격 연결
        `${kw1} 뉴스 나올 때마다 아파트값이 움직이는 공식`,   // ③ 자산 연결
        `${kw2} 세대는 ${kw1}을 어떻게 맞이하게 되나`,       // ④ 미래세대 연결
      ]},

    // 메타 인식: ①예측 실패 구조 ②미디어 프레이밍 ③인지 편향 ④전문가 인센티브
    { strategy:'메타 인식', strategyIcon:'🧠', reason:'메타 인식 콘텐츠는 구독자 충성도 높이는 독창적 포지셔닝',
      titles:[
        `${kw1} 예측이 매번 빗나가는 수학적 이유`,             // ① 예측 실패 구조
        `언론이 ${kw1}을 보도하는 방식이 판단을 왜곡한다`,    // ② 미디어 프레이밍
        `${kw1} 뉴스 볼수록 더 모르게 되는 확증 편향 메커니즘`, // ③ 인지 편향
        `${kw2} 분석가들이 낙관론 쓰는 경제적 이유`,          // ④ 전문가 인센티브
      ]},

    // 메커니즘 해부: ①결정 과정 ②돈의 흐름 ③숨은 행위자 ④타임라인
    { strategy:'메커니즘 해부', strategyIcon:'⚙️', reason:'메커니즘 해부는 교육적 가치 높아 저장·공유율 높음',
      titles:[
        `${kw1} 정책이 확정되기까지 거치는 5단계`,             // ① 결정 과정
        `${kw1} 시작되면 돈이 이동하는 경로 지도`,             // ② 돈의 흐름
        `${kw1} 뒤에서 실제로 움직이는 숨은 주체들`,          // ③ 숨은 행위자
        `${kw2}이 현실 경제에 닿기까지 걸리는 시간`,          // ④ 시간 지연 메커니즘
      ]},

    // 제3자 시각: ①동남아 ②유럽 ③중동 ④남미
    { strategy:'제3자 시각', strategyIcon:'🌍', reason:'제3자 시각은 국내 유튜브에 거의 없는 희귀 포지션 → 알고리즘 독점',
      titles:[
        `베트남·태국이 ${kw1}을 한국과 전혀 다르게 보는 이유`,  // ① 동남아 시각
        `독일·프랑스 언론이 ${kw1}을 설명하는 방식`,           // ② 유럽 시각
        `중동 산유국은 ${kw1} 앞에서 무엇을 계산하나`,         // ③ 중동 시각
        `브라질·멕시코가 ${kw2}에 웃는 역설적 이유`,           // ④ 남미 시각
      ]},

    // 역설·아이러니: ①갈등 속 공생 ②제도의 역설 ③승자의 덫 ④의도와 결과 역전
    { strategy:'역설·아이러니', strategyIcon:'🎭', reason:'역설 구조는 호기심 자극 → 완시청률 높고 댓글 유발',
      titles:[
        `싸우는 척 서로 먹여 살리는 ${kw1}의 공생 구조`,       // ① 갈등 속 공생
        `${kw1} 잡으려고 만든 규제가 ${kw2}를 키운 역사`,     // ② 제도의 역설
        `${kw1}에서 이긴 나라가 더 빨리 몰락한 이유`,          // ③ 승자의 덫
        `${kw1} 해결하려다 더 큰 문제 만든 정책 사례`,         // ④ 의도-결과 역전
      ]},
  ];

  const pool: Omit<GeneratedTitle, 'id' | 'verifyStatus'>[] = [];
  for (const tmpl of templates) {
    for (const title of tmpl.titles) {
      pool.push({ title, strategy: tmpl.strategy, strategyIcon: tmpl.strategyIcon, category: cat, reason: tmpl.reason });
    }
  }
  return pool;
}

export interface GenerateResult {
  titles: GeneratedTitle[];
  totalGenerated: number;   // 템플릿에서 뽑은 원본 수
  dedupRemoved: number;     // 내부 중복으로 제거된 수
}

export function generateTitles(input: string, selectedStrategies: string[]): GenerateResult {
  const pool = buildTitlePool(input);
  const filtered = selectedStrategies.length > 0
    ? pool.filter(t => {
        const found = STRATEGIES.find(s => s.name === t.strategy);
        return found ? selectedStrategies.includes(found.id) : false;
      })
    : pool;

  // 내부 유사도 검사로 중복 제거
  const deduped = deduplicateTitles(filtered);
  const dedupRemoved = filtered.length - deduped.length;

  const titles = deduped
    .sort(() => Math.random() - 0.5)
    .map((t, i) => ({ ...t, id: `t-${Date.now()}-${i}`, verifyStatus: 'idle' as VerifyStatus }));

  return { titles, totalGenerated: filtered.length, dedupRemoved };
}

// ── Blog Title Templates (SEO 최적화 포맷) ───────────────────────────────
function buildBlogTitlePool(input: string): Omit<GeneratedTitle, 'id' | 'verifyStatus'>[] {
  const cat = getCategory(input);
  const words = input.replace(/[?!.,—·]/g, ' ').split(/\s+/).filter(w => w.length >= 2 && !STOP_WORDS.has(w));
  const kw1 = words[0] ?? '이슈';
  const kw2 = words[1] ?? kw1;

  // 블로그 제목: 키워드 앞에 배치 + 정보성 포맷 + SEO 패턴
  const templates = [
    { strategy:'수혜자 시각', strategyIcon:'💰', reason:'수혜자 각도는 검색 경쟁 낮고 SEO 롱테일 키워드 독점 가능',
      titles:[
        `${kw1} 수혜국 완전 정리 — 타격 속에 조용히 성장한 나라들`,
        `${kw1} 위기, 반사이익 본 업종 TOP5 총정리`,
        `${kw1} 여파로 연봉 오른 직군은 어디? 데이터로 확인`,
        `${kw2}에 베팅해 수익 낸 기관투자자 전략 분석`,
      ]},
    { strategy:'역사 비교', strategyIcon:'📜', reason:'역사 비교 글은 에버그린 콘텐츠 — 장기 유입 지속',
      titles:[
        `${kw1}과 1930년대 대공황의 유사점 — 역사가 반복되는가`,
        `1970년대 ${kw2} 충격과 지금의 결정적 차이 비교 정리`,
        `일본이 같은 위기에서 선택한 길 — 30년 후 결과는`,
        `역사로 보는 ${kw1} — 과거 사례 3가지와 현재 전망`,
      ]},
    { strategy:'통념 뒤집기', strategyIcon:'🔄', reason:'반박·오해 교정 콘텐츠는 공유율 높고 체류시간 길어 SEO 유리',
      titles:[
        `${kw1}이 나쁘다는 오해 — 데이터로 반박하는 3가지 근거`,
        `경제학자 90%가 ${kw1} 예측 틀린 이유 완전 분석`,
        `${kw1} 막으려고 만든 정책이 오히려 키운 역사적 사례`,
        `${kw2} 통계 제대로 읽는 법 — 방향 바꾸면 전혀 다른 해석`,
      ]},
    { strategy:'일상 연결', strategyIcon:'🏠', reason:'생활 밀착형 키워드는 검색량 많고 경쟁 낮은 롱테일 풍부',
      titles:[
        `${kw1}이 내 월급명세서에 미치는 영향 완전 정리`,
        `${kw1} 이후 장바구니 물가 변화 순서 — 실생활 가이드`,
        `${kw1} 뉴스 나올 때마다 아파트값이 움직이는 공식`,
        `${kw2} 세대가 ${kw1}을 대비하는 방법 — 실전 가이드`,
      ]},
    { strategy:'메타 인식', strategyIcon:'🧠', reason:'메타 인식 콘텐츠는 전문성 어필 → 고가치 독자 유입',
      titles:[
        `${kw1} 예측이 매번 빗나가는 이유 — 구조적 분석`,
        `언론이 ${kw1}을 보도하는 방식이 판단을 왜곡하는 메커니즘`,
        `${kw1} 뉴스 볼수록 더 모르게 되는 확증 편향 이유`,
        `${kw2} 분석가들이 낙관론 쓰는 경제적 이유 총정리`,
      ]},
    { strategy:'메커니즘 해부', strategyIcon:'⚙️', reason:'작동 원리 설명글은 저장·북마크율 높아 유입 지속',
      titles:[
        `${kw1} 정책이 실제로 확정되기까지 거치는 5단계`,
        `${kw1} 시작되면 돈이 이동하는 경로 — 단계별 정리`,
        `${kw1} 뒤에서 움직이는 숨은 주체들 완전 분석`,
        `${kw2}이 실제 경제에 반영되기까지 걸리는 시간과 이유`,
      ]},
    { strategy:'제3자 시각', strategyIcon:'🌍', reason:'해외 반응 키워드는 한국어 블로그 희귀 → SEO 상위 독점 가능',
      titles:[
        `베트남·태국이 ${kw1}을 한국과 전혀 다르게 보는 이유`,
        `독일·프랑스 언론이 ${kw1}을 설명하는 방식 — 비교 분석`,
        `중동 산유국이 ${kw1} 앞에서 계산하는 것들`,
        `브라질·멕시코가 ${kw2}에서 이득 보는 역설적 이유`,
      ]},
    { strategy:'역설·아이러니', strategyIcon:'🎭', reason:'역설 구조 제목은 클릭률 높아 SNS 유입 극대화',
      titles:[
        `${kw1}의 역설 — 싸우면서 서로 먹여 살리는 공생 구조`,
        `${kw1} 잡으려다 오히려 키운 정책들 — 역효과 사례 정리`,
        `${kw1}에서 이긴 나라가 더 빨리 몰락한 이유`,
        `${kw1} 해결하려다 더 큰 문제 만든 역사 — 의도와 결과`,
      ]},
  ];

  const pool: Omit<GeneratedTitle, 'id' | 'verifyStatus'>[] = [];
  for (const tmpl of templates) {
    for (const title of tmpl.titles) {
      pool.push({ title, strategy: tmpl.strategy, strategyIcon: tmpl.strategyIcon, category: cat, reason: tmpl.reason });
    }
  }
  return pool;
}

export function generateBlogTitles(input: string, selectedStrategies: string[]): GenerateResult {
  const pool = buildBlogTitlePool(input);
  const filtered = selectedStrategies.length > 0
    ? pool.filter(t => {
        const found = STRATEGIES.find(s => s.name === t.strategy);
        return found ? selectedStrategies.includes(found.id) : false;
      })
    : pool;

  const deduped = deduplicateTitles(filtered);
  const dedupRemoved = filtered.length - deduped.length;
  const titles = deduped
    .sort(() => Math.random() - 0.5)
    .map((t, i) => ({ ...t, id: `tb-${Date.now()}-${i}`, verifyStatus: 'idle' as VerifyStatus }));
  return { titles, totalGenerated: filtered.length, dedupRemoved };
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
