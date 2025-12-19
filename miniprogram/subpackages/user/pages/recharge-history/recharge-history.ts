// pages/recharge-history/recharge-history.ts
import { uiStore } from "../../../../store/index";
import { userStore } from "../../../../store/user";
import {
  AuthApi,
  type RechargeRecord,
  type RechargeRecordsSummary,
} from "../../../../services/api/auth";
import { formatMoney } from "../../../../utils/formatters";

interface RecordItem {
  id: string;
  title: string;
  description: string;
  amount: number;
  bonus?: number;
  createTime: string;
  type: "recharge" | "consume";
}

Page({
  data: {
    currentType: "recharge" as "recharge" | "consume",
    loading: false,
    loadingMore: false,
    refreshing: false, // 下拉刷新状态
    records: [] as RecordItem[],
    rechargeRecords: [] as RechargeRecord[], // 新的充值记录数据
    summary: null as RechargeRecordsSummary | null, // 统计信息
    totalAmount: 0,
    totalBonus: 0,
    hasMore: false, // 是否还有更多数据
    currentPage: 1, // 当前页码
    totalPages: 0, // 总页数
    totalCount: 0, // 总记录数
    // 筛选条件（仅对充值历史生效）
    filterDays: 30,
    filterStatus: 0 as 0 | 1 | 2 | 3 | 4 | 5, // 0 表示全部
    filterRechargeMethod: "" as "" | "wechat_pay" | "alipay" | "bank_card" | "manual" | "gift" | "system",
    showFilterBar: false, // 充值筛选折叠状态
  },

  onLoad(options: any) {
    // 设置当前页面
    uiStore.setCurrentPage("/pages/recharge-history/recharge-history");

    // 检查登录状态
    if (!userStore.isLoggedIn) {
      wx.navigateBack();
      return;
    }

    // 获取页面参数
    const type = options?.type || "recharge";
    this.setData({
      currentType: type,
    });

    // 更新页面标题
    this.updatePageTitle();

    // 加载数据
    this.loadRecords();
  },

  onUnload() {
    // 页面卸载时的清理逻辑（如果需要的话）
  },

  // 下拉刷新（页面内部）
  onRefresh() {
    this.setData({ refreshing: true });
    this.loadRecords().finally(() => {
      this.setData({ refreshing: false });
    });
  },

  onReachBottom() {
    this.loadMoreRecords();
  },

  // 更新页面标题（导航栏组件会根据currentType自动更新）
  updatePageTitle() {
    // 导航栏标题已通过组件属性自动绑定，无需手动设置
  },

  // 切换标签
  switchTab(e: any) {
    const type = e.currentTarget.dataset.type;
    if (type !== this.data.currentType) {
      this.setData({
        currentType: type,
        records: [],
        rechargeRecords: [],
        summary: null,
        totalAmount: 0,
        totalBonus: 0,
        hasMore: false,
        currentPage: 1,
        totalPages: 0,
        totalCount: 0,
        // 切换到充值时重置筛选条件；切到消费时收起筛选
        ...(type === "recharge"
          ? {
              filterDays: 30,
              filterStatus: 0,
              filterRechargeMethod: "",
            }
          : {
              showFilterBar: false,
            }),
      });

      this.updatePageTitle();
      this.loadRecords();
    }
  },

  // 切换筛选栏展开/收起（仅充值）
  toggleFilterBar() {
    if (this.data.currentType !== "recharge") return;
    this.setData({
      showFilterBar: !this.data.showFilterBar,
    });
  },

  // 修改筛选：时间范围
  onFilterDaysChange(e: any) {
    const days = Number(e.currentTarget.dataset.days);
    if (!days || days === this.data.filterDays) return;
    this.setData(
      {
        filterDays: days,
        currentPage: 1,
      },
      () => {
        this.loadRecords();
      }
    );
  },

  // 修改筛选：状态
  onFilterStatusChange(e: any) {
    const status = Number(e.currentTarget.dataset.status) as 0 | 1 | 2 | 3 | 4 | 5;
    if (status === this.data.filterStatus) return;
    this.setData(
      {
        filterStatus: status,
        currentPage: 1,
      },
      () => {
        this.loadRecords();
      }
    );
  },

  // 修改筛选：充值方式
  onFilterRechargeMethodChange(e: any) {
    const method = (e.currentTarget.dataset.method || "") as
      | ""
      | "wechat_pay"
      | "alipay"
      | "bank_card"
      | "manual"
      | "gift"
      | "system";
    if (method === this.data.filterRechargeMethod) return;
    this.setData(
      {
        filterRechargeMethod: method,
        currentPage: 1,
      },
      () => {
        this.loadRecords();
      }
    );
  },

  // 加载记录数据
  async loadRecords(isLoadMore = false) {
    if (isLoadMore) {
      this.setData({ loadingMore: true });
    } else {
      this.setData({ loading: true });
    }

    try {
      const {
        currentType,
        currentPage: dataCurrentPage,
        filterDays,
        filterStatus,
        filterRechargeMethod,
      } = this.data;
      const currentPage = isLoadMore ? dataCurrentPage + 1 : 1;
      let response;

      // 根据类型调用不同的接口
      if (currentType === "recharge") {
        // 使用新的充值记录接口
        response = await AuthApi.getRechargeRecords({
          page: currentPage,
          pageSize: 20,
          days: filterDays,
          status: filterStatus || undefined,
          rechargeMethod: filterRechargeMethod || undefined,
        });

        console.log("充值记录API响应:", response);

        if (response.success && response.data) {
          const { list, page, pageSize, total, summary } = response.data;

          // 确保 list 是数组
          const recordList = Array.isArray(list) ? list : [];

          console.log("充值记录数据:", {
            listLength: recordList.length,
            page,
            total,
            summary,
          });

          // 转换充值记录数据格式以兼容UI显示
          const mappedRecords = recordList.map((item: RechargeRecord) => ({
            id: item.id.toString(),
            title: "会员充值",
            description: `${item.rechargeMethodDisplay || item.rechargeMethod || ""} ${item.formattedAmount || formatMoney(item.amount)}`,
            amount: item.amount,
            createTime: item.createdAt,
            type: "recharge" as const,
            // 保存原始数据
            originalData: item,
          }));

          let finalRecords;
          let finalRechargeRecords;

          if (isLoadMore) {
            // 加载更多时追加数据
            finalRecords = [...this.data.records, ...mappedRecords];
            finalRechargeRecords = [...this.data.rechargeRecords, ...recordList];
          } else {
            // 首次加载或刷新时替换数据
            finalRecords = mappedRecords;
            finalRechargeRecords = recordList;
          }

          // 计算总页数和是否有更多数据
          const totalPages = Math.ceil(total / pageSize);
          const hasMore = page < totalPages;

          console.log("设置数据:", {
            recordsLength: finalRecords.length,
            hasMore,
            loading: false,
          });

          this.setData({
            records: finalRecords,
            rechargeRecords: finalRechargeRecords,
            summary: summary,
            totalAmount: summary?.totalRechargeAmount || 0,
            totalBonus: 0, // 充值记录中没有bonus字段，使用summary数据
            hasMore: hasMore,
            currentPage: page,
            totalPages: totalPages,
            totalCount: total,
            loading: false,
            loadingMore: false,
          });
        } else {
          console.error("获取充值记录失败:", response);
          this.setData({
            loading: false,
            loadingMore: false,
          });
          throw new Error(response.message || "获取充值记录失败");
        }
      } else {
        // 消费记录保持原有逻辑
        response = await AuthApi.getConsumeHistory({
          page: currentPage,
          pageSize: 20,
        });

        if (response.success && response.data) {
          const mappedRecords = response.data.records.map((item: any) => ({
            id: item.id,
            title: "商品消费",
            description: item.description || "茶叶购买",
            amount: item.amount,
            createTime: item.createTime,
            type: "consume" as const,
          }));

          let finalRecords;
          if (isLoadMore) {
            finalRecords = [...this.data.records, ...mappedRecords];
          } else {
            finalRecords = mappedRecords;
          }

          this.setData({
            records: finalRecords,
            totalAmount: response.data.totalAmount || 0,
            totalBonus: 0,
            hasMore: response.data.records.length === 20, // 简单判断是否有更多
            loading: false,
            loadingMore: false,
          });
        } else {
          throw new Error(response.message || "获取消费记录失败");
        }
      }
    } catch (err: any) {
      console.error("加载记录失败:", err);
      
      // 确保 loading 状态被重置
      this.setData({
        loading: false,
        loadingMore: false,
      });

      // 网络错误时使用模拟数据作为降级（仅在首次加载时）
      if (!isLoadMore) {
        // 静默处理错误
        const mockRecords = this.generateMockRecords();
        this.setData({
          records: mockRecords,
          hasMore: false,
        });
        this.calculateSummary();

        uiStore.showToast("网络错误，显示示例数据", "warning");
      } else {
        uiStore.showToast("加载失败", "error");
      }
    }
  },

  // 生成模拟数据
  generateMockRecords(): RecordItem[] {
    const { currentType } = this.data;

    if (currentType === "recharge") {
      return [
        {
          id: "1",
          title: "会员充值",
          description: "充值168送12元",
          amount: 168,
          bonus: 12,
          createTime: "2025-01-10 14:30:25",
          type: "recharge",
        },
        {
          id: "2",
          title: "会员充值",
          description: "充值98送5元",
          amount: 98,
          bonus: 5,
          createTime: "2025-01-08 10:15:30",
          type: "recharge",
        },
        {
          id: "3",
          title: "会员充值",
          description: "充值328送28元",
          amount: 328,
          bonus: 28,
          createTime: "2025-01-05 16:45:12",
          type: "recharge",
        },
      ];
    } else {
      return [
        {
          id: "1",
          title: "茶叶购买",
          description: "龙井茶叶 250g",
          amount: 129,
          createTime: "2025-01-12 09:20:15",
          type: "consume",
        },
        {
          id: "2",
          title: "茶具购买",
          description: "紫砂茶壶套装",
          amount: 288,
          createTime: "2025-01-10 15:35:40",
          type: "consume",
        },
        {
          id: "3",
          title: "茶叶购买",
          description: "普洱茶饼 357g",
          amount: 168,
          createTime: "2025-01-08 11:25:30",
          type: "consume",
        },
        {
          id: "4",
          title: "茶叶购买",
          description: "铁观音 100g",
          amount: 86,
          createTime: "2025-01-06 14:10:20",
          type: "consume",
        },
      ];
    }
  },

  // 计算统计数据
  calculateSummary() {
    const { records, currentType } = this.data;

    let totalAmount = 0;
    let totalBonus = 0;

    records.forEach((record) => {
      totalAmount += record.amount;
      if (currentType === "recharge" && record.bonus) {
        totalBonus += record.bonus;
      }
    });

    this.setData({
      totalAmount: totalAmount,
      totalBonus: totalBonus,
    });
  },

  // 加载更多记录
  loadMoreRecords() {
    const { hasMore, loadingMore } = this.data;

    if (!hasMore || loadingMore) {
      return;
    }

    this.loadRecords(true);
  },

  // 点击充值记录项（可以展示详情或支持操作）
  onRechargeRecordTap(e: any) {
    const index = e.currentTarget.dataset.index;
    const record = this.data.rechargeRecords[index];

    if (!record) {
      return;
    }

    // 如果支持取消，显示操作菜单
    if (record.canCancel) {
      wx.showActionSheet({
        itemList: ["取消订单", "查看详情"],
        success: (res) => {
          if (res.tapIndex === 0) {
            this.cancelRechargeOrder(record);
          } else if (res.tapIndex === 1) {
            this.showRechargeDetail(record);
          }
        },
      });
    } else {
      // 不支持取消，直接显示详情
      this.showRechargeDetail(record);
    }
  },

  // 取消充值订单
  async cancelRechargeOrder(record: RechargeRecord) {
    try {
      wx.showModal({
        title: "取消充值",
        content: `确认要取消充值订单 ${record.orderNo} 吗？`,
        success: async (res) => {
          if (res.confirm) {
            try {
              uiStore.showLoading("取消中...");

              // 调用取消充值订单API
              const cancelResponse = await AuthApi.cancelRecharge({
                orderNo: record.orderNo,
              });

              uiStore.hideLoading();

              if (cancelResponse.success) {
                uiStore.showToast(cancelResponse.data?.message || "订单已取消", "success");

                // 刷新列表
                this.loadRecords();
              } else {
                uiStore.showToast(cancelResponse.message || "取消失败", "error");
              }
            } catch (error: any) {
              uiStore.hideLoading();
              uiStore.showToast(error?.message || "取消失败", "error");
            }
          }
        },
      });
    } catch (error: any) {
      uiStore.hideLoading();
      uiStore.showToast("取消失败", "error");
    }
  },

  // 显示充值详情
  showRechargeDetail(record: RechargeRecord) {
    const content = [
      `订单号：${record.orderNo}`,
      `充值金额：${record.formattedAmount}`,
      `充值方式：${record.rechargeMethodDisplay}`,
      `订单状态：${record.statusDisplay}`,
      `创建时间：${record.createdAt}`,
      record.remark ? `备注：${record.remark}` : "",
      record.expiresAt ? `过期时间：${record.expiresAt}` : "",
    ]
      .filter(Boolean)
      .join("\r\n");

    wx.showModal({
      title: "充值详情",
      content: content,
      showCancel: false,
      confirmText: "知道了",
    });
  },
});
