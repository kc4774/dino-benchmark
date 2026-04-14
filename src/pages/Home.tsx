import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Copy, Check, ChevronRight, ChevronLeft, Key, X, Search, Zap, Sparkles, Settings } from 'lucide-react';
import {
  STRATEGIES, generateTitles, generateBlogTitles,
  type GeneratedTitle, type GenerateResult,
} from '@/lib/index';
import {
  fetchTrendKeywords, analyzeAngles,
  getApiKey, saveApiKey, clearApiKey as clearYtKey, hasApiKey,
  CATEGORIES,
} from '@/lib/youtube';
import {
  analyzeBlogAngles, fetchBlogTrendKeywords,
  searchNaver, searchGoogle,
  mergeCrossPlatform, extractYtAngleCounts,
  getGoogleKey, getGoogleCx, getNaverClientId, getNaverWorkerUrl,
  saveGoogleKeys, saveNaverKeys, clearGoogleKeys, clearNaverKeys,
  hasGoogleKey, hasNaverKey,
  type BlogPlatform, type CrossPlatformResult, type BlogAngleResult,
} from '@/lib/blog';

// ── Types ──────────────────────────────────────────────────────────────────
type Platform = 'youtube' | 'naver' | 'google' | 'cross';

const PLATFORM_CONFIG: Record<Platform, { label: string; icon: string; desc: string; needsKey: () => boolean }> = {
  youtube: { label: '유튜브',       icon: '🎥', desc: 'YouTube 영상 공백 각도 탐색',      needsKey: hasApiKey   },
  naver:   { label: '네이버 블로그', icon: '📝', desc: 'Naver 블로그 글 공백 각도 탐색',   needsKey: hasNaverKey },
  google:  { label: '구글 블로그',   icon: '🔍', desc: 'Google 검색 공백 각도 탐색',       needsKey: hasGoogleKey},
  cross:   { label: '크로스 플랫폼', icon: '🔀', desc: '세 플랫폼 동시 분석 → 블루오션 발굴', needsKey: () => hasApiKey() || hasNaverKey() || hasGoogleKey() },
};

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
const STEPS = ['분야 · 플랫폼', '트렌드 탐색', '각도 분석', '제목 생성'] as const;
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

