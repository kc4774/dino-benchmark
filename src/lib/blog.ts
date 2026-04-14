// ── Blog Search: Google Custom Search API + Naver Blog API (via CF Worker) ─

import { STRATEGIES } from './index';

// ── Key Management ─────────────────────────────────────────────────────────
export const getGoogleKey    = () => localStorage.getItem('google_search_key') ?? '';
export const getGoogleCx     = () => localStorage.getItem('google_cx') ?? '';
export const getNaverClientId  = () => localStorage.getItem('naver_client_id') ?? '';
export const getNaverClientSec = () => localStorage.getItem('naver_client_secret') ?? '';
export const getNaverWorkerUrl = () => localStorage.getItem('naver_worker_url') ?? '';

export const saveGoogleKeys = (key: string, cx: string) => {
  localStorage.setItem('google_search_key', key.trim());
  localStorage.setItem('google_cx', cx.trim());
};
export const saveNaverKeys = (id: string, sec: string, url: string) => {
  localStorage.setItem('naver_client_id', id.trim());
  localStorage.setItem('naver_client_secret', sec.trim());
  localStorage.setItem('naver_worker_url', url.trim());
};
export const clearGoogleKeys = () => {
  localStorage.removeItem('google_search_key');
  localStorage.removeItem('google_cx');
};
export const clearNaverKeys = () => {
  localStorage.removeItem('naver_client_id');
  localStorage.removeItem('naver_client_secret');
  localStorage.removeItem('naver_worker_url');
};

export const hasGoogleKey = () => !!getGoogleKey() && !!getGoogleCx();
export const hasNaverKey  = () => !!getNaverClientId() && !!getNaverWorkerUrl();

// ── Types ──────────────────────────────────────────────────────────────────
export type BlogPlatform = 'naver' | 'google' | 'both';

export interface CrossAngleCoverage {
  strategyId:   string;
  strategyName: string;
  strategyIcon: string;
  ytCount:      number;   // YouTube 영상 수 (cross 모드일 때)
  naverCount:   number;   // 네이버 블로그 글 수
  googleCount:  number;   // 구글 검색 결과 수
  totalCount:   number;   // 합산
  saturation:   'high' | 'medium' | 'low' | 'empty';
  isGap:        boolean;
  isBlueOcean:  boolean;  // 모든 플랫폼에서 공백 → 완전 블루오션
}

export interface BlogAngleResult {
  keyword:      string;
  platform:     BlogPlatform;
  totalSampled: { naver: number; google: number };
  covered:      CrossAngleCoverage[];
  gaps:         CrossAngleCoverage[];
}

export interface CrossPlatformResult {
  keyword:      string;
  totalSampled: { yt: number; naver: number; google: number };
  coverage:     CrossAngleCoverage[];
  blueOceans:   CrossAngleCoverage[];  // isGap on ALL platforms
  gaps:         CrossAngleCoverage[];  // isGap on at least one
}

// ── Strategy Signal Keywords ───────────────────────────────────────────────
const SIGNALS: Record<string, string[]> = {
  beneficiary: ['수혜','이득','반사이익','조용히 돈','웃는','혜택','수혜국'],
  history:     ['역사','년대','비교','반복','패턴','닮은꼴','예전에도','당시'],
  myth_bust:   ['오해','사실은','진실','틀렸','거짓','의외','잘못','아니다'],
  everyday:    ['월급','장바구니','직장인','내 돈','생활비','통장','집값','월세'],
  meta:        ['예측','왜곡','편향','미디어','언론이','착각','모른다','틀리는'],
  mechanism:   ['원리','메커니즘','작동','비밀','이면','숨겨진','구조','흐름'],
  thirdparty:  ['해외반응','외국은','미국은','일본은','유럽은','중국은','베트남','글로벌'],
  paradox:     ['역설','아이러니','오히려','반대로','역효과','싸우면서','공생'],
};

function detectCounts(texts: string[]): Record<string, number> {
  const res: Record<string, number> = {};
  for (const s of STRATEGIES) {
    const sigs = SIGNALS[s.id] ?? [];
    res[s.id] = texts.filter(t => sigs.some(sig => t.includes(sig))).length;
  }
  return res;
}

