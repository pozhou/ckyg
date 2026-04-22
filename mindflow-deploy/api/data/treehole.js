import { redis } from '../_lib/db.js';

// 树洞 API（匿名留言）
export default async function handler(req, res) {
  if (!redis) {
    return res.status(500).json({ error: '数据库未配置' });
  }

  const TREEHOLE_KEY = 'treehole:global';

  try {
    // GET - 获取所有树洞
    if (req.method === 'GET') {
      const treeholes = await redis.get(TREEHOLE_KEY);
      return res.status(200).json({
        success: true,
        data: treeholes ? JSON.parse(treeholes) : [],
      });
    }

    // POST - 发布树洞
    if (req.method === 'POST') {
      const { content, mood } = req.body;

      if (!content) {
        return res.status(400).json({ error: '内容不能为空' });
      }

      const treeholesStr = await redis.get(TREEHOLE_KEY);
      const treeholes = treeholesStr ? JSON.parse(treeholesStr) : [];

      const newEntry = {
        id: `treehole_${Date.now()}`,
        content,
        mood: mood || '未知',
        createdAt: new Date().toISOString(),
        replies: [],
      };

      treeholes.unshift(newEntry);
      await redis.set(TREEHOLE_KEY, JSON.stringify(treeholes.slice(0, 100)));

      return res.status(201).json({ success: true, data: treeholes });
    }

    // POST - 回复树洞
    if (req.method === 'POST' && req.query.action === 'reply') {
      const { id, reply } = req.body;
      const treeholesStr = await redis.get(TREEHOLE_KEY);
      const treeholes = treeholesStr ? JSON.parse(treeholesStr) : [];

      const index = treeholes.findIndex(t => t.id === id);
      if (index !== -1) {
        treeholes[index].replies = treeholes[index].replies || [];
        treeholes[index].replies.push({
          id: `reply_${Date.now()}`,
          content: reply,
          createdAt: new Date().toISOString(),
        });
        await redis.set(TREEHOLE_KEY, JSON.stringify(treeholes));
      }

      return res.status(200).json({ success: true, data: treeholes });
    }

    // DELETE - 删除树洞
    if (req.method === 'DELETE') {
      const { id } = req.query;
      const treeholesStr = await redis.get(TREEHOLE_KEY);
      const treeholes = treeholesStr ? JSON.parse(treeholesStr) : [];

      const filtered = treeholes.filter(t => t.id !== id);
      await redis.set(TREEHOLE_KEY, JSON.stringify(filtered));

      return res.status(200).json({ success: true, data: filtered });
    }

    return res.status(405).json({ error: '不支持的请求方法' });

  } catch (error) {
    console.error('树洞操作失败:', error);
    return res.status(500).json({ error: '服务器错误' });
  }
}
