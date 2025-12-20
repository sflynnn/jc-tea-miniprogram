# JC-TEA 敬昌号茶业小程序 - AI Agent 指南

## 项目概述

这是一个基于微信小程序的茶叶电商应用，使用 TypeScript + MobX + TDesign 技术栈开发。

### 核心技术栈

| 技术                      | 版本   | 用途              |
| ------------------------- | ------ | ----------------- |
| TypeScript                | 4+     | 类型安全开发      |
| MobX                      | 6.12.3 | 状态管理          |
| MobX Miniprogram Bindings | 5.1.1  | 小程序 Store 绑定 |
| TDesign                   | 1.10.0 | UI 组件库         |
| SCSS                      | -      | 样式预处理        |

---

## 目录结构

```
miniprogram/
├── pages/                    # 主包页面 (4个Tab页)
│   ├── index/               # 首页
│   ├── products-list/       # 商品列表
│   ├── cart-list/           # 购物车
│   └── userProfile/         # 我的
├── subpackages/             # 分包 (6个)
│   ├── user/               # 用户模块
│   ├── address/            # 地址模块
│   ├── coupon/             # 优惠券模块
│   ├── product/            # 商品模块
│   ├── order/              # 订单模块
│   └── policy/             # 政策模块
├── components/              # 自定义组件
├── services/               # 服务层
│   ├── request.ts          # 网络请求封装
│   └── api/                # API 模块
├── store/                  # MobX 状态管理
│   ├── user.ts            # 用户状态
│   ├── ui.ts              # UI 状态
│   ├── app.ts             # 应用状态
│   ├── products.ts        # 商品状态
│   └── coupons.ts         # 优惠券状态
├── types/                  # TypeScript 类型定义
├── utils/                  # 工具函数
├── config/                 # 配置文件
│   └── api.ts             # API 配置 (环境、域名)
└── assets/                 # 静态资源
```

---

## 关键文件说明

### 配置文件

- **`config/api.ts`**: API 环境配置，包含开发/生产环境切换
  - `CURRENT_ENV`: 当前环境标识
  - `API_CONFIG`: 各环境的 BASE_URL 和超时配置
  - `RESPONSE_CODE`: 响应码定义 (SUCCESS: "0000", UNAUTHORIZED: "0401")
  - `TOKEN_CONFIG`: Token 存储和 Header 配置

### 请求服务

- **`services/request.ts`**: 统一请求封装
  - 自动添加 Authorization Token
  - 请求缓存和去重
  - Token 过期自动处理
  - 全局 Loading 和错误提示

### 状态管理

- **`store/user.ts`**: 用户状态 (登录、Token、个人信息)
- **`store/ui.ts`**: UI 状态 (Loading、Toast、Modal)
- **`store/app.ts`**: 应用状态 (系统信息、权限、页面刷新标记)

---

## 开发规范速查

### 文件命名

- 页面/组件目录: `kebab-case` (如 `products-list/`)
- 文件名: `kebab-case.ts` (如 `product-card.ts`)

### 代码风格

- 双引号字符串
- 语句末尾分号
- 2 空格缩进
- 行宽 100 字符

### API 调用模式

```typescript
// 正确方式
const res = await AuthApi.getUserProfile();
if (res.success && res.data) {
  userStore.setUser(res.data);
}

// 请求配置选项
request.get<T>(url, params, {
  showLoading: true, // 显示加载
  showError: true, // 自动显示错误
  useCache: false, // 不使用缓存
  skipDuplicateCheck: true, // 跳过去重
});
```

### Store 绑定

```typescript
// 页面中绑定 Store
onLoad() {
  (this as any).storeBindings = createStoreBindings(this, {
    store: userStore,
    fields: ["user", "isLoggedIn"],
    actions: ["setUser", "clearUser"]
  });
}

onUnload() {
  (this as any).storeBindings?.destroyStoreBindings();
}
```

### 事件命名

- 事件处理: `on<Action>` (如 `onCardTap`, `onSubmit`)
- WXML 绑定: `bindtap="onCardTap"`
- 组件事件: `this.triggerEvent("cardTap", { data })`

### 类型定义

- API 响应: `<Entity>Response` (如 `LoginResponse`)
- API 请求: `<Entity>Params` (如 `ProductListParams`)
- Store 类型: `<Entity>Store` (如 `UserStore`)

---

## 常见任务指南

### 添加新页面

1. 在对应分包目录创建页面文件夹
2. 创建 `.ts`, `.wxml`, `.scss`, `.json` 四个文件
3. 在 `app.json` 对应分包的 `pages` 数组中注册

### 添加新 API

1. 在 `services/api/` 下对应模块添加方法
2. 定义请求参数和响应类型
3. 使用 `request.get/post/put/delete` 调用

### 修改环境配置

编辑 `config/api.ts`:

- 本地开发: `BASE_URL: "http://localhost:8000"`
- 生产环境: `BASE_URL: "https://www.jingchang.net.cn"`

### 调试技巧

- 关闭域名校验: 微信开发者工具 → 详情 → 本地设置 → 勾选"不校验合法域名"
- 查看请求: 调试器 → Network 面板
- 查看 Store: 在页面 onLoad 中 `console.log(userStore)`

---

## 注意事项

1. **setData 不支持函数**: 回调函数需存储在模块级变量，不能放在 data 中
2. **分包路径**: 分包页面路径格式 `/subpackages/<module>/pages/<page>/<page>`
3. **Token 过期**: 请求返回 0401 会自动清除 Token 并提示重新登录
4. **组件属性**: 使用 `type: Object as any` 处理复杂类型
5. **样式单位**: 使用 `rpx` 实现响应式，750rpx = 屏幕宽度

---

## 提交规范

使用 Conventional Commits 格式:

```
feat: 添加新功能
fix: 修复 bug
docs: 文档更新
style: 代码格式调整
refactor: 代码重构
perf: 性能优化
test: 测试相关
chore: 构建/工具变更
```

示例: `feat: 添加模拟支付页面用于充值测试`
