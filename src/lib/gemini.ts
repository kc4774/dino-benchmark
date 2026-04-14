// ── OpenRouter API 연동 (Gemini 2.5 Flash) ────────────────────────────────
// 디노 v5.5와 동일한 OpenRouter 구조 사용

import type { GeneratedTitle, VerifyStatus } from './index';

const OR_BASE   = 'https://openrouter.ai/api/v1/chat/completions';
const OR_MODEL  = 'google/gemini-2.5-flash-preview:thinking'; // Gemini 2.5 Flash (OR)

// ── Key Management ─────────────────────────────────────────────────────────
export const getGeminiKey  = () => localStorage.getItem('openrouter_api_key') ?? '';
export const saveGeminiKey = (k: string) => localStorage.setItem('openrouter_api_key', k.trim());
export const clearGeminiKey= () => localStorage.removeItem('openrouter_api_key');
export const hasGeminiKey  = () => !!getGeminiKey();

// ── YouTube 광고주 친화적 가이드라인 ─────────────────────────────────────
const ADVERTISER_GUIDELINES = `
YouTube 광고주 친화적 콘텐츠 가이드라인을 반드시 준수하세요:

금지 사항 (제목에 포함하면 안 됨):
- 욕설, 저속한 표현
- 폭력, 유혈, 부상 묘사
- 성적 내용, 선정적 표현
- 충격적/혐오감 유발 표현
- 증오성·차별적 표현
- 마약, 담배, 총기 관련
- 논란 조장, 도발, 비하
- 민감한 사건 자극적 표현
- 오해를 불러일으키는 내용

권장 사항:
- 교육적, 정보성 내용
- 중립적이고 객관적인 표현
- 궁금증 유발 (클릭률 높음)
- 구체적 수치나 대비 활용
- 뉴스·분석·다큐 형식
`;

// ── 전략별 각도 설명 ───────────────────────────────────────────────────────
const STRATEGY_DESC: Record<string, string> = {
  beneficiary: '피해자 대신 숨은 수혜자·반사이익 받는 쪽 조명',
  history:     '과거 역사적 사례와 현재 비교 (1930년대, 1970년대 등)',
  myth_bust:   '일반적 상식·통념을 데이터로 반박',
  everyday:    '거시경제를 월급·집값·장바구니 등 개인 삶과 연결',
  meta:        '예측 실패 구조, 미디어 왜곡, 전문가 오류 분석',
  mechanism:   '작동 원리·돈의 흐름·숨은 메커니즘 해부',
  thirdparty:  '한국이 아닌 제3국(베트남·유럽·중동 등) 시각으로 분석',
  paradox:     '역설·아이러니·의도치 않은 결과 구조 분석',
};

// ── OpenRouter 호출 공통 함수 (디노 v5.5 callAPI 동일 패턴) ───────────────
async function callOpenRouter(
  systemPrompt: string,
  userPrompt: string,
  maxTokens = 2048,
): Promise<string> {
  const key = getGeminiKey();
  if (!key) throw new Error('OpenRouter API 키가 없습니다.');

  const res = await fetch(OR_BASE, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${key}`,
      'HTTP-Referer': window.location.origin,
      'X-Title': 'dino-reverse-benchmark',
    },
    body: JSON.stringify({
      model: OR_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user',   content: userPrompt   },
      ],
      max_tokens: maxTokens,
      temperature: 0.9,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    // OpenRouter 에러 구조
    const msg = (err as { error?: { message?: string } })?.error?.message
      ?? `OpenRouter HTTP ${res.status}`;
    throw new Error(msg);
  }

  const data = await res.json() as {
    choices?: { message?: { content?: string } }[];
  };
  return data?.choices?.[0]?.message?.content ?? '';
}

// ── 메인 생성 함수 ─────────────────────────────────────────────────────────
export async function generateWithGemini(
  keyword: string,
  gapAngles: { strategyId: string; strategyName: string; strategyIcon: string }[],
  titlesPerAngle = 4,
): Promise<GeneratedTitle[]> {
  if (!getGeminiKey()) throw new Error('OpenRouter API 키가 없습니다.');
  if (gapAngles.length === 0) throw new Error('생성할 각도가 없습니다.');

  const angleDescriptions = gapAngles
    .map(a => `- ${a.strategyIcon} ${a.strategyName}: ${STRATEGY_DESC[a.strategyId] ?? a.strategyName}`)
    .join('\n');

  const systemPrompt = `당신은 한국 유튜브 경제·시사 채널 전문 타이틀 작성가입니다.
반드시 JSON 형식으로만 응답하고, 다른 텍스트는 절대 포함하지 마세요.
코드블록(\`\`\`)도 사용하지 마세요.`;

  const userPrompt = `주제 키워드: "${keyword}"

아래 각도는 유튜브에서 아직 아무도 다루지 않은 공백 각도입니다:
${angleDescriptions}

${ADVERTISER_GUIDELINES}

위 조건을 지키며 각 각도별로 정확히 ${titlesPerAngle}개씩 유튜브 제목을 만들어주세요.

규칙:
1. 제목은 20~35자 내외 한국어
2. 클릭률 높은 구성 (숫자, 대비, 반전, 궁금증 활용)
3. 각도마다 서로 다른 구체적 소재 사용 (중복 금지)
4. 광고주 친화적 가이드라인 100% 준수
5. 교육적·정보성 콘텐츠 톤 유지
6. 각 각도 내 4개 제목이 모두 다른 내용 (동의어 반복 금지)

아래 JSON 형식으로만 응답 (다른 텍스트, 코드블록 없이 순수 JSON):
{
${gapAngles.map(a => `  "${a.strategyId}": ["제목1", "제목2", "제목3", "제목4"]`).join(',\n')}
}`;

  const raw = await callOpenRouter(systemPrompt, userPrompt, 2048);

  // JSON 파싱 (코드블록 제거 후)
  const cleaned = raw.replace(/```json\s*/gi, '').replace(/```\s*/gi, '').trim();
  const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('응답 파싱 실패: ' + raw.slice(0, 200));

  const parsed: Record<string, string[]> = JSON.parse(jsonMatch[0]);
  const results: GeneratedTitle[] = [];

  for (const angle of gapAngles) {
    const titles = parsed[angle.strategyId] ?? [];
    titles.slice(0, titlesPerAngle).forEach((title, i) => {
      results.push({
        id: `or-${angle.strategyId}-${Date.now()}-${i}`,
        title: title.trim(),
        strategy: angle.strategyName,
        strategyIcon: angle.strategyIcon,
        category: keyword,
        reason: `AI 생성 (OpenRouter·Gemini 2.5 Flash) · ${STRATEGY_DESC[angle.strategyId] ?? angle.strategyName} · 광고주 친화적 ✅`,
        verifyStatus: 'idle' as VerifyStatus,
        verifyMethod: 'openrouter',
      });
    });
  }

  return results;
}
