import type { CompetitionEntry, EnrichedCompetitionEntry } from '../types';

export function detectCurrency(
  rawCurrency?: string,
  balance?: number,
  initial?: number,
  activePositionsText = ''
): string {
  const c = String(rawCurrency || '').trim().toUpperCase();
  if (c) return c;
  const posText = String(activePositionsText || '').toUpperCase();
  if (posText.includes('IDC')) return 'IDC';
  if (posText.includes('USC')) return 'USC';
  if (posText.includes('CENT')) return 'CENT';
  if (posText.includes('IDR')) return 'IDR';
  if (Number(balance || 0) > 10000000) return 'IDR';
  if (Number(balance || 0) > 50000 && Number(initial || 0) <= 5000) return 'IDC';
  return 'USD';
}

export function formatAccountAmount(value: number, currency = 'USD', withSign = false): string {
  const num = Number(value || 0);
  const curr = String(currency || 'USD').trim().toUpperCase();
  const absFormatted =
    curr === 'IDR'
      ? Math.abs(num).toLocaleString('id-ID', { maximumFractionDigits: 0 })
      : Math.abs(num).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const sign = num < 0 ? '-' : withSign && num > 0 ? '+' : '';

  if (curr === 'IDR') return `${sign}Rp ${absFormatted}`;
  if (curr === 'IDC' || curr === 'USC' || curr === 'CENT' || curr === 'CNT') {
    return `${sign}${absFormatted} ${curr}`;
  }
  return `${sign}$${absFormatted}`;
}

export function formatSignedPct(pct: number): string {
  const num = Number(pct);
  if (!Number.isFinite(num)) return '0.00%';
  if (num > 0) return `+${num.toFixed(2)}%`;
  if (num < 0) return `${num.toFixed(2)}%`;
  return '0.00%';
}

export function maskAccountId(rawId: string, showSuffixOnly = false): string {
  const s = String(rawId || '').trim();
  if (!s) return 'XXXX';
  if (s.length <= 4) return 'XXXX';
  const tail = s.slice(-4);
  return showSuffixOnly ? `••${tail}` : `XXXX${tail}`;
}

export function resolveInitialAndReturn(entry: CompetitionEntry): {
  initial: number;
  balance: number;
  equity: number;
  returnPct: number;
} {
  const rawBalance = entry.balance != null ? Number(entry.balance) : 0;
  const balance = Number.isFinite(rawBalance) ? +rawBalance.toFixed(2) : 0;
  const rawEquity = entry.equity != null ? Number(entry.equity) : balance;
  const equity = Number.isFinite(rawEquity) ? +rawEquity.toFixed(2) : balance;

  const explicitVal = entry.returnPct ?? entry.profitPct;
  const hasExplicitPct =
    explicitVal !== undefined && explicitVal !== null && Number.isFinite(Number(explicitVal));
  const explicitPct = Number(explicitVal ?? NaN);

  let initial = Number(entry.initial ?? entry.initialBalance ?? NaN);

  if (hasExplicitPct) {
    if (!Number.isFinite(initial) || initial <= 0) {
      initial = equity > 0 ? equity : balance > 0 ? balance : 1000;
    }
    return { initial, balance, equity, returnPct: +explicitPct.toFixed(2) };
  }

  if (!Number.isFinite(initial) || initial <= 0) {
    initial = equity > 0 ? equity : balance > 0 ? balance : 0;
  }

  const returnPct = initial > 0 ? +(((equity - initial) / initial) * 100).toFixed(2) : 0;
  return { initial, balance, equity, returnPct };
}

export function resolveAccountStatusLabel(entry: CompetitionEntry): string {
  const st = String(entry.accountStatus || '').trim();
  if (st) return st;
  return entry.approved ? 'Active' : 'Pending';
}

export function getOrderedCompetitionEntries(
  entries: CompetitionEntry[],
  manualWinnerIds: string[]
): EnrichedCompetitionEntry[] {
  const enriched: EnrichedCompetitionEntry[] = entries.map((p) => {
    const { initial, balance, equity, returnPct } = resolveInitialAndReturn(p);
    const currency = detectCurrency(p.currency, equity, initial, p.activePositionsText);
    const accountStatus = resolveAccountStatusLabel(p);
    const displayName = p.traderName || p.name || 'Peserta';
    const pnl = Number.isFinite(Number(p.pnl)) ? +Number(p.pnl).toFixed(2) : +(equity - initial).toFixed(2);
    return {
      ...p,
      name: displayName,
      currency,
      initial,
      balance,
      equity,
      pnl,
      returnPct,
      accountStatus,
    };
  });

  if (manualWinnerIds.length > 0) {
    enriched.sort((a, b) => {
      const ia = manualWinnerIds.indexOf(a.id);
      const ib = manualWinnerIds.indexOf(b.id);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return b.returnPct - a.returnPct;
    });
  } else {
    enriched.sort((a, b) => b.returnPct - a.returnPct);
  }

  return enriched;
}

export function formatTimestamp(ts: unknown): string {
  if (!ts) return 'Baru saja';
  if (typeof ts === 'string') return ts;
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    const d = (ts as { toDate: () => Date }).toDate();
    return d.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  return 'Baru saja';
}
