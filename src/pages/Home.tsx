import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Copy, Check, ChevronRight, ChevronLeft, Key, X, Search, Zap, Sparkles, Settings } from 'lucide-react';
import {
  STRATEGIES, generateTitles,
  type GeneratedTitle, type GenerateResult,
} from '@/lib/index';
import {
  fetchTrendKeywords, analyzeAngles,
  getApiKey, saveApiKey, clearApiKey as clearYtKey, hasApiKey,
  CATEGORIES,
  type AngleResult,
} from '@/lib/youtube';
import {
  generateWithGemini,
  getGeminiKey, saveGeminiKey, clearGeminiKey, hasGeminiKey,
} from '@/lib/gemini';

// ── CopyBtn ────────────────────────────────────────────────────────────────
function CopyBtn({ text }: { text: string }) {
  const [c, setC] = useState(false);
  return (
    <button onClick={() => { navigator.clipboard.writeText(text); setC(true); setTimeout(() => setC(false), 1500); }}
      className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-all text-white/60 hover:text-white flex-shrink-0">
      {c ? <Check size={12}/> : <Copy size={12}/>}
    </button>
  );
}

// ── Step Bar ───────────────────────────────────────────────────────────────
const STEPS = ['분야 선택', '트렌드 탐색', '각도 분석', '제목 생성'] as const;
function StepBar({ current }: { current: number }) {
  return (
    <div className="flex items-center justify-center gap-0 mb-8 flex-wrap gap-y-2">
      {STEPS.map((label, i) => {
        const idx = i + 1;
        const done = idx < current; const active = idx === current;
        return (
          <div key={label} className="flex items-center">
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold
              ${active ? 'bg-white text-black' : done ? 'bg-white/20 text-white' : 'bg-white/5 text-white/30'}`}>
              <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-black
                ${active ? 'bg-black text-white' : done ? 'bg-white/40 text-white' : 'bg-white/10 text-white/30'}`}>
                {done ? '✓' : idx}
              </span>
              {label}
            </div>
            {i < STEPS.length - 1 && <ChevronRight size={12} className="mx-1 text-white/15"/>}
          </div>
        );
      })}
    </div>
  );
}

