// pages/points-history/points-history.ts
import { uiStore } from "../../../../store/index";
import { userStore } from "../../../../store/user";
import * as PointsApi from "../../../../services/api/points";
import type { ApiResponse } from "../../../../types/api";
import type {
  PointsRecord,
  PointsHistoryResponse,
  PointsTypeOption,
} from "../../../../services/api/points";

Page({
  data: {
    // 积分历史列表
    pointsList: [] as PointsRecord[],
    // 分页信息
    page: 1,
    pageSize: 20,
    total: 0,
    // 下拉刷新 / 触底加载 状态
    refreshing: false,
    loadingMore: false,
    hasMore: false,
    // 加载状态
    loading: false,
    // 查询天数
    days: 30,
    // 积分类型选项
    pointsTypes: [] as PointsTypeOption[],
    // 选中的积分类型
    selectedType: "",
    // 筛选弹窗显示状态
    showFilter: false,
  },

  onLoad(options: any) {
    // 设置当前页面
    uiStore.setCurrentPage("/subpackages/user/pages/points-history/points-history");

    // 检查登录状态
    if (!userStore.isLoggedIn) {
      wx.navigateBack();
      return;
    }

    // 从参数获取查询天数
    if (options.days) {
      this.setData({ days: parseInt(options.days) || 30 });
    }

    // 加载积分类型选项
    this.loadPointsTypes();

    // 加载积分历史
    this.loadPointsHistory(true);
  },

  // 加载积分类型选项
  async loadPointsTypes() {
    try {
      const res: ApiResponse<PointsTypeOption[]> = await PointsApi.getPointsTypes();
      if (res.success && res.data) {
        this.setData({ pointsTypes: res.data });
      }
    } catch (error) {
      console.error("加载积分类型失败:", error);
    }
  },

  // 加载积分历史
  async loadPointsHistory(reset: boolean = false) {
    // 允许 loadingMore 为 true 的场景（由 onLoadMore 先行设置），只阻止普通 loading 重复请求
    if (this.data.loading) {
      return;
    }

    // 计算要请求的页码，避免 setData 异步导致传入旧 page
    const currentPage = reset ? 1 : this.data.page;

    if (reset) {
      // 清空列表以便显示刷新状态
      this.setData({ page: 1, pointsList: [] });
    }

    // 区分 loading 类型，便于显示加载更多/刷新状态
    if (this.data.loadingMore) {
      // already set by onLoadMore
    } else if (reset) {
      this.setData({ refreshing: true });
    } else {
      this.setData({ loading: true });
    }

    try {
      const res: ApiResponse<PointsHistoryResponse> = await PointsApi.getPointsHistory({
        days: this.data.days,
        pointsType: this.data.selectedType || undefined,
        page: currentPage,
        pageSize: this.data.pageSize,
      });

      if (res.success && res.data) {
        const newList = reset ? res.data.list : [...this.data.pointsList, ...res.data.list];
        const pageFromRes = Number(res.data.page ?? currentPage);
        const pageSizeFromRes = Number(res.data.pageSize ?? this.data.pageSize);
        const totalFromRes = Number(res.data.total ?? 0);
        this.setData({
          pointsList: newList,
          total: totalFromRes,
          page: pageFromRes,
          hasMore: pageFromRes * pageSizeFromRes < totalFromRes,
        });
      }
    } catch (error: any) {
      console.error("加载积分历史失败:", error);
      uiStore.showToast(error?.message || "加载失败", "error");
    } finally {
      this.setData({ loading: false, loadingMore: false, refreshing: false });
      // 如果是原生下拉刷新，手动停止（防止状态不同步）
      try {
        wx.stopPullDownRefresh();
      } catch (e) {
        // ignore
      }
    }
  },

  // 加载更多
  onLoadMore() {
    if (this.data.pointsList.length < this.data.total && !this.data.loading && !this.data.loadingMore) {
      this.setData({ page: this.data.page + 1, loadingMore: true });
      this.loadPointsHistory(false);
    }
  },

  // 下拉刷新
  onRefresh() {
    this.setData({ refreshing: true });
    this.loadPointsHistory(true);
  },

  // 显示筛选弹窗
  onShowFilter() {
    this.setData({ showFilter: true });
  },

  // 隐藏筛选弹窗
  onHideFilter() {
    this.setData({ showFilter: false });
  },

  // 选择积分类型
  onSelectType(e: any) {
    const type = e.currentTarget.dataset.type;
    this.setData({ selectedType: type });
    this.onHideFilter();
    this.loadPointsHistory(true);
  },

  // 清除筛选
  onClearFilter() {
    this.setData({ selectedType: "" });
    this.onHideFilter();
    this.loadPointsHistory(true);
  },

  // 格式化日期时间
  formatDateTime(dateTimeStr: string): string {
    const date = new Date(dateTimeStr);
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    return `${month}-${day} ${hours}:${minutes}`;
  },

  // 阻止弹窗关闭（点击内容区域时）
  preventClose() {
    // 空函数，阻止事件冒泡
  },
});
