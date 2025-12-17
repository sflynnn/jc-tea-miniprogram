// pages/order-list/order-list.ts
import { uiStore, createStoreBindings } from "../../../../store/index";
import { userStore } from "../../../../store/user";
import { ordersApi } from "../../../../services/api/index";
import type {
  MiniProgramOrderListItem,
  OrderStatus,
  OrderListParams,
} from "../../../../services/api/orders";
import {
  calculateRemainingTime,
  formatCountdownText,
  isOrderTimeout,
} from "../../../../utils/order-countdown";

Page({
  data: {
    // 订单列表
    orders: [] as MiniProgramOrderListItem[],
    total: 0,
    loading: false,
    isEmpty: false,

    // 标签页状态
    activeTab: 0,
    tabs: [
      { label: "全部", value: "" },
      { label: "待付款", value: "pending_payment" },
      { label: "待发货", value: "paid" },
      { label: "待收货", value: "shipped" },
      { label: "已完成", value: "completed" },
    ],

    // 搜索
    searchValue: "",
    showSearch: false,

    // 倒计时相关
    countdownTimers: {} as Record<number, any>, // 每个订单的倒计时定时器
    orderCountdowns: {} as Record<number, string>, // 每个订单的倒计时文本
  },

  /**
   * 顶部导航返回按钮：统一返回到“我的”页面
   */
  onNavBack() {
    wx.switchTab({
      url: "/pages/userProfile/userProfile",
    });
  },

  onLoad(options: any) {
    // 绑定 ui store
    (this as any).uiStoreBindings = createStoreBindings(this, {
      store: uiStore,
      fields: ["loading"],
      actions: [],
    });

    // 如果从“我的”页带了订单状态参数，优先根据参数设置初始标签
    if (options && options.status) {
      const index = this.data.tabs.findIndex((tab) => tab.value === options.status);
      if (index !== -1) {
        this.setData({ activeTab: index });
      }
    }

    // 设置当前页面
    uiStore.setCurrentPage("/subpackages/order/pages/order-list/order-list");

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

    // 设置页面标题
    wx.setNavigationBarTitle({
      title: "我的订单",
    });

    // 加载订单列表
    this.loadOrderList();
  },

  onShow() {
    // 页面显示时刷新订单列表
    this.loadOrderList();
  },

  onHide() {
    // 页面隐藏时清除所有倒计时，避免在后台页面继续自动取消订单
    this.clearAllCountdowns();
  },

  /**
   * 加载订单列表
   */
  async loadOrderList() {
    try {
      this.setData({ loading: true });

      const currentStatus = this.data.tabs[this.data.activeTab]?.value as OrderStatus | "";
      const params: OrderListParams = {};

      // 根据当前标签页设置状态筛选
      if (currentStatus) {
        params.status = currentStatus as OrderStatus;
      }

      // 搜索参数
      if (this.data.searchValue) {
        params.search = this.data.searchValue;
      }

      const response = await ordersApi.getOrderList(params);

      if (response.success && response.data) {
        const { orders, total } = response.data;
        this.setData({
          orders: orders || [],
          total,
          isEmpty: (orders || []).length === 0,
          loading: false,
        });

        // 为待付款订单启动倒计时
        this.startOrderCountdowns(orders || []);
      } else {
        wx.showToast({
          title: response.message || "获取订单失败",
          icon: "none",
        });
        this.setData({ loading: false, isEmpty: true });
      }
    } catch (error: any) {
      wx.showToast({
        title: error.message || "网络错误，请稍后重试",
        icon: "none",
      });
      this.setData({ loading: false, isEmpty: true });
    }
  },

  /**
   * 标签页切换
   */
  onTabChange(e: any) {
    const { value } = e.detail;
    const index = this.data.tabs.findIndex((tab) => tab.value === value);
    if (index !== -1 && index !== this.data.activeTab) {
      this.setData({ activeTab: index });
      this.loadOrderList();
    }
  },

  /**
   * 搜索
   */
  onSearch(e: any) {
    const value = e.detail.value || "";
    this.setData({ searchValue: value });
    this.loadOrderList();
  },

  /**
   * 显示搜索框
   */
  onShowSearch() {
    this.setData({ showSearch: true });
  },

  /**
   * 隐藏搜索框
   */
  onHideSearch() {
    this.setData({ showSearch: false, searchValue: "" });
    this.loadOrderList();
  },

  /**
   * 跳转到订单详情
   */
  onOrderDetail(e: any) {
    const { id } = e.currentTarget.dataset;
    wx.navigateTo({
      url: `/subpackages/order/pages/order-detail/order-detail?id=${id}`,
    });
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.loadOrderList().finally(() => {
      wx.stopPullDownRefresh();
    });
  },

  /**
   * 为待付款订单启动倒计时
   */
  startOrderCountdowns(orders: MiniProgramOrderListItem[]) {
    // 清除所有现有的倒计时
    this.clearAllCountdowns();

    const countdownTimers: Record<number, any> = {};
    const orderCountdowns: Record<number, string> = {};

    orders.forEach((order) => {
      if (order.status === "pending_payment" && order.timeoutAt) {
        // 计算剩余时间（基于 timeoutAt）
        const remaining = calculateRemainingTime(order.timeoutAt);
        
        console.log("订单倒计时计算:", {
          orderId: order.id,
          orderNo: order.orderNo,
          timeoutAt: order.timeoutAt,
          remaining,
          remainingText: formatCountdownText(remaining),
        });

        orderCountdowns[order.id] = formatCountdownText(remaining);

        // 如果已超时，立即取消订单（但需要确认剩余时间确实为0）
        if (remaining <= 0) {
          console.warn("订单剩余时间为0或负数，准备取消订单:", {
            orderId: order.id,
            orderNo: order.orderNo,
            timeoutAt: order.timeoutAt,
            remaining,
          });
          // 延迟一下，避免多个订单同时取消导致的问题
          setTimeout(() => {
            this.handleOrderTimeout(order.id);
          }, 100);
          return;
        }

        // 启动倒计时（基于 timeoutAt）
        const timer = setInterval(() => {
          const newRemaining = calculateRemainingTime(order.timeoutAt);
          const countdowns = { ...this.data.orderCountdowns };
          countdowns[order.id] = formatCountdownText(newRemaining);
          this.setData({ orderCountdowns: countdowns });

          if (newRemaining <= 0) {
            clearInterval(timer);
            this.handleOrderTimeout(order.id);
          }
        }, 1000);

        countdownTimers[order.id] = timer;
      }
    });

    this.setData({
      countdownTimers,
      orderCountdowns,
    });
  },

  /**
   * 清除所有倒计时
   */
  clearAllCountdowns() {
    const { countdownTimers } = this.data;
    Object.values(countdownTimers).forEach((timer) => {
      if (timer) clearInterval(timer);
    });
    this.setData({
      countdownTimers: {},
      orderCountdowns: {},
    });
  },

  /**
   * 处理订单超时
   */
  async handleOrderTimeout(orderId: number) {
    // 再次确认订单是否真的超时
    const order = this.data.orders.find((o) => o.id === orderId);
    if (!order || order.status !== "pending_payment" || !order.timeoutAt) {
      console.warn("订单不存在或状态已改变，跳过取消:", orderId);
      return;
    }

    const remaining = calculateRemainingTime(order.timeoutAt);
    if (remaining > 0) {
      console.warn("订单剩余时间大于0，不取消:", {
        orderId,
        remaining,
        timeoutAt: order.timeoutAt,
      });
      return;
    }

    try {
      uiStore.showLoading("订单超时，正在取消...");

      await ordersApi.cancelOrder(orderId, {
        reason: "订单超时未支付",
      });

      uiStore.hideLoading();
      uiStore.showToast("订单已自动取消", "info");

      // 刷新订单列表
      setTimeout(() => {
        this.loadOrderList();
      }, 1000);
    } catch (error: any) {
      uiStore.hideLoading();
      console.error("自动取消订单失败:", error);
      // 静默处理，不打扰用户
    }
  },

  onUnload() {
    // 页面卸载时清除所有倒计时
    this.clearAllCountdowns();
  },
});

