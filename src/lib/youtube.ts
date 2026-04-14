// ── YouTube Data API v3 wrapper + Trend & Angle Analysis ─────────────────

import { STRATEGIES } from './index';

const YT_BASE = 'https://www.googleapis.com/youtube/v3';

// ── API Key Management ─────────────────────────────────────────────────────
export const getApiKey   = ()         => localStorage.getItem('yt_api_key') ?? '';
export const saveApiKey  = (k: string) => localStorage.setItem('yt_api_key', k.trim());
export const clearApiKey = ()         => localStorage.removeItem('yt_api_key');
export const hasApiKey   = ()         => !!getApiKey();

// ── Types ─────────────────────────────────────────────────────────────────
export interface TrendKeyword {
  keyword:    string;
  count:      number;                                  // sample 내 출현 영상 수
  saturation: 'high' | 'medium' | 'low';
}

export interface AngleCoverage {
  strategyId:   string;
  strategyName: string;
  strategyIcon: string;
  count:        number;
  saturation:   'high' | 'medium' | 'low' | 'empty';
  isGap:        boolean;
}

export interface TrendResult {
  keywords:    TrendKeyword[];
  totalTitles: number;
}

export interface AngleResult {
  keyword:       string;
  totalSampled:  number;
  covered:       AngleCoverage[];   // isGap === false
  gaps:          AngleCoverage[];   // isGap === true
}

// ── Internal: YouTube search → title list ─────────────────────────────────
async function ytSearch(
  q: string,
  maxResults = 50,
  order: 'viewCount' | 'date' | 'relevance' = 'viewCount',
  publishedAfterMonths = 6,
): Promise<string[]> {
  const key = getApiKey();
  if (!key) throw new Error('YouTube API 키가 없습니다.');

  const after = new Date();
  after.setMonth(after.getMonth() - publishedAfterMonths);

  const url = new URL(`${YT_BASE}/search`);
  url.searchParams.set('part', 'snippet');
  url.searchParams.set('q', q);
  url.searchParams.set('type', 'video');
  url.searchParams.set('order', order);
  url.searchParams.set('maxResults', String(maxResults));
  url.searchParams.set('regionCode', 'KR');
  url.searchParams.set('relevanceLanguage', 'ko');
  url.searchParams.set('publishedAfter', after.toISOString());
  url.searchParams.set('key', key);

  const res = await fetch(url.toString());
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const msg = err?.error?.message ?? `HTTP ${res.status}`;
    throw new Error(msg);
  }
  const data = await res.json();
  return (data.items ?? [])
    .map((i: { snippet?: { title?: string } }) => i.snippet?.title ?? '')
    .filter(Boolean) as string[];
}

// ── Korean stopwords ───────────────────────────────────────────────────────
const STOP = new Set([
  '이','가','은','는','을','를','에','의','도','와','과','로','으로','에서',
  '부터','까지','란','이다','다','가장','더','때','뒤','대한','위한','관한',
  '같은','이런','저런','그','왜','어떻게','진짜','아무도','우리가','때문에',
  '안','볼','번','한','하는','하는데','모두','매번','과연','얼마나','어느',
  '아무','정말','지금','바로','있나','있다','없다','있는','없는','이번',
  '최근','올해','뉴스','총정리','정리','완전','핵심','알아야','보기','어떤',
  '무슨','무엇','그냥','그래서','하지만','그런데','또한','따라서','요즘',
  '결국','사실','대체','도대체','과연','제발','정말로','어쩌다','마침내',
]);

// ── Keyword frequency extraction (unigram + bigram) ────────────────────────
function extractKwFreq(titles: string[]): TrendKeyword[] {
  const freq = new Map<string, number>();

  for (const t of titles) {
    const words = t
      .replace(/[?!.,—·\[\]()\-\:\|\/「」『』<>《》【】]/g, ' ')
      .split(/\s+/)
      .map(w => w.trim())
      .filter(w => w.length >= 2 && !STOP.has(w) && !/^\d+$/.test(w));

    for (const w of words) freq.set(w, (freq.get(w) ?? 0) + 1);
    for (let i = 0; i < words.length - 1; i++) {
      const bi = `${words[i]} ${words[i + 1]}`;
      if (bi.replace(/\s/, '').length >= 4) {
        freq.set(bi, (freq.get(bi) ?? 0) + 1);
      }
    }
  }

  const sorted = [...freq.entries()]
    .filter(([k, v]) => v >= 2 && k.length <= 14)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 14);

  const max = sorted[0]?.[1] ?? 1;
  return sorted.map(([keyword, count]) => ({
    keyword,
    count,
    saturation:
      count / max > 0.55 ? 'high'
      : count / max > 0.25 ? 'medium'
      : 'low',
  }));
}

