// pages/payment-detail/payment-detail.ts
import { uiStore, createStoreBindings } from "../../../../store/index";
import { userStore } from "../../../../store/user";
import { paymentsApi } from "../../../../services/api/index";
import type { MiniProgramPaymentDetail } from "../../../../services/api/payments";

Page({
  data: {
    paymentId: 0,
    payment: null as MiniProgramPaymentDetail | null,
    loading: false,
  },

  onLoad(options: any) {
    // 绑定 ui store
    (this as any).uiStoreBindings = createStoreBindings(this, {
      store: uiStore,
      fields: ["loading"],
      actions: [],
    });

    // 设置当前页面
    uiStore.setCurrentPage("/subpackages/order/pages/payment-detail/payment-detail");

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

    // 获取支付记录ID
    const paymentId = parseInt(options.id, 10);
    if (!paymentId) {
      wx.showToast({
        title: "支付记录不存在",
        icon: "none",
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
      return;
    }

    this.setData({ paymentId });
    this.loadPaymentDetail();
  },

  onShow() {
    // 页面显示时刷新支付详情
    if (this.data.paymentId) {
      this.loadPaymentDetail();
    }
  },

  /**
   * 加载支付详情
   */
  async loadPaymentDetail() {
    try {
      this.setData({ loading: true });

      const response = await paymentsApi.getPaymentDetail(this.data.paymentId);

      if (response.success && response.data) {
        this.setData({
          payment: response.data,
          loading: false,
        });
      } else {
        wx.showToast({
          title: response.message || "获取支付详情失败",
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
   * 查看关联订单
   */
  onViewOrder() {
    if (!this.data.payment?.orderNo) {
      wx.showToast({
        title: "订单号不存在",
        icon: "none",
      });
      return;
    }

    // TODO: 根据订单号查找订单ID，然后跳转
    // 暂时跳转到订单列表，用户可以搜索订单号
    wx.navigateTo({
      url: `/subpackages/order/pages/order-list/order-list?search=${this.data.payment.orderNo}`,
    });
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.loadPaymentDetail().finally(() => {
      wx.stopPullDownRefresh();
    });
  },
});

