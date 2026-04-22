import { redis, hashPassword } from '../_lib/db.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: '只支持 POST 方法' });
  }

  if (!redis) {
    return res.status(500).json({ error: '数据库未配置' });
  }

  const { account, password } = req.body;

  if (!account || !password) {
    return res.status(400).json({ error: '账号和密码不能为空' });
  }

  try {
    // 获取用户
    const userStr = await redis.get(`user:${account}`);
    if (!userStr) {
      return res.status(401).json({ error: '账号或密码错误' });
    }

    const user = JSON.parse(userStr);

    // 验证密码
    if (user.password !== hashPassword(password)) {
      return res.status(401).json({ error: '账号或密码错误' });
    }

    // 更新最后登录时间
    user.lastLogin = new Date().toISOString();
    await redis.set(`user:${account}`, JSON.stringify(user));

    // 生成 token
    const token = Buffer.from(`${account}:${Date.now()}`).toString('base64');

    // 返回用户信息
    const { password: _, ...safeUser } = user;
    return res.status(200).json({
      success: true,
      user: safeUser,
      token,
    });

  } catch (error) {
    console.error('登录失败:', error);
    return res.status(500).json({ error: '服务器错误，请重试' });
  }
}
