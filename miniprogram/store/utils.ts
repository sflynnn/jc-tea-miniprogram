/**
 * Store工具函数
 */

import { userStore, uiStore, appStore } from "./index";
import type { PageStoreBindings } from "./types";

// 创建页面Store绑定的辅助函数
export function createPageStoreBindings(
  page: any,
  config: {
    user?: string[] | { [key: string]: string };
    ui?: string[] | { [key: string]: string };
    app?: string[] | { [key: string]: string };
    actions?: {
      user?: string[] | { [key: string]: string };
      ui?: string[] | { [key: string]: string };
      app?: string[] | { [key: string]: string };
    };
  }
): PageStoreBindings {
  const { createStoreBindings } = require("mobx-miniprogram-bindings");
  
  const bindings: any[] = [];

  // 用户Store绑定
  if (config.user) {
    const userBinding = createStoreBindings(page, {
      store: userStore,
      fields: config.user,
      actions: config.actions?.user || {},
    });
    bindings.push(userBinding);
  }

  // UI Store绑定
  if (config.ui) {
    const uiBinding = createStoreBindings(page, {
      store: uiStore,
      fields: config.ui,
      actions: config.actions?.ui || {},
    });
    bindings.push(uiBinding);
  }

  // 应用Store绑定
  if (config.app) {
    const appBinding = createStoreBindings(page, {
      store: appStore,
      fields: config.app,
      actions: config.actions?.app || {},
    });
    bindings.push(appBinding);
  }

  return {
    storeBindings: {
      destroy() {
        bindings.forEach(binding => {
          if (binding && binding.destroyStoreBindings) {
            binding.destroyStoreBindings();
          }
        });
      },
    },
  };
}

// 创建组件Store绑定的辅助函数
export function createComponentStoreBindings(config: {
  user?: string[] | { [key: string]: string };
  ui?: string[] | { [key: string]: string };
  app?: string[] | { [key: string]: string };
  actions?: {
    user?: string[] | { [key: string]: string };
    ui?: string[] | { [key: string]: string };
    app?: string[] | { [key: string]: string };
  };
}) {
  const { storeBindingsBehavior } = require("mobx-miniprogram-bindings");
  
  const behaviors = [storeBindingsBehavior];
  const storeBindings: any = {};

  // 用户Store绑定
  if (config.user) {
    storeBindings.user = {
      store: userStore,
      fields: config.user,
      actions: config.actions?.user || {},
    };
  }

  // UI Store绑定
  if (config.ui) {
    storeBindings.ui = {
      store: uiStore,
      fields: config.ui,
      actions: config.actions?.ui || {},
    };
  }

  // 应用Store绑定
  if (config.app) {
    storeBindings.app = {
      store: appStore,
      fields: config.app,
      actions: config.actions?.app || {},
    };
  }

  return {
    behaviors,
    storeBindings,
  };
}

// Store状态重置工具
export function resetAllStores() {
  userStore.clearUser();
  uiStore.resetPageStatus();
  uiStore.hideLoading();
  uiStore.hideToast();
  uiStore.hideModal();
}

// 获取所有Store的状态快照
export function getStoreSnapshot() {
  return {
    user: {
      user: userStore.user,
      isLoggedIn: userStore.isLoggedIn,
      hasToken: !!(userStore.accessToken && userStore.refreshToken),
    },
    ui: {
      loading: uiStore.loading,
      networkConnected: uiStore.networkStatus.isConnected,
      currentPage: uiStore.pageStatus.currentPage,
    },
    app: {
      version: appStore.appInfo.version,
      environment: appStore.appInfo.environment,
      theme: appStore.config.theme,
      language: appStore.config.language,
      launchCount: appStore.status.launchCount,
      isBackground: appStore.status.isBackground,
    },
  };
}

// Store调试工具
export function debugStore() {
  if (!appStore.config.enableDebug) {
    console.warn('Debug mode is disabled');
    return;
  }

  const snapshot = getStoreSnapshot();
  console.group('🏪 Store Debug Info');
  console.log('📊 Store Snapshot:', snapshot);
  console.log('👤 User Store:', userStore);
  console.log('🎨 UI Store:', uiStore);
  console.log('⚙️ App Store:', appStore);
  console.groupEnd();
}

// Store性能监控
export function monitorStorePerformance() {
  if (!appStore.config.enableDebug) {
    return;
  }

  const originalAction = require("mobx-miniprogram").action;
  
  // 包装action以添加性能监控
  const wrappedAction = (fn: Function) => {
    return originalAction(function(this: any, ...args: any[]) {
      const start = Date.now();
      const result = fn.apply(this, args);
      const end = Date.now();
      
      console.log(`🚀 Action ${fn.name} took ${(end - start)}ms`);
      
      return result;
    });
  };

  // 替换原始action
  require("mobx-miniprogram").action = wrappedAction;
}

// Store数据验证工具
export function validateStoreData() {
  const errors: string[] = [];

  // 验证用户数据
  if (userStore.isLoggedIn) {
    if (!userStore.user) {
      errors.push('User is logged in but user data is null');
    }
    if (!userStore.accessToken) {
      errors.push('User is logged in but access token is missing');
    }
  }

  // 验证UI状态
  if (uiStore.toast.visible && !uiStore.toast.message) {
    errors.push('Toast is visible but message is empty');
  }

  if (uiStore.modal.visible && !uiStore.modal.content) {
    errors.push('Modal is visible but content is empty');
  }

  // 验证应用配置
  if (!appStore.appInfo.version) {
    errors.push('App version is missing');
  }

  if (errors.length > 0) {
    console.warn('⚠️ Store validation errors:', errors);
    return false;
  }

  console.log('✅ Store data validation passed');
  return true;
}

// Store数据清理工具
export function cleanupStoreData() {
  // 清理过期的缓存数据
  const expireTime = appStore.config.cacheExpireTime;
  const now = Date.now();

  // 检查用户登录是否过期
  if (userStore.isLoggedIn && userStore.user) {
    const lastLoginTime = new Date(userStore.user.lastLoginTime).getTime();
    if (now - lastLoginTime > expireTime) {
      console.log('🧹 Clearing expired user session');
      userStore.clearUser();
    }
  }

  // 清理UI状态
  if (uiStore.toast.visible) {
    setTimeout(() => {
      uiStore.hideToast();
    }, uiStore.toast.duration);
  }

  console.log('🧹 Store cleanup completed');
}

// 导出所有工具函数
export const StoreUtils = {
  createPageStoreBindings,
  createComponentStoreBindings,
  resetAllStores,
  getStoreSnapshot,
  debugStore,
  monitorStorePerformance,
  validateStoreData,
  cleanupStoreData,
};
