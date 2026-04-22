import { redis, hashPassword } from '../_lib/db.js';

export default async function handler(req, res) {
  // 仅允许 POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: '只支持 POST 方法' });
  }

  // 检查 Redis 是否配置
  if (!redis) {
    return res.status(500).json({ error: '数据库未配置，请先设置 Upstash Redis 环境变量' });
  }

  const { account, password, nickname } = req.body;

  // 验证必填字段
  if (!account || !password) {
    return res.status(400).json({ error: '账号和密码不能为空' });
  }

  // 账号格式校验（4-20位字母数字）
  if (!/^[a-zA-Z0-9]{4,20}$/.test(account)) {
    return res.status(400).json({ error: '账号需为4-20位字母或数字' });
  }

  // 密码长度校验
  if (password.length < 4 || password.length > 20) {
    return res.status(400).json({ error: '密码需为4-20位' });
  }

  try {
    // 检查账号是否已存在
    const existingUser = await redis.get(`user:${account}`);
    if (existingUser) {
      return res.status(409).json({ error: '账号已存在' });
    }

    // 创建用户
    const user = {
      account,
      password: hashPassword(password),
      nickname: nickname || `用户${account.substring(0, 4)}`,
      createdAt: new Date().toISOString(),
      lastLogin: null,
    };

    // 保存用户数据
    await redis.set(`user:${account}`, JSON.stringify(user));

    // 生成 token（简化版，实际生产可用 JWT）
    const token = Buffer.from(`${account}:${Date.now()}`).toString('base64');

    // 返回成功（不含密码）
    const { password: _, ...safeUser } = user;
    return res.status(201).json({
      success: true,
      user: safeUser,
      token,
    });

  } catch (error) {
    console.error('注册失败:', error);
    return res.status(500).json({ error: '服务器错误，请重试' });
  }
}
