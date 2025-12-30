// 模拟微信支付页面
import { uiStore } from "../../../../store/index";
import { userStore } from "../../../../store/user";
import { AuthApi } from "../../../../services/api/auth";

Page({
  data: {
    showModal: true,
    statusBarHeight: 0,
    displayAmount: "0.00",
    password: "",
    passwordLength: 0,
    inputFocus: true,
    isPaying: false,
    // 页面参数
    orderNo: "",
    amount: 0,
    bonus: 0,
  },

  onLoad(options: any) {
    // 获取状态栏高度
    const systemInfo = wx.getSystemInfoSync();
    this.setData({
      statusBarHeight: systemInfo.statusBarHeight || 20,
    });

    // 获取传入的参数
    const { orderNo, amount, bonus } = options;
    if (!orderNo || !amount) {
      uiStore.showToast("支付参数错误", "error");
      setTimeout(() => wx.navigateBack(), 1500);
      return;
    }

    this.setData({
      orderNo,
      amount: parseFloat(amount),
      bonus: parseFloat(bonus || 0),
      displayAmount: parseFloat(amount).toFixed(2),
    });
  },

  // 数字键盘点击
  onKeyTap(e: any) {
    const key = e.currentTarget.dataset.key;
    if (this.data.passwordLength >= 6) return;

    const newPassword = this.data.password + key;
    this.setData({
      password: newPassword,
      passwordLength: newPassword.length,
    });

    // 输入满6位自动提交
    if (newPassword.length === 6) {
      this.submitPayment();
    }
  },

  // 删除键点击
  onDeleteTap() {
    if (this.data.passwordLength === 0) return;

    const newPassword = this.data.password.slice(0, -1);
    this.setData({
      password: newPassword,
      passwordLength: newPassword.length,
    });
  },

  // 密码输入（隐藏input）
  onPasswordInput(e: any) {
    const value = e.detail.value;
    this.setData({
      password: value,
      passwordLength: value.length,
    });

    // 输入满6位自动提交
    if (value.length === 6) {
      this.submitPayment();
    }
  },

  // 提交支付
  async submitPayment() {
    const { orderNo, password } = this.data;

    // 简单验证密码（mock场景，任意6位数字都可以）
    if (password.length !== 6) {
      uiStore.showToast("请输入6位支付密码", "warning");
      return;
    }

    this.setData({ isPaying: true });

    try {
      // 调用mock充值成功接口
      const res = await AuthApi.mockRechargeSuccess({ orderNo });

      this.setData({ isPaying: false });

      if (res.success) {
        // 刷新用户信息
        this.refreshUserProfile();

        // 显示成功提示
        uiStore.showToast("支付成功", "success");

        // 延迟返回上一页
        setTimeout(() => {
          // 返回充值页面，传递成功标记
          const pages = getCurrentPages();
          if (pages.length >= 2) {
            const prevPage = pages[pages.length - 2] as any;
            if (prevPage && prevPage.onPaymentSuccess) {
              prevPage.onPaymentSuccess();
            }
          }
          wx.navigateBack();
        }, 1500);
      } else {
        throw new Error(res.message || "支付失败");
      }
    } catch (err: any) {
      this.setData({ isPaying: false });
      uiStore.showToast(err?.message || "支付失败", "error");

      // 清空密码重新输入
      this.setData({
        password: "",
        passwordLength: 0,
      });
    }
  },

  // 刷新用户信息
  async refreshUserProfile() {
    try {
      const profileRes = await AuthApi.getUserProfile();
      if (profileRes.success && profileRes.data) {
        userStore.setUser(profileRes.data);
      }
    } catch (err) {
      // 静默处理
    }
  },

  // 取消支付
  async onCancel() {
    const result = await uiStore.showModal({
      title: "确认取消",
      content: "确定要取消本次支付吗？",
    });

    if (result.confirm) {
      // 取消充值订单
      this.cancelOrder();
    }
  },

  // 取消订单
  async cancelOrder() {
    const { orderNo } = this.data;
    if (orderNo) {
      try {
        await AuthApi.cancelRecharge({ orderNo });
      } catch (err) {
        // 静默处理
      }
    }
    wx.navigateBack();
  },

  // 忘记密码
  onForgetPassword() {
    uiStore.showToast("请前往微信设置找回密码", "info");
  },
});
