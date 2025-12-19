// pages/points-checkin/points-checkin.ts
import { uiStore } from "../../../../store/index";
import { userStore } from "../../../../store/user";
import * as CheckinApi from "../../../../services/api/checkin";
import * as PointsApi from "../../../../services/api/points";
import type { ApiResponse } from "../../../../types/api";
import type { CheckinStats, CheckinResult } from "../../../../services/api/checkin";
import type { PointsSummary } from "../../../../services/api/points";

Page({
  data: {
    // 用户信息
    user: null as any,
    // 签到统计
    stats: null as CheckinStats | null,
    // 积分汇总
    pointsSummary: null as PointsSummary | null,
    // 今日是否已签到
    todayChecked: false,
    // 签到率百分比（格式化后的字符串）
    checkinRatePercent: "0",
    // 一周七天数据
    weekData: [] as Array<{
      date: string; // 日期 MM-DD
      dayName: string; // 星期几
      checked: boolean; // 是否已签到
      isToday: boolean; // 是否是今天
    }>,
    // 加载状态
    loading: false,
    // 签到成功弹窗显示状态
    showSuccessModal: false,
    // 签到成功信息
    successInfo: null as CheckinResult | null,
    // 整月日历弹窗显示状态
    showMonthCalendar: false,
    // 整月日历数据
    monthCalendarData: [] as Array<{
      date: string;
      day: number;
      checked: boolean;
      isToday: boolean;
    }>,
  },

  onLoad() {
    // 设置当前页面
    uiStore.setCurrentPage("/subpackages/user/pages/points-checkin/points-checkin");

    // 检查登录状态
    if (!userStore.isLoggedIn) {
      wx.navigateBack();
      return;
    }

    // 设置用户信息
    this.setData({
      user: userStore.user,
    });

    // 加载数据
    this.loadData();
  },

  onShow() {
    // 每次显示页面时刷新数据
    if (userStore.isLoggedIn) {
      this.loadData();
    }
  },

  // 加载数据
  async loadData() {
    this.setData({ loading: true });

    try {
      // 并行获取签到统计、签到历史和积分汇总
      const [statsRes, historyRes, summaryRes] = await Promise.all([
        CheckinApi.getCheckinStats(30),
        CheckinApi.getCheckinHistory({ days: 30, page: 1, pageSize: 30 }),
        PointsApi.getPointsSummary(30),
      ]);

      if (statsRes.success && statsRes.data) {
        // 计算签到率百分比
        const checkinRatePercent = Math.round(statsRes.data.checkinRate * 100).toString();

        this.setData({
          stats: statsRes.data,
          todayChecked: statsRes.data.todayChecked === 1,
          checkinRatePercent: checkinRatePercent,
        });

        // 使用真实的签到历史生成日历数据
        if (historyRes.success && historyRes.data) {
          this.generateWeekData(historyRes.data.list);
          this.generateMonthCalendarData(historyRes.data.list);
        } else {
          this.generateWeekData([]);
          this.generateMonthCalendarData([]);
        }
      } else {
        // 即使没有统计数据，也生成一周数据
        this.generateWeekData([]);
      }

      // 如果没有统计数据，也生成一周数据和整月数据
      if (!statsRes.success || !statsRes.data) {
        this.generateWeekData([]);
        this.generateMonthCalendarData([]);
      }

      if (summaryRes.success && summaryRes.data) {
        this.setData({
          pointsSummary: summaryRes.data,
        });
      }
    } catch (error: any) {
      console.error("加载数据失败:", error);
      uiStore.showToast(error?.message || "加载失败", "error");
    } finally {
      this.setData({ loading: false });
    }
  },

  // 生成一周七天数据
  generateWeekData(historyList: any[] = []) {
    const weekData: Array<{
      date: string;
      dayName: string;
      checked: boolean;
      isToday: boolean;
    }> = [];

    const today = new Date();
    const dayNames = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

    // 获取本周一的日期
    const monday = new Date(today);
    const dayOfWeek = today.getDay();
    const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek; // 如果是周日，往前推6天；否则往前推到周一
    monday.setDate(today.getDate() + diff);

    // 创建签到历史映射表
    const checkinMap = new Map<string, boolean>();
    if (historyList && historyList.length > 0) {
      historyList.forEach((record) => {
        const dateStr = this.formatDateFromString(record.checkinDate);
        checkinMap.set(dateStr, true);
      });
    }

    // 如果今天已签到，也标记到映射表中
    const todayChecked = this.data.todayChecked;
    if (todayChecked) {
      const todayStr = this.formatDate(today);
      checkinMap.set(todayStr, true);
    }

    // 生成一周七天
    for (let i = 0; i < 7; i++) {
      const date = new Date(monday);
      date.setDate(monday.getDate() + i);
      const dateStr = this.formatDate(date);
      const dayOfWeek = date.getDay();
      const isToday = this.isSameDay(date, today);

      weekData.push({
        date: dateStr,
        dayName: dayNames[dayOfWeek],
        checked: checkinMap.has(dateStr),
        isToday: isToday,
      });
    }

    this.setData({ weekData });
  },

  // 判断两个日期是否是同一天
  isSameDay(date1: Date, date2: Date): boolean {
    return (
      date1.getFullYear() === date2.getFullYear() &&
      date1.getMonth() === date2.getMonth() &&
      date1.getDate() === date2.getDate()
    );
  },

  // 格式化日期
  formatDate(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${month}-${day}`;
  },

  // 从日期字符串格式化（用于匹配签到历史）
  formatDateFromString(dateStr: string): string {
    // 假设日期格式为 YYYY-MM-DD
    const parts = dateStr.split("-");
    if (parts.length >= 2) {
      return `${parts[1]}-${parts[2]}`;
    }
    return dateStr;
  },

  // 点击一周中的日期
  onWeekDayTap(e: any) {
    const item = e.currentTarget.dataset.item;
    if (item && item.isToday && !this.data.todayChecked) {
      this.onCheckin();
    }
  },

  // 执行签到
  async onCheckin() {
    if (this.data.todayChecked) {
      uiStore.showToast("今日已签到", "info");
      return;
    }

    if (this.data.loading) {
      return;
    }

    uiStore.showLoading("签到中...");

    try {
      // 获取位置信息（可选）
      let location = "";
      try {
        const locationRes = await this.getLocation();
        if (locationRes) {
          location = `${locationRes.address || ""}`;
        }
      } catch (e) {
        // 位置获取失败不影响签到
        console.log("获取位置失败:", e);
      }

      // 执行签到
      const res: ApiResponse<CheckinResult | null> = await CheckinApi.checkin({
        location: location || undefined,
      });

      if (res.success) {
        if (res.data) {
          // 签到成功，显示弹窗
          this.setData({
            showSuccessModal: true,
            successInfo: res.data,
            todayChecked: true,
          });

          // 刷新用户信息（更新积分）
          await this.refreshUserProfile();

          // 重新加载数据（包括整月日历）
          await this.loadData();
        } else {
          // 今日已签到
          uiStore.showToast("今日已签到", "info");
          this.setData({ todayChecked: true });
        }
      } else {
        throw new Error(res.message || "签到失败");
      }
    } catch (error: any) {
      console.error("签到失败:", error);
      uiStore.showToast(error?.message || "签到失败", "error");
    } finally {
      uiStore.hideLoading();
    }
  },

  // 获取位置信息（简化版本，不依赖第三方地图服务）
  getLocation(): Promise<any> {
    return new Promise((resolve, reject) => {
      wx.getLocation({
        type: "gcj02",
        success: (res) => {
          // 只返回经纬度，不进行逆地理编码（避免需要第三方服务）
          resolve({
            latitude: res.latitude,
            longitude: res.longitude,
            address: "",
          });
        },
        fail: reject,
      });
    });
  },

  // 刷新用户信息
  async refreshUserProfile() {
    try {
      const { AuthApi } = await import("../../../../services/api/auth");
      const profileRes = await AuthApi.getUserProfile();
      if (profileRes.success && profileRes.data) {
        userStore.setUser(profileRes.data);
        // 更新页面中的用户信息
        this.setData({
          user: profileRes.data,
        });
      }
    } catch (error) {
      console.error("刷新用户信息失败:", error);
    }
  },

  // 查看签到历史
  onViewCheckinHistory() {
    wx.navigateTo({
      url: "/subpackages/user/pages/checkin-history/checkin-history",
    });
  },

  // 查看积分历史
  onViewPointsHistory() {
    wx.navigateTo({
      url: "/subpackages/user/pages/points-history/points-history",
    });
  },

  // 关闭签到成功弹窗
  onCloseSuccessModal() {
    this.setData({
      showSuccessModal: false,
      successInfo: null,
    });
  },

  // 阻止弹窗内容点击关闭
  preventClose() {
    // 空函数，阻止事件冒泡
  },

  // 显示整月日历弹窗
  onShowMonthCalendar() {
    this.setData({
      showMonthCalendar: true,
    });
  },

  // 关闭整月日历弹窗
  onCloseMonthCalendar() {
    this.setData({
      showMonthCalendar: false,
    });
  },

  // 生成整月日历数据
  generateMonthCalendarData(historyList: any[] = []) {
    const monthData: Array<{
      date: string;
      day: number;
      checked: boolean;
      isToday: boolean;
    }> = [];

    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth();

    // 获取当月第一天和最后一天
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);

    // 创建签到历史映射表
    const checkinMap = new Map<string, boolean>();
    if (historyList && historyList.length > 0) {
      historyList.forEach((record) => {
        const dateStr = this.formatDateFromString(record.checkinDate);
        checkinMap.set(dateStr, true);
      });
    }

    // 如果今天已签到，也标记到映射表中
    const todayChecked = this.data.todayChecked;
    if (todayChecked) {
      const todayStr = this.formatDate(today);
      checkinMap.set(todayStr, true);
    }

    // 获取当月第一天是星期几（0=周日）
    const firstDayWeek = firstDay.getDay();
    // 填充前面的空白日期
    for (let i = 0; i < firstDayWeek; i++) {
      monthData.push({
        date: "",
        day: 0,
        checked: false,
        isToday: false,
      });
    }

    // 填充当月的所有日期
    for (let day = 1; day <= lastDay.getDate(); day++) {
      const date = new Date(currentYear, currentMonth, day);
      const dateStr = this.formatDate(date);
      const isToday = this.isSameDay(date, today);

      monthData.push({
        date: dateStr,
        day: day,
        checked: checkinMap.has(dateStr),
        isToday: isToday,
      });
    }

    this.setData({ monthCalendarData: monthData });
  },
});

