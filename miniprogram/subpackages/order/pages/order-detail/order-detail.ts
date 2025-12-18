// pages/order-detail/order-detail.ts
import { uiStore, createStoreBindings } from "../../../../store/index";
import { userStore } from "../../../../store/user";
import { ordersApi } from "../../../../services/api/index";
import type { MiniProgramOrderDetail, OrderStatus } from "../../../../services/api/orders";
import { calculateRemainingTime, formatCountdownText } from "../../../../utils/order-countdown";

Page({
  data: {
    orderId: 0,
    order: null as MiniProgramOrderDetail | null,
    loading: false,
    showCancelDialog: false,
    cancelReason: "",
    selectedCancelReasonIndex: -1, // 选中的取消原因索引
    cancelReasonOptions: [
      "不想要了",
      "商品信息填错了",
      "重复下单",
      "地址信息填错了",
      "发现更好的优惠",
      "其他原因",
    ],
    // 倒计时相关
    countdown: 0,
    countdownText: "00:00",
    countdownTimer: null as any,
    isCountdownActive: false,
    // 防止重复调用取消接口
    isCancelling: false,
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

  onHide() {
    // 页面隐藏时清除倒计时，避免在后台页面继续自动取消订单
    this.clearCountdown();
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

        // 如果订单状态已改变（不再是待付款），重置取消中标志
        if (response.data.status !== "pending_payment") {
          this.setData({ isCancelling: false });
        }

        // 如果是待付款订单，启动倒计时（基于 timeoutAt）
        if (response.data.status === "pending_payment" && response.data.timeoutAt) {
          this.startCountdown(response.data.timeoutAt);
        } else {
          this.clearCountdown();
        }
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
    // 显示取消订单对话框，但不清除倒计时（倒计时应该在确认取消后才清除）
    this.setData({ showCancelDialog: true });
  },

  /**
   * 确认取消订单
   */
  async onConfirmCancel() {
    if (!this.data.order) return;

    // 防止重复调用
    if (this.data.isCancelling) {
      console.warn("取消订单请求正在进行中，忽略重复调用");
      return;
    }

    // 先关闭对话框
    this.setData({ showCancelDialog: false });
    // 获取选中的取消原因
    const cancelReason = 
      this.data.selectedCancelReasonIndex >= 0 
        ? this.data.cancelReasonOptions[this.data.selectedCancelReasonIndex]
        : this.data.cancelReason;
    // 重置选择状态
    this.setData({ cancelReason: "", selectedCancelReasonIndex: -1 });
    
    // 临时停止倒计时，避免在 API 调用期间倒计时触发自动取消
    // 但先保存倒计时状态，如果取消失败可以恢复
    const wasCountdownActive = this.data.isCountdownActive;
    const timeoutAt = this.data.order.timeoutAt;
    this.clearCountdown();

    // 设置取消中标志，防止重复调用
    this.setData({ isCancelling: true });

    try {
      const response = await ordersApi.cancelOrder(this.data.orderId, {
        reason: cancelReason || undefined,
      });

      if (response.success) {
        // 立即清除倒计时和状态
        this.clearCountdown();
        this.setData({ 
          isCancelling: false,
          isCountdownActive: false, // 确保倒计时不显示
        });
        
        // 立即更新订单状态为已取消，避免倒计时继续显示
        if (this.data.order) {
          this.setData({
            order: {
              ...this.data.order,
              status: "cancelled",
              statusDisplay: "已取消",
            },
          });
        }
        
        wx.showToast({
          title: "订单已取消",
          icon: "success",
        });
        
        // 取消成功后，延迟返回订单列表页
        // 给用户看到成功提示的时间
        setTimeout(() => {
          wx.redirectTo({
            url: "/subpackages/order/pages/order-list/order-list",
          });
        }, 1500);
      } else {
        wx.showToast({
          title: response.message || "取消订单失败",
          icon: "none",
        });
        // 如果取消失败，且订单状态还是待付款，重新启动倒计时
        if (this.data.order.status === "pending_payment" && timeoutAt && wasCountdownActive) {
          this.startCountdown(timeoutAt);
        }
      }
    } catch (error: any) {
      wx.showToast({
        title: error.message || "取消订单失败",
        icon: "none",
      });
      // 如果取消失败，且订单状态还是待付款，重新启动倒计时
      if (this.data.order.status === "pending_payment" && timeoutAt && wasCountdownActive) {
        this.startCountdown(timeoutAt);
      }
    } finally {
      // 无论成功或失败，都要重置取消中标志
      this.setData({ isCancelling: false });
    }
  },

  /**
   * 导航栏返回按钮点击事件
   */
  onNavigationBack() {
    // 返回订单列表页
    wx.redirectTo({
      url: "/subpackages/order/pages/order-list/order-list",
    });
  },

  /**
   * 关闭取消对话框
   */
  onCloseCancelDialog() {
    this.setData({ 
      showCancelDialog: false, 
      cancelReason: "",
      selectedCancelReasonIndex: -1,
    });
    // 关闭对话框时，如果订单还是待付款状态且有倒计时，确保倒计时继续运行
    if (this.data.order?.status === "pending_payment" && this.data.order?.timeoutAt && !this.data.isCountdownActive) {
      this.startCountdown(this.data.order.timeoutAt);
    }
  },

  /**
   * 选择取消原因
   */
  onSelectCancelReason(e: any) {
    const index = e.currentTarget.dataset.index;
    this.setData({ 
      selectedCancelReasonIndex: index,
      cancelReason: "", // 清空自定义输入
    });
  },

  /**
   * 去支付
   */
  onGoToPayment() {
    if (!this.data.order) return;
    wx.navigateTo({
      url: `/subpackages/order/pages/payment/payment?orderNo=${this.data.order.orderNo}&orderId=${this.data.order.id}&amount=${this.data.order.totalAmount}&timeoutAt=${
        this.data.order.timeoutAt || ""
      }`,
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

  /**
   * 启动倒计时
   */
  startCountdown(timeoutAt: string) {
    this.clearCountdown();

    const remaining = calculateRemainingTime(timeoutAt);
    
    console.log("订单详情倒计时计算:", {
      orderId: this.data.orderId,
      timeoutAt,
      remaining,
      remainingText: formatCountdownText(remaining),
    });

    this.setData({
      countdown: remaining,
      countdownText: formatCountdownText(remaining),
      isCountdownActive: true,
    });

    // 如果已超时，立即取消订单（但需要确认剩余时间确实为0）
    if (remaining <= 0) {
      console.warn("订单详情：剩余时间为0或负数，准备取消订单:", {
        orderId: this.data.orderId,
        timeoutAt,
        remaining,
      });
      // 延迟一下，避免立即取消
      setTimeout(() => {
        this.handleCountdownTimeout();
      }, 100);
      return;
    }

    // 每秒更新倒计时（基于 timeoutAt）
    const timer = setInterval(() => {
      const newRemaining = calculateRemainingTime(timeoutAt);
      this.setData({
        countdown: newRemaining,
        countdownText: formatCountdownText(newRemaining),
      });

      if (newRemaining <= 0) {
        this.clearCountdown();
        this.handleCountdownTimeout();
      }
    }, 1000);

    this.setData({ countdownTimer: timer });
  },

  /**
   * 清除倒计时
   */
  clearCountdown() {
    if (this.data.countdownTimer) {
      clearInterval(this.data.countdownTimer);
    }
    this.setData({
      countdownTimer: null,
      isCountdownActive: false,
      countdown: 0,
      countdownText: "00:00",
    });
  },

  /**
   * 倒计时超时处理
   */
  async handleCountdownTimeout() {
    if (!this.data.orderId || !this.data.order) return;

    // 防止重复调用：如果正在手动取消，则跳过自动取消
    if (this.data.isCancelling) {
      console.warn("订单正在手动取消中，跳过自动取消");
      return;
    }

    // 再次确认订单是否真的超时
    if (this.data.order.status !== "pending_payment" || !this.data.order.timeoutAt) {
      console.warn("订单状态已改变，跳过取消:", {
        orderId: this.data.orderId,
        status: this.data.order.status,
      });
      return;
    }

    const remaining = calculateRemainingTime(this.data.order.timeoutAt);
    if (remaining > 0) {
      console.warn("订单剩余时间大于0，不取消:", {
        orderId: this.data.orderId,
        remaining,
        timeoutAt: this.data.order.timeoutAt,
      });
      return;
    }

    // 设置取消中标志，防止重复调用
    this.setData({ isCancelling: true });

    try {
      uiStore.showLoading("订单超时，正在取消...");

      await ordersApi.cancelOrder(this.data.orderId, {
        reason: "订单超时未支付",
      });

      uiStore.hideLoading();
      uiStore.showToast("订单已自动取消", "info");

      // 立即清除倒计时和状态
      this.clearCountdown();
      this.setData({ 
        isCountdownActive: false, // 确保倒计时不显示
      });
      
      // 立即更新订单状态为已取消，避免倒计时继续显示
      if (this.data.order) {
        this.setData({
          order: {
            ...this.data.order,
            status: "cancelled",
            statusDisplay: "已取消",
          },
        });
      }
      
      // 刷新订单详情，确保状态更新
      setTimeout(async () => {
        await this.loadOrderDetail();
        // 刷新后返回订单列表页
        setTimeout(() => {
          wx.redirectTo({
            url: "/subpackages/order/pages/order-list/order-list",
          });
        }, 500);
      }, 1000);
    } catch (error: any) {
      uiStore.hideLoading();
      console.error("自动取消订单失败:", error);
      uiStore.showToast("取消订单失败", "error");
    } finally {
      // 无论成功或失败，都要重置取消中标志
      this.setData({ isCancelling: false });
    }
  },

  onUnload() {
    // 页面卸载时清除倒计时
    this.clearCountdown();
  },
});

