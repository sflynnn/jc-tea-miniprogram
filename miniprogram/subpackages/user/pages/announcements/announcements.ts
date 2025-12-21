// pages/announcements/announcements.ts
import { uiStore } from "../../../../store/index";
import { announcementsApi } from "../../../../services/api/announcements";
import type { Announcement } from "../../../../services/api/announcements";

type AnnouncementViewItem = Announcement & {
  displayTime?: string;
  isUnread?: boolean;
};

Page({
  data: {
    // 公告列表
    announcements: [] as AnnouncementViewItem[],
    // 是否有未读公告
    hasUnread: false,
    // 未读公告数量
    unreadCount: 0,
    // 加载状态
    loading: false,
    // 展开的公告ID
    expandedId: null as number | null,
  },

  onLoad() {
    // 设置当前页面
    uiStore.setCurrentPage("/subpackages/user/pages/announcements/announcements");

    // 加载公告列表
    this.loadAnnouncements();
  },

  onShow() {
    // 每次显示页面时刷新列表
    this.loadAnnouncements();
  },

  // 加载公告列表
  async loadAnnouncements() {
    if (this.data.loading) {
      return;
    }

    this.setData({ loading: true });

    try {
      const res = await announcementsApi.getList();

      if (res.success && res.data) {
        const announcements = (res.data.list || []).map((item: any) => {
          const displayTime = this.formatDateTime(item.createdAt || item.startTime || "");
          return {
            ...item,
            displayTime,
            isUnread: Boolean(item.isUnread),
          } as AnnouncementViewItem;
        });

        this.setData({
          announcements,
          hasUnread: res.data.hasUnread,
          unreadCount: res.data.unreadCount,
        });
      }
    } catch (error: any) {
      uiStore.showToast(error?.message || "加载失败", "error");
    } finally {
      this.setData({ loading: false });
    }
  },

  // 下拉刷新
  onRefresh() {
    this.loadAnnouncements();
  },

  // 点击公告项 - 展开/收起详情
  onAnnouncementTap(e: any) {
    const id = e.currentTarget.dataset.id;
    const currentExpanded = this.data.expandedId;

    if (currentExpanded === id) {
      // 已展开，收起
      this.setData({ expandedId: null });
    } else {
      // 展开新的公告
      this.setData({ expandedId: id });
      // 标记为已读
      this.markAsRead(id);
    }
  },

  // 标记公告为已读
  async markAsRead(id: number) {
    try {
      await announcementsApi.markAsRead(id);
      // 刷新列表以更新未读状态
      this.loadAnnouncements();
    } catch (error) {
      // 静默失败
    }
  },

  // 全部标记为已读
  async onMarkAllRead() {
    if (!this.data.hasUnread) {
      return;
    }

    try {
      const res = await announcementsApi.markAllAsRead();
      if (res.success) {
        uiStore.showToast("已全部标记为已读", "success");
        this.loadAnnouncements();
      }
    } catch (error: any) {
      uiStore.showToast(error?.message || "操作失败", "error");
    }
  },

  // 格式化日期时间
  formatDateTime(dateTimeStr: string): string {
    if (!dateTimeStr) return "";
    const date = new Date(dateTimeStr);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    return `${year}-${month}-${day} ${hours}:${minutes}`;
  },
});
