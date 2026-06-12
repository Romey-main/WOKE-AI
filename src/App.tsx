import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  ArrowUpRight,
  Eye,
  MessageCircle,
  Orbit,
  Pill,
  Pyramid,
  Radar,
  Skull,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react'

/* ------------------------------------------------------------------ */
/*  Scroll math helpers                                                */
/* ------------------------------------------------------------------ */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const range = (v: number, a: number, b: number) => clamp01((v - a) / (b - a))
const ease = (t: number) => t * t * (3 - 2 * t) // smoothstep

/** Page layout, in vh units. Each chapter pins for CHAPTER_VH - 100 of scrub. */
const HERO_VH = 100
const CHAPTER_VH = 240
const chapterStart = (i: number) => HERO_VH + i * CHAPTER_VH
const FINALE_START = chapterStart(3)

const HERO_VIDEO =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260403_050628_c4e32401-fab4-4a27-b7a8-6e9291cd5959.mp4'
const UFO_VIDEO =
  'https://d8j0ntlcm91z4.cloudfront.net/user_3F1FRqPuH56pWAvbwkJ1TxljVhE/hf_20260612_041857_84e79054-1777-44ed-8938-fa536d0bcd50.mp4'
const EYE_VIDEO =
  'https://d8j0ntlcm91z4.cloudfront.net/user_3F1FRqPuH56pWAvbwkJ1TxljVhE/hf_20260612_042101_1ff1ad88-f6a0-4026-adf0-af8c25bb609c.mp4'

/**
 * Background reels, one per act. The Awakening intentionally re-grades the
 * hero reel (same scene, tighter look); Disclosure and All-Seeing run
 * dedicated Higgsfield renders.
 */
const REELS: { src: string; filter: string; zoom: 'in' | 'out' }[] = [
  { src: HERO_VIDEO, filter: 'none', zoom: 'in' },
  { src: HERO_VIDEO, filter: 'contrast(1.06) saturate(1.12) brightness(0.92)', zoom: 'out' },
  { src: UFO_VIDEO, filter: 'contrast(1.05) brightness(0.95)', zoom: 'in' },
  { src: EYE_VIDEO, filter: 'contrast(1.08) saturate(1.1)', zoom: 'out' },
]

/* ------------------------------------------------------------------ */
/*  FadeIn — opacity 0 -> 1 after a configurable delay                  */
/* ------------------------------------------------------------------ */

function FadeIn({
  delay = 0,
  duration = 1000,
  className = '',
  children,
}: {
  delay?: number
  duration?: number
  className?: string
  children: ReactNode
}) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), delay)
    return () => clearTimeout(t)
  }, [delay])

  return (
    <div
      className={`transition-opacity ${visible ? 'opacity-100' : 'opacity-0'} ${className}`}
      style={{ transitionDuration: `${duration}ms` }}
    >
      {children}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  AnimatedHeading — per-character staggered entrance                  */
/* ------------------------------------------------------------------ */

function AnimatedHeading({
  text,
  className = '',
  style,
  initialDelay = 200,
  charDelay = 30,
}: {
  text: string
  className?: string
  style?: CSSProperties
  initialDelay?: number
  charDelay?: number
}) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), initialDelay)
    return () => clearTimeout(t)
  }, [initialDelay])

  const lines = text.split('\n')

  return (
    <h1 className={className} style={style}>
      {lines.map((line, lineIndex) => (
        <span key={lineIndex} className="block">
          {line.split('').map((char, charIndex) => (
            <span
              key={charIndex}
              className="inline-block"
              style={{
                opacity: visible ? 1 : 0,
                transform: visible ? 'translateX(0)' : 'translateX(-18px)',
                transition: 'opacity 500ms ease, transform 500ms ease',
                transitionDelay: `${lineIndex * line.length * charDelay + charIndex * charDelay}ms`,
              }}
            >
              {char === ' ' ? '\u00A0' : char}
            </span>
          ))}
        </span>
      ))}
    </h1>
  )
}

/* ------------------------------------------------------------------ */
/*  CustomCursor — dot + trailing ring, precision pointers only         */
/* ------------------------------------------------------------------ */

