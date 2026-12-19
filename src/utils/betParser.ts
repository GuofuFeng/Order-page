import { chineseNumberMap, zodiacs, redNumbers, blueNumbers, greenNumbers, numbers, lotteryTypes, domesticZodiacs, wildZodiacs, maleZodiacs, femaleZodiacs, heavenZodiacs, earthZodiacs, luckyZodiacs, unluckyZodiacs, isSumOdd, isSumEven, fiveElements, zodiacNumbers, metalZodiacs, woodZodiacs, waterZodiacs, fireZodiacs, earthZodiacs_Zodiac, redZodiacs, blueZodiacs, greenZodiacs, frontZodiacs, backZodiacs } from '../constants';
import { MultiZodiacBet, NotInBet, CombinationWinBet, ZhengmaPositionBet, TextReplacement } from '../types';
import { getZodiacFromNumber } from './winningCalculator';
import { applyTextReplacements } from './textReplacer';

// 新生肖属性占位符（使用罕见Unicode字符避免冲突）
export const ZODIAC_ATTR_PLACEHOLDERS = {
  '金肖': '⚙', // 金肖占位符
  '木肖': '⚘', // 木肖占位符
  '水肖': '⚡', // 水肖占位符
  '火肖': '⚗', // 火肖占位符
  '土肖': '⚛', // 土肖占位符
  '红肖': '⚐', // 红肖占位符
  '蓝肖': '⚑', // 蓝肖占位符
  '绿肖': '⚒', // 绿肖占位符
  '前肖': '⚔', // 前肖占位符
  '后肖': '⚕', // 后肖占位符
} as const;

export const REVERSE_PLACEHOLDERS = Object.fromEntries(
  Object.entries(ZODIAC_ATTR_PLACEHOLDERS).map(([k, v]) => [v, k])
) as Record<string, string>;

// 单独导出占位符常量供类型安全访问
export const PLACEHOLDER_METAL_ZODIAC = ZODIAC_ATTR_PLACEHOLDERS['金肖'];
export const PLACEHOLDER_WOOD_ZODIAC = ZODIAC_ATTR_PLACEHOLDERS['木肖'];
export const PLACEHOLDER_WATER_ZODIAC = ZODIAC_ATTR_PLACEHOLDERS['水肖'];
export const PLACEHOLDER_FIRE_ZODIAC = ZODIAC_ATTR_PLACEHOLDERS['火肖'];
export const PLACEHOLDER_EARTH_ZODIAC_ATTR = ZODIAC_ATTR_PLACEHOLDERS['土肖'];
export const PLACEHOLDER_RED_ZODIAC = ZODIAC_ATTR_PLACEHOLDERS['红肖'];
export const PLACEHOLDER_BLUE_ZODIAC = ZODIAC_ATTR_PLACEHOLDERS['蓝肖'];
export const PLACEHOLDER_GREEN_ZODIAC = ZODIAC_ATTR_PLACEHOLDERS['绿肖'];
export const PLACEHOLDER_FRONT_ZODIAC = ZODIAC_ATTR_PLACEHOLDERS['前肖'];
export const PLACEHOLDER_BACK_ZODIAC = ZODIAC_ATTR_PLACEHOLDERS['后肖'];


function getCombinations<T>(array: T[], size: number): T[][] {
  if (size > array.length || size <= 0) return [];
  
  // Safety limit to prevent browser crash (approx 10,000 combinations)
  // For 49 numbers: 49C2=1176, 49C3=18424 (slightly over, but manageable)
  // 49C4=211876 (too many)
  if (size > 3 && array.length > 30) return []; 
  if (size > 2 && array.length > 60) return [];

  const result: T[][] = [];
  const maxResults = 20000; // Hard limit
  
  function backtrack(start: number, path: T[]) {
    if (result.length >= maxResults) return;
    if (path.length === size) {
      result.push([...path]);
      return;
    }
    for (let i = start; i < array.length; i++) {
      path.push(array[i]);
      backtrack(i + 1, path);
      path.pop();
      if (result.length >= maxResults) return;
    }
  }
  backtrack(0, []);
  return result;
}

export const chineseToNumber = (chStr: string): number => {
  const cleanStr = chStr.replace(/[^\d.零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]/g, '');
  if (!isNaN(Number(cleanStr)) && cleanStr !== '') return Number(cleanStr);
  
  let total = 0;
  let temp = 0;
  let lastUnit = 1;
  
  for (let i = 0; i < cleanStr.length; i++) {
    const char = cleanStr[i];
    const val = chineseNumberMap[char];
    
    if (val === undefined) continue;
    
    if (val >= 10) {
      if (temp === 0) temp = 1;
      if (val > lastUnit) {
        total = (total + temp) * val;
        temp = 0;
      } else {
        total += temp * val;
        temp = 0;
      }
      lastUnit = val;
    } else {
      temp = val;
    }
  }
  return total + temp;
};

export interface BetItem {
  text: string;
  numberDeltas: Record<number, number>;
  flatNumberDeltas: Record<number, number>;
  zodiacDeltas: Record<string, number>;
  teXiaoDeltas: Record<string, number>;
  tailDeltas: Record<number, number>;
  specialAttributeDeltas: Record<string, number>;
  multiZodiacBets: MultiZodiacBet[];
  sixZodiacBets: MultiZodiacBet[];
  fiveZodiacBets: MultiZodiacBet[];
  fourZodiacBets: MultiZodiacBet[];
  multiTailBets: MultiZodiacBet[];
  notInBets: NotInBet[];
  combinationWinBets: CombinationWinBet[];
  zhengmaPositionBets: ZhengmaPositionBet[];
  total: number;
  lotteryType?: string;
  _start?: number;
  _end?: number;
  // 🔴 新增：正码定位位置（1-6），用于覆盖默认的特码（第7个号码）判断位置
  position?: number;
}

export interface ParsedInput {
  items: BetItem[];
  selectedNumbers: Set<number>;
  parsedBets: Record<number, number>;
  parsedFlatBets: Record<number, number>;
  parsedZodiacBets: Record<string, number>;
  parsedTeXiaoBets: Record<string, number>;
  parsedTailBets: Record<number, number>;
  parsedSpecialAttributeBets: Record<string, number>;
  parsedMultiZodiacBets: MultiZodiacBet[];
  parsedSixZodiacBets: MultiZodiacBet[];
  parsedFiveZodiacBets: MultiZodiacBet[];
  parsedFourZodiacBets: MultiZodiacBet[];
  parsedMultiTailBets: MultiZodiacBet[];
  parsedNotInBets: NotInBet[];
  parsedCombinationWinBets: CombinationWinBet[];
  parsedZhengmaPositionBets: ZhengmaPositionBet[];
  recognizedLotteryType?: string;
  lastAmount: number | '';
  anyPatternFound: boolean;
  errors: string[];
  // For highlighting
  validMatches: { start: number; end: number }[];
  invalidMatches: { start: number; end: number }[];
  validPhrases?: string[];
  invalidPhrases?: string[];
  // 🔴 新增：彩种在内容中的位置（用于末尾彩种识别）
  lotteryTypePositionInContent?: 'before' | 'middle' | 'after';
}

export interface ParsedSegment {
  lotteryType: string;
  originalInput: string;
  parsed: ParsedInput;
}

// Regular Expressions
const LOTTERY_ALIASES = '(?:老澳门|旧澳门|新cc|新Cc|新c|老cc|老㏄|老c|旧cc|旧㏄|旧c|新澳门|澳门|新澳|老澳|旧澳|老奥|旧奥|新奥|澳大|奥大|cc|㏄|c|旧|老|新|香港|香|港|万合|万和)';
const BOUNDARY = '(?<=^|[\\s,，。；;.、/\\d\\n\\r*:\\uff1a]|' + lotteryTypes.join('|') + '|' + LOTTERY_ALIASES + ')';
const BOUNDARY_STRICT = '(?<=^|[\\s,，。；;、/\\n\\r*:\\uff1a]|' + lotteryTypes.join('|') + '|' + LOTTERY_ALIASES + ')';
const BOUNDARY_COMBO = '(?<=^|[\\s,，。；;.、/\\n\\r*:\\uff1a]|' + lotteryTypes.join('|') + '|' + LOTTERY_ALIASES + ')';
const LOOKAHEAD = '(?=$|[\\s,，。；;.](?:[二三四五2345两]?(?:连肖|连|连尾|不中|中)|平|[马蛇龙兔虎牛鼠猪狗鸡猴羊]*包|不中|特码|特肖|特|特碰|正码|合计|计|总计|共|总|' + lotteryTypes.join('|') + ')|(?:[二三四五2345两]?(?:连肖|连|连尾|不中|中)|平|[马蛇龙兔虎牛鼠猪狗鸡猴羊]*包|不中|特码|特肖|特|特碰|正码|合计|计|总计|共|总|' + lotteryTypes.join('|') + '))';
const LOOKAHEAD_LOOSE = '(?=$|[\\s,，。；;.、/！!！?？#特*:\\uff1a=yY¥$€£₩¢]|' + lotteryTypes.join('|') + '|[马蛇龙兔虎牛鼠猪狗鸡猴羊大小单双红绿蓝家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕])';
const NOISE_PREFIX = '((?:(?!各|每|买|压|个|下注|各号|每号|平(?!码)|复(?!码)|连|拖|三中三|二中二|三中二|特碰|特肖|特码|包肖|包(?!肖)|平特|平肖|不中|六中|五中|四中|六肖|五肖|4中|二尾|三尾|四尾|五尾|两尾|连肖|连尾|正[一二三四五六]|红波(?=\\d)|蓝波(?=\\d)|绿波(?=\\d)|大数(?=\\d)|小数(?=\\d)|单数(?=\\d)|双数(?=\\d)|合单(?=\\d)|合双(?=\\d)|红单(?=\\d)|红双(?=\\d)|蓝单(?=\\d)|蓝双(?=\\d)|绿单(?=\\d)|绿双(?=\\d)|红(?=\\d)|绿(?=\\d)|蓝(?=\\d)|大(?=\\d)|小(?=\\d)|单(?=\\d)|双(?=\\d))[0-9,，。；;.、/ \\t\\+\\-\\(\\)\\[\\]\\{\\}\\*:\\uff1a\\u4e00-\u9fa5])+?)';

// 8. 新增：高优先级”生肖 + 特/包/特码/平/平特 + 金额”正则
export const REGEX_ZODIAC_SPECIAL_DIRECT = new RegExp(BOUNDARY + '([马蛇龙兔虎牛鼠猪狗鸡猴羊])(特肖|特码|特|包|平特|平)(\\d+(?:\\.\\d+)?)(?:元|块|米|个)?' + LOOKAHEAD_LOOSE, 'g');

// 8.1 新增：高优先级”三中二在前 + 号码 + 各/每 + 金额”正则
export const REGEX_THREE_CHOOSE_TWO_PREFIX = new RegExp(
  BOUNDARY +
  '(三中二)' +
  '[^\\d\\n\\r]*?' +
  '((?:\\d{1,2}[\\s,，。；;.、/\\-*]*)' + '{2,})' +
  '[^\\d\\n\\r]*?' +
  '(各|每|买|压|个)?' +
  '[^\\d\\n\\r]*?' +
  '(\\d+(?:\\.\\d+)?)' +
  '(?:米|个|元|块|斤|文|闷)?' +
  LOOKAHEAD_LOOSE,
  'g'
);

// 9. 新增：高优先级“多组连肖逗号列表 + 连肖关键字 + 各/每 + 金额”正则
export const REGEX_MULTI_ZODIAC_MULTI_GROUP_POST = new RegExp(
  BOUNDARY +
  '((?:[马蛇龙兔虎牛鼠猪狗鸡猴羊家野][\\s]*){2,12}(?:[，,、/|&\\s]+(?:[马蛇龙兔虎牛鼠猪狗鸡猴羊家野][\\s]*){2,12})*)' +
  '[\\s]*' +
  '([二三四五六23456两]?(?:连肖|连|肖))' +
  '[\\s]*' +
  '(各号|每号|各组|每组|各|每|买|压|个)?' +
  '[\\s]*' +
  '(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)' +
  '(?:元|块|米|个)?' +
  LOOKAHEAD_LOOSE,
  'g'
);

export const REGEX_MULTI_TAIL_ADVANCED = new RegExp(BOUNDARY + '(?:([二三四五2345两])?连尾|([二三四五两])尾)((?:(?:\\s*)(?:\\d[\\s,，。；;.、/\\-*]*){2,10}[^\\d\\n\\r各每号]*?(?:\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:元|块|米|个|元|块|斤|文|闷)?)+)', 'g');
export const REGEX_SIX_ZODIAC = new RegExp(BOUNDARY + '(?:六中|六肖|6中|6肖)((?:[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕][\\s,，。；;.、/\\-*]*){6})[^马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑\\d\\n\\r]*?(?:各|每|买|压|个)?[^马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑\\d\\n\\r]*?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?', 'g');
export const REGEX_FIVE_ZODIAC = new RegExp(BOUNDARY + '(?:五中|五肖|5中|5肖)((?:[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕][\\s,，.、/\\-*]*){5})[^马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑\\d\\n\\r]*?(?:各|每|买|压|个)?[^马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑\\d\\n\\r]*?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?', 'g');
export const REGEX_FOUR_ZODIAC = new RegExp(BOUNDARY + '(?:四中|四肖|4中|4肖)((?:[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕][\\s,，。；;.、/\\-*]*){4})[^马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑\\d\\n\\r]*?(?:各|每|买|压|个)?[^马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑\\d\\n\\r]*?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?', 'g');
// 多拖链：段1拖段2拖段3（至少 2 个拖字），各段做笛卡尔积，支持生肖/尾数/头数/纯数字
export const REGEX_COMBINATION_MULTI_TUO = new RegExp(BOUNDARY_COMBO + '(?=[^\\n\\r]*?(?:三中三|二中二|三中二|特碰))(?:(三中三二中二|二中二三中三|三中三|二中二|二中2|三中二|特碰)[^\\d\\n\\r马蛇龙兔虎牛鼠猪狗鸡猴羊]*?)?((?:\\d+头|\\d+尾|[马蛇龙兔虎牛鼠猪狗鸡猴羊]|\\d{1,2})(?:[\\s,，。；;.、/\\-*\\+一]*(?:\\d+头|\\d+尾|[马蛇龙兔虎牛鼠猪狗鸡猴羊]|\\d{1,2}))*(?:\\s*[拖拖]\\s*(?:\\d+头|\\d+尾|[马蛇龙兔虎牛鼠猪狗鸡猴羊]|\\d{1,2})(?:[\\s,，。；;.、/\\-*\\+一]*(?:\\d+头|\\d+尾|[马蛇龙兔虎牛鼠猪狗鸡猴羊]|\\d{1,2}))*){2,})(?:[^\\d\\n\\r马蛇龙兔虎牛鼠猪狗鸡猴羊]*?(三中三二中二|二中二三中三|三中三|二中二|三中二|特碰))?[^\\d\\n\\r]*?(?:各号|每号|各组|每组|每组各|各|每|买|压|个)?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖|拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?', 'g');
export const REGEX_COMBINATION_WIN_TUO_MULTI = new RegExp(BOUNDARY_COMBO + '((?:\\d{1,2}[\\s,，。；;.、/\\-*\\+一]+)+\\d{1,2})[拖拖]((?:\\d{1,2}[\\s,，。；;.、/\\-*\\+一]+)+\\d{1,2})[^\\d\\n\\r]*?(三中三|二中二|三中二|特碰)[^\\d\\n\\r]*?(?:各号|每号|各组|每组|每组各|各|每|买|压|个)?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖|拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?', 'g');
export const REGEX_COMBINATION_WIN = new RegExp(BOUNDARY_COMBO + '(?=[^\\n\\r]*?(?:三中三|二中二|三中二|特碰))(?:(三中三二中二|二中二三中三|三中三|二中二|二中2|特碰)[^\\d\\n\\r马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑]*?(?:复试|复式|复)?)?((?:(?:\\d{1,2}尾|[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕]|\\d{1,2})[\\s,，。；;.、/\\-*\\+一]*)+)(?:[^\\d\\n\\r]*?(?:复试|复式|复)?(三中三二中二|二中二三中三|三中三|二中二|三中二|特碰)(?:复试|复式|复)?)?[^\\d\\n\\r]*?(?:各号|每号|各组|每组|每组各|各|每|买|压|个)?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖|拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?', 'g');
export const REGEX_COMBINATION_TUO = new RegExp(BOUNDARY_COMBO + '(?=[^\\n\\r]*?(?:三中三|二中二|三中二|特碰))(?:(三中三二中二|二中二三中三|三中三|二中二|二中2|特碰)[^\\d\\n\\r马蛇龙兔虎牛鼠猪狗鸡猴羊]*?)?((?:(?:\\d+头|\\d+尾|[马蛇龙兔虎牛鼠猪狗鸡猴羊]|\\d{1,2})[\\s,，。；;.、/\\-*\\+一]*)+)\\s*[拖拖]\\s*((?:(?:\\d+头|\\d+尾|[马蛇龙兔虎牛鼠猪狗鸡猴羊]|\\d{1,2})[\\s,，。；;.、/\\-*\\+一]*)+)(?:[^\\d\\n\\r]*?(三中三二中二|二中二三中三|三中三|二中二|三中二|特碰))?[^\\d\\n\\r]*?(?:各号|每号|各组|每组|每组各|各|每|买|压|个)?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖|拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?', 'g');
export const REGEX_MULTI_ZODIAC = new RegExp(BOUNDARY + '((?:[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕][\\s,，。；;.、/\\-*]*){2,12})(?<![二三四五六七八九十2-9]|10|两)(?:连肖|连)[^马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑\\d\\n\\r]*?(?:各|每|买|压|个)?[^马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑\\d\\n\\r]*?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖|拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?', 'g');
export const REGEX_MULTI_ZODIAC_ADVANCED = new RegExp(BOUNDARY + '(?:平特)?(?:([二三四五六23456两])(?:连肖|连(?!尾)|连买|买)|([二三四五六23456两])肖|(?<![二三四五六23456两])(连肖|连(?!尾)))((?:(?:\\s*)[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕][\\s,，。；;.、/\\-*]*){2,12})[^\\d\\n\\r]*?(?:各号|每号|各组|每组|各|每|买|压|个)?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:元|块|米|个|斤|文|闷)?' + LOOKAHEAD_LOOSE, 'g');
export const REGEX_MULTI_ZODIAC_HABIT = new RegExp(BOUNDARY + '((?:[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕][\\s,，。；;.、/\\-*]*){2,12})(?:([二三四五六23456两])(连肖|连|肖))[^\\d\\n\\r]*?(?:复试|复式|复)(?:([二三四五六23456两])(连肖|连|肖))[^\\d\\n\\r]*?(?:各|每|买|压|个)?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅卅佰仟]+)(?:米|个|元|块|斤|文|闷)?', 'g');
export const REGEX_MULTI_ZODIAC_HABIT_V2 = new RegExp(BOUNDARY + '((?:[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕][\\s,，。；;.、/\\-*]*){2,12})(?:复试|复式|复)(?:([二三四五六23456两])(连肖|连|肖))[^马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑\\d\\n\\r]*?(?:([二三四五六23456两])(连肖|连|肖))[\\s]*?(?:各|每|买|压|个)?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?', 'g');
export const REGEX_MULTI_ZODIAC_V2 = new RegExp(BOUNDARY + '((?:[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕][\\s,，。；;.、/\\-*]*){2,12})[^\\d\\n\\r]*?(' + 
  '(?:复试|复式|复)[^\\d\\n\\r]*?(?:[二三四五六七八九十2-9]|10|两)?(?:连肖|连|连各|连每)?' + 
  '|' +
  '(?:[二三四五六七八九十2-9]|10|两)(?:连肖|连|连各|连每|肖)' + 
  '|' +
  '(?<![二三四五六七八九十2-9]|10|两)(?:连肖|连|连各|连每)' + 
  ')' + 
  '[^\\d\\n\\r]*?(?:各组|每组)?[^\\d\\n\\r]*?(?:各|每|买|压|个)?[^\\d\\n\\r]*?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?', 'g');

