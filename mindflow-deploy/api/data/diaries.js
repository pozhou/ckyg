import { redis } from '../_lib/db.js';

// 日记 API
export default async function handler(req, res) {
  if (!redis) {
    return res.status(500).json({ error: '数据库未配置' });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: '请先登录' });
  }

  const account = Buffer.from(authHeader, 'base64').toString().split(':')[0];
  const redisKey = `diaries:${account}`;

  try {
    // GET - 获取所有日记
    if (req.method === 'GET') {
      const data = await redis.get(redisKey);
      return res.status(200).json({
        success: true,
        data: data ? JSON.parse(data) : [],
      });
    }

    // POST - 添加日记
    if (req.method === 'POST') {
      const diary = req.body;
      const dataStr = await redis.get(redisKey);
      const diaries = dataStr ? JSON.parse(dataStr) : [];

      diaries.unshift({
        ...diary,
        id: `diary_${Date.now()}`,
        createdAt: new Date().toISOString(),
      });

      await redis.set(redisKey, JSON.stringify(diaries.slice(0, 100)));

      return res.status(201).json({ success: true, data: diaries });
    }

    // PUT - 更新日记
    if (req.method === 'PUT') {
      const { id, content, mood } = req.body;
      const dataStr = await redis.get(redisKey);
      const diaries = dataStr ? JSON.parse(dataStr) : [];

      const index = diaries.findIndex(d => d.id === id);
      if (index !== -1) {
        diaries[index] = {
          ...diaries[index],
          content,
          mood,
          updatedAt: new Date().toISOString(),
        };
        await redis.set(redisKey, JSON.stringify(diaries));
      }

      return res.status(200).json({ success: true, data: diaries });
    }

    // DELETE - 删除日记
    if (req.method === 'DELETE') {
      const { id } = req.query;
      const dataStr = await redis.get(redisKey);
      const diaries = dataStr ? JSON.parse(dataStr) : [];

      const filtered = diaries.filter(d => d.id !== id);
      await redis.set(redisKey, JSON.stringify(filtered));

      return res.status(200).json({ success: true, data: filtered });
    }

    return res.status(405).json({ error: '不支持的请求方法' });

  } catch (error) {
    console.error('日记操作失败:', error);
    return res.status(500).json({ error: '服务器错误' });
  }
}
