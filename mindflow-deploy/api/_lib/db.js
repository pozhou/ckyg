import { Redis } from '@upstash/redis';

// 初始化 Redis 客户端
const redis = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  ? new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    })
  : null;

// 辅助函数：生成简单 token
function generateToken(account) {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2);
  return `${account}_${timestamp}_${random}`;
}

// 密码简单哈希（生产环境建议用 bcrypt）
function hashPassword(password) {
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return `mf_${Math.abs(hash).toString(16)}`;
}

export { redis, generateToken, hashPassword };