export const REGEX_MULTI_ZODIAC_MULTI_GROUP = new RegExp(BOUNDARY + '([二三四五六23456两])?(连肖|连|肖)[^马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑\\d\\n\\r]*?((?:[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕]{2,12}[，,、/|&\\s]+)+[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕]{2,12})[^\\d\\n\\r]*?(?:各号|每号|各组|每组|各|每|买|压|个)?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?', 'g');
export const REGEX_NOT_IN = new RegExp(BOUNDARY_STRICT + '(\\d+|[一二三四五六七八九十]+)(?:不中|中)[^马蛇龙兔虎牛鼠猪狗鸡猴羊\\d\\n\\r]*?([马蛇龙兔虎牛鼠猪狗鸡猴羊\\d]+(?:[\\s,，。；;.、/\\-*\\+]+[马蛇龙兔虎牛鼠猪狗鸡猴羊\\d]+)*)[^马蛇龙兔虎牛鼠猪狗鸡猴羊\\d\\n\\r]*?(?:各|每|买|压|个)?[^\\d\\n\\r]*?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?', 'g');
export const REGEX_NOT_IN_REVERSE = new RegExp(BOUNDARY_STRICT + '([马蛇龙兔虎牛鼠猪狗鸡猴羊\\d]+(?:[\\s,，。；;.、/\\-*\\+]+[马蛇龙鼠猪狗鸡猴羊\\d]+)*)[^马蛇龙兔虎牛鼠猪狗鸡猴羊\\d\\n\\r]*?(\\d+|[一二三四五六七八九十]+)(?:不中|中)[^\\d\\n\\r]*?(?:各|每|买|压|个)?[^\\d\\n\\r]*?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?', 'g');
export const REGEX_NOT_IN_TAIL = new RegExp(BOUNDARY_STRICT + '((?:\\d(?:[\\s,，。；;.、/\\-*\\+]+|(?=尾)))+)尾[^\\d\\n\\r]*?(\\d+|[一二三四五六七八九十]+)(?:不中|中)[^\\d\\n\\r]*?(?:各|每|买|压|个)?[^\\d\\n\\r]*?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?', 'g');
export const REGEX_BAO = new RegExp(BOUNDARY + '(?:(?:包肖|包|特码|特)[^马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑\\d\\n\\r]*?([马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕](?:[\\s,，。；;.、/\\-*\\+]*[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕])*)|([马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕](?:[\\s,，。；;.、/\\-*\\+]*[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕])*)[^马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑\\d\\n\\r]*?(?:包肖|包|特码|特))(?:[^马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑\\d\\n\\r]*?(各|每|买|压|个))?[^马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑\\d\\n\\r]*?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)[^\\s\\n\\r]*?(?:米|个|元|块|斤|文|闷)?', 'g');
export const REGEX_TE_XIAO = new RegExp(BOUNDARY + '(?:(?:特肖)[^马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑\\d\\n\\r]*?([马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕](?:[\\s,，。；;.、/\\-*\\+]*[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕])*)|([马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕](?:[\\s,，。；;.、/\\-*\\+]*[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕])*)[^马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑\\d\\n\\r]*?(?:特肖))(?:[^马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑\\d\\n\\r]*?(各|每|买|压|个))?[^马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑\\d\\n\\r]*?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)[^\\s\\n\\r]*?(?:米|个|元|块|斤|文|闷)?', 'g');
export const REGEX_PING = new RegExp(BOUNDARY + '(?:(?:平特一肖|平特肖|平特|平肖|平)[^马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑\\d\\n\\r]*?([马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕](?:[\\s,，。；;.、/\\-*\\+]*[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕])*)|([马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕](?:[\\s,，。；;.、/\\-*\\+]*[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕])*)[^马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑\\d\\n\\r]*?(?:平特一肖|平特肖|平特|平肖|平))(?:[^马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑\\d\\n\\r]*?(各|每|买|压|个))?[^马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑\\d\\n\\r]*?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)[^\\s\\n\\r]*?(?:米|个|元|块|斤|文|闷)?', 'g');
export const REGEX_TAIL = new RegExp(BOUNDARY + '(?:平特|平)(\\d+(?:[.,，]\\d+)*)尾[^\\d]*?(?:各|每|买|压|个)?[^\\d]*?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?', 'g');
export const REGEX_FIVE_ELEMENTS = new RegExp(BOUNDARY + '([金木水火土](?:[\\s,，。；;.、/\\\\\\-+&|\\*]*[金木水火土]|[金木水火土]|[\\u4e00-\\u9fa5])*?)[^金木水火土\\d\\n\\r]*?(?:各|每|买|压|个)?[^金木水火土\\d\\n\\r]*?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?' + LOOKAHEAD_LOOSE, 'g');
// 新增：匹配单独的生肖属性占位符（如"金肖各10"被替换为"⚙各10"）
export const REGEX_ZODIAC_ATTR_STANDALONE = new RegExp(BOUNDARY + '([⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕]+)[^马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑\\d\\n\\r]*?(各|每|买|压|个)?[^\\d\\n\\r]*?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?', 'g');

export const REGEX_MULTI_TAIL_V2 = new RegExp(BOUNDARY_STRICT + '(?:【?(\\d+(?:[.,，]\\d+)*)】?)[^\\d]*?(?:各|每|买|压|个|包)?[^\\d]*?([二三四五2345两])?连尾[^\\d]*?(?:各|每|买|压|个|包)?[^\\d]*?(\\+?\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?', 'g');
export const REGEX_MULTI_TAIL_V3 = new RegExp(BOUNDARY + '(?:([二三四五2345两])?连尾|([二三四五两])尾)(?:[\\-\\s,，。；;.]*?(\\d)尾[\\-\\s,，。；;.]*?(\\d)尾[\\-\\s,，。；;.]*?(\\d)尾(?:[\\-\\s,，。；;.]*?(\\d)尾)?(?:[\\-\\s,，。；;.]*?(\\d)尾)?)[^\\d]*?(?:各|每|买|压|个|包)?[^\\d]*?(\\+?\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?', 'g');

export const REGEX_HEAD_TAIL = new RegExp(BOUNDARY + '(\\d+)(头|尾)(?![^\\d\\n\\r]*?(?:大|小|单|双|红|绿|蓝|合单|合双))[^\\d]*?(?:各|每|买|压|个)?[^\\d]*?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?', 'g');

export const REGEX_SPECIAL_ATTR = new RegExp(BOUNDARY + '(红波|蓝波|绿波|大数|小数|单数|双数|合单|合双|红单|红双|蓝单|蓝双|绿单|绿双|红|绿|蓝|大|小|单|双)(?![^\\d\\n\\r]*?(?:各|每|买|压|个))[^\\d]*?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?' + LOOKAHEAD_LOOSE, 'g');

// 正码定位下注：正[一二三四五六] + 特码属性 或 号码列表 + 金额
// 注意：属性词部分已扩展支持简写形式（红/绿/蓝/大/小/单/双）和组合属性（红单/红双等）
export const REGEX_ZHENGMA_POSITION = new RegExp(
  BOUNDARY +
  '正([一二三四五六])' +
  '(?:特码|特)?' +
  '(?:' +
    '(红波|蓝波|绿波|大数|小数|单数|双数|合单|合双|红单|红双|蓝单|蓝双|绿单|绿双|红|绿|蓝|大|小|单|双)' +
    '|' +
    '((?:\\d{1,2}[\\s,，。；;.、/\\-*\\+]*)+\\d{1,2}|\\d{1,2})' +
  ')' +
  '[^\\d\\n\\r]*?(?:各号|每号|各|每|买|压|个|下注)?' +
  '(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)' +
  '(?:米|个|元|块|斤|文|闷)?' +
  LOOKAHEAD_LOOSE,
  'g'
);

export const REGEX_EXCLUSION = new RegExp(
  BOUNDARY_STRICT +
  NOISE_PREFIX +
  '不要' +
  '((?:(?!其他|各|每|买|压|个|下注|元|块|米|各号|每号)[0-9,，。；;.、/ \\t\\+\\-\\(\\)\\[\\]\\{\\}\\*：:\\uff1a\\u4e00-\\u9fa5])+?)' +
  '(?:[^\\d\\n\\r*]*(?:其他各|其他每|其他|各号|每号|各|每|买|压|个|下注)[^\\d\\n\\r*]*|\\s+)' +
  '(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?' +
  LOOKAHEAD_LOOSE,
  'g'
);

export const REGEX_EACH = new RegExp(BOUNDARY_STRICT + NOISE_PREFIX + '(?:各号|每号|各|每|买|压|个|下注)[^\\d]*?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?' + LOOKAHEAD_LOOSE, 'g');

export const REGEX_RANGE_EACH = new RegExp(
  BOUNDARY_STRICT +
  '(\\d+)' +
  '[\\s]*到[\\s]*' +
  '(\\d+)' +
  '[\\s]*' +
  '(各号|每号|各组|每组|每组各|各|每|买|压|个|下注)' +
  '[\\s]*' +
  '(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)' +
  '(?:元|块|米|个|斤|文|闷)?' +
  LOOKAHEAD_LOOSE,
  'g'
);

export const REGEX_FLAT_NUMBER = new RegExp(BOUNDARY_STRICT + '(?:((?<!\\d)[\\d\\.\\s,，。；;./+&|\\-*]+)(?:平码|独平)(?:各|每|买|压|个)?(\\d+(?:\\.\\d+)?)|(?:平码|独平)([\\d\\.\\s,，。；;./+&|\\-*]+)-(?:各|每|买|压|个)?(\\d+(?:\\.\\d+)?)|(?:平码|独平)((?<!\\d)[\\d\\.\\s,，。；;./+&|\\-*]+)(?:各|每|买|压|个)(\\d+(?:\\.\\d+)?))(?:米|个|元|块|斤|文|闷)?', 'g');

export const REGEX_TUO_ZODIAC = new RegExp(BOUNDARY + '([二三四五2345两])[拖拖]([马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕]{2,12})[^\\d]*?(?:各|每|买|压|个)?[^\\d]*?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?', 'g');
export const REGEX_TUO_ZODIAC_V3 = new RegExp(BOUNDARY + '((?:[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕][\\s,，。；;.、/\\-*]*)+)[拖拖]((?:[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕][\\s,，。；;.、/\\-*]*)+)([二三四五六七八九十2345678910两])(?:连肖|连|连各|连每)?(?:各组|每组)?[^\\d]*?(?:各|每|买|压|个)?[^\\d]*?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?', 'g');
export const REGEX_TUO_ZODIAC_V4 = new RegExp(BOUNDARY + '(?<!\\d)([二三四五2345两])(?:连肖|连|连各|连每)?((?:[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕][\\s,，。；;.、/\\-*]*)+)[拖拖]((?:[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕][\\s,，。；;.、/\\-*]*)+)[^\\d]*?(?:各|每|买|压|个)?[^\\d]*?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:米|个|元|块|斤|文|闷)?', 'g');

export const REGEX_GENERIC = new RegExp(BOUNDARY_STRICT + '((?:(?!各|每|买|压|个|下注|各号|每号|平(?!码)|复(?!码)|连|拖|三中三|二中二|三中二|特碰|特肖|特码|包肖|包(?!肖)|平特|平肖|不中|六中|五中|四中|六肖|五肖|四肖|6中|5中|4中|二尾|三尾|四尾|五尾|两尾|连肖|连尾|红波(?=\d)|蓝波(?=\d)|绿波(?=\d)|大数(?=\d)|小数(?=\d)|单数(?=\d)|双数(?=\d)|合单(?=\d)|合双(?=\d)|红单(?=\d)|红双(?=\d)|蓝单(?=\d)|蓝双(?=\d)|绿单(?=\d)|绿双(?=\d)|红(?=\d)|绿(?=\d)|蓝(?=\d)|大(?=\d)|小(?=\d)|单(?=\d)|双(?=\d))[0-9,，。；;.、/ \\t\\+\\-\\(\\)\\[\\]\\{\\}\\*:\\uff1a\\u4e00-\u9fa5])*(?:大|小|单|双|红|绿|蓝|家|野|男|女|天|地|吉|凶|美|丑|合单|合双)+)[^\\d\\u4e00-\\u9fa5]*?(\\d+(?:\\.\\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:米|个|元|块|斤|#)?' + LOOKAHEAD_LOOSE, 'g');

export const normalizeLotteryTypes = (text: string): string => {
  let processedText = text;
  processedText = processedText.replace(/奥大/g, '澳大');
  
  // 1. Normalize '老cc' aliases first to avoid partial 'cc' match.
  // Preserve length by padding with spaces if needed.
  processedText = processedText.replace(/(?:[旧老]\s*[cC㏄]{2}|[旧老]\s*西西)/gi, (m) => '老cc' + ' '.repeat(Math.max(0, m.length - 3)));
  processedText = processedText.replace(/(?:[旧老]\s*[cC㏄])/gi, (m) => '老cc' + ' '.repeat(Math.max(0, m.length - 2)));
  
  // 2. Normalize 'cc' aliases.
  processedText = processedText.replace(/(?:新\s*[cC㏄]{1,2}|(?:新\s*)?西西|[cC㏄]{1,2})/gi, (m) => 'cc' + ' '.repeat(Math.max(0, m.length - 2)));
  
  // 3. New aliases: map to standard types but PRESERVE LENGTH to avoid highlighting offset.
  processedText = processedText.replace(/旧澳门/g, '老澳 ');
  processedText = processedText.replace(/旧澳/g, '老澳');
  processedText = processedText.replace(/旧奥/g, '老澳');
  processedText = processedText.replace(/老澳门/g, '老澳  ');
  processedText = processedText.replace(/新澳门/g, '新澳  ');
  processedText = processedText.replace(/旧/g, '老');
  
  processedText = processedText.replace(/万和/g, '越南');
  processedText = processedText.replace(/万合/g, '越南');
  return processedText;
};

const groupCounts: Record<string, number> = {
  '家': domesticZodiacs.length,
  '野': wildZodiacs.length,
  '天': heavenZodiacs.length,
  '地': earthZodiacs.length,
  '吉': luckyZodiacs.length,
  '美': luckyZodiacs.length,
  '凶': unluckyZodiacs.length,
  '丑': unluckyZodiacs.length,
  '女': femaleZodiacs.length,
  '男': maleZodiacs.length
};

const groupMembers: Record<string, string> = {
  '家': domesticZodiacs.join(''),
  '野': wildZodiacs.join(''),
  '天': heavenZodiacs.join(''),
  '地': earthZodiacs.join(''),
  '吉': luckyZodiacs.join(''),
  '美': luckyZodiacs.join(''),
  '凶': unluckyZodiacs.join(''),
  '丑': unluckyZodiacs.join(''),
  '女': femaleZodiacs.join(''),
  '男': maleZodiacs.join('')
};

