import React, { useEffect, useMemo, useRef, useState } from 'react';
import { type User, signOut } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  CalendarCheck,
  CheckCheck,
  Copy,
  ExternalLink,
  GraduationCap,
  Handshake,
  Home,
  LogOut,
  Menu,
  MessageSquare,
  Newspaper,
  Plug,
  ShieldCheck,
  Star,
  Trash2,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import QRCode from 'qrcode';
import {
  auth,
  db,
  getFirebaseErrorMessage,
  handleFirestoreError,
  isAdminEmail,
  OperationType,
  TELEGRAM_URL,
} from '../lib/firebase';
import type {
  ChatMessage,
  ClassroomVideo,
  CompetitionEntry,
  ContestConfig,
  DashboardTab,
  MarketState,
  NothingDeletedRecord,
  OnlineUser,
  PnlEntry,
  Testimonial,
  TradingSignal,
} from '../types';
import { formatTimestamp } from '../utils/formatters';
import { CompetitionSection } from './dashboard/CompetitionSection';
import { ContestGuideSection } from './dashboard/ContestGuideSection';

declare global {
  interface Window {
    TradingView?: {
      widget: new (config: Record<string, unknown>) => unknown;
    };
  }
}

interface MemberDashboardProps {
  user: User;
  initialTab: DashboardTab;
  onViewLanding: () => void;
}

const DEFAULT_CONTEST_CONFIG: ContestConfig = {
  title: 'Trading Kontes NMC FX',
  junoLink: TELEGRAM_URL,
  accNote: 'Otomatis update Return & peringkat klasemen tiap jam 20:00 WIB via kata sandi investor (atau edit manual oleh Admin).',
  lockOtherTabs: false,
  manualWinnerIds: [],
};

function SessionGlobeCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let angle = 0;

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const r = 74;

      ctx.clearRect(0, 0, w, h);

      // Outer circle
      ctx.strokeStyle = 'rgba(217, 164, 54, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating meridians
      ctx.strokeStyle = 'rgba(217, 164, 54, 0.25)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        const a = angle + (i * Math.PI) / 4;
        const rx = Math.max(4, Math.abs(Math.cos(a)) * r);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, r, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Latitude parallels
      [-0.55, 0, 0.55].forEach((lat) => {
        const yOff = lat * r;
        const rx = Math.sqrt(Math.max(0, r * r - yOff * yOff));
        ctx.beginPath();
        ctx.ellipse(cx, cy + yOff, rx, rx * 0.22, 0, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Session markers (London & New York)
      const markers = [
        { lon: angle + 0.4, lat: -0.35 },
        { lon: angle + 2.2, lat: -0.25 },
      ];
      markers.forEach((m) => {
        const mx = cx + Math.sin(m.lon) * r * 0.85;
        const my = cy + m.lat * r;
        if (Math.cos(m.lon) > -0.2) {
          ctx.fillStyle = '#D9A436';
          ctx.beginPath();
          ctx.arc(mx, my, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      angle += 0.0045;
      rafId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(rafId);
  }, []);

  return <canvas ref={canvasRef} width={200} height={200} className="mx-auto" />;
}

export const MemberDashboard: React.FC<MemberDashboardProps> = ({
  user,
  initialTab,
  onViewLanding,
}) => {
  const canUseAdmin = isAdminEmail(user.email);
  const [adminModeEnabled, setAdminModeEnabled] = useState<boolean>(canUseAdmin);
  const isAdminActive = canUseAdmin && adminModeEnabled;

  const displayName = user.displayName || user.email?.split('@')[0] || 'Member';
  const [activeTab, setActiveTab] = useState<DashboardTab>(initialTab);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [clockText, setClockText] = useState('');

  // Toast state
  const [toasts, setToasts] = useState<
    { id: number; message: string; type: 'success' | 'info' | 'error' }[]
  >([]);
  const toastIdRef = useRef(0);

  const showToast = (
    message: string,
    type: 'success' | 'info' | 'error' = 'success'
  ) => {
    const id = ++toastIdRef.current;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  };

  // Market data & WS config
  const [market, setMarket] = useState<MarketState>({
    XAUUSD: { price: 3653.17, prevPrice: 3653.17, openPrice: 3564.76, changePct: 2.48 },
    BTCUSD: { price: 59571.17, prevPrice: 59571.17, openPrice: 58818.3, changePct: 1.28 },
    WTI: { price: 82.84, prevPrice: 82.84, openPrice: 84.19, changePct: -1.6 },
  });
  const [feedModeLabel, setFeedModeLabel] = useState('Live WS + Stream');
  const [showApiModal, setShowApiModal] = useState(false);
  const [tdApiKeyInput, setTdApiKeyInput] = useState(
    () => localStorage.getItem('nmc_td_apikey') || ''
  );

  // Firestore collections
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [competitionEntries, setCompetitionEntries] = useState<CompetitionEntry[]>([]);
  const [contestConfig, setContestConfig] = useState<ContestConfig>(DEFAULT_CONTEST_CONFIG);
  const [signals, setSignals] = useState<TradingSignal[]>([]);
  const [pnlEntries, setPnlEntries] = useState<PnlEntry[]>([]);
  const [historyRecords, setHistoryRecords] = useState<NothingDeletedRecord[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [classroomVideos, setClassroomVideos] = useState<ClassroomVideo[]>([]);

  // Feature forms
  const [signalFilter, setSignalFilter] = useState('ALL');
  const [sigSymbol, setSigSymbol] = useState('XAUUSD');
  const [sigDir, setSigDir] = useState<'BUY' | 'SELL'>('BUY');
  const [sigTf, setSigTf] = useState('M15');
  const [sigZone, setSigZone] = useState('');
  const [sigSl, setSigSl] = useState('');
  const [sigTp, setSigTp] = useState('');

  const [chatInput, setChatInput] = useState('');
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const [pnlPair, setPnlPair] = useState('');
  const [pnlAmount, setPnlAmount] = useState('');
  const [pnlNote, setPnlNote] = useState('');

  const [testiUser, setTestiUser] = useState('');
  const [testiTag, setTestiTag] = useState('');
  const [testiQuote, setTestiQuote] = useState('');

  const [vidTitle, setVidTitle] = useState('');
  const [vidUrl, setVidUrl] = useState('');

  // TradingView state
  const [tvSymbol, setTvSymbol] = useState('OANDA:XAUUSD');
  const [tvInterval, setTvInterval] = useState('15');
  const tvContainerRef = useRef<HTMLDivElement>(null);

  // Telegram QR
  const [qrUrl, setQrUrl] = useState('');

  useEffect(() => {
    setAdminModeEnabled(isAdminEmail(user.email));
  }, [user.email]);

  useEffect(() => {
    QRCode.toDataURL(TELEGRAM_URL, { width: 180, margin: 1 })
      .then(setQrUrl)
      .catch(() => {});
  }, []);

  // Clock updater
  useEffect(() => {
    const tick = () => {
      setClockText(
        new Date().toLocaleTimeString('id-ID', { hour12: false }) + ' WIB'
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // Live market WebSocket + gentle ticks
  useEffect(() => {
    let tdSocket: WebSocket | null = null;
    let binanceSocket: WebSocket | null = null;
    const savedKey = tdApiKeyInput.trim();

    const applyPrice = (symbol: 'XAUUSD' | 'BTCUSD' | 'WTI', nextPrice: number) => {
      if (!Number.isFinite(nextPrice)) return;
      setMarket((prev) => {
        const cur = prev[symbol];
        const open = cur.openPrice || nextPrice;
        return {
          ...prev,
          [symbol]: {
            ...cur,
            prevPrice: cur.price,
            price: +nextPrice.toFixed(2),
            changePct: +(((nextPrice - open) / open) * 100).toFixed(2),
          },
        };
      });
    };

    if (savedKey) {
      setFeedModeLabel('TwelveData WS');
      try {
        tdSocket = new WebSocket(
          `wss://ws.twelvedata.com/v1/quotes/price?apikey=${encodeURIComponent(savedKey)}`
        );
        tdSocket.onmessage = (evt) => {
          try {
            const msg = JSON.parse(evt.data);
            if (msg.event === 'price' && msg.price) {
              const p = parseFloat(msg.price);
              if (msg.symbol === 'XAU/USD') applyPrice('XAUUSD', p);
              if (msg.symbol === 'BTC/USD') applyPrice('BTCUSD', p);
              if (msg.symbol === 'WTI/USD') applyPrice('WTI', p);
            }
          } catch {
            // ignore malformed frame
          }
        };
      } catch {
        setFeedModeLabel('Stream Fallback');
      }
    } else {
      setFeedModeLabel('Live WS + Stream');
      try {
        binanceSocket = new WebSocket(
          'wss://stream.binance.com:9443/ws/btcusdt@miniTicker'
        );
        binanceSocket.onmessage = (evt) => {
          try {
            const data = JSON.parse(evt.data);
            if (data?.c) applyPrice('BTCUSD', parseFloat(data.c));
          } catch {
            // ignore malformed frame
          }
        };
      } catch {
        // ignore ws error
      }
    }

    const simId = setInterval(() => {
      setMarket((prev) => {
        const xauNext = +(prev.XAUUSD.price + (Math.random() - 0.49) * 0.4).toFixed(2);
        const wtiNext = +(prev.WTI.price + (Math.random() - 0.5) * 0.04).toFixed(2);
        const btcLive = binanceSocket?.readyState === WebSocket.OPEN;
        const btcNext = btcLive
          ? prev.BTCUSD.price
          : +(prev.BTCUSD.price + (Math.random() - 0.49) * 8.5).toFixed(2);
        return {
          XAUUSD: {
            ...prev.XAUUSD,
            prevPrice: prev.XAUUSD.price,
            price: xauNext,
            changePct: +(((xauNext - prev.XAUUSD.openPrice) / prev.XAUUSD.openPrice) * 100).toFixed(2),
          },
          BTCUSD: {
            ...prev.BTCUSD,
            prevPrice: prev.BTCUSD.price,
            price: btcNext,
            changePct: +(((btcNext - prev.BTCUSD.openPrice) / prev.BTCUSD.openPrice) * 100).toFixed(2),
          },
          WTI: {
            ...prev.WTI,
            prevPrice: prev.WTI.price,
            price: wtiNext,
            changePct: +(((wtiNext - prev.WTI.openPrice) / prev.WTI.openPrice) * 100).toFixed(2),
          },
        };
      });
    }, 1800);

    return () => {
      clearInterval(simId);
      if (tdSocket) try { tdSocket.close(); } catch { /* noop */ }
      if (binanceSocket) try { binanceSocket.close(); } catch { /* noop */ }
    };
  }, [tdApiKeyInput]);

  // Firestore real-time subscriptions + presence heartbeat
  useEffect(() => {
    const uid = user.uid;
    const writePresence = () => {
      setDoc(
        doc(db, 'online_users', uid),
        { uid, name: displayName, lastActive: serverTimestamp() },
        { merge: true }
      ).catch((err) => handleFirestoreError(err, OperationType.WRITE, `online_users/${uid}`));
    };
    writePresence();
    const hb = setInterval(writePresence, 25000);

    const unsubs = [
      onSnapshot(
        query(collection(db, 'online_users'), limit(100)),
        (snap) => {
          setOnlineUsers(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OnlineUser, 'id'>) }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'online_users')
      ),
      onSnapshot(
        query(collection(db, 'messages'), orderBy('createdAt', 'asc'), limit(80)),
        (snap) => {
          setMessages(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id'>) }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'messages')
      ),
      onSnapshot(
        query(collection(db, 'contest_participants'), limit(150)),
        (snap) => {
          setCompetitionEntries(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CompetitionEntry, 'id'>) }))
          );
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, 'contest_participants');
          showToast(getFirebaseErrorMessage(err), 'error');
        }
      ),
      onSnapshot(
        doc(db, 'contest_config', 'main'),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data() as Partial<ContestConfig>;
            setContestConfig({
              title: data.title || DEFAULT_CONTEST_CONFIG.title,
              junoLink: data.junoLink || DEFAULT_CONTEST_CONFIG.junoLink,
              accNote: data.accNote || DEFAULT_CONTEST_CONFIG.accNote,
              lockOtherTabs: Boolean(data.lockOtherTabs),
              manualWinnerIds: Array.isArray(data.manualWinnerIds) ? data.manualWinnerIds : [],
            });
          }
        },
        () => {
          // keep local defaults if config doc not yet created or restricted
        }
      ),
      onSnapshot(
        query(collection(db, 'admin_signals'), orderBy('createdAt', 'desc'), limit(60)),
        (snap) => {
          setSignals(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TradingSignal, 'id'>) }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'admin_signals')
      ),
      onSnapshot(
        query(collection(db, 'pnl_entries'), orderBy('createdAt', 'desc'), limit(100)),
        (snap) => {
          setPnlEntries(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PnlEntry, 'id'>) }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'pnl_entries')
      ),
      onSnapshot(
        query(collection(db, 'nothing_deleted'), orderBy('createdAt', 'desc'), limit(100)),
        (snap) => {
          setHistoryRecords(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NothingDeletedRecord, 'id'>) }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'nothing_deleted')
      ),
      onSnapshot(
        query(collection(db, 'testimonials'), orderBy('createdAt', 'desc'), limit(60)),
        (snap) => {
          setTestimonials(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Testimonial, 'id'>) }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'testimonials')
      ),
      onSnapshot(
        query(collection(db, 'classroom_videos'), orderBy('createdAt', 'desc'), limit(60)),
        (snap) => {
          setClassroomVideos(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ClassroomVideo, 'id'>) }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'classroom_videos')
      ),
    ];

    return () => {
      clearInterval(hb);
      unsubs.forEach((u) => u());
    };
  }, [user.uid, displayName]);

  // Auto scroll chat
  useEffect(() => {
    if (activeTab === 'chat') {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, activeTab]);

  // TradingView chart loader
  useEffect(() => {
    if (activeTab !== 'chart') return;
    const container = tvContainerRef.current;
    if (!container) return;
    container.innerHTML = '';

    const mount = () => {
      if (typeof window.TradingView?.widget === 'function' && tvContainerRef.current) {
        new window.TradingView.widget({
          container_id: 'tv_advanced_chart_react',
          autosize: true,
          symbol: tvSymbol,
          interval: tvInterval,
          theme: 'dark',
          style: '1',
          locale: 'en',
        });
      }
    };

    if (typeof window.TradingView?.widget === 'function') {
      mount();
    } else {
      const t = setTimeout(mount, 800);
      return () => clearTimeout(t);
    }
  }, [activeTab, tvSymbol, tvInterval]);

  const handleSelectTab = (tab: DashboardTab) => {
    if (
      contestConfig.lockOtherTabs &&
      !isAdminActive &&
      tab !== 'competition' &&
      tab !== 'contest-guide'
    ) {
      showToast('Fitur ini sedang dikunci selama mode fokus kontes.', 'info');
      setActiveTab('competition');
      setMobileMenuOpen(false);
      return;
    }
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    try {
      await deleteDoc(doc(db, 'online_users', user.uid));
    } catch {
      // ignore presence cleanup error
    }
    await signOut(auth);
  };

  // Competition Firestore handlers
  const saveContestConfig = async (next: ContestConfig) => {
    if (!isAdminActive) return;
    setContestConfig(next);
    try {
      await setDoc(doc(db, 'contest_config', 'main'), next, { merge: true });
      showToast('Pengaturan kontes disimpan ke Firebase.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'contest_config/main');
      showToast(getFirebaseErrorMessage(err), 'error');
    }
  };

  const addCompetitionEntry = async (
    payload: Omit<CompetitionEntry, 'id'>
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const rawDocId = String(payload.junoId || payload.login || Date.now()).trim();
      const docId = rawDocId.replace(/[^a-zA-Z0-9_-]/g, '') || String(Date.now());
      const docRef = doc(db, 'contest_participants', docId);

      const cleanEntries = Object.entries({
        ...payload,
        junoId: docId,
        ownerUid: user.uid,
        createdAt: serverTimestamp(),
      }).filter(([, value]) => value !== undefined);
      const docData = Object.fromEntries(cleanEntries);

      if (!isAdminActive) {
        const existingSnap = await getDoc(docRef);
        if (existingSnap.exists()) {
          const existing = existingSnap.data() as CompetitionEntry;
          const isOwner = existing.ownerUid === user.uid;
          const isPending = !existing.approved && existing.accountStatus === 'Pending';

          if (!isOwner) {
            const msg = `ID Akun #${docId} sudah terdaftar oleh peserta lain. Gunakan ID akun trading Anda sendiri atau hubungi Admin.`;
            showToast(msg, 'error');
            return { ok: false, error: msg };
          }
          if (!isPending) {
            const msg = `ID Akun #${docId} sudah aktif terdaftar di kontes. Hubungi Admin jika perlu memperbarui data.`;
            showToast(msg, 'error');
            return { ok: false, error: msg };
          }

          // Owner updating their own still-Pending submission
          const updateEntries = Object.entries({
            ...payload,
            junoId: docId,
            ownerUid: user.uid,
            updatedAt: serverTimestamp(),
          }).filter(([, value]) => value !== undefined);
          await updateDoc(docRef, Object.fromEntries(updateEntries));
          showToast(
            `Pendaftaran akun ${payload.name} (#${docId}) berhasil diperbarui (Pending).`,
            'success'
          );
          return { ok: true };
        }

        await setDoc(docRef, docData);
      } else {
        await setDoc(docRef, docData, { merge: true });
      }

      showToast(
        `Akun ${payload.name} (#${docId}) berhasil didaftarkan.`,
        'success'
      );
      return { ok: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'contest_participants');
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      const msg =
        code === 'permission-denied'
          ? 'Pendaftaran ditolak. Pastikan ID Akun belum dipakai peserta lain dan Anda sudah login dengan benar.'
          : getFirebaseErrorMessage(err);
      showToast(msg, 'error');
      return { ok: false, error: msg };
    }
  };

  const updateCompetitionEntry = async (
    id: string,
    payload: Partial<CompetitionEntry>
  ) => {
    if (!isAdminActive) return;
    try {
      await updateDoc(doc(db, 'contest_participants', id), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `contest_participants/${id}`);
      showToast(getFirebaseErrorMessage(err), 'error');
    }
  };

  const toggleContestAcc = async (id: string, nextApproved: boolean) => {
    if (!isAdminActive) return;
    try {
      await updateDoc(doc(db, 'contest_participants', id), {
        approved: nextApproved,
        accountStatus: nextApproved ? 'Active' : 'Pending',
      });
      showToast(
        nextApproved ? 'Status akun diubah ke Active.' : 'Status akun diubah ke Pending.',
        'success'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `contest_participants/${id}`);
      showToast(getFirebaseErrorMessage(err), 'error');
    }
  };

  const deleteCompetitionEntry = async (id: string) => {
    if (!isAdminActive) return;
    try {
      await deleteDoc(doc(db, 'contest_participants', id));
      showToast('Peserta dihapus.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `contest_participants/${id}`);
      showToast(getFirebaseErrorMessage(err), 'error');
    }
  };

  const seedDemoCompetition = async () => {
    if (!isAdminActive) return;
    const demos: Omit<CompetitionEntry, 'id'>[] = [
      {
        name: 'Reyhan_FX',
        traderName: 'Reyhan_FX',
        whatsapp: '081234000111',
        login: '900001',
        junoId: '900001',
        server: 'JunoMarkets-Live',
        currency: 'IDC',
        initial: 100000,
        balance: 112500,
        equity: 112500,
        pnl: 12500,
        returnPct: 12.5,
        accountStatus: 'Active',
        approved: true,
      },
      {
        name: 'Dimas_Gold',
        traderName: 'Dimas_Gold',
        whatsapp: '081234000222',
        login: '901145',
        junoId: '901145',
        server: 'JunoMarkets-Live',
        currency: 'USD',
        initial: 1000,
        balance: 1058,
        equity: 1058,
        pnl: 58,
        returnPct: 5.8,
        accountStatus: 'Active',
        approved: true,
      },
      {
        name: 'Nadia_Scalp',
        traderName: 'Nadia_Scalp',
        whatsapp: '081234000333',
        login: '901189',
        junoId: '901189',
        server: 'JunoMarkets-Live',
        currency: 'IDR',
        initial: 10000000,
        balance: 9650000,
        equity: 9650000,
        pnl: -350000,
        returnPct: -3.5,
        accountStatus: 'Active',
        approved: true,
      },
    ];
    for (const d of demos) {
      await addCompetitionEntry(d);
    }
  };

  // Signals handlers
  const handlePublishSignal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdminActive) return;
    try {
      await addDoc(collection(db, 'admin_signals'), {
        symbol: sigSymbol,
        pairLabel: sigSymbol,
        direction: sigDir,
        tf: sigTf,
        zone: sigZone.trim(),
        sl: sigSl.trim(),
        tp: sigTp.trim(),
        createdAt: serverTimestamp(),
      });
      setSigZone('');
      setSigSl('');
      setSigTp('');
      showToast('Signal berhasil diterbitkan.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'admin_signals');
      showToast(getFirebaseErrorMessage(err), 'error');
    }
  };

  const handleDeleteSignal = async (id: string) => {
    if (!isAdminActive) return;
    try {
      await deleteDoc(doc(db, 'admin_signals', id));
      showToast('Signal dihapus.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `admin_signals/${id}`);
      showToast(getFirebaseErrorMessage(err), 'error');
    }
  };

  // Chat handlers
  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    setChatInput('');
    try {
      await addDoc(collection(db, 'messages'), {
        uid: user.uid,
        senderName: isAdminActive ? `${displayName} (Admin)` : displayName,
        text: text.slice(0, 1000),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'messages');
      showToast(getFirebaseErrorMessage(err), 'error');
    }
  };

  const handleClearChat = async () => {
    if (!isAdminActive) return;
    try {
      await Promise.all(messages.map((m) => deleteDoc(doc(db, 'messages', m.id))));
      showToast('Semua pesan dibersihkan.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'messages');
      showToast(getFirebaseErrorMessage(err), 'error');
    }
  };

  // P&L & Nothing Deleted handlers
  const handleAddPnl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdminActive) return;
    const amt = parseFloat(pnlAmount) || 0;
    const resultStr = `${amt >= 0 ? '+' : '-'}$${Math.abs(amt).toFixed(2)}`;
    try {
      await addDoc(collection(db, 'pnl_entries'), {
        pair: pnlPair.trim(),
        amount: amt,
        note: pnlNote.trim(),
        createdAt: serverTimestamp(),
      });
      await addDoc(collection(db, 'nothing_deleted'), {
        date: new Date().toLocaleDateString('id-ID'),
        pair: pnlPair.trim(),
        note: pnlNote.trim(),
        result: resultStr,
        createdAt: serverTimestamp(),
      });
      setPnlPair('');
      setPnlAmount('');
      setPnlNote('');
      showToast('Jurnal P&L dan Nothing Deleted tersimpan.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'pnl_entries');
      showToast(getFirebaseErrorMessage(err), 'error');
    }
  };

  const handleResetPnl = async () => {
    if (!isAdminActive) return;
    try {
      await Promise.all(pnlEntries.map((e) => deleteDoc(doc(db, 'pnl_entries', e.id))));
      showToast('Daftar P&L direset.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'pnl_entries');
      showToast(getFirebaseErrorMessage(err), 'error');
    }
  };

  // Testimonials handlers
  const handleAddTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdminActive) return;
    try {
      await addDoc(collection(db, 'testimonials'), {
        user: testiUser.trim(),
        tag: testiTag.trim(),
        quote: testiQuote.trim(),
        createdAt: serverTimestamp(),
      });
      setTestiUser('');
      setTestiTag('');
      setTestiQuote('');
      showToast('Testimoni ditambahkan.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'testimonials');
      showToast(getFirebaseErrorMessage(err), 'error');
    }
  };

  // Classroom handlers
  const handleAddVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdminActive) return;
    try {
      await addDoc(collection(db, 'classroom_videos'), {
        title: vidTitle.trim(),
        url: vidUrl.trim(),
        createdAt: serverTimestamp(),
      });
      setVidTitle('');
      setVidUrl('');
      showToast('Video Classroom disimpan.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'classroom_videos');
      showToast(getFirebaseErrorMessage(err), 'error');
    }
  };

  const filteredSignals = useMemo(
    () =>
      signals.filter((s) => signalFilter === 'ALL' || s.symbol === signalFilter),
    [signals, signalFilter]
  );

  const pnlStats = useMemo(() => {
    const total = pnlEntries.reduce((sum, e) => sum + Number(e.amount || 0), 0);
    const green = pnlEntries.filter((e) => Number(e.amount || 0) >= 0).length;
    const red = pnlEntries.filter((e) => Number(e.amount || 0) < 0).length;
    const best =
      pnlEntries.length > 0
        ? Math.max(...pnlEntries.map((e) => Number(e.amount || 0)))
        : 0;
    return { total, green, red, best };
  }, [pnlEntries]);

  const navItems: {
    id: DashboardTab;
    label: string;
    icon: React.ReactNode;
    meta?: string;
  }[] = [
    { id: 'home', label: 'Home', icon: <Home className="w-4 h-4" /> },
    {
      id: 'competition',
      label: 'Competition',
      icon: <Trophy className="w-4 h-4" />,
      meta:
        isAdminActive && competitionEntries.filter((e) => !e.approved).length > 0
          ? `${competitionEntries.filter((e) => !e.approved).length} Acc`
          : '20:00',
    },
    {
      id: 'contest-guide',
      label: 'Tutorial Kontes',
      icon: <BookOpen className="w-4 h-4" />,
    },
    {
      id: 'signals',
      label: 'Signals',
      icon: <Zap className="w-4 h-4" />,
      meta: signals.length > 0 ? String(signals.length) : undefined,
    },
    { id: 'chart', label: 'Chart', icon: <BarChart3 className="w-4 h-4" /> },
    {
      id: 'classroom',
      label: 'Classroom',
      icon: <GraduationCap className="w-4 h-4" />,
      meta: classroomVideos.length > 0 ? String(classroomVideos.length) : undefined,
    },
    {
      id: 'chat',
      label: 'Chat',
      icon: <MessageSquare className="w-4 h-4" />,
      meta: onlineUsers.length > 0 ? String(onlineUsers.length) : undefined,
    },
    { id: 'pnl', label: 'My P&L', icon: <CalendarCheck className="w-4 h-4" /> },
    { id: 'news', label: 'News', icon: <Newspaper className="w-4 h-4" /> },
    {
      id: 'history',
      label: 'Nothing Deleted',
      icon: <CheckCheck className="w-4 h-4" />,
      meta: historyRecords.length > 0 ? String(historyRecords.length) : undefined,
    },
    { id: 'testimonials', label: 'Testimonials', icon: <Star className="w-4 h-4" /> },
    { id: 'partners', label: 'Partners', icon: <Handshake className="w-4 h-4" /> },
  ];

  const currentTabLabel =
    navItems.find((n) => n.id === activeTab)?.label || 'Home';

  return (
    <div className="min-h-screen bg-[#090A0D] text-zinc-100 flex flex-col lg:flex-row">
      {/* Toasts */}
      <div className="fixed bottom-5 right-5 z-[80] flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto px-4 py-3 border bg-[#111318] text-xs font-medium shadow-xl ${
              t.type === 'error'
                ? 'border-rose-500/60 text-rose-300'
                : t.type === 'info'
                  ? 'border-[#D9A436]/50 text-[#f0c35a]'
                  : 'border-emerald-500/50 text-emerald-300'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>

      {/* Mobile Header */}
      <div className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-zinc-800 bg-[#0D0F14] sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Buka menu"
            className="p-2 border border-zinc-800 text-zinc-200 cursor-pointer"
          >
            <Menu className="w-4 h-4" />
          </button>
          <img
            src="/assets/aistudio/IMG_3264_c379e2df.PNG"
            alt="Logo NMC FX"
            className="w-7 h-7 object-contain bg-black shrink-0"
          />
          <span className="font-display font-bold text-base text-white">
            no mc community
          </span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="text-xs text-rose-400 font-medium cursor-pointer"
        >
          Keluar
        </button>
      </div>

      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0D0F14] border-r border-zinc-800 flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="overflow-y-auto">
          <div className="px-5 h-16 flex items-center justify-between border-b border-zinc-800">
            <div className="inline-flex items-center gap-2.5">
              <img
                src="/assets/aistudio/IMG_3264_c379e2df.PNG"
                alt="Logo NMC FX"
                className="w-8 h-8 object-contain bg-black shrink-0"
              />
              <span className="font-display font-extrabold text-lg tracking-tight text-white">
                no mc
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3 space-y-0.5">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`w-full px-3 py-2.5 text-xs font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#D9A436]/12 text-[#D9A436] font-semibold'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.03]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.meta && (
                    <span className="font-mono text-[11px] tabular-nums text-zinc-500">
                      {item.meta}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Account & Exclusive Admin Toggle */}
        <div className="p-4 border-t border-zinc-800 space-y-3">
          {canUseAdmin && (
            <button
              type="button"
              onClick={() => {
                setAdminModeEnabled((prev) => {
                  const next = !prev;
                  showToast(
                    next
                      ? 'Mode Admin aktif (rayhanfazriel741@gmail.com).'
                      : 'Mode Admin dinonaktifkan (Pratinjau Member).',
                    'info'
                  );
                  return next;
                });
              }}
              className={`w-full px-3 py-2 border text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                isAdminActive
                  ? 'border-[#D9A436] bg-[#D9A436]/15 text-[#D9A436]'
                  : 'border-zinc-700 bg-[#090A0D] text-zinc-300 hover:border-zinc-500'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Mode Admin</span>
              </span>
              <span className="font-mono text-[10px]">
                {isAdminActive ? 'ON' : 'OFF'}
              </span>
            </button>
          )}

          <div className="space-y-0.5 px-1">
            <div className="text-xs font-semibold text-white truncate">
              {displayName}
            </div>
            <div className="text-[11px] text-zinc-500 truncate">
              {user.email}
            </div>
            {canUseAdmin && (
              <div className="text-[10px] font-medium text-[#D9A436] pt-0.5">
                Akun Pemilik / Admin
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onViewLanding}
              className="py-2 px-2 border border-zinc-800 hover:border-zinc-600 text-[11px] text-zinc-300 inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Beranda</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="py-2 px-2 border border-rose-500/40 hover:bg-rose-500/10 text-[11px] text-rose-400 inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3 h-3" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Market Bar */}
        <header className="border-b border-zinc-800 bg-[#0D0F14] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs">
            <span className="text-zinc-500">Member Area</span>
            <span className="text-zinc-700">/</span>
            <span className="font-semibold text-white">{currentTabLabel}</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs font-mono tabular-nums">
            <div className="flex items-center gap-1.5">
              <span className="text-[#D9A436] font-semibold">XAU</span>
              <span className="text-white">{market.XAUUSD.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
              <span className={market.XAUUSD.changePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                {market.XAUUSD.changePct >= 0 ? '+' : ''}
                {market.XAUUSD.changePct.toFixed(2)}%
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-zinc-400 font-semibold">BTC</span>
              <span className="text-white">{market.BTCUSD.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
              <span className={market.BTCUSD.changePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                {market.BTCUSD.changePct >= 0 ? '+' : ''}
                {market.BTCUSD.changePct.toFixed(2)}%
              </span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5">
              <span className="text-zinc-400 font-semibold">WTI</span>
              <span className="text-white">{market.WTI.price.toFixed(2)}</span>
              <span className={market.WTI.changePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                {market.WTI.changePct >= 0 ? '+' : ''}
                {market.WTI.changePct.toFixed(2)}%
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowApiModal(true)}
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 border border-zinc-700 hover:border-[#D9A436] text-zinc-300 font-sans text-[11px] cursor-pointer whitespace-nowrap"
            >
              <Plug className="w-3 h-3 text-[#D9A436]" />
              <span>{feedModeLabel}</span>
            </button>
            <span className="hidden xl:inline text-zinc-500">{clockText}</span>
          </div>
        </header>

        {/* Active View */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'home' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-5 border border-zinc-800 bg-[#111318] p-6 sm:p-8 flex flex-col items-center justify-between text-center gap-6">
                <div>
                  <div className="text-xs text-zinc-400">Selamat datang kembali</div>
                  <h1 className="font-display text-2xl font-bold text-white mt-1">
                    {displayName}
                  </h1>
                  <div className="text-xs font-mono text-[#D9A436] mt-1">
                    Sesi London &amp; New York
                  </div>
                </div>

                <SessionGlobeCanvas />

                <div className="space-y-1 text-xs text-zinc-400">
                  <div className="font-mono tabular-nums text-white">
                    {onlineUsers.length} member online
                  </div>
                  <div>Terhubung ke Firestore secara real-time</div>
                </div>
              </div>

              <div className="lg:col-span-7 flex flex-col gap-6">
                <div className="border border-zinc-800 bg-[#111318] p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display font-bold text-sm text-white">
                      Harga Pasar Utama
                    </h2>
                    <span className="text-xs text-zinc-500">{feedModeLabel}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {(
                      [
                        { sym: 'XAUUSD', label: 'Gold', pair: 'XAU/USD' },
                        { sym: 'BTCUSD', label: 'Bitcoin', pair: 'BTC/USD' },
                        { sym: 'WTI', label: 'US Oil', pair: 'WTI/USD' },
                      ] as const
                    ).map((m) => {
                      const d = market[m.sym];
                      return (
                        <button
                          key={m.sym}
                          type="button"
                          onClick={() => {
                            setSignalFilter(m.sym);
                            handleSelectTab('signals');
                          }}
                          className="p-4 border border-zinc-800 hover:border-[#D9A436]/60 bg-[#090A0D] text-left transition-colors cursor-pointer"
                        >
                          <div className="text-xs font-semibold text-white">{m.label}</div>
                          <div className="text-[11px] text-zinc-500">{m.pair}</div>
                          <div className="font-mono text-lg font-bold text-white tabular-nums mt-3">
                            {d.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </div>
                          <div
                            className={`font-mono text-xs tabular-nums mt-0.5 ${
                              d.changePct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {d.changePct >= 0 ? '+' : ''}
                            {d.changePct.toFixed(2)}%
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border border-zinc-800 bg-[#111318] p-6 space-y-4 flex-1">
                  <h2 className="font-display font-bold text-sm text-white">
                    Akses Cepat
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(
                      [
                        {
                          tab: 'competition' as DashboardTab,
                          title: 'Competition',
                          desc: 'Klasemen return & hadiah Rp 10 juta',
                        },
                        {
                          tab: 'contest-guide' as DashboardTab,
                          title: 'Tutorial Kontes',
                          desc: 'Panduan kata sandi investor iOS & Android',
                        },
                        {
                          tab: 'signals' as DashboardTab,
                          title: 'Live Signals',
                          desc: `${signals.length} setup aktif dari admin`,
                        },
                        {
                          tab: 'chat' as DashboardTab,
                          title: 'Community Chat',
                          desc: 'Diskusi real-time bersama member',
                        },
                      ]
                    ).map((q) => (
                      <button
                        key={q.tab}
                        type="button"
                        onClick={() => handleSelectTab(q.tab)}
                        className="p-4 border border-zinc-800 hover:border-zinc-600 bg-[#090A0D] text-left transition-colors cursor-pointer"
                      >
                        <div className="font-display font-semibold text-sm text-white">
                          {q.title}
                        </div>
                        <div className="text-xs text-zinc-400 mt-1">{q.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'competition' && (
            <CompetitionSection
              entries={competitionEntries}
              config={contestConfig}
              isAdminActive={isAdminActive}
              currentEmail={user.email || ''}
              onSaveConfig={saveContestConfig}
              onAddEntry={addCompetitionEntry}
              onUpdateEntry={updateCompetitionEntry}
              onToggleAcc={toggleContestAcc}
              onDeleteEntry={deleteCompetitionEntry}
              onSeedDemo={seedDemoCompetition}
              showToast={showToast}
            />
          )}

          {activeTab === 'contest-guide' && <ContestGuideSection />}

          {activeTab === 'signals' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex border border-zinc-800 bg-[#111318] p-1">
                  {(['ALL', 'XAUUSD', 'BTCUSD', 'WTI'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setSignalFilter(f)}
                      className={`px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        signalFilter === f
                          ? 'bg-[#D9A436] text-[#090A0D]'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {f === 'ALL' ? 'Semua' : f}
                    </button>
                  ))}
                </div>
                <span className="text-xs font-mono text-zinc-400 tabular-nums">
                  {filteredSignals.length} signal aktif
                </span>
              </div>

              {isAdminActive && (
                <form
                  onSubmit={handlePublishSignal}
                  className="border border-[#D9A436]/50 bg-[#111318] p-5 space-y-3"
                >
                  <div className="text-xs font-semibold text-[#D9A436]">
                    Admin: Terbitkan Signal Baru
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
                    <select
                      value={sigSymbol}
                      onChange={(e) => setSigSymbol(e.target.value)}
                      className="px-3 py-2 bg-[#090A0D] border border-zinc-700 text-white"
                    >
                      <option value="XAUUSD">XAU/USD</option>
                      <option value="BTCUSD">BTC/USD</option>
                      <option value="WTI">WTI/USD</option>
                    </select>
                    <select
                      value={sigDir}
                      onChange={(e) => setSigDir(e.target.value as 'BUY' | 'SELL')}
                      className="px-3 py-2 bg-[#090A0D] border border-zinc-700 text-white"
                    >
                      <option value="BUY">BUY</option>
                      <option value="SELL">SELL</option>
                    </select>
                    <select
                      value={sigTf}
                      onChange={(e) => setSigTf(e.target.value)}
                      className="px-3 py-2 bg-[#090A0D] border border-zinc-700 text-white"
                    >
                      <option value="M5">M5</option>
                      <option value="M15">M15</option>
                      <option value="H1">H1</option>
                      <option value="H4">H4</option>
                    </select>
                    <input
                      type="text"
                      required
                      value={sigZone}
                      onChange={(e) => setSigZone(e.target.value)}
                      placeholder="Zone (3651 - 3655)"
                      className="px-3 py-2 bg-[#090A0D] border border-zinc-700 text-white font-mono"
                    />
                    <input
                      type="text"
                      required
                      value={sigSl}
                      onChange={(e) => setSigSl(e.target.value)}
                      placeholder="SL (3645.00)"
                      className="px-3 py-2 bg-[#090A0D] border border-zinc-700 text-white font-mono"
                    />
                    <input
                      type="text"
                      required
                      value={sigTp}
                      onChange={(e) => setSigTp(e.target.value)}
                      placeholder="TP1 / TP2 / TP3"
                      className="px-3 py-2 bg-[#090A0D] border border-zinc-700 text-white font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-[#D9A436] hover:bg-[#f0c35a] text-[#090A0D] text-xs font-bold cursor-pointer"
                  >
                    Publikasikan Signal
                  </button>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredSignals.length === 0 ? (
                  <div className="md:col-span-2 border border-zinc-800 bg-[#111318] p-10 text-center text-sm text-zinc-500">
                    Belum ada signal aktif untuk filter ini.
                  </div>
                ) : (
                  filteredSignals.map((s) => (
                    <div
                      key={s.id}
                      className="border border-zinc-800 bg-[#111318] p-5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-display font-bold text-base text-white">
                          {s.pairLabel || s.symbol} · {s.tf || 'M15'}
                        </div>
                        <span
                          className={`font-mono text-xs font-bold ${
                            s.direction === 'BUY' ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {s.direction}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-3 border-t border-zinc-800 pt-3 font-mono text-xs tabular-nums">
                        <div>
                          <div className="text-zinc-500">Entry Zone</div>
                          <div className="text-white font-semibold mt-0.5">{s.zone}</div>
                        </div>
                        <div>
                          <div className="text-zinc-500">Stop Loss</div>
                          <div className="text-rose-400 font-semibold mt-0.5">{s.sl}</div>
                        </div>
                        <div>
                          <div className="text-zinc-500">Target TP</div>
                          <div className="text-emerald-400 font-semibold mt-0.5">{s.tp}</div>
                        </div>
                      </div>
                      {isAdminActive && (
                        <div className="pt-2 border-t border-zinc-800 flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleDeleteSignal(s.id)}
                            className="text-xs text-rose-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'chart' && (
            <div className="border border-zinc-800 bg-[#111318] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { sym: 'OANDA:XAUUSD', label: 'XAU/USD' },
                    { sym: 'BINANCE:BTCUSDT', label: 'BTC/USDT' },
                    { sym: 'FX:EURUSD', label: 'EUR/USD' },
                    { sym: 'TVC:USOIL', label: 'WTI Oil' },
                  ].map((item) => (
                    <button
                      key={item.sym}
                      type="button"
                      onClick={() => setTvSymbol(item.sym)}
                      className={`px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                        tvSymbol === item.sym
                          ? 'bg-[#D9A436] text-[#090A0D]'
                          : 'border border-zinc-700 text-zinc-300 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1 font-mono text-xs">
                  {[
                    { tf: '5', label: 'M5' },
                    { tf: '15', label: 'M15' },
                    { tf: '60', label: 'H1' },
                    { tf: '240', label: 'H4' },
                    { tf: 'D', label: 'D1' },
                  ].map((item) => (
                    <button
                      key={item.tf}
                      type="button"
                      onClick={() => setTvInterval(item.tf)}
                      className={`px-2.5 py-1.5 cursor-pointer ${
                        tvInterval === item.tf
                          ? 'bg-[#D9A436] text-[#090A0D] font-bold'
                          : 'border border-zinc-700 text-zinc-300 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="w-full h-[540px] bg-[#090A0D] border border-zinc-800 overflow-hidden">
                <div
                  id="tv_advanced_chart_react"
                  ref={tvContainerRef}
                  className="w-full h-full"
                />
              </div>
            </div>
          )}

          {activeTab === 'classroom' && (
            <div className="border border-zinc-800 bg-[#111318] p-6 space-y-6">
              <div>
                <div className="text-xs text-zinc-400">Edukasi Member</div>
                <h2 className="font-display text-2xl font-bold text-white mt-0.5">
                  Classroom Video
                </h2>
              </div>

              {isAdminActive && (
                <form
                  onSubmit={handleAddVideo}
                  className="border border-[#D9A436]/50 bg-[#090A0D] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs"
                >
                  <input
                    type="text"
                    required
                    value={vidTitle}
                    onChange={(e) => setVidTitle(e.target.value)}
                    placeholder="Judul Materi Video"
                    className="px-3 py-2 bg-[#111318] border border-zinc-700 text-white"
                  />
                  <input
                    type="url"
                    required
                    value={vidUrl}
                    onChange={(e) => setVidUrl(e.target.value)}
                    placeholder="URL YouTube / Video"
                    className="px-3 py-2 bg-[#111318] border border-zinc-700 text-white"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#D9A436] hover:bg-[#f0c35a] text-[#090A0D] font-bold cursor-pointer"
                  >
                    Simpan Video
                  </button>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {classroomVideos.length === 0 ? (
                  <p className="md:col-span-2 text-sm text-zinc-500">
                    Materi Classroom belum ditambahkan.
                  </p>
                ) : (
                  classroomVideos.map((v) => (
                    <div
                      key={v.id}
                      className="border border-zinc-800 bg-[#090A0D] p-5 space-y-3"
                    >
                      <h3 className="font-display font-bold text-sm text-white">
                        {v.title}
                      </h3>
                      <a
                        href={v.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-[#D9A436] hover:underline inline-flex items-center gap-1.5 break-all"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        <span>{v.url}</span>
                      </a>
                      {isAdminActive && (
                        <div>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await deleteDoc(doc(db, 'classroom_videos', v.id));
                                showToast('Video dihapus.', 'success');
                              } catch (err) {
                                handleFirestoreError(err, OperationType.DELETE, `classroom_videos/${v.id}`);
                              }
                            }}
                            className="text-xs text-rose-400 hover:underline cursor-pointer"
                          >
                            Hapus Video
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'chat' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-4 border border-zinc-800 bg-[#111318] p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                  <span className="text-xs font-semibold text-white">Member Online</span>
                  <span className="font-mono text-xs text-zinc-400 tabular-nums">
                    {onlineUsers.length}
                  </span>
                </div>
                <ul className="space-y-1.5 max-h-[380px] overflow-y-auto text-xs">
                  {onlineUsers.length === 0 ? (
                    <li className="text-zinc-500">Belum ada member terdeteksi.</li>
                  ) : (
                    onlineUsers.map((u) => (
                      <li
                        key={u.id}
                        className="px-3 py-2 border border-zinc-800 bg-[#090A0D] text-zinc-200 truncate"
                      >
                        {u.name || 'Member'}
                      </li>
                    ))
                  )}
                </ul>
              </div>

              <div className="lg:col-span-8 border border-zinc-800 bg-[#111318] p-5 flex flex-col h-[520px]">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-800">
                  <h2 className="font-display font-bold text-sm text-white">
                    Ruang Diskusi Komunitas
                  </h2>
                  {isAdminActive && messages.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearChat}
                      className="text-xs text-rose-400 hover:underline cursor-pointer"
                    >
                      Bersihkan Chat
                    </button>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto py-4 space-y-2.5 text-xs">
                  {messages.length === 0 ? (
                    <p className="text-zinc-500">Belum ada pesan. Mulai diskusi di bawah.</p>
                  ) : (
                    messages.map((m) => (
                      <div
                        key={m.id}
                        className="px-3.5 py-2.5 border border-zinc-800 bg-[#090A0D] flex items-start justify-between gap-3"
                      >
                        <div className="leading-relaxed min-w-0">
                          <span className="font-semibold text-[#D9A436]">
                            {m.senderName || 'Member'}
                          </span>
                          <span className="text-zinc-500 mx-1.5">·</span>
                          <span className="text-zinc-200 break-words">{m.text}</span>
                        </div>
                        {isAdminActive && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await deleteDoc(doc(db, 'messages', m.id));
                              } catch (err) {
                                handleFirestoreError(err, OperationType.DELETE, `messages/${m.id}`);
                              }
                            }}
                            className="text-rose-400 hover:text-rose-300 shrink-0 cursor-pointer"
                            aria-label="Hapus pesan"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                  <div ref={chatBottomRef} />
                </div>

                <form onSubmit={handleSendChat} className="pt-3 border-t border-zinc-800 flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Tulis pesan ke komunitas..."
                    className="flex-1 px-3.5 py-2.5 bg-[#090A0D] border border-zinc-700 focus:border-[#D9A436] focus:outline-none text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-[#D9A436] hover:bg-[#f0c35a] text-[#090A0D] text-xs font-bold cursor-pointer"
                  >
                    Kirim
                  </button>
                </form>
              </div>
            </div>
          )}

          {activeTab === 'pnl' && (
            <div className="border border-zinc-800 bg-[#111318] p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-5">
                <div>
                  <div className="text-xs text-zinc-400">Net Profit Bulanan</div>
                  <div
                    className={`font-mono text-3xl font-bold tabular-nums mt-1 ${
                      pnlStats.total >= 0 ? 'text-white' : 'text-rose-400'
                    }`}
                  >
                    {pnlStats.total >= 0 ? '' : '-'}${Math.abs(pnlStats.total).toFixed(2)}
                  </div>
                </div>
                {isAdminActive && pnlEntries.length > 0 && (
                  <button
                    type="button"
                    onClick={handleResetPnl}
                    className="px-3.5 py-2 border border-rose-500/50 text-rose-400 text-xs font-semibold cursor-pointer"
                  >
                    Reset P&amp;L
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="p-4 border border-zinc-800 bg-[#090A0D]">
                  <div className="font-mono text-xl font-bold text-emerald-400 tabular-nums">
                    {pnlStats.green}
                  </div>
                  <div className="text-xs text-zinc-400 mt-1">Entry Hijau</div>
                </div>
                <div className="p-4 border border-zinc-800 bg-[#090A0D]">
                  <div className="font-mono text-xl font-bold text-rose-400 tabular-nums">
                    {pnlStats.red}
                  </div>
                  <div className="text-xs text-zinc-400 mt-1">Entry Merah</div>
                </div>
                <div className="p-4 border border-zinc-800 bg-[#090A0D]">
                  <div className="font-mono text-xl font-bold text-[#D9A436] tabular-nums">
                    ${pnlStats.best.toFixed(2)}
                  </div>
                  <div className="text-xs text-zinc-400 mt-1">Entry Terbaik</div>
                </div>
              </div>

              {isAdminActive && (
                <form
                  onSubmit={handleAddPnl}
                  className="border border-[#D9A436]/50 bg-[#090A0D] p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs"
                >
                  <input
                    type="text"
                    required
                    value={pnlPair}
                    onChange={(e) => setPnlPair(e.target.value)}
                    placeholder="Pair (XAU/USD BUY)"
                    className="px-3 py-2 bg-[#111318] border border-zinc-700 text-white"
                  />
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={pnlAmount}
                    onChange={(e) => setPnlAmount(e.target.value)}
                    placeholder="Nominal USD"
                    className="px-3 py-2 bg-[#111318] border border-zinc-700 text-white font-mono"
                  />
                  <input
                    type="text"
                    value={pnlNote}
                    onChange={(e) => setPnlNote(e.target.value)}
                    placeholder="Catatan singkat"
                    className="px-3 py-2 bg-[#111318] border border-zinc-700 text-white"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#D9A436] hover:bg-[#f0c35a] text-[#090A0D] font-bold cursor-pointer"
                  >
                    Simpan Jurnal
                  </button>
                </form>
              )}

              <div className="divide-y divide-zinc-800 border-t border-b border-zinc-800">
                {pnlEntries.length === 0 ? (
                  <p className="py-8 text-center text-sm text-zinc-500">
                    Belum ada catatan P&amp;L.
                  </p>
                ) : (
                  pnlEntries.map((e) => (
                    <div
                      key={e.id}
                      className="py-3 px-2 flex items-center justify-between gap-4 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-white">{e.pair}</span>
                        {e.note && <span className="text-zinc-400"> · {e.note}</span>}
                      </div>
                      <span
                        className={`font-mono font-bold tabular-nums ${
                          Number(e.amount) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {Number(e.amount) >= 0 ? '+' : '-'}${Math.abs(Number(e.amount)).toFixed(2)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'news' && (
            <div className="border border-zinc-800 bg-[#111318] p-6 space-y-4">
              <div>
                <div className="text-xs text-zinc-400">Kalender Ekonomi</div>
                <h2 className="font-display text-2xl font-bold text-white mt-0.5">
                  Berita USD Berdampak Tinggi
                </h2>
              </div>
              <div className="divide-y divide-zinc-800 border-t border-b border-zinc-800">
                {[
                  {
                    event: 'Non-Farm Employment Change (NFP)',
                    impact: 'High Impact',
                    time: '20:30 WIB',
                    note: 'Potensi volatilitas ekstrem pada XAU/USD dan pasangan USD utama.',
                  },
                  {
                    event: 'Consumer Price Index (CPI m/m)',
                    impact: 'High Impact',
                    time: '19:30 WIB',
                    note: 'Kurangi ukuran lot dan hindari entry beberapa menit sebelum rilis.',
                  },
                  {
                    event: 'FOMC Statement & Interest Rate',
                    impact: 'High Impact',
                    time: '01:00 WIB',
                    note: 'Tunggu struktur harga stabil setelah konferensi pers selesai.',
                  },
                ].map((n) => (
                  <div
                    key={n.event}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="space-y-0.5">
                      <div className="text-sm font-semibold text-white">{n.event}</div>
                      <div className="text-xs text-zinc-400">
                        <span className="text-rose-400 font-medium">{n.impact}</span> · {n.note}
                      </div>
                    </div>
                    <span className="font-mono text-xs text-[#D9A436] tabular-nums shrink-0">
                      {n.time}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="border border-zinc-800 bg-[#111318] p-6 space-y-5">
              <div>
                <div className="text-xs text-zinc-400">Buku Besar Transparan</div>
                <h2 className="font-display text-2xl font-bold text-white mt-0.5">
                  Nothing Deleted Ledger
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-zinc-800 text-zinc-400 font-medium">
                      <th className="py-3 px-3">Tanggal</th>
                      <th className="py-3 px-3">Pair</th>
                      <th className="py-3 px-3">Catatan</th>
                      <th className="py-3 px-3 text-right">Hasil</th>
                      {isAdminActive && <th className="py-3 px-3 text-right">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/80 font-mono tabular-nums">
                    {historyRecords.length === 0 ? (
                      <tr>
                        <td
                          colSpan={isAdminActive ? 5 : 4}
                          className="py-10 text-center text-zinc-500 font-sans"
                        >
                          Belum ada riwayat transaksi tercatat.
                        </td>
                      </tr>
                    ) : (
                      historyRecords.map((r) => (
                        <tr key={r.id}>
                          <td className="py-3 px-3 text-zinc-400">
                            {r.date || formatTimestamp(r.createdAt)}
                          </td>
                          <td className="py-3 px-3 text-white font-semibold">{r.pair || '-'}</td>
                          <td className="py-3 px-3 text-zinc-300 font-sans">{r.note || '-'}</td>
                          <td className="py-3 px-3 text-right font-bold text-[#D9A436]">
                            {r.result || '-'}
                          </td>
                          {isAdminActive && (
                            <td className="py-3 px-3 text-right">
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await deleteDoc(doc(db, 'nothing_deleted', r.id));
                                    showToast('Riwayat dihapus.', 'success');
                                  } catch (err) {
                                    handleFirestoreError(err, OperationType.DELETE, `nothing_deleted/${r.id}`);
                                  }
                                }}
                                className="text-rose-400 hover:text-rose-300 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'testimonials' && (
            <div className="border border-zinc-800 bg-[#111318] p-6 space-y-6">
              <div>
                <div className="text-xs text-zinc-400">Ulasan Member</div>
                <h2 className="font-display text-2xl font-bold text-white mt-0.5">
                  Testimonials
                </h2>
              </div>

              {isAdminActive && (
                <form
                  onSubmit={handleAddTestimonial}
                  className="border border-[#D9A436]/50 bg-[#090A0D] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs"
                >
                  <input
                    type="text"
                    required
                    value={testiUser}
                    onChange={(e) => setTestiUser(e.target.value)}
                    placeholder="Username Telegram"
                    className="px-3 py-2 bg-[#111318] border border-zinc-700 text-white"
                  />
                  <input
                    type="text"
                    value={testiTag}
                    onChange={(e) => setTestiTag(e.target.value)}
                    placeholder="Hasil (cth: +$420)"
                    className="px-3 py-2 bg-[#111318] border border-zinc-700 text-white"
                  />
                  <textarea
                    rows={2}
                    required
                    value={testiQuote}
                    onChange={(e) => setTestiQuote(e.target.value)}
                    placeholder="Pesan testimoni..."
                    className="sm:col-span-2 px-3 py-2 bg-[#111318] border border-zinc-700 text-white"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 px-4 py-2.5 bg-[#D9A436] hover:bg-[#f0c35a] text-[#090A0D] font-bold cursor-pointer"
                  >
                    Publikasikan Testimoni
                  </button>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {testimonials.length === 0 ? (
                  <p className="md:col-span-2 text-sm text-zinc-500">
                    Belum ada testimoni tersimpan.
                  </p>
                ) : (
                  testimonials.map((t) => (
                    <div
                      key={t.id}
                      className="border border-zinc-800 bg-[#090A0D] p-5 space-y-3"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#D9A436]">{t.user}</span>
                        {t.tag && (
                          <span className="font-mono text-emerald-400">{t.tag}</span>
                        )}
                      </div>
                      <p className="text-sm text-zinc-300 leading-relaxed">{t.quote}</p>
                      {isAdminActive && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await deleteDoc(doc(db, 'testimonials', t.id));
                              showToast('Testimoni dihapus.', 'success');
                            } catch (err) {
                              handleFirestoreError(err, OperationType.DELETE, `testimonials/${t.id}`);
                            }
                          }}
                          className="text-xs text-rose-400 hover:underline cursor-pointer"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'partners' && (
            <div className="border border-zinc-800 bg-[#111318] p-8 max-w-xl mx-auto text-center space-y-5">
              <h2 className="font-display text-2xl font-bold text-white">
                no mc community Partners
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Bagikan tautan resmi Telegram komunitas atau pindai kode QR di bawah ini.
              </p>
              {qrUrl && (
                <div className="w-40 h-40 bg-white p-2 mx-auto">
                  <img
                    src={qrUrl}
                    alt="QR Code Telegram @nmcfx123"
                    className="w-full h-full object-contain"
                  />
                </div>
              )}
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(TELEGRAM_URL);
                    showToast('Tautan Telegram disalin.', 'success');
                  }}
                  className="px-5 py-2.5 bg-[#D9A436] hover:bg-[#f0c35a] text-[#090A0D] text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Link Telegram</span>
                </button>
                <a
                  href={TELEGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 border border-zinc-700 hover:border-zinc-500 text-xs font-semibold text-white inline-flex items-center gap-2"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buka Telegram</span>
                </a>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Twelve Data WS Modal */}
      {showApiModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#111318] border border-zinc-700 p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display font-bold text-base text-white">
                  Pengaturan Feed Harga WebSocket
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Opsional: masukkan API key Twelve Data untuk harga spot langsung.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowApiModal(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              value={tdApiKeyInput}
              onChange={(e) => setTdApiKeyInput(e.target.value)}
              placeholder="API Key Twelve Data"
              className="w-full px-3.5 py-2.5 bg-[#090A0D] border border-zinc-700 text-xs text-white font-mono"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  localStorage.setItem('nmc_td_apikey', tdApiKeyInput.trim());
                  setShowApiModal(false);
                  showToast('Pengaturan feed harga diperbarui.', 'success');
                }}
                className="flex-1 py-2.5 bg-[#D9A436] text-[#090A0D] text-xs font-bold cursor-pointer"
              >
                Simpan
              </button>
              <button
                type="button"
                onClick={() => {
                  localStorage.removeItem('nmc_td_apikey');
                  setTdApiKeyInput('');
                  setShowApiModal(false);
                  showToast('Feed dikembalikan ke default.', 'info');
                }}
                className="px-4 py-2.5 border border-zinc-700 text-xs text-zinc-300 cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
