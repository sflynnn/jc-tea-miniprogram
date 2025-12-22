// pages/recharge-history/recharge-history.ts
import { uiStore } from "../../../../store/index";
import { userStore } from "../../../../store/user";
import {
  AuthApi,
  type RechargeRecord,
  type RechargeRecordsSummary,
  type PaymentRecord,
  type PaymentRecordsParams,
} from "../../../../services/api/auth";
import { formatMoney } from "../../../../utils/formatters";

// 精度安全的金额计算函数
function safeAddMoney(amounts: number[]): number {
  // 将所有金额转换为分（整数），进行累加，最后转换回元
  const totalInCents = amounts.reduce((sum, amount) => {
    return sum + Math.round(amount * 100);
  }, 0);

  // 转换回元，并保留两位小数
  return totalInCents / 100;
}

// 格式化金额显示，确保精度正确
function formatAmount(amount: number): string {
  // 使用toFixed确保两位小数，并移除末尾的0
  return amount.toFixed(2).replace(/\.?0+$/, "");
}

// 获取消费记录状态显示信息
function getConsumeStatusInfo(status: string): { display: string; color: string; icon: string } {
  const statusMap: Record<string, { display: string; color: string; icon: string }> = {
    pending: { display: "待处理", color: "#FF6B35", icon: "time" },
    success: { display: "成功", color: "#52C41A", icon: "check-circle" },
    failed: { display: "失败", color: "#FF4444", icon: "close-circle" },
    refunded: { display: "已退款", color: "#1890FF", icon: "undo" },
  };

  return statusMap[status] || { display: status, color: "#666666", icon: "shop" };
}

// 获取支付方式图标
function getPaymentMethodIcon(
  paymentMethod: string,
  type: "recharge" | "consume" = "consume"
): string {
  // 充值记录的支付方式映射
  const rechargeMethodMap: Record<string, string> = {
    wechat_pay: "logo-wechatpay-filled", // 微信支付
    alipay: "logo-alipay-circle-fill", // 支付宝
    bank_card: "creditcard", // 银行卡
    manual: "wallet", // 手工充值
    gift: "gift", // 赠送
    system: "setting", // 系统
  };

  // 消费记录的支付方式映射
  const consumeMethodMap: Record<string, string> = {
    wechat: "logo-wechatpay-filled", // 微信支付
    alipay: "logo-alipay-circle-fill", // 支付宝
    balance: "wallet", // 余额支付
    cash: "creditcard", // 现金
  };

  const methodMap = type === "recharge" ? rechargeMethodMap : consumeMethodMap;
  const icon = methodMap[paymentMethod] || "creditcard";
  console.log("支付方式图标映射:", { paymentMethod, type, icon });
  return icon;
}