const parseBetInputOriginal = (inputText: string): ParsedInput => {
  const result: ParsedInput = {
    items: [],
    selectedNumbers: new Set(),
    parsedBets: {},
    parsedFlatBets: {},
    parsedZodiacBets: {},
    parsedTeXiaoBets: {},
    parsedTailBets: {},
    parsedSpecialAttributeBets: {},
    parsedMultiZodiacBets: [],
    parsedSixZodiacBets: [],
    parsedFiveZodiacBets: [],
    parsedFourZodiacBets: [],
    parsedMultiTailBets: [],
    parsedNotInBets: [],
    parsedCombinationWinBets: [],
    parsedZhengmaPositionBets: [],
    lastAmount: '',
    anyPatternFound: false,
    errors: [],
    validMatches: [],
    invalidMatches: []
  };

  const expandZodiacs = (str: string): string[] => {
    const tokens: string[] = [];
    for (const char of str) {
      if (zodiacs.includes(char)) {
        tokens.push(char);
      } else if (char === '家') {
        tokens.push(...domesticZodiacs);
      } else if (char === '野') {
        tokens.push(...wildZodiacs);
      } else if (char === '男') {
        tokens.push(...maleZodiacs);
      } else if (char === '女') {
        tokens.push(...femaleZodiacs);
      } else if (char === '天') {
        tokens.push(...heavenZodiacs);
      } else if (char === '地') {
        tokens.push(...earthZodiacs);
      } else if (char === '吉' || char === '美') {
        tokens.push(...luckyZodiacs);
      } else if (char === '凶' || char === '丑') {
        tokens.push(...unluckyZodiacs);
      } else if (char === '⚙') {
        tokens.push(...metalZodiacs);
      } else if (char === '⚘') {
        tokens.push(...woodZodiacs);
      } else if (char === '⚡') {
        tokens.push(...waterZodiacs);
      } else if (char === '⚗') {
        tokens.push(...fireZodiacs);
      } else if (char === '⚛') {
        tokens.push(...earthZodiacs_Zodiac);
      } else if (char === '⚐') {
        tokens.push(...redZodiacs);
      } else if (char === '⚑') {
        tokens.push(...blueZodiacs);
      } else if (char === '⚒') {
        tokens.push(...greenZodiacs);
      } else if (char === '⚔') {
        tokens.push(...frontZodiacs);
      } else if (char === '⚕') {
        tokens.push(...backZodiacs);
      }
    }
    return tokens;
  };

  if (!inputText.trim()) return result;

  let preprocessedInput = inputText;

  let textForPatterns = normalizeLotteryTypes(preprocessedInput);
  
  // Pre-processing for user habits
  textForPatterns = textForPatterns.replace(/[\(\)（）′']/g, ' '); // Rule 3: ignore () and '

  // Identify Lottery Type using a regex that includes aliases
  const typeRegex = new RegExp(`(${lotteryTypes.join('|')}|${LOTTERY_ALIASES})`, 'i');
  const typeMatch = textForPatterns.match(typeRegex);
  if (typeMatch) {
    const matchedText = typeMatch[1];
    // Map the matched alias to the standard type
    let standardType = matchedText;
    const lowerMatched = matchedText.toLowerCase();
    if (/[旧老]\s*[cC㏄]{1,2}/i.test(matchedText)) standardType = '老cc';
    else if (/新\s*[cC㏄]{1,2}/i.test(matchedText)) standardType = '新cc';
    else if (/cc|c|㏄/i.test(matchedText)) standardType = '老cc';
    else if (/^[旧老]/.test(matchedText)) standardType = '老澳';
    else if (/^新/.test(matchedText)) standardType = '新澳';
    else if (/^[香港]/.test(matchedText)) standardType = '香港';
    else if (matchedText === '万合' || matchedText === '万和') standardType = '越南';
    else if (matchedText === '奥大') standardType = '澳大';
    
    // Ensure standardType is one of the recognized types
    const lowerStandard = standardType.toLowerCase();
    const exactMatch = lotteryTypes.find(t => t.toLowerCase() === lowerStandard);
    if (exactMatch) {
      result.recognizedLotteryType = exactMatch;
    } else {
      // Fallback: find the best match in lotteryTypes
      const bestMatch = lotteryTypes.find(t => 
        t.toLowerCase().includes(lowerStandard) || 
        lowerStandard.includes(t.toLowerCase())
      );
      if (bestMatch) result.recognizedLotteryType = bestMatch;
    }
    
    // Replace with spaces to preserve length
    textForPatterns = textForPatterns.replace(matchedText, ' '.repeat(matchedText.length));
  }

  const getNumbersForZodiac = (zodiac: string): number[] => {
    return zodiacNumbers[zodiac] || [];
  };

  const parsePrefix = (prefix: string): { groups: number[][], tailGroups: number[][] } => {
    const allGroups: number[][] = [];
    const allTailGroups: number[][] = [];

    // Step 1: 先整体提取「有效分隔符」（. 和 ，）连接的尾数模式，避免被 split 破坏
    // 只认 . 和 ，（全角逗号）；`。`/`，`/空格等不触发合并
    const tailWithSepRegex = /\d+(?:[.，]\d+)+[.，]?尾/g;
    let remainingPrefix = prefix;
    let tailWithSepMatch: RegExpExecArray | null;
    tailWithSepRegex.lastIndex = 0;
    while ((tailWithSepMatch = tailWithSepRegex.exec(prefix)) !== null) {
      const matched = tailWithSepMatch[0];
      const tailPart = matched.slice(0, matched.lastIndexOf('尾'));
      const digits = tailPart.replace(/[.，]/g, '').split('');
      digits.forEach((digit: string) => {
        const d = parseInt(digit);
        const nums: number[] = [];
        for (let i = 1; i <= 49; i++) if (i % 10 === d) nums.push(i);
        if (nums.length > 0) allTailGroups.push(nums);
      });
      remainingPrefix = remainingPrefix.replace(matched, ' ');
    }

    // Step 2: 剩余部分按原逻辑处理
    const subPrefixes = remainingPrefix.split(/[\s\+\.\,，。；;\/&|\-\*:\uff1a]+/).filter(Boolean);

    subPrefixes.forEach(sub => {
      const bases: number[][] = [];
      const tailBases: number[][] = [];
      
      // 1. Extract Bases (Numbers, Zodiacs, Head/Tail)
      // Head/Tail
      const headMatches = sub.match(/(\d+)头/g);
      if (headMatches) {
        headMatches.forEach(m => {
          const digits = m.match(/(\d+)头/)![1].split('');
          digits.forEach(digit => {
            const d = parseInt(digit);
            const nums: number[] = [];
            if (d === 0) nums.push(...[1, 2, 3, 4, 5, 6, 7, 8, 9]);
            else if (d >= 1 && d <= 4) {
              for (let i = d * 10; i < (d + 1) * 10 && i <= 49; i++) nums.push(i);
            }
            if (nums.length > 0) bases.push(nums);
          });
        });
      }

      const tailMatches = sub.match(/(\d+(?:[.,，]\d+)*[.,，]?)尾/g);
      if (tailMatches) {
        tailMatches.forEach(m => {
          const tailPart = m.match(/(\d+(?:[.,，]\d+)*[.,，]?)尾/)![1];
          const digits = tailPart.replace(/[.,，]/g, '').split('');
          digits.forEach(digit => {
            const d = parseInt(digit);
            const nums: number[] = [];
            for (let i = 1; i <= 49; i++) if (i % 10 === d) nums.push(i);
            if (nums.length > 0) tailBases.push(nums);
          });
        });
      }

      // Numbers
      let tempSub = sub.replace(/\d+(?:[.,，]\d+)*[.,，]?头/g, '').replace(/\d+(?:[.,，]\d+)*[.,，]?尾/g, '');
      const numMatches = tempSub.match(/\d+/g);
      if (numMatches) {
        numMatches.forEach(n => {
          const val = parseInt(n);
          if (val >= 1 && val <= 49) bases.push([val]);
        });
      }

      // Zodiacs
      const zodiacMatches = sub.match(/[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕]/g);
      if (zodiacMatches) {
        zodiacMatches.forEach(z => {
          if (z === '家') {
            domesticZodiacs.forEach(dz => bases.push(getNumbersForZodiac(dz)));
          } else if (z === '野') {
            wildZodiacs.forEach(wz => bases.push(getNumbersForZodiac(wz)));
          } else if (z === '男') {
            maleZodiacs.forEach(mz => bases.push(getNumbersForZodiac(mz)));
          } else if (z === '女') {
            femaleZodiacs.forEach(fz => bases.push(getNumbersForZodiac(fz)));
          } else if (z === '天') {
            heavenZodiacs.forEach(hz => bases.push(getNumbersForZodiac(hz)));
          } else if (z === '地') {
            earthZodiacs.forEach(ez => bases.push(getNumbersForZodiac(ez)));
          } else if (z === '吉' || z === '美') {
            luckyZodiacs.forEach(lz => bases.push(getNumbersForZodiac(lz)));
          } else if (z === '凶' || z === '丑') {
            unluckyZodiacs.forEach(uz => bases.push(getNumbersForZodiac(uz)));
          } else {
            bases.push(getNumbersForZodiac(z));
          }
        });
      }

      // 2. Extract Modifiers
      const colors = ['红', '绿', '蓝'].filter(c => sub.includes(c));
      const sizes = ['大', '小'].filter(s => sub.includes(s));
      const parities = ['单', '双'].filter(p => sub.replace(/合单/g, '').replace(/合双/g, '').includes(p));
      const sumParities = ['合单', '合双'].filter(sp => sub.includes(sp));

      // 3. Cartesian Product (only for non-tail bases)
      const baseOptions = bases.length > 0 ? bases : [numbers];
      const colorOptions = colors.length > 0 ? colors : [null];
      const sizeOptions = sizes.length > 0 ? sizes : [null];
      const parityOptions = parities.length > 0 ? parities : [null];
      const sumParityOptions = sumParities.length > 0 ? sumParities : [null];

      for (const b of baseOptions) {
        for (const c of colorOptions) {
          for (const s of sizeOptions) {
            for (const p of parityOptions) {
              for (const sp of sumParityOptions) {
                if (bases.length === 0 && !c && !s && !p && !sp) continue;

                let filtered = [...b];
                if (c === '红') filtered = filtered.filter(n => redNumbers.includes(n));
                if (c === '绿') filtered = filtered.filter(n => greenNumbers.includes(n));
                if (c === '蓝') filtered = filtered.filter(n => blueNumbers.includes(n));

                if (s === '大') filtered = filtered.filter(n => n >= 25);
                if (s === '小') filtered = filtered.filter(n => n <= 24);

                if (p === '单') filtered = filtered.filter(n => n % 2 !== 0);
                if (p === '双') filtered = filtered.filter(n => n % 2 === 0);

                if (sp === '合单') filtered = filtered.filter(n => isSumOdd(n));
                if (sp === '合双') filtered = filtered.filter(n => isSumEven(n));

                if (filtered.length > 0) {
                  allGroups.push(filtered);
                }
              }
            }
          }
        }
      }

      // Tail bases go directly to tailGroups (no modifier cartesian product)
      tailBases.forEach(nums => allTailGroups.push(nums));
    });

    return { groups: allGroups, tailGroups: allTailGroups };
  };

  interface MatchResult {
    start: number;
    end: number;
    type: string;
    groups: any[];
    original: string;
  }

  const allMatches: MatchResult[] = [];

  const addMatches = (regex: RegExp, type: string) => {
    const lines = textForPatterns.split(/(\r?\n)/);
    let currentOffset = 0;
    for (const line of lines) {
      regex.lastIndex = 0;
      let m;
      while ((m = regex.exec(line)) !== null) {
        const matchText = m[0];
        let offset = 0;
        // Skip leading punctuation/separators for highlighting and parsing
        while (offset < matchText.length && /[\s,，。；;.、/]/.test(matchText[offset])) {
          offset++;
        }

        allMatches.push({
          start: currentOffset + m.index + offset,
          end: currentOffset + m.index + matchText.length,
          type,
          groups: Array.from(m),
          original: matchText.substring(offset)
        });
      }
      currentOffset += line.length;
    }
  };

  // Collect all matches
  const HEAVY_KEYWORDS = ['三中三', '二中二', '三中二', '特碰', '连', '拖', '复试', '复式', '复', '六中', '六肖', '6中', '五中', '五肖', '5中', '四中', '四肖', '4中', '6肖', '5肖', '4肖', '二尾', '三尾', '四尾', '五尾', '两尾'];
  const hasHeavyKeyword = HEAVY_KEYWORDS.some(kw => textForPatterns.includes(kw));

  if (hasHeavyKeyword) {
    addMatches(REGEX_MULTI_ZODIAC_MULTI_GROUP_POST, 'MULTI_ZODIAC_MULTI_GROUP');
    addMatches(REGEX_MULTI_ZODIAC_MULTI_GROUP, 'MULTI_ZODIAC_MULTI_GROUP');
    addMatches(REGEX_MULTI_ZODIAC_ADVANCED, 'MULTI_ZODIAC_ADVANCED');
    addMatches(REGEX_MULTI_TAIL_ADVANCED, 'MULTI_TAIL_ADVANCED');
    addMatches(REGEX_TUO_ZODIAC, 'TUO_ZODIAC');
    addMatches(REGEX_TUO_ZODIAC_V3, 'TUO_ZODIAC_V3');
    addMatches(REGEX_TUO_ZODIAC_V4, 'TUO_ZODIAC_V4');
    addMatches(REGEX_SIX_ZODIAC, 'SIX_ZODIAC');
    addMatches(REGEX_COMBINATION_MULTI_TUO, 'COMBINATION_MULTI_TUO');
    addMatches(REGEX_COMBINATION_TUO, 'COMBINATION_TUO');
    addMatches(REGEX_COMBINATION_WIN_TUO_MULTI, 'COMBINATION_WIN_TUO_MULTI');
    addMatches(REGEX_COMBINATION_WIN, 'COMBINATION_WIN');
    addMatches(REGEX_THREE_CHOOSE_TWO_PREFIX, 'THREE_CHOOSE_TWO_PREFIX');
    addMatches(REGEX_FIVE_ZODIAC, 'FIVE_ZODIAC');
    addMatches(REGEX_FOUR_ZODIAC, 'FOUR_ZODIAC');
    addMatches(REGEX_MULTI_ZODIAC_HABIT, 'MULTI_ZODIAC_HABIT');
    addMatches(REGEX_MULTI_ZODIAC_HABIT_V2, 'MULTI_ZODIAC_HABIT');
    addMatches(REGEX_MULTI_ZODIAC_V2, 'MULTI_ZODIAC_V2');
    addMatches(REGEX_MULTI_ZODIAC, 'MULTI_ZODIAC');
    addMatches(REGEX_MULTI_TAIL_V2, 'MULTI_TAIL_V2');
    addMatches(REGEX_MULTI_TAIL_V3, 'MULTI_TAIL_V3');
  }

  // Light patterns always run
  addMatches(REGEX_RANGE_EACH, 'RANGE_EACH');
  addMatches(REGEX_EXCLUSION, 'EXCLUSION');
  addMatches(REGEX_NOT_IN_TAIL, 'NOT_IN_TAIL');
  addMatches(REGEX_NOT_IN, 'NOT_IN');
  addMatches(REGEX_NOT_IN_REVERSE, 'NOT_IN_REVERSE');
  addMatches(REGEX_PING, 'PING');
  addMatches(REGEX_TE_XIAO, 'TE_XIAO');
  addMatches(REGEX_BAO, 'BAO');
  addMatches(REGEX_ZODIAC_ATTR_STANDALONE, 'ZODIAC_ATTR_STANDALONE');
  addMatches(REGEX_TAIL, 'TAIL');
  addMatches(REGEX_FIVE_ELEMENTS, 'FIVE_ELEMENTS');
  addMatches(REGEX_HEAD_TAIL, 'HEAD_TAIL');
  addMatches(REGEX_SPECIAL_ATTR, 'SPECIAL_ATTR');
  addMatches(REGEX_ZHENGMA_POSITION, 'ZHENGMA_POSITION');
  addMatches(REGEX_EACH, 'EACH');
  addMatches(REGEX_FLAT_NUMBER, 'FLAT_NUMBER');
  addMatches(REGEX_GENERIC, 'GENERIC');

  // Sort matches by start index
  allMatches.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));

  const processedRanges: { start: number; end: number }[] = [];
  const amountRanges: { start: number; end: number }[] = [];

  const isOverlapping = (start: number, end: number) => {
    return processedRanges.some(r => (start < r.end && end > r.start));
  };

  const createEmptyBetItem = (originalMatch: string): BetItem => ({
    text: originalMatch.trim(),
    numberDeltas: {},
    flatNumberDeltas: {},
    zodiacDeltas: {},
    teXiaoDeltas: {},
    tailDeltas: {},
    specialAttributeDeltas: {},
    multiZodiacBets: [],
    sixZodiacBets: [],
    fiveZodiacBets: [],
    fourZodiacBets: [],
    multiTailBets: [],
    notInBets: [],
    combinationWinBets: [],
    zhengmaPositionBets: [],
    total: 0
  });

  allMatches.forEach(match => {
    if (isOverlapping(match.start, match.end)) return;

    const groups = match.groups;
    const item = createEmptyBetItem(match.original);
    const initialItemsCount = result.items.length;

    const pushSubItem = (sub: BetItem) => {
      sub._start = match.start;
      sub._end = match.end;
      result.items.push(sub);
    };

    switch (match.type) {
      case 'EXCLUSION': {
        const prefix = groups[1];
        const exclusionStr = groups[2];
        const amtStr = groups[3];

        const isFlat = prefix.includes('独平') || prefix.includes('平码');
        const cleanPrefix = prefix.replace('独平', '').replace('平码', '');
        const amt = chineseToNumber(amtStr);

        const baseNums = new Set([...parsePrefix(cleanPrefix).groups, ...parsePrefix(cleanPrefix).tailGroups].flat());
        const excludedNums = new Set([...parsePrefix(exclusionStr).groups, ...parsePrefix(exclusionStr).tailGroups].flat());

        const remainingNums = [...baseNums].filter(n => !excludedNums.has(n));

        if (isFlat) {
          remainingNums.forEach(n => {
            const subItem = createEmptyBetItem(`${n}${prefix.includes('独平') ? '独平' : '平码'}${amtStr}`);
            subItem.flatNumberDeltas[n] = (subItem.flatNumberDeltas[n] || 0) + amt;
            subItem.total = amt;
            result.parsedFlatBets[n] = (result.parsedFlatBets[n] || 0) + amt;
            pushSubItem(subItem);
            result.selectedNumbers.add(n);
          });
        } else {
          remainingNums.forEach(n => {
            item.numberDeltas[n] = (item.numberDeltas[n] || 0) + amt;
            item.total += amt;
            result.parsedBets[n] = (result.parsedBets[n] || 0) + amt;
            result.selectedNumbers.add(n);
          });
        }
        result.lastAmount = amt;
        break;
      }
      case 'SPECIAL_ATTR': {
        // 单字属性归一化为标准键（红→红波、大→大数等），确保赔率与中奖判断按既有键计算
        const rawAttr = groups[1];
        const singleAttrMap: Record<string, string> = {
          '红': '红波', '绿': '绿波', '蓝': '蓝波',
          '大': '大数', '小': '小数', '单': '单数', '双': '双数'
        };
        const attr = singleAttrMap[rawAttr] || rawAttr;
        const amt = chineseToNumber(groups[2]);
        item.specialAttributeDeltas[attr] = (item.specialAttributeDeltas[attr] || 0) + amt;
        item.total += amt;
        result.parsedSpecialAttributeBets[attr] = (result.parsedSpecialAttributeBets[attr] || 0) + amt;
        result.lastAmount = amt;
        break;
      }
      case 'ZHENGMA_POSITION': {
        // 🔴 '正x' 仅作为位置指令，位置定位由 wrapper 层的 zhengmaPositionMap 处理。
        // 这里只处理不包含定位指令的残留匹配（理论上应被空格替换干净），
        // 以及传统 '正X特+号码' 格式（若 wrapper 未拦截）。
        const posChar = groups[1];
        const numsStr = groups[3];
        const amt = chineseToNumber(groups[4]);

        const posMap: Record<string, number> = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6 };
        const position = posMap[posChar];
        if (!position || !amt) break;

        if (numsStr) {
          const nums = numsStr.match(/\d{1,2}/g)?.map((m: string) => parseInt(m, 10)).filter((n: number) => n >= 1 && n <= 49) || [];
          nums.forEach((n: number) => {
            const bet: ZhengmaPositionBet = { position, numbers: [n], amount: amt };
            item.zhengmaPositionBets.push(bet);
            item.total += amt;
            result.parsedZhengmaPositionBets.push(bet);
          });
        }
        result.lastAmount = amt;
        break;
      }
      // 🔴 新增：正码定位下注（通过 position 字段处理，不走 ZHENGMA_POSITION 正则）
      // 这种情况由 wrapper 层的 zhengmaPositionMap 处理，item.position 已设置
      // 这里只处理传统的 '正X特+号码' 格式
      case 'SIX_ZODIAC': {
        const zodiacStr = groups[1];
        const amt = chineseToNumber(groups[2]);
        const selectedZodiacs = expandZodiacs(zodiacStr);
        // 对生肖进行去重，确保复式计算时重复的生肖只计算一次
        const uniqueZodiacs = Array.from(new Set(selectedZodiacs));
        const bet = { zodiacs: uniqueZodiacs, amount: amt };
        item.sixZodiacBets.push(bet);
        item.total = amt;
        result.parsedSixZodiacBets.push(bet);
        result.lastAmount = amt;
        break;
      }
      case 'FIVE_ZODIAC': {
        const zodiacStr = groups[1];
        const amt = chineseToNumber(groups[2]);
        const selectedZodiacs = expandZodiacs(zodiacStr);
        // 对生肖进行去重，确保复式计算时重复的生肖只计算一次
        const uniqueZodiacs = Array.from(new Set(selectedZodiacs));
        const bet = { zodiacs: uniqueZodiacs, amount: amt };
        item.fiveZodiacBets.push(bet);
        item.total = amt;
        result.parsedFiveZodiacBets.push(bet);
        result.lastAmount = amt;
        break;
      }
      case 'FOUR_ZODIAC': {
        const zodiacStr = groups[1];
        const amt = chineseToNumber(groups[2]);
        const selectedZodiacs = expandZodiacs(zodiacStr);
        // 对生肖进行去重，确保复式计算时重复的生肖只计算一次
        const uniqueZodiacs = Array.from(new Set(selectedZodiacs));
        const bet = { zodiacs: uniqueZodiacs, amount: amt };
        item.fourZodiacBets.push(bet);
        item.total = amt;
        result.parsedFourZodiacBets.push(bet);
        result.lastAmount = amt;
        break;
      }
      case 'MULTI_ZODIAC_HABIT': {
        const zodiacStr = groups[1];
        const count1Str = groups[2];
        const type1Str = groups[3];
        const count2Str = groups[4];
        const type2Str = groups[5];
        const amt = chineseToNumber(groups[6]);
        
        const count1 = count1Str === '二' || count1Str === '2' || count1Str === '两' ? 2 :
                       count1Str === '三' || count1Str === '3' ? 3 :
                       count1Str === '四' || count1Str === '4' ? 4 :
                       count1Str === '五' || count1Str === '5' ? 5 :
                       count1Str === '六' || count1Str === '6' ? 6 : 2;
        
        const count2 = count2Str === '二' || count2Str === '2' || count2Str === '两' ? 2 :
                       count2Str === '三' || count2Str === '3' ? 3 :
                       count2Str === '四' || count2Str === '4' ? 4 :
                       count2Str === '五' || count2Str === '5' ? 5 :
                       count2Str === '六' || count2Str === '6' ? 6 : 2;
        
        const selectedZodiacs = expandZodiacs(zodiacStr);
        // 对生肖进行去重，确保复式计算时重复的生肖只计算一次
        const uniqueZodiacs = Array.from(new Set(selectedZodiacs));

        // First part: count1-zodiac bet
        if (uniqueZodiacs.length >= count1) {
          const combs = getCombinations<string>(uniqueZodiacs, count1);
          const isXiaoOnly = type1Str === '肖';
          const bet: MultiZodiacBet = {
            zodiacs: uniqueZodiacs,
            amount: amt,
            type: `${count1}${isXiaoOnly ? '肖' : '连'}`,
            tuoCount: combs.length,
            tuoGroups: combs
          };
          if (isXiaoOnly && count1 === 4) {
            item.fourZodiacBets.push(bet);
            result.parsedFourZodiacBets.push(bet);
          } else if (isXiaoOnly && count1 === 5) {
            item.fiveZodiacBets.push(bet);
            result.parsedFiveZodiacBets.push(bet);
          } else if (isXiaoOnly && count1 === 6) {
            item.sixZodiacBets.push(bet);
            result.parsedSixZodiacBets.push(bet);
          } else {
            item.multiZodiacBets.push(bet);
            result.parsedMultiZodiacBets.push(bet);
          }
          item.total += amt * combs.length;
        }
        
        // Second part: count2-zodiac bet
        if (uniqueZodiacs.length >= count2) {
          const combs = getCombinations<string>(uniqueZodiacs, count2);
          const isXiaoOnly = type2Str === '肖';
          const bet: MultiZodiacBet = {
            zodiacs: uniqueZodiacs,
            amount: amt,
            type: `${count2}${isXiaoOnly ? '肖' : '连'}`,
            tuoCount: combs.length,
            tuoGroups: combs
          };
          if (isXiaoOnly && count2 === 4) {
            item.fourZodiacBets.push(bet);
            result.parsedFourZodiacBets.push(bet);
          } else if (isXiaoOnly && count2 === 5) {
            item.fiveZodiacBets.push(bet);
            result.parsedFiveZodiacBets.push(bet);
          } else if (isXiaoOnly && count2 === 6) {
            item.sixZodiacBets.push(bet);
            result.parsedSixZodiacBets.push(bet);
          } else {
            item.multiZodiacBets.push(bet);
            result.parsedMultiZodiacBets.push(bet);
          }
          item.total += amt * combs.length;
        }
        
        result.lastAmount = amt;
        break;
      }
      case 'MULTI_ZODIAC_MULTI_GROUP': {
        // 判断是后置格式还是前置格式
        const isPostFormat = /[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕]/.test(groups[1] || '');

        let countStr = '';
        let typeStr = '';
        let allZodiacsStr = '';
        let amtStr = '';

        if (isPostFormat) {
          // 后置格式，例如：牛鸡虎，牛龙猪鸡，龙猪鸡蛇鼠 3连肖 各10
          allZodiacsStr = groups[1] || '';
          typeStr = groups[2] || '';
          amtStr = groups[4] || '';

          // 从 typeStr (如 "3连", "三连肖", "连肖") 提取连数前缀
          const countMatch = typeStr.match(/^[二三四五六23456两]/);
          countStr = countMatch ? countMatch[0] : '';
        } else {
          // 前置格式，例如：三连肖 牛鸡虎，牛龙猪鸡，龙猪鸡蛇鼠 各10
          countStr = groups[1] || '';
          typeStr = groups[2] || '';
          allZodiacsStr = groups[3] || '';
          amtStr = groups[4] || '';
        }

        const amt = chineseToNumber(amtStr);
        const isLian = typeStr.includes('连');
        const isXiaoOnly = (typeStr === '肖' || typeStr.endsWith('肖')) && !typeStr.includes('连');

        const zodiacGroups = allZodiacsStr.split(/[，,、/|&\s]+/).filter(s => s.length > 0);

        zodiacGroups.forEach(zStr => {
          const selectedZodiacs = expandZodiacs(zStr);
          // 对生肖进行去重，确保复式计算时重复的生肖只计算一次
          const uniqueZodiacs = Array.from(new Set(selectedZodiacs));

          // 🔴 动态连数匹配：如果未显式指定数字（如仅写了 "连肖"、"连"），则以该组生肖的实际字符个数作为连数
          let count = 2;
          if (countStr) {
            count = countStr === '二' || countStr === '2' || countStr === '两' ? 2 :
                    countStr === '三' || countStr === '3' ? 3 :
                    countStr === '四' || countStr === '4' ? 4 :
                    countStr === '五' || countStr === '5' ? 5 :
                    countStr === '六' || countStr === '6' ? 6 : 2;
          } else {
            count = uniqueZodiacs.length;
          }

          if (uniqueZodiacs.length >= count && count >= 2) {
            const combs = getCombinations<string>(uniqueZodiacs, count);
            const isCompound = uniqueZodiacs.length > count;

            if (isCompound) {
              const bet: MultiZodiacBet = {
                zodiacs: uniqueZodiacs,
                amount: amt,
                type: `${count}${isLian ? '连' : '肖'}`,
                tuoCount: combs.length,
                tuoGroups: combs
              };
              if (isXiaoOnly && count === 4) {
                item.fourZodiacBets.push(bet);
                result.parsedFourZodiacBets.push(bet);
              } else if (isXiaoOnly && count === 5) {
                item.fiveZodiacBets.push(bet);
                result.parsedFiveZodiacBets.push(bet);
              } else if (isXiaoOnly && count === 6) {
                item.sixZodiacBets.push(bet);
                result.parsedSixZodiacBets.push(bet);
              } else {
                item.multiZodiacBets.push(bet);
                result.parsedMultiZodiacBets.push(bet);
              }
              item.total += amt * combs.length;
            } else {
              // 🔴 核心修复：即使复式连数等于生肖数，也直接作为组合存储（把自身作为唯一组合放入 tuoGroups 中），
              // 这样前台下箭头渲染引擎在做 filter 展开时，能统一将”复式X连就是自身”的情况也以组合列表全部优雅展示出来！
              const bet: MultiZodiacBet = {
                zodiacs: uniqueZodiacs,
                amount: amt,
                type: `${count}${isLian ? '连' : '肖'}`,
                tuoCount: 1,
                tuoGroups: [uniqueZodiacs]
              };
              if (isXiaoOnly && count === 4) {
                item.fourZodiacBets.push(bet);
                result.parsedFourZodiacBets.push(bet);
              } else if (isXiaoOnly && count === 5) {
                item.fiveZodiacBets.push(bet);
                result.parsedFiveZodiacBets.push(bet);
              } else if (isXiaoOnly && count === 6) {
                item.sixZodiacBets.push(bet);
                result.parsedSixZodiacBets.push(bet);
              } else {
                item.multiZodiacBets.push(bet);
                result.parsedMultiZodiacBets.push(bet);
              }
              item.total += amt;
            }
          }
        });

        result.lastAmount = amt;
        break;
      }
      case 'MULTI_ZODIAC_V2': {
        const zodiacStr = groups[1];
        const featurePart = groups[2];

        const selectedZodiacs = expandZodiacs(zodiacStr);
        // 对生肖进行去重，确保复式计算时重复的生肖只计算一次
        const uniqueZodiacs = Array.from(new Set(selectedZodiacs));

        // Extract count from featurePart
        let count = uniqueZodiacs.length;
        const countMatch = featurePart.match(/([二三四五六七八九十2-9]|10|两)/);
        if (countMatch) {
          const countStr = countMatch[1];
          count = isNaN(parseInt(countStr)) ? chineseToNumber(countStr) : parseInt(countStr);
        }

        const amt = chineseToNumber(groups[3]);
        const isXiaoOnly = featurePart.includes('肖') && !featurePart.includes('连');

        if (uniqueZodiacs.length >= count) {
          const combs = getCombinations<string>(uniqueZodiacs, count);
          const isCompound = uniqueZodiacs.length > count;

          if (isCompound) {
            const bet: MultiZodiacBet = {
              zodiacs: uniqueZodiacs,
              amount: amt,
              type: `${count}${isXiaoOnly ? '肖' : '连'}`,
              tuoCount: combs.length,
              tuoGroups: combs
            };
            if (isXiaoOnly && count === 4) {
              item.fourZodiacBets.push(bet);
              result.parsedFourZodiacBets.push(bet);
            } else if (isXiaoOnly && count === 5) {
              item.fiveZodiacBets.push(bet);
              result.parsedFiveZodiacBets.push(bet);
            } else if (isXiaoOnly && count === 6) {
              item.sixZodiacBets.push(bet);
              result.parsedSixZodiacBets.push(bet);
            } else {
              item.multiZodiacBets.push(bet);
              result.parsedMultiZodiacBets.push(bet);
            }
            item.total += amt * combs.length;
          } else {
            // 🔴 核心修复：即使复式连数等于生肖数，也直接作为组合存储，这样能点击下箭头进行列表展示自身
            const bet: MultiZodiacBet = {
              zodiacs: uniqueZodiacs,
              amount: amt,
              type: `${count}${isXiaoOnly ? '肖' : '连'}`,
              tuoCount: 1,
              tuoGroups: [uniqueZodiacs]
            };
            if (isXiaoOnly && count === 4) {
              item.fourZodiacBets.push(bet);
              result.parsedFourZodiacBets.push(bet);
            } else if (isXiaoOnly && count === 5) {
              item.fiveZodiacBets.push(bet);
              result.parsedFiveZodiacBets.push(bet);
            } else if (isXiaoOnly && count === 6) {
              item.sixZodiacBets.push(bet);
              result.parsedSixZodiacBets.push(bet);
            } else {
              item.multiZodiacBets.push(bet);
              result.parsedMultiZodiacBets.push(bet);
            }
            item.total += amt;
          }
          result.lastAmount = amt;
        }
        break;
      }
      case 'MULTI_ZODIAC_ADVANCED': {
        const countStr = groups[1] || groups[2];  // 只取数字量词，不取 groups[3]（连肖/连）
        const isXiaoOnly = !!groups[2];
        const zodiacStr = groups[4];
        const amt = chineseToNumber(groups[5]);

        const zodiacsInEntry = expandZodiacs(zodiacStr);
        const uniqueZodiacs = Array.from(new Set(zodiacsInEntry));
        // 无数字量词时，以生肖数量为连数（而非硬编码为2）
        const count = countStr
          ? (countStr === '二' || countStr === '2' || countStr === '两' ? 2 :
             countStr === '三' || countStr === '3' ? 3 :
             countStr === '四' || countStr === '4' ? 4 :
             countStr === '五' || countStr === '5' ? 5 :
             countStr === '六' || countStr === '6' ? 6 : 2)
          : uniqueZodiacs.length;
        if (uniqueZodiacs.length >= count) {
          const combs = getCombinations<string>(uniqueZodiacs, count);
          const isCompound = uniqueZodiacs.length > count;

          if (isCompound) {
            const bet: MultiZodiacBet = {
              zodiacs: uniqueZodiacs,
              amount: amt,
              type: `${count}${isXiaoOnly ? '肖' : '连'}`,
              tuoCount: combs.length,
              tuoGroups: combs
            };
            if (isXiaoOnly && count === 4) {
              item.fourZodiacBets.push(bet);
              result.parsedFourZodiacBets.push(bet);
            } else if (isXiaoOnly && count === 5) {
              item.fiveZodiacBets.push(bet);
              result.parsedFiveZodiacBets.push(bet);
            } else if (isXiaoOnly && count === 6) {
              item.sixZodiacBets.push(bet);
              result.parsedSixZodiacBets.push(bet);
            } else {
              item.multiZodiacBets.push(bet);
              result.parsedMultiZodiacBets.push(bet);
            }
            item.total += amt * combs.length;
          } else {
            const bet: MultiZodiacBet = {
              zodiacs: uniqueZodiacs,
              amount: amt,
              type: `${count}${isXiaoOnly ? '肖' : '连'}`,
              tuoCount: 1,
              tuoGroups: [uniqueZodiacs]
            };
            if (isXiaoOnly && count === 4) {
              item.fourZodiacBets.push(bet);
              result.parsedFourZodiacBets.push(bet);
            } else if (isXiaoOnly && count === 5) {
              item.fiveZodiacBets.push(bet);
              result.parsedFiveZodiacBets.push(bet);
            } else if (isXiaoOnly && count === 6) {
              item.sixZodiacBets.push(bet);
              result.parsedSixZodiacBets.push(bet);
            } else {
              item.multiZodiacBets.push(bet);
              result.parsedMultiZodiacBets.push(bet);
            }
            item.total += amt;
          }
        }
        result.lastAmount = amt;
        break;
      }
      case 'MULTI_ZODIAC': {
        const zodiacStr = groups[1];
        const amt = chineseToNumber(groups[2]);
        const selectedZodiacs = expandZodiacs(zodiacStr);
        // 对生肖进行去重，确保复式计算时重复的生肖只计算一次
        const uniqueZodiacs = Array.from(new Set(selectedZodiacs));
        const bet = { zodiacs: uniqueZodiacs, amount: amt };
        item.multiZodiacBets.push(bet);
        item.total = amt;
        result.parsedMultiZodiacBets.push(bet);
        result.lastAmount = amt;
        break;
      }
      case 'TUO_ZODIAC': {
        const countStr = groups[1];
        const count = countStr === '二' || countStr === '2' || countStr === '两' ? 2 :
                      countStr === '三' || countStr === '3' ? 3 :
                      countStr === '四' || countStr === '4' ? 4 :
                      countStr === '五' || countStr === '5' ? 5 : 2;
        const zodiacStr = groups[2];
        const amt = chineseToNumber(groups[3]);
        const selectedZodiacs = expandZodiacs(zodiacStr);
        // 对生肖进行去重，确保复式计算时重复的生肖只计算一次
        const uniqueZodiacs = Array.from(new Set(selectedZodiacs));
        if (uniqueZodiacs.length >= count) {
          const combs = getCombinations<string>(uniqueZodiacs, count);
          const isCompound = uniqueZodiacs.length > count;

          if (isCompound) {
            const bet: MultiZodiacBet = {
              zodiacs: uniqueZodiacs,
              amount: amt,
              type: `${count}连`,
              tuoCount: combs.length,
              tuoGroups: combs
            };
            item.multiZodiacBets.push(bet);
            item.total += amt * combs.length;
            result.parsedMultiZodiacBets.push(bet);
          } else {
            combs.forEach(c => {
              const bet = { zodiacs: c, amount: amt };
              item.multiZodiacBets.push(bet);
              item.total += amt;
              result.parsedMultiZodiacBets.push(bet);
            });
          }
          result.lastAmount = amt;
        }
        break;
      }
      case 'TUO_ZODIAC_V3':
      case 'TUO_ZODIAC_V4': {
        const getZodiacTokens = (str: string): string[] => {
          const tokens: string[] = [];
          const matches = str.match(/[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕]/g);
          if (matches) {
            matches.forEach(m => {
              if (m === '家') tokens.push(...domesticZodiacs);
              else if (m === '野') tokens.push(...wildZodiacs);
              else if (m === '男') tokens.push(...maleZodiacs);
              else if (m === '女') tokens.push(...femaleZodiacs);
              else if (m === '天') tokens.push(...heavenZodiacs);
              else if (m === '地') tokens.push(...earthZodiacs);
              else if (m === '吉' || m === '美') tokens.push(...luckyZodiacs);
              else if (m === '凶' || m === '丑') tokens.push(...unluckyZodiacs);
              // 新增占位符处理
              else if (m === '⚙') tokens.push(...metalZodiacs);
              else if (m === '⚘') tokens.push(...woodZodiacs);
              else if (m === '⚡') tokens.push(...waterZodiacs);
              else if (m === '⚗') tokens.push(...fireZodiacs);
              else if (m === '⚛') tokens.push(...earthZodiacs_Zodiac);
              else if (m === '⚐') tokens.push(...redZodiacs);
              else if (m === '⚑') tokens.push(...blueZodiacs);
              else if (m === '⚒') tokens.push(...greenZodiacs);
              else if (m === '⚔') tokens.push(...frontZodiacs);
              else if (m === '⚕') tokens.push(...backZodiacs);
              else tokens.push(m);
            });
          }
          return tokens;
        };

        const baseZodiacs = getZodiacTokens(match.type === 'TUO_ZODIAC_V3' ? groups[1] : groups[2]);
        const trailingZodiacs = getZodiacTokens(match.type === 'TUO_ZODIAC_V3' ? groups[2] : groups[3]);
        // 对生肖进行去重，确保复式计算时重复的生肖只计算一次
        const uniqueBaseZodiacs = Array.from(new Set(baseZodiacs));
        // 对拖肖进行去重，并且过滤掉与基础生肖重复的部分
        const baseSet = new Set(uniqueBaseZodiacs);
        const uniqueTrailingZodiacs = Array.from(new Set(trailingZodiacs)).filter(z => !baseSet.has(z));
        const countStr = match.type === 'TUO_ZODIAC_V3' ? groups[3] : groups[1];
        const count = isNaN(parseInt(countStr)) ? chineseToNumber(countStr) : parseInt(countStr);
        const amt = chineseToNumber(match.type === 'TUO_ZODIAC_V3' ? groups[4] : groups[4]);

        const needed = count - uniqueBaseZodiacs.length;
        if (needed > 0 && uniqueTrailingZodiacs.length >= needed) {
          const combs = getCombinations<string>(uniqueTrailingZodiacs, needed);
          const bet: MultiZodiacBet = {
            zodiacs: [...uniqueBaseZodiacs, ...uniqueTrailingZodiacs],
            amount: amt,
            type: `${count}连`,
            isTuo: true,
            tuoBase: uniqueBaseZodiacs.join(''),
            tuoFollowers: uniqueTrailingZodiacs.join(''),
            tuoCount: combs.length,
            tuoGroups: combs.map(c => [...uniqueBaseZodiacs, ...c])
          };
          item.multiZodiacBets.push(bet);
          item.total += amt * combs.length;
          result.parsedMultiZodiacBets.push(bet);
          result.lastAmount = amt;
        }
        break;
      }
      case 'NOT_IN_TAIL': {
        const tailsStr = groups[1];
        const xStr = groups[2];
        const amt = chineseToNumber(groups[3]);

        const x = chineseToNumber(xStr);
        const tails = tailsStr.match(/\d/g);
        const numsList: number[] = [];

        if (tails) {
          tails.forEach((tailChar: string) => {
            const tail = parseInt(tailChar);
            for (let i = 1; i <= 49; i++) {
              if (i % 10 === tail) {
                numsList.push(i);
              }
            }
          });
        }

        const nums = Array.from(new Set(numsList)).sort((a, b) => a - b);

        if (nums.length === x) {
          const bet = { x, numbers: nums, amount: amt };
          item.notInBets.push(bet);
          item.total = amt;
          result.parsedNotInBets.push(bet);
          result.lastAmount = amt;
        } else if (nums.length > x) {
          result.errors.push(`${x}不中号码过多 (当前${nums.length}个)`);
        } else {
          result.errors.push(`${x}不中号码不足 (当前${nums.length}个)`);
        }
        break;
      }
      case 'NOT_IN':
      case 'NOT_IN_REVERSE': {
        const isReverse = match.type === 'NOT_IN_REVERSE';
        const xStr = isReverse ? groups[2] : groups[1];
        const content = isReverse ? groups[1] : groups[2];
        const amt = chineseToNumber(groups[3]);
        
        const x = chineseToNumber(xStr);
        const numsList: number[] = [];
        const digitMatches = content.match(/\d+/g);
        if (digitMatches) {
          digitMatches.forEach((m: string) => {
            const n = parseInt(m);
            if (n >= 1 && n <= 49) numsList.push(n);
          });
        }
        for (const char of content) {
          if (zodiacs.includes(char)) {
            const zNums = numbers.filter(n => getZodiacFromNumber(n) === char);
            numsList.push(...zNums);
          }
        }
        const nums = Array.from(new Set(numsList)).sort((a, b) => a - b);
        
        if (nums.length === x) {
          const bet = { x, numbers: nums, amount: amt };
          item.notInBets.push(bet);
          item.total = amt;
          result.parsedNotInBets.push(bet);
          result.lastAmount = amt;
        } else if (nums.length > x) {
          result.errors.push(`${x}不中号码过多 (当前${nums.length}个)`);
        } else {
          result.errors.push(`${x}不中号码不足 (当前${nums.length}个)`);
        }
        break;
      }
      case 'BAO': {
        const zodiacStr = groups[1] || groups[2];
        const isEach = !!groups[3];
        const amt = chineseToNumber(groups[4]);
        const tokens = expandZodiacs(zodiacStr);
        tokens.forEach(z => {
          if (zodiacs.includes(z)) {
            const nums = getNumbersForZodiac(z);
            if (nums.length > 0) {
              const amtPerNum = isEach ? amt : (amt / nums.length);
              nums.forEach(n => {
                item.numberDeltas[n] = (item.numberDeltas[n] || 0) + amtPerNum;
                result.parsedBets[n] = (result.parsedBets[n] || 0) + amtPerNum;
                result.selectedNumbers.add(n);
              });
              item.total += isEach ? (amt * nums.length) : amt;
            }
          }
        });
        result.lastAmount = amt;
        break;
      }
      case 'TE_XIAO': {
        const zodiacStr = groups[1] || groups[2];
        const isEach = !!groups[3];
        const amt = chineseToNumber(groups[4]);
        const tokens = expandZodiacs(zodiacStr);
        tokens.forEach(z => {
          if (zodiacs.includes(z)) {
            item.teXiaoDeltas[z] = (item.teXiaoDeltas[z] || 0) + amt;
            item.total += amt;
            result.parsedTeXiaoBets[z] = (result.parsedTeXiaoBets[z] || 0) + amt;
          }
        });
        result.lastAmount = amt;
        break;
      }
      case 'PING': {
        const zodiacStr = groups[1] || groups[2];
        const amt = chineseToNumber(groups[4]);
        const tokens = expandZodiacs(zodiacStr);
        tokens.forEach(z => {
          if (zodiacs.includes(z)) {
            item.zodiacDeltas[z] = (item.zodiacDeltas[z] || 0) + amt;
            item.total += amt;
            result.parsedZodiacBets[z] = (result.parsedZodiacBets[z] || 0) + amt;
          }
        });
        result.lastAmount = amt;
        break;
      }
      case 'ZODIAC_ATTR_STANDALONE': {
        // 处理单独的生肖属性占位符（如"金肖各10"被替换为"⚙各10"）
        const placeholderStr = groups[1];
        const isEach = !!groups[2]; // 检查是否有"各"、"每"等字符
        const amt = chineseToNumber(groups[3]);
        const tokens = expandZodiacs(placeholderStr);

        // 默认按照"包肖"处理（分配到号码）
        tokens.forEach(z => {
          if (zodiacs.includes(z)) {
            const nums = getNumbersForZodiac(z);
            if (nums.length > 0) {
              const amtPerNum = isEach ? amt : (amt / nums.length); // 如果有"各"则每个号码都是该金额，否则平均分配
              nums.forEach(n => {
                item.numberDeltas[n] = (item.numberDeltas[n] || 0) + amtPerNum;
                result.parsedBets[n] = (result.parsedBets[n] || 0) + amtPerNum;
                result.selectedNumbers.add(n);
              });
              item.total += isEach ? (amt * nums.length) : amt;
            }
          }
        });
        result.lastAmount = amt;
        break;
      }
      case 'HEAD_TAIL': {
        const digits = groups[1].split('');
        const type = groups[2];
        const amt = chineseToNumber(groups[3]);
        
        let totalNums = 0;
        digits.forEach((digit: string) => {
          const d = parseInt(digit);
          let nums: number[] = [];
          if (type === '头') {
            if (d === 0) {
              nums = [1, 2, 3, 4, 5, 6, 7, 8, 9];
            } else if (d >= 1 && d <= 4) {
              for (let i = d * 10; i < (d + 1) * 10 && i <= 49; i++) {
                nums.push(i);
              }
            }
          } else if (type === '尾') {
            for (let i = 1; i <= 49; i++) {
              if (i % 10 === d) {
                nums.push(i);
              }
            }
          }
          
          if (nums.length > 0) {
            nums.forEach(n => {
              item.numberDeltas[n] = (item.numberDeltas[n] || 0) + amt;
              result.parsedBets[n] = (result.parsedBets[n] || 0) + amt;
              result.selectedNumbers.add(n);
            });
            totalNums += nums.length;
          }
        });
        item.total = amt * totalNums;
        result.lastAmount = amt;
        break;
      }
      case 'TAIL': {
        const tailStr = groups[1];
        const amt = chineseToNumber(groups[2]);
        // 支持 `.`/`，` 分隔的多数字尾，如 `2，6` 或 `2.6`
        const tails = tailStr.split(/[.,，]/).flatMap((s: string) => s.split('')).map(Number);
        let totalAmt = 0;
        tails.forEach((tail: number) => {
          item.tailDeltas[tail] = (item.tailDeltas[tail] || 0) + amt;
          totalAmt += amt;
          result.parsedTailBets[tail] = (result.parsedTailBets[tail] || 0) + amt;
        });
        item.total = totalAmt;
        result.lastAmount = amt;
        break;
      }
      case 'FIVE_ELEMENTS': {
        const elementStr = groups[1];
        const amt = chineseToNumber(groups[2]);
        const elementsMatch = elementStr.match(/[金木水火土]/g);
        const elements = elementsMatch ? Array.from(new Set(elementsMatch)) : [];
        let totalNums = 0;
        elements.forEach(element => {
          const nums = fiveElements[element as string] || [];
          nums.forEach(n => {
            item.numberDeltas[n] = (item.numberDeltas[n] || 0) + amt;
            result.parsedBets[n] = (result.parsedBets[n] || 0) + amt;
            result.selectedNumbers.add(n);
          });
          totalNums += nums.length;
        });
        item.total = amt * totalNums;
        result.lastAmount = amt;
        break;
      }
      case 'MULTI_TAIL_V2': {
        const tailStr = groups[1];
        const countStr = groups[2];
        const amt = chineseToNumber(groups[3]);
        // 从 tailStr 提取纯数字列表（支持 `.`/`，` 分隔或连续数字如 `7528`）
        const selectedTails = tailStr.split(/[.,，]/).flatMap((s: string) => s.split(''));
        const count = !countStr ? selectedTails.length : (isNaN(parseInt(countStr)) ? chineseToNumber(countStr) : parseInt(countStr));
        const combs = getCombinations<string>(selectedTails, count);
        combs.forEach(c => {
          const bet = { zodiacs: c, amount: amt };
          item.multiTailBets.push(bet);
          item.total += amt;
          result.parsedMultiTailBets.push(bet);
        });
        result.lastAmount = amt;
        break;
      }
      case 'MULTI_TAIL_V3': {
        const countStr = groups[1] || groups[2];
        const count = countStr === '二' || countStr === '2' || countStr === '两' ? 2 :
                      countStr === '三' || countStr === '3' ? 3 :
                      countStr === '四' || countStr === '4' ? 4 :
                      countStr === '五' || countStr === '5' ? 5 : 2;
        const tails = groups.slice(3, 8).filter(Boolean).map(String) as string[];
        const amt = chineseToNumber(groups[8]);
        if (tails.length >= count) {
          const combs = getCombinations<string>(tails, count);
          combs.forEach(c => {
            const bet = { zodiacs: c, amount: amt };
            item.multiTailBets.push(bet);
            item.total += amt;
            result.parsedMultiTailBets.push(bet);
          });
          result.lastAmount = amt;
        }
        break;
      }
      case 'MULTI_TAIL_ADVANCED': {
        const countStr = groups[1] || groups[2];
        const count = countStr === '二' || countStr === '2' || countStr === '两' ? 2 :
                      countStr === '三' || countStr === '3' ? 3 :
                      countStr === '四' || countStr === '4' ? 4 :
                      countStr === '五' || countStr === '5' ? 5 : 2;
        const content = groups[3];
        
        const innerRegex = /(?:\s*)((?:\d[\s,，。；;.、/\-*]*){2,10})[^\d\n\r各每号]*?(\d+(?:\.\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:元|块|米|个|元|块|斤|文|闷)?/g;
        let m;
        while ((m = innerRegex.exec(content)) !== null) {
          const tailStr = m[1];
          const amt = chineseToNumber(m[2]);
          const selectedTails = tailStr.split('').filter(t => /\d/.test(t));
          if (selectedTails.length >= count) {
            const combs = getCombinations<string>(selectedTails, count);
            combs.forEach(c => {
              const bet = { zodiacs: c, amount: amt };
              item.multiTailBets.push(bet);
              item.total += amt;
              result.parsedMultiTailBets.push(bet);
            });
          }
        }
        result.lastAmount = 0;
        break;
      }
      case 'COMBINATION_WIN_TUO_MULTI': {
        const baseStr = groups[1];
        const followerStr = groups[2];
        const typeStr = groups[3];
        const amt = chineseToNumber(groups[4]);

        const type = typeStr as '三中三' | '二中二' | '三中二' | '特碰';
        const targetSize = type === '三中三' ? 3 : type === '三中二' ? 2 : 2;

        // Parse base numbers
        const baseMatches = baseStr.match(/\d{1,2}/g);
        const baseNumbers: number[] = [];
        if (baseMatches) {
          baseMatches.forEach((m: string) => {
            const n = parseInt(m);
            if (n >= 1 && n <= 49) baseNumbers.push(n);
          });
        }

        // Parse follower numbers
        const followerMatches = followerStr.match(/\d{1,2}/g);
        const followerNumbers: number[] = [];
        if (followerMatches) {
          followerMatches.forEach((m: string) => {
            const n = parseInt(m);
            if (n >= 1 && n <= 49) followerNumbers.push(n);
          });
        }

        // 生成所有组合：每个 base 分别与每个 follower 组合
        const allTuoGroups: number[][] = [];
        baseNumbers.forEach(base => {
          followerNumbers.forEach(follower => {
            const combined = [base, follower].sort((a, b) => a - b);
            if (combined.length === targetSize) {
              allTuoGroups.push(combined);
            }
          });
        });

        if (allTuoGroups.length > 0) {
          const bet: CombinationWinBet = {
            type,
            numbers: allTuoGroups[0],
            amount: amt,
            isTuo: true,
            tuoBase: baseStr.trim(),
            tuoFollowers: followerStr.trim(),
            tuoCount: allTuoGroups.length,
            tuoGroups: allTuoGroups
          };
          item.combinationWinBets.push(bet);
          item.total += amt * allTuoGroups.length;
          result.parsedCombinationWinBets.push(bet);
        }

        result.lastAmount = amt;
        break;
      }
      case 'COMBINATION_MULTI_TUO': {
        const typeStart = groups[1];
        const chainStr = groups[2];
        const typeEnd = groups[3];
        const amt = chineseToNumber(groups[4]);

        const typeStr = typeStart || typeEnd || '';
        const types: ('三中三' | '二中二' | '三中二' | '特碰')[] = [];
        if (typeStr.includes('三中三')) types.push('三中三');
        if (typeStr.includes('二中二')) types.push('二中二');
        if (typeStr.includes('三中二')) types.push('三中二');
        if (typeStr.includes('特碰')) types.push('特碰');

        if (types.length === 0 || !chainStr) break;

        // 按拖字分割得到各段（拖字前后可有空格）
        const segmentStrings = chainStr.split(/\s*[拖拖]\s*/);

        // 展开每段为号码池（支持12生肖/头数/尾数/纯数字，段内取并集，多位头/尾分割成单数字各自带属性）
        const expandSegment = (seg: string): number[] => {
          const tokens = seg.match(/\d+头|\d+尾|[马蛇龙兔虎牛鼠猪狗鸡猴羊]|\d{1,2}/g) || [];
          const nums: number[] = [];
          tokens.forEach((t: string) => {
            if (t.endsWith('头')) {
              const headStr = t.slice(0, -1);  // "12头" → "12"
              for (const digit of headStr) {
                const head = parseInt(digit);
                if (head === 0) {
                  for (let i = 1; i <= 9; i++) nums.push(i);
                } else if (head >= 1 && head <= 4) {
                  for (let i = head * 10; i < (head + 1) * 10 && i <= 49; i++) nums.push(i);
                }
              }
            } else if (t.endsWith('尾')) {
              const tailStr = t.slice(0, -1);  // "25尾" → "25"
              for (const digit of tailStr) {
                const tail = parseInt(digit);
                for (let i = 1; i <= 49; i++) if (i % 10 === tail) nums.push(i);
              }
            } else if (/^\d+$/.test(t)) {
              const n = parseInt(t);
              if (n >= 1 && n <= 49) nums.push(n);
            } else {
              nums.push(...getNumbersForZodiac(t));
            }
          });
          return Array.from(new Set(nums));
        };

        const segmentNumbers: number[][] = segmentStrings
          .map(expandSegment)
          .filter((seg: number[]) => seg.length > 0);

        if (segmentNumbers.length < 3) break;

        // 笛卡尔积：每段各取一个号码
        const cartMulti = <T>(arrays: T[][]): T[][] =>
          arrays.reduce<T[][]>(
            (acc, arr) => acc.flatMap(d => arr.map(e => [...d, e])),
            [[]]
          );

        types.forEach(type => {
          // 三中三和三中二每组需要3个号码，二中二和特碰需要2个
          const targetSize = (type === '三中三' || type === '三中二') ? 3 : 2;
          // 只使用前 targetSize 段（多余段忽略）
          const usedSegments = segmentNumbers.slice(0, targetSize);
          if (usedSegments.length < targetSize) return;

          const allCombos = cartMulti(usedSegments);
          const seenGroups = new Set<string>();
          const allTuoGroups: number[][] = [];

          allCombos.forEach(combo => {
            const unique = Array.from(new Set(combo)).sort((a, b) => a - b);
            if (unique.length === targetSize) {
              const key = unique.join(',');
              if (!seenGroups.has(key)) {
                seenGroups.add(key);
                allTuoGroups.push(unique);
              }
            }
          });

          if (allTuoGroups.length > 0) {
            const bet: CombinationWinBet = {
              type,
              numbers: allTuoGroups[0],
              amount: amt,
              isTuo: true,
              tuoBase: segmentStrings[0].trim(),
              tuoFollowers: segmentStrings.slice(1).join('拖').trim(),
              tuoCount: allTuoGroups.length,
              tuoGroups: allTuoGroups,
            };
            item.combinationWinBets.push(bet);
            item.total += amt * allTuoGroups.length;
            result.parsedCombinationWinBets.push(bet);
          }
        });

        result.lastAmount = amt;
        break;
      }
      case 'COMBINATION_TUO': {
        const typeStart = groups[1];
        const baseStr = groups[2];
        const followerStr = groups[3];
        const typeEnd = groups[4];
        const amt = chineseToNumber(groups[5]);

        const typeStr = typeStart || typeEnd || '';
        const types: ('三中三' | '二中二' | '三中二' | '特碰')[] = [];
        if (typeStr.includes('三中三')) types.push('三中三');
        if (typeStr.includes('二中二')) types.push('二中二');
        if (typeStr.includes('三中二')) types.push('三中二');
        if (typeStr.includes('特碰')) types.push('特碰');

        const getTokens = (str: string): string[] => {
          const tokens: string[] = [];
          const matches = str.match(/\d+头|\d+尾|[马蛇龙兔虎牛鼠猪狗鸡猴羊]|\d{1,2}/g);
          if (matches) tokens.push(...matches);
          return tokens;
        };

        const getNumbersForToken = (t: string): number[] => {
          if (t.endsWith('头')) {
            const headStr = t.slice(0, -1);  // "12头" → "12"
            const nums: number[] = [];
            for (const digit of headStr) {
              const head = parseInt(digit);
              if (head === 0) {
                for (let i = 1; i <= 9; i++) nums.push(i);
              } else if (head >= 1 && head <= 4) {
                for (let i = head * 10; i < (head + 1) * 10 && i <= 49; i++) nums.push(i);
              }
            }
            return nums;
          }
          if (t.endsWith('尾')) {
            const tailStr = t.slice(0, -1);  // "25尾" → "25"
            const nums: number[] = [];
            for (const digit of tailStr) {
              const tail = parseInt(digit);
              for (let i = 1; i <= 49; i++) if (i % 10 === tail) nums.push(i);
            }
            return nums;
          }
          if (/^\d+$/.test(t)) {
            const n = parseInt(t);
            return n >= 1 && n <= 49 ? [n] : [];
          }
          // 12生肖
          return getNumbersForZodiac(t);
        };

        // 段内所有 token 展开取并集 → 号码池，各段各取1号
        const baseNumbers = Array.from(new Set(getTokens(baseStr).flatMap(t => getNumbersForToken(t))));
        const followerNumbers = Array.from(new Set(getTokens(followerStr).flatMap(t => getNumbersForToken(t))));

        types.forEach(type => {
          // 单拖只有2段，三中三/三中二需要3段，不识别
          if (type === '三中三' || type === '三中二') return;

          // 二中二/特碰：base池各取1，follower池各取1，组成2元组
          const seenGroups = new Set<string>();
          const allTuoGroups: number[][] = [];
          baseNumbers.forEach((b: number) => {
            followerNumbers.forEach((f: number) => {
              if (b !== f) {
                const combined = [b, f].sort((a, b) => a - b);
                const key = combined.join(',');
                if (!seenGroups.has(key)) {
                  seenGroups.add(key);
                  allTuoGroups.push(combined);
                }
              }
            });
          });

          if (allTuoGroups.length > 0) {
            const bet: CombinationWinBet = {
              type,
              numbers: allTuoGroups[0],
              amount: amt,
              isTuo: true,
              tuoBase: baseStr.trim(),
              tuoFollowers: followerStr.trim(),
              tuoCount: allTuoGroups.length,
              tuoGroups: allTuoGroups
            };
            item.combinationWinBets.push(bet);
            item.total += amt * allTuoGroups.length;
            result.parsedCombinationWinBets.push(bet);
          }
        });
        result.lastAmount = amt;
        break;
      }
      case 'THREE_CHOOSE_TWO_PREFIX':
      case 'COMBINATION_WIN': {
        const typeStart = groups[1];
        const numsStr = groups[2];
        const typeEnd = groups[3];
        const amt = chineseToNumber(groups[4]);
        
        const typeStr = typeStart || typeEnd || '';
        const types: ('三中三' | '二中二' | '三中二' | '特碰')[] = [];
        if (typeStr.includes('三中三')) types.push('三中三');
        if (typeStr.includes('二中二')) types.push('二中二');
        if (typeStr.includes('三中二')) types.push('三中二');
        if (typeStr.includes('特碰')) types.push('特碰');

        const getTokens = (str: string): string[] => {
          const tokens: string[] = [];
          const matches = str.match(/\d{1,2}尾|[马蛇龙兔虎牛鼠猪狗鸡猴羊家野男女天地吉凶美丑⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕]|\d{1,2}/g);
          if (matches) {
            matches.forEach(m => {
              if (m === '家') tokens.push(...domesticZodiacs);
              else if (m === '野') tokens.push(...wildZodiacs);
              else if (m === '男') tokens.push(...maleZodiacs);
              else if (m === '女') tokens.push(...femaleZodiacs);
              else if (m === '天') tokens.push(...heavenZodiacs);
              else if (m === '地') tokens.push(...earthZodiacs);
              else if (m === '吉' || m === '美') tokens.push(...luckyZodiacs);
              else if (m === '凶' || m === '丑') tokens.push(...unluckyZodiacs);
              // 新增占位符处理
              else if (m === '⚙') tokens.push(...metalZodiacs);
              else if (m === '⚘') tokens.push(...woodZodiacs);
              else if (m === '⚡') tokens.push(...waterZodiacs);
              else if (m === '⚗') tokens.push(...fireZodiacs);
              else if (m === '⚛') tokens.push(...earthZodiacs_Zodiac);
              else if (m === '⚐') tokens.push(...redZodiacs);
              else if (m === '⚑') tokens.push(...blueZodiacs);
              else if (m === '⚒') tokens.push(...greenZodiacs);
              else if (m === '⚔') tokens.push(...frontZodiacs);
              else if (m === '⚕') tokens.push(...backZodiacs);
              else tokens.push(m);
            });
          }
          return tokens;
        };

        const getNumbersForToken = (t: string): number[] => {
          if (t.endsWith('尾')) {
            const tail = parseInt(t);
            return numbers.filter(n => n % 10 === tail);
          }
          if (/\d/.test(t)) {
            return [parseInt(t)];
          }
          return getNumbersForZodiac(t);
        };

        const tokens = getTokens(numsStr);
        const allNumbers: number[] = [];
        tokens.forEach(t => {
          allNumbers.push(...getNumbersForToken(t));
        });
        const uniqueNumbers = Array.from(new Set(allNumbers)).sort((a, b) => a - b);
        const strongSeparators = /[,，;；/]/;

        types.forEach(type => {
          const typeItem = createEmptyBetItem(`${typeStart || ''}${numsStr}${typeEnd || ''}${groups[4]}`);

          // 三中二：固定选3个号码
          const count = type === '三中二' ? 3 : type === '三中三' ? 3 : 2;

          // 无强分隔符时，超过20个号码不解析（防止复式组合数爆炸）
          if (!strongSeparators.test(numsStr) && uniqueNumbers.length > 20) return;

          if (uniqueNumbers.length >= count) {
            let allCombs: number[][] = [];

            if (strongSeparators.test(numsStr)) {
              // 有强分隔符：按分组处理，每组独立计算
              const segments = numsStr.split(strongSeparators).filter(Boolean);
              segments.forEach((seg: string) => {
                const segTokens = getTokens(seg);
                const segNums: number[] = [];
                segTokens.forEach(st => segNums.push(...getNumbersForToken(st)));
                const uniqueSegNums = Array.from(new Set(segNums)).sort((a, b) => a - b);

                if (uniqueSegNums.length >= count) {
                  const combs = getCombinations<number>(uniqueSegNums, count);
                  allCombs.push(...combs);
                }
              });

              // Fallback if split didn't yield any valid bets
              if (allCombs.length === 0) {
                allCombs = getCombinations<number>(uniqueNumbers, count);
              }
            } else if (type === '三中二' && uniqueNumbers.length > 3) {
              // 三中二无分隔符但超过3个号码：整体 C(n,3) 复式拆分
              allCombs = getCombinations<number>(uniqueNumbers, 3);
            } else {
              // No strong separators, treat as one compound bet
              allCombs = getCombinations<number>(uniqueNumbers, count);
            }

            if (allCombs.length > 0) {
              const bet: CombinationWinBet = {
                type,
                numbers: allCombs[0],
                amount: amt,
                isTuo: false,
                tuoCount: allCombs.length,
                tuoGroups: allCombs
              };
              typeItem.combinationWinBets.push(bet);
              typeItem.total += amt * allCombs.length;
              result.parsedCombinationWinBets.push(bet);
              pushSubItem(typeItem);
            }
          }
        });
        result.lastAmount = amt;
        break;
      }
      case 'EACH': {
        const prefix = groups[1];
        const isFlat = prefix.includes('独平') || prefix.includes('平码');
        const cleanPrefix = prefix.replace('独平', '').replace('平码', '');
        const amt = chineseToNumber(groups[2]);
        const parsedPrefix = parsePrefix(cleanPrefix);

        if (isFlat) {
          parsedPrefix.groups.forEach((nums: number[]) => {
            nums.forEach((n: number) => {
              const subItem = createEmptyBetItem(`${n}${prefix.includes('独平') ? '独平' : '平码'}${groups[2]}`);
              subItem.flatNumberDeltas[n] = (subItem.flatNumberDeltas[n] || 0) + amt;
              subItem.total = amt;
              result.parsedFlatBets[n] = (result.parsedFlatBets[n] || 0) + amt;
              pushSubItem(subItem);
              result.selectedNumbers.add(n);
            });
          });
        } else {
          // 普通号码组写入 numberDeltas
          parsedPrefix.groups.forEach((nums: number[]) => {
            nums.forEach((n: number) => {
              item.numberDeltas[n] = (item.numberDeltas[n] || 0) + amt;
              item.total += amt;
              result.parsedBets[n] = (result.parsedBets[n] || 0) + amt;
              result.selectedNumbers.add(n);
            });
          });
          // 尾数各号：展开为具体号码写入 numberDeltas（每个号码各 amt）
          parsedPrefix.tailGroups.forEach((nums: number[]) => {
            nums.forEach((n: number) => {
              item.numberDeltas[n] = (item.numberDeltas[n] || 0) + amt;
              item.total += amt;
              result.parsedBets[n] = (result.parsedBets[n] || 0) + amt;
              result.selectedNumbers.add(n);
            });
          });
        }
        result.lastAmount = amt;
        break;
      }
      case 'RANGE_EACH': {
        const startStr = groups[1];
        const endStr = groups[2];
        const amt = chineseToNumber(groups[4]);

        const startNum = parseInt(startStr);
        const endNum = parseInt(endStr);

        if (!isNaN(startNum) && !isNaN(endNum)) {
          const min = Math.min(startNum, endNum);
          const max = Math.max(startNum, endNum);

          for (let n = min; n <= max; n++) {
            if (n >= 1 && n <= 49) {
              item.numberDeltas[n] = (item.numberDeltas[n] || 0) + amt;
              item.total += amt;
              result.parsedBets[n] = (result.parsedBets[n] || 0) + amt;
              result.selectedNumbers.add(n);
            }
          }
        }
        result.lastAmount = amt;
        break;
      }
      case 'FLAT_NUMBER': {
        const num1 = groups[1] || groups[3] || groups[5];
        const amt1 = groups[2] || groups[4] || groups[6];

        if (num1 && amt1) {
          const a = chineseToNumber(amt1);
          const nums = num1.match(/\d+/g)?.map(Number).filter((n: number) => n >= 1 && n <= 49) || [];
          nums.forEach((n: number) => {
            const subItem = createEmptyBetItem(`${n}平码${amt1}`);
            subItem.flatNumberDeltas[n] = (subItem.flatNumberDeltas[n] || 0) + a;
            subItem.total = a;
            result.parsedFlatBets[n] = (result.parsedFlatBets[n] || 0) + a;
            pushSubItem(subItem);
            result.selectedNumbers.add(n);
          });
          result.lastAmount = a;
        }
        break;
      }
      case 'GENERIC': {
        const prefix = groups[1];
        const isFlat = prefix.includes('独平') || prefix.includes('平码');
        const cleanPrefix = prefix.replace('独平', '').replace('平码', '');
        const amt = chineseToNumber(groups[2]);
        const parsedPrefix = parsePrefix(cleanPrefix);

        if (isFlat) {
          parsedPrefix.groups.forEach((nums: number[]) => {
            nums.forEach((n: number) => {
              const subItem = createEmptyBetItem(`${n}${prefix.includes('独平') ? '独平' : '平码'}${groups[2]}`);
              subItem.flatNumberDeltas[n] = (subItem.flatNumberDeltas[n] || 0) + amt;
              subItem.total = amt;
              result.parsedFlatBets[n] = (result.parsedFlatBets[n] || 0) + amt;
              pushSubItem(subItem);
              result.selectedNumbers.add(n);
            });
          });
        } else {
          parsedPrefix.groups.forEach((nums: number[]) => {
            nums.forEach((n: number) => {
              item.numberDeltas[n] = (item.numberDeltas[n] || 0) + amt;
              item.total += amt;
              result.parsedBets[n] = (result.parsedBets[n] || 0) + amt;
              result.selectedNumbers.add(n);
            });
          });
          parsedPrefix.tailGroups.forEach((nums: number[]) => {
            nums.forEach((n: number) => {
              item.numberDeltas[n] = (item.numberDeltas[n] || 0) + amt;
              item.total += amt;
              result.parsedBets[n] = (result.parsedBets[n] || 0) + amt;
              result.selectedNumbers.add(n);
            });
          });
        }
        result.lastAmount = amt;
        break;
      }
    }

    if (item.total > 0) {
      item._start = match.start;
      item._end = match.end;
      result.items.push(item);
    }

    if (result.items.length > initialItemsCount) {
      processedRanges.push({ start: match.start, end: match.end });
      result.validMatches.push({ start: match.start, end: match.end });
      result.anyPatternFound = true;

      // Identify amount part to exclude from invalid number checks
      const lastGroup = groups[groups.length - 1];
      if (lastGroup && !isNaN(Number(lastGroup.replace('+', '')))) {
        const amountStart = match.start + match.original.lastIndexOf(lastGroup);
        amountRanges.push({ start: amountStart, end: amountStart + lastGroup.length });
      }
    }
  });

  // Identify invalid numbers that are not part of a valid match or an amount
  const numRegex = /\d+/g;
  let numMatch;
  while ((numMatch = numRegex.exec(textForPatterns)) !== null) {
    const val = parseInt(numMatch[0]);
    const start = numMatch.index;
    const end = start + numMatch[0].length;
    
    // Check if this number is within any valid match range
    const isPartOfValidSelection = result.validMatches.some(range => start >= range.start && end <= range.end);
    // Check if this number is within any amount range
    const isAmount = amountRanges.some(range => start >= range.start && end <= range.end);
    
    if (!isPartOfValidSelection && !isAmount) {
      result.invalidMatches.push({ start, end });
    }
  }

  return result;
};