// ── Strategy angle signal keywords ────────────────────────────────────────
const SIGNALS: Record<string, string[]> = {
  beneficiary: ['수혜','이득','반사이익','조용히 돈','웃는','혜택','수혜국','반사'],
  history:     ['역사','년대','전쟁 때','비교','반복','패턴','닮은꼴','예전에도','당시'],
  myth_bust:   ['오해','사실은','진실','틀렸','거짓','의외','잘못','아니다','오히려'],
  everyday:    ['월급','장바구니','직장인','내 돈','생활비','통장','집값','아파트값','월세'],
  meta:        ['예측','왜곡','편향','미디어','언론이','착각','모른다','틀리는','분석가'],
  mechanism:   ['원리','메커니즘','작동','비밀','이면','숨겨진','구조를','흐름','경로'],
  thirdparty:  ['해외반응','외국은','미국은','일본은','유럽은','중국은','베트남','글로벌','해외에서'],
  paradox:     ['역설','아이러니','오히려','반대로','역효과','싸우면서','공생','모순'],
};

function detectAngles(titles: string[]): AngleCoverage[] {
  return STRATEGIES.map(s => {
    const sigs = SIGNALS[s.id] ?? [];
    const count = titles.filter(t => sigs.some(sig => t.includes(sig))).length;
    const saturation =
      count >= 8  ? 'high'
      : count >= 3 ? 'medium'
      : count >= 1 ? 'low'
      : 'empty';
    return {
      strategyId:   s.id,
      strategyName: s.name,
      strategyIcon: s.icon,
      count,
      saturation,
      isGap: count <= 2,
    };
  });
}

// ── Category → search queries mapping ─────────────────────────────────────
const CAT_QUERIES: Record<string, string[]> = {
  '경제':     ['한국 경제 분석',    '경제 위기 전망'],
  '부동산':   ['부동산 전망',        '집값 전망'],
  '주식/투자':['주식 투자 전략',    '코스피 전망'],
  'AI/기술':  ['AI 인공지능 전망',  '반도체 산업'],
  '무역/관세':['미중 무역전쟁',     '관세 전쟁'],
  '금융/통화':['금리 전망',          '환율 전망'],
};

// ── Public: Step 2 — 분야 내 트렌드 키워드 탐색 ───────────────────────────
export async function fetchTrendKeywords(category: string): Promise<TrendResult> {
  const queries = CAT_QUERIES[category] ?? [category];
  const all: string[] = [];

  for (const q of queries) {
    const titles = await ytSearch(q, 30, 'viewCount', 3);
    all.push(...titles);
  }
  // 최신순도 추가해서 신규 트렌드 반영
  const recent = await ytSearch(queries[0], 20, 'date', 1);
  all.push(...recent);

  const unique = [...new Set(all.filter(Boolean))];
  return { keywords: extractKwFreq(unique), totalTitles: unique.length };
}

// ── Public: Step 3 — 선택 키워드의 각도 포화도 분석 ──────────────────────
export async function analyzeAngles(keyword: string): Promise<AngleResult> {
  const titles = await ytSearch(keyword, 50, 'relevance', 12);
  const all = detectAngles(titles);
  return {
    keyword,
    totalSampled: titles.length,
    covered: all.filter(a => !a.isGap).sort((a, b) => b.count - a.count),
    gaps:    all.filter(a => a.isGap).sort((a, b) => a.count - b.count),
  };
}

export const CATEGORIES = ['경제', '부동산', '주식/투자', 'AI/기술', '무역/관세', '금융/통화'] as const;
