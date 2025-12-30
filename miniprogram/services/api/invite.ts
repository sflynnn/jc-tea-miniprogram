import request from "../request";
import type { ApiResponse } from "../../types/api";

export interface InviteConfig {
  enabled: boolean;
  registerReward: string;
  rechargeRate: string;
}

export interface InviteRewardStats {
  totalReward: string;
  totalCount: number;
  registerReward: string;
  registerCount: number;
  rechargeReward: string;
  rechargeCount: number;
}

export interface InviteStatistics {
  inviteCode: string;
  inviteCount: number;
  totalInviteReward: string;
  rewardStats?: InviteRewardStats;
  config?: InviteConfig;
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

  public async getQrcode(params?: { page?: string }, options?: any): Promise<ApiResponse<{ success: boolean; inviteCode?: string; qrcodeData?: string; scene?: string; page?: string }>> {
    return request.get("/miniprogram/app/invite/qrcode/", params, options);
  }
}

export const inviteApi = new InviteApi();
export default inviteApi;