export interface MultiLotteryParsedResult {
  segments: ParsedSegment[];
  validMatches: { start: number; end: number }[];
  invalidMatches: { start: number; end: number }[];
  firstRecognizedType?: string;
  validPhrases?: string[];
  invalidPhrases?: string[];
  useDefaultLotteryType?: boolean;
}

// 🔴 新增：彩种位置类型定义
export type LotteryTypePosition = 'before' | 'middle' | 'after' | 'none';

// 🔴 新增：判断彩种在识别框中的位置（相对于已识别下注）
const getLotteryTypePosition = (
  content: string,
  validMatches: { start: number; end: number }[]
): LotteryTypePosition => {
  if (validMatches.length === 0) return 'none';

  // 在原始content中查找彩种别名
  const typePattern = `(?:${lotteryTypes.join('|')}|${LOTTERY_ALIASES})`;
  const typeMatches = [...content.matchAll(new RegExp(typePattern, 'gi'))];

  if (typeMatches.length === 0) return 'none';

  // 获取最后一个彩种的位置
  const lastLotteryType = typeMatches[typeMatches.length - 1];
  const lotteryTypePos = lastLotteryType.index!;

  // 获取所有识别下注的范围
  if (validMatches.length === 0) return 'none';

  const minValidStart = Math.min(...validMatches.map(m => m.start));
  const maxValidEnd = Math.max(...validMatches.map(m => m.end));

  // 判断彩种位置
  if (lotteryTypePos < minValidStart) {
    return 'before';
  } else if (lotteryTypePos > maxValidEnd) {
    return 'after';
  } else {
    return 'middle';
  }
};