// ── API Key Modal ──────────────────────────────────────────────────────────
function ApiKeyModal({ onClose }: { onClose: () => void }) {
  const [tab,   setTab]   = useState<'yt'|'gemini'>('yt');
  const [ytKey, setYtKey] = useState(getApiKey());
  const [gmKey, setGmKey] = useState(getGeminiKey());
  const [saved, setSaved] = useState(false);

  const save = () => {
    if (tab === 'yt')     saveApiKey(ytKey);
    if (tab === 'gemini') saveGeminiKey(gmKey);
    setSaved(true);
    setTimeout(() => { setSaved(false); onClose(); }, 900);
  };

  return (
    <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <motion.div initial={{ scale:.92, y:20 }} animate={{ scale:1, y:0 }} exit={{ scale:.92 }}
        className="bg-black border border-white/20 rounded-2xl p-6 w-full max-w-lg">

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Settings size={15} className="text-white"/>
            <span className="font-bold text-white">API 키 설정</span>
          </div>
          <button onClick={onClose} className="text-white/40 hover:text-white"><X size={15}/></button>
        </div>

        {/* 탭 */}
        <div className="flex gap-2 mb-5">
          {[
            { id:'yt'     as const, icon:'🎥', label:'YouTube API',  active: hasApiKey()    },
            { id:'gemini' as const, icon:'🤖', label:'OpenRouter AI', active: hasGeminiKey() },
          ].map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5
                ${tab === t.id ? 'bg-white text-black' : 'bg-white/5 text-white/50 hover:bg-white/10'}`}>
              {t.icon} {t.label}
              {t.active && <span className="w-1.5 h-1.5 rounded-full bg-green-400"/>}
            </button>
          ))}
        </div>

        <div className="space-y-4 max-h-96 overflow-y-auto pr-1">

          {/* YouTube 탭 */}
          {tab === 'yt' && (<>
            <div className="bg-white/5 rounded-xl p-3 text-xs text-white/50">
              🎥 <span className="text-white font-bold">하루 10,000유닛 무료</span> · 트렌드 탐색 1회 약 300유닛 소모
            </div>
            {[
              { step:1, title:'Google 계정으로 접속', link:'https://console.cloud.google.com', linkText:'console.cloud.google.com 열기', desc:'Google 계정만 있으면 됩니다. 신용카드 없이도 무료 사용 가능합니다.' },
              { step:2, title:'새 프로젝트 만들기', desc:'상단 "프로젝트 선택" → "새 프로젝트" → 이름 아무거나 입력 → "만들기"' },
              { step:3, title:'YouTube Data API v3 활성화', link:'https://console.cloud.google.com/apis/library/youtube.googleapis.com', linkText:'YouTube API 바로가기', desc:'위 링크 클릭 → "사용" 버튼 클릭' },
              { step:4, title:'API 키 발급', link:'https://console.cloud.google.com/apis/credentials', linkText:'사용자 인증 정보 바로가기', desc:'"+ 사용자 인증 정보 만들기" → "API 키" 선택 → 키 복사' },
            ].map(s => (
              <div key={s.step} className="flex gap-3">
                <span className="w-5 h-5 rounded-full bg-white text-black text-[10px] font-black flex items-center justify-center flex-shrink-0 mt-0.5">{s.step}</span>
                <div className="flex-1">
                  <p className="text-white font-bold text-xs mb-0.5">{s.title}</p>
                  {s.link && <a href={s.link} target="_blank" rel="noopener" className="text-[10px] text-blue-400 underline hover:text-blue-300 block mb-1">🔗 {s.linkText}</a>}
                  <p className="text-white/40 text-[10px] leading-relaxed">{s.desc}</p>
                </div>
              </div>
            ))}
            <div className="pt-3 border-t border-white/10">
              <p className="text-xs text-white/50 mb-2">발급받은 API 키 입력</p>
              <input type="password" value={ytKey} onChange={e => setYtKey(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && save()}
                placeholder="AIzaSy..."
                className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-white/40"/>
            </div>
            {hasApiKey() && <button onClick={() => { clearYtKey(); setYtKey(''); }} className="text-xs text-red-400 hover:text-red-300">키 삭제</button>}
          </>)}

          {/* Gemini 탭 */}
          {tab === 'gemini' && (<>
            <div className="bg-purple-500/10 border border-purple-500/25 rounded-xl p-3 text-xs">
              <p className="text-white font-bold mb-1">🤖 OpenRouter AI (Gemini 2.5 Flash) = 광고주 친화적 제목 자동 생성</p>
              <p className="text-white/50">
                유튜브 광고주 친화 가이드라인을 AI가 자동 적용<br/>
                <span className="text-white font-bold">디노 v5.5와 동일한 OpenRouter 구조</span> · 저렴한 크레딧 방식
              </p>
            </div>
            {[
              { step:1, title:'회원가입', link:'https://openrouter.ai/keys', linkText:'openrouter.ai/keys 바로가기', desc:'Google/GitHub 계정으로 빠르게 가입 가능' },
              { step:2, title:'API 키 발급', desc:'Keys 메뉴 → Create Key 클릭 → sk-or-로 시작하는 키 복사' },
              { step:3, title:'크레딧 충전', desc:'Credits 메뉴 → Gemini 2.5 Flash는 매우 저렴 (아주 적은 비용)' },
            ].map(s => (
              <div key={s.step} className="flex gap-3">
                <span className="w-5 h-5 rounded-full bg-purple-400 text-black text-[10px] font-black flex items-center justify-center flex-shrink-0 mt-0.5">{s.step}</span>
                <div className="flex-1">
                  <p className="text-white font-bold text-xs mb-0.5">{s.title}</p>
                  {s.link && <a href={s.link} target="_blank" rel="noopener" className="text-[10px] text-blue-400 underline hover:text-blue-300 block mb-1">🔗 {s.linkText}</a>}
                  <p className="text-white/40 text-[10px] leading-relaxed">{s.desc}</p>
                </div>
              </div>
            ))}
            <div className="pt-3 border-t border-white/10">
              <p className="text-xs text-white/50 mb-2">OpenRouter API 키 입력 (sk-or-로 시작)</p>
              <input type="password" value={gmKey} onChange={e => setGmKey(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && save()}
                placeholder="sk-or-v3-..."
                className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-white/40"/>
            </div>
            {hasGeminiKey() && <button onClick={() => { clearGeminiKey(); setGmKey(''); }} className="text-xs text-red-400 hover:text-red-300">키 삭제</button>}
          </>)}

        </div>

        <button onClick={save}
          className={`w-full mt-5 py-3 rounded-xl text-sm font-black transition-all ${saved ? 'bg-white/20 text-white' : 'bg-white text-black hover:bg-gray-100'}`}>
          {saved ? '✓ 저장됨' : '저장'}
        </button>
      </motion.div>
    </motion.div>
  );
}

// ── Saturation Badge ──────────────────────────────────────────────────────
function SatBadge({ sat, count }: { sat: string; count: number }) {
  const cfg: Record<string, string> = {
    high:   'bg-red-500/20 text-red-300 border-red-500/30',
    medium: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
    low:    'bg-green-500/20 text-green-300 border-green-500/30',
    empty:  'bg-blue-500/20 text-blue-300 border-blue-500/30',
  };
  const lbl: Record<string, string> = { high:'포화', medium:'경쟁', low:'적음', empty:'공백!' };
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full border font-bold ${cfg[sat] ?? ''}`}>
      {lbl[sat] ?? ''}{count > 0 ? ` ${count}편` : ''}
    </span>
  );
}

