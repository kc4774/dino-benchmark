// ── YouTube 공식 API 검증 (사용자 본인 API 키 사용) ─────────────────────
//
// 구조: 브라우저 → YouTube Data API v3 직접 호출
//      (YouTube API는 브라우저 CORS 허용 ✅)
//      사용자가 자신의 API 키를 입력 → localStorage 보관
//      → 각자 하루 10,000 유닛 무료 할당량 사용
//
// Fallback: API 키 없을 때 → Invidious → Suggest API 순으로 자동 전환

import type { VerifyStatus } from '@/lib/index';

const YT_API_KEY_STORAGE = 'revtitle_yt_api_key';

export function getStoredApiKey(): string {
  return localStorage.getItem(YT_API_KEY_STORAGE) ?? '';
}
export function saveApiKey(key: string): void {
  localStorage.setItem(YT_API_KEY_STORAGE, key.trim());
}
export function clearApiKey(): void {
  localStorage.removeItem(YT_API_KEY_STORAGE);
}

function extractSearchKeywords(title: string): string {
  const stopWords = new Set([
    '이','가','은','는','을','를','에','의','도','와','과','로','으로',
    '에서','부터','까지','이란','란','이다','다','가장','더','때','뒤',
    '대한','위한','관한','같은','이런','저런','말고','아닌','진짜','실제',
    '왜','어떻게','무엇','누가','있는','없는','하는','되는','만든','보는',
  ]);
  const words = title
    .replace(/[?!.,—·\[\]()]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length >= 2 && !stopWords.has(w));
  return words.slice(0, 4).join(' ');
}

export interface VerifyResult {
  status: VerifyStatus;
  detail: string;
  count: number;
  method?: string; // 어떤 방식으로 검증했는지
}

// ── 1순위: 공식 YouTube Data API v3 ────────────────────────────────────
interface YtSearchItem {
  snippet?: { title?: string; channelTitle?: string };
}
interface YtSearchResponse {
  items?: YtSearchItem[];
  error?: { code: number; message: string };
}

async function searchViaYouTubeAPI(keywords: string, apiKey: string): Promise<string[]> {
  const q = encodeURIComponent(keywords);
  const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${q}&type=video&maxResults=15&key=${apiKey}&relevanceLanguage=ko`;
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  const data: YtSearchResponse = await res.json();

  if (data.error) throw new Error(`YouTube API 오류 ${data.error.code}: ${data.error.message}`);
  if (!Array.isArray(data.items)) return [];

  return data.items
    .map(item => item.snippet?.title ?? '')
    .filter(t => t.length > 2);
}

// ── 2순위: Invidious (오픈소스 YouTube 대체) ─────────────────────────────
const INVIDIOUS_INSTANCES = [
  'https://inv.nadeko.net',
  'https://invidious.lunar.icu',
  'https://invidious.privacyredirect.com',
  'https://iv.ggtyler.dev',
  'https://yt.artemislena.eu',
];

interface InvidiousVideo { type?: string; title?: string }

async function searchViaInvidious(keywords: string): Promise<string[]> {
  const q = encodeURIComponent(keywords);
  for (const instance of INVIDIOUS_INSTANCES) {
    try {
      const url = `${instance}/api/v1/search?q=${q}&type=video&page=1&fields=title,type`;
      const res = await fetch(url, { signal: AbortSignal.timeout(7000), headers: { Accept: 'application/json' } });
      if (!res.ok) continue;
      const data = await res.json() as InvidiousVideo[];
      if (!Array.isArray(data)) continue;
      const titles = data.filter(v => v.type === 'video').map(v => v.title ?? '').filter(t => t.length > 2);
      if (titles.length > 0) return titles;
    } catch { /* 다음 */ }
  }
  throw new Error('Invidious 실패');
}

// ── 3순위: YouTube Suggest (토픽 포화도) ────────────────────────────────
async function searchViaSuggest(keywords: string): Promise<string[]> {
  const q = encodeURIComponent(keywords);
  const url = `https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=${q}&hl=ko`;
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) return [];
  const data = await res.json() as [string, string[]];
  return Array.isArray(data[1]) ? data[1] : [];
}

// ── 유사도 계산 공통 함수 ────────────────────────────────────────────────
function calcSimilarity(videoTitles: string[], kwWords: string[], method: string): VerifyResult {
  const scored = videoTitles.map(t => {
    const matchCount = kwWords.filter(k => t.includes(k)).length;
    return { t, score: kwWords.length > 0 ? matchCount / kwWords.length : 0 };
  }).filter(x => x.score >= 0.4);

  if (scored.length === 0) {
    return { status: 'unique', detail: `유사 영상 없음 — 알고리즘 선점 가능! 🎯 (${videoTitles.length}개 검사)`, count: 0, method };
  }

  const top = scored.sort((a, b) => b.score - a.score)[0];
  const count = scored.length;

  if (top.score >= 0.75 || count >= 4) {
    return { status: 'exists', detail: `유사 영상 ${count}개 — "${top.t.slice(0, 36)}..."`, count, method };
  }
  return { status: 'similar', detail: `유사 가능성 ${count}개 — 제목 각도 조정 권장`, count, method };
}

// ── 메인 검증 함수 ───────────────────────────────────────────────────────
export async function verifyTitleOnYouTube(title: string): Promise<VerifyResult> {
  const keywords = extractSearchKeywords(title);
  if (!keywords) return { status: 'error', detail: '키워드 추출 실패', count: 0 };
  const kwWords = keywords.split(' ').filter(w => w.length >= 2);
  const apiKey = getStoredApiKey();

  // 1순위: 공식 YouTube API (사용자 키 있을 때)
  if (apiKey) {
    try {
      const titles = await searchViaYouTubeAPI(keywords, apiKey);
      return calcSimilarity(titles, kwWords, 'YouTube API');
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      if (msg.includes('403') || msg.includes('keyInvalid')) {
        return { status: 'error', detail: 'API 키가 유효하지 않습니다. 설정에서 확인해주세요.', count: 0, method: 'YouTube API' };
      }
      if (msg.includes('quotaExceeded')) {
        return { status: 'error', detail: '오늘 할당량 초과 (10,000 유닛/일). 내일 초기화됩니다.', count: 0, method: 'YouTube API' };
      }
      // 기타 오류 → fallback
    }
  }

  // 2순위: Invidious
  try {
    const titles = await searchViaInvidious(keywords);
    return calcSimilarity(titles, kwWords, 'Invidious');
  } catch { /* fallback */ }

  // 3순위: Suggest API
  try {
    const suggestions = await searchViaSuggest(keywords);
    const matched = suggestions.filter(s => kwWords.filter(k => s.includes(k)).length >= 1);
    if (matched.length === 0) return { status: 'unique', detail: '검색 제안 없음 — 희귀 주제 🎯', count: 0, method: 'Suggest' };
    if (matched.length >= 5) return { status: 'exists', detail: `검색 제안 포화 (${matched.length}개)`, count: matched.length, method: 'Suggest' };
    return { status: 'similar', detail: `검색 제안 ${matched.length}개`, count: matched.length, method: 'Suggest' };
  } catch {
    return { status: 'error', detail: '모든 방법 실패 — 재시도 버튼을 눌러주세요', count: 0 };
  }
}
