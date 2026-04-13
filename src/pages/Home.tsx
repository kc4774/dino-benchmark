import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Copy, Check, Zap, RefreshCw, ChevronDown, ChevronUp,
  Sparkles, Filter, ShieldCheck, AlertTriangle, XCircle,
  Loader2, Play, BarChart3
} from 'lucide-react';
import {
  STRATEGIES, SAMPLE_TITLES, generateTitles, verifyTitlesInBatches,
  type GeneratedTitle, type Strategy, type VerifyStatus, type VerifyResult,
} from '@/lib/index';
import { springPresets } from '@/lib/motion';

// ── Verify Badge ──────────────────────────────────────────────────────────
function VerifyBadge({ status, detail }: { status: VerifyStatus; detail?: string }) {
  const cfg: Record<VerifyStatus, { icon: React.ReactNode; label: string; cls: string }> = {
    idle:     { icon: null, label: '미검증', cls: 'text-muted-foreground bg-white/5 border-white/10' },
    checking: { icon: <Loader2 size={11} className="animate-spin" />, label: '검색 중...', cls: 'text-blue-400 bg-blue-500/10 border-blue-500/20' },
    unique:   { icon: <ShieldCheck size={11} />, label: '유튜브 없음 ✓', cls: 'text-green-400 bg-green-500/10 border-green-500/20' },
    similar:  { icon: <AlertTriangle size={11} />, label: '유사 존재', cls: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20' },
    exists:   { icon: <XCircle size={11} />, label: '중복 있음', cls: 'text-red-400 bg-red-500/10 border-red-500/20' },
    error:    { icon: <RefreshCw size={11} />, label: '확인 불가', cls: 'text-muted-foreground bg-white/5 border-white/10' },
  };
  const c = cfg[status];
  return (
    <span
      className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full border font-medium ${c.cls}`}
      title={detail}
    >
      {c.icon}
      {c.label}
    </span>
  );
}

// ── Copy Button ───────────────────────────────────────────────────────────
function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <motion.button
      whileTap={{ scale: 0.9 }}
      onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
      className={`p-1.5 rounded-lg transition-all ${copied ? 'bg-green-500/20 text-green-400' : 'bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground'}`}
      title="복사"
    >
      {copied ? <Check size={13} /> : <Copy size={13} />}
    </motion.button>
  );
}

// ── Title Card ────────────────────────────────────────────────────────────
function TitleCard({ item, index }: { item: GeneratedTitle; index: number }) {
  const [expanded, setExpanded] = useState(false);
  const stratInfo = STRATEGIES.find(s => s.name === item.strategy);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...springPresets.gentle, delay: index * 0.035 }}
      className={`relative rounded-xl border bg-card/60 p-4 transition-all duration-200 hover:bg-card/80
        ${item.verifyStatus === 'unique'  ? 'border-green-500/30 hover:border-green-500/50' :
          item.verifyStatus === 'similar' ? 'border-yellow-500/25 hover:border-yellow-500/40' :
          item.verifyStatus === 'exists'  ? 'border-red-500/20 hover:border-red-500/35' :
          'border-white/10 hover:border-white/20'}`}
    >
      {/* Top row */}
      <div className="flex items-center justify-between flex-wrap gap-1 mb-2">
        <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-gradient-to-r ${stratInfo?.color ?? 'from-primary to-accent'} text-white font-medium`}>
          {item.strategyIcon} {item.strategy}
        </span>
        <div className="flex items-center gap-1.5">
          <VerifyBadge status={item.verifyStatus} detail={item.verifyDetail} />
          <span className="text-[10px] text-muted-foreground bg-white/5 px-2 py-0.5 rounded-full">{item.category}</span>
        </div>
      </div>

      {/* Title */}
      <div className="flex items-start gap-2 mt-2">
        <p className="flex-1 text-sm font-medium leading-relaxed text-foreground">{item.title}</p>
        <CopyButton text={item.title} />
      </div>

      {/* Verify detail */}
      {item.verifyStatus !== 'idle' && item.verifyStatus !== 'checking' && item.verifyDetail && (
        <p className={`mt-1.5 text-[11px] px-2 py-1 rounded-lg
          ${item.verifyStatus === 'unique'  ? 'text-green-400 bg-green-500/8' :
            item.verifyStatus === 'similar' ? 'text-yellow-400 bg-yellow-500/8' :
            item.verifyStatus === 'exists'  ? 'text-red-400 bg-red-500/8' :
            'text-muted-foreground'}`}
        >
          {item.verifyDetail}
        </p>
      )}

      {/* Why */}
      <button onClick={() => setExpanded(v => !v)} className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors">
        {expanded ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
        이 제목이 효과적인 이유
      </button>
      <AnimatePresence>
        {expanded && (
          <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.18 }}
            className="mt-1.5 text-[11px] text-muted-foreground bg-white/5 rounded-lg p-2 overflow-hidden leading-relaxed">
            {item.reason}
          </motion.p>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Strategy Toggle ───────────────────────────────────────────────────────
function StrategyToggle({ strategy, selected, onToggle }: { strategy: Strategy; selected: boolean; onToggle: (id: string) => void }) {
  return (
    <motion.button whileTap={{ scale: 0.94 }} onClick={() => onToggle(strategy.id)}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all duration-200
        ${selected ? `bg-gradient-to-r ${strategy.color} border-transparent text-white shadow-md` : 'border-white/10 text-muted-foreground hover:border-white/20 hover:text-foreground bg-white/5'}`}>
      {strategy.icon} {strategy.name}
    </motion.button>
  );
}

// ── Stats Bar ─────────────────────────────────────────────────────────────
function StatsBar({ titles }: { titles: GeneratedTitle[] }) {
  const total    = titles.length;
  const unique   = titles.filter(t => t.verifyStatus === 'unique').length;
  const similar  = titles.filter(t => t.verifyStatus === 'similar').length;
  const exists   = titles.filter(t => t.verifyStatus === 'exists').length;
  const checking = titles.filter(t => t.verifyStatus === 'checking').length;
  const done     = titles.filter(t => !['idle','checking'].includes(t.verifyStatus)).length;
  const pct      = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <div className="rounded-xl border border-white/10 bg-card/50 p-4 mb-5">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <BarChart3 size={14} className="text-muted-foreground" />
          <span className="text-xs font-medium">검증 현황</span>
          {checking > 0 && <span className="text-xs text-blue-400 animate-pulse">검색 중 {checking}개...</span>}
        </div>
        <span className="text-xs text-muted-foreground">{done}/{total} 완료 ({pct}%)</span>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 bg-white/10 rounded-full overflow-hidden mb-3">
        <motion.div className="h-full bg-gradient-to-r from-primary to-accent rounded-full" animate={{ width: `${pct}%` }} transition={{ duration: 0.4 }} />
      </div>

      <div className="flex gap-4 text-xs">
        <span className="flex items-center gap-1 text-green-400"><ShieldCheck size={11}/> 없음 <strong>{unique}</strong></span>
        <span className="flex items-center gap-1 text-yellow-400"><AlertTriangle size={11}/> 유사 <strong>{similar}</strong></span>
        <span className="flex items-center gap-1 text-red-400"><XCircle size={11}/> 중복 <strong>{exists}</strong></span>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────
export default function Home() {
  const [input, setInput]       = useState('');
  const [titles, setTitles]     = useState<GeneratedTitle[]>([]);
  const [generating, setGenerating] = useState(false);
  const [verifying,  setVerifying]  = useState(false);
  const [selectedStrategies, setSelectedStrategies] = useState<string[]>([]);
  const [generated, setGenerated] = useState(false);
  const verifyRef = useRef(false);

  const toggleStrategy = (id: string) =>
    setSelectedStrategies(prev => prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]);

  // ① 제목 생성
  const handleGenerate = useCallback(() => {
    if (!input.trim()) return;
    setGenerating(true);
    setGenerated(false);
    setVerifying(false);
    verifyRef.current = false;
    setTimeout(() => {
      const t = generateTitles(input, selectedStrategies);
      setTitles(t);
      setGenerating(false);
      setGenerated(true);
    }, 700);
  }, [input, selectedStrategies]);

  // ② 유튜브 크롤링 검증
  const handleVerify = useCallback(async () => {
    if (titles.length === 0 || verifying) return;
    setVerifying(true);
    verifyRef.current = true;

    // 모두 checking 상태로 초기화
    setTitles(prev => prev.map(t => ({ ...t, verifyStatus: 'idle' as VerifyStatus })));

    await verifyTitlesInBatches(
      titles,
      (id, result: VerifyResult) => {
        setTitles(prev => prev.map(t =>
          t.id === id
            ? { ...t, verifyStatus: result.status, verifyDetail: result.detail, verifyCount: result.count }
            : t
        ));
      },
      3  // 동시 3개 크롤링
    );

    setVerifying(false);
  }, [titles, verifying]);

  const handleSample = (s: string) => { setInput(s); setTitles([]); setGenerated(false); };

  const copyAll = () => {
    const text = titles.map((t, i) => `${i+1}. [${t.strategy}] ${t.title}`).join('\n');
    navigator.clipboard.writeText(text);
  };

  const uniqueOnly = titles.filter(t => t.verifyStatus === 'unique');

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-white/10 px-6 py-4 sticky top-0 z-10 bg-background/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Zap size={15} className="text-white" />
            </div>
            <span className="font-bold text-base">RevTitle</span>
            <span className="text-[10px] bg-primary/20 text-primary px-2 py-0.5 rounded-full">beta</span>
          </div>
          <p className="text-xs text-muted-foreground hidden sm:block">
            역벤치마킹 × 유튜브 실시간 검증
          </p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {/* Hero */}
        <motion.div initial={{ opacity:0, y:28 }} animate={{ opacity:1, y:0 }} transition={springPresets.smooth} className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold mb-2">
            <span className="bg-gradient-to-r from-primary via-accent to-pink-400 bg-clip-text text-transparent">역벤치마킹</span> 제목 생성기
          </h1>
          <p className="text-muted-foreground text-sm max-w-lg mx-auto">
            인기 제목 입력 → 독창적 역방향 제목 생성 →{' '}
            <strong className="text-foreground">유튜브 실시간 크롤링 검증</strong>까지 한 번에
          </p>
        </motion.div>

        {/* Input */}
        <motion.div initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ ...springPresets.gentle, delay:0.08 }}
          className="rounded-2xl border border-white/15 bg-card/70 p-5 mb-5" style={{ boxShadow:'0 8px 40px -8px rgba(0,0,0,.5)' }}>
          <label className="block text-xs font-medium mb-2 text-muted-foreground">📺 벤치마킹할 인기 유튜브 제목</label>
          <div className="flex gap-2">
            <input
              type="text" value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleGenerate()}
              placeholder="예: 트럼프 관세 전쟁이 한국에 미치는 영향"
              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-all"
            />
            <motion.button whileTap={{ scale:0.95 }} onClick={handleGenerate} disabled={!input.trim() || generating}
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-primary to-accent text-white text-sm font-semibold disabled:opacity-40 hover:opacity-90 transition-opacity flex items-center gap-2 whitespace-nowrap"
              style={{ boxShadow:'0 4px 14px -2px rgba(139,92,246,.4)' }}>
              {generating ? <motion.div animate={{ rotate:360 }} transition={{ repeat:Infinity, duration:.7, ease:'linear' }}><RefreshCw size={15}/></motion.div> : <Sparkles size={15}/>}
              {generating ? '생성 중...' : '생성하기'}
            </motion.button>
          </div>

          {/* Samples */}
          <div className="mt-3">
            <p className="text-[11px] text-muted-foreground mb-1.5">💡 예시:</p>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_TITLES.map(s => (
                <button key={s} onClick={() => handleSample(s)}
                  className={`text-[11px] px-2.5 py-1 rounded-full border transition-all
                    ${input === s ? 'border-primary/60 bg-primary/15 text-primary' : 'border-white/10 text-muted-foreground hover:border-white/20 hover:text-foreground bg-white/5'}`}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Strategy Filter */}
        <motion.div initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }} transition={{ ...springPresets.gentle, delay:0.12 }} className="mb-7">
          <div className="flex items-center gap-2 mb-2">
            <Filter size={13} className="text-muted-foreground"/>
            <p className="text-[11px] text-muted-foreground">전략 필터 (미선택 시 전체)</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {STRATEGIES.map(s => <StrategyToggle key={s.id} strategy={s} selected={selectedStrategies.includes(s.id)} onToggle={toggleStrategy}/>)}
          </div>
        </motion.div>

        {/* Results */}
        <AnimatePresence>
          {generated && titles.length > 0 && (
            <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ duration:.25 }}>

              {/* Action bar */}
              <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">🎯 생성된 제목</span>
                  <span className="text-[11px] bg-primary/15 text-primary px-2 py-0.5 rounded-full">{titles.length}개</span>
                  {verifyRef.current && uniqueOnly.length > 0 && (
                    <span className="text-[11px] bg-green-500/15 text-green-400 px-2 py-0.5 rounded-full">✅ 독창 {uniqueOnly.length}개</span>
                  )}
                </div>
                <div className="flex gap-2 flex-wrap">
                  {/* 🔍 핵심 버튼: 유튜브 검증 */}
                  <motion.button whileTap={{ scale:.95 }} onClick={handleVerify} disabled={verifying}
                    className="flex items-center gap-1.5 text-xs px-4 py-2 rounded-xl bg-gradient-to-r from-green-600 to-teal-600 text-white font-semibold disabled:opacity-50 hover:opacity-90 transition-opacity shadow-md"
                    style={{ boxShadow: verifying ? 'none' : '0 4px 12px -2px rgba(16,185,129,.4)' }}>
                    {verifying
                      ? <><Loader2 size={12} className="animate-spin"/> 크롤링 중...</>
                      : <><Play size={12}/> 유튜브 검증 시작</>}
                  </motion.button>
                  <motion.button whileTap={{ scale:.95 }} onClick={handleGenerate}
                    className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg border border-white/10 text-muted-foreground hover:text-foreground bg-white/5 transition-all">
                    <RefreshCw size={12}/> 재생성
                  </motion.button>
                  <motion.button whileTap={{ scale:.95 }} onClick={copyAll}
                    className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg border border-white/10 text-muted-foreground hover:text-foreground bg-white/5 transition-all">
                    <Copy size={12}/> 전체복사
                  </motion.button>
                </div>
              </div>

              {/* Stats (검증 시작 후) */}
              {verifyRef.current && <StatsBar titles={titles}/>}

              {/* How crawling works */}
              {verifying && (
                <motion.div initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-3 mb-4 text-xs text-blue-300 leading-relaxed">
                  <strong className="text-blue-200">🔍 크롤링 방식:</strong>{' '}
                  키워드 추출 →{' '}
                  <code className="bg-blue-500/15 px-1 rounded">youtube.com/results?search_query=키워드</code>{' '}
                  직접 크롤링 → <strong>ytInitialData JSON</strong> 파싱 → 실제 영상 제목 추출 → 유사도 계산
                  <span className="text-blue-400 ml-2">· 3개 프록시 순차 시도 · 동시 3개 병렬</span>
                </motion.div>
              )}

              {/* Cards grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {titles.map((item, i) => <TitleCard key={item.id} item={item} index={i}/>)}
              </div>

              {/* Summary after verify */}
              {!verifying && verifyRef.current && uniqueOnly.length > 0 && (
                <motion.div initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:.3 }}
                  className="mt-6 rounded-xl border border-green-500/25 bg-green-500/8 p-4">
                  <p className="text-sm font-semibold text-green-400 mb-2">🏆 유튜브에 없는 독창 제목 {uniqueOnly.length}개</p>
                  <div className="space-y-1.5">
                    {uniqueOnly.map((t, i) => (
                      <div key={t.id} className="flex items-start gap-2 text-xs">
                        <span className="text-green-500 font-bold mt-0.5">{i+1}.</span>
                        <span className="text-green-100 flex-1">{t.title}</span>
                        <CopyButton text={t.title}/>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Empty state */}
        {!generated && !generating && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} className="text-center py-12">
            <div className="text-5xl mb-4">🎬</div>
            <p className="text-muted-foreground text-sm">인기 제목 입력 → 생성 → 유튜브 검증 순서로 진행하세요</p>
            <div className="flex justify-center gap-6 mt-8 text-xs text-muted-foreground">
              <div className="flex flex-col items-center gap-1.5">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">1</div>
                <span>제목 입력</span>
              </div>
              <div className="text-white/20 self-center">→</div>
              <div className="flex flex-col items-center gap-1.5">
                <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center text-accent font-bold">2</div>
                <span>역방향 생성</span>
              </div>
              <div className="text-white/20 self-center">→</div>
              <div className="flex flex-col items-center gap-1.5">
                <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center text-green-400 font-bold">3</div>
                <span>유튜브 크롤링</span>
              </div>
              <div className="text-white/20 self-center">→</div>
              <div className="flex flex-col items-center gap-1.5">
                <div className="w-8 h-8 rounded-full bg-yellow-500/20 flex items-center justify-center text-yellow-400 font-bold">4</div>
                <span>독창 제목만 사용</span>
              </div>
            </div>
          </motion.div>
        )}

        {generating && (
          <div className="text-center py-14">
            <motion.div animate={{ scale:[1,1.12,1] }} transition={{ repeat:Infinity, duration:.9 }} className="text-4xl mb-3">✨</motion.div>
            <p className="text-muted-foreground text-sm">8가지 전략으로 역벤치마킹 제목 생성 중...</p>
          </div>
        )}
      </main>
    </div>
  );
}
