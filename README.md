# jc-tea 小程序

基于微信小程序 + TypeScript + TDesign 的项目模板，已完成以下基础设施：

- 状态管理：mobx-miniprogram + mobx-miniprogram-bindings
- 接口封装：`miniprogram/services/request.ts` + 类型化响应体
- 认证登录：严格对齐后端登录接口结构
- 代码规范：Prettier 一键格式化、Commitlint + Husky 提交校验

## 快速开始

1. 安装依赖

```bash
npm i
```

2. 打开微信开发者工具，导入项目根目录 `jc-tea`

3. 运行与预览

- 修改 `project.private.config.json` 中的本地配置（如端口、编译等）
- 在开发者工具中点击编译/预览

## 目录结构（关键）

- `miniprogram/store/`：状态管理（mobx）
  - `index.ts`：导出 `userStore`、`uiStore` 及绑定工具
  - `user.ts`：用户（登录后存储会员视角字段及 tokens）
  - `ui.ts`：UI 状态（loading/toast）
- `miniprogram/pages/userProfile/`：个人中心示例页（测试 Store 与登录）
- `miniprogram/services/api/`：接口封装
  - `auth.ts`：登录接口（严格契约类型）

## 状态管理（mobx-miniprogram）

- 定义 store（示例：`miniprogram/store/user.ts`）

```ts
import { observable, action } from "mobx-miniprogram";

export const userStore = observable({
  user: null as null | {
    userId: number;
    nickname: string;
    currentLevel: string;
    levelOrder: number;
    currentPoints: number;
    totalPoints: number;
    usedPoints: number;
    totalCheckinDays: number;
    continuousCheckinDays: number;
    lastCheckinDate: string | null;
    discountRate: number;
    isNewUser: number;
    lastLoginTime: string;
    status: string;
  },
  isLoggedIn: false,
  accessToken: "",
  refreshToken: "",
  setUser: action(function (this: any, payload) {
    this.user = payload;
    this.isLoggedIn = true;
  }),
  setAuth: action(function (this: any, payload: { accessToken: string; refreshToken: string }) {
    this.accessToken = payload.accessToken;
    this.refreshToken = payload.refreshToken;
  }),
  clearUser: action(function (this: any) {
    this.user = null;
    this.isLoggedIn = false;
    this.accessToken = "";
    this.refreshToken = "";
  }),
});
```

- 页面绑定（示例：`miniprogram/pages/userProfile/userProfile.ts`）

```ts
import { createStoreBindings } from "mobx-miniprogram-bindings";
import { userStore } from "../../store/user";

Page({
  onLoad() {
    (this as any).storeBindings = createStoreBindings(this, {
      store: userStore,
      fields: {
        user: "user",
        isLoggedIn: "isLoggedIn",
        accessToken: "accessToken",
        refreshToken: "refreshToken",
      },
      actions: {
        setUser: "setUser",
        clearUser: "clearUser",
        setAuth: "setAuth",
      },
    });
  },
  onUnload() {
    (this as any).storeBindings.destroyStoreBindings();
  },
});
```

## 登录接口契约

- URL: `POST /api/miniprogram/app/auth/login/`
- 鉴权：不需要
- 响应体（严格）：

```json
{
  "code": "0200",
  "message": "登录成功",
  "success": true,
  "data": {
    "user": {
      "userId": 11,
      "nickname": "Dylan",
      "currentLevel": "普通会员",
      "levelOrder": 4,
      "currentPoints": 100,
      "totalPoints": 0,
      "usedPoints": 0,
      "totalCheckinDays": 0,
      "continuousCheckinDays": 0,
      "lastCheckinDate": null,
      "discountRate": 1.0,
      "isNewUser": 1,
      "lastLoginTime": "2025-08-26T08:30:33.416534Z",
      "status": "正常"
    },
    "accessToken": "xxx.yyy.zzz",
    "refreshToken": "r-xxxxxxxx"
  }
}
```

- 类型定义：`miniprogram/services/api/auth.ts` 中 `LoginResponse`
- 页面登录流程：获取 `code` → `AuthApi.wechatLogin({ code })` → `setUser(data.user)` + `setAuth(tokens)`

## 代码规范

- Prettier
  - 配置：`.prettierrc.json`
  - 脚本：`npm run format`、`npm run format:check`
- Commitlint + Husky
  - 配置：`commitlint.config.js`
  - 钩子：`.husky/commit-msg`（校验）、`.husky/pre-commit`（格式检查）
  - 推荐提交格式：`<type>: <subject>`（允许中文）
    - type: `feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert`

## 常见问题

- 登录模块 403 或域名问题：请检查小程序后台与本地代理的域名白名单。
- 绑定后 `this` 类型：在小程序 `Page/Component` 中可临时用 `(this as any)` 访问绑定出的 actions。
- 底部按钮被 tabbar 遮挡：样式已使用 `safe-area` 与较大 bottom 间距，如有更高定制的 tabbar，请根据实际高度调整。

## 开发脚本

```bash
# 一键格式化
npm run format

# 检查格式但不修改
npm run format:check
```

## 小程序开发者工具提示（推荐设置与排错）

- 域名与网络
  - 打开 项目设置 → 开发设置 → 勾选「不校验合法域名、web-view（仅本地调试时）」用于本地联调；正式环境务必关闭并配置合法域名白名单。
  - 若接口 403/blocked，优先确认「业务域名」与「request 合法域名」已在小程序后台配置。
  - 网络缓存：勾选「不校验安全域名」不会影响缓存；如遇老数据，尝试关闭「启用 HTTP 缓存」或清理缓存后重试。

- 构建与编译
  - 使用「工具 → 构建 npm」启用 npm 支持（项目使用 mobx-miniprogram）。
  - 编译配置建议：
    - 关闭 ES6 转 ES5（现代基础库无需降级），如需兼容低版本再开启。
    - 开启「增强编译」可获得更好的运行时表现（若遇兼容问题再关闭）。
    - 保持「生成 sourcemap」便于调试定位。
  - 注意：小程序不支持 `import()` 动态导入，统一使用静态导入。

- 模拟与真机调试
  - 基础库版本：选择与你目标机型接近或更高的版本，避免 API 不可用。
  - 真机网络：若使用内网/代理，请确认手机与本机同网段，并检查代理设置与证书信任。
  - 性能面板：出现首屏慢时，优先排查首屏请求与 setData 频率。

- 登录与接口
  - 本项目登录流程依赖 `wx.login` 的 `code`，务必在「不校验域名」关闭情况下验证一次正式域名可用性。
  - 推荐在控制台打印服务端响应（仅开发环境）以便排查字段不一致问题。

- 常见坑位速查
  - 按钮被 TabBar 遮挡：已使用 safe-area 与较大 bottom 间距，若是自定义 TabBar，请按实际高度调整 `bottom`。
  - 头像/顶部被刘海遮挡：已使用 `env(safe-area-inset-top)`，如仍遮挡可在 `safe-top` 处增加额外偏移。
  - setData 不生效：确认字段是否在 `data` 或经 mobx 绑定的 `fields` 中；避免直接修改深层对象引用。
  - 类型错误：本项目 TS 严格模式开启，若第三方类型不全，使用最小范围 `any` 断言在边界处消除噪音。
