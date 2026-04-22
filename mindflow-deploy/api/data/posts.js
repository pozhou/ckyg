import { redis } from '../_lib/db.js';

// 社区帖子 API（全局帖子）
export default async function handler(req, res) {
  if (!redis) {
    return res.status(500).json({ error: '数据库未配置' });
  }

  const POSTS_KEY = 'posts:global';
  const COMMENTS_KEY = 'comments:global';

  try {
    // GET - 获取所有帖子
    if (req.method === 'GET') {
      const posts = await redis.get(POSTS_KEY);
      const comments = await redis.get(COMMENTS_KEY);

      return res.status(200).json({
        success: true,
        posts: posts ? JSON.parse(posts) : [],
        comments: comments ? JSON.parse(comments) : {},
      });
    }

    // POST - 发布帖子
    if (req.method === 'POST') {
      const { title, content, author, tags } = req.body;

      if (!title || !content) {
        return res.status(400).json({ error: '标题和内容不能为空' });
      }

      const postsStr = await redis.get(POSTS_KEY);
      const posts = postsStr ? JSON.parse(postsStr) : [];

      const newPost = {
        id: `post_${Date.now()}`,
        title,
        content,
        author: author || '匿名用户',
        tags: tags || [],
        createdAt: new Date().toISOString(),
        likes: 0,
      };

      posts.unshift(newPost);
      await redis.set(POSTS_KEY, JSON.stringify(posts.slice(0, 100)));

      return res.status(201).json({ success: true, post: newPost, posts });
    }

    // PUT - 更新帖子（如点赞）
    if (req.method === 'PUT') {
      const { id, likes } = req.body;
      const postsStr = await redis.get(POSTS_KEY);
      const posts = postsStr ? JSON.parse(postsStr) : [];

      const index = posts.findIndex(p => p.id === id);
      if (index !== -1) {
        if (likes !== undefined) posts[index].likes = likes;
        await redis.set(POSTS_KEY, JSON.stringify(posts));
      }

      return res.status(200).json({ success: true, posts });
    }

    // DELETE - 删除帖子
    if (req.method === 'DELETE') {
      const { id } = req.query;
      const postsStr = await redis.get(POSTS_KEY);
      const posts = postsStr ? JSON.parse(postsStr) : [];

      const filtered = posts.filter(p => p.id !== id);
      await redis.set(POSTS_KEY, JSON.stringify(filtered));

      return res.status(200).json({ success: true, posts: filtered });
    }

    return res.status(405).json({ error: '不支持的请求方法' });

  } catch (error) {
    console.error('帖子操作失败:', error);
    return res.status(500).json({ error: '服务器错误' });
  }
}
