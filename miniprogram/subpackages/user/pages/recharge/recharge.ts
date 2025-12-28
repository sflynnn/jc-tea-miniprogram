// pages/recharge/recharge.ts
import { uiStore } from "../../../../store/index";
import { userStore } from "../../../../store/user";
import { AuthApi } from "../../../../services/api/auth";
import { PolicyApi } from "../../../../services/api/policies";
import type { ApiResponse } from "../../../../types/api";
import type { UserProfileResponse, RechargeMethodItem, RechargeSummaryResponse } from "../../../../services/api/auth";
import type { PolicyListResponse, PolicyListItem } from "../../../../services/api/policies";
import { formatMoney } from "../../../../utils/formatters";

Page({
  data: {
    formattedBalance: "¥0.00", // 格式化的账户余额
    selectedAmount: 0, // 选中的充值金额（支付金额）
    selectedBonus: 0, // 选中档位的赠送金额
    customAmount: "", // 自定义金额输入
    customAmountSelected: false, // 是否选择了自定义金额
    calculatedBonus: 0, // 计算出的赠送金额（用于自定义金额）
    agreed: false, // 是否同意协议
    useMockPayment: false, // 是否使用模拟支付（开发测试用）。设为 false 将调用真实微信支付
    rechargeOptions: [] as Array<any>, // 从接口加载的充值档次
    // 充值方式与汇总
    rechargeMethods: [] as RechargeMethodItem[],
    methodsLoading: false,
    rechargeSummary: null as RechargeSummaryResponse | null,
    summaryLoading: false,
    // 充值协议相关
    policyList: [] as PolicyListItem[], // 充值协议列表
    policyListLoading: false, // 协议加载状态
    // 充值确认对话框
    showRechargeDialog: false, // 是否显示充值确认对话框
    rechargeDialogContent: "", // 对话框内容
    rechargeDialogConfirmBtn: "确认充值",
    rechargeDialogCancelBtn: "取消",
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
    // 加载充值档次
    this.loadRechargePackages();
    // 加载充值方式与汇总信息
    this.loadRechargeMethods();
    this.loadRechargeSummary();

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

  // 选择充值金额（固定档位）
  selectAmount(e: any) {
    const { amount, bonus } = e.currentTarget.dataset;
    const parsedAmount = parseFloat(amount) || 0;
    const parsedBonus = parseFloat(bonus) || 0;

    this.setData({
      selectedAmount: parsedAmount,
      selectedBonus: parsedBonus,
      customAmount: "",
      customAmountSelected: false,
      calculatedBonus: 0,
    });
  },

  // 自定义金额输入
  onCustomAmountInput(e: any) {
    const value = e.detail.value;
    // 只允许输入数字和小数点
    const numericValue = value.replace(/[^\d.]/g, "");
    // 限制小数点后两位
    const parts = numericValue.split(".");
    let formattedValue = parts[0];
    if (parts.length > 1) {
      formattedValue += "." + parts[1].slice(0, 2);
    }

    const amount = parseFloat(formattedValue) || 0;
    const bonus = this.calculateBonus(amount);

    this.setData({
      customAmount: formattedValue,
      customAmountSelected: formattedValue !== "",
      calculatedBonus: bonus,
    });

    // 如果输入了自定义金额，更新选中的金额
    if (amount > 0) {
      this.setData({
        selectedAmount: amount,
        selectedBonus: bonus,
      });
    } else {
      this.setData({
        selectedAmount: 0,
        selectedBonus: 0,
      });
    }
  },

  // 自定义金额输入框获得焦点
  onCustomAmountFocus() {
    // 不需要清除固定档位的选中状态，等用户输入后再更新
  },

  // 自定义金额输入框失去焦点
  onCustomAmountBlur() {
    const { customAmount } = this.data;
    const amount = parseFloat(customAmount) || 0;

    // 验证金额
    if (amount > 0 && amount < 1) {
      uiStore.showToast("充值金额不能小于1元", "warning");
      this.setData({
        customAmount: "",
        customAmountSelected: false,
        selectedAmount: 0,
        selectedBonus: 0,
        calculatedBonus: 0,
      });
      return;
    }

    if (amount > 0) {
      const bonus = this.calculateBonus(amount);
      this.setData({
        selectedAmount: amount,
        selectedBonus: bonus,
        calculatedBonus: bonus,
      });
    }
  },

  // 根据充值金额计算赠送金额
  // 如果匹配固定档位，返回对应的赠送金额；否则返回0（自定义金额无赠送）
  calculateBonus(amount: number): number {
    const { rechargeOptions } = this.data;
    const option = rechargeOptions.find((opt) => Number(opt.amount) === Number(amount));
    return option ? Number(option.bonus || 0) : 0;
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
      uiStore.showToast("协议加载失败", "error");
    }
  },

  // 加载充值档次列表（从后端新接口获取）
  async loadRechargePackages() {
    try {
      uiStore.showLoading("加载充值档次...");
      const resp = await AuthApi.getRechargePackages();
      uiStore.hideLoading();

      if (!resp || !resp.success || !resp.data) {
        throw new Error(resp?.message || "获取充值档次失败");
      }

      const list = resp.data.list || [];
      // 映射为页面使用的结构
      const options = list.map((p: any) => {
        const payAmount = parseFloat(String(p.payAmount || p.pay_amount || 0)) || 0;
        const bonusAmount = parseFloat(String(p.bonusAmount || p.bonus_amount || 0)) || 0;
        return {
          id: p.id,
          name: p.name,
          amount: payAmount,
          bonus: bonusAmount,
          totalAmount: parseFloat(String(p.totalAmount || p.total_amount || payAmount + bonusAmount)) || 0,
          isCustom: Number(p.isCustom || p.is_custom || 0),
          minAmount: p.minAmount ? parseFloat(String(p.minAmount)) : null,
          maxAmount: p.maxAmount ? parseFloat(String(p.maxAmount)) : null,
          description: p.description || "",
          icon: p.icon || "",
          tag: p.tag || "",
        };
      });

      this.setData({
        rechargeOptions: options,
      });
    } catch (error: any) {
      uiStore.hideLoading();
      this.setData({
        rechargeOptions: [],
      });
      uiStore.showToast("充值档次加载失败", "error");
      console.error("loadRechargePackages error:", error);
    }
  },

  // 加载充值方式
  async loadRechargeMethods() {
    this.setData({ methodsLoading: true });
    try {
      const resp = await AuthApi.getRechargeMethods();
      if (resp && resp.success && resp.data) {
        // 过滤：不需要支付宝支付方式（alipay）
        const methods = (resp.data.methods || []).filter(
          (m: any) => String(m.key).toLowerCase() !== "alipay"
        );
        this.setData({
          rechargeMethods: methods,
          methodsLoading: false,
        });
      } else {
        this.setData({ rechargeMethods: [], methodsLoading: false });
      }
    } catch (error: any) {
      this.setData({ rechargeMethods: [], methodsLoading: false });
      console.warn("loadRechargeMethods error:", error);
    }
  },

  // 加载充值汇总信息
  async loadRechargeSummary() {
    this.setData({ summaryLoading: true });
    try {
      const resp = await AuthApi.getRechargeSummary();
      if (resp && resp.success && resp.data) {
        this.setData({
          rechargeSummary: resp.data,
          summaryLoading: false,
        });
      } else {
        this.setData({ rechargeSummary: null, summaryLoading: false });
      }
    } catch (error: any) {
      this.setData({ rechargeSummary: null, summaryLoading: false });
      console.warn("loadRechargeSummary error:", error);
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
      uiStore.showToast("协议加载中，请稍候", "info");
      return;
    }

    if (!agreed) {
      uiStore.showToast("请先同意充值协议", "warning");
      return;
    }

    if (!selectedAmount || selectedAmount < 1) {
      uiStore.showToast("请选择充值金额（最低1元）", "warning");
      return;
    }

    // 显示充值确认弹窗
    this.showRechargeConfirm();
  },

  // 显示充值确认弹窗
  showRechargeConfirm() {
    const { selectedAmount, selectedBonus } = this.data;
    const totalAmount = selectedAmount + selectedBonus; // 实际到账金额

    let content = "";
    if (selectedBonus > 0) {
      content = `支付金额：￥${selectedAmount.toFixed(2)}\n赠送金额：￥${selectedBonus.toFixed(2)}\n实际到账：￥${totalAmount.toFixed(2)}`;
    } else {
      content = `充值金额：￥${selectedAmount.toFixed(2)}`;
    }

    this.setData({
      showRechargeDialog: true,
      rechargeDialogContent: content,
    });
  },

  // 确认充值
  onConfirmRecharge() {
    this.setData({
      showRechargeDialog: false,
    });
    this.executeRecharge();
  },

  // 取消充值确认
  onCancelRecharge() {
    this.setData({
      showRechargeDialog: false,
    });
  },

  // 执行充值操作
  async executeRecharge() {
    const { selectedAmount, selectedBonus, useMockPayment } = this.data;
    let orderNo: string | null = null;

    try {
      uiStore.showLoading("创建充值订单...");

      // 实际到账金额 = 支付金额 + 赠送金额
      // 传递给后端的amount应该是用户实际到账的金额（包含赠送）
      const totalAmount = selectedAmount + selectedBonus;

      // 创建充值订单
      const rechargeResponse = await AuthApi.createRecharge({
        amount: totalAmount,
        rechargeMethod: "wechat_pay",
      });

      if (!rechargeResponse.success || !rechargeResponse.data) {
        throw new Error(rechargeResponse.message || "创建充值订单失败");
      }

      // 根据实际返回的数据结构，orderNo 和支付参数可能在不同字段，兼容 wechatParams/payInfo/paymentInfo 等字段
      const respData: any = rechargeResponse.data;
      const responseOrderNo = respData.orderNo || respData.order?.orderNo || respData.order_no;
      const paymentInfo = respData.paymentInfo || respData.payInfo || respData.wechatParams || respData.payment?.wechatParams;
      orderNo = responseOrderNo;

      if (!orderNo) {
        throw new Error("订单号获取失败");
      }

      uiStore.hideLoading();

      // 根据配置决定使用真实支付还是模拟支付
      if (useMockPayment) {
        // 跳转到模拟支付页面（传递支付金额和赠送金额）
        wx.navigateTo({
          url: `/subpackages/user/pages/mock-payment/mock-payment?orderNo=${orderNo}&amount=${selectedAmount}&bonus=${selectedBonus}&totalAmount=${totalAmount}`,
        });
      } else {
        // 真实微信支付流程
        if (!paymentInfo) {
          throw new Error("支付信息获取失败（后端需返回 wechatParams 或 payInfo）");
        }

        uiStore.showLoading("调起微信支付...");

        // 调起微信支付（客户端成功只表示调用成功，最终结果需向后端确认）
        await this.requestWechatPayment(paymentInfo);

        // 给用户反馈：支付已完成，开始确认结果
        uiStore.showToast("支付已完成，正在确认支付结果...", "success");

        // 调用后端查询订单状态以确认支付结果（最多轮询3次）
        uiStore.showLoading("确认支付结果...");
        let confirmed = false;
        let transactionIdVar: string | undefined = undefined;
        try {
          for (let i = 0; i < 3; i++) {
            const statusRes = await AuthApi.getRechargeStatus({ orderNo });
            console.log("getRechargeStatus response:", statusRes);
            if (statusRes.success && statusRes.data) {
              const sAny: any = statusRes.data.status;
              if (statusRes.data.transactionId) {
                transactionIdVar = statusRes.data.transactionId;
              }
              // 规范为数字判断：1=待处理，2=成功，3=失败，4=已取消，5=已退款
              const numericStatus = Number(sAny);
              if (numericStatus === 2) {
                // 成功
                confirmed = true;
                break;
              }
              if (numericStatus === 3) {
                // 支付失败
                uiStore.showToast("支付失败", "error");
                break;
              }
              if (numericStatus === 4) {
                // 已取消
                uiStore.showToast("已取消支付", "info");
                break;
              }
              if (numericStatus === 5) {
                // 已退款（极少出现）
                uiStore.showToast("已退款", "info");
                break;
              }
              // 若为 1 或其他未明确状态，继续轮询
            }
            // 若仍为 pending/processing，短等待后重试
            if (i < 2) {
              await new Promise((r) => setTimeout(r, 1000));
            }
          }
        } finally {
          uiStore.hideLoading();
        }

        if (confirmed) {
          uiStore.showToast("充值成功", "success");

          // 弹窗提示支付成功，显示订单号、金额和交易号（如有）
          const modalContentLines = [
            `订单号：${orderNo}`,
            `金额：${String(totalAmount).startsWith("¥") ? totalAmount : `¥${totalAmount.toFixed ? totalAmount.toFixed(2) : totalAmount}`}`,
          ];
          // 若后端返回了 transactionId，则显示
          if (transactionIdVar) {
            modalContentLines.push(`交易号：${transactionIdVar}`);
          }

          // 确保使用全局 loading（兼容性：隐藏全局 loading）
          uiStore.hideLoading();

          // 使用全局 uiStore 的 toast 提示（并兼容性调用原生 toast 作为兜底）
          const toastMessage = `充值成功 ${typeof totalAmount === "number" ? `¥${totalAmount.toFixed(2)}` : totalAmount}`;
          uiStore.showToast(toastMessage, "success");

          // 可选：记录交易号到日志
          if (transactionIdVar) {
            console.log("充值交易号:", transactionIdVar);
          }

          // 刷新用户信息
          setTimeout(() => {
            this.fetchUserProfile();
          }, 500);
        } else {
          // 如果未确认成功，提示用户支付已发起并等待后端回调确认
          uiStore.showToast("支付已发起，正在确认中，请稍候查看充值记录或联系客服", "info");
        }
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

      if (
        !paymentInfo ||
        !paymentInfo.timeStamp ||
        !paymentInfo.nonceStr ||
        !packageValue ||
        !paySign
      ) {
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
