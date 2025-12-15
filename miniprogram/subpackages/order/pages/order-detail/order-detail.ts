// pages/order-detail/order-detail.ts
import { uiStore, createStoreBindings } from "../../../../store/index";
import { userStore } from "../../../../store/user";
import { ordersApi } from "../../../../services/api/index";
import type { MiniProgramOrderDetail, OrderStatus } from "../../../../services/api/orders";

Page({
  data: {
    orderId: 0,
    order: null as MiniProgramOrderDetail | null,
    loading: false,
    showCancelDialog: false,
    cancelReason: "",
  },

  onLoad(options: any) {
    // 绑定 ui store
    (this as any).uiStoreBindings = createStoreBindings(this, {
      store: uiStore,
      fields: ["loading"],
      actions: [],
    });

    // 设置当前页面
    uiStore.setCurrentPage("/subpackages/order/pages/order-detail/order-detail");

    // 检查登录状态
    if (!userStore.isLoggedIn) {
      wx.showToast({
        title: "请先登录",
        icon: "none",
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
      return;
    }

    // 获取订单ID
    const orderId = parseInt(options.id, 10);
    if (!orderId) {
      wx.showToast({
        title: "订单不存在",
        icon: "none",
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
      return;
    }

    this.setData({ orderId });
    this.loadOrderDetail();
  },

  onShow() {
    // 页面显示时刷新订单详情
    if (this.data.orderId) {
      this.loadOrderDetail();
    }
  },

  /**
   * 加载订单详情
   */
  async loadOrderDetail() {
    try {
      this.setData({ loading: true });

      const response = await ordersApi.getOrderDetail(this.data.orderId);

      if (response.success && response.data) {
        this.setData({
          order: response.data,
          loading: false,
        });
      } else {
        wx.showToast({
          title: response.message || "获取订单详情失败",
          icon: "none",
        });
        this.setData({ loading: false });
      }
    } catch (error: any) {
      wx.showToast({
        title: error.message || "网络错误，请稍后重试",
        icon: "none",
      });
      this.setData({ loading: false });
    }
  },

  /**
   * 取消订单
   */
  onCancelOrder() {
    this.setData({ showCancelDialog: true });
  },

  /**
   * 确认取消订单
   */
  async onConfirmCancel() {
    if (!this.data.order) return;

    try {
      const response = await ordersApi.cancelOrder(this.data.orderId, {
        reason: this.data.cancelReason || undefined,
      });

      if (response.success) {
        wx.showToast({
          title: "订单已取消",
          icon: "success",
        });
        this.setData({ showCancelDialog: false, cancelReason: "" });
        // 刷新订单详情
        this.loadOrderDetail();
      } else {
        wx.showToast({
          title: response.message || "取消订单失败",
          icon: "none",
        });
      }
    } catch (error: any) {
      wx.showToast({
        title: error.message || "取消订单失败",
        icon: "none",
      });
    }
  },

  /**
   * 关闭取消对话框
   */
  onCloseCancelDialog() {
    this.setData({ showCancelDialog: false, cancelReason: "" });
  },

  /**
   * 输入取消原因
   */
  onCancelReasonInput(e: any) {
    this.setData({ cancelReason: e.detail.value });
  },

  /**
   * 去支付
   */
  onGoToPayment() {
    if (!this.data.order) return;
    wx.navigateTo({
      url: `/subpackages/order/pages/payment/payment?orderNo=${this.data.order.orderNo}`,
    });
  },

  /**
   * 再次购买
   */
  onBuyAgain() {
    // TODO: 实现再次购买逻辑，可能需要添加到购物车或直接跳转到确认订单页
    wx.showToast({
      title: "功能开发中",
      icon: "none",
    });
  },

  /**
   * 确认收货
   */
  onConfirmReceive() {
    // TODO: 如果后端有确认收货接口，在这里调用
    wx.showToast({
      title: "功能开发中",
      icon: "none",
    });
  },

  /**
   * 查看物流
   */
  onViewLogistics() {
    if (!this.data.order?.trackingNo) {
      wx.showToast({
        title: "暂无物流信息",
        icon: "none",
      });
      return;
    }
    // TODO: 实现查看物流逻辑
    wx.showToast({
      title: "功能开发中",
      icon: "none",
    });
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.loadOrderDetail().finally(() => {
      wx.stopPullDownRefresh();
    });
  },
});

