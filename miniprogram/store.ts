// store.ts - 备用导出文件，解决微信小程序模块解析问题
export { userStore } from "./store/user";
export { uiStore } from "./store/ui";
export { appStore } from "./store/app";
export { storeBindingsBehavior, createStoreBindings } from "mobx-miniprogram-bindings";

// 导出Store类型定义
export type { StoreType } from "./store/types";
