# 状态管理（mobx-miniprogram）

本项目使用 `mobx-miniprogram` + `mobx-miniprogram-bindings` 实现状态管理。

## 安装

已在项目中安装：

- mobx-miniprogram
- mobx-miniprogram-bindings

## 目录

- `store/user.ts` 用户相关状态
- `store/ui.ts` UI 相关状态
- `store/index.ts` 对外导出与绑定工具

## 定义 Store 示例

```ts
// store/user.ts
import { observable, action } from "mobx-miniprogram";

export const userStore = observable({
  user: null as null | { id: string; name: string; avatar?: string },
  isLoggedIn: false,

  setUser: action(function (
    this: any,
    payload: { id: string; name: string; avatar?: string }
  ) {
    this.user = payload;
    this.isLoggedIn = true;
  }),

  clearUser: action(function (this: any) {
    this.user = null;
    this.isLoggedIn = false;
  }),
});
```

## 在页面使用（createStoreBindings）

```ts
// pages/userProfile/userProfile.ts
import { createStoreBindings } from "mobx-miniprogram-bindings";
import { userStore } from "../../store";

Page({
  data: {
    // 会被 bindings 注入
  },
  onLoad() {
    this.storeBindings = createStoreBindings(this, {
      store: userStore,
      fields: {
        user: "user",
        isLoggedIn: "isLoggedIn",
      },
      actions: {
        setUser: "setUser",
        clearUser: "clearUser",
      },
    });
  },
  onUnload() {
    this.storeBindings.destroyStoreBindings();
  },
});
```

## 在组件使用（Behavior）

```ts
// components/user-card/user-card.ts
import { storeBindingsBehavior } from "mobx-miniprogram-bindings";
import { userStore } from "../../store";

Component({
  behaviors: [storeBindingsBehavior],
  storeBindings: {
    store: userStore,
    fields: ["user", "isLoggedIn"],
    actions: ["clearUser"],
  },
});
```

## 小贴士

- 使用 `action` 包裹会修改状态的方法，保证可追踪
- 页面需在 `onUnload` 时调用 `destroyStoreBindings` 解绑
- 如需持久化，可自行在 `App.onShow/onHide` 或 Store 的 action 中读写 `wx.setStorageSync`
