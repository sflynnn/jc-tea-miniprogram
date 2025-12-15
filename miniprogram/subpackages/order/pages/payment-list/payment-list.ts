// pages/payment-list/payment-list.ts
import { uiStore, createStoreBindings } from "../../../../store/index";
import { userStore } from "../../../../store/user";
import { paymentsApi } from "../../../../services/api/index";
import type {
  MiniProgramPayment,
  PaymentListParams,
  PaymentMethod,
  PaymentStatus,
} from "../../../../services/api/payments";

Page({
  data: {
    // 支付记录列表
    payments: [] as MiniProgramPayment[],
    total: 0,
    page: 1,
    pageSize: 10,
    loading: false,
    isEmpty: false,
    hasMore: true,

    // 搜索
    searchValue: "",
    showSearch: false,

    // 筛选（可选）
    selectedMethod: undefined as PaymentMethod | undefined,
    selectedStatus: undefined as PaymentStatus | undefined,
  },

  onLoad(_options: any) {
    // 绑定 ui store
    (this as any).uiStoreBindings = createStoreBindings(this, {
      store: uiStore,
      fields: ["loading"],
      actions: [],
    });

    // 设置当前页面
    uiStore.setCurrentPage("/subpackages/order/pages/payment-list/payment-list");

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
      title: "支付记录",
    });

    // 加载支付记录列表
    this.loadPaymentList(true);
  },

  onShow() {
    // 页面显示时刷新第一页数据
    this.setData({ page: 1, payments: [], hasMore: true });
    this.loadPaymentList(true);
  },

  /**
   * 加载支付记录列表
   */
  async loadPaymentList(reset: boolean = false) {
    if (this.data.loading || (!reset && !this.data.hasMore)) {
      return;
    }

    try {
      this.setData({ loading: true });

      const page = reset ? 1 : this.data.page;
      const params: PaymentListParams = {
        page,
        pageSize: this.data.pageSize,
      };

      // 搜索参数
      if (this.data.searchValue) {
        params.search = this.data.searchValue;
      }

      // 筛选参数
      if (this.data.selectedMethod) {
        params.paymentMethod = this.data.selectedMethod;
      }
      if (this.data.selectedStatus) {
        params.status = this.data.selectedStatus;
      }

      const response = await paymentsApi.getPaymentList(params);

      if (response.success && response.data) {
        const { list, total, page: currentPage, pageSize } = response.data;
        const newPayments = reset ? list : [...this.data.payments, ...list];

        this.setData({
          payments: newPayments,
          total,
          page: currentPage + 1,
          isEmpty: newPayments.length === 0,
          hasMore: newPayments.length < total,
          loading: false,
        });
      } else {
        wx.showToast({
          title: response.message || "获取支付记录失败",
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
   * 搜索
   */
  onSearch(e: any) {
    const value = e.detail.value || "";
    this.setData({ searchValue: value });
    this.loadPaymentList(true);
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
    this.loadPaymentList(true);
  },

  /**
   * 跳转到支付详情
   */
  onPaymentDetail(e: any) {
    const { id } = e.currentTarget.dataset;
    wx.navigateTo({
      url: `/subpackages/order/pages/payment-detail/payment-detail?id=${id}`,
    });
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.loadPaymentList(true).finally(() => {
      wx.stopPullDownRefresh();
    });
  },

  /**
   * 上拉加载更多
   */
  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadPaymentList(false);
    }
  },
});

