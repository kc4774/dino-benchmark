import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Copy, Check, Zap, RefreshCw, ChevronDown, ChevronUp, Sparkles, Filter } from 'lucide-react';
import {
  STRATEGIES,
  SAMPLE_TITLES,
  generateTitles,
  type GeneratedTitle,
  type Strategy,
} from '@/lib/index';
import { springPresets } from '@/lib/motion';

// ── Copy Button ───────────────────────────────────────────────────────────
function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handle = useCallback(() => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [text]);
  return (
    <motion.button
      onClick={handle}
      whileTap={{ scale: 0.9 }}
      className={`p-1.5 rounded-lg transition-all duration-200 ${
        copied
          ? 'bg-green-500/20 text-green-400'
          : 'bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground'
      }`}
      title="복사"
    >
      {copied ? <Check size={14} /> : <Copy size={14} />}
    </motion.button>
  );
}

// ── Title Card ────────────────────────────────────────────────────────────
function TitleCard({ item, index }: { item: GeneratedTitle; index: number }) {
  const [expanded, setExpanded] = useState(false);
  const stratInfo = STRATEGIES.find(s => s.name === item.strategy);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...springPresets.gentle, delay: index * 0.04 }}
      className="group relative rounded-xl border border-white/10 bg-card/60 p-4 hover:border-white/20 hover:bg-card/80 transition-all duration-200"
      style={{
        boxShadow: '0 4px 20px -4px rgba(0,0,0,0.4)',
      }}
    >
      {/* Strategy Badge */}
      <div className="flex items-center justify-between mb-2">
        <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-gradient-to-r ${stratInfo?.color ?? 'from-primary to-accent'} text-white font-medium`}>
          <span>{item.strategyIcon}</span>
          <span>{item.strategy}</span>
        </span>
        <span className="text-xs text-muted-foreground bg-white/5 px-2 py-0.5 rounded-full">
          {item.category}
        </span>
      </div>

      {/* Title */}
      <div className="flex items-start gap-2 mt-2">
        <p className="flex-1 text-sm font-medium text-foreground leading-relaxed">
          {item.title}
        </p>
        <CopyButton text={item.title} />
      </div>

      {/* Why button */}
      <button
        onClick={() => setExpanded(v => !v)}
        className="mt-2 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
      >
        {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        왜 이 제목이 효과적인가?
      </button>
      <AnimatePresence>
        {expanded && (
          <motion.p
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-2 text-xs text-muted-foreground bg-white/5 rounded-lg p-2 overflow-hidden"
          >
            {item.reason}
          </motion.p>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Strategy Toggle ───────────────────────────────────────────────────────
function StrategyToggle({
  strategy,
  selected,
  onToggle,
}: {
  strategy: Strategy;
  selected: boolean;
  onToggle: (id: string) => void;
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={() => onToggle(strategy.id)}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all duration-200 ${
        selected
          ? `bg-gradient-to-r ${strategy.color} border-transparent text-white shadow-md`
          : 'border-white/10 text-muted-foreground hover:border-white/20 hover:text-foreground bg-white/5'
      }`}
    >
      <span>{strategy.icon}</span>
      <span>{strategy.name}</span>
    </motion.button>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────
