import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  type MotionValue,
} from 'framer-motion';
import { ArrowRight, ArrowUpRight, Send } from 'lucide-react';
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

/** Word-by-word scroll-linked opacity reveal echoing the attached video's manifesto */
function ScrollRevealWord({
  word,
  progress,
  range,
}: {
  word: string;
  progress: MotionValue<number>;
  range: [number, number];
}) {
  const opacity = useTransform(progress, range, [0.18, 1]);
  const y = useTransform(progress, range, [6, 0]);
  return (
    <motion.span
      style={{ opacity, y }}
      className="inline-block mr-[0.26em] will-change-[transform,opacity]"
    >
      {word}
    </motion.span>
  );
}

function ScrollRevealParagraph({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const containerRef = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 0.88', 'end 0.42'],
  });
  const words = text.split(' ');
  return (
    <p ref={containerRef} className={className}>
      {words.map((word, idx) => {
        const start = idx / words.length;
        const end = Math.min(1, start + 1 / words.length + 0.12);
        return (
          <ScrollRevealWord
            key={`${word}-${idx}`}
            word={word}
            progress={scrollYProgress}
            range={[start, end]}
          />
        );
      })}
    </p>
  );
}

export const EditorialLanding: React.FC<EditorialLandingProps> = ({
  onOpenAuth,
  isAuthenticated,
  onEnterDashboard,
  userEmail,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [scrolledHeader, setScrolledHeader] = useState(false);

  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const smoothHero = useSpring(heroProgress, { stiffness: 120, damping: 24 });
  const heroBgY = useTransform(smoothHero, [0, 1], ['0%', '18%']);
  const heroBgScale = useTransform(smoothHero, [0, 1], [1, 1.08]);
  const heroTitleY = useTransform(smoothHero, [0, 1], ['0%', '-28%']);
  const heroTitleOpacity = useTransform(smoothHero, [0, 0.72], [1, 0]);
  const heroScrimOpacity = useTransform(smoothHero, [0.1, 0.9], [0.22, 0.65]);

  const wordmarkRef = useRef<HTMLElement>(null);
  const { scrollYProgress: wmProgress } = useScroll({
    target: wordmarkRef,
    offset: ['start end', 'end start'],
  });
  const wmScale = useTransform(wmProgress, [0, 0.5, 1], [0.92, 1.04, 1.12]);
  const wmShiftY = useTransform(wmProgress, [0, 1], ['40px', '-40px']);

  const chevronRef = useRef<HTMLElement>(null);
  const { scrollYProgress: chevProgress } = useScroll({
    target: chevronRef,
    offset: ['start end', 'end start'],
  });
  const chevX = useTransform(chevProgress, [0, 1], ['-6%', '6%']);
  const chevBgY = useTransform(chevProgress, [0, 1], ['-10%', '10%']);

  const kineticRef = useRef<HTMLElement>(null);
  const { scrollYProgress: kinProgress } = useScroll({
    target: kineticRef,
    offset: ['start end', 'end start'],
  });
  const lineLeftX = useTransform(kinProgress, [0, 1], ['-4%', '4%']);
  const lineRightX = useTransform(kinProgress, [0, 1], ['4%', '-4%']);

  useEffect(() => {
    const onScroll = () => setScrolledHeader(window.scrollY > 40);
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

  const capabilities: {
    index: string;
    label: string;
    summary: string;
    targetTab: DashboardTab;
  }[] = [
    {
      index: '01',
      label: 'Signals',
      summary:
        'Zona entry presisi untuk Gold (XAU/USD), Bitcoin (BTC/USD), dan US Oil (WTI) lengkap dengan batas stop loss serta target terukur.',
      targetTab: 'signals',
    },
    {
      index: '02',
      label: 'Arena',
      summary:
        'Kompetisi trading MT5 transparan dengan klasemen return yang diperbarui rutin setiap pukul 20:00 WIB dan hadiah tunai Rp 10 juta.',
      targetTab: 'competition',
    },
    {
      index: '03',
      label: 'Journal',
      summary:
        'Catatan Nothing Deleted dan rekap P&L bulanan agar setiap keputusan trading bisa dievaluasi secara jujur tanpa ada yang disembunyikan.',
      targetTab: 'pnl',
    },
    {
      index: '04',
      label: 'Classroom',
      summary:
        'Materi video terstruktur dan panduan langkah demi langkah pembuatan kata sandi investor MT5 untuk iOS maupun Android.',
      targetTab: 'classroom',
    },
  ];

  const showcaseCards: {
    title: string;
    subtitle: string;
    image: string;
    targetTab: DashboardTab;
    objectPosition?: string;
  }[] = [
    {
      title: 'Manajemen Risiko',
      subtitle:
        'Setiap posisi dimulai dari perhitungan lot yang masuk akal dan batas kerugian yang dihormati sebelum menekan tombol eksekusi.',
      image: IMG_GOLD,
      targetTab: 'signals',
    },
    {
      title: 'Kompetisi Transparan',
      subtitle:
        'Buktikan konsistensi return Anda di arena bersama komunitas. Peringkat dihitung berdasarkan persentase nyata akun MT5 peserta.',
      image: IMG_STUDY,
      targetTab: 'competition',
    },
    {
      title: 'Ruang Diskusi Aktif',
      subtitle:
        'Bertukar analisa makro, jadwal berita berdampak tinggi, dan evaluasi eksekusi harian bersama trader lain secara real-time.',
      image: IMG_BRAND_LOGO,
      targetTab: 'chat',
      objectPosition: 'object-contain p-10 sm:p-14 bg-black',
    },
  ];

  const newsHighlights = [
    {
      date: '2026 · XAU/USD',
      title: 'Mengapa Disiplin Zona Entry Lebih Penting dari Menebak Puncak Harga Gold',
      excerpt:
        'Volatilitas sesi London dan New York sering memicu keputusan terburu-buru. Zona bertingkat memberi ruang bernapas tanpa membuka posisi emosional.',
    },
    {
      date: '2026 · MT5 Arena',
      title: 'Panduan Persiapan Kata Sandi Investor untuk Kompetisi Harian 20:00 WIB',
      excerpt:
        'Kata sandi investor bersifat hanya-baca dan aman digunakan untuk verifikasi pertumbuhan return secara otomatis tanpa mengubah akses utama.',
    },
    {
      date: '2026 · Risk Framework',
      title: 'Prinsip Nothing Deleted: Membangun Rekam Jejak yang Jujur di Pasar',
      excerpt:
        'Komunitas yang sehat tidak hanya memamerkan hari hijau. Evaluasi transaksi rugi justru menjadi fondasi untuk menghindari margin call.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-[#0B0D12] overflow-x-clip">
      {/* 3-ZONE TOP BAR CONTRACT */}
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-colors duration-200 ${
          scrolledHeader
            ? 'bg-[#090A0D]/92 backdrop-blur-md border-b border-zinc-800/90'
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

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-300">
            <a
              href="#filosofi"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Filosofi
            </a>
            <a
              href="#prinsip"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Prinsip
            </a>
            <a
              href="#fitur"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Fitur
            </a>
            <a
              href="#akses"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Member
            </a>
          </nav>

          <button
            type="button"
            onClick={() => triggerMemberAction('login')}
            className="px-4 py-2 text-xs font-semibold bg-[#FF6600] text-white hover:bg-[#ff7b24] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isAuthenticated ? 'Buka Dashboard' : 'Masuk Member'}
          </button>
        </div>
      </header>

      {/* SCENE 1: BRAND HERO WITH OFFICIAL NMC FX LOGO */}
      <section
        id="hero"
        ref={heroRef}
        className="relative min-h-[100svh] flex flex-col justify-between overflow-hidden bg-black text-white"
      >
        <motion.div
          style={{ y: heroBgY, scale: heroBgScale }}
          className="absolute inset-0 will-change-transform flex items-center justify-center bg-black"
        >
          <img
            src={IMG_BRAND_LOGO}
            alt="Logo Resmi NMC FX"
            className="w-[70%] max-w-[680px] max-h-[70vh] object-contain opacity-25 select-none pointer-events-none"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/45 to-[#090A0D]" />
          <motion.div
            style={{ opacity: heroScrimOpacity }}
            className="absolute inset-0 bg-black"
          />
        </motion.div>

        <div className="relative z-10 max-w-7xl mx-auto w-full px-5 sm:px-8 pt-28 sm:pt-36 flex-1 flex flex-col justify-between pb-14">
          <motion.div
            style={{ y: heroTitleY, opacity: heroTitleOpacity }}
            className="max-w-4xl mx-auto text-center space-y-6 will-change-[transform,opacity]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="flex justify-center"
            >
              <img
                src={IMG_BRAND_LOGO}
                alt="NMC FX"
                className="w-24 h-24 sm:w-28 sm:h-28 object-contain bg-black"
              />
            </motion.div>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="text-xs sm:text-sm font-medium tracking-wide text-zinc-400"
            >
              no mc community · Gold, Bitcoin &amp; MT5 Competition Hub
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
              className="font-display font-extrabold text-[clamp(2.85rem,7.2vw,6.2rem)] leading-[0.98] tracking-[-0.035em] text-white [text-wrap:balance]"
            >
              Trade With Clarity.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="text-base sm:text-lg text-zinc-300 max-w-2xl mx-auto leading-relaxed font-normal"
            >
              Disiplin dulu sebelum profit. Baca arah pasar dengan tenang, kelola risiko secara terukur, lalu masuk ke area member saat Anda siap mengeksekusi rencana.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.34, ease: [0.16, 1, 0.3, 1] }}
              className="pt-2 flex flex-wrap items-center justify-center gap-4"
            >
              <a
                href="#filosofi"
                className="px-6 py-3 bg-[#FF6600] text-white text-sm font-semibold hover:bg-[#ff7b24] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                <span>Baca Cerita Kami</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={() => triggerMemberAction('login')}
                className="px-6 py-3 bg-white text-[#0B0D12] text-sm font-semibold hover:bg-zinc-200 transition-colors whitespace-nowrap cursor-pointer"
              >
                {isAuthenticated ? 'Masuk ke Member Area' : 'Login Email Member'}
              </button>
            </motion.div>
          </motion.div>

          <div className="flex items-end justify-between text-zinc-400 text-xs sm:text-sm pt-10">
            <span className="max-w-xs leading-snug">
              Gulir ke bawah untuk memahami filosofi kami sebelum membuka terminal member.
            </span>
            <span className="font-mono tabular-nums tracking-tight hidden sm:inline">
              01 / 06
            </span>
          </div>
        </div>
      </section>

      {/* SCENE 2: GIANT NMC FX BRAND MARK */}
      <section
        ref={wordmarkRef}
        className="relative py-20 sm:py-28 bg-black border-b border-zinc-800 overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col items-center text-center">
          <motion.div
            style={{ scale: wmScale, y: wmShiftY }}
            className="will-change-transform select-none flex flex-col items-center gap-6"
          >
            <img
              src={IMG_BRAND_LOGO}
              alt="NMC FX Official Logo"
              className="w-56 sm:w-80 md:w-96 object-contain bg-black"
            />
            <div className="font-display font-bold text-[clamp(1.15rem,2.4vw,2rem)] tracking-tight text-zinc-200">
              Zero Margin Call Community
            </div>
          </motion.div>
        </div>
      </section>

      {/* SCENE 3: SCROLL-REVEAL EDITORIAL MANIFESTO (Banyak kata-kata dulu sebelum login!) */}
      <section
        id="filosofi"
        className="py-24 sm:py-36 bg-[#F4F6F9]"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 32 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 overflow-hidden bg-black min-h-[340px] flex items-center justify-center p-10 sm:p-14"
          >
            <img
              src={IMG_BRAND_LOGO}
              alt="Logo Resmi NMC FX"
              className="w-full max-w-[320px] h-auto object-contain hover:scale-105 transition-transform duration-700"
            />
          </motion.div>

          <div className="lg:col-span-7 flex flex-col justify-center space-y-8">
            <div className="text-xs font-medium text-zinc-500">
              Filosofi · Mengapa Kami Ada
            </div>

            <ScrollRevealParagraph
              text="Pasar berubah setiap detik. Jangan sekadar mengejar lilin hijau atau panik saat harga berbalik arah. Kami membangun ruang agar Anda bisa melangkah dengan kejelasan, perhitungan risiko yang jujur, dan komunitas yang saling menjaga."
              className="font-display font-semibold text-[clamp(1.65rem,3vw,2.6rem)] leading-[1.24] tracking-[-0.025em] text-[#0B0D12]"
            />

            <ScrollRevealParagraph
              text="Mayoritas akun tumbang bukan karena kurang indikator, melainkan karena tidak punya batas berhenti. Di no mc community, setiap analisa dimulai dari pertanyaan paling sederhana: seberapa besar risiko yang siap kita terima hari ini?"
              className="text-base sm:text-lg text-zinc-700 leading-relaxed max-w-2xl"
            />

            <div className="pt-4 border-t border-zinc-300 grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
              <div>
                <div className="font-display font-bold text-[#0B0D12]">Sabar Menunggu</div>
                <p className="text-zinc-600 mt-1 leading-relaxed">
                  Tidak setiap menit perlu entry. Kami hanya fokus pada zona yang masuk akal.
                </p>
              </div>
              <div>
                <div className="font-display font-bold text-[#0B0D12]">Terbuka Sepenuhnya</div>
                <p className="text-zinc-600 mt-1 leading-relaxed">
                  Hasil profit maupun kerugian tercatat rapi di buku besar Nothing Deleted.
                </p>
              </div>
              <div>
                <div className="font-display font-bold text-[#0B0D12]">Terukur di Arena</div>
                <p className="text-zinc-600 mt-1 leading-relaxed">
                  Kompetisi MT5 harian menguji konsistensi nyata, bukan sekadar tangkapan layar.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SCENE 4: KINETIC CHEVRON MASK (Echoing Video Frame 00:03) */}
      <section
        ref={chevronRef}
        className="relative py-24 sm:py-36 bg-[#ECEFF4] overflow-hidden border-y border-zinc-200"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <h2 className="font-display font-extrabold text-[clamp(2rem,4.6vw,3.8rem)] leading-[1.06] tracking-[-0.03em] text-[#0B0D12] max-w-3xl [text-wrap:balance]">
              Ini bukan sekadar grup sinyal biasa.
            </h2>
            <span className="font-mono text-xs text-zinc-500 tabular-nums">
              02 / 06
            </span>
          </div>

          {/* 3-Chevron Photography Window */}
          <div className="relative w-full h-[260px] sm:h-[360px] overflow-hidden flex items-center justify-center">
            <motion.div
              style={{ x: chevX }}
              className="grid grid-cols-3 gap-4 sm:gap-7 w-[112%] h-full will-change-transform"
            >
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="relative w-full h-full overflow-hidden bg-black flex items-center justify-center p-6 sm:p-10"
                  style={{
                    clipPath:
                      'polygon(0% 0%, 72% 0%, 100% 50%, 72% 100%, 0% 100%, 24% 50%)',
                  }}
                >
                  <motion.img
                    style={{ y: chevBgY }}
                    src={IMG_BRAND_LOGO}
                    alt="Logo NMC FX"
                    className="w-[75%] h-auto object-contain will-change-transform"
                  />
                </div>
              ))}
            </motion.div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-6">
              <p className="font-display text-xl sm:text-2xl font-semibold text-[#0B0D12] leading-snug">
                Ini tentang identitas, ketenangan pikiran, dan menjaga modal tetap utuh saat pasar sedang liar.
              </p>
            </div>
            <div className="lg:col-span-6 space-y-4 text-zinc-700 leading-relaxed text-sm sm:text-base">
              <ScrollRevealParagraph
                text="Anda tidak hanya mencari satu transaksi beruntung untuk hari ini. Anda sedang membangun kebiasaan yang membuat Anda mampu bertahan di pasar dalam jangka panjang—memahami kapan harus masuk, kapan harus mengecilkan risiko, dan kapan cukup menutup layar."
                className="text-zinc-700"
              />
            </div>
          </div>
        </div>
      </section>

      {/* SCENE 5: KINETIC TYPOGRAPHY STATEMENTS (Echoing Video Frame 00:05) */}
      <section id="prinsip" ref={kineticRef} className="py-24 sm:py-36 bg-[#FFFFFF] overflow-hidden">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-10 sm:space-y-14">
          <div className="space-y-2 border-b border-zinc-200 pb-10">
            <div className="text-xs text-zinc-500">Prinsip Utama Komunitas</div>
            <motion.div
              style={{ x: lineLeftX }}
              className="font-display font-extrabold text-[clamp(2.2rem,5.5vw,4.8rem)] leading-[1.02] tracking-[-0.035em] text-[#0B0D12] will-change-transform"
            >
              Jangan Pertaruhkan Modal.
            </motion.div>
            <motion.div
              style={{ x: lineRightX }}
              className="font-display font-extrabold text-[clamp(2.2rem,5.5vw,4.8rem)] leading-[1.02] tracking-[-0.035em] text-[#B8841E] will-change-transform"
            >
              Kuasai Disiplinnya.
            </motion.div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                num: '01',
                title: 'Kejelasan Arah',
                desc: 'Setiap setup memisahkan zona agresif, moderat, dan konservatif sesuai toleransi risiko masing-masing trader.',
              },
              {
                num: '02',
                title: 'Data Real-Time',
                desc: 'Pergerakan XAU/USD, BTC/USD, dan WTI langsung terhubung ke layar member bersama grafik interaktif.',
              },
              {
                num: '03',
                title: 'Tanpa Manipulasi',
                desc: 'Semua riwayat yang masuk dicatat apa adanya. Transparansi membuat komunitas tumbuh dengan sehat.',
              },
              {
                num: '04',
                title: 'Kompetisi Sehat',
                desc: 'Ukur kemampuan nyata melalui klasemen harian berbasis akun MT5 yang diperbarui setiap pukul 20:00 WIB.',
              },
            ].map((item, idx) => (
              <motion.div
                key={item.num}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{
                  duration: 0.65,
                  delay: idx * 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="space-y-2.5"
              >
                <div className="font-mono text-xs text-zinc-400 tabular-nums">{item.num}.</div>
                <h3 className="font-display font-bold text-lg text-[#0B0D12]">{item.title}</h3>
                <p className="text-sm text-zinc-600 leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* SCENE 6: PROOF & VOICES (Echoing Video Frame 00:06) */}
      <section className="py-24 sm:py-32 bg-[#F4F6F9] border-t border-zinc-200">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="text-xs text-zinc-500">Suara Member</div>
            <h2 className="font-display font-extrabold text-[clamp(2rem,4vw,3.3rem)] leading-[1.08] tracking-[-0.03em] text-[#0B0D12] [text-wrap:balance]">
              Jangan Cuma Percaya Kata Kami.
            </h2>
            <div className="overflow-hidden aspect-[4/3] bg-zinc-200">
              <img
                src={IMG_TRADERS}
                alt="Dua trader menganalisa grafik pasar bersama di ruang kerja minimalis"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 space-y-8 lg:pl-8"
          >
            <blockquote className="font-display text-xl sm:text-2xl font-medium text-[#0B0D12] leading-relaxed">
              &ldquo;Sebelum gabung, kebiasaan terburuk saya selalu masuk posisi tanpa stop loss dan balas dendam saat rugi. Setelah ikut ritme evaluasi di no mc community, saya jauh lebih tenang memilih setup yang benar-benar matang.&rdquo;
            </blockquote>
            <div className="border-t border-zinc-300 pt-5 flex items-center justify-between">
              <div>
                <div className="font-display font-bold text-sm text-[#0B0D12]">Komunitas no mc</div>
                <div className="text-xs text-zinc-500 mt-0.5">
                  Peserta Kompetisi MT5 · Sesi London &amp; New York
                </div>
              </div>
              <span className="font-mono text-xs text-zinc-500 tabular-nums">03 / 06</span>
            </div>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Seluruh testimoni asli member, catatan P&amp;L bulanan, serta riwayat Nothing Deleted dapat Anda akses penuh setelah masuk ke area member menggunakan akun email.
            </p>
          </motion.div>
        </div>
      </section>

      {/* SCENE 7: DARK HIGH-CONTRAST CAPABILITIES (Echoing Video Frames 00:07 - 00:09 Buy/Sell/Rent) */}
      <section
        id="fitur"
        className="py-24 sm:py-36 bg-[#090A0D] text-white"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-14">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-zinc-800 pb-8">
            <div>
              <div className="text-xs text-zinc-400">Fitur di Dalam Member Area</div>
              <h2 className="font-display font-extrabold text-[clamp(2.1rem,4.5vw,3.6rem)] leading-[1.06] tracking-[-0.03em] text-white mt-2">
                Cara no mc Membantu Anda.
              </h2>
            </div>
            <span className="text-xs sm:text-sm text-zinc-400 max-w-sm">
              Pilih fitur di bawah untuk masuk dengan email dan membuka seluruh terminal komunitas.
            </span>
          </div>

          <div className="divide-y divide-zinc-800 border-b border-zinc-800">
            {capabilities.map((cap, idx) => (
              <motion.button
                key={cap.label}
                type="button"
                onClick={() => triggerMemberAction('login', cap.targetTab)}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{
                  duration: 0.55,
                  delay: idx * 0.06,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="group w-full py-10 sm:py-12 grid grid-cols-1 md:grid-cols-12 gap-6 items-center text-left hover:bg-white/[0.025] transition-colors px-2 sm:px-4 cursor-pointer"
              >
                <div className="md:col-span-1 font-mono text-xs text-zinc-500 tabular-nums">
                  {cap.index}.
                </div>
                <div className="md:col-span-4 text-sm sm:text-base text-zinc-400 group-hover:text-zinc-200 transition-colors leading-relaxed pr-4">
                  {cap.summary}
                </div>
                <div className="md:col-span-5 font-display font-extrabold text-[clamp(2.6rem,5.2vw,4.6rem)] leading-none tracking-[-0.035em] text-white group-hover:text-[#D9A436] transition-colors">
                  {cap.label}
                </div>
                <div className="md:col-span-2 flex md:justify-end">
                  <ArrowRight className="w-10 h-10 sm:w-12 sm:h-12 text-zinc-500 group-hover:text-[#D9A436] group-hover:translate-x-2 transition-all duration-200 stroke-[1.5]" />
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      {/* SCENE 8: 3 VERTICAL EDITORIAL SHOWCASE CARDS (Echoing Video Frame 00:10) */}
      <section className="py-24 sm:py-32 bg-[#FFFFFF]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <h2 className="font-display font-extrabold text-[clamp(2rem,4vw,3.3rem)] leading-[1.08] tracking-[-0.03em] text-[#0B0D12] [text-wrap:balance]">
              Lebih Dari Sekadar Entry.
            </h2>
            <p className="text-sm text-zinc-600 max-w-md leading-relaxed">
              Setiap member mendapatkan ekosistem lengkap yang dirancang agar keputusan trading lebih rapi, terukur, dan bisa dievaluasi setiap hari.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {showcaseCards.map((card, idx) => (
              <motion.button
                key={card.title}
                type="button"
                onClick={() => triggerMemberAction('login', card.targetTab)}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.65,
                  delay: idx * 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="group relative aspect-[3/4] overflow-hidden bg-[#0B0D12] text-left cursor-pointer"
              >
                <img
                  src={card.image}
                  alt={card.title}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover ${card.objectPosition || 'object-center'} group-hover:scale-105 transition-transform duration-700`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#090A0D]/90 via-[#090A0D]/40 to-[#090A0D]/15" />
                <div className="absolute inset-0 p-6 sm:p-8 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-white/80 text-xs">
                    <span className="font-mono tabular-nums">0{idx + 1}</span>
                    <ArrowUpRight className="w-5 h-5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </div>
                  <div className="space-y-3">
                    <h3 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-white">
                      {card.title}
                    </h3>
                    <p className="text-sm text-zinc-200 leading-relaxed">{card.subtitle}</p>
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      {/* SCENE 9: EDITORIAL NOTES & NEWS (Echoing Video Frame 00:11) */}
      <section className="py-20 sm:py-28 bg-[#F4F6F9] border-t border-zinc-200">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
          <div className="flex items-end justify-between border-b border-zinc-300 pb-5">
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#0B0D12]">
              Catatan Pasar &amp; Edukasi
            </h2>
            <button
              type="button"
              onClick={() => triggerMemberAction('login', 'news')}
              className="text-sm font-semibold text-[#0B0D12] hover:text-[#B8841E] transition-colors inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>Selengkapnya</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="divide-y divide-zinc-300">
            {newsHighlights.map((item) => (
              <article
                key={item.title}
                onClick={() => triggerMemberAction('login', 'classroom')}
                className="py-8 grid grid-cols-1 md:grid-cols-12 gap-4 items-start group cursor-pointer"
              >
                <div className="md:col-span-3 text-xs font-mono text-zinc-500 tabular-nums pt-1">
                  {item.date}
                </div>
                <div className="md:col-span-6">
                  <h3 className="font-display font-bold text-lg sm:text-xl text-[#0B0D12] group-hover:text-[#B8841E] transition-colors">
                    {item.title}
                  </h3>
                </div>
                <div className="md:col-span-3 text-sm text-zinc-600 leading-relaxed">
                  {item.excerpt}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SCENE 10: MEMBER GATE CALLOUT (Entrance to Email Login) */}
      <section id="akses" className="py-24 sm:py-32 bg-[#FFFFFF] border-t border-zinc-200">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="text-xs font-medium text-zinc-500">Area Member · Akses Terproteksi</div>
            <h2 className="font-display font-extrabold text-[clamp(2.2rem,4.8vw,3.9rem)] leading-[1.04] tracking-[-0.03em] text-[#0B0D12] [text-wrap:balance]">
              Siap Masuk ke Area Member?
            </h2>
            <p className="text-base sm:text-lg text-zinc-600 max-w-2xl leading-relaxed">
              Seluruh fitur sinyal real-time, klasemen kompetisi MT5, grafik TradingView, ruang diskusi komunitas, dan rekap P&amp;L terbuka setelah Anda masuk menggunakan email terdaftar.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => triggerMemberAction('login')}
                className="px-7 py-3.5 bg-[#0B0D12] text-white text-sm font-semibold hover:bg-[#1e222d] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <span>{isAuthenticated ? `Lanjut (${userEmail})` : 'Masuk dengan Email'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              {!isAuthenticated && (
                <button
                  type="button"
                  onClick={() => triggerMemberAction('register')}
                  className="px-7 py-3.5 border border-zinc-300 text-[#0B0D12] text-sm font-semibold hover:border-[#0B0D12] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Daftar Akun Baru
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 lg:pl-8">
            <a
              href={TELEGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-5 p-6 bg-[#F4F6F9] border border-zinc-200 hover:border-[#0B0D12] transition-colors group"
            >
              <div className="w-24 h-24 bg-white p-2 shrink-0 flex items-center justify-center border border-zinc-200">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="QR Code Telegram @nmcfx123"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <Send className="w-6 h-6 text-zinc-400" />
                )}
              </div>
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2 text-sm font-bold text-[#0B0D12] group-hover:text-[#B8841E] transition-colors">
                  <span>Telegram @NMCFX123</span>
                  <ArrowUpRight className="w-4 h-4 shrink-0" />
                </div>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Pindai kode QR atau klik untuk membuka kanal resmi komunitas di Telegram.
                </p>
                <div className="font-mono text-xs text-zinc-500">t.me/nmcfx123</div>
              </div>
            </a>
          </div>
        </div>
      </section>

      {/* SCENE 11: DARK EDITORIAL FOOTER WITH GIANT WORDMARK (Echoing Video Frame 00:12) */}
      <footer className="bg-[#090A0D] text-white pt-16 sm:pt-20 overflow-hidden">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 md:grid-cols-12 gap-10 pb-14 border-b border-zinc-800">
          <div className="md:col-span-5 space-y-4">
            <img
              src={IMG_BRAND_LOGO}
              alt="Logo Resmi NMC FX"
              className="w-24 h-24 object-contain bg-black"
            />
            <h3 className="font-display font-bold text-lg text-white">no mc community</h3>
            <p className="text-sm text-zinc-400 max-w-sm leading-relaxed">
              Ruang belajar, kompetisi MT5, dan analitik disiplin bagi trader yang mengutamakan keberlangsungan modal.
            </p>
          </div>
          <div className="md:col-span-3 space-y-3 text-sm">
            <div className="text-xs text-zinc-500">Navigasi</div>
            <div className="flex flex-col gap-2 text-zinc-300">
              <a href="#filosofi" className="hover:text-white transition-colors">Filosofi</a>
              <a href="#prinsip" className="hover:text-white transition-colors">Prinsip</a>
              <a href="#fitur" className="hover:text-white transition-colors">Fitur Member</a>
              <a href="#akses" className="hover:text-white transition-colors">Akses Login</a>
            </div>
          </div>
          <div className="md:col-span-4 space-y-3 text-sm">
            <div className="text-xs text-zinc-500">Akses</div>
            <div className="flex flex-col gap-2 text-zinc-300 items-start">
              <button
                type="button"
                onClick={() => triggerMemberAction('login')}
                className="hover:text-[#FF6600] transition-colors cursor-pointer"
              >
                Login Email Member
              </button>
              <button
                type="button"
                onClick={() => triggerMemberAction('register')}
                className="hover:text-[#FF6600] transition-colors cursor-pointer"
              >
                Buat Akun Komunitas
              </button>
              <a
                href={TELEGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#FF6600] transition-colors"
              >
                Kanal Telegram
              </a>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-500">
          <span>© 2026 no mc community. Hak cipta dilindungi.</span>
          <span>Data tersinkronisasi melalui Firebase.</span>
        </div>

        {/* Giant architectural bottom wordmark */}
        <div className="max-w-7xl mx-auto px-4 pt-6 -mb-[0.12em] select-none pointer-events-none">
          <div className="font-display font-extrabold text-[clamp(4rem,16vw,14rem)] leading-[0.82] tracking-[-0.05em] text-white">
            NMC <span className="text-[#FF6600]">FX</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
