import { redis } from '../_lib/db.js';

// 通用请求处理函数
async function handleDataRequest(req, res, keyPrefix, maxItems = 100) {
  if (!redis) {
    return res.status(500).json({ error: '数据库未配置' });
  }

  // 从 header 获取用户账号（简化版认证）
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: '请先登录' });
  }

  const token = Buffer.from(authHeader, 'base64').toString();
  const account = token.split(':')[0];

  const redisKey = `${keyPrefix}:${account}`;

  try {
    // GET - 获取数据
    if (req.method === 'GET') {
      const data = await redis.get(redisKey);
      return res.status(200).json({
        success: true,
        data: data ? JSON.parse(data) : [],
      });
    }

    // POST - 添加数据
    if (req.method === 'POST') {
      const newData = req.body;
      const dataStr = await redis.get(redisKey);
      const data = dataStr ? JSON.parse(dataStr) : [];

      // 添加新数据
      data.unshift({
        ...newData,
        createdAt: new Date().toISOString(),
      });

      // 限制数量
      const trimmed = data.slice(0, maxItems);
      await redis.set(redisKey, JSON.stringify(trimmed));

      return res.status(201).json({
        success: true,
        data: trimmed,
      });
    }

    // PUT - 更新数据
    if (req.method === 'PUT') {
      const { id, ...updates } = req.body;
      const dataStr = await redis.get(redisKey);
      const data = dataStr ? JSON.parse(dataStr) : [];

      const index = data.findIndex(item => item.id === id);
      if (index !== -1) {
        data[index] = { ...data[index], ...updates, updatedAt: new Date().toISOString() };
        await redis.set(redisKey, JSON.stringify(data));
      }

      return res.status(200).json({ success: true, data });
    }

    // DELETE - 删除数据
    if (req.method === 'DELETE') {
      const { id } = req.query;
      const dataStr = await redis.get(redisKey);
      const data = dataStr ? JSON.parse(dataStr) : [];

      const filtered = data.filter(item => item.id !== id);
      await redis.set(redisKey, JSON.stringify(filtered));

      return res.status(200).json({ success: true, data: filtered });
    }

    return res.status(405).json({ error: '不支持的请求方法' });

  } catch (error) {
    console.error('数据操作失败:', error);
    return res.status(500).json({ error: '服务器错误' });
  }
}

// 情绪打卡 API
export default async function handler(req, res) {
  return handleDataRequest(req, res, 'emotions', 200);
}
