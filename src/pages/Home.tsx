import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Copy, Check, Zap, RefreshCw, ChevronDown, ChevronUp,
  Sparkles, Filter, ShieldCheck, AlertTriangle, XCircle,
  Loader2, Play, BarChart3, Settings, Key, X, Eye, EyeOff,
  ExternalLink, CheckCircle2
} from 'lucide-react';
import {
  STRATEGIES, SAMPLE_TITLES, generateTitles,
  type GeneratedTitle, type Strategy, type VerifyStatus, type GenerateResult,
} from '@/lib/index';
import {
  verifyTitleOnYouTube, getStoredApiKey, saveApiKey, clearApiKey,
  type VerifyResult,
} from '@/lib/verify';
import { springPresets } from '@/lib/motion';

// ── API Key Modal ─────────────────────────────────────────────────────────
function ApiKeyModal({ onClose }: { onClose: () => void }) {
  const [input, setInput] = useState(getStoredApiKey());
  const [show, setShow] = useState(false);
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<'ok' | 'fail' | null>(null);

  const handleSave = () => { saveApiKey(input); setSaved(true); setTimeout(() => setSaved(false), 2000); };
  const handleClear = () => { clearApiKey(); setInput(''); setTestResult(null); };
  const handleTest = async () => {
    if (!input.trim()) return;
    setTesting(true); setTestResult(null);
    try {
      const res = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&q=test&maxResults=1&key=${input.trim()}`, { signal: AbortSignal.timeout(6000) });
      const d = await res.json() as { error?: { code: number } };
      setTestResult(d.error ? 'fail' : 'ok');
    } catch { setTestResult('fail'); }
    setTesting(false);
  };

  return (
    <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
      onClick={onClose}>
      <motion.div initial={{ scale:0.93, y:16 }} animate={{ scale:1, y:0 }} exit={{ scale:0.93, y:16 }}
        transition={springPresets.gentle} onClick={e => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-white text-black p-6 shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-black flex items-center justify-center">
              <Key size={16} className="text-white"/>
            </div>
            <div>
              <h2 className="text-base font-bold text-black">YouTube API 키 설정</h2>
              <p className="text-xs text-gray-500 mt-0.5">내 키 사용 → 정확한 검증 · 차단 없음</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors">
            <X size={16}/>
          </button>
        </div>

        {/* How-to guide */}
        <div className="rounded-xl border-2 border-black bg-black text-white p-4 mb-4 space-y-2">
          <p className="font-bold text-sm mb-2">🔑 무료 YouTube API 키 발급 방법</p>
          <p className="text-sm text-gray-200">① <a href="https://console.cloud.google.com" target="_blank" rel="noopener noreferrer" className="underline font-semibold text-white inline-flex items-center gap-1">Google Cloud Console <ExternalLink size={10}/></a> 접속</p>
          <p className="text-sm text-gray-200">② 새 프로젝트 생성 → API 및 서비스 → 라이브러리</p>
          <p className="text-sm text-gray-200">③ <strong className="text-white">"YouTube Data API v3"</strong> 검색 → 사용 설정</p>
          <p className="text-sm text-gray-200">④ 사용자 인증 정보 → API 키 생성 → 복사</p>
          <div className="border-t border-white/20 pt-2 mt-2">
            <p className="text-sm font-semibold text-white">✅ 하루 10,000 유닛 무료 (검색 약 100회)</p>
          </div>
        </div>

        {/* Input */}
        <div className="space-y-3">
          <label className="text-sm font-semibold text-black block">API 키 입력</label>
          <div className="flex gap-2">
            <input type={show ? 'text' : 'password'} value={input}
              onChange={e => { setInput(e.target.value); setTestResult(null); }}
              placeholder="AIzaSy..."
              className="flex-1 border-2 border-black rounded-xl px-3 py-2.5 text-sm font-mono text-black placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black transition-all bg-white"/>
            <button onClick={() => setShow(v => !v)}
              className="px-3 rounded-xl border-2 border-gray-200 hover:border-black text-gray-600 hover:text-black transition-colors">
              {show ? <EyeOff size={15}/> : <Eye size={15}/>}
            </button>
          </div>

          {/* Test result */}
          {testResult && (
            <motion.div initial={{ opacity:0, y:-4 }} animate={{ opacity:1, y:0 }}
              className={`text-sm px-3 py-2.5 rounded-xl flex items-center gap-2 font-medium border-2
                ${testResult==='ok' ? 'bg-black text-white border-black' : 'bg-red-50 text-red-700 border-red-400'}`}>
              {testResult==='ok' ? <CheckCircle2 size={14}/> : <XCircle size={14}/>}
              {testResult==='ok' ? '✅ API 키 정상 작동! 저장하고 사용하세요.' : '❌ API 키가 유효하지 않습니다.'}
            </motion.div>
          )}

          {/* Buttons */}
          <div className="flex gap-2 pt-1">
            <button onClick={handleTest} disabled={!input.trim() || testing}
              className="flex-1 py-2.5 rounded-xl border-2 border-gray-300 text-sm font-semibold text-gray-700 hover:border-black hover:text-black disabled:opacity-40 transition-all flex items-center justify-center gap-1.5">
              {testing ? <Loader2 size={13} className="animate-spin"/> : <CheckCircle2 size={13}/>}
              {testing ? '테스트 중...' : '연결 테스트'}
            </button>
            <button onClick={handleSave} disabled={!input.trim()}
              className="flex-1 py-2.5 rounded-xl bg-black text-white text-sm font-bold disabled:opacity-40 hover:bg-gray-900 transition-colors flex items-center justify-center gap-1.5">
              {saved ? <><Check size={13}/> 저장됨!</> : <><Key size={13}/> 저장하기</>}
            </button>
          </div>

          {getStoredApiKey() && (
            <button onClick={handleClear} className="w-full text-xs text-gray-400 hover:text-red-500 transition-colors py-1">
              저장된 키 삭제
            </button>
          )}
        </div>

        <p className="text-xs text-gray-400 mt-4 text-center">
          🔒 키는 이 브라우저 localStorage에만 저장됩니다. 서버로 전송되지 않습니다.
        </p>
      </motion.div>
    </motion.div>
  );
}

// ── Verify Badge ──────────────────────────────────────────────────────────
function VerifyBadge({ status, detail }: { status: VerifyStatus; detail?: string }) {
  const cfg: Record<VerifyStatus, { icon: React.ReactNode; label: string; cls: string }> = {
    idle:     { icon: null,                                           label: '미검증',        cls: 'text-gray-400 bg-white/5 border-white/15' },
    checking: { icon: <Loader2 size={11} className="animate-spin"/>, label: '검색 중...',    cls: 'text-white bg-white/10 border-white/25' },
    unique:   { icon: <ShieldCheck size={11}/>,                       label: '없음 ✓',        cls: 'text-black bg-white border-white font-bold' },
    similar:  { icon: <AlertTriangle size={11}/>,                     label: '유사 존재',     cls: 'text-black bg-gray-200 border-gray-400' },
    exists:   { icon: <XCircle size={11}/>,                           label: '중복 있음',     cls: 'text-white bg-gray-600 border-gray-500' },
    error:    { icon: <RefreshCw size={11}/>,                         label: '확인 불가',     cls: 'text-gray-400 bg-white/5 border-white/15' },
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
    <motion.button whileTap={{ scale:0.9 }}
      onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(()=>setCopied(false),2000); }}
      className={`p-1.5 rounded-lg transition-all ${copied ? 'bg-white text-black' : 'bg-white/10 text-gray-400 hover:bg-white/20 hover:text-white'}`}>
      {copied ? <Check size={13}/> : <Copy size={13}/>}
    </motion.button>
  );
}

// ── Title Card ────────────────────────────────────────────────────────────
function TitleCard({ item, index }: { item: GeneratedTitle; index: number }) {
  const [expanded, setExpanded] = useState(false);

  // 전략별 흑백 배지
  const stratBadge = (name: string) => {
    const icon = STRATEGIES.find(s => s.name === name)?.icon ?? '';
    return (
      <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-white/15 text-white border border-white/20 font-medium">
        {icon} {name}
      </span>
    );
  };

  const borderCls =
    item.verifyStatus === 'unique'  ? 'border-white/60'  :
    item.verifyStatus === 'similar' ? 'border-white/30'  :
    item.verifyStatus === 'exists'  ? 'border-white/20'  :
                                      'border-white/12';

  return (
    <motion.div initial={{ opacity:0, y:18 }} animate={{ opacity:1, y:0 }}
      transition={{ ...springPresets.gentle, delay: index * 0.03 }}
      className={`relative rounded-xl border bg-white/5 p-4 transition-all duration-200 hover:bg-white/8 ${borderCls}`}>

      {/* Top row */}
      <div className="flex items-center justify-between flex-wrap gap-1 mb-2">
        {stratBadge(item.strategy)}
        <div className="flex items-center gap-1.5">
          <VerifyBadge status={item.verifyStatus} detail={item.verifyDetail}/>
          <span className="text-[10px] text-gray-500 bg-white/5 px-2 py-0.5 rounded-full border border-white/10">{item.category}</span>
        </div>
      </div>

      {/* Title */}
      <div className="flex items-start gap-2 mt-2">
        <p className="flex-1 text-sm font-semibold leading-relaxed text-white">{item.title}</p>
        <CopyButton text={item.title}/>
      </div>

      {/* Verify detail */}
      {item.verifyStatus !== 'idle' && item.verifyStatus !== 'checking' && item.verifyDetail && (
        <p className={`mt-2 text-xs px-2.5 py-1.5 rounded-lg font-medium
          ${item.verifyStatus==='unique'  ? 'text-black bg-white' :
            item.verifyStatus==='similar' ? 'text-black bg-gray-200' :
            item.verifyStatus==='exists'  ? 'text-white bg-gray-700' :
                                            'text-gray-400 bg-white/5'}`}>
          {item.verifyDetail}
          {item.verifyMethod && <span className="ml-2 opacity-50 font-normal">via {item.verifyMethod}</span>}
        </p>
      )}

      {/* Expand */}
      <button onClick={() => setExpanded(v=>!v)}
        className="mt-2 flex items-center gap-1 text-[11px] text-gray-500 hover:text-white transition-colors">
        {expanded ? <ChevronUp size={11}/> : <ChevronDown size={11}/>} 왜 효과적인가?
      </button>
      <AnimatePresence>
        {expanded && (
          <motion.p initial={{ height:0, opacity:0 }} animate={{ height:'auto', opacity:1 }}
            exit={{ height:0, opacity:0 }} transition={{ duration:0.18 }}
            className="mt-1.5 text-xs text-gray-400 bg-white/5 rounded-lg p-2.5 overflow-hidden leading-relaxed border border-white/8">
            {item.reason}
          </motion.p>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Strategy Toggle ───────────────────────────────────────────────────────
function StrategyToggle({ strategy, selected, onToggle }: { strategy: Strategy; selected: boolean; onToggle:(id:string)=>void }) {
  return (
    <motion.button whileTap={{ scale:0.94 }} onClick={() => onToggle(strategy.id)}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all
        ${selected ? 'bg-white text-black border-white' : 'border-white/20 text-gray-400 hover:border-white/50 hover:text-white bg-white/5'}`}>
      {strategy.icon} {strategy.name}
    </motion.button>
  );
}

