# 再飞行 导航站

一个基于 Svelte 5 和 Vite 的个人导航站：把常用网站按「分区 → 子分类 → 网站」三级收纳，所有修改自动保存在浏览器本地。

![再飞行导航站桌面预览](docs/preview.png)

## 功能

- 分区管理：新建、重命名、更换颜色和图标、上移或下移、删除。删除分区前会确认，并同时移除分区内的子分类和网站；至少保留一个分区。
- 子分类管理：每个分区下都可以新建子分类，并支持重命名、上移或下移、删除。左侧分类栏可展开或收起子分类，空分区会直接显示“添加子分类”入口。
- 网站管理：添加、编辑、删除网站，可修改显示文本、网址、简介、所属分区和子分类。添加或编辑时可选择“不指定子分类”，这类网站会显示在分区的“其他网站”中。
- 子分类删除保护：删除子分类时，其中的网站会自动移到父级分区的“其他网站”，不会被一并删除；删除整个分区才会同时移除其全部内容。
- 图标设置：支持图标链接、按网址自动获取 favicon、上传本地图片（PNG、JPG、WebP 自动缩放到 128 × 128，SVG 直接保存）。留空或加载失败时会自动降级为字母或分区图标。
- 视图与搜索：全部网站按分区和子分类分组展示；点击分区可查看其全部子分类；点击子分类只查看该子分类的网站。搜索覆盖网站名称、简介、网址、分区名和子分类名。
- 本地持久化：数据自动保存在浏览器 `localStorage`，不需要后端；新版本会自动迁移旧版本的本地数据。
- 响应式布局：桌面固定侧栏，移动端切换为抽屉式侧栏；适配平板、笔记本与宽屏。
- 键盘与无障碍：`Ctrl/⌘ + K` 或 `/` 聚焦搜索，`N` 添加网站，`Esc` 关闭弹层；支持跳过导航直达主内容，弹窗带焦点约束。
- 默认内容：首次访问提供 5 个分区、10 个子分类和 25 个精选网站，可在界面中自由修改或删除。

## 快速开始

环境要求：Node.js 22.19+（推荐 Node.js 22 LTS 或更新版本）。

```bash
npm install
npm run dev
```

打开终端显示的地址（默认 `http://localhost:5173`）。

```bash
npm run build
npm run preview
```

`npm run build` 会将生产版本输出到 `dist/`。

## 部署

项目已在 Vite 中设置 `base: './'`，构建产物同时适配域名根路径和子路径；GitHub Pages 项目页的 `/仓库名/` 路径不需要额外改配置。默认网站图标也会跟随 `BASE_URL` 解析。

### GitHub Pages

仓库已包含 [.github/workflows/deploy.yml](.github/workflows/deploy.yml)，推送到 `main` 分支后会自动构建并部署：

1. 在 GitHub 新建仓库，并把项目推送到 `main` 分支。GitHub Free 账户需要使用公开仓库；私有仓库部署 Pages 需要相应付费方案。
2. 打开仓库的 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**。
3. 推送代码，或在 **Actions** 页面手动运行 **Deploy to GitHub Pages** 工作流。
4. 部署完成后站点地址为 `https://<用户名>.github.io/<仓库名>/`。如果仓库默认分支不是 `main`，修改工作流里 `on.push.branches`。