// ── Google Custom Search ───────────────────────────────────────────────────
export async function searchGoogle(keyword: string): Promise<string[]> {
  const key = getGoogleKey();
  const cx  = getGoogleCx();
  if (!key || !cx) throw new Error('Google Custom Search API 키 또는 CX(검색엔진 ID)가 없습니다.');

  const url = new URL('https://www.googleapis.com/customsearch/v1');
  url.searchParams.set('key', key);
  url.searchParams.set('cx', cx);
  url.searchParams.set('q', `${keyword} 블로그`);
  url.searchParams.set('num', '10');
  url.searchParams.set('lr', 'lang_ko');

  const res = await fetch(url.toString());
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message ?? `Google API HTTP ${res.status}`);
  }
  const data = await res.json();
  return (data.items ?? []).map(
    (i: { title?: string; snippet?: string }) =>
      `${i.title ?? ''} ${i.snippet ?? ''}`
  );
}

// ── Naver Blog Search (via Cloudflare Worker) ──────────────────────────────
// 필요한 Cloudflare Worker 코드 (사용자가 배포):
// addEventListener('fetch', e => e.respondWith(handle(e.request)))
// async function handle(req) {
//   const u = new URL(req.url)
//   const q = u.searchParams.get('q')
//   const cid = u.searchParams.get('cid')
//   const csec = u.searchParams.get('csec')
//   const r = await fetch(
//     `https://openapi.naver.com/v1/search/blog.json?query=${encodeURIComponent(q)}&display=100`,
//     { headers: { 'X-Naver-Client-Id': cid, 'X-Naver-Client-Secret': csec } }
//   )
//   const data = await r.json()
//   return new Response(JSON.stringify(data), {
//     headers: { 'Content-Type':'application/json','Access-Control-Allow-Origin':'*' }
//   })
// }
export async function searchNaver(keyword: string): Promise<string[]> {
  const workerUrl = getNaverWorkerUrl();
  const clientId  = getNaverClientId();
  const clientSec = getNaverClientSec();
  if (!workerUrl) throw new Error('Cloudflare Worker URL이 없습니다. 설정에서 등록해주세요.');

  const url = new URL(workerUrl);
  url.searchParams.set('q',    keyword);
  url.searchParams.set('cid',  clientId);
  url.searchParams.set('csec', clientSec);

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`Naver API HTTP ${res.status}`);
  const data = await res.json();
  return (data.items ?? []).map(
    (i: { title?: string; description?: string }) =>
      `${(i.title ?? '').replace(/<[^>]+>/g, '')} ${(i.description ?? '').replace(/<[^>]+>/g, '')}`
  );
}

// ── Blog Angle Analysis ────────────────────────────────────────────────────
export async function analyzeBlogAngles(
  keyword: string,
  platform: BlogPlatform,
): Promise<BlogAngleResult> {
  let naverTexts:  string[] = [];
  let googleTexts: string[] = [];

  if (platform === 'naver' || platform === 'both') {
    naverTexts = await searchNaver(keyword).catch((): string[] => []);
  }
  if (platform === 'google' || platform === 'both') {
    googleTexts = await searchGoogle(keyword).catch((): string[] => []);
  }

  const nc = detectCounts(naverTexts);
  const gc = detectCounts(googleTexts);

  const all: CrossAngleCoverage[] = STRATEGIES.map(s => {
    const n     = nc[s.id] ?? 0;
    const g     = gc[s.id] ?? 0;
    const total = n + g;
    const sat   = total >= 8 ? 'high' : total >= 3 ? 'medium' : total >= 1 ? 'low' : 'empty';
    const isGap = total <= 2;
    return {
      strategyId: s.id, strategyName: s.name, strategyIcon: s.icon,
      ytCount: 0, naverCount: n, googleCount: g, totalCount: total,
      saturation: sat, isGap,
      isBlueOcean: n === 0 && g === 0,
    };
  });

  return {
    keyword, platform,
    totalSampled: { naver: naverTexts.length, google: googleTexts.length },
    covered: all.filter(a => !a.isGap).sort((a, b) => b.totalCount - a.totalCount),
    gaps:    all.filter(a => a.isGap).sort((a, b) => a.totalCount - b.totalCount),
  };
}