// ── Stats Bar ─────────────────────────────────────────────────────────────
function StatsBar({ titles }: { titles: GeneratedTitle[] }) {
  const total    = titles.length;
  const unique   = titles.filter(t => t.verifyStatus==='unique').length;
  const similar  = titles.filter(t => t.verifyStatus==='similar').length;
  const exists   = titles.filter(t => t.verifyStatus==='exists').length;
  const checking = titles.filter(t => t.verifyStatus==='checking').length;
  const done     = titles.filter(t => !['idle','checking'].includes(t.verifyStatus)).length;
  const pct      = total > 0 ? Math.round((done/total)*100) : 0;

  return (
    <div className="rounded-xl border border-white/20 bg-white/5 p-4 mb-5">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <BarChart3 size={13} className="text-gray-400"/>
          <span className="text-sm font-semibold text-white">검증 현황</span>
          {checking > 0 && <span className="text-xs text-gray-400 animate-pulse">검색 중 {checking}개...</span>}
        </div>
        <span className="text-xs text-gray-500 font-mono">{done}/{total} 완료 ({pct}%)</span>
      </div>
      <div className="h-2 bg-white/10 rounded-full overflow-hidden mb-3">
        <motion.div className="h-full bg-white rounded-full" animate={{ width:`${pct}%` }} transition={{ duration:0.4 }}/>
      </div>
      <div className="flex gap-5 text-xs font-semibold">
        <span className="flex items-center gap-1.5 text-white"><ShieldCheck size={12}/> 없음 <strong>{unique}</strong></span>
        <span className="flex items-center gap-1.5 text-gray-300"><AlertTriangle size={12}/> 유사 <strong>{similar}</strong></span>
        <span className="flex items-center gap-1.5 text-gray-500"><XCircle size={12}/> 중복 <strong>{exists}</strong></span>
      </div>
    </div>
  );
}

