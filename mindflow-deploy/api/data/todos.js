import { redis } from '../_lib/db.js';

// 待办 API
export default async function handler(req, res) {
  if (!redis) {
    return res.status(500).json({ error: '数据库未配置' });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: '请先登录' });
  }

  const account = Buffer.from(authHeader, 'base64').toString().split(':')[0];
  const redisKey = `todos:${account}`;

  try {
    // GET - 获取所有待办
    if (req.method === 'GET') {
      const todos = await redis.get(redisKey);
      return res.status(200).json({
        success: true,
        data: todos ? JSON.parse(todos) : [],
      });
    }

    // POST - 添加待办
    if (req.method === 'POST') {
      const { text, steps } = req.body;
      const todosStr = await redis.get(redisKey);
      const todos = todosStr ? JSON.parse(todosStr) : [];

      const newTodo = {
        id: `todo_${Date.now()}`,
        text,
        steps: steps || [],
        completed: false,
        createdAt: new Date().toISOString(),
      };

      todos.unshift(newTodo);
      await redis.set(redisKey, JSON.stringify(todos.slice(0, 50)));

      return res.status(201).json({ success: true, data: todos });
    }

    // PUT - 更新待办
    if (req.method === 'PUT') {
      const { id, ...updates } = req.body;
      const todosStr = await redis.get(redisKey);
      const todos = todosStr ? JSON.parse(todosStr) : [];

      const index = todos.findIndex(t => t.id === id);
      if (index !== -1) {
        todos[index] = { ...todos[index], ...updates };
        await redis.set(redisKey, JSON.stringify(todos));
      }

      return res.status(200).json({ success: true, data: todos });
    }

    // DELETE - 删除待办
    if (req.method === 'DELETE') {
      const { id } = req.query;
      const todosStr = await redis.get(redisKey);
      const todos = todosStr ? JSON.parse(todosStr) : [];

      const filtered = todos.filter(t => t.id !== id);
      await redis.set(redisKey, JSON.stringify(filtered));

      return res.status(200).json({ success: true, data: filtered });
    }

    return res.status(405).json({ error: '不支持的请求方法' });

  } catch (error) {
    console.error('待办操作失败:', error);
    return res.status(500).json({ error: '服务器错误' });
  }
}
