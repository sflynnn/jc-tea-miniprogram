import { observable, action } from "mobx-miniprogram";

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
    onConfirm: null as (() => void) | null,
    onCancel: null as (() => void) | null,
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
    console.log("[UIStore] showLoading:", text);
    this.loading = true;
    this.loadingText = text;
    console.log("[UIStore] loading state:", this.loading, this.loadingText);
  }),

  hideLoading: action(function (this: any) {
    console.log("[UIStore] hideLoading");
    this.loading = false;
    this.loadingText = "加载中...";
    console.log("[UIStore] loading state:", this.loading);
  }),

  // Toast消息管理
  showToast: action(function (
    this: any,
    message: string,
    type: "success" | "error" | "warning" | "info" = "success",
    duration: number = 2000
  ) {
    this.toast = { visible: true, message, type, duration };

    const iconMap = {
      success: "success",
      error: "error",
      warning: "none",
      info: "none",
    };

    wx.showToast({
      title: message,
      icon: iconMap[type] as any,
      duration,
      mask: true,
    });

    // 自动隐藏
    setTimeout(() => {
      this.hideToast();
    }, duration);
  }),

  hideToast: action(function (this: any) {
    this.toast = { visible: false, message: "", type: "success", duration: 2000 };
    wx.hideToast();
  }),

  // 模态框管理
  showModal: action(function (
    this: any,
    options: {
      title?: string;
      content: string;
      showCancel?: boolean;
      confirmText?: string;
      cancelText?: string;
      onConfirm?: () => void;
      onCancel?: () => void;
    }
  ) {
    this.modal = {
      visible: true,
      title: options.title || "提示",
      content: options.content,
      showCancel: options.showCancel !== false,
      confirmText: options.confirmText || "确定",
      cancelText: options.cancelText || "取消",
      onConfirm: options.onConfirm || null,
      onCancel: options.onCancel || null,
    };

    wx.showModal({
      title: this.modal.title,
      content: this.modal.content,
      showCancel: this.modal.showCancel,
      confirmText: this.modal.confirmText,
      cancelText: this.modal.cancelText,
      success: (res) => {
        if (res.confirm && this.modal.onConfirm) {
          this.modal.onConfirm();
        } else if (res.cancel && this.modal.onCancel) {
          this.modal.onCancel();
        }
        this.hideModal();
      },
    });
  }),

  hideModal: action(function (this: any) {
    this.modal = {
      visible: false,
      title: "",
      content: "",
      showCancel: true,
      confirmText: "确定",
      cancelText: "取消",
      onConfirm: null,
      onCancel: null,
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