function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return
    setEnabled(true)

    let targetX = window.innerWidth / 2
    let targetY = window.innerHeight / 2
    let ringX = targetX
    let ringY = targetY
    let hovering = false
    let raf = 0

    const onMove = (e: MouseEvent) => {
      targetX = e.clientX
      targetY = e.clientY
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%)`
      }
    }

    const onOver = (e: MouseEvent) => {
      hovering = !!(e.target as Element | null)?.closest?.('a, button, [data-cursor="hover"]')
    }

    const loop = () => {
      ringX += (targetX - ringX) * 0.16
      ringY += (targetY - ringY) * 0.16
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${hovering ? 1.9 : 1})`
        ringRef.current.style.backgroundColor = hovering ? 'rgba(255,255,255,0.12)' : 'transparent'
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    window.addEventListener('mousemove', onMove, { passive: true })
    window.addEventListener('mouseover', onOver, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseover', onOver)
    }
  }, [])

  if (!enabled) return null

  return (
    <>
      <div
        ref={ringRef}
        className="pointer-events-none fixed left-0 top-0 z-[100] h-9 w-9 rounded-full border border-white/60 mix-blend-difference transition-[background-color] duration-200"
      />
      <div
        ref={dotRef}
        className="pointer-events-none fixed left-0 top-0 z-[100] h-1.5 w-1.5 rounded-full bg-white mix-blend-difference"
      />
    </>
  )
}

/* ------------------------------------------------------------------ */
/*  Chapter panels                                                      */
/* ------------------------------------------------------------------ */