const parseMultiLotteryInputOriginal = (inputText: string, replacements?: TextReplacement[]): MultiLotteryParsedResult => {
  if (!inputText.trim()) return { segments: [], validMatches: [], invalidMatches: [] };

  // 🔴 Step 0: 应用用户自定义的文字替换规则
  let processedText = inputText;
  if (replacements && replacements.length > 0) {
    processedText = applyTextReplacements(inputText, replacements);
  }

  const typePattern = `(?:${lotteryTypes.join('|')}|${LOTTERY_ALIASES})`;

  const segments: ParsedSegment[] = [];
  const allValidMatches: { start: number; end: number }[] = [];
  const allInvalidMatches: { start: number; end: number }[] = [];
  let firstRecognizedType = '';

  // Use the PROCESSED text to find matches so indices are correct
  const matches = [...processedText.matchAll(new RegExp(typePattern, 'gi'))];

  const parts: { text: string; start: number }[] = [];
  if (matches.length === 0) {
    parts.push({ text: processedText, start: 0 });
  } else {
    matches.forEach((match, i) => {
      if (i === 0 && match.index > 0) {
        parts.push({ text: processedText.substring(0, match.index), start: 0 });
      }
      const nextMatch = matches[i + 1];
      const end = nextMatch ? nextMatch.index : processedText.length;
      parts.push({ text: processedText.substring(match.index!, end), start: match.index! });
    });
  }
  
  let pendingTypes: string[] = [];

  parts.forEach((partObj) => {
    const part = partObj.text;
    const offset = partObj.start;
    
    const match = part.match(new RegExp(`^(${typePattern})`, 'i'));
    const rawType = match ? match[1] : '';
    const content = rawType ? part.substring(rawType.length) : part;
    
    // Normalize the identified type for the segment
    let type = rawType;
    if (rawType) {
      const lowerRaw = rawType.toLowerCase();
      // Rules:
      // 新澳: 新澳, 新, 新奥, 澳门
      // 老澳: 老澳, 老, 旧澳, 旧, 老奥, 旧奥
      // 香港: 香港, 港, 香
      // 澳大: 澳大, 奥大
      // 新cc: 新cc, 新c, 新Cc
      // 老cc: cc, c, ㏄, 老cc, 老c, 老㏄, 旧cc, 旧c, 旧㏄
      // 越南: 万合, 万和
      
      if (/新[cC㏄]{1,2}/i.test(lowerRaw)) type = '新cc';
      else if (/[老旧][cC㏄]{1,2}/i.test(lowerRaw)) type = '老cc';
      else if (/^(?:cc|c|㏄)/i.test(lowerRaw)) type = '老cc';
      else if (/^(?:香港|港|香)/.test(lowerRaw)) type = '香港';
      else if (/^(?:新澳|新奥|澳门|新)/.test(lowerRaw)) type = '新澳';
      else if (/^(?:老澳|老奥|旧澳|旧奥|老|旧)/.test(lowerRaw)) type = '老澳';
      else if (rawType === '万合' || rawType === '万和' || rawType === '越南') type = '越南';
      else if (rawType === '奥大' || rawType === '澳大') type = '澳大';
      
      if (!lotteryTypes.includes(type)) {
        const bestMatch = lotteryTypes.find(t => t === type || t.includes(type) || type.includes(t));
        if (bestMatch) type = bestMatch;
      }

      if (type && !firstRecognizedType) firstRecognizedType = type;
    }

    const parsed = parseBetInput(content, replacements);
    
    // Adjust match ranges with offset
    const adjustedValid = parsed.validMatches.map(m => ({ start: m.start + offset + (rawType ? rawType.length : 0), end: m.end + offset + (rawType ? rawType.length : 0) }));
    const adjustedInvalid = parsed.invalidMatches.map(m => ({ start: m.start + offset + (rawType ? rawType.length : 0), end: m.end + offset + (rawType ? rawType.length : 0) }));

    allValidMatches.push(...adjustedValid);
    allInvalidMatches.push(...adjustedInvalid);

    // Update parsed object with adjusted matches for consistency if needed, 
    // though we use the combined ones for highlighting
    parsed.validMatches = adjustedValid;
    parsed.invalidMatches = adjustedInvalid;

    if (parsed.anyPatternFound || parsed.errors.length > 0) {
      // 🔴 新增：判断彩种位置
      const lotteryTypePos = getLotteryTypePosition(content, parsed.validMatches);

      // Apply this content to all preceding types that had no content
      pendingTypes.forEach(pType => {
        const pParsed = parseBetInput(content, replacements);
        pParsed.recognizedLotteryType = pType;
        // Note: we don't add matches for pending types to avoid duplicates in highlighting
        segments.push({
          lotteryType: pType,
          originalInput: pType + content,
          parsed: pParsed
        });
      });
      pendingTypes = [];

      if (type) {
        // 🔴 根据彩种位置判断如何处理
        // 情况1: 彩种在所有识别下注前方 → 所有下注都是该彩种
        // 情况2: 彩种在中间 → 后方下注是该彩种，前方未识别
        // 情况3: 彩种在最后 → 整个框为该彩种

        if (lotteryTypePos === 'before' || lotteryTypePos === 'after' || lotteryTypePos === 'none') {
          // 彩种在前方或末尾或无匹配 → 整个框使用该彩种
          parsed.recognizedLotteryType = type;
          segments.push({
            lotteryType: type,
            originalInput: part,
            parsed: parsed
          });
        } else if (lotteryTypePos === 'middle') {
          // 彩种在中间 → 需要分割处理
          // 这里先标记为有彩种但位置在中间
          parsed.recognizedLotteryType = type;
          parsed.lotteryTypePositionInContent = 'middle';
          segments.push({
            lotteryType: type,
            originalInput: part,
            parsed: parsed
          });
        }
      } else {
        // No lottery type specified, just add the segment
        segments.push({
          lotteryType: '',
          originalInput: part,
          parsed: parsed
        });
      }
    } else if (type) {
      pendingTypes.push(type);
    }
  });

  // 🔴 末尾彩种：pendingTypes 未被消化说明彩种在所有下注最后
  // 支持多个末尾彩种（如 "新c旧c"）：每个彩种都生成对应注单
  if (pendingTypes.length > 0) {
    for (let i = segments.length - 1; i >= 0; i--) {
      if (!segments[i].lotteryType) {
        // 第一个彩种赋给原 segment
        segments[i].lotteryType = pendingTypes[0];
        segments[i].parsed.recognizedLotteryType = pendingTypes[0];
        if (!firstRecognizedType) firstRecognizedType = pendingTypes[0];

        // 其余彩种各自创建新 segment（重新解析相同内容）
        const extraSegments = pendingTypes.slice(1).map(pType => {
          const extraParsed = parseBetInput(segments[i].originalInput, replacements);
          extraParsed.recognizedLotteryType = pType;
          return {
            lotteryType: pType,
            originalInput: segments[i].originalInput,
            parsed: extraParsed
          };
        });
        // 插入到原 segment 之后，保持顺序
        segments.splice(i + 1, 0, ...extraSegments);
        break;
      }
    }
  }

  return { segments, validMatches: allValidMatches, invalidMatches: allInvalidMatches, firstRecognizedType };
};

