# 心栖 - 部署指南

## 一键部署到 Vercel

### 第一步：推送到 GitHub

1. 在 GitHub 新建仓库，命名为 `mindflow`（设为 Public）

2. 在本地打开终端，进入项目目录：

```bash
cd e:/学习专区/网页/mindflow-deploy
```

3. 初始化 Git 并推送：

```bash
git init
git add .
git commit -m "心栖 - 心理健康自愈工具"
git branch -M main
git remote add origin https://github.com/你的用户名/mindflow.git
git push -u origin main
```

> ⚠️ 如果提示 `git remote origin already exists`，先执行：
> `git remote remove origin`

---

### 第二步：Vercel 部署

1. 登录 [vercel.com](https://vercel.com)
2. 点击 **Add New...** → **Project**
3. Import 你的 `mindflow` 仓库
4. **Framework Preset**: `Other`
5. **Root Directory**: 留空（不填！）
6. 点击 **Deploy**

---

### 第三步：配置后端环境变量

部署完成后，进入 **Settings** → **Environment Variables**，添加：

| Name | Value |
|------|-------|
| `UPSTASH_REDIS_REST_URL` | 你的 Upstash Redis URL |
| `UPSTASH_REDIS_REST_TOKEN` | 你的 Upstash Redis Token |

> 💡 没有 Upstash 账号？免费注册：https://console.upstash.com

添加后需要 **Redeploy** 一次使环境变量生效。

---

### 第四步：验证部署

访问 `https://你的项目名.vercel.app`

打开浏览器控制台（F12），输入以下命令测试 API：

```javascript
fetch('https://你的项目名.vercel.app/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ account: 'test001', password: 'test123', nickname: '测试用户' })
}).then(r => r.json()).then(console.log)
```

---

## 本地预览（无需后端）

直接用浏览器打开 `index.html` 即可，支持完整的本地模式。

---

## 项目结构

```
mindflow-deploy/
├── index.html          # 主应用（云端+本地双模式）
├── test-api.html      # API 测试页面
├── package.json        # Node.js 依赖（Vercel 后端）
├── vercel.json         # Vercel 配置
└── api/
    ├── _lib/
    │   └── db.js       # Upstash Redis 连接
    ├── auth/
    │   ├── login.js    # 登录接口
    │   └── register.js # 注册接口
    └── data/
        ├── emotions.js  # 情绪打卡
        ├── diaries.js    # 情绪日记
        ├── posts.js      # 互助社区
        ├── treehole.js   # 匿名树洞
        ├── todos.js      # 待办事项
        └── screening.js  # 心理筛查
```

---

## 技术栈

- **前端**: HTML5 + CSS3 + Vanilla JS（本地优先，优雅降级）
- **后端**: Vercel Serverless Functions
- **数据库**: Upstash Redis（免费，无需信用卡）
- **认证**: Token 简单认证

---

## 获取 Upstash Redis

1. 访问 https://console.upstash.com
2. 注册/登录后点击 **Create Database**
3. 选择 **Regional**，Region 选择 `eu-west-1` 或 `us-east-1`
4. 创建完成后，复制 **REST API** 的 URL 和 Token
5. 填入 Vercel 环境变量
