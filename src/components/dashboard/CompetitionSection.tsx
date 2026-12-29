import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Lock,
  LockOpen,
  Percent,
  Plus,
  RotateCcw,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import type { CompetitionEntry, ContestConfig, EnrichedCompetitionEntry } from '../../types';
import {
  formatAccountAmount,
  formatSignedPct,
  getOrderedCompetitionEntries,
  maskAccountId,
} from '../../utils/formatters';

interface CompetitionSectionProps {
  entries: CompetitionEntry[];
  config: ContestConfig;
  isAdminActive: boolean;
  currentEmail: string;
  onSaveConfig: (next: ContestConfig) => Promise<void>;
  onAddEntry: (payload: Omit<CompetitionEntry, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  onUpdateEntry: (id: string, payload: Partial<CompetitionEntry>) => Promise<void>;
  onToggleAcc: (id: string, nextApproved: boolean) => Promise<void>;
  onDeleteEntry: (id: string) => Promise<void>;
  onSeedDemo: () => Promise<void>;
  showToast: (message: string, type?: 'success' | 'info' | 'error') => void;
}

function getStatusClasses(statusLabel: string): string {
  const st = statusLabel.toLowerCase();
  if (st === 'active') return 'text-emerald-400';
  if (st === 'auth failed') return 'text-rose-400';
  return 'text-amber-300';
}

export const CompetitionSection: React.FC<CompetitionSectionProps> = ({
  entries,
  config,
  isAdminActive,
  currentEmail,
  onSaveConfig,
  onAddEntry,
  onUpdateEntry,
  onToggleAcc,
  onDeleteEntry,
  onSeedDemo,
  showToast,
}) => {
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [editingEntry, setEditingEntry] = useState<EnrichedCompetitionEntry | null>(null);
  const [editingRank, setEditingRank] = useState<string>('');

  // Config draft state synced when user edits
  const [cfgTitle, setCfgTitle] = useState(config.title);
  const [cfgJunoLink, setCfgJunoLink] = useState(config.junoLink);
  const [cfgAccNote, setCfgAccNote] = useState(config.accNote);

  // Registration modal fields
  const [regName, setRegName] = useState('');
  const [regWa, setRegWa] = useState('');
  const [regEmail, setRegEmail] = useState(currentEmail);
  const [regLogin, setRegLogin] = useState('');
  const [regServer, setRegServer] = useState('JunoMarkets-Live');
  const [regInvPass, setRegInvPass] = useState('');
  const [regCurrency, setRegCurrency] = useState('IDC');
  const [regDeposit, setRegDeposit] = useState('1000');
  const [regError, setRegError] = useState('');
  const [isSubmittingReg, setIsSubmittingReg] = useState(false);

  // Admin add participant form
  const [admName, setAdmName] = useState('');
  const [admWa, setAdmWa] = useState('');
  const [admLogin, setAdmLogin] = useState('');
  const [admServer, setAdmServer] = useState('JunoMarkets-Live');
  const [admCurrency, setAdmCurrency] = useState('IDC');
  const [admInitial, setAdmInitial] = useState('1000');
  const [admBalance, setAdmBalance] = useState('1100');
  const [admReturnPct, setAdmReturnPct] = useState('');
  const [admStatus, setAdmStatus] = useState('Active');

  // Edit modal fields
  const [editName, setEditName] = useState('');
  const [editReturnPct, setEditReturnPct] = useState('0');
  const [editBalance, setEditBalance] = useState('0');
  const [editStatus, setEditStatus] = useState('Active');

  const orderedEntries = useMemo(
    () => getOrderedCompetitionEntries(entries, config.manualWinnerIds),
    [entries, config.manualWinnerIds]
  );

  const myIndex = useMemo(() => {
    const emailLower = currentEmail.toLowerCase();
    if (!emailLower) return -1;
    return orderedEntries.findIndex(
      (x) => String(x.email || '').toLowerCase() === emailLower
    );
  }, [orderedEntries, currentEmail]);

  const myEntry = myIndex !== -1 ? orderedEntries[myIndex] : null;

  const openEditModal = (entry: EnrichedCompetitionEntry, rankNumber: number) => {
    setEditingEntry(entry);
    setEditName(entry.name);
    setEditReturnPct(String(entry.returnPct));
    setEditBalance(String(entry.equity));
    setEditStatus(entry.accountStatus);
    setEditingRank(String(rankNumber));
  };

  const pendingEntries = useMemo(
    () => orderedEntries.filter((item) => !item.approved),
    [orderedEntries]
  );

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingReg) return;
    setRegError('');
    setIsSubmittingReg(true);
    try {
      const loginId = regLogin.trim();
      const initial = parseFloat(regDeposit) || 1000;
      const result = await onAddEntry({
        name: regName.trim(),
        traderName: regName.trim(),
        whatsapp: regWa.trim(),
        email: regEmail.trim(),
        login: loginId,
        junoId: loginId,
        investorPassword: regInvPass.trim(),
        server: regServer.trim(),
        currency: regCurrency,
        initial,
        balance: initial,
        equity: initial,
        pnl: 0,
        returnPct: 0,
        accountStatus: 'Pending',
        approved: false,
      });
      if (!result.ok) {
        if (result.error) setRegError(result.error);
        return;
      }
      setShowRegisterModal(false);
      setRegName('');
      setRegWa('');
      setRegLogin('');
      setRegInvPass('');
      setRegError('');
    } finally {
      setIsSubmittingReg(false);
    }
  };

  const handleAdminAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const loginId = admLogin.trim();
    const initial = parseFloat(admInitial) || 1000;
    const balance = parseFloat(admBalance) || initial;
    const computedPct =
      admReturnPct.trim() !== '' && Number.isFinite(parseFloat(admReturnPct))
        ? +parseFloat(admReturnPct).toFixed(2)
        : initial > 0
          ? +(((balance - initial) / initial) * 100).toFixed(2)
          : 0;
    await onAddEntry({
      name: admName.trim(),
      traderName: admName.trim(),
      whatsapp: admWa.trim(),
      login: loginId,
      junoId: loginId,
      server: admServer.trim(),
      currency: admCurrency,
      initial,
      balance,
      equity: balance,
      pnl: +(balance - initial).toFixed(2),
      returnPct: computedPct,
      accountStatus: admStatus,
      approved: admStatus === 'Active',
    });
    setAdmName('');
    setAdmWa('');
    setAdmLogin('');
    setAdmReturnPct('');
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEntry) return;
    const parsedPct = parseFloat(editReturnPct);
    const parsedBal = parseFloat(editBalance);
    const payload: Partial<CompetitionEntry> = {
      name: editName.trim(),
      traderName: editName.trim(),
      returnPct: Number.isFinite(parsedPct) ? +parsedPct.toFixed(2) : 0,
      profitPct: Number.isFinite(parsedPct) ? +parsedPct.toFixed(2) : 0,
      accountStatus: editStatus,
      approved: editStatus === 'Active',
    };
    if (Number.isFinite(parsedBal)) {
      payload.balance = +parsedBal.toFixed(2);
      payload.equity = +parsedBal.toFixed(2);
    }
    await onUpdateEntry(editingEntry.id, payload);

    const targetRank = parseInt(editingRank, 10);
    if (Number.isFinite(targetRank) && targetRank >= 1) {
      const ids = orderedEntries.map((x) => x.id);
      const curIdx = ids.indexOf(editingEntry.id);
      if (curIdx !== -1) {
        ids.splice(curIdx, 1);
        ids.splice(Math.min(ids.length, targetRank - 1), 0, editingEntry.id);
        await onSaveConfig({ ...config, manualWinnerIds: ids });
      }
    }

    setEditingEntry(null);
    showToast(`Data ${editName.trim()} berhasil diperbarui.`, 'success');
  };

  const handleMoveRank = async (entryId: string, delta: number) => {
    const ids = orderedEntries.map((e) => e.id);
    const idx = ids.indexOf(entryId);
    if (idx === -1) return;
    const target = Math.max(0, Math.min(ids.length - 1, idx + delta));
    if (target === idx) return;
    const [moved] = ids.splice(idx, 1);
    ids.splice(target, 0, moved);
    await onSaveConfig({ ...config, manualWinnerIds: ids });
    showToast(`Peringkat dipindahkan ke #${target + 1}.`, 'success');
  };

  const prizes = [
    { rank: 'Juara 1', amount: 'Rp 5.000.000' },
    { rank: 'Juara 2', amount: 'Rp 3.000.000' },
    { rank: 'Juara 3', amount: 'Rp 1.000.000' },
    { rank: 'Juara 4', amount: 'Rp 500.000' },
    { rank: 'Juara 5', amount: 'Rp 500.000' },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="border border-zinc-800 bg-[#111318] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="text-xs text-[#D9A436] font-medium">
            Trading Competition · Pembaruan Harian 20:00 WIB
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {config.title}
          </h2>
          <p className="text-sm text-zinc-400 max-w-2xl leading-relaxed">
            {config.accNote}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setRegEmail(currentEmail);
            setRegError('');
            setShowRegisterModal(true);
          }}
          className="px-5 py-3 bg-[#D9A436] hover:bg-[#f0c35a] text-[#090A0D] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Daftarkan Akun Trading</span>
        </button>
      </div>

      {/* Admin Controls */}
      {isAdminActive && (
        <div className="border border-[#D9A436]/50 bg-[#111318] p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
            <div>
              <div className="text-xs font-semibold text-[#D9A436]">Panel Admin Kontes</div>
              <h3 className="font-display text-base font-bold text-white mt-0.5">
                Pengaturan Klasemen, Persentase &amp; Akses Fitur
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  onSaveConfig({
                    ...config,
                    lockOtherTabs: !config.lockOtherTabs,
                  })
                }
                className={`px-3.5 py-2 border text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                  config.lockOtherTabs
                    ? 'border-rose-500/60 bg-rose-500/15 text-rose-300'
                    : 'border-zinc-700 bg-[#090A0D] text-zinc-200 hover:border-zinc-500'
                }`}
              >
                {config.lockOtherTabs ? (
                  <Lock className="w-3.5 h-3.5" />
                ) : (
                  <LockOpen className="w-3.5 h-3.5" />
                )}
                <span>Lock Fitur Lain: {config.lockOtherTabs ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => onSaveConfig({ ...config, manualWinnerIds: [] })}
                className="px-3.5 py-2 border border-zinc-700 bg-[#090A0D] hover:border-[#D9A436] text-xs font-semibold text-zinc-200 inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#D9A436]" />
                <span>Auto Ranking (%)</span>
              </button>

              <button
                type="button"
                onClick={onSeedDemo}
                className="px-3.5 py-2 border border-zinc-700 bg-[#090A0D] hover:border-zinc-500 text-xs font-semibold text-zinc-200 transition-colors cursor-pointer whitespace-nowrap"
              >
                + Tambah Contoh Data
              </button>
            </div>
          </div>

          {/* Contest Config Inputs */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs items-end">
            <div className="space-y-1">
              <label className="text-zinc-400">Judul Kontes</label>
              <input
                type="text"
                value={cfgTitle}
                onChange={(e) => setCfgTitle(e.target.value)}
                className="w-full px-3 py-2 bg-[#090A0D] border border-zinc-700 focus:border-[#D9A436] focus:outline-none text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-zinc-400">Link Broker / Telegram</label>
              <input
                type="text"
                value={cfgJunoLink}
                onChange={(e) => setCfgJunoLink(e.target.value)}
                className="w-full px-3 py-2 bg-[#090A0D] border border-zinc-700 focus:border-[#D9A436] focus:outline-none text-white font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-zinc-400">Catatan Konfirmasi</label>
              <input
                type="text"
                value={cfgAccNote}
                onChange={(e) => setCfgAccNote(e.target.value)}
                className="w-full px-3 py-2 bg-[#090A0D] border border-zinc-700 focus:border-[#D9A436] focus:outline-none text-white"
              />
            </div>
            <button
              type="button"
              onClick={() =>
                onSaveConfig({
                  ...config,
                  title: cfgTitle.trim() || 'Trading Kontes NMC FX',
                  junoLink: cfgJunoLink.trim(),
                  accNote: cfgAccNote.trim(),
                })
              }
              className="px-4 py-2 bg-[#D9A436] hover:bg-[#f0c35a] text-[#090A0D] font-bold transition-colors cursor-pointer"
            >
              Simpan Pengaturan
            </button>
          </div>

          {/* Admin Add Participant Form */}
          <form
            onSubmit={handleAdminAddSubmit}
            className="border-t border-zinc-800 pt-5 space-y-3"
          >
            <div className="text-xs font-semibold text-zinc-300">
              Tambah / Update Peserta Secara Manual
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
              <input
                type="text"
                required
                value={admName}
                onChange={(e) => setAdmName(e.target.value)}
                placeholder="Nama Trader"
                className="px-3 py-2 bg-[#090A0D] border border-zinc-700 text-white"
              />
              <input
                type="text"
                value={admWa}
                onChange={(e) => setAdmWa(e.target.value)}
                placeholder="No WhatsApp"
                className="px-3 py-2 bg-[#090A0D] border border-zinc-700 text-white font-mono"
              />
              <input
                type="text"
                required
                value={admLogin}
                onChange={(e) => setAdmLogin(e.target.value)}
                placeholder="ID Akun (cth: 204512)"
                className="px-3 py-2 bg-[#090A0D] border border-zinc-700 text-white font-mono"
              />
              <input
                type="text"
                required
                value={admServer}
                onChange={(e) => setAdmServer(e.target.value)}
                placeholder="Server"
                className="px-3 py-2 bg-[#090A0D] border border-zinc-700 text-white"
              />
              <select
                value={admCurrency}
                onChange={(e) => setAdmCurrency(e.target.value)}
                className="px-3 py-2 bg-[#090A0D] border border-zinc-700 text-white font-mono"
              >
                <option value="USD">USD</option>
                <option value="IDC">IDC (Cent)</option>
                <option value="USC">USC (Cent)</option>
                <option value="CENT">CENT</option>
                <option value="IDR">IDR</option>
              </select>
              <input
                type="number"
                step="0.01"
                required
                value={admInitial}
                onChange={(e) => setAdmInitial(e.target.value)}
                placeholder="Modal Awal"
                className="px-3 py-2 bg-[#090A0D] border border-zinc-700 text-white font-mono"
              />
              <input
                type="number"
                step="0.01"
                required
                value={admBalance}
                onChange={(e) => setAdmBalance(e.target.value)}
                placeholder="Equity / Saldo"
                className="px-3 py-2 bg-[#090A0D] border border-zinc-700 text-white font-mono"
              />
              <input
                type="number"
                step="0.01"
                value={admReturnPct}
                onChange={(e) => setAdmReturnPct(e.target.value)}
                placeholder="Return % (opsional)"
                className="px-3 py-2 bg-[#090A0D] border border-zinc-700 text-white font-mono"
              />
              <select
                value={admStatus}
                onChange={(e) => setAdmStatus(e.target.value)}
                className="px-3 py-2 bg-[#090A0D] border border-zinc-700 text-white"
              >
                <option value="Active">Active</option>
                <option value="Pending">Pending</option>
                <option value="Auth Failed">Auth Failed</option>
              </select>
              <button
                type="submit"
                className="px-4 py-2 bg-[#D9A436] hover:bg-[#f0c35a] text-[#090A0D] font-bold transition-colors cursor-pointer"
              >
                Simpan Peserta
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Personal Member Stats Card */}
      {myEntry && (
        <div className="border border-zinc-800 bg-[#111318] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs text-zinc-400">Statistik Akun Saya</div>
              <h3 className="font-display font-bold text-base text-white">{myEntry.name}</h3>
            </div>
            <span className={`text-xs font-semibold ${getStatusClasses(myEntry.accountStatus)}`}>
              Status: {myEntry.accountStatus}
            </span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 border-t border-zinc-800 pt-4 font-mono tabular-nums">
            <div>
              <div className="text-xs text-zinc-500">Equity / Saldo</div>
              <div className="text-lg font-bold text-white mt-0.5">
                {formatAccountAmount(myEntry.equity, myEntry.currency)}
              </div>
            </div>
            <div>
              <div className="text-xs text-zinc-500">P&amp;L</div>
              <div
                className={`text-lg font-bold mt-0.5 ${
                  myEntry.pnl > 0
                    ? 'text-emerald-400'
                    : myEntry.pnl < 0
                      ? 'text-rose-400'
                      : 'text-zinc-200'
                }`}
              >
                {formatAccountAmount(myEntry.pnl, myEntry.currency, true)}
              </div>
            </div>
            <div>
              <div className="text-xs text-zinc-500">Return (%)</div>
              <div className="text-lg font-bold text-[#D9A436] mt-0.5">
                {formatSignedPct(myEntry.returnPct)}
              </div>
            </div>
            <div>
              <div className="text-xs text-zinc-500">Peringkat</div>
              <div className="text-lg font-bold text-white mt-0.5">
                #{myIndex + 1} dari {orderedEntries.length}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Podium 1 - 5 */}
      <div className="border border-zinc-800 bg-[#111318] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-base text-white inline-flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#D9A436]" />
            <span>Podium Pemenang (1–5)</span>
          </h3>
          <span className="text-xs font-mono text-zinc-500">
            {config.manualWinnerIds.length > 0 ? 'Mode Manual' : 'Auto Return (%)'}
          </span>
        </div>

        <div className="divide-y divide-zinc-800 border-t border-b border-zinc-800">
          {[0, 1, 2, 3, 4].map((i) => {
            const item = orderedEntries[i];
            return (
              <div
                key={i}
                className={`py-3.5 px-3 flex items-center justify-between gap-4 ${
                  i === 0 ? 'bg-[#D9A436]/[0.06]' : ''
                }`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span
                    className={`font-mono text-sm font-bold tabular-nums w-8 shrink-0 ${
                      i === 0 ? 'text-[#D9A436]' : 'text-zinc-400'
                    }`}
                  >
                    #{i + 1}
                  </span>
                  <span
                    className={`font-display font-semibold text-sm truncate ${
                      item ? 'text-white' : 'text-zinc-500'
                    }`}
                  >
                    {item ? item.name : 'Slot kosong'}
                  </span>
                </div>

                <div className="flex items-center gap-4 shrink-0 font-mono text-sm tabular-nums">
                  <span
                    className={`font-bold ${
                      !item
                        ? 'text-zinc-600'
                        : item.returnPct > 0
                          ? 'text-emerald-400'
                          : item.returnPct < 0
                            ? 'text-rose-400'
                            : 'text-zinc-300'
                    }`}
                  >
                    {item ? formatSignedPct(item.returnPct) : '0.00%'}
                  </span>
                  {item && (
                    <span className={`text-xs font-sans font-medium ${getStatusClasses(item.accountStatus)}`}>
                      {item.accountStatus}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Admin Pending Approval Queue */}
      {isAdminActive && pendingEntries.length > 0 && (
        <div className="border border-amber-500/50 bg-[#111318] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-amber-300">
                Menunggu Persetujuan Admin
              </div>
              <h3 className="font-display font-bold text-base text-white">
                {pendingEntries.length} Akun Member Siap Di-Acc Active
              </h3>
            </div>
          </div>
          <div className="divide-y divide-zinc-800 border-t border-b border-zinc-800">
            {pendingEntries.map((item) => (
              <div
                key={item.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="font-semibold text-white">
                    {item.name} · <span className="font-mono text-[#D9A436]">#{item.junoId || item.id}</span>
                  </div>
                  <div className="text-zinc-400 font-mono">
                    {item.server || '-'} · {item.whatsapp || 'Tanpa WA'} · {item.email || '-'}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleAcc(item.id, true)}
                    className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-[#090A0D] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Acc Active</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteEntry(item.id)}
                    className="px-3 py-2 border border-rose-500/50 text-rose-400 hover:bg-rose-500/10 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Live Klasemen Table */}
      <div className="border border-zinc-800 bg-[#111318] p-6 space-y-4">
        <h3 className="font-display font-bold text-base text-white">
          Klasemen Return Lengkap
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-400 font-medium">
                <th className="py-3 px-3">Rank</th>
                <th className="py-3 px-3">Nama</th>
                <th className="py-3 px-3">ID Akun</th>
                <th className="py-3 px-3 text-right">Return (%)</th>
                <th className="py-3 px-3">Status</th>
                {isAdminActive && <th className="py-3 px-3 text-right">Aksi Admin</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80 font-mono tabular-nums">
              {orderedEntries.length === 0 ? (
                <tr>
                  <td
                    colSpan={isAdminActive ? 6 : 5}
                    className="py-10 text-center text-zinc-500 font-sans"
                  >
                    Belum ada peserta terdaftar. Klik &ldquo;Daftarkan Akun Trading&rdquo; untuk memulai.
                  </td>
                </tr>
              ) : (
                orderedEntries.map((item, idx) => {
                  const displayId = isAdminActive
                    ? item.junoId || item.login || item.id
                    : maskAccountId(item.junoId || item.login || item.id);
                  return (
                    <tr key={item.id} className="hover:bg-white/[0.025] transition-colors">
                      <td
                        className={`py-3 px-3 font-bold ${
                          idx < 5 ? 'text-[#D9A436]' : 'text-zinc-400'
                        }`}
                      >
                        #{idx + 1}
                      </td>
                      <td className="py-3 px-3 font-sans">
                        <div className="font-semibold text-white">{item.name}</div>
                        {isAdminActive && item.whatsapp && (
                          <div className="text-[11px] font-mono text-zinc-400">
                            WA: {item.whatsapp}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-zinc-400">{displayId}</td>
                      <td
                        className={`py-3 px-3 text-right font-bold ${
                          item.returnPct > 0
                            ? 'text-emerald-400'
                            : item.returnPct < 0
                              ? 'text-rose-400'
                              : 'text-zinc-300'
                        }`}
                      >
                        {formatSignedPct(item.returnPct)}
                      </td>
                      <td className="py-3 px-3 font-sans">
                        <span className={`font-medium ${getStatusClasses(item.accountStatus)}`}>
                          {item.accountStatus}
                        </span>
                      </td>
                      {isAdminActive && (
                        <td className="py-3 px-3 text-right whitespace-nowrap font-sans">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleMoveRank(item.id, -1)}
                              title="Naikkan peringkat"
                              className="p-1.5 border border-zinc-700 hover:border-zinc-500 text-zinc-300 hover:text-white cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveRank(item.id, 1)}
                              title="Turunkan peringkat"
                              className="p-1.5 border border-zinc-700 hover:border-zinc-500 text-zinc-300 hover:text-white cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(item, idx + 1)}
                              className="px-2.5 py-1.5 border border-[#D9A436]/50 text-[#D9A436] hover:bg-[#D9A436]/10 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Percent className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleAcc(item.id, !item.approved)}
                              className="px-2.5 py-1.5 border border-zinc-700 hover:border-zinc-500 text-zinc-200 inline-flex items-center gap-1 cursor-pointer"
                            >
                              {item.approved ? (
                                <Clock className="w-3 h-3 text-amber-300" />
                              ) : (
                                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                              )}
                              <span>{item.approved ? 'Pending' : 'Acc'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteEntry(item.id)}
                              title="Hapus peserta"
                              className="p-1.5 border border-rose-500/40 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Prize Pool */}
      <div className="border border-zinc-800 bg-[#111318] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display font-bold text-base text-white">
            Hadiah Trading Kontes
          </h3>
          <span className="text-xs text-zinc-400">
            Periode: Minggu ke-3 &amp; ke-4 Akhir Tahun
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {prizes.map((p, idx) => (
            <div
              key={p.rank}
              className={`p-4 border bg-[#090A0D] ${
                idx === 0 ? 'border-[#D9A436]/60' : 'border-zinc-800'
              }`}
            >
              <div className="text-xs text-zinc-400">{p.rank}</div>
              <div className="font-mono font-bold text-base text-white tabular-nums mt-1">
                {p.amount}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Registration Modal */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#111318] border border-zinc-700 p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-lg text-white">
                  Daftar Akun Trading Kontes
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Pembaruan return otomatis setiap pukul 20:00 WIB.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRegError('');
                  setShowRegisterModal(false);
                }}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleRegisterSubmit} className="space-y-3 text-xs">
              <input
                type="text"
                required
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="Nama Trader"
                className="w-full px-3.5 py-2.5 bg-[#090A0D] border border-zinc-700 text-white"
              />
              <input
                type="tel"
                required
                value={regWa}
                onChange={(e) => setRegWa(e.target.value)}
                placeholder="No WhatsApp (cth: 081234567890)"
                className="w-full px-3.5 py-2.5 bg-[#090A0D] border border-zinc-700 text-white font-mono"
              />
              <input
                type="email"
                required
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="Email sesuai akun login"
                className="w-full px-3.5 py-2.5 bg-[#090A0D] border border-zinc-700 text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={regLogin}
                  onChange={(e) => setRegLogin(e.target.value)}
                  placeholder="ID Akun (cth: 204512)"
                  className="w-full px-3.5 py-2.5 bg-[#090A0D] border border-zinc-700 text-white font-mono"
                />
                <input
                  type="text"
                  required
                  value={regServer}
                  onChange={(e) => setRegServer(e.target.value)}
                  placeholder="Server"
                  className="w-full px-3.5 py-2.5 bg-[#090A0D] border border-zinc-700 text-white"
                />
              </div>
              <input
                type="password"
                required
                value={regInvPass}
                onChange={(e) => setRegInvPass(e.target.value)}
                placeholder="Kata Sandi Investor (hanya-baca)"
                className="w-full px-3.5 py-2.5 bg-[#090A0D] border border-zinc-700 text-white font-mono"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={regCurrency}
                  onChange={(e) => setRegCurrency(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#090A0D] border border-zinc-700 text-white font-mono"
                >
                  <option value="USD">USD</option>
                  <option value="IDC">IDC (Cent)</option>
                  <option value="USC">USC (Cent)</option>
                  <option value="CENT">CENT</option>
                  <option value="IDR">IDR</option>
                </select>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={regDeposit}
                  onChange={(e) => setRegDeposit(e.target.value)}
                  placeholder="Modal Awal"
                  className="w-full px-3.5 py-2.5 bg-[#090A0D] border border-zinc-700 text-white font-mono"
                />
              </div>
              {regError && (
                <div className="p-3 border border-rose-500/50 bg-rose-500/10 text-rose-300 text-xs leading-relaxed">
                  {regError}
                </div>
              )}
              <button
                type="submit"
                disabled={isSubmittingReg}
                className="w-full py-3 bg-[#D9A436] hover:bg-[#f0c35a] disabled:opacity-60 disabled:cursor-not-allowed text-[#090A0D] font-bold transition-colors cursor-pointer"
              >
                {isSubmittingReg ? 'Mengirim...' : 'Kirim Pendaftaran'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Admin Edit Modal */}
      {editingEntry && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#111318] border border-[#D9A436]/60 p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#D9A436]">Edit Peserta</div>
                <h3 className="font-display font-bold text-lg text-white">
                  Ubah Persen &amp; Klasemen
                </h3>
                <p className="text-xs font-mono text-zinc-400 mt-0.5">
                  ID: {editingEntry.junoId || editingEntry.login || editingEntry.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="text-zinc-400">Nama Peserta</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#090A0D] border border-zinc-700 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-zinc-400">Return (%)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={editReturnPct}
                    onChange={(e) => setEditReturnPct(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#090A0D] border border-zinc-700 text-white font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-zinc-400">Peringkat Klasemen</label>
                  <input
                    type="number"
                    min={1}
                    value={editingRank}
                    onChange={(e) => setEditingRank(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#090A0D] border border-zinc-700 text-white font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-zinc-400">Equity / Saldo</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editBalance}
                    onChange={(e) => setEditBalance(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#090A0D] border border-zinc-700 text-white font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-zinc-400">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#090A0D] border border-zinc-700 text-white"
                  >
                    <option value="Active">Active</option>
                    <option value="Pending">Pending</option>
                    <option value="Auth Failed">Auth Failed</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-2.5 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-[#D9A436] hover:bg-[#f0c35a] text-[#090A0D] font-bold cursor-pointer"
                >
                  Simpan Perubahan
                </button>
                <button
                  type="button"
                  onClick={() => setEditingEntry(null)}
                  className="px-4 py-2.5 border border-zinc-700 text-zinc-300 hover:text-white cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
