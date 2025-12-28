import request from "../request";
import type { ApiResponse } from "../../types/api";

export interface InviteStatistics {
  inviteCode: string;
  inviteCount: number;
  totalInviteReward: string;
  rewardStats?: any;
  config?: any;
}

export interface InviteRewardItem {
  id: number;
  rewardType: string;
  rewardTypeDisplay: string;
  rewardAmount: string;
  status: number;
  statusDisplay: string;
  inviteeNickname?: string;
  reason?: string;
  createdAt: string;
}

class InviteApi {
  public async getStatistics(): Promise<ApiResponse<InviteStatistics>> {
    return request.get<InviteStatistics>("/miniprogram/app/invite/statistics/");
  }

  public async getRewards(params?: {
    rewardType?: string;
    page?: number;
    pageSize?: number;
  }): Promise<ApiResponse<{ list: InviteRewardItem[]; total: number; page: number; pageSize: number }>> {
    return request.get("/miniprogram/app/invite/rewards/", params);
  }

  public async getQrcode(params?: any, options?: any): Promise<ApiResponse<{ success: boolean; inviteCode?: string; qrcodeData?: string; scene?: string; page?: string }>> {
    return request.get("/miniprogram/app/invite/qrcode/", params, options);
  }

  // 后端生成海报（降级方案）：接收必要数据，返回 posterUrl 或 posterBase64
  public async generatePoster(payload: {
    inviteCode?: string;
    avatarUrl?: string;
    qrcodeData?: string;
    displayName?: string;
  }): Promise<ApiResponse<{ success: boolean; posterUrl?: string; posterBase64?: string }>> {
    return request.post("/miniprogram/app/invite/poster/", payload);
  }
}

export const inviteApi = new InviteApi();
export default inviteApi;