interface RecordItem {
  id: string;
  title: string;
  description: string;
  amount: number;
  bonus?: number;
  createTime: string;
  type: "recharge" | "consume";
  originalData?: any; // 原始数据（充值记录或支付记录）
  statusDisplay?: string; // 状态显示文本
  statusColor?: string; // 状态颜色
  statusIcon?: string; // 状态图标
  paymentMethodIcon?: string; // 支付方式图标（仅消费记录）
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
    formattedTotalAmount: "0", // 格式化后的总金额
    // 筛选条件（仅对充值历史生效）
    filterDays: 30,
    filterRechargeMethod: "" as "" | "wechat_pay" | "bank_card" | "manual" | "gift" | "system",
    // 筛选弹窗相关
    showFilter: false, // 筛选弹窗显示状态
    // 消费记录筛选条件
    consumeFilterStatus: "" as "" | "pending" | "success" | "failed" | "refunded",
    consumeFilterMethod: "" as "" | "wechat" | "balance" | "cash",
    consumeShowFilter: false, // 消费记录筛选弹窗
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
        formattedTotalAmount: "0",
        totalBonus: 0,
        hasMore: false,
        currentPage: 1,
        totalPages: 0,
        totalCount: 0,
        // 切换到充值时重置筛选条件；切到消费时重置消费筛选条件
        ...(type === "recharge"
          ? {
              filterDays: 30,
              filterRechargeMethod: "",
              showFilter: false,
            }
          : {
              consumeFilterStatus: "",
              consumeFilterMethod: "",
              consumeShowFilter: false,
            }),
      });

      this.updatePageTitle();
      this.loadRecords();
    }
  },

  // 显示筛选弹窗
  onShowFilter() {
    if (this.data.currentType !== "recharge") return;
    this.setData({ showFilter: true });
  },

  // 隐藏筛选弹窗
  onHideFilter() {
    this.setData({ showFilter: false });
  },

  // 选择时间范围
  onSelectDays(e: any) {
    const days = parseInt(e.currentTarget.dataset.days);
    this.setData({
      filterDays: days,
      currentPage: 1,
    });
    this.onHideFilter();
    uiStore.showLoading("筛选中...");
    this.loadRecords(false).finally(() => {
      uiStore.hideLoading();
    });
  },

  // 选择充值方式
  onSelectRechargeMethod(e: any) {
    const method = e.currentTarget.dataset.method || "";
    this.setData({
      filterRechargeMethod: method,
      currentPage: 1,
    });
    this.onHideFilter();
    uiStore.showLoading("筛选中...");
    this.loadRecords(false).finally(() => {
      uiStore.hideLoading();
    });
  },

  // 清除筛选
  onClearFilter() {
    this.setData({
      filterDays: 30,
      filterRechargeMethod: "",
      currentPage: 1,
    });
    this.onHideFilter();
    uiStore.showLoading("加载中...");
    this.loadRecords(false).finally(() => {
      uiStore.hideLoading();
    });
  },

  // 阻止弹窗关闭（点击内容区域时）
  preventClose() {
    // 空函数，阻止事件冒泡
  },

  // 显示消费记录筛选弹窗
  onShowConsumeFilter() {
    if (this.data.currentType !== "consume") return;
    this.setData({ consumeShowFilter: true });
  },

  // 隐藏消费记录筛选弹窗
  onHideConsumeFilter() {
    this.setData({ consumeShowFilter: false });
  },

  // 选择消费记录状态
  onSelectConsumeStatus(e: any) {
    const status = e.currentTarget.dataset.status || "";
    this.setData({
      consumeFilterStatus: status,
      currentPage: 1,
    });
    this.onHideConsumeFilter();
    uiStore.showLoading("筛选中...");
    this.loadRecords(false).finally(() => {
      uiStore.hideLoading();
    });
  },

  // 选择消费记录支付方式
  onSelectConsumeMethod(e: any) {
    const method = e.currentTarget.dataset.method || "";
    this.setData({
      consumeFilterMethod: method,
      currentPage: 1,
    });
    this.onHideConsumeFilter();
    uiStore.showLoading("筛选中...");
    this.loadRecords(false).finally(() => {
      uiStore.hideLoading();
    });
  },

  // 清除消费记录筛选
  onClearConsumeFilter() {
    this.setData({
      consumeFilterStatus: "",
      consumeFilterMethod: "",
      currentPage: 1,
    });
    this.onHideConsumeFilter();
    uiStore.showLoading("加载中...");
    this.loadRecords(false).finally(() => {
      uiStore.hideLoading();
    });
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
            // 状态信息
            statusDisplay: item.statusDisplay,
            statusColor: item.statusColor,
            statusIcon: item.statusIcon,
            // 支付方式图标
            paymentMethodIcon: getPaymentMethodIcon(item.rechargeMethod, "recharge"),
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

          const rechargeAmount = summary?.totalRechargeAmount || 0;
          this.setData({
            records: finalRecords,
            rechargeRecords: finalRechargeRecords,
            summary: summary,
            totalAmount: rechargeAmount,
            formattedTotalAmount: formatAmount(rechargeAmount),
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
        // 使用新的支付记录接口
        const paymentParams: PaymentRecordsParams = {
          page: currentPage,
          pageSize: 20,
          ordering: "-createdAt", // 默认按创建时间倒序
        };

        // 添加筛选条件
        if (this.data.consumeFilterStatus) {
          paymentParams.status = this.data.consumeFilterStatus as any;
        }
        if (this.data.consumeFilterMethod) {
          paymentParams.paymentMethod = this.data.consumeFilterMethod as any;
        }

        response = await AuthApi.getPaymentRecords(paymentParams);

        console.log("支付记录API响应:", response);

        if (response.success && response.data) {
          const { list, page, pageSize, total } = response.data;

          // 确保 list 是数组
          const paymentList = Array.isArray(list) ? list : [];

          console.log("支付记录数据:", {
            listLength: paymentList.length,
            page,
            total,
          });

          // 转换支付记录数据格式以兼容UI显示
          const mappedRecords = paymentList.map((item: PaymentRecord) => {
            const statusInfo = getConsumeStatusInfo(item.status);
            const paymentMethodIcon = getPaymentMethodIcon(item.paymentMethod, "consume");
            return {
              id: item.id.toString(),
              title: "商品消费",
              description: `支付单号：${item.paymentNo}${item.transactionId ? ` (${item.transactionId})` : ""}`,
              amount: parseFloat(item.amount),
              createTime: item.createdAt,
              type: "consume" as const,
              // 保存原始数据和状态信息
              originalData: item,
              statusDisplay: statusInfo.display,
              statusColor: statusInfo.color,
              statusIcon: statusInfo.icon,
              paymentMethodIcon: paymentMethodIcon,
            };
          });

          let finalRecords;
          if (isLoadMore) {
            // 加载更多时追加数据
            finalRecords = [...this.data.records, ...mappedRecords];
          } else {
            // 首次加载或刷新时替换数据
            finalRecords = mappedRecords;
          }

          // 计算总页数和是否有更多数据
          const totalPages = Math.ceil(total / pageSize);
          const hasMore = page < totalPages;

          console.log("设置消费记录数据:", {
            recordsLength: finalRecords.length,
            hasMore,
            loading: false,
          });

          // 计算总消费金额（使用精度安全的累加）
          const consumeAmounts = finalRecords
            .filter((record) => record.type === "consume")
            .map((record) => record.amount);
          const totalConsumeAmount = safeAddMoney(consumeAmounts);

          this.setData({
            records: finalRecords,
            totalAmount: totalConsumeAmount,
            formattedTotalAmount: formatAmount(totalConsumeAmount),
            totalBonus: 0,
            hasMore: hasMore,
            currentPage: page,
            totalPages: totalPages,
            totalCount: total,
            loading: false,
            loadingMore: false,
          });
        } else {
          console.error("获取支付记录失败:", response);
          this.setData({
            loading: false,
            loadingMore: false,
          });
          throw new Error(response.message || "获取支付记录失败");
        }
      }
    } catch (err: any) {
      console.error("加载记录失败:", err);

      // 确保 loading 状态被重置
      this.setData({
        loading: false,
        loadingMore: false,
      });

      // 显示错误提示
      uiStore.showToast("加载失败，请重试", "error");
    }
  },

  // 计算统计数据
  calculateSummary() {
    const { records, currentType } = this.data;

    // 使用精度安全的金额累加
    const allAmounts = records.map((record) => record.amount);
    const totalAmount = safeAddMoney(allAmounts);

    // 计算赠送金额（仅充值记录）
    let totalBonus = 0;
    if (currentType === "recharge") {
      const bonusAmounts = records.filter((record) => record.bonus).map((record) => record.bonus!);
      totalBonus = safeAddMoney(bonusAmounts);
    }

    this.setData({
      totalAmount: totalAmount,
      formattedTotalAmount: formatAmount(totalAmount),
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
      {
        const res = await uiStore.showModal({
        title: "取消充值",
        content: `确认要取消充值订单 ${record.orderNo} 吗？`,
        });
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
      }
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

    uiStore.showModal({
      title: "充值详情",
      content: content,
      showCancel: false,
      confirmText: "知道了",
    });
  },
});
