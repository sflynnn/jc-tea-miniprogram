import { observable, action } from "mobx-miniprogram";

// 内部用于保存当前 modal 的 resolve 函数
let _currentModalResolve: ((res: { confirm: boolean }) => void) | null = null;

export const uiStore = observable({
  // 全局加载状态
  loading: false,
  loadingText: "加载中...",

  // Toast消息
  toast: {
    visible: false,
    message: "",
    type: "success" as "success" | "error" | "warning" | "info",
    duration: 2000,
  },

  // 模态框状态
  modal: {
    visible: false,
    title: "",
    content: "",
    showCancel: true,
    confirmText: "确定",
    cancelText: "取消",
    confirmColor: "",
  },

  // 网络状态
  networkStatus: {
    isConnected: true,
    networkType: "unknown" as string,
  },

  // 页面状态
  pageStatus: {
    currentPage: "",
    isRefreshing: false,
    hasMore: true,
  },

  // 加载状态管理（使用自定义 loading 组件）
  showLoading: action(function (this: any, text: string = "加载中...") {
    this.loading = true;
    this.loadingText = text;
  }),

  hideLoading: action(function (this: any) {
    this.loading = false;
    this.loadingText = "加载中...";
  }),

  // Toast消息管理（使用tdesign的t-toast组件）
  showToast: action(function (
    this: any,
    message: string,
    type: "success" | "error" | "warning" | "info" = "success",
    duration: number = 2000
  ) {
    // 根据消息长度自动调整显示时长，确保长消息有足够时间显示
    const autoDuration = message.length > 30 ? 4000 : message.length > 15 ? 3000 : duration;

    this.toast = { visible: true, message, type, duration: autoDuration };

    // 自动隐藏
    setTimeout(() => {
      this.hideToast();
    }, autoDuration);
  }),

  hideToast: action(function (this: any) {
    this.toast = { visible: false, message: "", type: "success", duration: 2000 };
  }),

  // 模态框管理：将 modal 状态暴露给 UI 组件，并返回 Promise 供调用方 await
  showModal: action(function (
    this: any,
    options: {
      title?: string;
      content?: string;
      showCancel?: boolean;
      confirmText?: string;
      cancelText?: string;
      confirmColor?: string;
    }
  ) {
    return new Promise<{ confirm: boolean }>((resolve) => {
      _currentModalResolve = resolve;
    this.modal = {
      visible: true,
      title: options.title || "提示",
        content: options.content || "",
      showCancel: options.showCancel !== false,
      confirmText: options.confirmText || "确定",
      cancelText: options.cancelText || "取消",
        confirmColor: options.confirmColor || "",
    };
    });
  }),

  // 由全局 Modal 组件或调用方触发：确认
  confirmModal: action(function (this: any) {
    try {
      if (_currentModalResolve) {
        _currentModalResolve({ confirm: true });
      }
    } finally {
      _currentModalResolve = null;
      this.hideModal();
    }
  }),

  // 由全局 Modal 组件或调用方触发：取消
  cancelModal: action(function (this: any) {
    try {
      if (_currentModalResolve) {
        _currentModalResolve({ confirm: false });
      }
    } finally {
      _currentModalResolve = null;
      this.hideModal();
    }
  }),

  hideModal: action(function (this: any) {
    // 如果有未决的 promise，默认视为取消
    if (_currentModalResolve) {
      try {
        _currentModalResolve({ confirm: false });
      } finally {
        _currentModalResolve = null;
      }
    }

    this.modal = {
      visible: false,
      title: "",
      content: "",
      showCancel: true,
      confirmText: "确定",
      cancelText: "取消",
      confirmColor: "",
    };
  }),

  // 网络状态管理
  updateNetworkStatus: action(function (this: any, isConnected: boolean, networkType?: string) {
    this.networkStatus.isConnected = isConnected;
    if (networkType) {
      this.networkStatus.networkType = networkType;
    }

    if (!isConnected) {
      this.showToast("网络连接已断开", "warning", 3000);
    }
  }),

  // 页面状态管理
  setCurrentPage: action(function (this: any, pagePath: string) {
    this.pageStatus.currentPage = pagePath;
  }),

  setRefreshing: action(function (this: any, isRefreshing: boolean) {
    this.pageStatus.isRefreshing = isRefreshing;
  }),

  setHasMore: action(function (this: any, hasMore: boolean) {
    this.pageStatus.hasMore = hasMore;
  }),

  // 重置页面状态
  resetPageStatus: action(function (this: any) {
    this.pageStatus = {
      currentPage: "",
      isRefreshing: false,
      hasMore: true,
    };
  }),
});

