// pages/order-list/order-list.ts
import { uiStore, createStoreBindings } from "../../../../store/index";
import { userStore } from "../../../../store/user";
import { ordersApi } from "../../../../services/api/index";
import type {
  MiniProgramOrderListItem,
  OrderStatus,
  OrderListParams,
} from "../../../../services/api/orders";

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
});

