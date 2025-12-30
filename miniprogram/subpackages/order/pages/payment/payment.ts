// pages/payment/payment.ts
import { uiStore, createStoreBindings, appStore } from "../../../../store/index";
import { userStore } from "../../../../store/user";
import { paymentsApi, ordersApi } from "../../../../services/api/index";
import { AuthApi } from "../../../../services/api/auth";
import type { PaymentMethod } from "../../../../services/api/payments";
import { calculateRemainingTime, formatCountdownText } from "../../../../utils/order-countdown";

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
    countdown: 0, // 剩余倒计时（秒），由 timeoutAt 计算
    countdownText: "00:00", // 倒计时显示文本
    countdownTimer: null as any, // 倒计时定时器
    isCountdownActive: false, // 倒计时是否激活
    // 用户余额
    accountBalance: 0,
    accountBalanceText: "0.00",
    // 订单超时时间（用于计算倒计时）
    orderTimeoutAt: "",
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
      uiStore.showToast("请先登录", "info");
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
      return;
    }

    // 获取订单号
    const orderNo = options.orderNo;
    if (!orderNo) {
      uiStore.showToast("订单号不能为空", "info");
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

  onHide() {
    // 页面隐藏时清除倒计时，避免在后台页面继续自动取消订单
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
      // 暂时从页面参数获取金额、订单ID和超时时间
      const rawAmount = this.options.amount;
      const amount = parseFloat(rawAmount || "0");
      const orderId = parseInt(this.options.orderId || "0");
      // timeoutAt 通过 URL 传递时会被编码，这里需要先解码
      const timeoutAt = this.options.timeoutAt ? decodeURIComponent(this.options.timeoutAt) : "";

      if (!Number.isNaN(amount) && amount > 0) {
        this.setData({
          orderAmount: amount,
          orderAmountText: amount.toFixed(2),
          orderId: orderId,
          orderTimeoutAt: timeoutAt,
        });

        // 如果有超时时间，启动倒计时
        if (timeoutAt) {
          this.startCountdown(timeoutAt);
        } else {
          // 如果没有超时时间，不启动倒计时（由后端控制超时与否）
          this.clearCountdown();
        }
      } else {
        // 如果没有传入金额，尝试根据订单号查询订单详情
        // 注意：需要先通过订单列表接口查找订单ID
        uiStore.showToast("订单信息不完整", "info");
      }
    } catch (error: any) {
      uiStore.showToast(error.message || "加载订单信息失败", "error");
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
      const balance =
        typeof user.accountBalance === "string"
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
   * @param timeoutAt 订单超时时间（可选）
   */
  startCountdown(timeoutAt?: string) {
    // 清除之前的倒计时
    this.clearCountdown();

    let initialCountdown: number;
    // 基于后端返回的 timeoutAt 计算剩余时间
    initialCountdown = calculateRemainingTime(timeoutAt);

    this.setData({
      countdown: initialCountdown,
      isCountdownActive: true,
    });

    this.updateCountdownText(timeoutAt);

    // 如果已超时，立即处理
    if (initialCountdown <= 0) {
      this.handleCountdownTimeout();
      return;
    }

    // 每秒更新倒计时
    const timer = setInterval(() => {
      let newCountdown: number;
      newCountdown = calculateRemainingTime(timeoutAt);

      this.setData({
        countdown: newCountdown,
      });
      this.updateCountdownText(timeoutAt);

      if (newCountdown <= 0) {
        this.clearCountdown();
        this.handleCountdownTimeout();
      }
    }, 1000);

    this.setData({ countdownTimer: timer });
  },

  /**
   * 更新倒计时显示文本
   * @param timeoutAt 订单超时时间（可选）
   */
  updateCountdownText(timeoutAt?: string) {
    let countdown: number;
    countdown = calculateRemainingTime(timeoutAt);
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
    const { orderId } = this.data;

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
      uiStore.showToast("订单信息不完整", "info");
      return;
    }

    try {
      this.setData({ submitting: true });

      // 优先使用后端订单详情返回的 totalAmount，避免前端浮点计算误差
      let amountToPay: number = this.data.orderAmount;
      try {
        if (this.data.orderId) {
          const orderDetailRes = await ordersApi.getOrderDetail(this.data.orderId);
          if (orderDetailRes.success && orderDetailRes.data) {
            const totalAmountStr = orderDetailRes.data.totalAmount;
            const parsed = parseFloat(String(totalAmountStr || this.data.orderAmount));
            amountToPay = Number(parsed.toFixed(2));
          }
        }
      } catch (orderErr) {
        console.warn("获取订单详情以确定支付金额失败，使用页面金额作为回退：", orderErr);
      }

      // 创建支付记录，使用后端返回的精确 totalAmount
      const paymentResponse = await paymentsApi.createPayment({
        orderNo: this.data.orderNo,
        paymentMethod: this.data.paymentMethod,
        amount: amountToPay,
      });

      if (!paymentResponse.success || !paymentResponse.data) {
        throw new Error(paymentResponse.message || "创建支付记录失败");
      }

      const respData = paymentResponse.data as any;
      const payment = respData.payment;
      const payInfo = respData.payInfo || respData.wechatParams || payment?.wechatParams;
      this.setData({ paymentId: payment.id });

      // 根据支付方式处理支付
      if (this.data.paymentMethod === "wechat") {
        // 微信支付
        if (payInfo) {
          // 检查是否启用微信支付mock
          if (appStore.config.enableWechatPaymentMock) {
            // 使用mock支付
            uiStore.showLoading("模拟支付中...");
            try {
              const mockResponse = await paymentsApi.mockPaymentSuccess(this.data.paymentId, {
                transactionId: `WECHAT_MOCK_${Date.now()}`,
              });

              if (mockResponse.success) {
                // 清除倒计时
                this.clearCountdown();

                uiStore.hideLoading();
                uiStore.showToast("支付成功", "success");

                // 支付成功后跳转订单详情/列表
                setTimeout(() => {
                  this.navigateToOrderDetail();
                }, 1500);
              } else {
                throw new Error(mockResponse.message || "支付失败");
              }
            } catch (err: any) {
              uiStore.hideLoading();
              uiStore.showToast(err?.message || "支付失败", "error");
            } finally {
              this.setData({ submitting: false });
            }
          } else {
            // 已接入微信支付：调起微信支付
            uiStore.showLoading("调起微信支付...");

            try {
              await this.requestWechatPayment(payInfo);
              // 立即给用户反馈并开始确认
              uiStore.showToast("支付已完成，正在确认支付结果...", "success");

              // 开始轮询支付状态（使用 payment.id，即已保存到 this.data.paymentId）
              uiStore.showLoading("确认支付结果...");
              let confirmed = false;
              try {
                for (let i = 0; i < 3; i++) {
                  // 使用 paymentsApi.getPaymentDetail 查询支付状态
                  const detailRes = await paymentsApi.getPaymentDetail(this.data.paymentId);
                  console.log("getPaymentDetail:", detailRes);
                  if (detailRes.success && detailRes.data) {
                    const status = detailRes.data.status;
                    if (status === "success") {
                      confirmed = true;
                      break;
                    }
                    if (status === "failed") {
                      uiStore.showToast("支付失败", "error");
                      break;
                    }
                    if (status === "refunded") {
                      uiStore.showToast("已退款", "info");
                      break;
                    }
                  }
                  if (i < 2) {
                    await new Promise((r) => setTimeout(r, 1000));
                  }
                }
              } finally {
                uiStore.hideLoading();
              }

              // 清除倒计时
              this.clearCountdown();

              if (confirmed) {
                uiStore.showToast("支付成功", "success");
                // 支付成功后跳转订单详情/列表
                setTimeout(() => {
                  this.navigateToOrderDetail();
                }, 1500);
              } else {
                uiStore.showToast("支付已发起，正在确认中，请稍候查看订单或联系客服", "info");
              }
            } catch (err: any) {
              uiStore.hideLoading();
              uiStore.showToast(err?.message || "支付失败", "error");
            } finally {
              this.setData({ submitting: false });
            }
          }
        } else {
          // 后端未返回微信支付参数：停止并提示（真实支付测试时不应使用 mock）
          throw new Error(
            "服务器未返回微信支付参数，请检查后端 /orders/app/payments/ 接口是否返回 payInfo"
          );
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
        await uiStore.showModal({
          title: "提示",
          content: "现金支付需要线下完成，请联系客服",
          showCancel: false,
        });
        // 跳转到订单详情
        this.navigateToOrderDetail();
        return;
      }
    } catch (error: any) {
      uiStore.showToast(error.message || "支付失败", "error");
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
        uiStore.showToast("支付成功", "success");

        // 跳转到订单详情
        setTimeout(() => {
          this.navigateToOrderDetail();
        }, 1500);
      } else {
        throw new Error(response.message || "支付失败");
      }
    } catch (error: any) {
      uiStore.showToast(error.message || "支付失败", "error");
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
      uiStore.showModal({
        title: "余额不足",
        content: `当前余额¥${this.data.accountBalanceText}，订单金额¥${this.data.orderAmountText}，请先充值`,
        showCancel: false,
        confirmText: "去充值",
      }).then((res) => {
          if (res.confirm) {
            wx.navigateTo({
              url: "/subpackages/user/pages/recharge/recharge",
            });
          }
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
      uiStore.showToast(error.message || "支付失败", "error");
    } finally {
      this.setData({ submitting: false });
    }
  },

  /**
   * 跳转到订单详情
   */
  navigateToOrderDetail() {
    const { orderId } = this.data;

    if (orderId) {
      // 如果有订单ID，直接跳转到订单详情页，并标记为强制刷新
      wx.redirectTo({
        url: `/subpackages/order/pages/order-detail/order-detail?id=${orderId}&forceRefresh=true&fromPayment=true`,
      });
    } else {
      // 如果没有订单ID，跳转到订单列表页
      wx.redirectTo({
        url: "/subpackages/order/pages/order-list/order-list",
      });
    }
  },
});