// ── Settings Modal (탭 형식) ───────────────────────────────────────────────
function SettingsModal({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<'yt' | 'naver' | 'google'>('yt');
  const [ytKey,     setYtKey]    = useState(getApiKey());
  const [gKey,      setGKey]     = useState(getGoogleKey());
  const [gCx,       setGCx]      = useState(getGoogleCx());
  const [nId,       setNId]      = useState(getNaverClientId());
  const [nSec,      setNSec]     = useState('');
  const [nWorker,   setNWorker]  = useState(getNaverWorkerUrl());
  const [saved,     setSaved]    = useState(false);

  const save = () => {
    if (tab === 'yt')    { saveApiKey(ytKey); }
    if (tab === 'google'){ saveGoogleKeys(gKey, gCx); }
    if (tab === 'naver') { saveNaverKeys(nId, nSec, nWorker); }
    setSaved(true); setTimeout(() => setSaved(false), 1200);
  };

  const tabs = [
    { id: 'yt'    as const, icon: '🎥', label: 'YouTube',       active: hasApiKey()    },
    { id: 'naver' as const, icon: '📝', label: '네이버 블로그', active: hasNaverKey()  },
    { id: 'google'as const, icon: '🔍', label: '구글 블로그',   active: hasGoogleKey() },
  ];

  return (
    <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <motion.div initial={{ scale:.92, y:20 }} animate={{ scale:1, y:0 }} exit={{ scale:.92 }}
        className="bg-black border border-white/20 rounded-2xl p-6 w-full max-w-lg">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2"><Settings size={15} className="text-white"/><span className="font-bold text-white">API 키 설정</span></div>
          <button onClick={onClose} className="text-white/40 hover:text-white"><X size={15}/></button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-5">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5
                ${tab === t.id ? 'bg-white text-black' : 'bg-white/5 text-white/50 hover:bg-white/10'}`}>
              {t.icon} {t.label}
              {t.active && <span className="w-1.5 h-1.5 rounded-full bg-green-400"/>}
            </button>
          ))}
        </div>

        {/* YouTube */}
        {tab === 'yt' && (
          <div className="space-y-3">
            <p className="text-white/40 text-xs leading-relaxed">Google Cloud Console → YouTube Data API v3 → 사용자 인증 정보에서 발급<br/>하루 <span className="text-white font-bold">10,000유닛 무료</span> · 트렌드 탐색 1회 ≈ 300유닛</p>
            <input type="password" value={ytKey} onChange={e => setYtKey(e.target.value)} placeholder="AIza..."
              className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-white/40"/>
            {hasApiKey() && <button onClick={() => { clearYtKey(); setYtKey(''); }} className="text-xs text-red-400 hover:text-red-300">키 삭제</button>}
          </div>
        )}

        {/* 네이버 */}
        {tab === 'naver' && (
          <div className="space-y-3">
            <p className="text-white/40 text-xs leading-relaxed">
              ① <a href="https://developers.naver.com" target="_blank" rel="noopener" className="text-white/70 underline">developers.naver.com</a> → 애플리케이션 등록 → 블로그 검색 API<br/>
              ② Cloudflare Worker 무료 배포 필요 (CORS 우회용)<br/>
              하루 <span className="text-white font-bold">25,000건 무료</span>
            </p>
            <input type="text" value={nId} onChange={e => setNId(e.target.value)} placeholder="Naver Client ID"
              className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-white/40"/>
            <input type="password" value={nSec} onChange={e => setNSec(e.target.value)} placeholder="Naver Client Secret"
              className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-white/40"/>
            <input type="text" value={nWorker} onChange={e => setNWorker(e.target.value)} placeholder="https://your-worker.workers.dev"
              className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-white/40"/>
            <details className="text-xs text-white/30">
              <summary className="cursor-pointer hover:text-white/50">Cloudflare Worker 코드 보기</summary>
              <pre className="mt-2 p-3 bg-white/5 rounded-lg text-[10px] overflow-x-auto text-white/50">{`addEventListener('fetch', e => e.respondWith(handle(e.request)))
async function handle(req) {
  const u = new URL(req.url)
  const r = await fetch(
    \`https://openapi.naver.com/v1/search/blog.json?query=\${encodeURIComponent(u.searchParams.get('q'))}&display=100\`,
    { headers: { 'X-Naver-Client-Id': u.searchParams.get('cid'), 'X-Naver-Client-Secret': u.searchParams.get('csec') } }
  )
  return new Response(await r.text(), { headers: { 'Content-Type':'application/json','Access-Control-Allow-Origin':'*' } })
}`}</pre>
            </details>
            {hasNaverKey() && <button onClick={() => { clearNaverKeys(); setNId(''); setNSec(''); setNWorker(''); }} className="text-xs text-red-400 hover:text-red-300">키 삭제</button>}
          </div>
        )}

        {/* 구글 */}
        {tab === 'google' && (
          <div className="space-y-3">
            <p className="text-white/40 text-xs leading-relaxed">
              ① <a href="https://console.cloud.google.com" target="_blank" rel="noopener" className="text-white/70 underline">Google Cloud Console</a> → Custom Search API 키 발급<br/>
              ② <a href="https://cse.google.com" target="_blank" rel="noopener" className="text-white/70 underline">cse.google.com</a> → 검색엔진 생성 → cx(검색엔진 ID) 복사<br/>
              하루 <span className="text-white font-bold">100건 무료</span>
            </p>
            <input type="password" value={gKey} onChange={e => setGKey(e.target.value)} placeholder="Google API Key (AIza...)"
              className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-white/40"/>
            <input type="text" value={gCx} onChange={e => setGCx(e.target.value)} placeholder="검색엔진 ID (cx: 0123456...)"
              className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-white/40"/>
            {hasGoogleKey() && <button onClick={() => { clearGoogleKeys(); setGKey(''); setGCx(''); }} className="text-xs text-red-400 hover:text-red-300">키 삭제</button>}
          </div>
        )}

        <button onClick={save}
          className={`w-full mt-5 py-3 rounded-xl text-sm font-black transition-all ${saved ? 'bg-white/20 text-white' : 'bg-white text-black hover:bg-gray-100'}`}>
          {saved ? '✓ 저장됨' : '저장'}
        </button>
      </motion.div>
    </motion.div>
  );
}

