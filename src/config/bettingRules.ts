/**
 * 投注规则与中奖倍率配置文件
 *
 * 提示：当生肖年份变更或号码所属生肖改变时：
 * 1. 【主生肖修改】修改 `YEAR_MAIN_ZODIAC` 的值。例如 2027 年修改为：export const YEAR_MAIN_ZODIAC = '羊';
 * 2. 【号码包含关系修改】修改 `zodiacNumbers` 中各个生肖对应的号码数组（直接在这里增加或减少数字即可）。
 *    举例：若明年将“马”改为 4 个号码，将“羊”增加到 5 个号码，直接在对应的生肖数组里编辑即可。
 * 3. 修改后，系统的中奖判断、注数统计（例如“马各10”从5注自动变为4注）、赔率判定都会完全自动跟随变动。
 */

// 1. 本年度主生肖（本命年）
export const YEAR_MAIN_ZODIAC = '马';

// 2. 所有号码列表（1-49）
export const numbers = Array.from({ length: 49 }, (_, i) => i + 1);

// 3. 生肖对应的数字列表（2026 马年初始配置，一共有 12 个生肖）
export const zodiacNumbers: Record<string, number[]> = {
  '马': [1, 13, 25, 37, 49],
  '蛇': [2, 14, 26, 38],
  '龙': [3, 15, 27, 39],
  '兔': [4, 16, 28, 40],
  '虎': [5, 17, 29, 41],
  '牛': [6, 18, 30, 42],
  '鼠': [7, 19, 31, 43],
  '猪': [8, 20, 32, 44],
  '狗': [9, 21, 33, 45],
  '鸡': [10, 22, 34, 46],
  '猴': [11, 23, 35, 47],
  '羊': [12, 24, 36, 48]
};

// 所有生肖列表（定义顺序）
export const zodiacs = ['马', '蛇', '龙', '兔', '虎', '牛', '鼠', '猪', '狗', '鸡', '猴', '羊'];

// 所有彩种列表
export const lotteryTypes = ['新澳', '老澳', '香港', '老cc', '新cc', '越南', '泰国', '海天', '巴黎', '迪拜', '七星', '印度', '金沙', '澳大'];

// 中文字符数字映射表（解析大写数字用）
export const chineseNumberMap: Record<string, number> = {
  '零': 0, '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10,
  '壹': 1, '贰': 2, '叁': 3, '肆': 4, '伍': 5, '陆': 6, '柒': 7, '捌': 8, '玖': 9, '拾': 10,
  '两': 2, '廿': 20, '卅': 30, '百': 100, '佰': 100, '千': 1000, '仟': 1000, '万': 10000
};

// 3. 波色号码定义（红波、蓝波、绿波）
export const redNumbers = [1, 2, 7, 8, 12, 13, 18, 19, 23, 24, 29, 30, 34, 35, 40, 45, 46];
export const blueNumbers = [3, 4, 9, 10, 14, 15, 20, 25, 26, 31, 36, 37, 41, 42, 47, 48];
export const greenNumbers = [5, 6, 11, 16, 17, 21, 22, 27, 28, 32, 33, 38, 39, 43, 44, 49];

// 4. 生肖属性分组定义（天肖/地肖、男肖/女肖 等）
export const domesticZodiacs = ['牛', '马', '羊', '鸡', '狗', '猪']; // 家肖
export const wildZodiacs = ['鼠', '虎', '兔', '龙', '蛇', '猴'];     // 野肖

export const maleZodiacs = ['鼠', '牛', '虎', '龙', '马', '猴', '狗'];   // 男肖
export const femaleZodiacs = ['兔', '蛇', '羊', '鸡', '猪'];           // 女肖

export const heavenZodiacs = ['猪', '牛', '猴', '马', '兔', '龙'];     // 天肖
export const earthZodiacs = ['蛇', '羊', '鸡', '狗', '鼠', '虎'];       // 地肖

export const luckyZodiacs = ['兔', '龙', '蛇', '马', '羊', '鸡'];       // 吉肖 / 美肖
export const unluckyZodiacs = ['鼠', '牛', '虎', '猴', '狗', '猪'];     // 凶肖 / 丑肖

