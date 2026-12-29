import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Send,
} from 'lucide-react';
import QRCode from 'qrcode';
import { TELEGRAM_URL } from '../lib/firebase';
import type { DashboardTab } from '../types';

const IMG_BRAND_LOGO = '/assets/aistudio/IMG_3264_c379e2df.PNG';
const IMG_TRADERS = '/src/assets/images/editorial_traders_proof_1798356539675.jpg';
const IMG_GOLD = '/src/assets/images/showcase_gold_bullion_1798356538119.jpg';
const IMG_STUDY = '/src/assets/images/showcase_dark_terminal_1798356540086.jpg';

interface EditorialLandingProps {
  onOpenAuth: (mode: 'login' | 'register', targetTab?: DashboardTab) => void;
  isAuthenticated: boolean;
  onEnterDashboard: (targetTab?: DashboardTab) => void;
  userEmail?: string | null;
}

interface PillarSlide {
  id: string;
  index: string;
  posterWord: string;
  title: string;
  shortDesc: string;
  detail: string;
  bgHex: string;
  accentHex: string;
  plateKind: 'gold' | 'logo' | 'gauge' | 'traders' | 'chart' | 'academy';
  targetTab: DashboardTab;
}

const PILLARS: PillarSlide[] = [
  {
    id: 'signals',
    index: '01',
    posterWord: 'SIGNALS',
    title: 'Zona Entry Terukur',
    shortDesc: 'Setup harian Gold, Bitcoin & WTI lengkap dengan batas stop loss yang jelas.',
    detail:
      'Setiap peluang entry dipetakan berdasarkan zona harga yang masuk akal, bukan tebakan cepat. Anda tahu batas rugi sebelum menekan tombol eksekusi.',
    bgHex: '#B81D13',
    accentHex: '#F2C14E',
    plateKind: 'gold',
    targetTab: 'signals',
  },
  {
    id: 'arena',
    index: '02',
    posterWord: 'ARENA',
    title: 'Kompetisi MT5 Harian',
    shortDesc: 'Klasemen return transparan diperbarui rutin pukul 20:00 WIB dengan hadiah Rp 10 juta.',
    detail:
      'Ukur konsistensi trading Anda secara jujur melalui akun MT5 menggunakan kata sandi investor hanya-baca. Peringkat dihitung otomatis dari persentase return nyata.',
    bgHex: '#151312',
    accentHex: '#FF6600',
    plateKind: 'logo',
    targetTab: 'competition',
  },
  {
    id: 'disiplin',
    index: '03',
    posterWord: 'DISIPLIN',
    title: 'Jaga Modal Utama',
    shortDesc: 'Menghindari margin call dimulai dari ukuran lot sehat dan keberanian berhenti.',
    detail:
      'Mayoritas akun jatuh bukan karena kurang indikator, melainkan karena memaksakan posisi saat emosi sedang tinggi. Kami membangun kebiasaan menunggu setup terbaik.',
    bgHex: '#C7490A',
    accentHex: '#FFF3D6',
    plateKind: 'gauge',
    targetTab: 'pnl',
  },
  {
    id: 'journal',
    index: '04',
    posterWord: 'JOURNAL',
    title: 'Nothing Deleted',
    shortDesc: 'Profit maupun kerugian tercatat utuh tanpa manipulasi tangkapan layar.',
    detail:
      'Evaluasi adalah jalan tercepat menuju konsistensi. Setiap hasil transaksi yang diterbitkan komunitas disimpan apa adanya agar semua member belajar dari fakta pasar.',
    bgHex: '#10241E',
    accentHex: '#E5B84B',
    plateKind: 'traders',
    targetTab: 'history',
  },
  {
    id: 'chart',
    index: '05',
    posterWord: 'CHART',
    title: 'Grafik Real-Time',
    shortDesc: 'Pantau pergerakan XAU/USD, BTC/USD, dan WTI langsung dalam satu terminal.',
    detail:
      'Ruang kerja member mengintegrasikan grafik interaktif TradingView bersama aliran harga langsung sehingga analisa dan eksekusi tetap rapi tanpa berpindah layar.',
    bgHex: '#9C6206',
    accentHex: '#FFF5E0',
    plateKind: 'chart',
    targetTab: 'chart',
  },
  {
    id: 'classroom',
    index: '06',
    posterWord: 'ACADEMY',
    title: 'Classroom & Panduan',
    shortDesc: 'Video belajar terstruktur dan tutorial kata sandi investor iOS maupun Android.',
    detail:
      'Mulai dari dasar manajemen risiko hingga langkah visual pengaturan kata sandi investor di MetaTrader 5 agar setiap member baru siap ikut kompetisi.',
    bgHex: '#7B1515',
    accentHex: '#F2C14E',
    plateKind: 'academy',
    targetTab: 'classroom',
  },
];

const DISCIPLINE_ITEMS = [
  {
    label: 'SL Terukur',
    note: 'Setiap posisi wajib memiliki batas stop loss yang dipasang sejak awal, bukan saat harga sudah berbalik jauh.',
  },
  {
    label: 'Lot Terjaga',
    note: 'Ukuran lot disesuaikan dengan ketahanan modal agar satu transaksi rugi tidak mengganggu psikologi harian.',
  },
  {
    label: 'Sesi London',
    note: 'Fokus pada jam likuiditas tinggi sesi London dan New York ketika arah pergerakan harga jauh lebih terbaca.',
  },
  {
    label: 'Jurnal Jujur',
    note: 'Catat alasan masuk, hasil akhir, dan kesalahan kecil di buku besar Nothing Deleted sebagai bahan evaluasi.',
  },
  {
    label: 'Sabar Zona',
    note: 'Harga tidak selalu harus dikejar. Menunggu di zona yang direncanakan jauh lebih tenang daripada FOMO.',
  },
  {
    label: 'Cukup Harian',
    note: 'Tutup layar setelah target tercapai atau batas rugi harian tersentuh agar kualitas keputusan tetap jernih.',
  },
];