// Helper function to perform regex replaces while tracking character indices mapping
function replaceAndMap(
  str: string,
  regex: RegExp,
  replacer: (...args: any[]) => string,
  map: number[]
): { result: string; map: number[] } {
  let resultStr = "";
  const newMap: number[] = [];
  let lastIndex = 0;

  regex.lastIndex = 0;
  let match;
  while ((match = regex.exec(str)) !== null) {
    const matchIndex = match.index;
    const matchText = match[0];
    const matchLength = matchText.length;

    // Copy unchanged segment before the match
    for (let i = lastIndex; i < matchIndex; i++) {
      resultStr += str[i];
      newMap.push(map[i]);
    }

    // Get replacement string
    const replacerArgs = [...match, matchIndex, str];
    const replacement = replacer(...replacerArgs);

    // Map replacement characters back to the original source match range
    const repLen = replacement.length;
    for (let i = 0; i < repLen; i++) {
      const originalIdxInMatch = Math.min(
        matchLength - 1,
        Math.floor((i / repLen) * matchLength)
      );
      newMap.push(map[matchIndex + originalIdxInMatch]);
    }

    resultStr += replacement;
    lastIndex = matchIndex + matchLength;
  }

  // Copy remaining unchanged segment
  for (let i = lastIndex; i < str.length; i++) {
    resultStr += str[i];
    newMap.push(map[i]);
  }

  return { result: resultStr, map: newMap };
}