export default function Home() {
  const [input, setInput] = useState('');
  const [results, setResults] = useState<GeneratedTitle[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedStrategies, setSelectedStrategies] = useState<string[]>([]);
  const [generated, setGenerated] = useState(false);

  const toggleStrategy = (id: string) => {
    setSelectedStrategies(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  const handleGenerate = useCallback(() => {
    if (!input.trim()) return;
    setLoading(true);
    setGenerated(false);
    setTimeout(() => {
      const titles = generateTitles(input, selectedStrategies);
      setResults(titles);
      setLoading(false);
      setGenerated(true);
    }, 900);
  }, [input, selectedStrategies]);

  const handleSample = (sample: string) => {
    setInput(sample);
    setResults([]);
    setGenerated(false);
  };

  const handleRegenerate = () => {
    if (!input.trim()) return;
    setLoading(true);
    setGenerated(false);
    setTimeout(() => {
      const titles = generateTitles(input, selectedStrategies);
      setResults(titles);
      setLoading(false);
      setGenerated(true);
    }, 700);
  };

  const copyAll = () => {
    const all = results.map((r, i) => `${i + 1}. [${r.strategy}] ${r.title}`).join('\n');
    navigator.clipboard.writeText(all);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* ─ Header ─ */}
      <header className="border-b border-white/10 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Zap size={16} className="text-white" />
            </div>
            <span className="font-bold text-lg">RevTitle</span>
            <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full">beta</span>
          </div>
          <p className="text-xs text-muted-foreground hidden sm:block">
            역벤치마킹 유튜브 제목 생성기
          </p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-10">
        {/* ─ Hero ─ */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={springPresets.smooth}
          className="text-center mb-10"
        >
          <h1 className="text-3xl sm:text-5xl font-bold mb-3">
            <span className="bg-gradient-to-r from-primary via-accent to-pink-400 bg-clip-text text-transparent">
              역벤치마킹
            </span>{' '}
            제목 생성기
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base max-w-xl mx-auto">
            인기 영상 제목을 넣으면 <strong className="text-foreground">같은 카테고리, 완전히 다른 세부 주제</strong>의
            독창적 제목을 자동 생성합니다. 알고리즘이 좋아하는 유튜브 없는 제목!
          </p>
        </motion.div>

        {/* ─ Input Box ─ */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springPresets.gentle, delay: 0.1 }}
          className="rounded-2xl border border-white/15 bg-card/70 p-5 mb-6"
          style={{ boxShadow: '0 8px 40px -8px rgba(0,0,0,0.5)' }}
        >
          <label className="block text-sm font-medium mb-2 text-muted-foreground">
            📺 벤치마킹할 인기 유튜브 제목 입력
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleGenerate()}
              placeholder="예: 트럼프 관세 전쟁이 한국에 미치는 영향"
              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-all"
            />
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={handleGenerate}
              disabled={!input.trim() || loading}
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-primary to-accent text-white text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition-opacity flex items-center gap-2 whitespace-nowrap"
              style={{ boxShadow: '0 4px 16px -2px rgba(139,92,246,0.4)' }}
            >
              {loading ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
                >
                  <RefreshCw size={16} />
                </motion.div>
              ) : (
                <Sparkles size={16} />
              )}
              {loading ? '생성 중...' : '생성하기'}
            </motion.button>
          </div>

          {/* Sample Tags */}
          <div className="mt-3">
            <p className="text-xs text-muted-foreground mb-2">💡 예시 제목 클릭:</p>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_TITLES.map(s => (
                <button
                  key={s}
                  onClick={() => handleSample(s)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-all duration-150 ${
                    input === s
                      ? 'border-primary/60 bg-primary/15 text-primary'
                      : 'border-white/10 text-muted-foreground hover:border-white/20 hover:text-foreground bg-white/5'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* ─ Strategy Filter ─ */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springPresets.gentle, delay: 0.15 }}
          className="mb-8"
        >
          <div className="flex items-center gap-2 mb-3">
            <Filter size={14} className="text-muted-foreground" />
            <p className="text-xs text-muted-foreground">
              전략 필터 (선택 안 하면 전체 전략 사용)
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {STRATEGIES.map(s => (
              <StrategyToggle
                key={s.id}
                strategy={s}
                selected={selectedStrategies.includes(s.id)}
                onToggle={toggleStrategy}
              />
            ))}
          </div>
        </motion.div>

        {/* ─ Results ─ */}
        <AnimatePresence>
          {generated && results.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
            >
              {/* Result Header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">
                    🎯 생성된 제목
                  </span>
                  <span className="text-xs bg-primary/15 text-primary px-2 py-0.5 rounded-full font-medium">
                    {results.length}개
                  </span>
                </div>
                <div className="flex gap-2">
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={handleRegenerate}
                    className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-white/10 text-muted-foreground hover:text-foreground hover:border-white/20 bg-white/5 transition-all"
                  >
                    <RefreshCw size={12} />
                    다시 생성
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={copyAll}
                    className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-white/10 text-muted-foreground hover:text-foreground hover:border-white/20 bg-white/5 transition-all"
                  >
                    <Copy size={12} />
                    전체 복사
                  </motion.button>
                </div>
              </div>

              {/* Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {results.map((item, i) => (
                  <TitleCard key={item.id} item={item} index={i} />
                ))}
              </div>

              {/* Footer tip */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="mt-6 rounded-xl border border-white/10 bg-white/5 p-4 text-center"
              >
                <p className="text-xs text-muted-foreground">
                  💡 <strong className="text-foreground">팁:</strong> 각 제목의 ▾ 버튼을 눌러 알고리즘 효과성 이유를 확인하고,
                  복사 버튼으로 바로 사용하세요. 전략 필터로 원하는 각도만 선택 가능!
                </p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ─ Empty State ─ */}
        {!generated && !loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <div className="text-5xl mb-4">🎬</div>
            <p className="text-muted-foreground text-sm">
              인기 유튜브 제목을 입력하고 <strong className="text-foreground">생성하기</strong>를 눌러보세요
            </p>
            <p className="text-muted-foreground text-xs mt-2">
              8가지 전략으로 독창적인 역벤치마킹 제목이 생성됩니다
            </p>

            {/* Strategy preview cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-10 max-w-2xl mx-auto">
              {STRATEGIES.map((s, i) => (
                <motion.div
                  key={s.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.07, ...springPresets.gentle }}
                  className="rounded-xl border border-white/10 bg-card/50 p-3 text-center"
                >
                  <div className="text-2xl mb-1">{s.icon}</div>
                  <div className="text-xs font-medium text-foreground">{s.name}</div>
                  <div className="text-xs text-muted-foreground mt-0.5 leading-tight">{s.description}</div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Loading state */}
        {loading && (
          <div className="text-center py-16">
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ repeat: Infinity, duration: 1 }}
              className="text-4xl mb-4"
            >
              ✨
            </motion.div>
            <p className="text-muted-foreground text-sm">역벤치마킹 제목 분석 중...</p>
            <p className="text-muted-foreground text-xs mt-1">8가지 전략 적용 중</p>
          </div>
        )}
      </main>
    </div>
  );
}
