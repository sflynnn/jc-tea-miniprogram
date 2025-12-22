// pages/order-list/order-list.ts
import { uiStore, createStoreBindings } from "../../../../store/index";
import { userStore } from "../../../../store/user";
import { ordersApi } from "../../../../services/api/index";
import type {
  MiniProgramOrderListItem,
  OrderStatus,
  OrderListParams,
} from "../../../../services/api/orders";
import { calculateRemainingTime, formatCountdownText } from "../../../../utils/order-countdown";

Page({
  data: {
    // 订单列表
    orders: [] as MiniProgramOrderListItem[],
    total: 0,
    totalCount: 0, // 总记录数
    loading: false,
    initialLoading: true,
    refreshing: false,
    loadingMore: false, // 加载更多状态
    hasMore: false, // 是否还有更多数据
    currentPage: 1, // 当前页码
    isEmpty: false,

    // 标签页状态
    activeTab: 0,
    tabs: [
      { label: "全部", value: "" },
      { label: "待付款", value: "pending_payment" },
      { label: "待发货", value: "paid" },
      { label: "待收货", value: "shipped" },
      { label: "已完成", value: "completed" },
      { label: "已取消", value: "cancelled" },
    ],

    // 搜索
    searchValue: "",
    showSearch: false,

    // 筛选相关
    showFilter: false, // 筛选弹窗显示状态
    filterDays: 30, // 时间范围筛选，默认30天
    filterOrdering: "-createdAt", // 排序筛选，默认按创建时间倒序
    // 自选时间范围
    startDate: "", // 起始日期
    endDate: "", // 终止日期
    currentDate: "", // 当前日期
    // 筛选缓存（用于取消操作恢复）
    tempFilterDays: 30,
    tempFilterOrdering: "-createdAt",
    tempStartDate: "",
    tempEndDate: "",

    // 倒计时相关
    countdownTimers: {} as Record<number, any>, // 每个订单的倒计时定时器
    orderCountdowns: {} as Record<number, string>, // 每个订单的倒计时文本

    // 筛选状态
    hasFilter: false, // 是否有筛选内容
  },

  /**
   * 顶部导航返回按钮：统一返回到"我的"页面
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
      uiStore.showToast("请先登录", "info");
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
      return;
    }

    // 设置页面标题
    wx.setNavigationBarTitle({
      title: "我的订单",
    });

    // 初始化当前日期
    const now = new Date();
    const currentDateStr = now.toISOString().split("T")[0];
    this.setData({ currentDate: currentDateStr });

    // 首次加载订单列表（显示骨架）
    (async () => {
      try {
        this.setData({ initialLoading: true });
        await this.loadOrderList();
      } finally {
        this.setData({ initialLoading: false });
      }
    })();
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
   * @param isLoadMore 是否加载更多
   */
  async loadOrderList(isLoadMore = false) {
    if (isLoadMore) {
      this.setData({ loadingMore: true });
    } else {
      this.setData({ loading: true });
    }

    try {
      const {
        currentPage: dataCurrentPage,
        filterDays,
        filterOrdering,
        searchValue,
        startDate,
        endDate,
      } = this.data;

      const currentPage = isLoadMore ? dataCurrentPage + 1 : 1;
      const currentStatus = this.data.tabs[this.data.activeTab]?.value as OrderStatus | "";

      const params: OrderListParams = {
        page: currentPage,
        pageSize: 20, // 每页20条，参考充值历史页面
        ordering: filterOrdering,
      };

      // 根据当前标签页设置状态筛选
      if (currentStatus) {
        params.status = currentStatus;
      }

      // 搜索参数
      if (searchValue) {
        params.search = searchValue;
      }

      // 时间范围筛选
      if (startDate && endDate) {
        // 自选时间范围
        params.createdAtAfter = startDate;
        params.createdAtBefore = endDate;
      } else if (filterDays > 0) {
        // 预设时间范围
        const now = new Date();
        const pastDate = new Date(now.getTime() - filterDays * 24 * 60 * 60 * 1000);
        params.createdAtAfter = pastDate.toISOString().split("T")[0];
      }

      const response = await ordersApi.getOrderList(params);

      const isSuccess = response && (response.success === true || response.code === "0000");
      const data = response && response.data ? (response.data as any) : ({} as any);

      if (isSuccess && data) {
        // 兼容：优先使用 data.list（新格式），回退到 data.orders（旧格式）
        const listFromData = Array.isArray(data.list)
          ? data.list
          : Array.isArray((data as any).orders)
            ? (data as any).orders
          : [];

        const total = Number(data.total ?? 0);
        const pageFromRes = Number(data.page ?? (isLoadMore ? this.data.currentPage + 1 : 1));
        const pageSizeFromRes = Number(data.pageSize ?? 20);

        let finalOrders;
        if (isLoadMore) {
          finalOrders = [...this.data.orders, ...listFromData];
        } else {
          finalOrders = listFromData;
        }

        const hasMore = pageFromRes * pageSizeFromRes < total;

        this.setData({
          orders: finalOrders,
          total: total,
          totalCount: total,
          hasMore,
          currentPage: pageFromRes,
          isEmpty: finalOrders.length === 0,
          loading: false,
          loadingMore: false,
          refreshing: false,
        });

        // 为待付款订单启动倒计时（只在首次加载或刷新时）
        if (!isLoadMore) {
          this.startOrderCountdowns(finalOrders);
        }
      } else {
        uiStore.showToast(response?.message || "获取订单失败", "error");
        this.setData({
          loading: false,
          loadingMore: false,
          refreshing: false,
          isEmpty: isLoadMore ? this.data.orders.length === 0 : true,
        });
      }
    } catch (error: any) {
      uiStore.showToast(error?.message || "网络错误，请稍后重试", "error");
      this.setData({
        loading: false,
        loadingMore: false,
        refreshing: false,
        isEmpty: isLoadMore ? this.data.orders.length === 0 : true,
      });
    }
  },

  /**
   * 标签页切换
   */
  onTabChange(e: any) {
    const index = parseInt(e.currentTarget.dataset.index);
    if (index !== this.data.activeTab) {
      this.setData({
        activeTab: index,
        orders: [],
        currentPage: 1,
        hasMore: false,
        totalCount: 0,
        // 切换标签页时重置筛选条件
        filterDays: 30,
        filterOrdering: "-createdAt",
        startDate: "",
        endDate: "",
        // 重置临时状态
        tempFilterDays: 30,
        tempFilterOrdering: "-createdAt",
        tempStartDate: "",
        tempEndDate: "",
        showFilter: false,
        hasFilter: false,
      });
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
   * 显示筛选弹窗
   */
  onShowFilter() {
    // 保存当前筛选状态到临时变量，用于取消时恢复
    this.setData({
      showFilter: true,
      tempFilterDays: this.data.filterDays,
      tempFilterOrdering: this.data.filterOrdering,
      tempStartDate: this.data.startDate,
      tempEndDate: this.data.endDate,
    });
  },

  /**
   * popup显示状态变化
   */
  onFilterVisibleChange(e: any) {
    // 只有当用户主动关闭时才恢复状态
    if (!e.detail.visible && this.data.showFilter) {
      this.onHideFilter();
    }
  },

  /**
   * 隐藏筛选弹窗（恢复原始状态）
   */
  onHideFilter() {
    // 恢复到弹窗打开前的状态
    this.setData({
      showFilter: false,
      filterDays: this.data.tempFilterDays,
      filterOrdering: this.data.tempFilterOrdering,
      startDate: this.data.tempStartDate,
      endDate: this.data.tempEndDate,
    });
  },

  /**
   * 重置筛选条件
   */
  onResetFilter() {
    this.setData({
      filterDays: 30,
      filterOrdering: "-createdAt",
      startDate: "",
      endDate: "",
    });
    // 更新筛选状态
    this.updateFilterStatus();
  },

  /**
   * 确定筛选条件
   */
  onConfirmFilter() {
    this.setData({
      showFilter: false,
      // 更新临时状态为当前状态
      tempFilterDays: this.data.filterDays,
      tempFilterOrdering: this.data.filterOrdering,
      tempStartDate: this.data.startDate,
      tempEndDate: this.data.endDate,
    });
    // 更新筛选状态
    this.updateFilterStatus();
    // 重新加载订单列表
    this.setData({ loading: true });
    this.loadOrderList().finally(() => {
      this.setData({ loading: false });
    });
  },

  /**
   * 选择时间范围
   */
  onSelectDays(e: any) {
    const days = parseInt(e.currentTarget.dataset.days);
    this.setData({
      filterDays: days,
      startDate: "", // 清除自选时间
      endDate: "",
      currentPage: 1,
    });
    // 更新筛选状态
    this.updateFilterStatus();
  },

  /**
   * 选择排序方式
   */
  onSelectOrdering(e: any) {
    const ordering = e.currentTarget.dataset.ordering;
    this.setData({
      filterOrdering: ordering,
      currentPage: 1,
    });
    // 更新筛选状态
    this.updateFilterStatus();
  },

  /**
   * 起始日期选择
   */
  onStartDateChange(e: any) {
    const startDate = e.detail.value;
    this.setData({
      startDate,
      filterDays: 0, // 清除预设时间范围
    });
    // 更新筛选状态
    this.updateFilterStatus();
  },

  /**
   * 终止日期选择
   */
  onEndDateChange(e: any) {
    const endDate = e.detail.value;
    this.setData({
      endDate,
      filterDays: 0, // 清除预设时间范围
    });
    // 更新筛选状态
    this.updateFilterStatus();
  },

  /**
   * 阻止弹窗关闭（点击内容区域时）
   */
  preventClose() {
    // 空函数，阻止事件冒泡
  },

  /**
   * 更新筛选状态
   */
  updateFilterStatus() {
    const { filterDays, filterOrdering, startDate, endDate } = this.data;
    // 如果时间范围不是默认的30天，或排序不是默认的，或有自选时间范围，则认为有筛选内容
    const hasFilter =
      filterDays !== 30 || filterOrdering !== "-createdAt" || startDate !== "" || endDate !== "";
    this.setData({ hasFilter });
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
   * 上拉加载更多
   */
  onReachBottom() {
    this.loadMoreOrders();
  },

  /**
   * 加载更多订单
   */
  loadMoreOrders() {
    const { hasMore, loadingMore } = this.data;

    if (!hasMore || loadingMore) {
      return;
    }

    // 请求时跳过重复去重，避免触底请求被合并
    this.loadOrderList(true);
  },

  /**
   * 下拉刷新（小程序原生）
   */
  async onPullDownRefresh() {
    this.setData({ refreshing: true });
    try {
      await this.loadOrderList();
    } finally {
      this.setData({ refreshing: false });
      wx.stopPullDownRefresh();
    }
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