// ==========================================
// 🔴 新增：parseBetInput 的包装修饰器，实现不改变长度的别名清洗与高亮词组提取
// ==========================================

// 内部全局变量用于传递替换规则（仅在包装函数内使用）
let globalReplacements: TextReplacement[] = [];

export const parseBetInput = (inputText: string, replacements?: TextReplacement[]): ParsedInput => {
  if (!inputText.trim()) {
    return {
      items: [],
      selectedNumbers: new Set(),
      parsedBets: {},
      parsedFlatBets: {},
      parsedZodiacBets: {},
      parsedTeXiaoBets: {},
      parsedTailBets: {},
      parsedSpecialAttributeBets: {},
      parsedMultiZodiacBets: [],
      parsedSixZodiacBets: [],
      parsedFiveZodiacBets: [],
      parsedFourZodiacBets: [],
      parsedMultiTailBets: [],
      parsedNotInBets: [],
      parsedCombinationWinBets: [],
      parsedZhengmaPositionBets: [],
      lastAmount: '',
      anyPatternFound: false,
      errors: [],
      validMatches: [],
      invalidMatches: [],
      validPhrases: [],
      invalidPhrases: []
    };
  }

  // 🔴 Step 0: 应用用户自定义的文字替换规则
  let processedText = inputText;
  if (replacements && replacements.length > 0) {
    processedText = applyTextReplacements(inputText, replacements);
  }

  // 1. 等长别名及错字预清洗 (不改变字符串的总长度 and 字符绝对索引)
  let preprocessed = processedText;
  let indexMap = Array.from({ length: processedText.length }, (_, i) => i);

  const applyReplacement = (regex: RegExp, replacer: (...args: any[]) => string) => {
    const res = replaceAndMap(preprocessed, regex, replacer, indexMap);
    preprocessed = res.result;
    indexMap = res.map;
  };

  // 替换各种不常见的连字符/减号为标准 '-'
  applyReplacement(/[‑－–—−]/g, () => '-');

  // 将 '@' 替换为空格以防止阻碍边界断言匹配
  applyReplacement(/@/g, () => ' ');

  // 🔴 新增：正码定位指令提取（必须在所有其他预处理之前）
  // 将 '正[一二三四五六]' 替换为等长空格，让后续文本按原逻辑解析
  // 记录位置映射：processedText中的起始索引 -> position (1-6)
  const zhengmaPositionMap = new Map<number, number>(); // startIndex(in processedText) -> position
  const posMap: Record<string, number> = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6 };
  const zhengmaRegex = /正([一二三四五六])/g;
  let zhengmaMatch;
  while ((zhengmaMatch = zhengmaRegex.exec(preprocessed)) !== null) {
    const pos = posMap[zhengmaMatch[1]];
    if (pos) {
      // 此时 indexMap 还是恒等映射，preprocessed 索引 == processedText 索引
      zhengmaPositionMap.set(zhengmaMatch.index, pos);
    }
  }
  // 替换为等长空格（保持索引映射）
  applyReplacement(/正[一二三四五六]/g, (match) => ' '.repeat(match.length));

  // 🔴 新增：正码定位指令的原始文本记录（用于高亮）
  // zhengmaPositionMap 的 key 是 processedText 中的索引（替换前），直接使用
  const zhengmaOriginalTexts: { start: number; end: number; text: string }[] = [];
  zhengmaPositionMap.forEach((pos, start) => {
    const match = processedText.substring(start, start + 10).match(/正[一二三四五六]/);
    if (match) {
      zhengmaOriginalTexts.push({ start, end: start + match[0].length, text: match[0] });
    }
  });

  // 🔴 新增：生肖属性关键字替换（必须在宏展开之前）
  // 将双字符生肖属性关键字替换为单字符占位符，避免与波色/五行冲突
  applyReplacement(/金肖/g, () => ZODIAC_ATTR_PLACEHOLDERS['金肖']);
  applyReplacement(/木肖/g, () => ZODIAC_ATTR_PLACEHOLDERS['木肖']);
  applyReplacement(/水肖/g, () => ZODIAC_ATTR_PLACEHOLDERS['水肖']);
  applyReplacement(/火肖/g, () => ZODIAC_ATTR_PLACEHOLDERS['火肖']);
  applyReplacement(/土肖/g, () => ZODIAC_ATTR_PLACEHOLDERS['土肖']);
  applyReplacement(/红肖/g, () => ZODIAC_ATTR_PLACEHOLDERS['红肖']);
  applyReplacement(/蓝肖/g, () => ZODIAC_ATTR_PLACEHOLDERS['蓝肖']);
  applyReplacement(/绿肖/g, () => ZODIAC_ATTR_PLACEHOLDERS['绿肖']);
  applyReplacement(/前肖/g, () => ZODIAC_ATTR_PLACEHOLDERS['前肖']);
  applyReplacement(/后肖/g, () => ZODIAC_ATTR_PLACEHOLDERS['后肖']);

  // 🔴 引入：生肖组宏替换在 wrapper 展开，以便 indexMap 完美追踪其引起的文件偏移位移，彻底绝缘高亮空白间断 Bug！
  const zodiacErrors: string[] = [];
  const macroExpanderRegex = /(六中|六肖|6中|6肖|五中|五肖|5中|5肖|四中|四肖|4中|4肖)\s*(家|野|男|女|天|地|吉|美|凶|丑|⚙|⚘|⚡|⚗|⚛|⚐|⚑|⚒|⚔|⚕)肖?/g;

  // 生肖组映射（包含新增的占位符）
  const zodiacGroupMap: Record<string, string[]> = {};
  zodiacGroupMap['家'] = domesticZodiacs;
  zodiacGroupMap['野'] = wildZodiacs;
  zodiacGroupMap['男'] = maleZodiacs;
  zodiacGroupMap['女'] = femaleZodiacs;
  zodiacGroupMap['天'] = heavenZodiacs;
  zodiacGroupMap['地'] = earthZodiacs;
  zodiacGroupMap['吉'] = luckyZodiacs;
  zodiacGroupMap['美'] = luckyZodiacs;
  zodiacGroupMap['凶'] = unluckyZodiacs;
  zodiacGroupMap['丑'] = unluckyZodiacs;
  zodiacGroupMap[PLACEHOLDER_METAL_ZODIAC] = metalZodiacs;
  zodiacGroupMap[PLACEHOLDER_WOOD_ZODIAC] = woodZodiacs;
  zodiacGroupMap[PLACEHOLDER_WATER_ZODIAC] = waterZodiacs;
  zodiacGroupMap[PLACEHOLDER_FIRE_ZODIAC] = fireZodiacs;
  zodiacGroupMap[PLACEHOLDER_EARTH_ZODIAC_ATTR] = earthZodiacs_Zodiac;
  zodiacGroupMap[PLACEHOLDER_RED_ZODIAC] = redZodiacs;
  zodiacGroupMap[PLACEHOLDER_BLUE_ZODIAC] = blueZodiacs;
  zodiacGroupMap[PLACEHOLDER_GREEN_ZODIAC] = greenZodiacs;
  zodiacGroupMap[PLACEHOLDER_FRONT_ZODIAC] = frontZodiacs;
  zodiacGroupMap[PLACEHOLDER_BACK_ZODIAC] = backZodiacs;

  applyReplacement(macroExpanderRegex, (match, type, group) => {
    const requiredCount = (type.startsWith('六') || type.startsWith('6')) ? 6 :
                          (type.startsWith('五') || type.startsWith('5')) ? 5 : 4;
    const groupZodiacs = zodiacGroupMap[group] || [];
    const actualCount = groupZodiacs.length;

    if (actualCount === requiredCount) {
      return type + groupZodiacs.join('');
    } else {
      // 生肖数量不匹配，记录错误并保持原文不展开
      const groupName = REVERSE_PLACEHOLDERS[group] || (
        group === '家' ? '家肖' :
        group === '野' ? '野肖' :
        group === '男' ? '男肖' :
        group === '女' ? '女肖' :
        group === '天' ? '天肖' :
        group === '地' ? '地肖' :
        group === '吉' ? '吉肖' :
        group === '美' ? '美肖' :
        group === '凶' ? '凶肖' : '丑肖'
      );
      zodiacErrors.push(`'${match}'是错误的，因为${groupName}一共包含${actualCount}个生肖，数量不等于'${type}'本应该匹配的生肖数量(${requiredCount})`);
      return match;
    }
  });

  applyReplacement(/特\s*串/g, () => '特碰');
  applyReplacement(/[友有]/g, () => '连');
  // 将 'b' 或 'B' 替换为 '包'（支持 'b马20' 和 '马b20' 两种格式）
  applyReplacement(/(?<=^|[\s,，。；;.、/\d\n\r*:：])[bB](?=\s*[马蛇龙兔虎牛鼠猪狗鸡猴羊])/g, () => '包'); // b马20
  applyReplacement(/(?<=[马蛇龙兔虎牛鼠猪狗鸡猴羊])\s*[bB](?=\s*\d)/g, () => '包'); // 马b20
  applyReplacement(/包(?=红波|蓝波|绿波|大数|小数|单数|双数|单|双|大|小|红单|红双|蓝单|蓝双|录单|录双|录单|录双|绿单|绿双|合单|合双)/g, () => ' ');
  applyReplacement(/(\d+)尾平/g, (match, d) => `平${d}尾`);
  applyReplacement(/([马蛇龙兔虎牛鼠猪狗鸡猴羊家野⚙⚘⚡⚗⚛⚐⚑⚒⚔⚕]{2,12})[拖拖](\d+)/g, (match, z, d) => `${z}连${d}`);
  applyReplacement(/[xX×]/g, () => '各');

  // 🔴 新增识别：”龙猪鸡蛇鼠狗复3.4.5连各10” 这类复式多连投下注展开
  // 支持识别 '.'、'。'、'，'、'、'、'/'、'-' 等常见标点作为连接符，支持中文数词，支持空格，且允许金额修饰词如“各组”、“每组”等
  const multiComboRegex = /((?:[马蛇龙兔虎牛鼠猪狗鸡猴羊家野]{2,12}))[\s]*(?:复式|复试|复)[\s]*([二三四五六23456两](?:[\s\-.。，,、\/]*[二三四五六23456两])*)[\s]*(?:连肖|连)[\s]*(各号|每号|各组|每组|各|每|买|压|个)?[\s]*(\d+(?:\.\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:元|块|米|个|斤|文|闷)?/gi;
  applyReplacement(multiComboRegex, (match, zodiacs, countsStr, prefix, amtStr) => {
    // 将常见的标点符号如 。 ， 、 / - 以及空格统一分割
    const counts = countsStr.split(/[\s\-.。，,、\/]+/).filter(Boolean);
    const suffix = (prefix || '') + amtStr;
    const expanded = counts.map((c: string) => `${zodiacs}复式${c}连${suffix}`).join(',');
    return expanded;
  });

  // 将前置标点变等长空格
  applyReplacement(/(?<=(?:特|平|包|特肖|平特)\s*(?:[马蛇龙兔虎牛鼠猪狗鸡猴羊][\s,，。；;.、/\\*、。，\.]*)+)([,，。；;.、/\\*、。，\.])/g, () => ' ');

  // 🔴 核心修复：还原掉之前对于 “复3.4.5连” 的拆分预处理，转而在核心解析后进行统一映射重组，
  // 确保它是一个整体（一个 BetItem），而不用拆分成多个文本解析，保持整体高亮和整体行结构。

  // 2. 调用原始核心解析器
  const parsed = parseBetInputOriginal(preprocessed);

  // 🔴 新增：为带有正码定位指令的 BetItem 标记 position
  // '正[一二三四五六]' 已在预处理阶段被替换为等长空格，
  // 后续文本按原逻辑解析。此处将位置指令应用到紧随其后的解析结果上。
  // 匹配策略：item._start 映射回 processedText 后，找到最近的前置指令。
  // 关键约束：每个指令只能被一个 item 使用（"一次性消费"），
  // 指令与 item 之间不能有强分隔符或彩种边界。
  const sortedPositions = Array.from(zhengmaPositionMap.entries()).sort((a, b) => a[0] - b[0]);

  // 分隔符集合：这些字符表示下注组的边界
  // 注意：逗号在中文输入中常用于分隔，但在"正X，属性各金额"格式中可能只是标点
  // 我们把换行、句号、分号、以及彩种名称作为强分隔符
  const STRONG_SEPARATORS = /[\n\r。；;]/;
  // 彩种名称也作为边界（新澳、老澳、澳门、香港等）
  const LOTTERY_BOUNDARY = new RegExp(`(?:${lotteryTypes.join('|')}|${LOTTERY_ALIASES})`, 'g');

  // 跟踪已被使用的指令起始位置
  const usedPositions = new Set<number>();

  // 按 _start 排序 items，确保按顺序处理
  const sortedItems = [...parsed.items].sort((a, b) => (a._start || 0) - (b._start || 0));

  sortedItems.forEach(item => {
    if (item._start === undefined) return;
    // 将 preprocessed 中的索引映射回 processedText 的索引
    const startInProcessed = item._start < indexMap.length ? indexMap[item._start] : -1;
    if (startInProcessed < 0) return;

    // 找到 startInProcessed 之前最近的【未使用】指令
    let closestPos = -1;
    let closestStart = -1;
    for (const [posStart, pos] of sortedPositions) {
      if (posStart <= startInProcessed && posStart > closestStart && !usedPositions.has(posStart)) {
        closestStart = posStart;
        closestPos = pos;
      }
    }

    // 如果找到了未使用的指令，检查指令与 item 之间是否有强分隔符或彩种边界
    if (closestPos > 0 && closestStart >= 0) {
      // 检查指令结束位置到 item 开始位置之间的文本
      const betweenText = processedText.substring(closestStart + 2, startInProcessed);
      const hasStrongSeparator = STRONG_SEPARATORS.test(betweenText);

      // 检查之间是否有彩种名称（表示新的下注段落）
      LOTTERY_BOUNDARY.lastIndex = 0;
      const hasLotteryBoundary = LOTTERY_BOUNDARY.test(betweenText);

      // 如果没有强分隔符且没有彩种边界，应用位置
      if (!hasStrongSeparator && !hasLotteryBoundary) {
        item.position = closestPos;
        usedPositions.add(closestStart); // 标记为已使用
        // 🔴 将"正x"前缀添加到 item.text，以便在所有展示场景中显示
        const posChar = ['一','二','三','四','五','六'][closestPos - 1];
        item.text = `正${posChar}${item.text}`;
      }
    }
  });

  // 🔴 整体合并机制：针对形如 "龙猪鸡蛇鼠狗复3.4.5连各10" 的解析处理，
  // 原始解析器现在会对各个连肖产生多个独立 BetItem（因为逗号被展开了）。
  // 我们只把这些“复式多连展开产生的项”进行局部的归并重组，而保留同一行中的其他常规投注项。
  const multiComboRegexLocal = /((?:[马蛇龙兔虎牛鼠猪狗鸡猴羊家野]{2,12}))[\s]*(?:复式|复试|复)[\s]*([二三四五六23456两](?:[\s\-.。，,、\/]*[二三四五六23456两])*)[\s]*(?:连肖|连)[\s]*(各号|每号|各组|每组|各|每|买|压|个)?[\s]*(\d+(?:\.\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:元|块|米|个|斤|文|闷)?/gi;
  let comboMatch;

  const mergedItems = new Set<any>();

  multiComboRegexLocal.lastIndex = 0;

  while ((comboMatch = multiComboRegexLocal.exec(inputText)) !== null) {
    const originalText = comboMatch[0];
    const zodiacsStr = comboMatch[1];
    const countsStr = comboMatch[2];

    const counts = countsStr.split(/[\s\-.。，,、\/]+/).filter(Boolean);
    if (counts.length <= 1) {
      // 🔴 只有当连肖复式包含多个连数（如 4-5 连）时，才需要进行归并合并。
      // 如果仅是单组连数（如独立匹配到的一条四连），则保持原样不予合并。
      continue;
    }

    const comboStart = comboMatch.index;
    const comboEnd = comboStart + originalText.length;

    const getZodiacList = (str: string) => {
      return Array.from(str).filter(char => zodiacs.includes(char));
    };

    // 找出所有属于该复式片段展开生成的子 items
    const targetItems = parsed.items.filter(item => {
      if (mergedItems.has(item)) return false;

      // 🔴 精准物理位置限制：只合并从当前这组连肖复式所处物理范围 [comboStart, comboEnd] 内解析出来的子项
      const startInOriginal = item._start !== undefined && item._start < indexMap.length ? indexMap[item._start] : -1;
      const isPosMatch = startInOriginal >= comboStart && startInOriginal < comboEnd;
      if (!isPosMatch) return false;

      // 校验该下注是否属于该复式项的展开连数
      const hasMatchingBet = [
        ...item.multiZodiacBets,
        ...item.fourZodiacBets,
        ...item.fiveZodiacBets,
        ...item.sixZodiacBets
      ].some(b => {
        const isMatchZodiacs = b.zodiacs && b.zodiacs.join('') === getZodiacList(zodiacsStr).join('');
        return isMatchZodiacs;
      });

      return hasMatchingBet;
    });

    if (targetItems.length > 0) {
      // 创建局部统一的 unifiedItem
      const unifiedItem: BetItem = {
        text: originalText,
        numberDeltas: {},
        flatNumberDeltas: {},
        zodiacDeltas: {},
        teXiaoDeltas: {},
        tailDeltas: {},
        specialAttributeDeltas: {},
        multiZodiacBets: [],
        sixZodiacBets: [],
        fiveZodiacBets: [],
        fourZodiacBets: [],
        multiTailBets: [],
        notInBets: [],
        combinationWinBets: [],
        zhengmaPositionBets: [],
        total: 0
      };

      targetItems.forEach(item => {
        // 累加 delta
        Object.keys(item.numberDeltas).forEach(k => {
          const num = parseInt(k);
          unifiedItem.numberDeltas[num] = (unifiedItem.numberDeltas[num] || 0) + item.numberDeltas[num];
        });
        Object.keys(item.flatNumberDeltas).forEach(k => {
          const num = parseInt(k);
          unifiedItem.flatNumberDeltas[num] = (unifiedItem.flatNumberDeltas[num] || 0) + item.flatNumberDeltas[num];
        });
        Object.keys(item.zodiacDeltas).forEach(k => {
          unifiedItem.zodiacDeltas[k] = (unifiedItem.zodiacDeltas[k] || 0) + item.zodiacDeltas[k];
        });
        Object.keys(item.teXiaoDeltas).forEach(k => {
          unifiedItem.teXiaoDeltas[k] = (unifiedItem.teXiaoDeltas[k] || 0) + item.teXiaoDeltas[k];
        });
        Object.keys(item.tailDeltas).forEach(k => {
          const num = parseInt(k);
          unifiedItem.tailDeltas[num] = (unifiedItem.tailDeltas[num] || 0) + item.tailDeltas[num];
        });
        Object.keys(item.specialAttributeDeltas).forEach(k => {
          unifiedItem.specialAttributeDeltas[k] = (unifiedItem.specialAttributeDeltas[k] || 0) + item.specialAttributeDeltas[k];
        });

        // 转移连肖数据
        unifiedItem.multiZodiacBets.push(...item.multiZodiacBets);
        unifiedItem.sixZodiacBets.push(...item.sixZodiacBets);
        unifiedItem.fiveZodiacBets.push(...item.fiveZodiacBets);
        unifiedItem.fourZodiacBets.push(...item.fourZodiacBets);
        unifiedItem.multiTailBets.push(...item.multiTailBets);
        unifiedItem.notInBets.push(...item.notInBets);
        unifiedItem.combinationWinBets.push(...item.combinationWinBets);
        unifiedItem.zhengmaPositionBets.push(...(item.zhengmaPositionBets || []));

        unifiedItem.total += item.total;
        mergedItems.add(item);
      });

      // Find first index of targetItems in parsed.items to preserve physical order
      const firstIndex = parsed.items.findIndex(item => targetItems.includes(item));
      if (firstIndex !== -1) {
        const newItems: BetItem[] = [];
        let inserted = false;
        for (let i = 0; i < parsed.items.length; i++) {
          const currentItem = parsed.items[i];
          if (targetItems.includes(currentItem)) {
            if (!inserted) {
              newItems.push(unifiedItem);
              inserted = true;
            }
          } else {
            newItems.push(currentItem);
          }
        }
        parsed.items = newItems;
      }
    }
  }

  // 3. 精准收集金额部分的数字文本 (防止金额 > 49 被标红误杀)
  const amountTexts = new Set<string>();
  parsed.items.forEach(item => {
    const matchAmt = item.text.match(/(\d+(?:\.\d+)?)(?:元|块|米|个|斤|文|闷)?$/);
    if (matchAmt) {
      amountTexts.add(matchAmt[1]);
    }
  });

  const validPhrases = new Set<string>();
  const invalidPhrases = new Set<string>();

  // 4. 精准标红无效号码
  const numRegex = /\d+/g;
  let numMatch;
  while ((numMatch = numRegex.exec(inputText)) !== null) {
    const numStr = numMatch[0];
    const val = parseInt(numStr);
    const start = numMatch.index;
    const end = start + numStr.length;

    if ((val > 49 || val === 0) && !amountTexts.has(numStr)) {
      // 检查该数字是否是尾数或头数的选择（如 0尾, 54867尾号, 2头）
      // 只要后面紧跟着 "尾" 或 "头"，就说明它是属性选择，排除在红字无效号码之外
      const lookahead = inputText.substring(end).trim();
      if (/^(?:尾|头)/.test(lookahead)) {
        continue;
      }

      // 如果它不是特殊组合的一部分（如连尾或特碰里的正常号码）
      const isInsideCombo = parsed.items.some(item => {
        const isCombo = item.multiTailBets.length > 0 ||
                        item.combinationWinBets.length > 0 ||
                        item.notInBets.length > 0 ||
                        item.multiZodiacBets.length > 0;
        return isCombo && item.text.includes(numStr);
      });

      if (!isInsideCombo) {
        invalidPhrases.add(numStr);
      }
    }
  }

  // 5. 提取匹配成功的词组用于前台高亮
  // 🔴 机制一：直接通过 validMatches 中的精确物理区间进行原词截取（最精准，防止由于拼装和别名转换导致的 indexOf 偏置失败）
  if (parsed.validMatches) {
    parsed.validMatches.forEach(m => {
      const startInOriginal = m.start < indexMap.length ? indexMap[m.start] : -1;
      const endInOriginal = (m.end - 1) < indexMap.length ? indexMap[m.end - 1] + 1 : -1;
      if (startInOriginal >= 0 && endInOriginal <= inputText.length && endInOriginal > startInOriginal) {
        const seg = inputText.substring(startInOriginal, endInOriginal).trim();
        if (seg) {
          validPhrases.add(seg);
        }
      }
    });
  }

  // 🔴 新增：正码定位指令的高亮（将"正X"前缀加入 validPhrases）
  zhengmaOriginalTexts.forEach(item => {
    validPhrases.add(item.text);
  });

  // 🔴 机制三：针对会改变物理长度的预处理替换（生肖组宏替换、复式多连、后置多组连肖），
  // 直接利用其原始匹配正则特征，去 inputText 中进行捞词，强行加入 validPhrases 避开区间计算偏差与 indexOf 失败。

  // 1. 生肖组宏替换捞词（如“六中家肖500”）
  const macroZodiacRegex = /((?:六中|六肖|6中|6肖|五中|五肖|5中|5肖|四中|四肖|4中|4肖)\s*(?:家|野|男|女|天|地|吉|美|凶|丑)肖?)(?:[^\d\n\r]*?(\d+(?:\.\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+))?/gi;
  let macroMatch;
  macroZodiacRegex.lastIndex = 0;
  while ((macroMatch = macroZodiacRegex.exec(inputText)) !== null) {
    validPhrases.add(macroMatch[0].trim());
  }

  // 2. 复式多连捞词（如“鼠牛羊蛇兔复式3.4.5连各10”）
  const multiComboRegexHighlight = /((?:[马蛇龙兔虎牛鼠猪狗鸡猴羊家野]{2,12}))[\s]*(?:复式|复试|复)[\s]*([二三四五六23456两](?:[\s\-.。，,、\/]*[二三四五六23456两])*)[\s]*(?:连肖|连)[\s]*(各号|每号|各组|每组|各|每|买|压|个)?[\s]*(\d+(?:\.\d+)?|[零一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾两廿卅佰仟]+)(?:元|块|米|个|斤|文|闷)?/gi;
  let comboHighlightMatch;
  multiComboRegexHighlight.lastIndex = 0;
  while ((comboHighlightMatch = multiComboRegexHighlight.exec(inputText)) !== null) {
    validPhrases.add(comboHighlightMatch[0].trim());
  }

  // 🔴 机制二：兜底逻辑，按 items 遍历进行反向检索和提取（兼容部分重组后文本）
  parsed.items.forEach(item => {
    if (item.text) {
      // 核心修复：由于预清洗做的是等长替换（例如 '友' -> '连', '拖' -> '连'），
      // 我们可以直接通过绝对位置或字符映射，将清洗后匹配到的 item.text 还原为原文本中的字串，
      // 从而让前端直接拿着原输入词进行绿色高亮渲染，完美对齐。
      let originalTextSegment = '';

      // 在原 preprocessed (其中等长替换过) 和原 inputText 间做字符对齐
      // 由于长度完全一致，如果有匹配到的词，可以直接按内容和位置映射
      // 最稳妥的方法是：将 item.text 在 preprocessed 里的匹配区间映射回 inputText
      let matchIndex = preprocessed.indexOf(item.text);
      if (matchIndex !== -1) {
        const startInOriginal = matchIndex < indexMap.length ? indexMap[matchIndex] : -1;
        const endInOriginal = (matchIndex + item.text.length - 1) < indexMap.length ? indexMap[matchIndex + item.text.length - 1] + 1 : -1;
        if (startInOriginal >= 0 && endInOriginal <= inputText.length && endInOriginal > startInOriginal) {
          originalTextSegment = inputText.substring(startInOriginal, endInOriginal);
          // 🔴 原地替换：保持原本的输入词在识别框中展示，避免显示展开后的生肖列表
          item.text = originalTextSegment;
        }
      } else {
        // 兜底机制：把特殊字映射回原字符
        let restored = item.text;
        // 如果原词包含 '友'，我们在 restored 中将 '连' 还原为 '友' 匹配
        // 由于预处理是非破环性等长处理，我们甚至可以直接在原文本里搜索相似的结构
        originalTextSegment = restored;
      }
      if (originalTextSegment) {
        validPhrases.add(originalTextSegment);
      }
    }
  });

  parsed.validPhrases = Array.from(validPhrases);
  parsed.invalidPhrases = Array.from(invalidPhrases);

  if (zodiacErrors.length > 0) {
    parsed.errors.push(...zodiacErrors);
  }

  return parsed;
};

// ==========================================
// 🔴 新增：parseMultiLotteryInput 的包装修饰器，汇聚 Phrases，支持文字替换
// ==========================================
export const parseMultiLotteryInput = (inputText: string, replacements?: TextReplacement[]): MultiLotteryParsedResult => {
  const result = parseMultiLotteryInputOriginal(inputText, replacements);

  const allValidPhrases = new Set<string>();
  const allInvalidPhrases = new Set<string>();

  result.segments.forEach(seg => {
    if (seg.parsed.validPhrases) {
      seg.parsed.validPhrases.forEach(p => allValidPhrases.add(p));
    }
    if (seg.parsed.invalidPhrases) {
      seg.parsed.invalidPhrases.forEach(p => allInvalidPhrases.add(p));
    }
  });

  result.validPhrases = Array.from(allValidPhrases);
  result.invalidPhrases = Array.from(allInvalidPhrases);

  return result;
};