// ── Cross-Platform Analysis (YouTube + Blog) ───────────────────────────────
export function mergeCrossPlatform(
  ytCounts:    Record<string, number>,
  naverTexts:  string[],
  googleTexts: string[],
  keyword:     string,
  totalYt:     number,
): CrossPlatformResult {
  const nc = detectCounts(naverTexts);
  const gc = detectCounts(googleTexts);

  const coverage: CrossAngleCoverage[] = STRATEGIES.map(s => {
    const yt    = ytCounts[s.id]  ?? 0;
    const n     = nc[s.id]        ?? 0;
    const g     = gc[s.id]        ?? 0;
    const total = yt + n + g;
    const sat   = total >= 10 ? 'high' : total >= 4 ? 'medium' : total >= 1 ? 'low' : 'empty';
    const isGap        = total <= 3;
    const isBlueOcean  = yt === 0 && n === 0 && g === 0;
    return {
      strategyId: s.id, strategyName: s.name, strategyIcon: s.icon,
      ytCount: yt, naverCount: n, googleCount: g, totalCount: total,
      saturation: sat, isGap, isBlueOcean,
    };
  });

  return {
    keyword,
    totalSampled: { yt: totalYt, naver: naverTexts.length, google: googleTexts.length },
    coverage,
    blueOceans: coverage.filter(c => c.isBlueOcean).sort((a, b) => a.totalCount - b.totalCount),
    gaps:       coverage.filter(c => c.isGap).sort((a, b) => a.totalCount - b.totalCount),
  };
}

// ── YouTube angle counts extractor (for cross mode) ───────────────────────
export function extractYtAngleCounts(titles: string[]): Record<string, number> {
  return detectCounts(titles);
}

// ── Trend keyword extraction ───────────────────────────────────────────────
const STOP = new Set([
  '이','가','은','는','을','를','에','의','도','와','과','로','으로','에서','란','이다','다',
  '가장','더','때','한','하는','모두','지금','바로','있나','있다','없다','있는','없는',
  '최근','올해','뉴스','총정리','정리','완전','핵심','어떤','무슨','무엇','대한','위한',
]);

function extractKwFreq(texts: string[]) {
  const freq = new Map<string, number>();
  for (const t of texts) {
    const words = t
      .replace(/[?!.,—·\[\]()\-\:\|\/「」<>《》【】]/g, ' ')
      .split(/\s+/).map(w => w.trim())
      .filter(w => w.length >= 2 && !STOP.has(w) && !/^\d+$/.test(w));
    for (const w of words) freq.set(w, (freq.get(w) ?? 0) + 1);
    for (let i = 0; i < words.length - 1; i++) {
      const bi = `${words[i]} ${words[i+1]}`;
      if (bi.replace(/\s/, '').length >= 4) freq.set(bi, (freq.get(bi) ?? 0) + 1);
    }
  }
  const sorted = [...freq.entries()]
    .filter(([k, v]) => v >= 2 && k.length <= 14)
    .sort((a, b) => b[1] - a[1]).slice(0, 14);
  const max = sorted[0]?.[1] ?? 1;
  return sorted.map(([keyword, count]) => ({
    keyword, count,
    saturation: (count / max > 0.55 ? 'high' : count / max > 0.25 ? 'medium' : 'low') as 'high' | 'medium' | 'low',
  }));
}

const CAT_QUERIES: Record<string, string> = {
  '경제': '한국 경제 분석', '부동산': '부동산 전망', '주식/투자': '주식 투자',
  'AI/기술': 'AI 인공지능', '무역/관세': '관세 무역전쟁', '금융/통화': '금리 환율',
};

export async function fetchBlogTrendKeywords(category: string, platform: BlogPlatform) {
  const q = CAT_QUERIES[category] ?? category;
  const texts: string[] = [];
  if (platform === 'naver' || platform === 'both') {
    texts.push(...await searchNaver(q).catch((): string[] => []));
  }
  if (platform === 'google' || platform === 'both') {
    texts.push(...await searchGoogle(q).catch((): string[] => []));
  }
  return { keywords: extractKwFreq(texts), totalTitles: texts.length };
}