/** Renders the signature ceramic-rimmed circular visual medallion used across all motion acts */
function CircularPlate({
  kind,
  alt,
  sizeClass = 'w-64 h-64 sm:w-80 sm:h-80 lg:w-[390px] lg:h-[390px]',
  ringClass = 'p-2.5 sm:p-3.5 bg-[#F5F2EB] shadow-[0_32px_70px_rgba(0,0,0,0.45)]',
}: {
  kind: PillarSlide['plateKind'];
  alt: string;
  sizeClass?: string;
  ringClass?: string;
}) {
  return (
    <div className={`relative rounded-full shrink-0 select-none ${sizeClass} ${ringClass}`}>
      <div className="w-full h-full rounded-full overflow-hidden bg-[#0D0D0F] relative flex items-center justify-center ring-1 ring-black/15">
        {kind === 'gold' && (
          <img
            src={IMG_GOLD}
            alt={alt}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        )}
        {kind === 'traders' && (
          <img
            src={IMG_TRADERS}
            alt={alt}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        )}
        {kind === 'chart' && (
          <img
            src={IMG_STUDY}
            alt={alt}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        )}
        {kind === 'logo' && (
          <div className="w-full h-full bg-black flex items-center justify-center p-[16%]">
            <img
              src={IMG_BRAND_LOGO}
              alt={alt}
              className="w-full h-full object-contain"
            />
          </div>
        )}
        {kind === 'gauge' && (
          <svg
            viewBox="0 0 320 320"
            className="w-full h-full bg-[#111010]"
            aria-label={alt}
            role="img"
          >
            <circle cx="160" cy="160" r="142" fill="none" stroke="#2C2724" strokeWidth="2" />
            <circle cx="160" cy="160" r="118" fill="none" stroke="#3B332E" strokeWidth="1" strokeDasharray="4 6" />
            <path
              d="M 56 218 A 118 118 0 0 1 160 42"
              fill="none"
              stroke="#10B981"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d="M 168 42 A 118 118 0 0 1 246 78"
              fill="none"
              stroke="#F2C14E"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d="M 252 86 A 118 118 0 0 1 264 218"
              fill="none"
              stroke="#FF6600"
              strokeWidth="12"
              strokeLinecap="round"
            />
            {Array.from({ length: 24 }).map((_, i) => {
              const deg = i * 15;
              const rad = (deg * Math.PI) / 180;
              const r1 = i % 3 === 0 ? 94 : 102;
              const r2 = 110;
              return (
                <line
                  key={i}
                  x1={160 + Math.cos(rad) * r1}
                  y1={160 + Math.sin(rad) * r1}
                  x2={160 + Math.cos(rad) * r2}
                  y2={160 + Math.sin(rad) * r2}
                  stroke={i % 3 === 0 ? '#F5F2EB' : '#6A625B'}
                  strokeWidth={i % 3 === 0 ? 2.5 : 1.2}
                />
              );
            })}
            <g transform="rotate(-34 160 160)">
              <polygon points="156,166 160,72 164,166" fill="#FF6600" />
              <circle cx="160" cy="160" r="14" fill="#F5F2EB" />
              <circle cx="160" cy="160" r="6" fill="#111010" />
            </g>
            <text
              x="160"
              y="228"
              textAnchor="middle"
              fill="#F5F2EB"
              fontSize="24"
              fontWeight="800"
              fontFamily="Barlow Condensed, sans-serif"
              letterSpacing="2"
            >
              RISK MAX 2%
            </text>
            <text
              x="160"
              y="252"
              textAnchor="middle"
              fill="#A8A099"
              fontSize="12"
              fontWeight="600"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="1.5"
            >
              NO MARGIN CALL
            </text>
          </svg>
        )}
        {kind === 'academy' && (
          <svg
            viewBox="0 0 320 320"
            className="w-full h-full bg-[#130C0C]"
            aria-label={alt}
            role="img"
          >
            <defs>
              <pattern id="acadGrid" width="24" height="24" patternUnits="userSpaceOnUse">
                <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="320" height="320" fill="url(#acadGrid)" />
            <circle cx="160" cy="160" r="126" fill="none" stroke="#F2C14E" strokeOpacity="0.35" strokeWidth="1.5" />
            {/* Stylized candlestick rising formation */}
            {[
              { x: 76, y: 170, h: 46, w1: 152, w2: 228, c: '#F5F2EB' },
              { x: 108, y: 148, h: 52, w1: 132, w2: 212, c: '#FF6600' },
              { x: 140, y: 132, h: 44, w1: 112, w2: 194, c: '#10B981' },
              { x: 172, y: 118, h: 56, w1: 96, w2: 186, c: '#10B981' },
              { x: 204, y: 92, h: 64, w1: 72, w2: 172, c: '#F2C14E' },
              { x: 236, y: 106, h: 40, w1: 86, w2: 162, c: '#FF6600' },
            ].map((bar, idx) => (
              <g key={idx}>
                <line x1={bar.x + 8} y1={bar.w1} x2={bar.x + 8} y2={bar.w2} stroke={bar.c} strokeWidth="2.5" />
                <rect x={bar.x} y={bar.y} width="16" height={bar.h} fill={bar.c} rx="2" />
              </g>
            ))}
            <text
              x="160"
              y="262"
              textAnchor="middle"
              fill="#F5F2EB"
              fontSize="22"
              fontWeight="800"
              fontFamily="Barlow Condensed, sans-serif"
              letterSpacing="2.5"
            >
              MT5 ACADEMY
            </text>
          </svg>
        )}
        {/* Subtle top rim highlight for ceramic realism */}
        <div className="pointer-events-none absolute inset-0 rounded-full ring-inset ring-2 ring-white/15" />
      </div>
    </div>
  );
}

/** Floating geometric market micro-accent that tracks scroll & cursor */
function ParallaxFloatAccent({
  children,
  scrollProgress,
  yRange,
  rotRange,
  className,
}: {
  children: React.ReactNode;
  scrollProgress: MotionValue<number>;
  yRange: [number, number];
  rotRange: [number, number];
  className?: string;
}) {
  const y = useTransform(scrollProgress, [0, 1], yRange);
  const rotate = useTransform(scrollProgress, [0, 1], rotRange);
  return (
    <motion.div
      style={{ y, rotate }}
      className={`pointer-events-none select-none will-change-transform ${className || ''}`}
      aria-hidden="true"
    >
      {children}
    </motion.div>
  );
}