// ── API Key Pill ──────────────────────────────────────────────────────────
function ApiKeyPill({ onClick }: { onClick:()=>void }) {
  const hasKey = !!getStoredApiKey();
  return (
    <button onClick={onClick}
      className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border font-semibold transition-all
        ${hasKey ? 'border-white/40 bg-white/10 text-white hover:bg-white/15' : 'border-white bg-white text-black hover:bg-gray-100'}`}>
      <Key size={11}/>
      {hasKey ? 'API 연결됨 ✓' : 'API 키 설정하기'}
    </button>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────
export default function Home() {
  const [input, setInput]   = useState('');
  const [titles, setTitles] = useState<GeneratedTitle[]>([]);
  const [gen, setGen]       = useState(false);
  const [verifying, setVer] = useState(false);
  const [selStrats, setSel] = useState<string[]>([]);
  const [generated, setGenerated] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [, forceUpdate] = useState(0);
  const verifyStarted = useRef(false);
  const [genResult, setGenResult] = useState<GenerateResult | null>(null);

  const toggleStrat = (id: string) => setSel(p => p.includes(id) ? p.filter(s=>s!==id) : [...p,id]);

  const handleGenerate = useCallback(() => {
    if (!input.trim()) return;
    setGen(true); setGenerated(false); setVer(false); verifyStarted.current = false;
    setTimeout(() => {
      const result = generateTitles(input, selStrats);
      setGenResult(result);
      setTitles(result.titles);
      setGen(false);
      setGenerated(true);
    }, 600);
  }, [input, selStrats]);

  const handleVerify = useCallback(async () => {
    if (!titles.length || verifying) return;
    setVer(true); verifyStarted.current = true;
    setTitles(p => p.map(t => ({ ...t, verifyStatus:'idle' as VerifyStatus })));
    const queue = [...titles];
    const CONC = getStoredApiKey() ? 3 : 2;
    const workers = Array.from({ length:CONC }, async () => {
      while (queue.length > 0) {
        const item = queue.shift(); if (!item) break;
        setTitles(p => p.map(t => t.id===item.id ? { ...t, verifyStatus:'checking' } : t));
        await new Promise(r => setTimeout(r, Math.random()*300+200));
        const result: VerifyResult = await verifyTitleOnYouTube(item.title);
        setTitles(p => p.map(t => t.id===item.id
          ? { ...t, verifyStatus:result.status, verifyDetail:result.detail, verifyCount:result.count, verifyMethod:result.method }
          : t));
      }
    });
    await Promise.all(workers);
    setVer(false);
  }, [titles, verifying]);

  const closeModal = () => { setShowModal(false); forceUpdate(n=>n+1); };
  const hasKey = !!getStoredApiKey();
  const uniqueOnly = titles.filter(t => t.verifyStatus==='unique');

  return (
    <div className="min-h-screen bg-background text-foreground">
      <AnimatePresence>{showModal && <ApiKeyModal onClose={closeModal}/>}</AnimatePresence>

      {/* ─ Header ─ */}
      <header className="border-b border-white/10 px-6 py-3.5 sticky top-0 z-10 bg-background/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-white flex items-center justify-center">
              <Zap size={14} className="text-black"/>
            </div>
            <span className="font-bold text-sm text-white">디노 역벤치</span>
            <span className="text-[10px] bg-white/15 text-white px-2 py-0.5 rounded-full border border-white/20">beta</span>
          </div>
          <div className="flex items-center gap-2">
            <ApiKeyPill onClick={() => setShowModal(true)}/>
            <button onClick={() => setShowModal(true)} className="p-1.5 rounded-lg hover:bg-white/10 text-gray-500 hover:text-white transition-colors">
              <Settings size={15}/>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-10">
        {/* ─ Hero ─ */}
        <motion.div initial={{ opacity:0, y:28 }} animate={{ opacity:1, y:0 }} transition={springPresets.smooth} className="text-center mb-10">
          <h1 className="text-3xl sm:text-5xl font-bold mb-3 text-white leading-tight">
            디노 유튜브<br className="sm:hidden"/>
            <span className="sm:ml-3">역벤치마킹 생성기</span>
          </h1>
          <p className="text-gray-400 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            인기 제목 입력 → 독창적 역방향 제목 생성 →{' '}
            <strong className="text-white">유튜브 실시간 검증</strong>
          </p>
          {!hasKey && (
            <motion.button initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} transition={{ delay:.3 }}
              onClick={() => setShowModal(true)}
              className="mt-4 inline-flex items-center gap-2 text-sm px-6 py-2.5 rounded-full bg-white text-black font-bold hover:bg-gray-100 transition-colors shadow-lg">
              <Key size={13}/> API 키 설정하면 정확도 대폭 향상 →
            </motion.button>
          )}
        </motion.div>

        {/* ─ Input ─ */}
        <motion.div initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ ...springPresets.gentle, delay:.08 }}
          className="rounded-2xl border border-white/15 bg-white/5 p-5 mb-6"
          style={{ boxShadow:'0 8px 40px -8px rgba(0,0,0,.6)' }}>
          <label className="block text-sm font-semibold mb-2 text-white">📺 벤치마킹할 인기 유튜브 제목</label>
          <div className="flex gap-2">
            <input type="text" value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key==='Enter' && handleGenerate()}
              placeholder="예: 트럼프 관세 전쟁이 한국에 미치는 영향"
              className="flex-1 bg-white/8 border border-white/20 rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-white/60 transition-all"/>
            <motion.button whileTap={{ scale:.95 }} onClick={handleGenerate} disabled={!input.trim()||gen}
              className="px-5 py-3 rounded-xl bg-white text-black text-sm font-bold disabled:opacity-30 hover:bg-gray-100 transition-colors flex items-center gap-2 whitespace-nowrap">
              {gen ? <motion.div animate={{ rotate:360 }} transition={{ repeat:Infinity, duration:.7, ease:'linear' }}><RefreshCw size={15}/></motion.div> : <Sparkles size={15}/>}
              {gen ? '생성 중...' : '생성하기'}
            </motion.button>
          </div>
          <div className="mt-3">
            <p className="text-xs text-gray-600 mb-1.5">예시 클릭:</p>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_TITLES.map(s => (
                <button key={s} onClick={() => { setInput(s); setTitles([]); setGenerated(false); }}
                  className={`text-xs px-2.5 py-1 rounded-full border transition-all
                    ${input===s ? 'border-white bg-white text-black font-semibold' : 'border-white/20 text-gray-500 hover:border-white/50 hover:text-white'}`}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* ─ Strategy Filter ─ */}
        <motion.div initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }} transition={{ ...springPresets.gentle, delay:.12 }} className="mb-8">
          <div className="flex items-center gap-2 mb-2.5">
            <Filter size={13} className="text-gray-500"/>
            <p className="text-xs text-gray-500 font-medium">전략 필터 (미선택 시 전체)</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {STRATEGIES.map(s => <StrategyToggle key={s.id} strategy={s} selected={selStrats.includes(s.id)} onToggle={toggleStrat}/>)}
          </div>
        </motion.div>

        {/* ─ Results ─ */}
        <AnimatePresence>
          {generated && titles.length > 0 && (
            <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}>
              {/* Action bar */}
              <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">🎯 생성된 제목</span>
                  <span className="text-xs bg-white text-black px-2 py-0.5 rounded-full font-bold">{titles.length}개</span>
                  {genResult && genResult.dedupRemoved > 0 && (
                    <span className="text-xs bg-yellow-400/20 text-yellow-300 px-2 py-0.5 rounded-full border border-yellow-400/40"
                      title={`템플릿 ${genResult.totalGenerated}개 중 유사 제목 ${genResult.dedupRemoved}개 자동 제거됨`}>
                      🔍 유사 {genResult.dedupRemoved}개 제거
                    </span>
                  )}
                  {verifyStarted.current && uniqueOnly.length > 0 && (
                    <span className="text-xs bg-white/15 text-white px-2 py-0.5 rounded-full border border-white/25">✅ 독창 {uniqueOnly.length}개</span>
                  )}
                </div>
                <div className="flex gap-2 flex-wrap">
                  <motion.button whileTap={{ scale:.95 }} onClick={handleVerify} disabled={verifying}
                    className={`flex items-center gap-1.5 text-xs px-4 py-2 rounded-xl font-bold disabled:opacity-40 transition-all
                      ${hasKey ? 'bg-white text-black hover:bg-gray-100' : 'bg-white/15 text-white border border-white/30 hover:bg-white/20'}`}>
                    {verifying ? <><Loader2 size={12} className="animate-spin"/> 검증 중...</> : <><Play size={12}/> {hasKey ? '공식 API 검증' : '유튜브 검증'}</>}
                  </motion.button>
                  <button onClick={handleGenerate}
                    className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl border border-white/20 text-gray-400 hover:text-white hover:border-white/40 transition-all">
                    <RefreshCw size={12}/> 재생성
                  </button>
                  <button onClick={() => navigator.clipboard.writeText(titles.map((t,i)=>`${i+1}. [${t.strategy}] ${t.title}`).join('\n'))}
                    className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl border border-white/20 text-gray-400 hover:text-white hover:border-white/40 transition-all">
                    <Copy size={12}/> 전체복사
                  </button>
                </div>
              </div>

              {/* API 키 없을 때 안내 */}
              {!hasKey && !verifying && (
                <div className="rounded-xl border border-white/25 bg-white/8 p-3.5 mb-4 flex items-center justify-between gap-3">
                  <p className="text-sm text-white"><strong>⚡ API 키 설정</strong>하면 실제 영상 데이터로 정확하게 검증합니다.</p>
                  <button onClick={() => setShowModal(true)}
                    className="shrink-0 text-xs px-3 py-1.5 rounded-lg bg-white text-black font-bold hover:bg-gray-100 transition-colors whitespace-nowrap">
                    설정 →
                  </button>
                </div>
              )}

              {verifyStarted.current && <StatsBar titles={titles}/>}

              {verifying && (
                <div className="rounded-xl border border-white/15 bg-white/5 p-3 mb-4 text-xs text-gray-400">
                  <strong className="text-white">🔍 검증 방식:</strong>{' '}
                  {hasKey ? <><strong className="text-white">YouTube Data API v3</strong> (공식) → 영상 제목 15개 → 키워드 유사도 계산</> : <>Invidious API → YouTube Suggest</>}
                  <span className="ml-2 text-gray-600">· 동시 {hasKey?3:2}개</span>
                </div>
              )}

              {/* Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {titles.map((item, i) => <TitleCard key={item.id} item={item} index={i}/>)}
              </div>

              {/* Unique summary */}
              {!verifying && verifyStarted.current && uniqueOnly.length > 0 && (
                <motion.div initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:.3 }}
                  className="mt-6 rounded-xl border border-white bg-white/8 p-4">
                  <p className="text-sm font-bold text-white mb-3">🏆 유튜브에 없는 독창 제목 {uniqueOnly.length}개</p>
                  <div className="space-y-2">
                    {uniqueOnly.map((t, i) => (
                      <div key={t.id} className="flex items-start gap-2 text-sm">
                        <span className="text-gray-500 font-bold mt-0.5 w-5 shrink-0">{i+1}.</span>
                        <span className="text-white flex-1 leading-snug">{t.title}</span>
                        <CopyButton text={t.title}/>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ─ Empty state ─ */}
        {!generated && !gen && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} className="text-center py-14">
            <div className="text-5xl mb-5">🎬</div>
            <p className="text-gray-400 text-sm">인기 제목 입력 → 생성 → 유튜브 검증 순으로 진행하세요</p>
            <div className="flex justify-center gap-6 mt-10 text-xs text-gray-600">
              {[['1','제목 입력'],['2','역방향 생성'],['3','API 검증'],['4','독창 제목 사용']].map(([n,label]) => (
                <div key={n} className="flex flex-col items-center gap-2">
                  <div className="w-9 h-9 rounded-full border-2 border-white/20 flex items-center justify-center text-white font-bold text-sm">{n}</div>
                  <span className="text-gray-500">{label}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
        {gen && (
          <div className="text-center py-14">
            <motion.div animate={{ scale:[1,1.12,1] }} transition={{ repeat:Infinity, duration:.9 }} className="text-4xl mb-4">✨</motion.div>
            <p className="text-gray-400 text-sm">8가지 전략으로 역벤치마킹 제목 생성 중...</p>
          </div>
        )}
      </main>
    </div>
  );
}
