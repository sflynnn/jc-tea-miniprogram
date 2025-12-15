// pages/payment/payment.ts
import { uiStore, createStoreBindings } from "../../../../store/index";
import { userStore } from "../../../../store/user";
import { paymentsApi, ordersApi } from "../../../../services/api/index";
import type { PaymentMethod } from "../../../../services/api/payments";

Page({
  data: {
    orderNo: "",
    orderAmount: 0,
    // 用于在页面上展示的格式化金额（保留两位小数的字符串）
    orderAmountText: "0.00",
    paymentMethod: "wechat" as PaymentMethod,
    loading: false,
    submitting: false,
    paymentId: 0,
  },

  options: {} as any,

  onLoad(options: any) {
    this.options = options;
    // 绑定 ui store
    (this as any).uiStoreBindings = createStoreBindings(this, {
      store: uiStore,
      fields: ["loading"],
      actions: [],
    });

    // 设置当前页面
    uiStore.setCurrentPage("/subpackages/order/pages/payment/payment");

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

    // 获取订单号
    const orderNo = options.orderNo;
    if (!orderNo) {
      wx.showToast({
        title: "订单号不能为空",
        icon: "none",
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
      return;
    }

    this.setData({ orderNo });
    this.loadOrderInfo();
  },

  /**
   * 加载订单信息
   */
  async loadOrderInfo() {
    try {
      this.setData({ loading: true });

      // 根据订单号查找订单（需要先通过订单列表或详情接口获取）
      // 这里假设有根据订单号获取订单的接口，如果没有则需要从上一页传入订单金额
      // TODO: 实现根据订单号获取订单信息
      // 暂时从页面参数获取金额
      const rawAmount = this.options.amount;
      const amount = parseFloat(rawAmount || "0");
      if (!Number.isNaN(amount) && amount > 0) {
        this.setData({
          orderAmount: amount,
          orderAmountText: amount.toFixed(2),
        });
      } else {
        // 如果没有传入金额，尝试根据订单号查询订单详情
        // 注意：需要先通过订单列表接口查找订单ID
        wx.showToast({
          title: "订单信息不完整",
          icon: "none",
        });
      }
    } catch (error: any) {
      wx.showToast({
        title: error.message || "加载订单信息失败",
        icon: "none",
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  /**
   * 选择支付方式
   */
  onPaymentMethodChange(e: any) {
    const value = e.detail.value as PaymentMethod;
    this.setData({ paymentMethod: value });
  },

  /**
   * 创建支付记录并支付
   */
  async onPay() {
    if (this.data.submitting) {
      return;
    }

    if (!this.data.orderNo || this.data.orderAmount <= 0) {
      wx.showToast({
        title: "订单信息不完整",
        icon: "none",
      });
      return;
    }

    try {
      this.setData({ submitting: true });

      // 创建支付记录
      const paymentResponse = await paymentsApi.createPayment({
        orderNo: this.data.orderNo,
        paymentMethod: this.data.paymentMethod,
        amount: this.data.orderAmount,
      });

      if (!paymentResponse.success || !paymentResponse.data) {
        throw new Error(paymentResponse.message || "创建支付记录失败");
      }

      const { payment } = paymentResponse.data;
      this.setData({ paymentId: payment.id });

      // 根据支付方式处理支付
      if (this.data.paymentMethod === "wechat") {
        // 微信支付
        // TODO: 调用微信支付API
        // 目前使用模拟支付
        this.mockPayment(payment.id);
      } else if (this.data.paymentMethod === "alipay") {
        // 支付宝支付
        // TODO: 调用支付宝支付API
        // 目前使用模拟支付
        this.mockPayment(payment.id);
      } else if (this.data.paymentMethod === "cash") {
        // 现金支付（可能需要特殊处理）
        wx.showModal({
          title: "提示",
          content: "现金支付需要线下完成，请联系客服",
          showCancel: false,
          success: () => {
            // 跳转到订单详情
            this.navigateToOrderDetail();
          },
        });
        return;
      }
    } catch (error: any) {
      wx.showToast({
        title: error.message || "支付失败",
        icon: "none",
      });
      this.setData({ submitting: false });
    }
  },

  /**
   * 模拟支付（测试用）
   */
  async mockPayment(paymentId: number) {
    try {
      // 模拟支付成功
      const response = await paymentsApi.mockPaymentSuccess(paymentId, {
        transactionId: `MOCK_${Date.now()}`,
      });

      if (response.success) {
        wx.showToast({
          title: "支付成功",
          icon: "success",
        });

        // 跳转到订单详情
        setTimeout(() => {
          this.navigateToOrderDetail();
        }, 1500);
      } else {
        throw new Error(response.message || "支付失败");
      }
    } catch (error: any) {
      wx.showToast({
        title: error.message || "支付失败",
        icon: "none",
      });
      this.setData({ submitting: false });
    }
  },

  /**
   * 跳转到订单详情
   */
  navigateToOrderDetail() {
    // 需要先根据订单号获取订单ID
    // TODO: 优化：从支付响应中获取订单ID
    // 暂时跳转到订单列表
    wx.redirectTo({
      url: "/subpackages/order/pages/order-list/order-list",
    });
  },
});

