// pages/recharge/recharge.ts
import { uiStore } from "../../../../store/index";
import { userStore } from "../../../../store/user";
import { AuthApi } from "../../../../services/api/auth";
import { PolicyApi } from "../../../../services/api/policies";
import type { ApiResponse } from "../../../../types/api";
import type { UserProfileResponse } from "../../../../services/api/auth";
import type { PolicyListResponse, PolicyListItem } from "../../../../services/api/policies";
import { formatMoney } from "../../../../utils/formatters";

Page({
  data: {
    formattedBalance: "¥0.00", // 格式化的账户余额
    selectedAmount: 0, // 选中的充值金额
    selectedBonus: 0, // 选中档位的赠送金额
    agreed: false, // 是否同意协议
    useMockPayment: true, // 是否使用模拟支付（开发测试用）
    rechargeOptions: [
      { amount: 98, bonus: 5, description: "送5元" },
      { amount: 168, bonus: 12, description: "送12元", recommended: true },
      { amount: 328, bonus: 28, description: "送28元" },
      { amount: 648, bonus: 78, description: "送78元" },
    ],
    // 充值协议相关
    policyList: [] as PolicyListItem[], // 充值协议列表
    policyListLoading: false, // 协议加载状态
  },

  onLoad() {
    // 设置当前页面
    uiStore.setCurrentPage("/pages/recharge/recharge");

    // 检查登录状态
    if (!userStore.isLoggedIn) {
      wx.navigateBack();
      return;
    }

    // 初始化页面数据
    this.initPageData();

    // 加载充值协议
    this.loadRechargePolicies();

    // 获取最新用户信息
    this.fetchUserProfile();
  },

  onUnload() {
    // 页面卸载时的清理逻辑（如果需要的话）
  },

  // 初始化页面数据
  initPageData() {
    this.updateBalanceDisplay();
  },

  // 获取格式化的余额
  getFormattedBalance() {
    const user = userStore.user;
    if (user && user.accountBalance !== undefined && user.accountBalance !== null) {
      return formatMoney(user.accountBalance);
    }
    return "¥0.00";
  },

  // 更新余额显示
  updateBalanceDisplay() {
    const formattedBalance = this.getFormattedBalance();
    this.setData({
      formattedBalance: formattedBalance,
    });
  },

  // 获取用户详细信息
  async fetchUserProfile() {
    try {
      uiStore.showLoading("获取账户信息...");

      const profileRes: ApiResponse<UserProfileResponse> = await AuthApi.getUserProfile();

      uiStore.hideLoading();

      if (!profileRes.success || !profileRes.data) {
        throw new Error(profileRes.message || "获取用户信息失败");
      }

      // 更新用户数据到store
      userStore.setUser(profileRes.data);

      // 更新余额显示
      this.updateBalanceDisplay();
    } catch (err: any) {
      // 静默处理错误
      uiStore.hideLoading();
      uiStore.showToast("获取账户信息失败", "error");
    }
  },

  // 选择充值金额
  selectAmount(e: any) {
    const { amount, bonus } = e.currentTarget.dataset;

    this.setData({
      selectedAmount: parseInt(amount),
      selectedBonus: parseInt(bonus),
    });
  },

  // 加载充值协议
  async loadRechargePolicies() {
    this.setData({ policyListLoading: true });

    try {
      const response: ApiResponse<PolicyListResponse> = await PolicyApi.getPolicyList("recharge");

      if (!response.success || !response.data) {
        throw new Error(response.message || "获取充值协议失败");
      }

      // 根据新的API返回结构，协议列表在data.policies中
      const policyList = response.data.policies || [];

      // 只显示激活的协议
      const activePolicies = policyList.filter((policy) => policy.isActive === 1);

      this.setData({
        policyList: activePolicies,
        policyListLoading: false,
      });
    } catch (error: any) {
      // 静默处理错误
      this.setData({
        policyList: [],
        policyListLoading: false,
      });
      // 显示默认协议文本，不影响用户操作
      // 静默处理错误
      // 统一错误提示，与登录引导页保持一致
      wx.showToast({
        title: "协议加载失败",
        icon: "none",
        duration: 2000,
      });
    }
  },

  // 切换协议同意状态
  toggleAgreement() {
    this.setData({
      agreed: !this.data.agreed,
    });
  },

  // 点击协议链接
  onPolicyTap(e: any) {
    const { id, title } = e.currentTarget.dataset;
    if (!id || !title) {
      // 静默处理错误
      return;
    }

    // 跳转到协议详情页面
    wx.navigateTo({
      url: `/subpackages/policy/pages/policy-detail/policy-detail?id=${id}&type=recharge&title=${encodeURIComponent(title)}`,
    });
  },

  // 显示充值历史
  showRechargeHistory() {
    wx.navigateTo({
      url: "/subpackages/user/pages/recharge-history/recharge-history?type=recharge",
    });
  },

  // 显示消费记录
  showConsumeHistory() {
    wx.navigateTo({
      url: "/subpackages/user/pages/recharge-history/recharge-history?type=consume",
    });
  },

  // 执行充值
  proceedRecharge() {
    const { selectedAmount, agreed, policyListLoading } = this.data;

    // 协议还在加载中，阻止操作
    if (policyListLoading) {
      wx.showToast({
        title: "协议加载中，请稍候",
        icon: "none",
      });
      return;
    }

    if (!agreed) {
      uiStore.showToast("请先同意充值协议", "warning");
      return;
    }

    if (!selectedAmount) {
      uiStore.showToast("请选择充值金额", "warning");
      return;
    }

    // 显示充值确认弹窗
    this.showRechargeConfirm();
  },

  // 显示充值确认弹窗
  showRechargeConfirm() {
    const { selectedAmount, selectedBonus } = this.data;

    const content = `确认充值￥${selectedAmount}${selectedBonus > 0 ? `（赠送￥${selectedBonus}）` : ""}？`;

    uiStore.showModal({
      title: "充值确认",
      content: content,
      onConfirm: () => {
        this.executeRecharge();
      },
    });
  },

  // 执行充值操作
  async executeRecharge() {
    const { selectedAmount, selectedBonus, useMockPayment } = this.data;
    let orderNo: string | null = null;

    try {
      uiStore.showLoading("创建充值订单...");

      // 创建充值订单
      const rechargeResponse = await AuthApi.createRecharge({
        amount: selectedAmount,
        rechargeMethod: "wechat_pay",
      });

      if (!rechargeResponse.success || !rechargeResponse.data) {
        throw new Error(rechargeResponse.message || "创建充值订单失败");
      }

      // 根据实际返回的数据结构，orderNo 和 paymentInfo 在 data 的顶层
      const { orderNo: responseOrderNo, paymentInfo } = rechargeResponse.data;
      orderNo = responseOrderNo;

      if (!orderNo) {
        throw new Error("订单号获取失败");
      }

      uiStore.hideLoading();

      // 根据配置决定使用真实支付还是模拟支付
      if (useMockPayment) {
        // 跳转到模拟支付页面
        wx.navigateTo({
          url: `/subpackages/user/pages/mock-payment/mock-payment?orderNo=${orderNo}&amount=${selectedAmount}&bonus=${selectedBonus}`,
        });
      } else {
        // 真实微信支付流程
        if (!paymentInfo) {
          throw new Error("支付信息获取失败");
        }

        uiStore.showLoading("调起微信支付...");

        // 调起微信支付
        await this.requestWechatPayment(paymentInfo);

        uiStore.hideLoading();
        uiStore.showToast("充值成功", "success");

        // 刷新用户信息
        setTimeout(() => {
          this.fetchUserProfile();
        }, 1000);
      }
    } catch (err: any) {
      uiStore.hideLoading();

      // 无论因为何种原因失败，只要有订单号就立即调用取消充值接口（仅非mock模式）
      if (orderNo && !useMockPayment) {
        try {
          await AuthApi.cancelRecharge({ orderNo });
          console.log("订单已取消:", orderNo);
        } catch (cancelErr: any) {
          // 取消订单失败，静默处理，不影响错误提示
          console.error("取消订单失败:", cancelErr);
        }
      }

      // 根据错误类型显示不同的提示
      if (err?.message === "用户取消支付") {
        uiStore.showToast("已取消充值", "info");
      } else {
        uiStore.showToast(err?.message || "充值失败", "error");
      }
    }
  },

  // 支付成功回调（从mock-payment页面返回时调用）
  onPaymentSuccess() {
    uiStore.showToast("充值成功", "success");
    // 刷新用户信息
    setTimeout(() => {
      this.fetchUserProfile();
    }, 500);
  },

  // 调起微信支付
  async requestWechatPayment(paymentInfo: any): Promise<void> {
    return new Promise((resolve, reject) => {
      // 确保支付参数存在
      // 后端返回的是 packageValue，需要映射为 package
      const packageValue = paymentInfo.packageValue || paymentInfo.package;
      const paySign = paymentInfo.paySign || paymentInfo.sign;

      if (!paymentInfo || !paymentInfo.timeStamp || !paymentInfo.nonceStr || !packageValue || !paySign) {
        console.error("支付参数检查失败:", {
          timeStamp: paymentInfo?.timeStamp,
          nonceStr: paymentInfo?.nonceStr,
          packageValue: packageValue,
          paySign: paySign,
          paymentInfo: paymentInfo,
        });
        reject(new Error("支付参数不完整"));
        return;
      }

      wx.requestPayment({
        timeStamp: paymentInfo.timeStamp,
        nonceStr: paymentInfo.nonceStr,
        package: packageValue,
        signType: paymentInfo.signType || "MD5",
        paySign: paySign,
        success: () => {
          resolve();
        },
        fail: (error) => {
          // 用户取消支付
          if (error.errMsg === "requestPayment:fail cancel") {
            reject(new Error("用户取消支付"));
          } else {
            reject(new Error(`支付失败：${error.errMsg || "请重试"}`));
          }
        },
      });
    });
  },

});