// 新增：五行生肖属性
export const metalZodiacs = ['猴', '鸡'];                    // 金肖 (2个生肖)
export const woodZodiacs = ['虎', '兔'];                     // 木肖 (2个生肖)
export const waterZodiacs = ['鼠', '猪'];                    // 水肖 (2个生肖)
export const fireZodiacs = ['蛇', '马'];                     // 火肖 (2个生肖)
export const earthZodiacs_Zodiac = ['牛', '龙', '羊', '狗']; // 土肖 (4个生肖，注意：earthZodiacs已被天地肖使用)

// 新增：波色生肖属性
export const redZodiacs = ['鼠', '兔', '马', '鸡'];          // 红肖 (4个生肖)
export const blueZodiacs = ['虎', '蛇', '猴', '猪'];         // 蓝肖 (4个生肖)
export const greenZodiacs = ['牛', '龙', '羊', '狗'];        // 绿肖 (4个生肖)

// 新增：前后肖
export const frontZodiacs = ['鼠', '牛', '虎', '兔', '龙', '蛇'];  // 前肖 (6个生肖)
export const backZodiacs = ['马', '羊', '猴', '鸡', '狗', '猪'];   // 后肖 (6个生肖)

// 5. 五行属性号码定义
export const fiveElements: Record<string, number[]> = {
  '金': [4, 5, 12, 13, 26, 27, 34, 35, 42, 43],
  '木': [8, 9, 16, 17, 24, 25, 38, 39, 46, 47],
  '水': [1, 14, 15, 22, 23, 30, 31, 44, 45],
  '火': [2, 3, 10, 11, 18, 19, 32, 33, 40, 41, 48, 49],
  '土': [6, 7, 20, 21, 28, 29, 36, 37]
};

// 6. 各中奖类型倍率（赔率）配置
export const MULTIPLIERS = {
  // 特码赔率
  specialNumber: {
    highOdds: 47,    // 新澳、老澳、香港、老cc 的默认特码倍率
    default: 46      // 其他彩种的默认特码倍率
  },

  // 特肖赔率
  teXiao: {
    main: 9,         // 本年主生肖（如马年马肖）的倍率
    others: 11       // 其他生肖的倍率
  },

  // 平码赔率
  flatNumber: 7,     // 平码下注倍率

  // 平肖赔率
  flatZodiac: {
    main: 1.8,       // 本年主生肖的倍率
    others: 2        // 其他生肖的倍率
  },

  // 平尾赔率
  flatTail: {
    tail0: 2,        // 0尾的倍率
    otherTails: 1.8  // 1-9尾的倍率
  },

  // 连肖倍率（根据连肖个数和是否包含主生肖决定）
  multiZodiac: {
    2: { main: 3.5, others: 4 },   // 2连肖
    3: { main: 9, others: 10 },    // 3连肖
    4: { main: 28, others: 30 },   // 4连肖
    5: { main: 85, others: 100 }   // 5连肖及以上
  },

  // 肖中/中肖倍率
  sixZodiac: 1.9,    // 六中 / 六肖
  fiveZodiac: 2.4,   // 五中 / 五肖
  fourZodiac: 2.8,   // 四中 / 四肖

  // 不中倍率（根据不中个数 x 决定）
  notIn: {
    5: 2,
    6: 2.5,
    7: 3,
    8: 3.5,
    9: 4,
    10: 5,
    11: 6,
    12: 7
  } as Record<number, number>,

  // 连尾倍率
  multiTail: {
    2: 3,
    3: 7,
    4: 15,
    5: 40
  } as Record<number, number>,

  // 过关组合倍率
  combinationWin: {
    '二中二': 60,
    '三中三': 600,
    '三中二': 20,
    '特碰': 100
  } as Record<string, number>,

  // 特码属性倍率（包含波色、大小、单双及组合）
  specialAttribute: {
    '红波': 2.7,
    '蓝波': 2.8,
    '绿波': 2.8,
    '大数': 1.9,
    '小数': 1.9,
    '单数': 1.9,
    '双数': 1.9,
    '合单': 1.9,
    '合双': 1.9,
    '红单': 5.7,
    '红双': 5.5,
    '绿单': 5.7,
    '绿双': 6.5,
    '蓝单': 5.7,
    '蓝双': 5.7
  } as Record<string, number>
};
