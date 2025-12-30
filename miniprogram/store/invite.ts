import { observable, action } from "mobx-miniprogram";
import inviteApi, { type InviteStatistics, type InviteRewardItem } from "../services/api/invite";

const initialState = {
  inviteCode: "",
  inviteCount: 0,
  totalInviteReward: "0.00",
  statistics: null as InviteStatistics | null,
  rewardList: [] as InviteRewardItem[],
  lastUpdateTime: 0,
};

export const inviteStore = observable({
  inviteCode: initialState.inviteCode,
  inviteCount: initialState.inviteCount,
  totalInviteReward: initialState.totalInviteReward,
  statistics: initialState.statistics as InviteStatistics | null,
  rewardList: initialState.rewardList as InviteRewardItem[],
  loading: {
    statistics: false,
    rewards: false,
    qrcode: false,
  },

  setLoading: action(function (key: keyof typeof inviteStore.loading, value: boolean) {
    inviteStore.loading[key] = value;
  }),

  setStatistics: action(function (stat: InviteStatistics | null) {
    inviteStore.statistics = stat;
    inviteStore.inviteCode = stat?.inviteCode || "";
    // 优先使用rewardStats中的数据，如果没有则使用顶层字段
    inviteStore.inviteCount = stat?.rewardStats?.totalCount || stat?.inviteCount || 0;
    inviteStore.totalInviteReward = stat?.rewardStats?.totalReward || stat?.totalInviteReward || "0.00";
  }),

  setRewards: action(function (list: InviteRewardItem[]) {
    inviteStore.rewardList = list || [];
  }),

  fetchStatistics: action(async function () {
    inviteStore.setLoading("statistics", true);
    try {
      const res = await inviteApi.getStatistics();
      // 支持 code === 200 或 code === "0000" 或 success === true
      const isSuccess = (res as any).code === 200 || (res as any).code === "0000" || (res as any).success === true;

      if (res && isSuccess && (res as any).data) {
        inviteStore.setStatistics((res as any).data);
      }
    } catch (error) {
      // 静默失败
    } finally {
      inviteStore.setLoading("statistics", false);
    }
  }),

  fetchRewards: action(async function (params?: { rewardType?: string; page?: number; pageSize?: number }) {
    inviteStore.setLoading("rewards", true);
    try {
      const res = await inviteApi.getRewards(params);
      // 支持多种成功码判断，与其他方法保持一致
      const isSuccess = (res as any).code === 200 || (res as any).code === "0000" || (res as any).success === true;
      if (res && isSuccess && (res as any).data) {
        inviteStore.setRewards((res as any).data.list || []);
      }
    } catch (error) {
      // 静默失败
    } finally {
      inviteStore.setLoading("rewards", false);
    }
  }),
});


