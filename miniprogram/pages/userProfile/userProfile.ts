// pages/userProfile/userProfile.ts
import { updateTabBarSelected } from "../../utils/tabbar";
import userStore, { UserInfo } from "../../store/user";
import { AuthApi } from "../../services/api/auth";

Page({
  /**
   * 页面的初始数据
   */
  data: {
    // 默认头像
    defaultAvatar:
      "https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0",

    // 用户信息
    userInfo: null as UserInfo | null,

    // 登录状态
    isLoggedIn: false,

    // 取消订阅函数
    unsubscribe: null as (() => void) | null,

    // 会员卡数据
    membershipCards: [
      {
        id: 1,
        type: "bronze",
        title: "青铜会员",
        level: "BRONZE",
        description: "基础会员权益",
        benefits: ["9.5折优惠", "生日特惠", "积分加速"],
      },
      {
        id: 2,
        type: "silver",
        title: "白银会员",
        level: "SILVER",
        description: "进阶会员权益",
        benefits: ["9折优惠", "专属客服", "免费升级", "生日礼包"],
      },
      {
        id: 3,
        type: "gold",
        title: "黄金会员",
        level: "GOLD",
        description: "尊享会员权益",
        benefits: ["8.5折优惠", "VIP专线", "免费升级", "生日礼包", "专属活动"],
      },
    ],

    // 功能列表
    functionList: [
      {
        id: 1,
        icon: "user",
        title: "个人信息",
        description: "修改个人资料",
      },
      {
        id: 2,
        icon: "location",
        title: "地址管理",
        description: "管理收货地址",
      },
      {
        id: 3,
        icon: "ticket",
        title: "卡券管理",
        description: "查看优惠券和礼品卡",
      },
      {
        id: 4,
        icon: "lock-on",
        title: "隐私协议",
        description: "查看隐私政策",
      },
      {
        id: 5,
        icon: "setting",
        title: "设置",
        description: "应用设置",
      },
    ],
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad() {
    console.log("UserProfile page onLoad");
    this.initUserStore();
  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {
    console.log("UserProfile page onReady");
    // @ts-ignore
    updateTabBarSelected(this, "/pages/userProfile/userProfile");
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    console.log("UserProfile page onShow");
    // @ts-ignore
    updateTabBarSelected(this, "/pages/userProfile/userProfile");
  },

  /**
   * 初始化用户状态管理
   */
  initUserStore() {
    // 从本地存储恢复用户状态
    userStore.loadFromStorage();

    // 订阅用户状态变化
    const unsubscribe = userStore.subscribe((state) => {
      this.setData({
        isLoggedIn: state.isLoggedIn,
        userInfo: state.userInfo,
      });
    });

    // 保存取消订阅函数
    this.setData({
      unsubscribe: unsubscribe,
    });

    // 设置初始状态
    const state = userStore.getState();
    this.setData({
      isLoggedIn: state.isLoggedIn,
      userInfo: state.userInfo,
    });
  },

  /**
   * 会员卡点击事件
   */
  onCardTap(e: any) {
    const card = e.currentTarget.dataset.card;
    console.log("TODO: 展开会员卡详情", card);
    wx.showToast({
      title: `查看${card.title}详情`,
      icon: "none",
    });
  },

  /**
   * 头像点击事件 - 触发登录流程
   */
  onAvatarTap() {
    console.log("头像被点击了！");
    console.log("当前登录状态:", this.data.isLoggedIn);

    if (this.data.isLoggedIn) {
      console.log("TODO: 更换头像");
      wx.showToast({
        title: "更换头像功能开发中",
        icon: "none",
      });
    } else {
      console.log("显示登录提示");
      wx.showToast({
        title: "请点击下方按钮授权手机号登录",
        icon: "none",
        duration: 2000,
      });
    }
  },

  /**
   * 获取手机号回调
   */
  onGetPhoneNumber(e: any) {
    console.log("手机号授权结果:", e);

    if (e.detail.errMsg === "getPhoneNumber:ok") {
      // 用户同意授权
      wx.showLoading({
        title: "登录中...",
      });

      // 获取微信登录code
      wx.login({
        success: (loginRes) => {
          if (loginRes.code) {
            this.loginWithCode(loginRes.code);
          } else {
            wx.hideLoading();
            wx.showToast({
              title: "获取登录凭证失败",
              icon: "none",
            });
          }
        },
        fail: () => {
          wx.hideLoading();
          wx.showToast({
            title: "登录失败",
            icon: "none",
          });
        },
      });
    } else {
      // 用户拒绝授权
      wx.showToast({
        title: "需要手机号授权才能登录",
        icon: "none",
      });
    }
  },

  /**
   * 使用code进行登录
   */
  async loginWithCode(code: string) {
    try {
      const response = await AuthApi.wechatLogin({ code });

      if (response.success && response.data) {
        // 登录成功，更新用户状态
        userStore.setLoginState(response.data);

        wx.hideLoading();
        wx.showToast({
          title: "登录成功",
          icon: "success",
        });
      } else {
        throw new Error(response.message || "登录失败");
      }
    } catch (error: any) {
      // 确保hideLoading被调用
      try {
        wx.hideLoading();
      } catch (e) {
        console.log("hideLoading调用失败:", e);
      }

      console.error("登录失败:", error);

      // 根据错误类型显示不同的提示
      if (error.errMsg && error.errMsg.includes("url not in domain list")) {
        // 域名校验错误已经在request.ts中处理了
        return;
      }

      wx.showToast({
        title: error.message || "登录失败",
        icon: "none",
      });
    }
  },

  /**
   * 功能项点击事件
   */
  onFunctionTap(e: any) {
    const func = e.currentTarget.dataset.function;
    console.log("TODO: 跳转到", func.title, "页面");
    wx.showToast({
      title: `${func.title}功能开发中`,
      icon: "none",
    });
  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {},

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {
    // 取消订阅
    const unsubscribe = this.data.unsubscribe;
    if (unsubscribe) {
      unsubscribe();
    }
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {},

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {},

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {},
});
