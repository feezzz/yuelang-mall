# 跃浪体育 · 小程序商城全栈版（前端商城 + 商家管理后台 + SQLite 数据库）

本项目包含完整可运行的 **前端小程序商城演示版**、**PC 端商家运营管理后台** 以及 **Express + SQLite 真实后端与数据库**，支持本地一键启动与云端 Docker 一键部署。

## 1. 本地运行（一条命令同时启动前后端）

需要 **Node.js 22.13+ / 24+**（内置原生 `node:sqlite`，无需额外安装 MySQL）。

```bash
npm install
npm run dev
```

启动后访问：
- **小程序商城前端**：http://localhost:5173/
- **商家运营管理后台**：http://localhost:5173/admin
  - 默认管理员账号：`admin`
  - 默认管理员密码：`yuelang2026`
- **后端 API 健康检查**：http://localhost:3001/api/health
- **SQLite 数据库文件**：`server/data/yuelang.db`（首次启动自动建表并灌入完整演示数据）

## 2. 生产模式单端口运行（本地验证或直接上云服务器）

```bash
npm run build
npm start
```

构建完成后，Express 会在单端口 `http://localhost:3001` 同时托管前端商城 (`/`)、管理后台 (`/admin`) 与所有接口 (`/api/*`)。

## 3. 云端 Docker 一键部署

在任意装有 Docker 的云服务器（腾讯云、阿里云等）或支持 Dockerfile 的平台（Zeabur / Railway / Render）运行：

```bash
docker compose up -d --build
```

数据库文件自动持久化到 Docker Volume `yuelang_sqlite_data`（`/app/server/data/yuelang.db`），容器重启或升级代码数据不丢失。建议通过环境变量配置 `JWT_SECRET` 和 `ADMIN_DEFAULT_PASSWORD`。

## 4. 数据库核心表结构（14 张表）与增强后台能力

- `admins` / `audit_logs` / `system_settings`：管理员加盐密码登录与改密、全站操作审计日志、未支付超时关单分钟数配置
- `brands` / `banners`：首页品牌馆（支持增删改、排序与自定义上传 Logo）与轮播海报装修配置
- `products`：商品库、SKU 颜色/尺码、库存、销量与上下架状态
- `members` / `points_logs`：会员等级、95 折权益、积分流水与每日签到
- `coupons` / `member_coupons`：优惠券模板与会员卡包发放核销记录
- `orders` / `order_items`：订单主表与商品明细（含后端强制计价、**UTF-8 BOM CSV 导出**、**每分钟定时扫描超时未支付自动关单并回滚库存与卡券**）
- `group_buy_leads` / `distributor_applications`：俱乐部团购定制线索与分销员审核
- 本地上传图库目录：`server/data/uploads/`（随 Docker Volume 自动持久化，支持在商品/轮播/品牌中本地选图与拖拽上传）

## 5. 后续微信小程序上线清单

详见 [docs/WECHAT_LAUNCH_TODO.md](./docs/WECHAT_LAUNCH_TODO.md)。
