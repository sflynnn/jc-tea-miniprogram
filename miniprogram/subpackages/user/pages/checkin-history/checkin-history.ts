// pages/checkin-history/checkin-history.ts
import { uiStore } from "../../../../store/index";
import { userStore } from "../../../../store/user";
import * as CheckinApi from "../../../../services/api/checkin";
import type { ApiResponse } from "../../../../types/api";
import type { CheckinRecord, CheckinHistoryResponse } from "../../../../services/api/checkin";

Page({
  data: {
    // 签到历史列表
    checkinList: [] as CheckinRecord[],
    // 分页信息
    page: 1,
    pageSize: 20,
    total: 0,
    hasNext: false,
    // 加载状态
    loading: false,
    // 查询天数
    days: 30,
  },

  onLoad(options: any) {
    // 设置当前页面
    uiStore.setCurrentPage("/subpackages/user/pages/checkin-history/checkin-history");

    // 检查登录状态
    if (!userStore.isLoggedIn) {
      wx.navigateBack();
      return;
    }

    // 从参数获取查询天数
    if (options.days) {
      this.setData({ days: parseInt(options.days) || 30 });
    }

    // 加载签到历史
    this.loadCheckinHistory(true);
  },

  // 加载签到历史
  async loadCheckinHistory(reset: boolean = false) {
    if (this.data.loading) {
      return;
    }

    if (reset) {
      this.setData({ page: 1, checkinList: [] });
    }

    this.setData({ loading: true });

    try {
      const res: ApiResponse<CheckinHistoryResponse> = await CheckinApi.getCheckinHistory({
        days: this.data.days,
        page: this.data.page,
        pageSize: this.data.pageSize,
      });

      if (res.success && res.data) {
        const newList = reset ? res.data.list : [...this.data.checkinList, ...res.data.list];
        this.setData({
          checkinList: newList,
          total: res.data.total,
          hasNext: res.data.hasNext,
          page: res.data.page,
        });
      }
    } catch (error: any) {
      console.error("加载签到历史失败:", error);
      uiStore.showToast(error?.message || "加载失败", "error");
    } finally {
      this.setData({ loading: false });
    }
  },

  // 加载更多
  onLoadMore() {
    if (this.data.hasNext && !this.data.loading) {
      this.setData({ page: this.data.page + 1 });
      this.loadCheckinHistory(false);
    }
  },

  // 下拉刷新
  onRefresh() {
    this.loadCheckinHistory(true);
  },

  // 格式化日期
  formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${month}-${day}`;
  },

  // 格式化时间
  formatTime(timeStr: string): string {
    return timeStr || "";
  },
});

