export type LotteryType = '新澳' | '老澳' | '香港' | '新cc' | '老cc';

export interface MultiZodiacBet {
  zodiacs: string[];
  amount: number;
  type?: string;
  isTuo?: boolean;
  tuoBase?: string;
  tuoFollowers?: string;
  tuoCount?: number;
  tuoGroups?: string[][];
}

export interface NotInBet {
  x: number;
  numbers: number[];
  amount: number;
}

export interface CombinationWinBet {
  type: '三中三' | '二中二' | '三中二' | '特碰';
  numbers: number[];
  amount: number;
  isTuo?: boolean;
  tuoBase?: string;
  tuoFollowers?: string;
  tuoCount?: number;
  tuoGroups?: number[][];
}

export interface ZhengmaPositionBet {
  position: number;      // 1-6，使用第几个正码作为判断基准
  attr?: string;         // 特码属性，如 '红波'、'红单'（与 numbers 二选一）
  numbers?: number[];    // 具体号码列表（与 attr 二选一）
  amount: number;
}

export interface SpecialAttributeBet {
  type: string; // '波色' | '大小' | '单双'
  value: string; // '红' | '蓝' | '绿' | '大' | '小' | '单' | '双'
  amount: number;
}

export interface BetOrder {
  id: string;
  text: string;
  numberDeltas: Record<number, number>;
  flatNumberDeltas: Record<number, number>;
  zodiacDeltas: Record<string, number>;
  teXiaoDeltas: Record<string, number>;
  tailDeltas: Record<number, number>;
  specialAttributeDeltas: Record<string, number>;
  multiZodiacDeltas: MultiZodiacBet[];
  sixZodiacDeltas: MultiZodiacBet[];
  fiveZodiacDeltas: MultiZodiacBet[];
  fourZodiacDeltas: MultiZodiacBet[];
  multiTailDeltas: MultiZodiacBet[];
  notInDeltas: NotInBet[];
  combinationWinDeltas: CombinationWinBet[];
  zhengmaPositionBets?: ZhengmaPositionBet[];
  // 🔴 新增：正码定位位置（1-6），用于覆盖默认的特码（第7个号码）判断位置
  position?: number;
  total: number;
  lotteryType: string;
  timestamp: number;
  manualWinType?: string;
  manualWinAmount?: number;
}

export interface ConfirmedBet {
  id: string;
  content: string;
  total: number;
  timestamp: number;
  lotteryType: string;
  items: BetOrder[];
  basketId: string;
  manualWinType?: string;
  manualWinAmount?: number;
  frozenWinAmount?: number;
  frozenWinType?: string;
  isFrozen?: boolean;
}

export interface BatchImportEntry {
  id: string;
  content: string;
}

export interface WechatImportEntry extends BatchImportEntry {
  sender?: string;   // 发件人名称
  datetime?: string; // "2026年12月15日 21:25"
}

export interface AppState {
  confirmedBets: ConfirmedBet[];
  cumulativeAmounts: Record<number, number>;
  flatNumberCumulativeAmounts: Record<number, number>;
  zodiacCumulativeAmounts: Record<string, number>;
  teXiaoCumulativeAmounts: Record<string, number>;
  tailCumulativeAmounts: Record<number, number>;
  drawNumbers: Record<string, (number | '')[]>;
  isDrawLocked: Record<string, boolean>;
  selectedLotteryType: string;
}

export interface TextParsedData {
  bets: Record<number, number>;
  flatBets: Record<number, number>;
  zodiacBets: Record<string, number>;
  tailBets: Record<number, number>;
  teXiaoBets: Record<string, number>;
  specialAttributeBets: Record<string, number>;
  multiZodiacBets: MultiZodiacBet[];
  sixZodiacBets: MultiZodiacBet[];
  fiveZodiacBets: MultiZodiacBet[];
  fourZodiacBets: MultiZodiacBet[];
  multiTailBets: MultiZodiacBet[];
  notInBets: NotInBet[];
  combinationWinBets: CombinationWinBet[];
  errors: string[];
}

export interface QuickPhrase {
  id: string;
  text: string;
  order: number;
  isSystem: boolean;
}

export interface TextReplacement {
  id: string;
  fromText: string;
  toText: string;
  enabled: boolean;
  createdAt?: string;
}
