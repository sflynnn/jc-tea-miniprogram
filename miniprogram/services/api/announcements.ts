import request from "../request";
import type { ApiResponse } from "../../types/api";

// 公告简要信息
export interface Announcement {
  id: number;
  title: string;
  content: string;
  startTime: string;
  createdAt: string;
}

// 公告列表响应数据
export interface AnnouncementListData {
  list: Announcement[];
  hasUnread: boolean;
  unreadCount: number;
}

// 未读状态响应数据
export interface UnreadStatusData {
  hasUnread: boolean;
  unreadCount: number;
}

class AnnouncementsApi {
  /**
   * 获取公告列表
   * 返回有效期内的公告列表，包含是否有未读公告
   */
  public async getList(): Promise<ApiResponse<AnnouncementListData>> {
    return request.get<AnnouncementListData>("/miniprogram/app/announcements/");
  }

  /**
   * 获取公告详情
   * 获取后自动标记为已读
   */
  public async getDetail(id: number): Promise<ApiResponse<Announcement>> {
    return request.get<Announcement>(`/miniprogram/app/announcements/${id}/`);
  }

  /**
   * 标记公告为已读
   */
  public async markAsRead(id: number): Promise<ApiResponse<null>> {
    return request.post<null>(`/miniprogram/app/announcements/${id}/read/`);
  }

  /**
   * 标记所有公告为已读
   */
  public async markAllAsRead(): Promise<ApiResponse<null>> {
    return request.post<null>("/miniprogram/app/announcements/read-all/");
  }

  /**
   * 获取未读状态
   * 用于首页铃铛图标判断是否需要摇晃动画
   */
  public async getUnreadStatus(): Promise<ApiResponse<UnreadStatusData>> {
    return request.get<UnreadStatusData>("/miniprogram/app/announcements/unread-status/");
  }
}

export const announcementsApi = new AnnouncementsApi();
export default announcementsApi;