// ── Title Card ────────────────────────────────────────────────────────────
function TitleCard({ item, index }: { item: GeneratedTitle; index: number }) {
  const isAI = item.verifyMethod === 'gemini' || item.verifyMethod === 'openrouter';
  return (
    <motion.div initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay: index * 0.04 }}
      className={`border rounded-xl p-4 hover:bg-white/8 transition-all ${isAI ? 'bg-purple-500/5 border-purple-500/20 hover:border-purple-500/35' : 'bg-white/5 border-white/10 hover:border-white/20'}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
            <span className="text-base leading-none">{item.strategyIcon}</span>
            <span className="text-xs text-white/40">{item.strategy}</span>
            {isAI
              ? <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">🤖 AI · 광고주 친화적 ✅</span>
              : <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/5 text-white/25 border border-white/10">📋 템플릿</span>
            }
          </div>
          <p className="text-white font-bold text-sm leading-snug">{item.title}</p>
          <p className="text-white/35 text-xs mt-1.5 leading-relaxed">{item.reason}</p>
        </div>
        <CopyBtn text={item.title}/>
      </div>
    </motion.div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────
export default function Home() {
  const [step,        setStep]    = useState<1|2|3|4>(1);
  const [category,    setCat]     = useState('');
  const [customInput, setCustom]  = useState('');
  const [loading,     setLoading] = useState(false);
  const [loadMsg,     setLoadMsg] = useState('');
  const [error,       setError]   = useState('');
  const [showModal,   setModal]   = useState(false);
  const [, forceUpdate] = useState(0);

  // Step 2
  const [trendKws,   setTrendKws]  = useState<{ keyword: string; count: number; saturation: 'high'|'medium'|'low' }[]>([]);
  const [trendTotal, setTrendTotal]= useState(0);

  // Step 3
  const [selectedKw,  setSelKw]   = useState('');
  const [angleResult, setAngle]   = useState<AngleResult | null>(null);

  // Step 4
  const [titles,    setTitles]    = useState<GeneratedTitle[]>([]);
  const [genResult, setGenResult] = useState<GenerateResult | null>(null);
  const copiedAll = useRef(false);

  const apiOk = hasApiKey();

  // ── Step 2 ────────────────────────────────────────────────────────────
  const handleTrendSearch = useCallback(async () => {
    const q = category === '직접입력' ? customInput.trim() : category;
    if (!q) return;
    setLoading(true); setError(''); setLoadMsg('유튜브 트렌드 분석 중...');
    try {
      const r = await fetchTrendKeywords(q);
      setTrendKws(r.keywords);
      setTrendTotal(r.totalTitles);
      setStep(2);
    } catch(e) { setError(String(e)); }
    finally { setLoading(false); setLoadMsg(''); }
  }, [category, customInput]);

  // ── Step 3 ────────────────────────────────────────────────────────────
  const handleKeywordSelect = useCallback(async (kw: string) => {
    setSelKw(kw); setLoading(true); setError('');
    setLoadMsg(`"${kw}" 각도 포화도 분석 중...`);
    try {
      const r = await analyzeAngles(kw);
      setAngle(r);
      setStep(3);
    } catch(e) { setError(String(e)); }
    finally { setLoading(false); setLoadMsg(''); }
  }, []);

  // ── Step 4 ────────────────────────────────────────────────────────────
  const handleGenerate = useCallback(async () => {
    if (!angleResult) return;
    const gapAngles = angleResult.gaps;
    if (hasGeminiKey()) {
      setLoading(true); setLoadMsg('🤖 OpenRouter AI (Gemini 2.5 Flash)로 제목 생성 중...');
      try {
        const aiTitles = await generateWithGemini(selectedKw, gapAngles);
        setTitles(aiTitles); setGenResult({ titles: aiTitles, totalGenerated: aiTitles.length, dedupRemoved: 0 });
        setStep(4);
      } catch(e) {
        setError(`OpenRouter 오류: ${String(e)} → 템플릿으로 대체합니다`);
        const r = generateTitles(selectedKw, gapAngles.map(g => g.strategyId));
        setTitles(r.titles); setGenResult(r); setStep(4);
      } finally { setLoading(false); setLoadMsg(''); }
    } else {
      const r = generateTitles(selectedKw, gapAngles.map(g => g.strategyId));
      setGenResult(r); setTitles(r.titles); setStep(4);
    }
  }, [angleResult, selectedKw]);

  // ── Copy All ──────────────────────────────────────────────────────────
  const copyAll = useCallback(() => {
    const text = titles.map((t, i) => `${i+1}. [${t.strategy}] ${t.title}`).join('\n');
    navigator.clipboard.writeText(text);
    copiedAll.current = true; forceUpdate(n=>n+1);
    setTimeout(() => { copiedAll.current = false; forceUpdate(n=>n+1); }, 2000);
  }, [titles]);

  const gapAngles = angleResult?.gaps ?? [];

  const geminiOk = hasGeminiKey();

  return (
    <div className="min-h-screen bg-black text-white">
      <AnimatePresence>
        {showModal && <ApiKeyModal onClose={() => { setModal(false); forceUpdate(n=>n+1); }}/>}
      </AnimatePresence>

      {/* Header */}
      <header className="border-b border-white/10 px-5 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-base font-black text-white">🦕 디노 역벤치마킹 생성기</h1>
          <p className="text-xs text-white/35 mt-0.5">뜨는 주제 → 공백 각도 → {geminiOk ? '🤖 AI 제목 (OpenRouter)' : '📋 제목'}</p>
        </div>
        <button onClick={() => setModal(true)}
          className={`flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl font-bold transition-all border
            ${apiOk ? 'border-white/15 bg-white/5 text-white/50 hover:bg-white/10' : 'border-white bg-white text-black hover:bg-gray-100'}`}>
          <Key size={11}/>
          {apiOk ? `YT API ✓ ${geminiOk ? '· OR AI ✓' : '· AI 미등록'}` : 'API 키 등록'}
        </button>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8">
        <StepBar current={step}/>

        {/* Error */}
        {error && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}
            className="mb-5 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-300 text-sm flex gap-3">
            <span className="flex-shrink-0 mt-0.5">⚠️</span>
            <div>
              <p className="font-bold mb-1">오류 발생</p>
              <p className="text-red-300/70 text-xs">{error}</p>
              {error.includes('API') && (
                <button onClick={() => setModal(true)} className="mt-2 text-xs underline">API 키 등록하기 →</button>
              )}
            </div>
          </motion.div>
        )}

        {/* Loading */}
        {loading && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}
            className="mb-5 p-4 bg-white/5 border border-white/10 rounded-xl flex items-center gap-4">
            <div className="w-5 h-5 border-2 border-white/25 border-t-white rounded-full animate-spin flex-shrink-0"/>
            <p className="text-white text-sm font-bold">{loadMsg}</p>
          </motion.div>
        )}

        <AnimatePresence mode="wait">

          {/* ════ STEP 1 ════ */}
          {step === 1 && (
            <motion.div key="s1" initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:-16 }}>
              <h2 className="text-xl font-black mb-1 flex items-center gap-2">
                <Search size={17}/> 분야를 선택하세요
              </h2>
              <p className="text-white/45 text-sm mb-6">
                분야를 선택하면 지금 유튜브에서 뭐가 뜨는지 자동으로 분석합니다
              </p>

              {!apiOk && (
                <div className="mb-5 p-4 bg-yellow-500/10 border border-yellow-500/25 rounded-xl flex items-center justify-between">
                  <p className="text-yellow-300 text-sm">⚠️ YouTube API 키가 없습니다</p>
                  <button onClick={() => setModal(true)}
                    className="text-xs bg-yellow-400 text-black font-bold px-3 py-1.5 rounded-lg hover:bg-yellow-300">
                    등록하기
                  </button>
                </div>
              )}

              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mb-5">
                {[...CATEGORIES, '직접입력' as const].map(cat => (
                  <button key={cat} onClick={() => { setCat(cat); setCustom(''); }}
                    className={`py-4 rounded-xl text-sm font-bold border transition-all
                      ${category === cat
                        ? 'bg-white text-black border-white'
                        : 'bg-white/5 text-white/60 border-white/10 hover:bg-white/10 hover:border-white/25 hover:text-white'}`}>
                    {cat === '경제'     && '📊 '}
                    {cat === '부동산'   && '🏠 '}
                    {cat === '주식/투자' && '📈 '}
                    {cat === 'AI/기술'  && '🤖 '}
                    {cat === '무역/관세' && '🌐 '}
                    {cat === '금융/통화' && '💱 '}
                    {cat === '직접입력' && '✏️ '}
                    {cat}
                  </button>
                ))}
              </div>

              {category === '직접입력' && (
                <motion.input initial={{ opacity:0, y:-8 }} animate={{ opacity:1, y:0 }}
                  type="text" value={customInput} onChange={e => setCustom(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && apiOk && category && handleTrendSearch()}
                  placeholder="예: 트럼프 관세, 부동산 폭락, 비트코인..."
                  className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-white text-sm
                    placeholder-white/20 focus:outline-none focus:border-white/40 mb-4"/>
              )}

              <motion.button whileTap={{ scale:.97 }} onClick={handleTrendSearch}
                disabled={!apiOk || loading || !category || (category === '직접입력' && !customInput.trim())}
                className="w-full py-4 rounded-xl font-black flex items-center justify-center gap-2
                  bg-white text-black hover:bg-gray-100 transition-all disabled:opacity-30 disabled:cursor-not-allowed">
                <Zap size={15}/> 유튜브 트렌드 탐색 시작
              </motion.button>
            </motion.div>
          )}

          {/* ════ STEP 2 ════ */}
          {step === 2 && (
            <motion.div key="s2" initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:-16 }}>
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-xl font-black">📊 지금 유튜브에서 뜨는 키워드</h2>
                  <p className="text-white/45 text-sm mt-0.5">
                    영상 {trendTotal}개 분석 · 키워드 선택 → 각도 분석
                  </p>
                </div>
                <button onClick={() => { setStep(1); setError(''); }}
                  className="flex items-center gap-1 text-xs text-white/35 hover:text-white">
                  <ChevronLeft size={12}/> 돌아가기
                </button>
              </div>

              <div className="flex gap-3 text-xs text-white/35 mb-4 flex-wrap">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-400 inline-block"/>포화 — 이미 많음</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-yellow-400 inline-block"/>경쟁 있음</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-400 inline-block"/>적음 — 기회!</span>
              </div>

              <div className="space-y-2.5">
                {trendKws.map((kw, i) => {
                  const bw = kw.saturation === 'high' ? 'w-full' : kw.saturation === 'medium' ? 'w-3/5' : 'w-2/5';
                  const bc = kw.saturation === 'high' ? 'bg-red-400' : kw.saturation === 'medium' ? 'bg-yellow-400' : 'bg-green-400';
                  return (
                    <motion.button key={kw.keyword} initial={{ opacity:0, x:-10 }} animate={{ opacity:1, x:0 }} transition={{ delay: i*0.04 }}
                      onClick={() => !loading && handleKeywordSelect(kw.keyword)} disabled={loading}
                      className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-left
                        hover:bg-white/10 hover:border-white/25 transition-all disabled:opacity-50 group">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-white text-sm">{kw.keyword}</span>
                        <div className="flex items-center gap-2">
                          <SatBadge sat={kw.saturation} count={kw.count}/>
                          <span className="text-xs text-white/35 group-hover:text-white/60 flex items-center gap-1">
                            각도 분석 <ChevronRight size={11}/>
                          </span>
                        </div>
                      </div>
                      <div className="w-full h-1 bg-white/8 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${bw} ${bc}`}/>
                      </div>
                    </motion.button>
                  );
                })}
                {trendKws.length === 0 && (
                  <div className="p-8 text-center text-white/35">
                    <p className="text-3xl mb-2">🔍</p>
                    <p>키워드를 추출하지 못했습니다</p>
                    <p className="text-xs mt-1">다른 분야를 선택해보세요</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* ════ STEP 3 ════ */}
          {step === 3 && angleResult && (
            <motion.div key="s3" initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:-16 }}>
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-xl font-black flex items-center gap-2">
                    📐 <span className="text-white/50">"{selectedKw}"</span> 각도 분석
                  </h2>
                  <p className="text-white/45 text-sm mt-0.5">
                    최근 영상 {angleResult.totalSampled}개 분석
                  </p>
                </div>
                <button onClick={() => { setStep(2); setError(''); }}
                  className="flex items-center gap-1 text-xs text-white/35 hover:text-white">
                  <ChevronLeft size={12}/> 돌아가기
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                {/* 포화 */}
                <div>
                  <p className="text-xs text-white/40 font-bold uppercase tracking-wider mb-2">
                    🔴 이미 다룬 각도
                  </p>
                  <div className="space-y-2">
                    {angleResult.covered.map(a => (
                      <div key={a.strategyId}
                        className="flex items-center justify-between p-3 bg-white/5 border border-white/10 rounded-xl">
                        <span className="flex items-center gap-2 text-sm text-white/60">
                          <span>{a.strategyIcon}</span><span>{a.strategyName}</span>
                        </span>
                        <SatBadge sat={a.saturation} count={a.count}/>
                      </div>
                    ))}
                    {angleResult.covered.length === 0 && (
                      <p className="text-white/25 text-xs p-3">없음</p>
                    )}
                  </div>
                </div>

                {/* 공백 */}
                <div>
                  <p className="text-xs text-white/40 font-bold uppercase tracking-wider mb-2">
                    🟢 공백 각도 (여기가 기회!)
                  </p>
                  <div className="space-y-2">
                    {gapAngles.map(a => (
                      <div key={a.strategyId}
                        className="flex items-center justify-between p-3 bg-green-500/10 border border-green-500/30 rounded-xl">
                        <span className="flex items-center gap-2 text-sm text-green-300 font-bold">
                          <span>{a.strategyIcon}</span><span>{a.strategyName}</span>
                        </span>
                        <SatBadge sat={a.saturation} count={a.count}/>
                      </div>
                    ))}
                    {gapAngles.length === 0 && (
                      <p className="text-white/25 text-xs p-3">모든 각도가 포화 상태</p>
                    )}
                  </div>
                </div>
              </div>

              {gapAngles.length > 0 ? (
                <motion.button whileTap={{ scale:.97 }} onClick={handleGenerate}
                  className="w-full py-4 rounded-xl font-black flex items-center justify-center gap-2
                    bg-white text-black hover:bg-gray-100 transition-all">
                  <Sparkles size={15}/>
                  공백 {gapAngles.length}개 각도로 역벤치마킹 제목 생성
                </motion.button>
              ) : (
                <div className="p-4 bg-white/5 border border-white/10 rounded-xl text-center text-white/50 text-sm">
                  이 키워드는 모든 각도가 이미 포화 상태입니다
                  <br/>
                  <button onClick={() => setStep(2)} className="mt-1 text-xs underline text-white/40">
                    다른 키워드를 선택하세요
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {/* ════ STEP 4 ════ */}
          {step === 4 && titles.length > 0 && (
            <motion.div key="s4" initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:-16 }}>
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-xl font-black flex items-center gap-2">
                    <Sparkles size={17}/> 역벤치마킹 제목
                  </h2>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className="text-xs text-white/45">"{selectedKw}" 공백 각도 전용</span>
                    <span className="text-xs bg-white text-black px-2 py-0.5 rounded-full font-bold">
                      {titles.length}개
                    </span>
                    {genResult && genResult.dedupRemoved > 0 && (
                      <span className="text-xs bg-yellow-400/20 text-yellow-300 px-2 py-0.5 rounded-full border border-yellow-400/40"
                        title={`유사 제목 ${genResult.dedupRemoved}개 자동 제거됨`}>
                        🔍 유사 {genResult.dedupRemoved}개 제거
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex gap-2 items-center">
                  <button onClick={() => setStep(3)}
                    className="flex items-center gap-1 text-xs text-white/35 hover:text-white">
                    <ChevronLeft size={12}/> 각도 다시 보기
                  </button>
                  <button onClick={copyAll}
                    className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl border border-white/15
                      bg-white/5 text-white/50 hover:bg-white/10 hover:text-white font-bold transition-all">
                    {copiedAll.current ? <><Check size={11}/> 복사됨</> : <><Copy size={11}/> 전체 복사</>}
                  </button>
                </div>
              </div>

              {/* 각도별 그룹 */}
              {gapAngles.map(gap => {
                const group = titles.filter(t =>
                  STRATEGIES.find(s => s.name === t.strategy)?.id === gap.strategyId
                );
                if (!group.length) return null;
                return (
                  <div key={gap.strategyId} className="mb-6">
                    <p className="text-xs text-white/35 font-bold mb-2 flex items-center gap-1.5">
                      {gap.strategyIcon} {gap.strategyName}
                      <span className="text-green-400 font-normal">← 유튜브 공백 각도</span>
                    </p>
                    <div className="space-y-2">
                      {group.map((item, i) => <TitleCard key={item.id} item={item} index={i}/>)}
                    </div>
                  </div>
                );
              })}

              <div className="mt-6 pt-5 border-t border-white/8 text-center">
                <button onClick={() => {
                  setStep(1); setCat(''); setCustom(''); setTrendKws([]);
                  setAngle(null); setTitles([]); setError('');
                }} className="text-xs text-white/30 hover:text-white transition-colors underline">
                  처음부터 다시 (다른 분야 · 키워드)
                </button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>
    </div>
  );
}