// ── Saturation Badge ──────────────────────────────────────────────────────
function SatBadge({ sat, count, isBlueOcean }: { sat: string; count: number; isBlueOcean?: boolean }) {
  if (isBlueOcean) return <span className="text-xs px-2 py-0.5 rounded-full border font-bold bg-cyan-500/20 text-cyan-300 border-cyan-500/40 animate-pulse">🌊 블루오션</span>;
  const cfg = { high:'bg-red-500/20 text-red-300 border-red-500/30', medium:'bg-yellow-500/20 text-yellow-300 border-yellow-500/30', low:'bg-green-500/20 text-green-300 border-green-500/30', empty:'bg-blue-500/20 text-blue-300 border-blue-500/30' }[sat] ?? '';
  const lbl = { high:'포화', medium:'경쟁', low:'적음', empty:'공백!' }[sat] ?? '';
  return <span className={`text-xs px-2 py-0.5 rounded-full border font-bold ${cfg}`}>{lbl}{count > 0 ? ` ${count}건` : ''}</span>;
}

// ── TitleCard ─────────────────────────────────────────────────────────────
function TitleCard({ item, index, type }: { item: GeneratedTitle; index: number; type: 'youtube' | 'blog' }) {
  return (
    <motion.div initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay: index * 0.03 }}
      className={`border rounded-xl p-3.5 hover:bg-white/8 transition-all group
        ${type === 'youtube' ? 'bg-white/5 border-white/10 hover:border-white/20' : 'bg-blue-500/5 border-blue-500/15 hover:border-blue-500/30'}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
            <span className="text-base leading-none">{item.strategyIcon}</span>
            <span className="text-xs text-white/40">{item.strategy}</span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full border
              ${type === 'youtube' ? 'text-white/25 border-white/10' : 'text-blue-300/50 border-blue-500/20'}`}>
              {type === 'youtube' ? '🎥 유튜브' : '📝 블로그'}
            </span>
          </div>
          <p className="text-white font-bold text-sm leading-snug">{item.title}</p>
          <p className="text-white/35 text-xs mt-1 leading-relaxed">{item.reason}</p>
        </div>
        <CopyBtn text={item.title}/>
      </div>
    </motion.div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────
