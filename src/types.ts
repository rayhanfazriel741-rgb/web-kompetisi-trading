export type MarketSymbol = 'XAUUSD' | 'BTCUSD' | 'WTI';

export interface MarketTickerItem {
  price: number;
  prevPrice: number;
  openPrice: number;
  changePct: number;
}

export type MarketState = Record<MarketSymbol, MarketTickerItem>;

export type DashboardTab =
  | 'home'
  | 'competition'
  | 'contest-guide'
  | 'signals'
  | 'chart'
  | 'classroom'
  | 'chat'
  | 'pnl'
  | 'news'
  | 'history'
  | 'testimonials'
  | 'partners';

export interface CompetitionEntry {
  id: string;
  name?: string;
  traderName?: string;
  whatsapp?: string;
  email?: string;
  login?: string;
  junoId?: string;
  investorPassword?: string;
  server?: string;
  currency?: string;
  initial?: number;
  initialBalance?: number;
  balance?: number;
  equity?: number;
  pnl?: number;
  returnPct?: number | null;
  profitPct?: number | null;
  accountStatus?: string;
  approved?: boolean;
  activePositionsText?: string;
  ownerUid?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EnrichedCompetitionEntry extends CompetitionEntry {
  name: string;
  currency: string;
  initial: number;
  balance: number;
  equity: number;
  pnl: number;
  returnPct: number;
  accountStatus: string;
}

export interface TradingSignal {
  id: string;
  symbol: MarketSymbol | string;
  pairLabel?: string;
  direction: 'BUY' | 'SELL';
  tf?: string;
  zone: string;
  sl: string;
  tp: string;
  createdAt?: unknown;
}

export interface PnlEntry {
  id: string;
  pair: string;
  amount: number;
  note?: string;
  createdAt?: unknown;
}

export interface NothingDeletedRecord {
  id: string;
  date?: string;
  pair?: string;
  note?: string;
  result?: string;
  createdAt?: unknown;
}

export interface Testimonial {
  id: string;
  user: string;
  tag?: string;
  quote: string;
  createdAt?: unknown;
}

export interface ClassroomVideo {
  id: string;
  title: string;
  url: string;
  createdAt?: unknown;
}

export interface ChatMessage {
  id: string;
  uid?: string;
  senderName?: string;
  text: string;
  createdAt?: unknown;
}

export interface OnlineUser {
  id: string;
  uid: string;
  name: string;
  lastActive?: unknown;
}

export interface ContestConfig {
  title: string;
  junoLink: string;
  accNote: string;
  lockOtherTabs: boolean;
  manualWinnerIds: string[];
}