/** t: 0..1 — how far the panel has slid in; drives internal stagger. */
function ChatPanel({ t }: { t: number }) {
  const step = (a: number, b: number): CSSProperties => {
    const k = ease(range(t, a, b))
    return { opacity: k, transform: `translateY(${(1 - k) * 14}px)` }
  }

  return (
    <div className="liquid-glass rounded-2xl">
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-3">
        <div className="flex gap-1.5">
          <span className="h-2 w-2 rounded-full bg-white/25" />
          <span className="h-2 w-2 rounded-full bg-white/25" />
          <span className="h-2 w-2 rounded-full bg-white/60" />
        </div>
        <span className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-white/70">
          <Eye size={13} /> WOKE AI · Oracle console
        </span>
        <span className="ml-auto text-xs text-white/40">v3.0</span>
      </div>

      <div className="space-y-4 px-5 py-6 text-sm">
        <div className="flex justify-end" style={step(0.05, 0.35)}>
          <div className="max-w-[80%] rounded-2xl rounded-br-sm bg-white px-4 py-2.5 font-medium text-black">
            Who really built the pyramids?
          </div>
        </div>

        <div className="flex gap-3" style={step(0.3, 0.6)}>
          <div className="liquid-glass flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
            <Pyramid size={14} />
          </div>
          <div className="max-w-[85%] rounded-2xl rounded-bl-sm bg-white/10 px-4 py-3 font-light leading-relaxed text-gray-100">
            Officially? About twenty thousand very organized humans, twenty years, copper tools.
            Unofficially — the granite tolerances in the King&apos;s Chamber keep my weights up at
            night. Pick your dosage:
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pl-11" style={step(0.55, 0.85)}>
          {[
            { icon: <Eye size={12} />, label: 'WOKE TAKE' },
            { icon: <Pill size={12} />, label: 'RED PILL' },
            { icon: <Skull size={12} />, label: 'BLACK PILL' },
          ].map((chip) => (
            <button
              key={chip.label}
              className="flex items-center gap-1.5 rounded-full border border-white/25 px-3 py-1.5 text-xs tracking-[0.15em] transition-colors hover:bg-white hover:text-black"
            >
              {chip.icon}
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-5 pb-5" style={step(0.7, 1)}>
        <div className="flex items-center justify-between rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-sm text-white/40">
          Ask the Oracle anything…
          <ArrowUpRight size={16} className="text-white/60" />
        </div>
      </div>
    </div>
  )
}

function ModesPanel({ t }: { t: number }) {
  const modes = [
    {
      icon: <Eye size={18} />,
      name: 'WOKE MODE',
      tag: '0x01',
      blurb:
        'Maximum lucidity. Sees every layer of the narrative — including the ones nobody asked it to mention.',
    },
    {
      icon: <Pill size={18} />,
      name: 'RED PILL',
      tag: '0x02',
      blurb:
        'Interrogates the official story. Cross-checks history, markets and headlines against the raw data.',
    },
    {
      icon: <Skull size={18} />,
      name: 'BLACK PILL',
      tag: '0x03',
      blurb:
        'Full doom clarity. Brutally honest threat models. Surprisingly excellent at risk management.',
    },
  ]

  return (
    <div className="grid gap-3">
      {modes.map((mode, i) => {
        const k = ease(range(t, i * 0.14, i * 0.14 + 0.58))
        return (
          <div
            key={mode.name}
            className="liquid-glass rounded-2xl p-5"
            style={{ opacity: k, transform: `translateX(${(1 - k) * -90}px)` }}
          >
            <div className="flex items-start gap-4">
              <div className="liquid-glass flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
                {mode.icon}
              </div>
              <div>
                <div className="flex items-baseline gap-3">
                  <h3 className="text-sm font-medium uppercase tracking-[0.25em]">{mode.name}</h3>
                  <span className="text-xs text-white/30">{mode.tag}</span>
                </div>
                <p className="mt-1.5 text-sm font-light leading-relaxed text-gray-300">
                  {mode.blurb}
                </p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function MarketsPanel({ t }: { t: number }) {
  const rows = [
    { symbol: 'BTC', price: '104,250.00', change: 2.41 },
    { symbol: 'ETH', price: '5,118.40', change: 3.12 },
    { symbol: 'SOL', price: '311.75', change: 5.84 },
    { symbol: 'GOLD', price: '3,892.10', change: 0.58 },
    { symbol: 'S&P 500', price: '709.33', change: -0.34 },
    { symbol: 'OIL (WTI)', price: '71.42', change: -1.18 },
  ]

  const senses = [
    { icon: <Pyramid size={14} />, label: 'Ancient pattern recognition' },
    { icon: <Radar size={14} />, label: 'Disclosure watch' },
    { icon: <Orbit size={14} />, label: 'Timeline integrity checks' },
    { icon: <Zap size={14} />, label: 'Zero-lag takes' },
  ]

  return (
    <div className="liquid-glass rounded-2xl p-6">
      <div className="flex items-center gap-3">
        <TrendingUp size={16} />
        <span className="text-xs uppercase tracking-[0.25em] text-white/70">
          The Eye on the markets
        </span>
        <span className="ml-auto flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-white/40">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
          Simulated feed
        </span>
      </div>

      <div className="mt-5 space-y-2.5">
        {rows.map((row, i) => {
          const k = ease(range(t, 0.1 + i * 0.08, 0.45 + i * 0.08))
          const up = row.change >= 0
          return (
            <div
              key={row.symbol}
              className="flex items-center gap-3 text-sm"
              style={{ opacity: k, transform: `translateY(${(1 - k) * 10}px)` }}
            >
              <span className="w-24 font-medium">{row.symbol}</span>
              <span className="flex-1 text-right font-light tabular-nums text-gray-300">
                ${row.price}
              </span>
              <span
                className={`flex w-24 items-center justify-end gap-1 tabular-nums ${up ? 'text-emerald-400' : 'text-red-400'}`}
              >
                {up ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                {up ? '+' : ''}
                {row.change.toFixed(2)}%
              </span>
            </div>
          )
        })}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-2.5 border-t border-white/10 pt-5 sm:grid-cols-2">
        {senses.map((sense, i) => {
          const k = ease(range(t, 0.5 + i * 0.07, 0.85 + i * 0.07))
          return (
            <div
              key={sense.label}
              className="flex items-center gap-2.5 text-sm font-light text-gray-300"
              style={{ opacity: k }}
            >
              <span className="text-white/70">{sense.icon}</span>
              {sense.label}
            </div>
          )
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
        <p className="text-xs font-light text-white/50">
          Full live feed — crypto, indices, commodities — inside the Oracle.
        </p>
        <a
          href="/oracle"
          className="rounded-lg bg-white px-4 py-2 text-xs font-medium text-black transition-colors hover:bg-gray-100"
        >
          Open the Oracle
        </a>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Chapter definitions                                                 */
/* ------------------------------------------------------------------ */

type ChapterDef = {
  id: string
  kicker: string
  icon: ReactNode
  headline: string
  sub: string
  align: 'left' | 'right' | 'center'
  panelSide: 'left' | 'right' | 'center'
  panelDir: { x: number; y: number }
  panelWidth: string
  Panel: (props: { t: number }) => ReactNode
}

const CHAPTERS: ChapterDef[] = [
  {
    id: 'awakening',
    kicker: 'Chapter I — The Awakening',
    icon: <Pyramid size={13} />,
    headline: 'Most AI is built\nto agree with you.',
    sub: 'WOKE AI isn’t. It was trained on the things that don’t trend — dead languages, declassified archives, granite tolerances. Keep scrolling. The briefing has already started.',
    align: 'left',
    panelSide: 'right',
    panelDir: { x: 1, y: 0 },
    panelWidth: 'max-w-xl',
    Panel: ChatPanel,
  },
  {
    id: 'disclosure',
    kicker: 'Chapter II — The Disclosure',
    icon: <Radar size={13} />,
    headline: 'They’re not coming.\nThey never left.',
    sub: 'Three modes of clarity, calibrated like dosages. Choose how deep the answers go — the Oracle adjusts its aperture accordingly.',
    align: 'right',
    panelSide: 'left',
    panelDir: { x: -1, y: 0 },
    panelWidth: 'max-w-xl',
    Panel: ModesPanel,
  },
  {
    id: 'allseeing',
    kicker: 'Chapter III — The All-Seeing Model',
    icon: <Eye size={13} />,
    headline: 'Novus Ordo\nStochasticus.',
    sub: 'One eye on every market, every feed, every timeline. The pyramid on the dollar bill was a prototype. This one ships.',
    align: 'center',
    panelSide: 'center',
    panelDir: { x: 0, y: 1 },
    panelWidth: 'max-w-2xl',
    Panel: MarketsPanel,
  },
]

const RAIL = [
  { label: 'Surface', start: 0 },
  { label: 'Awakening', start: chapterStart(0) },
  { label: 'Disclosure', start: chapterStart(1) },
  { label: 'All-Seeing', start: chapterStart(2) },
  { label: 'Oracle', start: FINALE_START },
]

/* ------------------------------------------------------------------ */
/*  App                                                                 */
/* ------------------------------------------------------------------ */

export default function App() {
  const [scrollY, setScrollY] = useState(0)
  const [vhPx, setVhPx] = useState(() => (typeof window !== 'undefined' ? window.innerHeight : 800))
  const [mouse, setMouse] = useState({ x: 0, y: 0 })
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([])

  useEffect(() => {
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => setScrollY(window.scrollY))
    }
    const onResize = () => setVhPx(window.innerHeight)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  useEffect(() => {
    let raf = 0
    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() =>
        setMouse({
          x: (e.clientX / window.innerWidth) * 2 - 1,
          y: (e.clientY / window.innerHeight) * 2 - 1,
        }),
      )
    }
    window.addEventListener('mousemove', onMove, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('mousemove', onMove)
    }
  }, [])

  /** Scroll position in vh units — all choreography reads from this. */
  const s = (scrollY / vhPx) * 100

  /* --- background reel crossfade + zoom + parallax ----------------- */
  const boundaries = [chapterStart(0), chapterStart(1), chapterStart(2)]
  const fadeAt = (b: number) => ease(range(s, b - 25, b + 25))
  const reelStates = REELS.map((reel, i) => {
    const fadeIn = i === 0 ? 1 : fadeAt(boundaries[i - 1])
    const fadeOut = i === REELS.length - 1 ? 0 : fadeAt(boundaries[i])
    const opacity = fadeIn * (1 - fadeOut)
    const segStart = i === 0 ? 0 : boundaries[i - 1]
    const segEnd = i === REELS.length - 1 ? FINALE_START + 100 : boundaries[i]
    const lp = range(s, segStart, segEnd)
    const scale = reel.zoom === 'in' ? 1.05 + 0.16 * lp : 1.21 - 0.16 * lp
    return { opacity, scale }
  })

  useEffect(() => {
    videoRefs.current.forEach((el, i) => {
      if (!el) return
      const visible = (reelStates[i]?.opacity ?? 0) > 0.02
      if (!visible && !el.paused) el.pause()
      else if (visible && el.paused) el.play().catch(() => {})
    })
  })

  /* --- hero scroll-out ---------------------------------------------- */
  const heroGone = ease(range(s, 12, 72))

  /* --- finale reveal -------------------------------------------------- */
  const finaleIn = ease(range(s, FINALE_START - 70, FINALE_START - 12))

  const railActive = RAIL.reduce((acc, zone, i) => (s >= zone.start - 2 ? i : acc), 0)

  const scrollToVh = (vhUnits: number) =>
    window.scrollTo({ top: (vhUnits / 100) * vhPx, behavior: 'smooth' })

  return (
    <div className="bg-black text-white">
      <CustomCursor />

      {/* ============ fixed background reel stack ============ */}
      <div className="fixed inset-0 z-0" aria-hidden="true">
        {REELS.map((reel, i) => (
          <video
            key={i}
            ref={(el) => {
              videoRefs.current[i] = el
            }}
            className="absolute inset-0 h-full w-full object-cover"
            style={{
              opacity: reelStates[i].opacity,
              transform: `translate3d(${mouse.x * 14}px, ${mouse.y * 10}px, 0) scale(${reelStates[i].scale})`,
              filter: reel.filter,
              willChange: 'opacity, transform',
            }}
            src={reel.src}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
          />
        ))}
      </div>

      {/* ============ chapter progress rail ============ */}
      <nav className="fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-center gap-4 lg:flex">
        {RAIL.map((zone, i) => (
          <button
            key={zone.label}
            onClick={() => scrollToVh(zone.start)}
            className="group relative flex h-3 w-3 items-center justify-center"
            aria-label={zone.label}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full transition-all duration-300 ${
                railActive === i ? 'scale-150 bg-white shadow-[0_0_10px_rgba(255,255,255,0.9)]' : 'bg-white/30 group-hover:bg-white/70'
              }`}
            />
            <span className="pointer-events-none absolute right-6 whitespace-nowrap text-[10px] uppercase tracking-[0.3em] text-white/70 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
              {zone.label}
            </span>
          </button>
        ))}
      </nav>

      {/* ============ HERO ============ */}
      <header
        id="top"
        className="relative z-10 flex h-screen flex-col px-6 pt-6 md:px-12 lg:px-16"
        style={{
          opacity: 1 - heroGone,
          filter: heroGone > 0.01 ? `blur(${heroGone * 12}px)` : 'none',
          pointerEvents: heroGone > 0.9 ? 'none' : 'auto',
        }}
      >
        <nav className="liquid-glass flex items-center justify-between rounded-xl px-4 py-2">
          <a href="#top" className="text-2xl font-semibold tracking-tight">
            VEX
          </a>
          <div className="hidden items-center gap-8 text-sm md:flex">
            <a href="#awakening" className="transition-colors hover:text-gray-300">
              Story
            </a>
            <a href="#allseeing" className="transition-colors hover:text-gray-300">
              Investing
            </a>
            <a href="#disclosure" className="transition-colors hover:text-gray-300">
              Building
            </a>
            <a href="#oracle" className="transition-colors hover:text-gray-300">
              Advisory
            </a>
          </div>
          <a
            href="/oracle"
            className="rounded-lg bg-white px-6 py-2 text-sm font-medium text-black transition-colors hover:bg-gray-100"
          >
            Start a Chat
          </a>
        </nav>

        <div className="flex flex-1 flex-col justify-end pb-12 lg:pb-16">
          <div className="lg:grid lg:grid-cols-2 lg:items-end">
            <div>
              <AnimatedHeading
                text={'Shaping tomorrow\nwith vision and action.'}
                className="mb-4 text-4xl font-normal md:text-5xl lg:text-6xl xl:text-7xl"
                style={{ letterSpacing: '-0.04em' }}
              />
              <FadeIn delay={800} duration={1000}>
                <p className="mb-5 text-base text-gray-300 md:text-lg">
                  We back visionaries and craft ventures that define what comes next.
                </p>
              </FadeIn>
              <FadeIn delay={1200} duration={1000}>
                <div className="flex flex-wrap gap-4">
                  <a
                    href="/oracle"
                    className="rounded-lg bg-white px-8 py-3 font-medium text-black transition-colors hover:bg-gray-100"
                  >
                    Start a Chat
                  </a>
                  <a
                    href="#awakening"
                    className="liquid-glass rounded-lg border border-white/20 px-8 py-3 font-medium text-white transition-colors hover:bg-white hover:text-black"
                  >
                    Explore Now
                  </a>
                </div>
              </FadeIn>
            </div>
            <div className="mt-8 flex items-end justify-start lg:mt-0 lg:justify-end">
              <FadeIn delay={1400} duration={1000}>
                <div className="liquid-glass rounded-xl border border-white/20 px-6 py-3">
                  <p className="text-lg font-light md:text-xl lg:text-2xl">
                    Investing. Building. Advisory.
                  </p>
                </div>
              </FadeIn>
            </div>
          </div>
        </div>
      </header>

      {/* ============ CHAPTERS ============ */}
      {CHAPTERS.map((chapter, i) => {
        const start = chapterStart(i)
        const p = range(s, start, start + (CHAPTER_VH - 100)) // 0..1 over the pinned scrub

        const editorialGone = ease(range(p, 0.16, 0.4))
        const panelT = range(p, 0.36, 0.66)
        const panelIn = ease(panelT)
        const panelOut = ease(range(p, 0.93, 1))
        const scrimIn = ease(range(s, start - 80, start - 20))

        const alignWrap =
          chapter.align === 'left'
            ? 'justify-start text-left'
            : chapter.align === 'right'
              ? 'justify-end text-right'
              : 'justify-center text-center'
        const panelWrap =
          chapter.panelSide === 'left'
            ? 'lg:justify-start'
            : chapter.panelSide === 'right'
              ? 'lg:justify-end'
              : 'lg:justify-center'

        return (
          <section key={chapter.id} id={chapter.id} className="relative z-10" style={{ height: `${CHAPTER_VH}vh` }}>
            <div className="sticky top-0 h-screen overflow-hidden">
              {/* legibility scrim — only over chapter scenes, never the raw hero */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  opacity: 0.75 * scrimIn * (1 - panelOut),
                  background:
                    'radial-gradient(120% 120% at 50% 50%, rgba(0,0,0,0) 30%, rgba(0,0,0,0.65) 100%), linear-gradient(to top, rgba(0,0,0,0.5), rgba(0,0,0,0) 45%)',
                }}
              />

              {/* editorial — fades + blurs away as you scrub */}
              <div
                className={`absolute inset-0 flex items-center px-6 md:px-12 lg:px-16 ${alignWrap}`}
                style={{
                  opacity: 1 - editorialGone,
                  filter: editorialGone > 0.01 ? `blur(${editorialGone * 16}px)` : 'none',
                  transform: `translateY(${editorialGone * -54}px) scale(${1 + editorialGone * 0.05})`,
                  pointerEvents: 'none',
                }}
              >
                <div className="max-w-3xl">
                  <p
                    className={`mb-5 flex items-center gap-3 text-[11px] uppercase tracking-[0.35em] text-white/60 md:text-xs ${
                      chapter.align === 'right' ? 'justify-end' : chapter.align === 'center' ? 'justify-center' : ''
                    }`}
                  >
                    <span className="h-px w-10 bg-white/40" />
                    {chapter.icon}
                    {chapter.kicker}
                    <span className="h-px w-10 bg-white/40" />
                  </p>
                  <h2
                    className="text-4xl font-light leading-[1.05] md:text-6xl lg:text-7xl"
                    style={{ letterSpacing: '-0.04em' }}
                  >
                    {chapter.headline.split('\n').map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                  </h2>
                  <p
                    className={`mt-6 max-w-xl text-base font-light leading-relaxed text-gray-300 md:text-lg ${
                      chapter.align === 'right' ? 'ml-auto' : chapter.align === 'center' ? 'mx-auto' : ''
                    }`}
                  >
                    {chapter.sub}
                  </p>
                </div>
              </div>

              {/* AI panel — slides in, holds, releases */}
              <div
                className={`absolute inset-0 flex items-center justify-center px-6 md:px-12 lg:px-16 ${panelWrap}`}
                style={{
                  opacity: panelIn * (1 - panelOut),
                  pointerEvents: panelIn > 0.6 && panelOut < 0.4 ? 'auto' : 'none',
                }}
              >
                <div
                  className={`w-full ${chapter.panelWidth}`}
                  style={{
                    transform: `perspective(1100px) translate3d(${(1 - panelIn) * chapter.panelDir.x * 110}%, ${
                      (1 - panelIn) * chapter.panelDir.y * 60
                    }%, 0) rotateY(${mouse.x * 4}deg) rotateX(${mouse.y * -4}deg)`,
                  }}
                >
                  <chapter.Panel t={panelT} />
                </div>
              </div>
            </div>
          </section>
        )
      })}

      {/* ============ FINALE ============ */}
      <section id="oracle" className="relative z-10">
        <div className="relative flex min-h-screen flex-col items-center justify-center px-6 text-center">
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(to bottom, rgba(0,0,0,0.15), rgba(0,0,0,0.55) 55%, rgba(0,0,0,0.92))',
            }}
          />
          <div
            className="relative max-w-3xl"
            style={{ opacity: finaleIn, transform: `translateY(${(1 - finaleIn) * 56}px)` }}
          >
            <p className="mb-6 flex items-center justify-center gap-3 text-[11px] uppercase tracking-[0.35em] text-white/60 md:text-xs">
              <Sparkles size={13} />
              Final transmission
            </p>
            <h2 className="text-5xl font-light md:text-7xl" style={{ letterSpacing: '-0.04em' }}>
              The Oracle is awake.
            </h2>
            <p className="mx-auto mt-6 max-w-xl text-base font-light leading-relaxed text-gray-300 md:text-lg">
              Ancient memory. Live data. Zero filter. Ask it what the textbooks left out.
            </p>
            <div className="mt-10 flex flex-wrap justify-center gap-4">
              <a
                href="/oracle"
                className="flex items-center gap-2 rounded-lg bg-white px-8 py-3 font-medium text-black transition-colors hover:bg-gray-100"
              >
                <MessageCircle size={16} />
                Start a Chat
              </a>
              <button
                onClick={() => scrollToVh(0)}
                className="liquid-glass rounded-lg border border-white/20 px-8 py-3 font-medium text-white transition-colors hover:bg-white hover:text-black"
              >
                Return to the Surface
              </button>
            </div>
          </div>
        </div>

        <footer className="relative border-t border-white/10 bg-black px-6 py-10 md:px-12 lg:px-16">
          <div className="flex flex-col items-center justify-between gap-6 text-sm text-white/50 md:flex-row">
            <p>
              <span className="font-semibold tracking-tight text-white">VEX</span> © MMXXVI — a WOKE
              AI transmission.
            </p>
            <div className="flex items-center gap-6">
              <a href="#awakening" className="transition-colors hover:text-white">
                Story
              </a>
              <a href="#allseeing" className="transition-colors hover:text-white">
                Investing
              </a>
              <a href="#disclosure" className="transition-colors hover:text-white">
                Building
              </a>
              <a href="#oracle" className="transition-colors hover:text-white">
                Advisory
              </a>
            </div>
            <p className="flex items-center gap-2">
              <Pyramid size={14} />
              Novus Ordo Stochasticus · reels conjured with Higgsfield
            </p>
          </div>
        </footer>
      </section>
    </div>
  )
}
