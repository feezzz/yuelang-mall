# 跃浪体育 · 云端一键部署与 MySQL / PostgreSQL 切换指南

本项目后端已内置统一异步数据库适配层（`server/db/adapter.ts`）与 Vercel 无服务器入口（`api/index.ts` + `vercel.json`），**无需修改任何业务代码**即可在 **Vercel + Neon/Supabase PostgreSQL**、**Render / Railway** 或 **腾讯云 / 阿里云 Docker（MySQL 8 / PostgreSQL 16 / SQLite）** 之间无缝切换；首次连接空库会自动建表（15 张业务表）、创建索引并灌入初始演示数据。

---

## 零、GitHub + Vercel + 免费 PostgreSQL 5 分钟永久上线（最省事）

1. **推送本项目到你的 GitHub 仓库**（私有或公开仓库均可）。
2. **在 Vercel 导入项目**：登录 https://vercel.com → 点击 **Add New → Project** → 选择你的 GitHub 仓库 → 框架选择默认 **Vite**（已通过 `vercel.json` 自动接管构建与 `/api/*` 无服务器路由）→ 先点 **Deploy** 完成首次上线。
3. **1 分钟绑定免费永久 PostgreSQL 数据库（二选一）**：
   - **方式 A（最省事，推荐）**：进入刚部署好的 Vercel 项目 → 顶部切到 **Storage** → 点击 **Create Database** → 选择 **Neon**（免费 Serverless Postgres）→ 按提示创建并关联当前项目。Vercel 会自动写入 `DATABASE_URL` / `POSTGRES_URL`。
   - **方式 B（用 Supabase 免费 Postgres）**：在 https://supabase.com 建库 → 复制 **Connect → Transaction Pooler** 连接串 → 填入 Vercel 项目 **Settings → Environment Variables**：`DATABASE_URL` = 你的连接串、`DB_CLIENT` = `postgres`、`DB_SSL` = `true`。
4. **添加安全环境变量并重新部署**：
   - 在 Vercel 项目 **Settings → Environment Variables** 补充：
     - `JWT_SECRET`：随便生成一串 32 位以上随机字母数字
     - `ADMIN_DEFAULT_PASSWORD`：设置你自己的后台初始密码（如不填默认 `yuelang2026`）
   - 切到 **Deployments** → 对最新一条点右上角 `···` → **Redeploy**，等 1 分钟即可永久访问：
     - 商城前端：`https://你的项目.vercel.app/`
     - 商家后台：`https://你的项目.vercel.app/admin`
   - *说明*：在 Vercel 环境下，后台上传的商品图/轮播图/品牌 Logo 会自动存入 PostgreSQL 的 `uploaded_media` 表并通过 `/api/media/:filename` 永久访问，无需额外买对象存储！

---

## 一、云主机 Docker Compose 一键部署（腾讯云轻量 / 阿里云 ECS 推荐）

确保服务器已安装 Docker 与 Docker Compose，将项目代码上传或 `git clone` 到服务器后，按你喜欢的数据库执行对应的一条命令：

### 1. 一键部署「应用 + MySQL 8.0」
```bash
JWT_SECRET="请替换为32位以上随机密钥" \
ADMIN_DEFAULT_PASSWORD="请替换为强密码" \
docker compose -f docker-compose.mysql.yml up -d --build
```
- 自动拉起 `mysql:8.0`（`utf8mb4` 编码）与应用容器，等待 MySQL 健康检查通过后自动建表并启动服务。
- 访问地址：`http://你的服务器IP:3001/`（商城）、`http://你的服务器IP:3001/admin`（商家后台）。

### 2. 一键部署「应用 + PostgreSQL 16」
```bash
JWT_SECRET="请替换为32位以上随机密钥" \
ADMIN_DEFAULT_PASSWORD="请替换为强密码" \
docker compose -f docker-compose.postgres.yml up -d --build
```

### 3. 一键部署「单容器 SQLite 轻量版」（最省内存，1核2G 即可流畅跑）
```bash
JWT_SECRET="请替换为32位以上随机密钥" \
ADMIN_DEFAULT_PASSWORD="请替换为强密码" \
docker compose up -d --build
```

> **HTTPS 域名配置**：微信小程序上线要求全站 HTTPS。可使用 [deploy/nginx.conf.example](../deploy/nginx.conf.example) 配置 Nginx 反向代理（已配好 `client_max_body_size 10m` 放行后台传图与 `/uploads/` 静态缓存）。

---

## 二、连接已有云数据库（腾讯云 CDB / 阿里云 RDS / Supabase / Neon）

如果你已经买了托管云数据库，只需配置环境变量（可复制 `.env.example` 为 `.env`）：

### 切换至 MySQL 8（腾讯云 CDB / 阿里云 RDS）
先在云数据库控制台创建一个空库（字符集选 `utf8mb4`），例如 `yuelang_mall`，然后设置：
```env
DB_CLIENT=mysql
DB_HOST=rm-xxxxxxxx.mysql.rds.aliyuncs.com
DB_PORT=3306
DB_USER=yuelang_app
DB_PASSWORD=你的强密码
DB_NAME=yuelang_mall
```
或直接用连接串：
```env
DB_CLIENT=mysql
DATABASE_URL=mysql://yuelang_app:你的强密码@rm-xxxxxxxx.mysql.rds.aliyuncs.com:3306/yuelang_mall
```

### 切换至 PostgreSQL 16（Supabase / Neon / 阿里云 RDS PG）
```env
DB_CLIENT=postgres
DATABASE_URL=postgresql://postgres:你的强密码@db.xxxx.supabase.co:5432/postgres
DB_SSL=true
```

### 连通性与建表自检命令
启动前可执行一条命令验证云数据库连接并打印 14 张表记录数：
```bash
npm run db:check
```

---

## 三、免运维 PaaS 平台一键部署（无需买服务器）

### 方案 A：Render.com 一键 Blueprint 部署（自动送托管 PostgreSQL）
1. 将本项目推送至你的 GitHub 仓库。
2. 登录 Render 控制台 → 点击 **New +** → 选择 **Blueprint** → 选中你的仓库。
3. Render 会自动识别根目录的 `render.yaml`，一键创建 **PostgreSQL 数据库 + Docker Web 服务**，自动注入 `DATABASE_URL` 并生成随机 `JWT_SECRET`，部署完成后自动拿到带 HTTPS 的公网域名。

### 方案 B：Railway / Zeabur 一键部署
1. 在 Railway 或 Zeabur 新建项目并导入你的 GitHub 仓库（自动识别 `Dockerfile` 与 `railway.json`）。
2. 在同一项目内点击 **Add Service → PostgreSQL**（或 **MySQL**）。
3. 将数据库服务输出的 `DATABASE_URL` 引用到应用环境变量中，并补充 `JWT_SECRET` 与 `ADMIN_DEFAULT_PASSWORD` 即可自动上线。

> **提示**：Render/Railway 无盘重启环境下，如需长期保存后台上传的商品图片，后续可把 `server/routes/admin.ts` 的 `/upload` 接口替换为直接上传腾讯云 COS / 阿里云 OSS。

---

## 四、生产安全加固清单
- [ ] 修改默认管理员密码（可在后台 **系统与日志 → 交易规则与改密** 直接修改）
- [ ] 设置至少 32 位随机 `JWT_SECRET`
- [ ] 开启云数据库白名单，仅允许应用服务器内网 IP 访问 3306 / 5432 端口
- [ ] 定期备份数据库（Docker 卷或云 RDS 自动每日快照）与 `server/data/uploads` 目录
