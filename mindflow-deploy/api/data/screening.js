import { redis } from '../_lib/db.js';

// 筛查记录 API
export default async function handler(req, res) {
  if (!redis) {
    return res.status(500).json({ error: '数据库未配置' });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: '请先登录' });
  }

  const account = Buffer.from(authHeader, 'base64').toString().split(':')[0];
  const redisKey = `screening:${account}`;

  try {
    // GET - 获取筛查记录
    if (req.method === 'GET') {
      const screenings = await redis.get(redisKey);
      return res.status(200).json({
        success: true,
        data: screenings ? JSON.parse(screenings) : [],
      });
    }

    // POST - 添加筛查记录
    if (req.method === 'POST') {
      const { type, answers, score, risk, suggestions } = req.body;
      const screeningsStr = await redis.get(redisKey);
      const screenings = screeningsStr ? JSON.parse(screeningsStr) : [];

      const newRecord = {
        id: `screening_${Date.now()}`,
        type,
        answers,
        score,
        risk,
        suggestions,
        createdAt: new Date().toISOString(),
      };

      screenings.unshift(newRecord);
      await redis.set(redisKey, JSON.stringify(screenings.slice(0, 20)));

      return res.status(201).json({ success: true, data: screenings });
    }

    // DELETE - 删除记录
    if (req.method === 'DELETE') {
      const { id } = req.query;
      const screeningsStr = await redis.get(redisKey);
      const screenings = screeningsStr ? JSON.parse(screeningsStr) : [];

      const filtered = screenings.filter(s => s.id !== id);
      await redis.set(redisKey, JSON.stringify(filtered));

      return res.status(200).json({ success: true, data: filtered });
    }

    return res.status(405).json({ error: '不支持的请求方法' });

  } catch (error) {
    console.error('筛查操作失败:', error);
    return res.status(500).json({ error: '服务器错误' });
  }
}
