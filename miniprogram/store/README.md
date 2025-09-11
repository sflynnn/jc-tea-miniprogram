# 状态管理（mobx-miniprogram）

本项目使用 `mobx-miniprogram` + `mobx-miniprogram-bindings` 实现状态管理。

## 安装

已在项目中安装：

- mobx-miniprogram
- mobx-miniprogram-bindings

## 目录结构

- `store/user.ts` - 用户相关状态（用户信息、登录状态、认证token等）
- `store/ui.ts` - UI相关状态（加载、Toast、Modal、网络状态等）
- `store/app.ts` - 应用全局状态（系统信息、配置、权限等）
- `store/types.ts` - TypeScript类型定义
- `store/utils.ts` - Store工具函数
- `store/index.ts` - 对外导出

## 功能特性

### ✅ 数据持久化
- 用户信息和认证token自动保存到本地存储
- 应用启动时自动恢复状态
- 支持数据过期清理

### ✅ 完整的UI状态管理
- 统一的Loading、Toast、Modal管理
- 网络状态监控
- 页面状态追踪

### ✅ 应用级状态管理
- 系统信息获取
- 应用配置管理
- 权限状态管理

### ✅ TypeScript支持
- 完整的类型定义
- 类型安全的Store操作

### ✅ 工具函数
- 简化的Store绑定
- 调试和监控工具
- 数据验证和清理

## 快速开始

### 1. 在页面中使用Store（推荐方式）

```ts
// pages/example/example.ts
import { StoreUtils } from "../../store/utils";
import { uiStore } from "../../store";

Page({
  data: {},
  
  onLoad() {
    // 使用工具函数简化Store绑定
    (this as any).storeBindings = StoreUtils.createPageStoreBindings(this, {
      user: ["user", "isLoggedIn"],
      ui: ["loading", "networkStatus"],
      app: ["systemInfo", "config"],
      actions: {
        user: ["setUser", "clearUser"],
        ui: ["showToast", "showLoading", "hideLoading"],
      },
    });

    // 设置当前页面
    uiStore.setCurrentPage('/pages/example/example');
  },

  onUnload() {
    (this as any).storeBindings.storeBindings.destroy();
  },

  // 使用Store中的方法
  handleLogin() {
    (this as any).showLoading("登录中...");
    // 登录逻辑...
  },
});
```

### 2. 在组件中使用Store

```ts
// components/user-card/user-card.ts
import { StoreUtils } from "../../store/utils";

Component({
  ...StoreUtils.createComponentStoreBindings({
    user: ["user", "isLoggedIn"],
    ui: ["loading"],
    actions: {
      user: ["clearUser"],
      ui: ["showToast"],
    },
  }),

  methods: {
    handleLogout() {
      (this as any).clearUser();
      (this as any).showToast("已退出登录", "info");
    },
  },
});
```

### 3. 直接使用Store

```ts
import { userStore, uiStore, appStore } from "../../store";

// 显示Toast
uiStore.showToast("操作成功", "success");

// 显示Modal
uiStore.showModal({
  title: "确认",
  content: "确定要执行此操作吗？",
  onConfirm: () => {
    console.log("用户确认");
  },
});

// 检查登录状态
if (userStore.checkAuthStatus()) {
  console.log("用户已登录");
}

// 获取系统信息
const systemInfo = appStore.systemInfo;
```

## Store功能详解

### UserStore - 用户状态管理

```ts
// 设置用户信息
userStore.setUser(userData);

// 设置认证token
userStore.setAuth({ accessToken, refreshToken });

// 更新用户信息（部分字段）
userStore.updateUser({ nickname: "新昵称" });

// 清除用户信息
userStore.clearUser();

// 检查认证状态
const isValid = userStore.checkAuthStatus();
```

### UIStore - UI状态管理

```ts
// 显示加载
uiStore.showLoading("加载中...");
uiStore.hideLoading();

// 显示Toast
uiStore.showToast("消息内容", "success", 2000);

// 显示Modal
uiStore.showModal({
  title: "提示",
  content: "内容",
  onConfirm: () => {},
  onCancel: () => {},
});

// 更新网络状态
uiStore.updateNetworkStatus(true, "wifi");

// 页面状态管理
uiStore.setCurrentPage("/pages/index/index");
uiStore.setRefreshing(true);
uiStore.setHasMore(false);
```

### AppStore - 应用状态管理

```ts
// 初始化系统信息
appStore.initSystemInfo();

// 更新配置
appStore.updateConfig({ theme: "dark" });

// 设置主题
appStore.setTheme("dark");

// 权限管理
const hasLocation = await appStore.checkPermission("location");
const granted = await appStore.requestPermission("camera");

// 应用生命周期
appStore.onAppLaunch();
appStore.onAppBackground();
appStore.onAppForeground();
```

## 工具函数

```ts
import { StoreUtils } from "../../store/utils";

// 获取状态快照
const snapshot = StoreUtils.getStoreSnapshot();

// 调试Store
StoreUtils.debugStore();

// 验证Store数据
const isValid = StoreUtils.validateStoreData();

// 清理Store数据
StoreUtils.cleanupStoreData();

// 重置所有Store
StoreUtils.resetAllStores();
```

## 最佳实践

1. **页面Store绑定**: 使用 `StoreUtils.createPageStoreBindings` 简化绑定
2. **组件Store绑定**: 使用 `StoreUtils.createComponentStoreBindings` 
3. **错误处理**: 统一使用 `uiStore.showToast` 显示错误信息
4. **加载状态**: 使用 `uiStore.showLoading/hideLoading` 管理加载状态
5. **网络检查**: 在网络请求前检查 `uiStore.networkStatus.isConnected`
6. **数据持久化**: 用户数据和token会自动持久化，无需手动处理
7. **类型安全**: 导入并使用 `types.ts` 中的类型定义

## 注意事项

- 页面必须在 `onUnload` 时销毁Store绑定
- 组件使用Behavior方式绑定，无需手动销毁
- Store数据会自动持久化，重启应用后会恢复
- 开启调试模式可以看到详细的Store操作日志
