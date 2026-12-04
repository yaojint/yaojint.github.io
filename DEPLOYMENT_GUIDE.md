# 部署指南

本指南覆盖首次创建 `yaojint/yaojint.github.io`、认证、GitHub Pages 设置、自动部署、线上验证与回滚。

## 1. 前置条件

- GitHub 账号：`yaojint`
- Git 已安装
- Node.js ≥ 22、npm
- 网络可访问 GitHub
- 推荐安装 GitHub CLI（`gh`），用于浏览器/设备授权与仓库管理；不要求粘贴个人访问令牌

当前审计结果：GitHub CLI 未安装，Git Credential Manager 无已存的 github.com 凭据。因此本地代码完成后，首次推送与 Pages 设置需要先完成认证。

## 2. 认证（任选一种）

### 方式 A：GitHub CLI（推荐）

安装 GitHub CLI 后：

```bash
gh auth login
```

选择：

- `GitHub.com`
- `HTTPS`
- 浏览器登录或设备授权

验证：

```bash
gh auth status
gh api user --jq .login
```

应输出 `yaojint`。

### 方式 B：Git Credential Manager 浏览器授权

首次执行 `git push` 时，按提示选择浏览器登录。不要使用 `git config user.name/email` 作为登录证明——它们只表示提交作者信息。

## 3. 创建仓库并推送

### 当前本地状态（已完成，无需重复执行）

以下步骤**已经完成**，列出仅为说明当前所处位置：

```bash
# 已完成：初始化仓库（分支 main）
git init -b main

# 已完成：仓库级提交身份（不影响全局配置）
git config user.name "yaojint"
git config user.email "3309370074@qq.com"

# 已完成：首次提交 e4f4622（52 个文件）
git commit -m "feat: 初始化 yaojint 个人网站（Astro + TypeScript）"

# 已完成：远端地址
git remote add origin https://github.com/yaojint/yaojint.github.io.git
```

当前审计结果：远端 `origin` 已配置，本地 `main` 有 1 个提交，工作区干净。

### 你需要执行的下一步

**先完成第 2 节认证**，然后二选一：

#### 方式 A：用 GitHub CLI 一步创建并推送（推荐）

```bash
gh repo create yaojint/yaojint.github.io --public --source=. --remote=origin --push
```

> 注意：远端 `origin` 已存在。若上述命令因远端已存在而报错，改用下面的方式 B。

#### 方式 B：网页创建仓库后推送

1. 浏览器访问 <https://github.com/new>
2. Repository name 填 `yaojint.github.io`
3. 可见性选 **Public**
4. **不要勾选** "Add a README file"、`.gitignore`、license（避免与本地提交冲突）
5. 点击 Create repository

然后推送：

```bash
git push -u origin main
```

首次推送会弹出 Git Credential Manager 的浏览器登录窗口，用 GitHub 账号 `yaojint` 登录授权即可，**不要粘贴个人访问令牌**。

> 本项目是用户主页仓库，**不设置项目 base 路径**。Astro `site` 为 `https://yaojint.github.io`，`output` 为 `static`。

## 4. 设置 GitHub Pages

进入仓库：

1. `Settings` → `Pages`
2. `Build and deployment` → `Source` 选择 **GitHub Actions**
3. 保存

也可以用 GitHub CLI：

```bash
gh api -X POST repos/yaojint/yaojint.github.io/pages \
  -f build_type=workflow
```

如果 API 返回 Pages 已存在或状态冲突，请在网页端确认 Source 已为 GitHub Actions。

## 5. 自动部署流程

- Pull Request：触发 `ci.yml`，只检查不部署。
- 推送到 `main`：触发 `deploy.yml`。
- Actions 页面也支持 `Run workflow` 手动触发。

部署工作流会依次执行：

1. 安装锁定依赖（`npm ci`）
2. 类型检查与内容校验
3. 单元测试
4. 正式构建与 Pagefind 索引
5. 构建产物检查（草稿隔离、密钥扫描、必备资源）
6. 浏览器 E2E
7. 上传**同一份**已验证的 `dist/`
8. 部署到 GitHub Pages

任一步骤失败都不会进入部署阶段。工作流使用最小权限：`contents: read`、`pages: write`、`id-token: write`，不使用长期个人令牌。

## 6. 线上验证

部署完成后访问：

- <https://yaojint.github.io/>
- <https://yaojint.github.io/projects/>
- <https://yaojint.github.io/journal/>
- <https://yaojint.github.io/life/>
- <https://yaojint.github.io/about/>
- <https://yaojint.github.io/contact/>
- <https://yaojint.github.io/search/>
- <https://yaojint.github.io/rss.xml>
- <https://yaojint.github.io/sitemap-index.xml>
- <https://yaojint.github.io/definitely-not-exists/>（应为 404）

核实线上内容对应最新部署提交，不仅检查 Actions 是否显示成功。

## 7. 回滚

优先使用正常提交与部署流程：

```bash
git revert <需要回滚的提交>
git push origin main
```

不要强制推送、不要改写公开历史。回滚提交会触发一次新的自动部署。
