import express from 'express';

const router = express.Router();

// 彩种名 → 网站 id 映射（已验证全部可用）
const LOTTERY_ID_MAP: Record<string, number> = {
  '越南': 10,
  '泰国': 9,
  '海天': 8,
  '巴黎': 7,
  '迪拜': 6,
  '新澳': 13,
  '老澳': 5,
  '新cc': 4,
  '香港': 11,
  '七星': 12,
  '印度': 3,
  '金沙': 2,
  '澳大': 1,
};

/**
 * 将 Unix 时间戳转为 Asia/Shanghai 日期字符串 YYYY-MM-DD
 */
function toShanghaiDate(unixSeconds: number): string {
  const date = new Date(unixSeconds * 1000);
  return date.toLocaleDateString('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).replace(/\//g, '-');
}

/**
 * 获取上海时区今日日期字符串 YYYY-MM-DD
 */
function getTodayShanghaiDate(): string {
  return new Date().toLocaleDateString('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).replace(/\//g, '-');
}

/**
 * GET /api/draw/fetch?type=新澳
 * 从 cmzj11111.com 拉取指定彩种最新一期开奖号码
 */
router.get('/fetch', async (req, res) => {
  const type = req.query.type as string;

  if (!type) {
    return res.status(400).json({ success: false, message: '缺少 type 参数' });
  }

  // 检查是否支持该彩种
  if (!(type in LOTTERY_ID_MAP)) {
    return res.json({ success: false, supported: false, message: `${type}暂不支持自动获取` });
  }

  const id = LOTTERY_ID_MAP[type];
  const year = new Date().getFullYear();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch('https://www.cmzj11111.com/getData.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Referer': 'https://www.cmzj11111.com/',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
      body: `site=9&search=${year}&id=${id}`,
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      return res.json({ success: false, message: '数据源请求失败，请手动录入' });
    }

    const data = await response.json() as any;
    const history = data?.data?.history?.data;

    if (!Array.isArray(history) || history.length === 0) {
      return res.json({ success: false, message: `${type}暂无开奖数据` });
    }

    const latest = history[0];
    const rawNumbers: string[] = latest.number;

    if (!Array.isArray(rawNumbers) || rawNumbers.length !== 7) {
      return res.json({ success: false, message: '开奖数据格式异常，请手动录入' });
    }

    const numbers: number[] = rawNumbers.map((n: string) => parseInt(n, 10));

    if (numbers.some(isNaN)) {
      return res.json({ success: false, message: '开奖号码解析失败，请手动录入' });
    }

    const issueName: string = latest.issue_name;
    const betTime: number = latest.bet_time;
    const issueDate = toShanghaiDate(betTime);
    const todayDate = getTodayShanghaiDate();
    const isToday = issueDate === todayDate;

    if (isToday) {
      return res.json({
        success: true,
        numbers,
        issueName,
        date: issueDate,
      });
    } else {
      return res.json({
        success: false,
        noDrawToday: true,
        numbers,
        issueName,
        lastDate: issueDate,
        message: `${type}今日暂无开奖`,
      });
    }
  } catch (err: any) {
    clearTimeout(timeout);
    if (err.name === 'AbortError') {
      return res.json({ success: false, message: '请求超时，请稍后重试' });
    }
    console.error('draw-fetch error:', err);
    return res.json({ success: false, message: '获取失败，请手动录入' });
  }
});

export default router;
