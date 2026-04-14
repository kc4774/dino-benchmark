import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Copy, Check, ChevronRight, ChevronLeft, Key, X, Search, Zap, BarChart2, Sparkles } from 'lucide-react';
import {
  STRATEGIES,
  generateTitles,
  type GeneratedTitle,
  type GenerateResult,
} from '@/lib/index';
import {
  fetchTrendKeywords,
  analyzeAngles,
  getApiKey,
  saveApiKey,
  clearApiKey,
  hasApiKey,
  CATEGORIES,
  type TrendKeyword,
  type AngleResult,
  type TrendResult,
} from '@/lib/youtube';

// ── Copy Button ───────────────────────────────────────────────────────────
function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = useCallback(() => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }, [text]);
  return (
    <button onClick={copy}
      className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-all text-white/70 hover:text-white flex-shrink-0">
      {copied ? <Check size={13} /> : <Copy size={13} />}
    </button>
  );
}

// ── Step Indicator ────────────────────────────────────────────────────────
const STEPS = ['분야 선택', '트렌드 탐색', '각도 분석', '제목 생성'] as const;
function StepBar({ current }: { current: number }) {
  return (
    <div className="flex items-center justify-center gap-0 mb-8 select-none">
      {STEPS.map((label, i) => {
        const idx = i + 1;
        const done    = idx < current;
        const active  = idx === current;
        return (
          <div key={label} className="flex items-center">
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all
              ${active  ? 'bg-white text-black'         : ''}
              ${done    ? 'bg-white/20 text-white'      : ''}
              ${!active && !done ? 'bg-white/5 text-white/30' : ''}`}>
              <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-black
                ${active ? 'bg-black text-white' : done ? 'bg-white/40 text-white' : 'bg-white/10 text-white/30'}`}>
                {done ? '✓' : idx}
              </span>
              {label}
            </div>
            {i < STEPS.length - 1 && (
              <ChevronRight size={12} className={`mx-1 ${idx < current ? 'text-white/40' : 'text-white/15'}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── API Key Modal ─────────────────────────────────────────────────────────
function ApiKeyModal({ onClose }: { onClose: () => void }) {
  const [draft, setDraft] = useState(getApiKey());
  const [saved, setSaved] = useState(false);
  const save = () => {
    if (draft.trim()) { saveApiKey(draft); setSaved(true); setTimeout(() => { setSaved(false); onClose(); }, 800); }
  };
  const remove = () => { clearApiKey(); setDraft(''); };
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <motion.div initial={{ scale: .92, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: .92 }}
        className="bg-black border border-white/20 rounded-2xl p-6 w-full max-w-md">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Key size={16} className="text-white" />
            <span className="font-bold text-white">YouTube API 키 설정</span>
          </div>
          <button onClick={onClose} className="text-white/40 hover:text-white transition-colors"><X size={16}/></button>
        </div>

        <p className="text-white/50 text-xs mb-4 leading-relaxed">
          Google Cloud Console → YouTube Data API v3 → 사용자 인증 정보에서 발급<br/>
          하루 <span className="text-white font-bold">10,000 유닛 무료</span> · 트렌드 탐색 1회 약 300유닛 소모
        </p>

        <input
          type="password"
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && save()}
          placeholder="AIza..."
          className="w-full bg-white/5 border border-white/20 rounded-xl px-4 py-3 text-white text-sm
            placeholder-white/20 focus:outline-none focus:border-white/50 mb-3"
        />

        <div className="flex gap-2">
          <button onClick={save}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all
              ${saved ? 'bg-white/20 text-white' : 'bg-white text-black hover:bg-gray-100'}`}>
            {saved ? '✓ 저장됨' : '저장'}
          </button>
          {getApiKey() && (
            <button onClick={remove}
              className="px-4 py-2.5 rounded-xl text-sm border border-white/20 text-white/50 hover:text-white hover:border-white/40 transition-all">
              삭제
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Saturation Badge ──────────────────────────────────────────────────────
function SatBadge({ sat, count }: { sat: string; count: number }) {
  const cfg = {
    high:   { label: '포화',   cls: 'bg-red-500/20   text-red-300   border-red-500/30'   },
    medium: { label: '경쟁 있음', cls: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30' },
    low:    { label: '적음',   cls: 'bg-green-500/20  text-green-300  border-green-500/30'  },
    empty:  { label: '공백!',  cls: 'bg-blue-500/20   text-blue-300   border-blue-500/30'   },
  }[sat] ?? { label: '?', cls: '' };
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full border font-bold ${cfg.cls}`}>
      {cfg.label} {count > 0 ? `${count}편` : ''}
    </span>
  );
}

// ── Title Card ────────────────────────────────────────────────────────────
function TitleCard({ item, index }: { item: GeneratedTitle; index: number }) {
  const strat = STRATEGIES.find(s => s.name === item.strategy);
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      className="bg-white/5 border border-white/10 rounded-xl p-4 hover:bg-white/8 hover:border-white/20 transition-all group">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className="text-lg leading-none">{item.strategyIcon}</span>
            <span className="text-xs text-white/50 font-medium">{item.strategy}</span>
            {strat && (
              <span className="text-[10px] text-white/30 border border-white/10 px-1.5 py-0.5 rounded-full">
                {strat.description}
              </span>
            )}
          </div>
          <p className="text-white font-bold text-sm leading-snug">{item.title}</p>
          <p className="text-white/40 text-xs mt-1.5 leading-relaxed">{item.reason}</p>
        </div>
        <CopyBtn text={item.title} />
      </div>
    </motion.div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────
export default function Home() {
  const [step,         setStep]     = useState<1 | 2 | 3 | 4>(1);
  const [category,     setCat]      = useState('');
  const [customInput,  setCustom]   = useState('');
  const [loading,      setLoading]  = useState(false);
  const [loadMsg,      setLoadMsg]  = useState('');
  const [error,        setError]    = useState('');
  const [trendResult,  setTrend]    = useState<TrendResult | null>(null);
  const [selectedKw,   setSelKw]    = useState('');
  const [angleResult,  setAngle]    = useState<AngleResult | null>(null);
  const [titles,       setTitles]   = useState<GeneratedTitle[]>([]);
  const [genResult,    setGenResult]= useState<GenerateResult | null>(null);
  const [showModal,    setModal]    = useState(false);
  const [, forceUpdate] = useState(0);
  const copied = useRef(false);

  const apiReady = hasApiKey();

  // ── Step 2: 트렌드 탐색 ────────────────────────────────────────────────
  const handleTrendSearch = useCallback(async () => {
    const q = category === '직접입력' ? customInput.trim() : category;
    if (!q) return;
    setLoading(true); setError('');
    setLoadMsg('유튜브 최신 트렌드 분석 중...');
    try {
      const result = await fetchTrendKeywords(q);
      setTrend(result);
      setStep(2);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false); setLoadMsg('');
    }
  }, [category, customInput]);

  // ── Step 3: 각도 분석 ─────────────────────────────────────────────────
  const handleKeywordSelect = useCallback(async (kw: string) => {
    setSelKw(kw);
    setLoading(true); setError('');
    setLoadMsg(`"${kw}" 각도 포화도 분석 중...`);
    try {
      const result = await analyzeAngles(kw);
      setAngle(result);
      setStep(3);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false); setLoadMsg('');
    }
  }, []);

  // ── Step 4: 제목 생성 ─────────────────────────────────────────────────
  const handleGenerate = useCallback(() => {
    if (!angleResult) return;
    const gapIds = angleResult.gaps.map(g => g.strategyId);
    const result = generateTitles(selectedKw, gapIds);
    setGenResult(result);
    setTitles(result.titles);
    setStep(4);
  }, [angleResult, selectedKw]);

  // ── Copy All ───────────────────────────────────────────────────────────
  const copyAll = useCallback(() => {
    const text = titles.map((t, i) => `${i + 1}. [${t.strategy}] ${t.title}`).join('\n');
    navigator.clipboard.writeText(text);
    copied.current = true;
    forceUpdate(n => n + 1);
    setTimeout(() => { copied.current = false; forceUpdate(n => n + 1); }, 2000);
  }, [titles]);

  // ── Saturation bar width ───────────────────────────────────────────────
  const barWidth = (sat: TrendKeyword['saturation']) =>
    sat === 'high' ? 'w-full' : sat === 'medium' ? 'w-3/5' : 'w-2/5';
  const barColor = (sat: TrendKeyword['saturation']) =>
    sat === 'high' ? 'bg-red-400' : sat === 'medium' ? 'bg-yellow-400' : 'bg-green-400';

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Modal */}
      <AnimatePresence>
        {showModal && <ApiKeyModal onClose={() => { setModal(false); forceUpdate(n => n + 1); }} />}
      </AnimatePresence>

      {/* Header */}
      <header className="border-b border-white/10 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-black text-white tracking-tight">🦕 디노 역벤치마킹 생성기</h1>
          <p className="text-xs text-white/40 mt-0.5">뜨는 주제 → 공백 각도 → 독창적 제목</p>
        </div>
        <button
          onClick={() => setModal(true)}
          className={`flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl font-bold transition-all border
            ${apiReady
              ? 'border-white/20 bg-white/5 text-white/60 hover:bg-white/10'
              : 'border-white bg-white text-black hover:bg-gray-100'}`}>
          <Key size={12} />
          {apiReady ? 'API 키 설정됨' : 'API 키 등록'}
        </button>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8">
        <StepBar current={step} />

        {/* ── Error Banner ── */}
        {error && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-300 text-sm flex items-start gap-3">
            <span className="mt-0.5 flex-shrink-0">⚠️</span>
            <div>
              <p className="font-bold mb-1">오류 발생</p>
              <p className="text-red-300/70">{error}</p>
              {error.includes('API 키') && (
                <button onClick={() => setModal(true)}
                  className="mt-2 text-xs underline text-red-300 hover:text-red-200">
                  API 키 등록하기 →
                </button>
              )}
            </div>
          </motion.div>
        )}

        {/* ── Loading Overlay ── */}
        {loading && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="mb-6 p-5 bg-white/5 border border-white/15 rounded-xl flex items-center gap-4">
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin flex-shrink-0" />
            <div>
              <p className="text-white font-bold text-sm">{loadMsg || '분석 중...'}</p>
              <p className="text-white/40 text-xs mt-0.5">YouTube API 호출 중 (잠시만 기다려 주세요)</p>
            </div>
          </motion.div>
        )}

        <AnimatePresence mode="wait">

          {/* ════ STEP 1: 분야 선택 ════ */}
          {step === 1 && (
            <motion.div key="s1" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}>
              <div className="mb-6">
                <h2 className="text-xl font-black text-white mb-1 flex items-center gap-2">
                  <Search size={18} /> 채널 분야를 선택하세요
                </h2>
                <p className="text-white/50 text-sm">분야를 선택하면 지금 유튜브에서 뭐가 뜨는지 자동으로 탐색합니다</p>
              </div>

              {/* API 키 없으면 경고 */}
              {!apiReady && (
                <div className="mb-5 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl">
                  <p className="text-yellow-300 text-sm font-bold mb-1">⚠️ YouTube API 키가 없습니다</p>
                  <p className="text-yellow-300/60 text-xs mb-2">트렌드 탐색은 YouTube API 키가 필요합니다.</p>
                  <button onClick={() => setModal(true)}
                    className="text-xs bg-yellow-400 text-black font-bold px-3 py-1.5 rounded-lg hover:bg-yellow-300 transition-all">
                    API 키 등록하기
                  </button>
                </div>
              )}

              {/* 카테고리 칩 */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
                {CATEGORIES.map(cat => (
                  <button key={cat} onClick={() => { setCat(cat); setCustom(''); }}
                    className={`py-4 rounded-xl text-sm font-bold border transition-all
                      ${category === cat
                        ? 'bg-white text-black border-white'
                        : 'bg-white/5 text-white/70 border-white/10 hover:bg-white/10 hover:border-white/25 hover:text-white'}`}>
                    {cat === '경제'     && '📊 '}
                    {cat === '부동산'   && '🏠 '}
                    {cat === '주식/투자' && '📈 '}
                    {cat === 'AI/기술'  && '🤖 '}
                    {cat === '무역/관세' && '🌐 '}
                    {cat === '금융/통화' && '💱 '}
                    {cat}
                  </button>
                ))}
                <button onClick={() => { setCat('직접입력'); }}
                  className={`py-4 rounded-xl text-sm font-bold border transition-all
                    ${category === '직접입력'
                      ? 'bg-white text-black border-white'
                      : 'bg-white/5 text-white/70 border-white/10 hover:bg-white/10 hover:border-white/25 hover:text-white'}`}>
                  ✏️ 직접입력
                </button>
              </div>

              {/* 직접입력 */}
              {category === '직접입력' && (
                <motion.input
                  initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                  type="text"
                  value={customInput}
                  onChange={e => setCustom(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && apiReady && (category || customInput) && handleTrendSearch()}
                  placeholder="예: 트럼프 관세, 부동산 폭락, 비트코인..."
                  className="w-full bg-white/5 border border-white/20 rounded-xl px-4 py-3 text-white
                    placeholder-white/20 focus:outline-none focus:border-white/50 mb-4"
                />
              )}

              <motion.button
                whileTap={{ scale: .97 }}
                onClick={handleTrendSearch}
                disabled={!apiReady || loading || (!category && !customInput.trim()) || (category === '직접입력' && !customInput.trim())}
                className="w-full py-4 rounded-xl font-black text-base flex items-center justify-center gap-2
                  bg-white text-black hover:bg-gray-100 transition-all disabled:opacity-30 disabled:cursor-not-allowed">
                <Zap size={16} />
                지금 유튜브 트렌드 탐색하기
              </motion.button>
            </motion.div>
          )}

          {/* ════ STEP 2: 트렌드 키워드 ════ */}
          {step === 2 && trendResult && (
            <motion.div key="s2" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-black text-white flex items-center gap-2">
                    <BarChart2 size={18} /> 지금 유튜브에서 뜨는 키워드
                  </h2>
                  <p className="text-white/50 text-sm mt-1">
                    영상 {trendResult.totalTitles}개 분석 · 어떤 키워드로 영상 만들지 선택하세요
                  </p>
                </div>
                <button onClick={() => { setStep(1); setError(''); }}
                  className="flex items-center gap-1 text-xs text-white/40 hover:text-white transition-colors">
                  <ChevronLeft size={12} /> 돌아가기
                </button>
              </div>

              {/* 범례 */}
              <div className="flex items-center gap-4 mb-4 text-xs text-white/40">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-400 inline-block"/>포화 — 이미 많음</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-yellow-400 inline-block"/>경쟁 있음</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-400 inline-block"/>적음 — 기회!</span>
              </div>

              <div className="space-y-3">
                {trendResult.keywords.map((kw, i) => (
                  <motion.button
                    key={kw.keyword}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04 }}
                    onClick={() => !loading && handleKeywordSelect(kw.keyword)}
                    disabled={loading}
                    className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-left
                      hover:bg-white/10 hover:border-white/25 transition-all disabled:opacity-50 group">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-white text-sm group-hover:text-white">{kw.keyword}</span>
                      <div className="flex items-center gap-2">
                        <SatBadge sat={kw.saturation} count={kw.count} />
                        <span className="text-xs text-white/40 group-hover:text-white/60 flex items-center gap-1">
                          이 키워드로 분석 <ChevronRight size={12}/>
                        </span>
                      </div>
                    </div>
                    {/* 포화도 바 */}
                    <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${barWidth(kw.saturation)} ${barColor(kw.saturation)}`} />
                    </div>
                  </motion.button>
                ))}
              </div>

              {trendResult.keywords.length === 0 && (
                <div className="p-8 text-center text-white/40">
                  <p className="text-3xl mb-2">🔍</p>
                  <p>키워드를 추출하지 못했습니다</p>
                  <p className="text-xs mt-1">다른 분야를 선택해보세요</p>
                </div>
              )}
            </motion.div>
          )}

          {/* ════ STEP 3: 각도 분석 ════ */}
          {step === 3 && angleResult && (
            <motion.div key="s3" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-black text-white flex items-center gap-2">
                    <BarChart2 size={18} />
                    <span className="text-white/60">"{selectedKw}"</span> 각도 분석
                  </h2>
                  <p className="text-white/50 text-sm mt-1">
                    최근 영상 {angleResult.totalSampled}개 분석 · 녹색이 아무도 안 만든 공백입니다
                  </p>
                </div>
                <button onClick={() => { setStep(2); setError(''); }}
                  className="flex items-center gap-1 text-xs text-white/40 hover:text-white transition-colors">
                  <ChevronLeft size={12} /> 돌아가기
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                {/* 이미 포화된 각도 */}
                <div>
                  <p className="text-xs text-white/40 font-bold uppercase tracking-wider mb-3">
                    🔴 이미 다룬 각도 (경쟁 있음)
                  </p>
                  <div className="space-y-2">
                    {angleResult.covered.map(a => (
                      <div key={a.strategyId}
                        className="flex items-center justify-between p-3 bg-white/5 border border-white/10 rounded-xl">
                        <span className="flex items-center gap-2 text-sm text-white/60">
                          <span>{a.strategyIcon}</span>
                          <span>{a.strategyName}</span>
                        </span>
                        <SatBadge sat={a.saturation} count={a.count} />
                      </div>
                    ))}
                    {angleResult.covered.length === 0 && (
                      <p className="text-white/30 text-xs p-3">없음</p>
                    )}
                  </div>
                </div>

                {/* 공백 각도 */}
                <div>
                  <p className="text-xs text-white/40 font-bold uppercase tracking-wider mb-3">
                    🟢 공백 각도 (여기 만들면 독점!)
                  </p>
                  <div className="space-y-2">
                    {angleResult.gaps.map(a => (
                      <div key={a.strategyId}
                        className="flex items-center justify-between p-3 bg-green-500/10 border border-green-500/30 rounded-xl">
                        <span className="flex items-center gap-2 text-sm text-green-300">
                          <span>{a.strategyIcon}</span>
                          <span className="font-bold">{a.strategyName}</span>
                        </span>
                        <SatBadge sat={a.saturation} count={a.count} />
                      </div>
                    ))}
                    {angleResult.gaps.length === 0 && (
                      <p className="text-white/30 text-xs p-3">모든 각도가 포화 상태입니다</p>
                    )}
                  </div>
                </div>
              </div>

              {angleResult.gaps.length > 0 ? (
                <motion.button
                  whileTap={{ scale: .97 }}
                  onClick={handleGenerate}
                  className="w-full py-4 rounded-xl font-black text-base flex items-center justify-center gap-2
                    bg-white text-black hover:bg-gray-100 transition-all">
                  <Sparkles size={16} />
                  공백 {angleResult.gaps.length}개 각도로 역벤치마킹 제목 생성
                </motion.button>
              ) : (
                <div className="text-center p-4 bg-white/5 border border-white/10 rounded-xl">
                  <p className="text-white/60 text-sm">이 키워드는 모든 각도가 이미 포화 상태입니다</p>
                  <button onClick={() => setStep(2)}
                    className="mt-2 text-xs text-white underline hover:text-white/70">
                    다른 키워드를 선택하세요
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {/* ════ STEP 4: 제목 생성 결과 ════ */}
          {step === 4 && titles.length > 0 && (
            <motion.div key="s4" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-black text-white flex items-center gap-2">
                    <Sparkles size={18} /> 역벤치마킹 제목
                  </h2>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className="text-xs text-white/50">
                      "{selectedKw}" 공백 각도 전용
                    </span>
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
                <div className="flex gap-2">
                  <button onClick={() => { setStep(3); }}
                    className="flex items-center gap-1 text-xs text-white/40 hover:text-white transition-colors">
                    <ChevronLeft size={12} /> 각도 다시 보기
                  </button>
                  <button onClick={copyAll}
                    className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl border border-white/20
                      bg-white/5 text-white/60 hover:bg-white/10 hover:text-white transition-all font-bold">
                    {copied.current ? <Check size={11}/> : <Copy size={11}/>}
                    {copied.current ? '복사됨' : '전체 복사'}
                  </button>
                </div>
              </div>

              {/* 각도별 그룹 표시 */}
              {angleResult?.gaps.map(gap => {
                const group = titles.filter(t => {
                  const s = STRATEGIES.find(st => st.name === t.strategy);
                  return s?.id === gap.strategyId;
                });
                if (!group.length) return null;
                return (
                  <div key={gap.strategyId} className="mb-6">
                    <p className="text-xs text-white/40 font-bold uppercase tracking-wider mb-2 flex items-center gap-2">
                      <span>{gap.strategyIcon}</span>
                      {gap.strategyName}
                      <span className="text-green-400 normal-case font-normal">← 유튜브 공백 각도</span>
                    </p>
                    <div className="space-y-2">
                      {group.map((item, i) => (
                        <TitleCard key={item.id} item={item} index={i} />
                      ))}
                    </div>
                  </div>
                );
              })}

              {/* 처음부터 다시 */}
              <div className="mt-8 pt-6 border-t border-white/10 text-center">
                <button
                  onClick={() => { setStep(1); setCat(''); setCustom(''); setTrend(null); setAngle(null); setTitles([]); setError(''); }}
                  className="text-xs text-white/40 hover:text-white transition-colors underline">
                  처음부터 다시 (다른 분야/키워드)
                </button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>
    </div>
  );
}