工作流使用 Node.js 22 执行 `npm ci` 和 `npm run build`，再通过官方 Pages Actions 上传并部署 `dist/`。参考：[GitHub Pages 自定义工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。

### Cloudflare

Cloudflare 目前对新的纯静态站点推荐 **Workers Static Assets**；如果更习惯 Pages 面板，也可以使用下面的 Pages 方式。

#### 方式一：Workers Static Assets（推荐）

仓库已提供 `wrangler.jsonc`，静态资源目录指向 `./dist`：

```bash
npm install
npx wrangler login
npm run build
npx wrangler deploy
```

首次部署会创建名为 `zaifeixing-nav` 的 Worker（可在 `wrangler.jsonc` 中改名），部署成功后得到 `https://zaifeixing-nav.<你的子域>.workers.dev`。已经登录过 Wrangler 时，后续只需要重新执行 `npm run build` 和 `npx wrangler deploy`。也可以在 Cloudflare 控制台把该 GitHub 仓库接入构建，设置构建命令 `npm run build`、部署命令 `npx wrangler deploy`。参考：[Cloudflare Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/)。

#### 方式二：Cloudflare Pages

1. 进入 Cloudflare 控制台的 **Workers & Pages → Create → Pages → Connect to Git**，选择本仓库。
2. Framework preset 选择 **Vite**（或自定义），Build command 填写 `npm run build`，Build output directory 填写 `dist`。
3. 在环境变量中添加 `NODE_VERSION=22`（Cloudflare 构建环境使用 Node.js 22 最新版）。
4. 保存并部署；以后推送到生产分支会自动触发新的部署，地址为 `https://<项目名>.pages.dev`。

也可以在本地构建后直接上传：先执行 `npm install`、`npx wrangler login` 和 `npm run build`，再执行 `npx wrangler pages deploy dist --project-name zaifeixing-nav`。注意：Pages 的 Direct Upload 项目创建后不能再改成 Git 自动部署，如果需要自动部署请从 Git 集成或 Workers Static Assets 开始。参考：[Pages 构建配置](https://developers.cloudflare.com/pages/configuration/build-configuration/) 和 [Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)。

两种平台都可以在项目设置中绑定自定义域名。当前站点没有前端路由，因此不需要为 GitHub Pages 或 Cloudflare 配置 404 回退；如果以后加入多页面路由，需要把 `base` 改成固定的部署路径，并另外配置 SPA 回退。

## 界面预览

![展开子分类并查看子分类](docs/preview-hierarchy.png)

![添加或编辑网站](docs/preview-dialog.png)

![新建子分类](docs/preview-subcategory.png)

![移动端](docs/preview-mobile.png)

## 数据说明

- 存储键为 `zaifeixing-nav:v1`。首次读取新版时会自动迁移旧键 `aster-nav:v1` 中已有的分区和网站。
- 旧数据中尚未归入子分类的网站会保留在「其他网站」分组中，可随时编辑并指定子分类。
- 数据仅保存在当前浏览器，不会跨设备同步；清除该站点的浏览器数据会恢复默认内容。
- 部署后，数据仍然只保存在每个访问者自己的浏览器里。新域名不会自动带上你本地开发时录入的数据，每个访问者首次打开时看到的是默认内容；如果要把本机数据带到线上或跨设备同步，需要额外做导入导出或接入后端存储。
- “自动获取”图标使用 Google favicon 服务；如果网络无法访问该服务，可以上传本地图片或填写自己的图标链接。
- 默认网站仅作为演示数据，品牌图标来自 Simple Icons，并作为本地静态资源打包。

## 目录结构

```text
public/
├─ favicon.svg
└─ icons/                    默认网站图标
src/
├─ App.svelte                页面布局、层级视图、搜索、弹窗与菜单编排
├─ app.css                   Material 3 风格的基础样式
├─ main.js                   应用入口
├─ components/
│  ├─ Sidebar.svelte         分区与子分类的展开式侧栏
│  ├─ SiteCard.svelte        网站卡片
│  ├─ SiteDialog.svelte      添加或编辑网站
│  ├─ CategoryDialog.svelte  新建或编辑分区
│  ├─ SubcategoryDialog.svelte 新建或编辑子分类
│  ├─ ConfirmDialog.svelte   删除确认
│  ├─ ItemMenu.svelte        分区与子分类的通用操作菜单
│  ├─ Modal.svelte           弹窗容器
│  └─ Icon.svelte            图标组件
└─ lib/
   ├─ data.js                默认分区、子分类与网站
   ├─ store.svelte.js        本地持久化、迁移与数据操作
   └─ url.js                 网址校验与 favicon 地址
index.html
svelte.config.js
vite.config.js
.github/workflows/deploy.yml  GitHub Pages 自动部署
.nvmrc                        Node.js 版本提示（22）
wrangler.jsonc                Cloudflare Workers Static Assets 配置
```
