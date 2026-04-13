import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Copy, Check, Zap, RefreshCw, ChevronDown, ChevronUp,
  Sparkles, Filter, ShieldCheck, AlertTriangle, XCircle,
  Loader2, Play, BarChart3, Settings, Key, X, Eye, EyeOff,
  ExternalLink, CheckCircle2
} from 'lucide-react';
import {
  STRATEGIES, SAMPLE_TITLES, generateTitles, verifyTitlesInBatches,
  type GeneratedTitle, type Strategy, type VerifyStatus,
} from '@/lib/index';
import {
  verifyTitleOnYouTube, getStoredApiKey, saveApiKey, clearApiKey,
  type VerifyResult,
} from '@/lib/verify';
import { springPresets } from '@/lib/motion';

// ── API Key Setup Modal ───────────────────────────────────────────────────
function ApiKeyModal({ onClose }: { onClose: () => void }) {
  const [input, setInput] = useState(getStoredApiKey());
  const [show, setShow] = useState(false);
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<'ok' | 'fail' | null>(null);

  const handleSave = () => {
    saveApiKey(input);
    setSaved(true);
    setTestResult(null);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleTest = async () => {
    if (!input.trim()) return;
    setTesting(true);
    setTestResult(null);
    try {
      const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=test&maxResults=1&key=${input.trim()}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
      const data = await res.json() as { error?: { code: number } };
      setTestResult(data.error ? 'fail' : 'ok');
    } catch {
      setTestResult('fail');
    }
    setTesting(false);
  };

  const handleClear = () => {
    clearApiKey();
    setInput('');
    setTestResult(null);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)' }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        transition={springPresets.gentle}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-white/15 bg-card p-6"
        style={{ boxShadow: '0 24px 60px -12px rgba(0,0,0,0.8)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-yellow-500 to-orange-500 flex items-center justify-center">
              <Key size={14} className="text-white" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">YouTube API 키 설정</h2>
              <p className="text-xs text-white/60">내 키 사용 → 정확한 검증 + 차단 없음</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-muted-foreground transition-colors">
            <X size={15} />
          </button>
        </div>

        {/* How to get key */}
        <div className="rounded-xl border border-white/20 bg-white/10 p-3.5 mb-4 space-y-1.5">
          <p className="font-bold text-white text-xs mb-2">🔑 무료 YouTube API 키 발급 방법</p>
          <p className="text-white/90 text-xs">① <a href="https://console.cloud.google.com" target="_blank" rel="noopener noreferrer" className="underline font-semibold text-yellow-300 inline-flex items-center gap-0.5">Google Cloud Console <ExternalLink size={9}/></a> 접속</p>
          <p className="text-white/90 text-xs">② 새 프로젝트 생성 → API 및 서비스 → 라이브러리</p>
          <p className="text-white/90 text-xs">③ <strong className="text-yellow-300">"YouTube Data API v3"</strong> 검색 → 사용 설정</p>
          <p className="text-white/90 text-xs">④ 사용자 인증 정보 → API 키 생성</p>
          <p className="text-emerald-300 text-xs font-medium">✅ 하루 10,000 유닛 무료 (검색 1회 = 100 유닛 → 약 100회)</p>
        </div>

        {/* Input */}
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1.5">API 키</label>
            <div className="relative flex gap-2">
              <input
                type={show ? 'text' : 'password'}
                value={input}
                onChange={e => { setInput(e.target.value); setTestResult(null); }}
                placeholder="AIzaSy..."
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm font-mono placeholder:text-muted-foreground/40 focus:outline-none focus:border-primary/50 transition-all"
              />
              <button onClick={() => setShow(v => !v)} className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-muted-foreground hover:text-foreground transition-colors">
                {show ? <EyeOff size={14}/> : <Eye size={14}/>}
              </button>
            </div>
          </div>

          {/* Test result */}
          {testResult && (
            <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
              className={`text-xs px-3 py-2 rounded-lg flex items-center gap-2 ${testResult === 'ok' ? 'bg-green-500/15 text-green-400 border border-green-500/20' : 'bg-red-500/15 text-red-400 border border-red-500/20'}`}>
              {testResult === 'ok' ? <CheckCircle2 size={13}/> : <XCircle size={13}/>}
              {testResult === 'ok' ? '✅ API 키 정상 작동! 저장하고 사용하세요.' : '❌ API 키가 유효하지 않거나 YouTube API가 비활성화되어 있습니다.'}
            </motion.div>
          )}

          {/* Buttons */}
          <div className="flex gap-2">
            <motion.button whileTap={{ scale: 0.95 }} onClick={handleTest} disabled={!input.trim() || testing}
              className="flex-1 py-2.5 rounded-xl border border-white/10 bg-white/5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-white/8 disabled:opacity-40 transition-all flex items-center justify-center gap-1.5">
              {testing ? <Loader2 size={12} className="animate-spin"/> : <CheckCircle2 size={12}/>}
              {testing ? '테스트 중...' : '연결 테스트'}
            </motion.button>
            <motion.button whileTap={{ scale: 0.95 }} onClick={handleSave} disabled={!input.trim()}
              className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-primary to-accent text-white text-xs font-semibold disabled:opacity-40 hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5"
              style={{ boxShadow: '0 4px 12px -2px rgba(139,92,246,.4)' }}>
              {saved ? <><Check size={12}/> 저장됨!</> : <><Key size={12}/> 저장하기</>}
            </motion.button>
          </div>

          {getStoredApiKey() && (
            <button onClick={handleClear} className="w-full text-xs text-red-400/60 hover:text-red-400 transition-colors py-1">
              저장된 키 삭제
            </button>
          )}
        </div>

        {/* Security note */}
        <p className="text-xs text-white/50 mt-4 text-center">
          🔒 키는 이 브라우저의 localStorage에만 저장됩니다. 서버로 전송되지 않습니다.
        </p>
      </motion.div>
    </motion.div>
  );
}

// ── Verify Badge ──────────────────────────────────────────────────────────
function VerifyBadge({ status, detail }: { status: VerifyStatus; detail?: string }) {
  const cfg: Record<VerifyStatus, { icon: React.ReactNode; label: string; cls: string }> = {
    idle:     { icon: null,                                              label: '미검증',        cls: 'text-muted-foreground bg-white/5 border-white/10' },
    checking: { icon: <Loader2 size={11} className="animate-spin"/>,    label: '검색 중...',    cls: 'text-blue-400 bg-blue-500/10 border-blue-500/20' },
    unique:   { icon: <ShieldCheck size={11}/>,                          label: '유튜브 없음 ✓', cls: 'text-green-400 bg-green-500/10 border-green-500/20' },
    similar:  { icon: <AlertTriangle size={11}/>,                        label: '유사 존재',     cls: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20' },
    exists:   { icon: <XCircle size={11}/>,                              label: '중복 있음',     cls: 'text-red-400 bg-red-500/10 border-red-500/20' },
    error:    { icon: <RefreshCw size={11}/>,                            label: '확인 불가',     cls: 'text-muted-foreground bg-white/5 border-white/10' },
  };
  const c = cfg[status];
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full border font-medium ${c.cls}`} title={detail}>
      {c.icon}{c.label}
    </span>
  );
}

// ── Copy Button ───────────────────────────────────────────────────────────
function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <motion.button whileTap={{ scale: 0.9 }}
      onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
      className={`p-1.5 rounded-lg transition-all ${copied ? 'bg-green-500/20 text-green-400' : 'bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground'}`}>
      {copied ? <Check size={13}/> : <Copy size={13}/>}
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
      transition={{ ...springPresets.gentle, delay: index * 0.03 }}
      className={`relative rounded-xl border bg-card/60 p-4 transition-all duration-200 hover:bg-card/80
        ${item.verifyStatus === 'unique'  ? 'border-green-500/30 hover:border-green-500/50' :
          item.verifyStatus === 'similar' ? 'border-yellow-500/25' :
          item.verifyStatus === 'exists'  ? 'border-red-500/20' :
          'border-white/10 hover:border-white/20'}`}
    >
      <div className="flex items-center justify-between flex-wrap gap-1 mb-2">
        <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-gradient-to-r ${stratInfo?.color ?? 'from-primary to-accent'} text-white font-medium`}>
          {item.strategyIcon} {item.strategy}
        </span>
        <div className="flex items-center gap-1.5">
          <VerifyBadge status={item.verifyStatus} detail={item.verifyDetail}/>
          <span className="text-[10px] text-muted-foreground bg-white/5 px-2 py-0.5 rounded-full">{item.category}</span>
        </div>
      </div>
      <div className="flex items-start gap-2 mt-2">
        <p className="flex-1 text-sm font-medium leading-relaxed">{item.title}</p>
        <CopyButton text={item.title}/>
      </div>
      {item.verifyStatus !== 'idle' && item.verifyStatus !== 'checking' && item.verifyDetail && (
        <p className={`mt-1.5 text-[11px] px-2 py-1 rounded-lg
          ${item.verifyStatus === 'unique' ? 'text-green-400 bg-green-500/8' :
            item.verifyStatus === 'similar' ? 'text-yellow-400 bg-yellow-500/8' :
            item.verifyStatus === 'exists'  ? 'text-red-400 bg-red-500/8' : 'text-muted-foreground'}`}>
          {item.verifyDetail}
          {item.verifyMethod && <span className="ml-1.5 opacity-50">via {item.verifyMethod}</span>}
        </p>
      )}
      <button onClick={() => setExpanded(v => !v)} className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors">
        {expanded ? <ChevronUp size={11}/> : <ChevronDown size={11}/>} 왜 효과적인 제목인가?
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
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all
        ${selected ? `bg-gradient-to-r ${strategy.color} border-transparent text-white shadow-md` : 'border-white/10 text-muted-foreground hover:border-white/20 hover:text-foreground bg-white/5'}`}>
      {strategy.icon} {strategy.name}
    </motion.button>
  );
}

// ── Stats Bar ─────────────────────────────────────────────────────────────
function StatsBar({ titles }: { titles: GeneratedTitle[] }) {
  const total = titles.length;
  const unique = titles.filter(t => t.verifyStatus === 'unique').length;
  const similar = titles.filter(t => t.verifyStatus === 'similar').length;
  const exists = titles.filter(t => t.verifyStatus === 'exists').length;
  const checking = titles.filter(t => t.verifyStatus === 'checking').length;
  const done = titles.filter(t => !['idle','checking'].includes(t.verifyStatus)).length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <div className="rounded-xl border border-white/10 bg-card/50 p-4 mb-5">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <BarChart3 size={13} className="text-muted-foreground"/>
          <span className="text-xs font-medium">검증 현황</span>
          {checking > 0 && <span className="text-xs text-blue-400 animate-pulse">검색 중 {checking}개...</span>}
        </div>
        <span className="text-xs text-muted-foreground">{done}/{total} 완료 ({pct}%)</span>
      </div>
      <div className="h-1.5 bg-white/10 rounded-full overflow-hidden mb-3">
        <motion.div className="h-full bg-gradient-to-r from-primary to-accent rounded-full" animate={{ width: `${pct}%` }} transition={{ duration: 0.4 }}/>
      </div>
      <div className="flex gap-4 text-xs">
        <span className="flex items-center gap-1 text-green-400"><ShieldCheck size={11}/> 없음 <strong>{unique}</strong></span>
        <span className="flex items-center gap-1 text-yellow-400"><AlertTriangle size={11}/> 유사 <strong>{similar}</strong></span>
        <span className="flex items-center gap-1 text-red-400"><XCircle size={11}/> 중복 <strong>{exists}</strong></span>
      </div>
    </div>
  );
}

// ── API Key Status Pill ───────────────────────────────────────────────────
function ApiKeyPill({ onClick }: { onClick: () => void }) {
  const hasKey = !!getStoredApiKey();
  return (
    <button onClick={onClick}
      className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition-all
        ${hasKey ? 'border-green-500/40 bg-green-500/10 text-green-400 hover:bg-green-500/15' : 'border-yellow-500/30 bg-yellow-500/8 text-yellow-400 hover:bg-yellow-500/12 animate-pulse'}`}>
      <Key size={11}/>
      {hasKey ? 'YouTube API 연결됨' : 'API 키 설정하기 ⚡'}
    </button>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────
export default function Home() {
  const [input, setInput]     = useState('');
  const [titles, setTitles]   = useState<GeneratedTitle[]>([]);
  const [generating, setGen]  = useState(false);
  const [verifying, setVer]   = useState(false);
  const [selectedStrategies, setSel] = useState<string[]>([]);
  const [generated, setGenerated]    = useState(false);
  const [showApiModal, setShowApiModal] = useState(false);
  const [, forceUpdate] = useState(0); // API 키 변경 시 리렌더
  const verifyStarted = useRef(false);

  const toggleStrategy = (id: string) =>
    setSel(prev => prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]);

  const handleGenerate = useCallback(() => {
    if (!input.trim()) return;
    setGen(true); setGenerated(false); setVer(false); verifyStarted.current = false;
    setTimeout(() => {
      setTitles(generateTitles(input, selectedStrategies));
      setGen(false); setGenerated(true);
    }, 700);
  }, [input, selectedStrategies]);

  const handleVerify = useCallback(async () => {
    if (!titles.length || verifying) return;
    setVer(true); verifyStarted.current = true;
    setTitles(prev => prev.map(t => ({ ...t, verifyStatus: 'idle' as VerifyStatus })));

    // verifyTitleOnYouTube를 직접 사용하는 커스텀 배치
    const queue = [...titles];
    const CONCURRENCY = getStoredApiKey() ? 3 : 2;
    const workers = Array.from({ length: CONCURRENCY }, async () => {
      while (queue.length > 0) {
        const item = queue.shift();
        if (!item) break;
        setTitles(prev => prev.map(t => t.id === item.id ? { ...t, verifyStatus: 'checking' } : t));
        await new Promise(r => setTimeout(r, Math.random() * 300 + 200));
        const result: VerifyResult = await verifyTitleOnYouTube(item.title);
        setTitles(prev => prev.map(t => t.id === item.id
          ? { ...t, verifyStatus: result.status, verifyDetail: result.detail, verifyCount: result.count, verifyMethod: result.method }
          : t));
      }
    });
    await Promise.all(workers);
    setVer(false);
  }, [titles, verifying]);

  const handleApiModalClose = () => { setShowApiModal(false); forceUpdate(n => n + 1); };
  const uniqueOnly = titles.filter(t => t.verifyStatus === 'unique');
  const hasKey = !!getStoredApiKey();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <AnimatePresence>{showApiModal && <ApiKeyModal onClose={handleApiModalClose}/>}</AnimatePresence>

      {/* Header */}
      <header className="border-b border-white/10 px-6 py-3.5 sticky top-0 z-10 bg-background/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Zap size={14} className="text-white"/>
            </div>
          <span className="font-bold text-sm">디노 역벤치</span>
            <span className="text-[10px] bg-primary/20 text-primary px-2 py-0.5 rounded-full">beta</span>
          </div>
          <div className="flex items-center gap-2">
            <ApiKeyPill onClick={() => setShowApiModal(true)}/>
            <button onClick={() => setShowApiModal(true)} className="p-1.5 rounded-lg hover:bg-white/10 text-muted-foreground transition-colors">
              <Settings size={15}/>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {/* Hero */}
        <motion.div initial={{ opacity:0, y:28 }} animate={{ opacity:1, y:0 }} transition={springPresets.smooth} className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold mb-2">
            <span className="bg-gradient-to-r from-primary via-accent to-pink-400 bg-clip-text text-transparent">디노</span>{' '}
            <span className="text-foreground">유튜브 역벤치마킹</span>{' '}
            <span className="bg-gradient-to-r from-accent to-pink-400 bg-clip-text text-transparent">생성기</span>
          </h1>
          <p className="text-muted-foreground text-sm max-w-lg mx-auto">
            인기 제목 입력 → 독창적 역방향 제목 생성 →{' '}
            <strong className="text-foreground">유튜브 실시간 검증</strong>
          </p>
          {!hasKey && (
            <motion.button initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} transition={{ delay:.3 }}
              onClick={() => setShowApiModal(true)}
              className="mt-3 inline-flex items-center gap-1.5 text-sm px-5 py-2.5 rounded-full bg-gradient-to-r from-yellow-500 to-orange-500 text-white font-semibold hover:opacity-90 transition-all shadow-lg">
              <Key size={13}/> YouTube API 키를 설정하면 정확도가 크게 향상됩니다 →
            </motion.button>
          )}
        </motion.div>

        {/* Input */}
        <motion.div initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ ...springPresets.gentle, delay:.08 }}
          className="rounded-2xl border border-white/15 bg-card/70 p-5 mb-5" style={{ boxShadow:'0 8px 40px -8px rgba(0,0,0,.5)' }}>
          <label className="block text-xs font-medium mb-2 text-muted-foreground">📺 벤치마킹할 인기 유튜브 제목</label>
          <div className="flex gap-2">
            <input type="text" value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleGenerate()}
              placeholder="예: 트럼프 관세 전쟁이 한국에 미치는 영향"
              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/50 transition-all"/>
            <motion.button whileTap={{ scale:.95 }} onClick={handleGenerate} disabled={!input.trim() || generating}
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-primary to-accent text-white text-sm font-semibold disabled:opacity-40 hover:opacity-90 flex items-center gap-2 whitespace-nowrap"
              style={{ boxShadow:'0 4px 14px -2px rgba(139,92,246,.4)' }}>
              {generating ? <motion.div animate={{ rotate:360 }} transition={{ repeat:Infinity, duration:.7, ease:'linear' }}><RefreshCw size={15}/></motion.div> : <Sparkles size={15}/>}
              {generating ? '생성 중...' : '생성하기'}
            </motion.button>
          </div>
          <div className="mt-3">
            <p className="text-[11px] text-muted-foreground mb-1.5">💡 예시:</p>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_TITLES.map(s => (
                <button key={s} onClick={() => { setInput(s); setTitles([]); setGenerated(false); }}
                  className={`text-[11px] px-2.5 py-1 rounded-full border transition-all
                    ${input === s ? 'border-primary/60 bg-primary/15 text-primary' : 'border-white/10 text-muted-foreground hover:border-white/20 hover:text-foreground bg-white/5'}`}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Strategy Filter */}
        <motion.div initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }} transition={{ ...springPresets.gentle, delay:.12 }} className="mb-7">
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
            <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}>
              <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">🎯 생성된 제목</span>
                  <span className="text-[11px] bg-primary/15 text-primary px-2 py-0.5 rounded-full">{titles.length}개</span>
                  {verifyStarted.current && uniqueOnly.length > 0 && (
                    <span className="text-[11px] bg-green-500/15 text-green-400 px-2 py-0.5 rounded-full">✅ 독창 {uniqueOnly.length}개</span>
                  )}
                </div>
                <div className="flex gap-2 flex-wrap">
                  <motion.button whileTap={{ scale:.95 }} onClick={handleVerify} disabled={verifying}
                    className="flex items-center gap-1.5 text-xs px-4 py-2 rounded-xl font-semibold text-white disabled:opacity-50 hover:opacity-90 transition-opacity shadow-md"
                    style={{ background: hasKey ? 'linear-gradient(to right, #10b981, #0d9488)' : 'linear-gradient(to right, #8b5cf6, #6366f1)', boxShadow: hasKey ? '0 4px 12px -2px rgba(16,185,129,.4)' : '0 4px 12px -2px rgba(139,92,246,.4)' }}>
                    {verifying ? <><Loader2 size={12} className="animate-spin"/> 검증 중...</> : <><Play size={12}/> {hasKey ? '유튜브 검증 (공식 API)' : '유튜브 검증 시작'}</>}
                  </motion.button>
                  <motion.button whileTap={{ scale:.95 }} onClick={handleGenerate}
                    className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg border border-white/10 text-muted-foreground hover:text-foreground bg-white/5 transition-all">
                    <RefreshCw size={12}/> 재생성
                  </motion.button>
                  <motion.button whileTap={{ scale:.95 }} onClick={() => { const t = titles.map((r,i)=>`${i+1}. [${r.strategy}] ${r.title}`).join('\n'); navigator.clipboard.writeText(t); }}
                    className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg border border-white/10 text-muted-foreground hover:text-foreground bg-white/5 transition-all">
                    <Copy size={12}/> 전체복사
                  </motion.button>
                </div>
              </div>

              {/* API 키 없을 때 안내 */}
              {!hasKey && !verifying && (
                <motion.div initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }}
                  className="rounded-xl border border-yellow-500/25 bg-yellow-500/8 p-3 mb-4 flex items-center justify-between gap-3">
                  <p className="text-xs text-yellow-300">
                    <strong>⚡ 더 정확한 검증을 원하시나요?</strong> YouTube 공식 API 키를 설정하면 실제 영상 데이터로 검증합니다. (무료, 5분 설정)
                  </p>
                  <button onClick={() => setShowApiModal(true)}
                    className="shrink-0 text-xs px-3 py-1.5 rounded-lg bg-yellow-500/20 text-yellow-300 border border-yellow-500/30 hover:bg-yellow-500/30 transition-colors whitespace-nowrap">
                    키 설정 →
                  </button>
                </motion.div>
              )}

              {verifyStarted.current && <StatsBar titles={titles}/>}

              {/* Method badge during verify */}
              {verifying && (
                <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-3 mb-4 text-xs text-blue-300">
                  <strong className="text-blue-200">🔍 검증 방식:</strong>{' '}
                  {hasKey
                    ? <><strong className="text-green-300">YouTube Data API v3</strong> (공식) → 실제 영상 제목 최대 15개 → 키워드 유사도 계산</>
                    : <>Invidious API → YouTube Suggest (API 키 설정 시 더 정확)</>}
                  <span className="text-blue-400 ml-2">· 동시 {hasKey ? 3 : 2}개 처리</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {titles.map((item, i) => <TitleCard key={item.id} item={item} index={i}/>)}
              </div>

              {!verifying && verifyStarted.current && uniqueOnly.length > 0 && (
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
            <div className="flex justify-center gap-4 mt-8 text-xs text-muted-foreground flex-wrap">
              {[['1','primary','제목 입력'],['2','accent','역방향 생성'],['3','green-400','API 검증'],['4','yellow-400','독창 제목만']].map(([n, c, label]) => (
                <div key={n} className="flex flex-col items-center gap-1.5">
                  <div className={`w-8 h-8 rounded-full bg-${c}/20 flex items-center justify-center text-${c} font-bold text-sm`}>{n}</div>
                  <span>{label}</span>
                </div>
              ))}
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
