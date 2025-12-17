// pages/payment/payment.ts
import { uiStore, createStoreBindings } from "../../../../store/index";
import { userStore } from "../../../../store/user";
import { paymentsApi, ordersApi } from "../../../../services/api/index";
import { AuthApi } from "../../../../services/api/auth";
import type { PaymentMethod } from "../../../../services/api/payments";
import {
  calculateRemainingTime,
  formatCountdownText,
} from "../../../../utils/order-countdown";

Page({
  data: {
    orderNo: "",
    orderId: 0, // 订单ID，用于取消订单
    orderAmount: 0,
    // 用于在页面上展示的格式化金额（保留两位小数的字符串）
    orderAmountText: "0.00",
    paymentMethod: "wechat" as PaymentMethod,
    loading: false,
    submitting: false,
    paymentId: 0,
    // 倒计时相关
    countdown: 15 * 60, // 15分钟倒计时（秒）
    countdownText: "15:00", // 倒计时显示文本
    countdownTimer: null as any, // 倒计时定时器
    isCountdownActive: false, // 倒计时是否激活
    // 用户余额
    accountBalance: 0,
    accountBalanceText: "0.00",
    // 订单创建时间（用于计算倒计时）
    orderCreatedAt: "",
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
    this.loadUserBalance();
    // 倒计时将在加载订单信息后启动（需要订单创建时间）
  },

  onUnload() {
    // 页面卸载时清除倒计时
    this.clearCountdown();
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
      // 暂时从页面参数获取金额、订单ID和创建时间
      const rawAmount = this.options.amount;
      const amount = parseFloat(rawAmount || "0");
      const orderId = parseInt(this.options.orderId || "0");
      const createdAt = this.options.createdAt || "";
      
      if (!Number.isNaN(amount) && amount > 0) {
        this.setData({
          orderAmount: amount,
          orderAmountText: amount.toFixed(2),
          orderId: orderId,
          orderCreatedAt: createdAt,
        });

        // 如果有创建时间，启动倒计时
        if (createdAt) {
          this.startCountdown(createdAt);
        } else {
          // 如果没有创建时间，使用固定15分钟倒计时（兼容旧逻辑）
          this.startCountdown();
        }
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
   * 加载用户余额
   */
  loadUserBalance() {
    const user = userStore.user;
    if (user && user.accountBalance !== undefined && user.accountBalance !== null) {
      const balance = typeof user.accountBalance === "string" 
        ? parseFloat(user.accountBalance) 
        : user.accountBalance;
      this.setData({
        accountBalance: balance,
        accountBalanceText: balance.toFixed(2),
      });
    }
  },

  /**
   * 启动倒计时
   * @param createdAt 订单创建时间（可选，如果有则基于此计算，否则使用固定15分钟）
   */
  startCountdown(createdAt?: string) {
    // 清除之前的倒计时
    this.clearCountdown();

    let initialCountdown: number;
    if (createdAt) {
      // 基于订单创建时间计算剩余时间
      initialCountdown = calculateRemainingTime(createdAt);
    } else {
      // 兼容旧逻辑：固定15分钟
      initialCountdown = 15 * 60;
    }

    this.setData({
      countdown: initialCountdown,
      isCountdownActive: true,
    });

    this.updateCountdownText(createdAt);

    // 如果已超时，立即处理
    if (initialCountdown <= 0) {
      this.handleCountdownTimeout();
      return;
    }

    // 每秒更新倒计时
    const timer = setInterval(() => {
      let newCountdown: number;
      if (createdAt) {
        newCountdown = calculateRemainingTime(createdAt);
      } else {
        const { countdown } = this.data;
        newCountdown = Math.max(0, countdown - 1);
      }

      this.setData({
        countdown: newCountdown,
      });
      this.updateCountdownText(createdAt);

      if (newCountdown <= 0) {
        this.clearCountdown();
        this.handleCountdownTimeout();
      }
    }, 1000);

    this.setData({ countdownTimer: timer });
  },

  /**
   * 更新倒计时显示文本
   * @param createdAt 订单创建时间（可选）
   */
  updateCountdownText(createdAt?: string) {
    let countdown: number;
    if (createdAt) {
      countdown = calculateRemainingTime(createdAt);
    } else {
      countdown = this.data.countdown;
    }
    const text = formatCountdownText(countdown);
    this.setData({ countdownText: text });
  },

  /**
   * 清除倒计时
   */
  clearCountdown() {
    if (this.data.countdownTimer) {
      clearInterval(this.data.countdownTimer);
      this.setData({
        countdownTimer: null,
        isCountdownActive: false,
      });
    }
  },

  /**
   * 倒计时超时处理 - 取消订单
   */
  async handleCountdownTimeout() {
    const { orderId, orderNo } = this.data;

    if (!orderId) {
      console.warn("订单ID不存在，无法取消订单");
      return;
    }

    try {
      uiStore.showLoading("订单超时，正在取消...");

      // 调用取消订单接口
      await ordersApi.cancelOrder(orderId, {
        reason: "订单超时未支付",
      });

      uiStore.hideLoading();
      uiStore.showToast("订单已取消", "info");

      // 延迟跳转
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    } catch (error: any) {
      uiStore.hideLoading();
      console.error("取消订单失败:", error);
      uiStore.showToast("取消订单失败", "error");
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

      const { payment, payInfo } = paymentResponse.data as any;
      this.setData({ paymentId: payment.id });

      // 根据支付方式处理支付
      if (this.data.paymentMethod === "wechat") {
        // 微信支付
        if (payInfo) {
          // 已接入微信支付：调起微信支付
          wx.showLoading({
            title: "调起微信支付...",
            mask: true,
          });

          try {
            await this.requestWechatPayment(payInfo);
            wx.hideLoading();
            
            // 清除倒计时
            this.clearCountdown();
            
            wx.showToast({
              title: "支付成功",
              icon: "success",
            });

            // 支付成功后跳转订单详情/列表
            setTimeout(() => {
              this.navigateToOrderDetail();
            }, 1500);
          } catch (err: any) {
            wx.hideLoading();
            wx.showToast({
              title: err?.message || "支付失败",
              icon: "none",
            });
          } finally {
            this.setData({ submitting: false });
          }
        } else {
          // 后端暂未返回微信支付参数，降级为模拟支付（兼容旧逻辑）
          this.mockPayment(payment.id);
        }
      } else if (this.data.paymentMethod === "alipay") {
        // 支付宝支付
        // TODO: 调用支付宝支付API
        // 目前使用模拟支付
        this.mockPayment(payment.id);
      } else if (this.data.paymentMethod === "balance") {
        // 余额支付
        await this.payWithBalance();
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
   * 调起微信支付
   * payInfo 结构需由后端按微信支付文档返回：
   * { timeStamp, nonceStr, package, signType, paySign }
   */
  async requestWechatPayment(payInfo: any): Promise<void> {
    return new Promise((resolve, reject) => {
      wx.requestPayment({
        timeStamp: payInfo.timeStamp,
        nonceStr: payInfo.nonceStr,
        package: payInfo.package,
        signType: payInfo.signType,
        paySign: payInfo.paySign,
        success: () => {
          resolve();
        },
        fail: (error) => {
          if (error.errMsg === "requestPayment:fail cancel") {
            reject(new Error("用户取消支付"));
          } else {
            reject(new Error("支付失败，请重试"));
          }
        },
      });
    });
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
   * 余额支付
   */
  async payWithBalance() {
    const { orderAmount, accountBalance } = this.data;

    // 检查余额是否充足
    if (accountBalance < orderAmount) {
      wx.showModal({
        title: "余额不足",
        content: `当前余额¥${this.data.accountBalanceText}，订单金额¥${this.data.orderAmountText}，请先充值`,
        showCancel: false,
        confirmText: "去充值",
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({
              url: "/subpackages/user/pages/recharge/recharge",
            });
          }
        },
      });
      this.setData({ submitting: false });
      return;
    }

    try {
      uiStore.showLoading("余额支付中...");

      // 创建余额支付记录
      const paymentResponse = await paymentsApi.createPayment({
        orderNo: this.data.orderNo,
        paymentMethod: "balance",
        amount: this.data.orderAmount,
      });

      if (!paymentResponse.success || !paymentResponse.data) {
        throw new Error(paymentResponse.message || "创建支付记录失败");
      }

      const { payment } = paymentResponse.data as any;
      this.setData({ paymentId: payment.id });

      // 余额支付直接成功，调用模拟支付成功接口
      const mockResponse = await paymentsApi.mockPaymentSuccess(payment.id, {
        transactionId: `BALANCE_${Date.now()}`,
      });

      if (mockResponse.success) {
        // 清除倒计时
        this.clearCountdown();

        uiStore.hideLoading();
        uiStore.showToast("支付成功", "success");

        // 刷新用户余额
        const profileRes = await AuthApi.getUserProfile();
        if (profileRes.success && profileRes.data) {
          userStore.setUser(profileRes.data);
        }

        // 支付成功后跳转订单详情/列表
        setTimeout(() => {
          this.navigateToOrderDetail();
        }, 1500);
      } else {
        throw new Error(mockResponse.message || "支付失败");
      }
    } catch (error: any) {
      uiStore.hideLoading();
      wx.showToast({
        title: error.message || "支付失败",
        icon: "none",
      });
    } finally {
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