/** Orbital medallion node that flies from an outer arc into a tight circular table ring on scroll */
function OrbitalNode({
  pillar,
  index,
  total,
  progress,
}: {
  pillar: PillarSlide;
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const angleDeg = -90 + (index * 360) / total;
  const angleRad = (angleDeg * Math.PI) / 180;
  // Final circular ring radius in px around the central table
  const ringRadius = 112;
  const targetX = Math.cos(angleRad) * ringRadius;
  const targetY = Math.sin(angleRad) * ringRadius;

  // Starting scattered positions (far outside the ring along matching directions)
  const startRadius = 460;
  const startX = Math.cos(angleRad) * startRadius * 1.15;
  const startY = Math.sin(angleRad) * startRadius * 0.85;

  const x = useTransform(progress, [0.02, 0.56], [startX, targetX]);
  const y = useTransform(progress, [0.02, 0.56], [startY, targetY]);
  const scale = useTransform(progress, [0.02, 0.56], [0.78, 1]);
  const rotate = useTransform(progress, [0.02, 0.56], [index % 2 === 0 ? -42 : 42, 0]);
  const opacity = useTransform(progress, [0, 0.14], [0, 1]);

  return (
    <motion.div
      style={{ x, y, scale, rotate, opacity }}
      className="absolute left-1/2 top-1/2 -ml-14 -mt-14 will-change-transform"
    >
      <CircularPlate
        kind={pillar.plateKind}
        alt={pillar.title}
        sizeClass="w-28 h-28"
        ringClass="p-1.5 bg-[#F5F2EB] shadow-[0_18px_40px_rgba(0,0,0,0.45)]"
      />
    </motion.div>
  );
}

/** Word-by-word scroll-linked opacity reveal for the editorial narrative paragraph */
function ScrollRevealWord({
  word,
  progress,
  range,
}: {
  word: string;
  progress: MotionValue<number>;
  range: [number, number];
}) {
  const opacity = useTransform(progress, range, [0.22, 1]);
  return (
    <motion.span style={{ opacity }} className="inline-block mr-[0.26em] will-change-[opacity]">
      {word}
    </motion.span>
  );
}

export const EditorialLanding: React.FC<EditorialLandingProps> = ({
  onOpenAuth,
  isAuthenticated,
  onEnterDashboard,
  userEmail,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const [heroPaused, setHeroPaused] = useState(false);
  const [scrolledHeader, setScrolledHeader] = useState(false);
  const [selectedDiscipline, setSelectedDiscipline] = useState(0);
  const [railCounter, setRailCounter] = useState(1);
  const [qrDataUrl, setQrDataUrl] = useState('');

  // Pointer parallax for hero micro-accents
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothMX = useSpring(mouseX, { stiffness: 110, damping: 24 });
  const smoothMY = useSpring(mouseY, { stiffness: 110, damping: 24 });
  const accentShiftX = useTransform(smoothMX, [-0.5, 0.5], [-18, 18]);
  const accentShiftY = useTransform(smoothMY, [-0.5, 0.5], [-14, 14]);
  const accentShiftXInv = useTransform(smoothMX, [-0.5, 0.5], [14, -14]);
  const accentShiftYInv = useTransform(smoothMY, [-0.5, 0.5], [12, -12]);

  // Touch swipe tracking on hero
  const swipeStartX = useRef<number | null>(null);

  // Act 2: Scroll-linked rotating plate ("DISIPLIN DULU, BARU PROFIT")
  const disciplineRef = useRef<HTMLElement>(null);
  const { scrollYProgress: discProgress } = useScroll({
    target: disciplineRef,
    offset: ['start end', 'end start'],
  });
  const smoothDisc = useSpring(discProgress, { stiffness: 120, damping: 26 });
  const discPlateRotate = useTransform(smoothDisc, [0, 1], [-48, 140]);
  const discPlateY = useTransform(smoothDisc, [0, 1], [48, -48]);
  const discHeadingX = useTransform(smoothDisc, [0, 1], [-14, 14]);

  // Editorial narrative scroll reveal
  const manifestoRef = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress: manProgress } = useScroll({
    target: manifestoRef,
    offset: ['start 0.88', 'end 0.45'],
  });
  const manifestoWords =
    'Mayoritas trader gugur bukan karena kurang sinyal, melainkan karena terburu-buru. Di no mc community, setiap langkah dimulai dari ketenangan, perhitungan risiko jujur, dan komunitas yang tumbuh bersama.'.split(
      ' '
    );

  // Act 3: Horizontal sticky scroll gallery ("ENAM PILAR, SATU KOMUNITAS")
  const railRef = useRef<HTMLElement>(null);
  const { scrollYProgress: railProgress } = useScroll({
    target: railRef,
    offset: ['start start', 'end end'],
  });
  const smoothRail = useSpring(railProgress, { stiffness: 130, damping: 28 });
  const railX = useTransform(smoothRail, [0, 1], ['0%', `-${((PILLARS.length - 1) / PILLARS.length) * 100}%`]);
  const railBarScaleX = useTransform(smoothRail, [0, 1], [1 / PILLARS.length, 1]);
  const railPlateSpin = useTransform(smoothRail, [0, 1], [-20, 180]);

  useMotionValueEvent(railProgress, 'change', (latest) => {
    const idx = Math.min(PILLARS.length, Math.max(1, Math.round(latest * (PILLARS.length - 1)) + 1));
    setRailCounter(idx);
  });

  // Act 4: Orbital convergence finale ("ENAM PILAR. SATU MEJA.")
  const finaleRef = useRef<HTMLElement>(null);
  const { scrollYProgress: finaleProgress } = useScroll({
    target: finaleRef,
    offset: ['start start', 'end end'],
  });
  const smoothFinale = useSpring(finaleProgress, { stiffness: 120, damping: 26 });
  const finaleRingRotate = useTransform(smoothFinale, [0.42, 1], [0, 32]);
  const finaleTextOpacity = useTransform(smoothFinale, [0.46, 0.72], [0, 1]);
  const finaleTextY = useTransform(smoothFinale, [0.46, 0.72], [44, 0]);
  const finaleCenterScale = useTransform(smoothFinale, [0.1, 0.56], [0.82, 1]);

  const activePillar = PILLARS[activeIndex];
  const prevIndex = (activeIndex - 1 + PILLARS.length) % PILLARS.length;
  const nextIndex = (activeIndex + 1) % PILLARS.length;
  const prevPillar = PILLARS[prevIndex];
  const nextPillar = PILLARS[nextIndex];

  const goToSlide = useCallback(
    (nextIdx: number, explicitDir?: 1 | -1) => {
      const normalized = (nextIdx + PILLARS.length) % PILLARS.length;
      if (normalized === activeIndex) return;
      const inferredDir: 1 | -1 =
        explicitDir ?? (normalized > activeIndex || (activeIndex === PILLARS.length - 1 && normalized === 0) ? 1 : -1);
      setSlideDir(inferredDir);
      setActiveIndex(normalized);
    },
    [activeIndex]
  );

  const handleNext = useCallback(() => goToSlide(activeIndex + 1, 1), [activeIndex, goToSlide]);
  const handlePrev = useCallback(() => goToSlide(activeIndex - 1, -1), [activeIndex, goToSlide]);

  // Smooth auto-advance matching the rhythmic showcase tempo in the video
  useEffect(() => {
    if (heroPaused) return;
    const timer = window.setInterval(() => {
      setSlideDir(1);
      setActiveIndex((prev) => (prev + 1) % PILLARS.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [heroPaused]);

  // Keyboard arrow navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (window.scrollY > window.innerHeight * 0.6) return;
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handlePrev]);

  useEffect(() => {
    const onScroll = () => setScrolledHeader(window.scrollY > 48);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    QRCode.toDataURL(TELEGRAM_URL, {
      width: 160,
      margin: 1,
      color: { dark: '#0B0D12', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, []);

  const triggerMemberAction = (mode: 'login' | 'register', targetTab?: DashboardTab) => {
    if (isAuthenticated) {
      onEnterDashboard(targetTab);
    } else {
      onOpenAuth(mode, targetTab);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#090A0D] text-white overflow-x-clip">
        {/* 3-ZONE TOP BAR CONTRACT */}
        <header
          className={`fixed top-0 inset-x-0 z-40 transition-colors duration-200 ${
            scrolledHeader
              ? 'bg-[#090A0D]/92 backdrop-blur-md border-b border-white/10'
              : 'bg-transparent'
          }`}
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
            <a
              href="#hero"
              className="inline-flex items-center gap-2.5 font-display font-extrabold text-lg tracking-tight text-white whitespace-nowrap shrink-0"
            >
              <img
                src={IMG_BRAND_LOGO}
                alt="Logo NMC FX"
                className="w-8 h-8 object-contain bg-black shrink-0"
              />
              <span>no mc</span>
            </a>

            <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-white/80">
              <a href="#hero" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
                Pilar
              </a>
              <a href="#disiplin" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
                Disiplin
              </a>
              <a href="#ekspedisi" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
                Galeri
              </a>
              <a href="#member" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
                Member
              </a>
            </nav>

            <button
              type="button"
              onClick={() => triggerMemberAction('login')}
              className="px-4 py-2 text-xs font-semibold bg-[#F5F2EB] text-[#0B0D12] hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAuthenticated ? 'Buka Dashboard' : 'Masuk Member'}
            </button>
          </div>
        </header>

        {/* ACT 1: FULL-BLEED KINETIC POSTER CAROUSEL (Echoing Video 00:00 - 00:08) */}
        <section
          id="hero"
          onMouseEnter={() => setHeroPaused(true)}
          onMouseLeave={() => {
            setHeroPaused(false);
            mouseX.set(0);
            mouseY.set(0);
          }}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
            mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
          }}
          onTouchStart={(e) => {
            swipeStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (swipeStartX.current === null) return;
            const endX = e.changedTouches[0]?.clientX ?? swipeStartX.current;
            const dx = endX - swipeStartX.current;
            swipeStartX.current = null;
            if (Math.abs(dx) > 48) {
              if (dx < 0) handleNext();
              else handlePrev();
            }
          }}
          style={{ backgroundColor: activePillar.bgHex }}
          className="relative min-h-[100svh] flex flex-col justify-between overflow-hidden transition-colors duration-700 ease-out pt-20 pb-8"
        >
          {/* Ambient radial vignette keeping poster type crisp */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,rgba(255,255,255,0.12)_0%,rgba(0,0,0,0)_45%,rgba(0,0,0,0.42)_100%)]" />

          {/* Floating geometric trading accents responding to mouse */}
          <motion.div
            style={{ x: accentShiftX, y: accentShiftY }}
            className="pointer-events-none hidden md:block absolute top-[22%] left-[12%] z-20 will-change-transform"
            aria-hidden="true"
          >
            <svg width="46" height="46" viewBox="0 0 46 46" fill="none">
              <line x1="23" y1="2" x2="23" y2="44" stroke="rgba(255,255,255,0.55)" strokeWidth="2" />
              <rect x="14" y="13" width="18" height="20" fill="#F2C14E" />
            </svg>
          </motion.div>
          <motion.div
            style={{ x: accentShiftXInv, y: accentShiftYInv }}
            className="pointer-events-none hidden md:block absolute bottom-[26%] right-[14%] z-20 will-change-transform"
            aria-hidden="true"
          >
            <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
              <circle cx="32" cy="32" r="24" stroke="rgba(245,242,235,0.45)" strokeWidth="1.5" strokeDasharray="6 6" />
              <path d="M22 40L42 20M42 20H28M42 20V34" stroke="#F5F2EB" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </motion.div>

          {/* Subtle top editorial tagline */}
          <div className="relative z-20 max-w-7xl mx-auto w-full px-5 sm:px-8 flex items-center justify-between text-xs font-medium text-white/75 pt-2">
            <span>no mc community · Gold, Bitcoin &amp; MT5 Competition</span>
            <span className="hidden sm:inline font-mono tabular-nums">
              {activePillar.index} / 0{PILLARS.length}
            </span>
          </div>

          {/* CENTER STAGE: Giant Poster Word + 3-Plate Orbital Showcase */}
          <div className="relative flex-1 flex items-center justify-center my-6 sm:my-4 w-full">
            {/* Giant Towering Masked Word BEHIND the central circular plate */}
            <div className="pointer-events-none absolute inset-x-0 flex items-center justify-center overflow-hidden z-0">
              <AnimatePresence mode="wait" initial={false}>
                <motion.h1
                  key={activePillar.id}
                  initial={{ y: slideDir > 0 ? '95%' : '-95%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  exit={{ y: slideDir > 0 ? '-95%' : '95%', opacity: 0 }}
                  transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
                  className="font-poster font-extrabold uppercase text-white leading-[0.82] tracking-[-0.03em] text-[clamp(5.2rem,24vw,22rem)] whitespace-nowrap select-none will-change-[transform,opacity]"
                >
                  {activePillar.posterWord}
                </motion.h1>
              </AnimatePresence>
            </div>

            {/* 3-Plate Interactive Orbital Row */}
            <div className="relative z-10 w-full max-w-[1440px] mx-auto px-4 flex items-center justify-center">
              {/* Left peeking plate (clickable) */}
              <button
                type="button"
                onClick={handlePrev}
                aria-label={`Lihat ${prevPillar.title}`}
                className="hidden md:flex absolute left-[2%] lg:left-[5%] opacity-85 hover:opacity-100 hover:scale-[1.06] transition-all duration-300 cursor-pointer"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={prevPillar.id}
                    initial={{ x: slideDir > 0 ? 90 : -90, scale: 0.8, rotate: slideDir > 0 ? 18 : -18, opacity: 0 }}
                    animate={{ x: 0, scale: 0.62, rotate: -10, opacity: 0.92 }}
                    exit={{ x: slideDir > 0 ? -90 : 90, scale: 0.6, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 190, damping: 24 }}
                    className="will-change-transform"
                  >
                    <CircularPlate
                      kind={prevPillar.plateKind}
                      alt={prevPillar.title}
                      sizeClass="w-56 h-56 lg:w-72 lg:h-72"
                    />
                  </motion.div>
                </AnimatePresence>
              </button>

              {/* Center active hero plate */}
              <button
                type="button"
                onClick={() => triggerMemberAction('login', activePillar.targetTab)}
                aria-label={`Buka fitur ${activePillar.title}`}
                className="relative group cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-white/60 rounded-full"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activePillar.id}
                    initial={{
                      x: slideDir > 0 ? 160 : -160,
                      scale: 0.78,
                      rotate: slideDir > 0 ? 28 : -28,
                      opacity: 0,
                    }}
                    animate={{ x: 0, scale: 1, rotate: 0, opacity: 1 }}
                    exit={{
                      x: slideDir > 0 ? -160 : 160,
                      scale: 0.76,
                      rotate: slideDir > 0 ? -24 : 24,
                      opacity: 0,
                    }}
                    transition={{ type: 'spring', stiffness: 175, damping: 22 }}
                    className="will-change-transform group-hover:scale-[1.03] transition-transform duration-300"
                  >
                    <CircularPlate
                      kind={activePillar.plateKind}
                      alt={activePillar.title}
                      sizeClass="w-60 h-60 sm:w-80 sm:h-80 lg:w-[370px] lg:h-[370px]"
                    />
                  </motion.div>
                </AnimatePresence>
              </button>

              {/* Right peeking plate (clickable) */}
              <button
                type="button"
                onClick={handleNext}
                aria-label={`Lihat ${nextPillar.title}`}
                className="hidden md:flex absolute right-[2%] lg:right-[5%] opacity-85 hover:opacity-100 hover:scale-[1.06] transition-all duration-300 cursor-pointer"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={nextPillar.id}
                    initial={{ x: slideDir > 0 ? 90 : -90, scale: 0.8, rotate: slideDir > 0 ? 18 : -18, opacity: 0 }}
                    animate={{ x: 0, scale: 0.62, rotate: 10, opacity: 0.92 }}
                    exit={{ x: slideDir > 0 ? -90 : 90, scale: 0.6, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 190, damping: 24 }}
                    className="will-change-transform"
                  >
                    <CircularPlate
                      kind={nextPillar.plateKind}
                      alt={nextPillar.title}
                      sizeClass="w-56 h-56 lg:w-72 lg:h-72"
                    />
                  </motion.div>
                </AnimatePresence>
              </button>
            </div>
          </div>

          {/* Bottom Showcase HUD */}
          <div className="relative z-20 max-w-7xl mx-auto w-full px-5 sm:px-8 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div className="space-y-2 max-w-md">
              <div className="flex items-baseline gap-2.5 font-poster font-extrabold tabular-nums">
                <span className="text-3xl sm:text-4xl leading-none text-white">
                  {activePillar.index}
                </span>
                <span className="text-base text-white/55">/ 0{PILLARS.length}</span>
                <span className="font-display text-sm font-bold text-white ml-2">
                  {activePillar.title}
                </span>
              </div>
              <AnimatePresence mode="wait">
                <motion.p
                  key={activePillar.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.28 }}
                  className="text-sm text-white/85 leading-relaxed"
                >
                  {activePillar.shortDesc}
                </motion.p>
              </AnimatePresence>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Slide Selector Buttons */}
              <div className="inline-flex items-center border border-white/25 bg-black/20 backdrop-blur-sm">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Slide sebelumnya"
                  className="w-10 h-10 flex items-center justify-center text-white hover:bg-white/15 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="px-2 flex items-center gap-1.5">
                  {PILLARS.map((p, i) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => goToSlide(i)}
                      aria-label={`Pilih ${p.title}`}
                      className={`h-1.5 transition-all cursor-pointer ${
                        i === activeIndex ? 'w-6 bg-white' : 'w-2 bg-white/35 hover:bg-white/65'
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Slide berikutnya"
                  className="w-10 h-10 flex items-center justify-center text-white hover:bg-white/15 transition-colors cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => triggerMemberAction('login', activePillar.targetTab)}
                className="h-10 px-5 bg-[#F5F2EB] hover:bg-white text-[#0B0D12] font-bold text-xs inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>{isAuthenticated ? 'Buka Terminal' : 'Masuk dengan Email'}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Subtle auto-advance hairline bar */}
          <div className="absolute bottom-0 inset-x-0 h-[3px] bg-black/20 overflow-hidden">
            <motion.div
              key={`${activeIndex}-${heroPaused}`}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: heroPaused ? 0 : 1 }}
              transition={{ duration: heroPaused ? 0.1 : 4.2, ease: 'linear' }}
              style={{ transformOrigin: '0% 50%' }}
              className="h-full bg-white/80 will-change-transform"
            />
          </div>
        </section>

        {/* ACT 2: SCROLL-LINKED ROTATING PLATE & CHECKLIST (Echoing "BUMBU DULU, BARU SABAR") */}
        <section
          id="disiplin"
          ref={disciplineRef}
          className="relative py-24 sm:py-36 bg-[#A81B12] text-white overflow-hidden"
        >
          {/* Scroll-linked floating parallax micro-accents */}
          <ParallaxFloatAccent
            scrollProgress={smoothDisc}
            yRange={[60, -70]}
            rotRange={[-25, 45]}
            className="hidden lg:block absolute top-24 left-[48%]"
          >
            <svg width="38" height="38" viewBox="0 0 38 38" fill="none">
              <line x1="19" y1="2" x2="19" y2="36" stroke="#F5F2EB" strokeWidth="2" />
              <rect x="11" y="10" width="16" height="16" fill="#FF6600" />
            </svg>
          </ParallaxFloatAccent>
          <ParallaxFloatAccent
            scrollProgress={smoothDisc}
            yRange={[-40, 80]}
            rotRange={[15, -60]}
            className="hidden lg:block absolute bottom-20 right-[8%]"
          >
            <svg width="72" height="72" viewBox="0 0 72 72" fill="none">
              <circle cx="36" cy="36" r="28" stroke="#F2C14E" strokeOpacity="0.5" strokeWidth="2" />
              <circle cx="36" cy="36" r="6" fill="#F2C14E" />
            </svg>
          </ParallaxFloatAccent>

          <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-12 items-center">
            {/* Left Copy & Interactive Checklist */}
            <div className="lg:col-span-6 space-y-8">
              <div className="text-xs font-mono text-white/75">
                02 · Filosofi Eksekusi
              </div>

              <motion.h2
                style={{ x: discHeadingX }}
                className="font-poster font-extrabold uppercase text-[clamp(3.2rem,7.2vw,6.2rem)] leading-[0.88] tracking-[-0.025em] text-white will-change-transform"
              >
                Disiplin Dulu,
                <br />
                Baru Profit.
              </motion.h2>

              <p
                ref={manifestoRef}
                className="text-base sm:text-lg text-white/90 leading-relaxed max-w-xl"
              >
                {manifestoWords.map((word, idx) => {
                  const start = idx / manifestoWords.length;
                  const end = Math.min(1, start + 0.14);
                  return (
                    <ScrollRevealWord
                      key={`${word}-${idx}`}
                      word={word}
                      progress={manProgress}
                      range={[start, end]}
                    />
                  );
                })}
              </p>

              {/* Interactive Discipline Selector (2 rows x 3 columns, zero pills) */}
              <div className="border-t border-white/20 pt-6 space-y-5">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4">
                  {DISCIPLINE_ITEMS.map((item, idx) => {
                    const selected = selectedDiscipline === idx;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => setSelectedDiscipline(idx)}
                        className={`text-left pb-2 border-b transition-colors cursor-pointer whitespace-nowrap ${
                          selected
                            ? 'border-[#F2C14E] text-white font-bold'
                            : 'border-white/20 text-white/65 hover:text-white hover:border-white/50'
                        }`}
                      >
                        <span className="font-mono text-[11px] mr-2 opacity-70 tabular-nums">
                          0{idx + 1}
                        </span>
                        <span className="text-sm">{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                <AnimatePresence mode="wait">
                  <motion.p
                    key={selectedDiscipline}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.22 }}
                    className="text-sm text-[#FFF3D6] leading-relaxed min-h-[48px]"
                  >
                    {DISCIPLINE_ITEMS[selectedDiscipline].note}
                  </motion.p>
                </AnimatePresence>
              </div>
            </div>

            {/* Right Rotating Scroll-Linked Plate */}
            <div className="lg:col-span-6 flex items-center justify-center relative py-6">
              <div className="absolute w-[310px] h-[310px] sm:w-[430px] sm:h-[430px] rounded-full border border-dashed border-white/20 pointer-events-none" />
              <motion.div
                style={{ rotate: discPlateRotate, y: discPlateY }}
                className="will-change-transform"
              >
                <CircularPlate
                  kind="gauge"
                  alt="Pengukur manajemen risiko NMC FX"
                  sizeClass="w-72 h-72 sm:w-[390px] sm:h-[390px]"
                />
              </motion.div>
            </div>
          </div>
        </section>

        {/* ACT 3: HORIZONTAL SCROLL STICKY SHOWCASE (Echoing "ENAM PIRING, ENAM DUNIA") */}
        <section
          id="ekspedisi"
          ref={railRef}
          className="relative bg-[#8A1610] text-white lg:h-[320vh]"
        >
          {/* Desktop Sticky Horizontal Rail */}
          <div className="hidden lg:flex lg:sticky lg:top-0 lg:h-screen flex-col justify-between overflow-hidden py-10">
            <div className="max-w-7xl mx-auto w-full px-8 flex items-end justify-between gap-6">
              <div>
                <div className="text-xs font-mono text-white/70">
                  03 · Fitur di Dalam Member Area
                </div>
                <h2 className="font-poster font-extrabold uppercase text-5xl xl:text-6xl leading-none tracking-[-0.02em] text-white mt-1.5">
                  Enam Pilar, Satu Komunitas.
                </h2>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-40 h-[2px] bg-white/20 overflow-hidden">
                  <motion.div
                    style={{ scaleX: railBarScaleX, transformOrigin: '0% 50%' }}
                    className="h-full bg-[#F2C14E] will-change-transform"
                  />
                </div>
                <span className="font-mono text-sm tabular-nums text-white/90">
                  0{railCounter} / 0{PILLARS.length}
                </span>
              </div>
            </div>

            <motion.div
              style={{ x: railX }}
              className="flex w-[600%] items-center will-change-transform my-auto"
            >
              {PILLARS.map((pillar) => (
                <div
                  key={pillar.id}
                  className="w-1/6 shrink-0 px-8 xl:px-16"
                >
                  <div className="max-w-7xl mx-auto grid grid-cols-12 gap-10 items-center">
                    <div className="col-span-5 space-y-5">
                      <div className="font-mono text-sm text-[#F2C14E] tabular-nums">
                        {pillar.index} / 0{PILLARS.length}
                      </div>
                      <h3 className="font-poster font-extrabold uppercase text-[clamp(4rem,8vw,7.5rem)] leading-[0.84] tracking-[-0.03em] text-white">
                        {pillar.posterWord}
                      </h3>
                      <div className="font-display font-bold text-xl text-white">
                        {pillar.title}
                      </div>
                      <p className="text-sm xl:text-base text-white/85 leading-relaxed max-w-md">
                        {pillar.detail}
                      </p>
                      <button
                        type="button"
                        onClick={() => triggerMemberAction('login', pillar.targetTab)}
                        className="mt-2 px-5 py-2.5 bg-[#F5F2EB] hover:bg-white text-[#0B0D12] font-bold text-xs inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>Buka {pillar.posterWord}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="col-span-7 flex justify-center">
                      <motion.div
                        style={{ rotate: railPlateSpin }}
                        className="will-change-transform"
                      >
                        <CircularPlate
                          kind={pillar.plateKind}
                          alt={pillar.title}
                          sizeClass="w-[360px] h-[360px] xl:w-[410px] xl:h-[410px]"
                        />
                      </motion.div>
                    </div>
                  </div>
                </div>
              ))}
            </motion.div>

            <div className="max-w-7xl mx-auto w-full px-8 flex items-center justify-between text-xs text-white/65">
              <span>Gulir ke bawah untuk menelusuri seluruh pilar komunitas.</span>
              <span>Login email membuka seluruh terminal secara penuh.</span>
            </div>
          </div>

          {/* Mobile / Tablet Responsive Vertical Stack */}
          <div className="lg:hidden py-20 px-5 sm:px-8 space-y-12">
            <div className="space-y-2">
              <div className="text-xs font-mono text-white/70">03 · Fitur di Dalam Member Area</div>
              <h2 className="font-poster font-extrabold uppercase text-5xl leading-[0.9] text-white">
                Enam Pilar, Satu Komunitas.
              </h2>
            </div>
            <div className="divide-y divide-white/15 border-t border-b border-white/15">
              {PILLARS.map((pillar) => (
                <div key={pillar.id} className="py-10 flex flex-col sm:flex-row items-center gap-8">
                  <CircularPlate
                    kind={pillar.plateKind}
                    alt={pillar.title}
                    sizeClass="w-48 h-48 sm:w-52 sm:h-52"
                  />
                  <div className="space-y-3 text-center sm:text-left">
                    <div className="font-mono text-xs text-[#F2C14E] tabular-nums">
                      {pillar.index} / 0{PILLARS.length}
                    </div>
                    <h3 className="font-poster font-extrabold uppercase text-5xl leading-none text-white">
                      {pillar.posterWord}
                    </h3>
                    <p className="text-sm text-white/85 leading-relaxed max-w-md">
                      {pillar.detail}
                    </p>
                    <button
                      type="button"
                      onClick={() => triggerMemberAction('login', pillar.targetTab)}
                      className="px-5 py-2.5 bg-[#F5F2EB] text-[#0B0D12] font-bold text-xs inline-flex items-center gap-2 cursor-pointer"
                    >
                      <span>Buka {pillar.posterWord}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ACT 4: ORBITAL CONVERGENCE FINALE (Echoing "ENAM PIRING. SATU MEJA." -> "#NoMCCommunity") */}
        <section
          id="member"
          ref={finaleRef}
          className="relative bg-gradient-to-b from-[#9B1912] via-[#7A140F] to-[#090A0D] text-white lg:h-[220vh]"
        >
          {/* Desktop Sticky Orbital Convergence */}
          <div className="hidden lg:flex lg:sticky lg:top-0 lg:h-screen flex-col items-center justify-center overflow-hidden px-8">
            {/* Orbital Ring Table */}
            <div className="relative w-[360px] h-[360px] flex items-center justify-center -mt-12">
              <motion.div
                style={{ scale: finaleCenterScale }}
                className="w-[340px] h-[340px] rounded-full bg-[#3A0C09]/90 border-2 border-[#F2C14E]/35 shadow-[0_32px_90px_rgba(0,0,0,0.55)] flex items-center justify-center will-change-transform"
              >
                <div className="w-24 h-24 rounded-full bg-black p-3 border border-white/15 flex items-center justify-center">
                  <img
                    src={IMG_BRAND_LOGO}
                    alt="Logo NMC FX"
                    className="w-full h-full object-contain"
                  />
                </div>
              </motion.div>

              <motion.div
                style={{ rotate: finaleRingRotate }}
                className="absolute inset-0 will-change-transform"
              >
                {PILLARS.map((pillar, idx) => (
                  <OrbitalNode
                    key={pillar.id}
                    pillar={pillar}
                    index={idx}
                    total={PILLARS.length}
                    progress={smoothFinale}
                  />
                ))}
              </motion.div>
            </div>

            {/* Dramatic Finale Title & CTA */}
            <motion.div
              style={{ opacity: finaleTextOpacity, y: finaleTextY }}
              className="text-center space-y-4 mt-8 max-w-4xl will-change-[transform,opacity]"
            >
              <div className="font-poster font-bold uppercase text-2xl tracking-[0.12em] text-[#F2C14E]">
                Enam Pilar. Satu Meja.
              </div>
              <h2 className="font-poster font-extrabold text-[clamp(3.6rem,8vw,6.8rem)] leading-[0.88] tracking-[-0.03em] text-white">
                #No<span className="text-[#FF6600]">MC</span>Community
              </h2>
              <p className="text-sm text-white/80 max-w-xl mx-auto leading-relaxed">
                Seluruh sinyal Gold &amp; Bitcoin, klasemen kompetisi MT5, grafik real-time, ruang diskusi, dan buku besar Nothing Deleted terbuka setelah Anda login dengan email.
              </p>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => triggerMemberAction('login')}
                  className="px-7 py-3.5 bg-[#F5F2EB] hover:bg-white text-[#0B0D12] font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{isAuthenticated ? `Lanjut (${userEmail})` : 'Masuk dengan Email'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                {!isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => triggerMemberAction('register')}
                    className="px-7 py-3.5 border border-white/35 hover:border-white text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Daftar Akun Baru
                  </button>
                )}
              </div>
            </motion.div>
          </div>

          {/* Mobile / Tablet Finale */}
          <div className="lg:hidden py-24 px-5 sm:px-8 text-center space-y-8">
            <div className="mx-auto w-64 h-64 rounded-full bg-[#3A0C09]/90 border-2 border-[#F2C14E]/35 p-4 flex items-center justify-center">
              <div className="grid grid-cols-3 gap-2">
                {PILLARS.map((p) => (
                  <CircularPlate
                    key={p.id}
                    kind={p.plateKind}
                    alt={p.title}
                    sizeClass="w-16 h-16"
                    ringClass="p-1 bg-[#F5F2EB]"
                  />
                ))}
              </div>
            </div>
            <div className="space-y-3">
              <div className="font-poster font-bold uppercase text-xl tracking-[0.12em] text-[#F2C14E]">
                Enam Pilar. Satu Meja.
              </div>
              <h2 className="font-poster font-extrabold text-5xl leading-[0.9] text-white">
                #No<span className="text-[#FF6600]">MC</span>Community
              </h2>
              <p className="text-sm text-white/80 max-w-md mx-auto leading-relaxed">
                Masuk dengan email untuk membuka sinyal, kompetisi MT5, grafik TradingView, dan ruang diskusi komunitas.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => triggerMemberAction('login')}
                className="w-full sm:w-auto px-7 py-3.5 bg-[#F5F2EB] text-[#0B0D12] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{isAuthenticated ? `Lanjut (${userEmail})` : 'Masuk dengan Email'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              {!isAuthenticated && (
                <button
                  type="button"
                  onClick={() => triggerMemberAction('register')}
                  className="w-full sm:w-auto px-7 py-3.5 border border-white/35 text-white font-semibold text-sm cursor-pointer"
                >
                  Daftar Akun Baru
                </button>
              )}
            </div>
          </div>
        </section>

        {/* ACT 5: QUIET EDITORIAL FOOTER & TELEGRAM QR */}
        <footer className="bg-[#090A0D] text-white pt-16 sm:pt-20 border-t border-white/10 overflow-hidden">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 md:grid-cols-12 gap-10 pb-14 border-b border-zinc-800">
            <div className="md:col-span-4 space-y-4">
              <img
                src={IMG_BRAND_LOGO}
                alt="Logo Resmi NMC FX"
                className="w-20 h-20 object-contain bg-black"
              />
              <h3 className="font-display font-bold text-lg text-white">no mc community</h3>
              <p className="text-sm text-zinc-400 max-w-sm leading-relaxed">
                Ruang belajar, kompetisi MT5, dan analitik disiplin bagi trader yang mengutamakan keberlangsungan modal.
              </p>
            </div>

            <div className="md:col-span-2 space-y-3 text-sm">
              <div className="text-xs text-zinc-500">Navigasi</div>
              <div className="flex flex-col gap-2 text-zinc-300">
                <a href="#hero" className="hover:text-white transition-colors">Pilar</a>
                <a href="#disiplin" className="hover:text-white transition-colors">Disiplin</a>
                <a href="#ekspedisi" className="hover:text-white transition-colors">Galeri</a>
                <a href="#member" className="hover:text-white transition-colors">Member</a>
              </div>
            </div>

            <div className="md:col-span-2 space-y-3 text-sm">
              <div className="text-xs text-zinc-500">Akses</div>
              <div className="flex flex-col gap-2 text-zinc-300 items-start">
                <button
                  type="button"
                  onClick={() => triggerMemberAction('login')}
                  className="hover:text-[#FF6600] transition-colors cursor-pointer"
                >
                  Login Email
                </button>
                <button
                  type="button"
                  onClick={() => triggerMemberAction('register')}
                  className="hover:text-[#FF6600] transition-colors cursor-pointer"
                >
                  Daftar Akun
                </button>
              </div>
            </div>

            <div className="md:col-span-4">
              <a
                href={TELEGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 p-4 border border-zinc-800 hover:border-[#FF6600] bg-[#111318] transition-colors group"
              >
                <div className="w-20 h-20 bg-white p-1.5 shrink-0 flex items-center justify-center">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt="QR Code Telegram @nmcfx123"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <Send className="w-5 h-5 text-zinc-500" />
                  )}
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-white group-hover:text-[#FF6600] transition-colors">
                    <span>Telegram @NMCFX123</span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" />
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Pindai QR atau klik untuk membuka kanal resmi komunitas.
                  </p>
                  <div className="font-mono text-xs text-zinc-500">t.me/nmcfx123</div>
                </div>
              </a>
            </div>
          </div>

          <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-500">
            <span>© 2026 no mc community. Hak cipta dilindungi.</span>
            <span>Data tersinkronisasi melalui Firebase.</span>
          </div>

          <div className="max-w-7xl mx-auto px-4 pt-6 -mb-[0.12em] select-none pointer-events-none">
            <div className="font-poster font-extrabold uppercase text-[clamp(4.5rem,17vw,15rem)] leading-[0.8] tracking-[-0.04em] text-white">
              NMC <span className="text-[#FF6600]">FX</span>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
};