export default function Home() {
  const [step,        setStep]    = useState<1|2|3|4>(1);
  const [platform,    setPlatform]= useState<Platform>('youtube');
  const [category,    setCat]     = useState('');
  const [customInput, setCustom]  = useState('');
  const [loading,     setLoading] = useState(false);
  const [loadMsg,     setLoadMsg] = useState('');
  const [error,       setError]   = useState('');
  const [showModal,   setModal]   = useState(false);
  const [, forceUpdate] = useState(0);

  // Step 2: 트렌드 결과
  const [trendKws, setTrendKws] = useState<{ keyword: string; count: number; saturation: 'high'|'medium'|'low' }[]>([]);
  const [trendTotal, setTrendTotal] = useState(0);

  // Step 3: 각도 분석 결과
  const [selectedKw,   setSelKw]   = useState('');
  const [crossResult,  setCross]   = useState<CrossPlatformResult | null>(null);
  const [blogResult,   setBlogRes] = useState<BlogAngleResult | null>(null);
  const [ytGapIds,     setYtGapIds]= useState<string[]>([]);

  // Step 4: 제목 결과
  const [ytTitles,   setYtTitles]  = useState<GeneratedTitle[]>([]);
  const [blogTitles, setBlogTitles]= useState<GeneratedTitle[]>([]);
  const [genResult,  setGenResult] = useState<{ yt: GenerateResult | null; blog: GenerateResult | null }>({ yt: null, blog: null });
  const copiedAll = useRef(false);

  const apiOk  = hasApiKey();
  const navOk  = hasNaverKey();
  const gooOk  = hasGoogleKey();
  const crossOk = apiOk || navOk || gooOk;

  const platformOk: Record<Platform, boolean> = {
    youtube: apiOk, naver: navOk, google: gooOk, cross: crossOk,
  };

  // ── STEP 2: 트렌드 탐색 ───────────────────────────────────────────────
  const handleTrendSearch = useCallback(async () => {
    const q = category === '직접입력' ? customInput.trim() : category;
    if (!q) return;
    setLoading(true); setError(''); setLoadMsg('유튜브·블로그 트렌드 분석 중...');
    try {
      if (platform === 'youtube') {
        const r = await fetchTrendKeywords(q);
        setTrendKws(r.keywords); setTrendTotal(r.totalTitles);
      } else {
        const bp: BlogPlatform = platform === 'naver' ? 'naver' : platform === 'google' ? 'google' : 'both';
        const r = await fetchBlogTrendKeywords(q, bp);
        setTrendKws(r.keywords); setTrendTotal(r.totalTitles);
      }
      setStep(2);
    } catch(e) { setError(String(e)); }
    finally { setLoading(false); setLoadMsg(''); }
  }, [category, customInput, platform]);

  // ── STEP 3: 각도 분석 ────────────────────────────────────────────────
  const handleKeywordSelect = useCallback(async (kw: string) => {
    setSelKw(kw); setLoading(true); setError('');
    setLoadMsg(`"${kw}" 각도 포화도 분석 중...`);
    try {
      if (platform === 'youtube') {
        const r = await analyzeAngles(kw);
        setYtGapIds(r.gaps.map(g => g.strategyId));
        setCross(null); setBlogRes(null);
        // Step 3용: ytGaps를 CrossPlatformResult 형식으로 변환
        const coverage = STRATEGIES.map(s => {
          const found = [...r.covered, ...r.gaps].find(a => a.strategyId === s.id);
          return {
            strategyId: s.id, strategyName: s.name, strategyIcon: s.icon,
            ytCount: found?.count ?? 0, naverCount: 0, googleCount: 0,
            totalCount: found?.count ?? 0,
            saturation: found?.saturation ?? 'empty' as 'high'|'medium'|'low'|'empty',
            isGap: found?.isGap ?? true,
            isBlueOcean: (found?.count ?? 0) === 0,
          };
        });
        setCross({ keyword: kw, totalSampled: { yt: r.totalSampled, naver: 0, google: 0 }, coverage, blueOceans: coverage.filter(c => c.isBlueOcean), gaps: coverage.filter(c => c.isGap) });
      } else if (platform === 'cross') {
        setLoadMsg('유튜브 분석 중...');
        const [ytRes, naverTexts, googleTexts] = await Promise.all([
          apiOk  ? analyzeAngles(kw).then(r => ({ counts: Object.fromEntries([...r.covered, ...r.gaps].map(a => [a.strategyId, a.count])) as Record<string, number>, total: r.totalSampled })) : Promise.resolve({ counts: {} as Record<string, number>, total: 0 }),
          navOk  ? searchNaver(kw).catch((): string[] => []) : Promise.resolve([] as string[]),
          gooOk  ? searchGoogle(kw).catch((): string[] => []) : Promise.resolve([] as string[]),
        ]);
        const merged = mergeCrossPlatform(ytRes.counts, naverTexts, googleTexts, kw, ytRes.total);
        setCross(merged);
        setYtGapIds(merged.gaps.map(g => g.strategyId));
      } else {
        const bp: BlogPlatform = platform === 'naver' ? 'naver' : 'google';
        const blogAngle = await analyzeBlogAngles(kw, bp);
        setBlogRes(blogAngle);
        setYtGapIds(blogAngle.gaps.map(g => g.strategyId));
        setCross(null);
      }
      setStep(3);
    } catch(e) { setError(String(e)); }
    finally { setLoading(false); setLoadMsg(''); }
  }, [platform, apiOk, navOk, gooOk]);

  // ── STEP 4: 제목 생성 ────────────────────────────────────────────────
  const handleGenerate = useCallback(() => {
    const gapIds = ytGapIds;
    if (platform === 'youtube') {
      const r = generateTitles(selectedKw, gapIds);
      setYtTitles(r.titles); setBlogTitles([]);
      setGenResult({ yt: r, blog: null });
    } else if (platform === 'cross') {
      const rYt   = apiOk ? generateTitles(selectedKw, gapIds)     : { titles: [], totalGenerated: 0, dedupRemoved: 0 };
      const rBlog = (navOk || gooOk) ? generateBlogTitles(selectedKw, gapIds) : { titles: [], totalGenerated: 0, dedupRemoved: 0 };
      setYtTitles(rYt.titles); setBlogTitles(rBlog.titles);
      setGenResult({ yt: rYt, blog: rBlog });
    } else {
      const r = generateBlogTitles(selectedKw, gapIds);
      setBlogTitles(r.titles); setYtTitles([]);
      setGenResult({ yt: null, blog: r });
    }
    setStep(4);
  }, [platform, selectedKw, ytGapIds, apiOk, navOk, gooOk]);

  // ── Copy All ──────────────────────────────────────────────────────────
  const copyAll = useCallback(() => {
    const lines = [
      ...ytTitles.map((t,i)   => `[유튜브 ${i+1}] [${t.strategy}] ${t.title}`),
      ...blogTitles.map((t,i) => `[블로그 ${i+1}] [${t.strategy}] ${t.title}`),
    ].join('\n');
    navigator.clipboard.writeText(lines);
    copiedAll.current = true; forceUpdate(n=>n+1);
    setTimeout(() => { copiedAll.current = false; forceUpdate(n=>n+1); }, 2000);
  }, [ytTitles, blogTitles]);

  // ── Render ────────────────────────────────────────────────────────────
  const activeResult = crossResult ?? null;
  const blogGapAngles = blogResult?.gaps ?? [];
  const gapAngles = crossResult?.gaps ?? blogGapAngles;
  const blueOceans = crossResult?.blueOceans ?? [];

  return (
    <div className="min-h-screen bg-black text-white">
      <AnimatePresence>{showModal && <SettingsModal onClose={() => { setModal(false); forceUpdate(n=>n+1); }}/>}</AnimatePresence>

      {/* Header */}
      <header className="border-b border-white/10 px-5 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-base font-black text-white">🦕 디노 역벤치마킹 생성기</h1>
          <p className="text-xs text-white/35 mt-0.5">뜨는 주제 → 공백 각도 → 유튜브 · 블로그 제목</p>
        </div>
        <button onClick={() => setModal(true)}
          className={`flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl font-bold transition-all border
            ${(apiOk || navOk || gooOk) ? 'border-white/15 bg-white/5 text-white/50 hover:bg-white/10' : 'border-white bg-white text-black hover:bg-gray-100'}`}>
          <Key size={11}/> {(apiOk || navOk || gooOk) ? 'API 설정' : 'API 키 등록'}
          {/* 키 등록 현황 dots */}
          <span className="flex gap-0.5 ml-0.5">
            <span className={`w-1.5 h-1.5 rounded-full ${apiOk ? 'bg-green-400' : 'bg-white/20'}`}/>
            <span className={`w-1.5 h-1.5 rounded-full ${navOk ? 'bg-green-400' : 'bg-white/20'}`}/>
            <span className={`w-1.5 h-1.5 rounded-full ${gooOk ? 'bg-green-400' : 'bg-white/20'}`}/>
          </span>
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
              <p className="text-red-300/70">{error}</p>
              {error.includes('키') && <button onClick={() => setModal(true)} className="mt-2 text-xs underline">API 키 등록하기 →</button>}
            </div>
          </motion.div>
        )}

        {/* Loading */}
        {loading && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}
            className="mb-5 p-4 bg-white/5 border border-white/10 rounded-xl flex items-center gap-4">
            <div className="w-5 h-5 border-2 border-white/25 border-t-white rounded-full animate-spin flex-shrink-0"/>
            <p className="text-white text-sm font-bold">{loadMsg || '분석 중...'}</p>
          </motion.div>
        )}

        <AnimatePresence mode="wait">

          {/* ════ STEP 1 ════ */}
          {step === 1 && (
            <motion.div key="s1" initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:-16 }}>
              {/* 플랫폼 선택 */}
              <h2 className="text-xl font-black mb-1 flex items-center gap-2"><Search size={17}/> 분야 · 플랫폼 선택</h2>
              <p className="text-white/45 text-sm mb-5">플랫폼 선택 후 분야를 고르면 실제 등록된 콘텐츠를 분석합니다</p>

              <p className="text-xs text-white/40 font-bold uppercase tracking-wider mb-3">① 플랫폼</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-6">
                {(Object.entries(PLATFORM_CONFIG) as [Platform, typeof PLATFORM_CONFIG[Platform]][]).map(([key, cfg]) => {
                  const ok = platformOk[key];
                  return (
                    <button key={key} onClick={() => setPlatform(key)}
                      className={`py-3 px-2 rounded-xl text-sm font-bold border transition-all flex flex-col items-center gap-1
                        ${platform === key ? 'bg-white text-black border-white' : 'bg-white/5 text-white/60 border-white/10 hover:bg-white/10 hover:border-white/25'}`}>
                      <span className="text-xl">{cfg.icon}</span>
                      <span className="text-xs font-black">{cfg.label}</span>
                      <span className={`text-[10px] ${platform === key ? 'text-black/50' : 'text-white/30'}`}>{cfg.desc}</span>
                      {!ok && <span className="text-[10px] text-yellow-400">키 필요</span>}
                      {ok  && <span className="text-[10px] text-green-400">✓ 준비됨</span>}
                    </button>
                  );
                })}
              </div>

              {/* 분야 선택 */}
              <p className="text-xs text-white/40 font-bold uppercase tracking-wider mb-3">② 분야</p>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mb-5">
                {[...CATEGORIES, '직접입력' as const].map(cat => (
                  <button key={cat} onClick={() => { setCat(cat); setCustom(''); }}
                    className={`py-3 rounded-xl text-xs font-bold border transition-all
                      ${category === cat ? 'bg-white text-black border-white' : 'bg-white/5 text-white/60 border-white/10 hover:bg-white/10 hover:border-white/25'}`}>
                    {cat}
                  </button>
                ))}
              </div>

              {category === '직접입력' && (
                <input type="text" value={customInput} onChange={e => setCustom(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleTrendSearch()}
                  placeholder="예: 트럼프 관세, 부동산 폭락..."
                  className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-white/40 mb-4"/>
              )}

              {!platformOk[platform] && (
                <div className="mb-4 p-3 bg-yellow-500/10 border border-yellow-500/25 rounded-xl flex items-center justify-between">
                  <p className="text-yellow-300 text-xs">⚠️ {PLATFORM_CONFIG[platform].label} API 키가 없습니다</p>
                  <button onClick={() => setModal(true)} className="text-xs bg-yellow-400 text-black font-bold px-3 py-1 rounded-lg">등록하기</button>
                </div>
              )}

              <motion.button whileTap={{ scale:.97 }} onClick={handleTrendSearch}
                disabled={!platformOk[platform] || loading || !category || (category === '직접입력' && !customInput.trim())}
                className="w-full py-4 rounded-xl font-black flex items-center justify-center gap-2 bg-white text-black hover:bg-gray-100 transition-all disabled:opacity-30 disabled:cursor-not-allowed">
                <Zap size={15}/> 실제 등록된 콘텐츠 분석 시작
              </motion.button>
            </motion.div>
          )}

          {/* ════ STEP 2 ════ */}
          {step === 2 && (
            <motion.div key="s2" initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:-16 }}>
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-xl font-black flex items-center gap-2">📊 지금 뜨는 키워드</h2>
                  <p className="text-white/45 text-sm mt-0.5">실제 {trendTotal}개 콘텐츠 분석 · 키워드 선택 → 각도 분석</p>
                </div>
                <button onClick={() => { setStep(1); setError(''); }} className="flex items-center gap-1 text-xs text-white/35 hover:text-white">
                  <ChevronLeft size={12}/> 돌아가기
                </button>
              </div>

              <div className="flex gap-3 text-xs text-white/35 mb-4 flex-wrap">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-400 inline-block"/>포화</span>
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
                      className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-left hover:bg-white/10 hover:border-white/25 transition-all disabled:opacity-50 group">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-white text-sm">{kw.keyword}</span>
                        <div className="flex items-center gap-2">
                          <SatBadge sat={kw.saturation} count={kw.count}/>
                          <span className="text-xs text-white/35 group-hover:text-white/60 flex items-center gap-1">각도 분석 <ChevronRight size={11}/></span>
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
                    <p className="text-3xl mb-2">🔍</p><p>키워드를 추출하지 못했습니다</p>
                    <p className="text-xs mt-1">다른 분야를 선택해보세요</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* ════ STEP 3 ════ */}
          {step === 3 && (activeResult || blogResult) && (
            <motion.div key="s3" initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:-16 }}>
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-xl font-black flex items-center gap-2">
                    📐 <span className="text-white/50">"{selectedKw}"</span> 각도 분석
                  </h2>
                  <p className="text-white/45 text-sm mt-0.5">
                    실제 콘텐츠 기반 분석
                    {crossResult && ` · 유튜브 ${crossResult.totalSampled.yt}건 / 네이버 ${crossResult.totalSampled.naver}건 / 구글 ${crossResult.totalSampled.google}건`}
                    {blogResult && ` · 네이버 ${blogResult.totalSampled.naver}건 / 구글 ${blogResult.totalSampled.google}건`}
                  </p>
                </div>
                <button onClick={() => { setStep(2); setError(''); }} className="flex items-center gap-1 text-xs text-white/35 hover:text-white">
                  <ChevronLeft size={12}/> 돌아가기
                </button>
              </div>

              {/* 블루오션 하이라이트 (cross 모드) */}
              {blueOceans.length > 0 && (
                <div className="mb-5 p-4 bg-cyan-500/10 border border-cyan-500/30 rounded-xl">
                  <p className="text-cyan-300 font-black text-sm mb-2">🌊 완전 블루오션 — 모든 플랫폼에서 공백!</p>
                  <div className="flex flex-wrap gap-2">
                    {blueOceans.map(b => (
                      <span key={b.strategyId} className="flex items-center gap-1 text-xs bg-cyan-500/20 text-cyan-200 px-2.5 py-1 rounded-full border border-cyan-500/30">
                        {b.strategyIcon} {b.strategyName}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* 각도 테이블 */}
              <div className="mb-5 overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="text-left py-2 text-white/40 font-bold w-32">전략 각도</th>
                      {platform === 'cross' && <><th className="text-center py-2 text-white/40 font-bold px-2">🎥 유튜브</th><th className="text-center py-2 text-white/40 font-bold px-2">📝 네이버</th><th className="text-center py-2 text-white/40 font-bold px-2">🔍 구글</th></>}
                      {platform === 'youtube' && <th className="text-center py-2 text-white/40 font-bold px-2">🎥 유튜브</th>}
                      {platform === 'naver'   && <th className="text-center py-2 text-white/40 font-bold px-2">📝 네이버 블로그</th>}
                      {platform === 'google'  && <th className="text-center py-2 text-white/40 font-bold px-2">🔍 구글 블로그</th>}
                      <th className="text-center py-2 text-white/40 font-bold">상태</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(crossResult?.coverage ?? (blogResult ? ([...blogResult.covered, ...blogResult.gaps] as typeof crossResult.coverage) : [])).map(a => {
                      const isGap = a.isGap;
                      return (
                        <tr key={a.strategyId} className={`border-b border-white/5 ${isGap ? 'bg-green-500/5' : ''}`}>
                          <td className="py-2.5 pr-2">
                            <span className="flex items-center gap-1.5 font-bold" style={{ color: isGap ? '#86efac' : '#ffffff99' }}>
                              {a.strategyIcon} {a.strategyName}
                            </span>
                          </td>
                          {platform === 'cross' && (
                            <>
                              <td className="text-center py-2.5 px-2 text-white/60">{(a as typeof crossResult.coverage[0]).ytCount || '—'}</td>
                              <td className="text-center py-2.5 px-2 text-white/60">{(a as typeof crossResult.coverage[0]).naverCount || '—'}</td>
                              <td className="text-center py-2.5 px-2 text-white/60">{(a as typeof crossResult.coverage[0]).googleCount || '—'}</td>
                            </>
                          )}
                          {platform === 'youtube' && <td className="text-center py-2.5 text-white/60">{(a as typeof crossResult.coverage[0]).ytCount || '—'}</td>}
                          {platform === 'naver'   && <td className="text-center py-2.5 text-white/60">{(a as { naverCount?: number }).naverCount || '—'}</td>}
                          {platform === 'google'  && <td className="text-center py-2.5 text-white/60">{(a as { googleCount?: number }).googleCount || '—'}</td>}
                          <td className="text-right py-2.5">
                            <SatBadge sat={a.saturation} count={a.totalCount ?? (a as { naverCount?: number }).naverCount ?? 0} isBlueOcean={(a as typeof crossResult.coverage[0]).isBlueOcean}/>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {gapAngles.length > 0 ? (
                <motion.button whileTap={{ scale:.97 }} onClick={handleGenerate}
                  className="w-full py-4 rounded-xl font-black flex items-center justify-center gap-2 bg-white text-black hover:bg-gray-100 transition-all">
                  <Sparkles size={15}/>
                  공백 {gapAngles.length}개 각도로 역벤치마킹 제목 생성
                  {platform === 'cross' && <span className="text-xs font-normal text-black/60">유튜브 + 블로그 세트</span>}
                </motion.button>
              ) : (
                <div className="p-4 bg-white/5 border border-white/10 rounded-xl text-center text-white/50 text-sm">
                  이 키워드는 모든 각도가 이미 포화 상태입니다<br/>
                  <button onClick={() => setStep(2)} className="mt-1 text-xs underline text-white/40">다른 키워드를 선택하세요</button>
                </div>
              )}
            </motion.div>
          )}

          {/* ════ STEP 4 ════ */}
          {step === 4 && (ytTitles.length > 0 || blogTitles.length > 0) && (
            <motion.div key="s4" initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:-16 }}>
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-xl font-black flex items-center gap-2"><Sparkles size={17}/> 역벤치마킹 제목</h2>
                  <p className="text-white/45 text-sm mt-0.5">
                    "{selectedKw}" 공백 각도 전용
                    {ytTitles.length > 0 && ` · 유튜브 ${ytTitles.length}개`}
                    {blogTitles.length > 0 && ` · 블로그 ${blogTitles.length}개`}
                  </p>
                </div>
                <div className="flex gap-2 items-center">
                  <button onClick={() => setStep(3)} className="flex items-center gap-1 text-xs text-white/35 hover:text-white">
                    <ChevronLeft size={12}/> 각도 다시 보기
                  </button>
                  <button onClick={copyAll}
                    className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl border border-white/15 bg-white/5 text-white/50 hover:bg-white/10 hover:text-white font-bold">
                    {copiedAll.current ? <><Check size={11}/> 복사됨</> : <><Copy size={11}/> 전체 복사</>}
                  </button>
                </div>
              </div>

              {/* 유튜브 제목 */}
              {ytTitles.length > 0 && (
                <div className="mb-6">
                  <p className="text-xs text-white/40 font-bold uppercase tracking-wider mb-3 flex items-center gap-2">
                    🎥 유튜브 제목
                    <span className="text-white/25 normal-case font-normal">클릭을 부르는 훅 포맷</span>
                  </p>
                  {gapAngles.map(gap => {
                    const group = ytTitles.filter(t => STRATEGIES.find(s => s.name === t.strategy)?.id === gap.strategyId);
                    if (!group.length) return null;
                    return (
                      <div key={gap.strategyId} className="mb-4">
                        <p className="text-xs text-white/30 mb-2 flex items-center gap-1">
                          {gap.strategyIcon} {gap.strategyName}
                          {(gap as { isBlueOcean?: boolean }).isBlueOcean && <span className="text-cyan-400 ml-1">🌊 블루오션</span>}
                        </p>
                        <div className="space-y-2">
                          {group.map((item, i) => <TitleCard key={item.id} item={item} index={i} type="youtube"/>)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 블로그 제목 */}
              {blogTitles.length > 0 && (
                <div className="mb-6">
                  <p className="text-xs text-white/40 font-bold uppercase tracking-wider mb-3 flex items-center gap-2">
                    📝 블로그 제목
                    <span className="text-white/25 normal-case font-normal">SEO 최적화 포맷</span>
                  </p>
                  {gapAngles.map(gap => {
                    const group = blogTitles.filter(t => STRATEGIES.find(s => s.name === t.strategy)?.id === gap.strategyId);
                    if (!group.length) return null;
                    return (
                      <div key={gap.strategyId} className="mb-4">
                        <p className="text-xs text-white/30 mb-2 flex items-center gap-1">
                          {gap.strategyIcon} {gap.strategyName}
                          {(gap as { isBlueOcean?: boolean }).isBlueOcean && <span className="text-cyan-400 ml-1">🌊 블루오션</span>}
                        </p>
                        <div className="space-y-2">
                          {group.map((item, i) => <TitleCard key={item.id} item={item} index={i} type="blog"/>)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-6 pt-5 border-t border-white/8 text-center">
                <button onClick={() => { setStep(1); setCat(''); setCustom(''); setTrendKws([]); setCross(null); setBlogRes(null); setYtTitles([]); setBlogTitles([]); setError(''); }}
                  className="text-xs text-white/30 hover:text-white transition-colors underline">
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
