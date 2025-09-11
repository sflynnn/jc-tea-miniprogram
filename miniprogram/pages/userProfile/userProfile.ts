// pages/userProfile/userProfile.ts
import { StoreUtils } from "../../store/utils";
import { uiStore } from "../../store/index";
import { appStore } from "../../store/app";
import { userStore } from "../../store/user";
import { AuthApi } from "../../services/api/auth";
import type { ApiResponse } from "../../types/api";
import type { LoginResponse, UserProfileResponse } from "../../services/api/auth";

Page({
  data: {
    defaultAvatar:
      "https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0",
    isExpanded: false, // 控制浅色区域展开/收起状态
    blueSectionHeight: 0, // 蓝色区域的实际高度
    translateY: 0, // 浅色区域的动态位移值
    bottomSectionHeight: 0, // 浅色区域的动态高度
    memberDiscountText: '八', // 会员折扣文本
    showLoginModal: false, // 控制登录引导弹窗显示
    progressPercent: 0, // 经验条百分比（0-100）
    editingNickname: false, // 是否正在编辑昵称
    tempNickname: '', // 临时昵称（编辑时使用）
    showProfileCompleteModal: false, // 显示完善资料弹窗
    profileFormData: { // 完善资料表单数据
      avatarUrl: '',
      nickname: '',
    },
  },

  onLoad() {
    // 使用新的Store绑定工具
    (this as any).storeBindings = StoreUtils.createPageStoreBindings(this, {
      user: {
        user: "user",
        isLoggedIn: "isLoggedIn",
        accessToken: "accessToken",
        refreshToken: "refreshToken",
      },
      ui: {
        loading: "loading",
        networkStatus: "networkStatus",
      },
      actions: {
        user: {
          setUser: "setUser",
          clearUser: "clearUser",
          setAuth: "setAuth",
        },
        ui: {
          showLoading: "showLoading",
          hideLoading: "hideLoading",
          showToast: "showToast",
        },
      },
    });

    // 设置当前页面
    uiStore.setCurrentPage('/pages/userProfile/userProfile');

    // 检查登录状态并调整页面高度
    this.checkLoginStatusAndAdjustLayout();
    
    // 更新折扣文本
    this.updateMemberDiscountText();
    
    // 调试：检查 Store 绑定状态
    console.log('页面加载完成，检查 Store 绑定状态:');
    console.log('- isLoggedIn:', (this as any).isLoggedIn);
    console.log('- accessToken:', (this as any).accessToken);
    console.log('- refreshToken:', (this as any).refreshToken);
    console.log('- user:', (this as any).user);
  },

  onReady() {
    // 页面渲染完成后计算蓝色区域高度
    this.measureBlueSectionHeight();
  },

  onShow() {
    // 检查是否需要刷新页面数据
    if (appStore.getPageRefreshFlag('userProfile')) {
      console.log('检测到需要刷新我的页面');
      // 清除刷新标记
      appStore.clearPageRefreshFlag('userProfile');
      
      // 异步刷新页面数据（刷新完成后会自动更新进度条和折扣文本）
      this.refreshUserData();
    } else {
      // 只有在不需要刷新时才执行定时器更新（避免与异步刷新冲突）
      setTimeout(() => {
        this.updateProgressPercent();
        this.updateMemberDiscountText();
      }, 100);
    }
  },

  onUnload() {
    (this as any).storeBindings.storeBindings.destroy();
  },

  async onGetPhoneNumber(e: any) {
    console.log('页面onGetPhoneNumber收到事件:', e);
    
    // 处理来自登录引导组件的事件数据
    const detail = e.detail || e;
    console.log('处理后的detail:', detail);
    
    if (!detail) {
      console.error('手机号授权数据为空');
      (this as any).showToast("授权数据获取失败", "error");
      return;
    }
    
    if (detail.errMsg !== "getPhoneNumber:ok") {
      console.log('手机号授权失败，errMsg:', detail.errMsg);
      (this as any).showToast("需要手机号授权", "warning");
      return;
    }

    console.log('手机号授权成功，开始登录流程');
    
    // 调试网络状态
    console.log("页面绑定的网络状态:", (this as any).networkStatus);
    console.log("UI Store网络状态:", uiStore.networkStatus);
    
    // 使用更可靠的网络状态检查
    const isConnected = await this.checkNetworkStatus();
    if (!isConnected) {
      (this as any).showToast("网络连接已断开，请检查网络", "error");
      return;
    }
    
    // 网络正常，继续登录流程
    this.proceedWithLogin(detail);
  },

  proceedWithLogin(phoneAuthDetail?: any) {
    (this as any).showLoading("登录中...");
    
    // 正常登录流程
    wx.login({
      success: (loginRes) => {
        if (!loginRes.code) {
          (this as any).hideLoading();
          (this as any).showToast("登录凭证获取失败", "error");
          return;
        }
        // 打印登录code、手机号加密数据与初始向量
        console.log('获取到微信登录 code:', loginRes.code);
        console.log('获取到手机号加密数据 encryptedData:', phoneAuthDetail?.encryptedData);
        console.log('获取到初始向量 iv:', phoneAuthDetail?.iv);
        this.loginWithCode(loginRes.code, phoneAuthDetail);
      },
      fail: () => {
        (this as any).hideLoading();
        (this as any).showToast("登录失败", "error");
      },
    });
  },

  async loginWithCode(code: string, phoneAuthDetail?: any) {
    try {
      const res: ApiResponse<LoginResponse> = await AuthApi.wechatLogin({
        code,
        encryptedData: phoneAuthDetail?.encryptedData,
        iv: phoneAuthDetail?.iv,
        userInfo: phoneAuthDetail?.userInfo
          ? {
              nickName: phoneAuthDetail.userInfo.nickName,
              avatarUrl: phoneAuthDetail.userInfo.avatarUrl,
              gender: phoneAuthDetail.userInfo.gender,
            }
          : undefined,
      });
      if (!res.success || !res.data) {
        throw new Error(res.message || "登录失败");
      }

      const d = res.data;
      const that = this as any;
      
      // 先设置token，因为profile接口需要认证
      that.setAuth({
        accessToken: d.accessToken,
        refreshToken: d.refreshToken,
      });

      // 打印服务器返回的手机号（若有）
      console.log('登录成功，服务器返回的手机号:', d?.user?.phone || '(空)');

      // 获取详细的用户信息
      await this.fetchUserProfile();

      that.hideLoading();
      that.showToast("登录成功", "success");
      
      // 登录成功后重新调整页面布局
      this.checkLoginStatusAndAdjustLayout();
      
      // 检查是否需要完善资料（新用户或资料不完整）
      const user = that.user;
      const isNewUser = d.isNewUser; // 从登录响应中获取
      if (isNewUser || !user?.avatarUrl || !user?.nickname || user?.nickname === '敬昌茶友') {
        console.log('新用户或资料不完整，显示完善资料弹窗');
        setTimeout(() => {
          this.showProfileCompleteModal();
        }, 1000); // 延迟显示，让用户先看到登录成功的提示
      }
      
      // 更新折扣文本（进度条更新在getUserProfileAfterLogin中处理，避免重复调用）
      this.updateMemberDiscountText();
    } catch (err: any) {
      const that = this as any;
      that.hideLoading();
      that.showToast(err?.message || "登录失败", "error");
    }
  },

  onLogout() {
    const that = this as any;
    // 显示确认对话框
    uiStore.showModal({
      title: "确认退出",
      content: "确定要退出登录吗？",
      onConfirm: async () => {
        try {
          // 调试：打印页面实例上的所有 token 相关属性
          console.log('调试 - 页面实例上的 refreshToken:', that.refreshToken);
          console.log('调试 - 页面实例上的 accessToken:', that.accessToken);
          console.log('调试 - 页面实例上的 user:', that.user);
          console.log('调试 - 页面实例上的 isLoggedIn:', that.isLoggedIn);
          
          // 尝试从 userStore 直接获取
          const { userStore } = require('../../store/index');
          console.log('调试 - userStore.refreshToken:', userStore.refreshToken);
          console.log('调试 - userStore.accessToken:', userStore.accessToken);
          
          const refresh = that.refreshToken || userStore.refreshToken;
          if (refresh) {
            console.log('准备调用退出登录接口，refreshToken:', refresh);
            await AuthApi.logout(refresh);
            console.log('退出登录接口调用成功');
          } else {
            console.log('未找到 refreshToken，跳过调用退出接口');
          }
        } catch (err) {
          console.error('退出登录接口调用失败:', err);
          // 即使失败也清理本地登录状态，避免残留
        } finally {
          that.clearUser();
          that.showToast("已退出登录", "info");
          
          // 延迟重新加载页面，确保toast显示完成
          setTimeout(() => {
            // 重新加载当前页面
            wx.reLaunch({
              url: '/pages/userProfile/userProfile'
            });
          }, 1500);
        }
      },
    });
  },

  // 网络状态检查辅助方法
  checkNetworkStatus(): Promise<boolean> {
    return new Promise((resolve) => {
      wx.getNetworkType({
        success: (res) => {
          const isConnected = res.networkType !== 'none';
          console.log('网络状态检查结果:', { networkType: res.networkType, isConnected });
          resolve(isConnected);
        },
        fail: (error) => {
          console.error('网络状态检查失败:', error);
          // 检查失败时，假设网络正常，避免阻塞用户
          resolve(true);
        }
      });
    });
  },

  // 测量蓝色区域的实际高度
  measureBlueSectionHeight() {
    // 临时显示权益内容来测量完整高度
    const wasExpanded = this.data.isExpanded;
    
    this.setData({
      isExpanded: true // 临时展开，确保能测量到权益内容高度
    });

    // 等待DOM更新后再测量
    wx.nextTick(() => {
      const query = wx.createSelectorQuery();
      query.select('.blue-section').boundingClientRect((rect) => {
        if (rect) {
          const blueSectionHeight = rect.height;
          // 计算会员卡(160rpx)到蓝色区域底部的距离
          const windowInfo = wx.getWindowInfo();
          const cardHalfHeight = windowInfo.windowHeight * 160 / 750; // 将rpx转换为px
          const translateY = blueSectionHeight - cardHalfHeight;
          const cardtopHalfHeight = windowInfo.windowHeight * 160 / 750; // 将rpx转换为px
          const bottomSectionHeight = windowInfo.windowHeight - cardtopHalfHeight;
          this.setData({
            bottomSectionHeight: bottomSectionHeight,
            blueSectionHeight: blueSectionHeight,
            isExpanded: wasExpanded, // 恢复原始状态
            translateY: translateY ,
          });
        }
      });
      query.exec();
    });
  },

  // 处理会员卡组件的点击事件
  onMemberCardTap(event: any) {
    const { isExpanded } = event.detail;
    console.log(`${isExpanded ? '展开' : '收起'}会员卡权益`);
    
    this.setData({
      isExpanded: isExpanded
    });
  },

  // 导航到个人信息页面
  navigateToPersonalInfo() {
    // 检查登录状态
    if (!(this as any).isLoggedIn) {
      this.showLoginGuide();
      return;
    }
    wx.navigateTo({
      url: '/pages/personalInfo/personalInfo'
    });
  },

  // 导航到我的地址页面
  navigateToAddress() {
    // 检查登录状态
    if (!(this as any).isLoggedIn) {
      this.showLoginGuide();
      return;
    }
    wx.navigateTo({
      url: '/pages/address/address'
    });
  },

  // 导航到协议说明页面
  navigateToPrivacy() {
    wx.navigateTo({
      url: '/pages/policy-list/policy-list'
    });
  },

  // 导航到系统设置页面
  navigateToSettings() {
    wx.navigateTo({
      url: '/pages/settings/settings'
    });
  },

  // 检查登录状态并调整布局
  checkLoginStatusAndAdjustLayout() {
    // 当登录状态发生变化时，需要重新计算页面高度
    // 这个方法会在登录/登出后被调用
    wx.nextTick(() => {
      this.measureBlueSectionHeight();
      // 移除这里的 updateProgressPercent 调用，避免在用户数据未准备好时调用
    });
  },

  // 检查功能权限
  checkLoginRequired(action: string = '') {
    if (!(this as any).isLoggedIn) {
      (this as any).showToast(`请先登录${action ? '后再' + action : ''}`, "warning");
      return false;
    }
    return true;
  },

  // 处理需要登录的功能调用
  handleLoginRequired(callback: () => void, actionName?: string) {
    if (this.checkLoginRequired(actionName)) {
      callback();
    }
  },

  // 更新会员折扣文本
  updateMemberDiscountText() {
    const user = (this as any).user;
    let discountText = '八'; // 默认值

    if (user && user.currentLevel && user.currentLevel.discountRate) {
      // 将折扣率转换为文本，例如 0.8 -> "八"
      const discountNumber = Math.round(user.currentLevel.discountRate * 10);
      const numberMap: { [key: number]: string } = {
        10: '十',
        9: '九',
        8: '八',
        7: '七',
        6: '六',
        5: '五',
        4: '四',
        3: '三',
        2: '二',
        1: '一'
      };
      discountText = numberMap[discountNumber] || discountNumber.toString();
    }

    this.setData({
      memberDiscountText: discountText
    });
  },

  // 更新经验条进度
  updateProgressPercent(userOverride?: any) {
    const that = this as any;
    
    // 详细调试日志
    console.log('=== 更新经验条进度开始 ===');
    console.log('- userOverride传入:', userOverride ? '有参数' : '无参数');
    
    // 检查Store绑定状态
    const hasStoreBinding = that.storeBindings && that.storeBindings.storeBindings;
    console.log('- Store绑定状态:', hasStoreBinding ? '已绑定' : '未绑定');
    
    if (hasStoreBinding) {
      console.log('- that.isLoggedIn:', that.isLoggedIn);
      console.log('- that.user存在:', !!that.user);
    }
    
    // 优先使用传入的用户数据，否则使用Store中的数据
    let user = userOverride;
    if (!user && hasStoreBinding) {
      user = that.user;
    }
    
    if (that.user && hasStoreBinding) {
      console.log('- store用户数据:', {
        id: that.user.id,
        nickname: that.user.nickname || '(空)',
        currentPoints: that.user.currentPoints,
        totalPoints: that.user.totalPoints,
        hasCurrentPoints: that.user.hasOwnProperty('currentPoints'),
        hasTotalPoints: that.user.hasOwnProperty('totalPoints')
      });
    } else if (!hasStoreBinding) {
      console.log('- Store未绑定，无法获取store数据');
    } else {
      console.log('- that.user为空或undefined');
    }
    
    // 如果没有用户数据，跳过更新
    if (!user) {
      if (!hasStoreBinding && !userOverride) {
        console.log('❌ 跳过经验条更新：Store未绑定且无传入参数');
      } else {
        console.log('❌ 跳过经验条更新：用户数据为空');
      }
      console.log('- 最终user变量值:', user);
      console.log('=== 经验条更新结束（跳过）===');
      return;
    }
    
    const current = (user && user.currentPoints) || 0;
    const total = (user && user.totalPoints) || 0;
    
    console.log('✅ 开始计算进度:');
    console.log('- 使用的user对象:', user);
    console.log('- current (currentPoints):', current);
    console.log('- total (totalPoints):', total);
    
    // 保护：避免 total 为 0 或负数
    const percent = total > 0 ? Math.max(0, Math.min(100, (current / total) * 100)) : 0;
    
    console.log('- 计算的百分比:', percent);
    
    this.setData({
      progressPercent: Number(percent.toFixed(2))
    });
    
    console.log('- 设置的 progressPercent:', Number(percent.toFixed(2)));
    console.log('=== 经验条更新完成 ===');
  },

  // 显示登录引导弹窗
  showLoginGuide() {
    this.setData({
      showLoginModal: true
    });
  },

  // 隐藏登录引导弹窗
  hideLoginGuide() {
    this.setData({
      showLoginModal: false
    });
  },

  // 处理登录引导弹窗的登录事件
  handleLogin(e: any) {
    console.log('页面收到登录引导组件的登录事件:', e);
    
    // 隐藏弹窗
    this.hideLoginGuide();
    
    // 检查事件数据
    if (!e || !e.detail || !e.detail.phoneAuthData) {
      console.error('登录事件数据格式错误:', e);
      (this as any).showToast("登录数据获取失败", "error");
      return;
    }
    
    // 构造正确的事件对象格式给 onGetPhoneNumber 方法
    const phoneAuthEvent = {
      detail: e.detail.phoneAuthData
    };
    
    console.log('构造的手机号授权事件:', phoneAuthEvent);
    
    // 使用原有的登录逻辑
    this.onGetPhoneNumber(phoneAuthEvent);
  },


  

  // 获取用户详细信息
  async fetchUserProfile() {
    try {
      console.log('开始获取用户详细信息...');
      const profileRes: ApiResponse<UserProfileResponse> = await AuthApi.getUserProfile();
      
      if (!profileRes.success || !profileRes.data) {
        throw new Error(profileRes.message || "获取用户信息失败");
      }

      console.log('获取用户信息成功:', profileRes.data);
      console.log('用户资料接口返回的手机号:', profileRes.data?.phone || '(空)');
      
      // 设置用户数据
      const that = this as any;
      that.setUser(profileRes.data);
      // 立刻基于最新profile数据计算进度
      this.updateProgressPercent(profileRes.data);
      
    } catch (err: any) {
      console.error('获取用户信息失败:', err);
      // 这里不显示错误toast，因为登录已经成功了，只是获取详细信息失败
      // 可以使用登录接口返回的基础用户信息
      const that = this as any;
      that.showToast("获取用户详细信息失败", "warning");
    }
  },

  // 刷新用户数据
  async refreshUserData() {
    console.log('开始刷新我的页面数据');
    
    try {
      const that = this as any;
      
      // 检查Store绑定状态
      const hasStoreBinding = that.storeBindings && that.storeBindings.storeBindings;
      console.log('- Store绑定状态:', hasStoreBinding ? '已绑定' : '未绑定');
      
      // 多重登录状态检查
      let isLoggedIn = false;
      if (hasStoreBinding) {
        isLoggedIn = that.isLoggedIn;
        console.log('- 从Store绑定获取登录状态:', isLoggedIn);
      } else {
        // Store未绑定时，直接从userStore检查
        isLoggedIn = userStore.isLoggedIn;
        console.log('- 从userStore直接获取登录状态:', isLoggedIn);
      }
      
      // 如果都显示未登录，还检查本地存储
      if (!isLoggedIn) {
        const accessToken = wx.getStorageSync('accessToken');
        const userData = wx.getStorageSync('user_data');
        const hasLocalAuth = !!(accessToken && userData);
        console.log('- 本地存储检查:', { 
          hasAccessToken: !!accessToken, 
          hasUserData: !!userData, 
          hasLocalAuth 
        });
        
        if (hasLocalAuth) {
          isLoggedIn = true;
          console.log('- 根据本地存储判断为已登录');
        }
      }
      
      // 最终登录状态检查
      if (!isLoggedIn) {
        console.log('❌ 用户未登录，跳过刷新');
        return;
      }
      
      console.log('✅ 确认用户已登录，继续刷新数据');
      
      // 检查用户数据（支持多重来源）
      let currentUser = null;
      if (hasStoreBinding && that.user) {
        currentUser = that.user;
        console.log('- 从Store绑定获取用户数据:', { id: currentUser.id, nickname: currentUser.nickname });
      } else if (!hasStoreBinding && userStore.user) {
        currentUser = userStore.user;
        console.log('- 从userStore直接获取用户数据:', { id: currentUser.id, nickname: currentUser.nickname });
      }
      
      if (!currentUser || !currentUser.id) {
        console.log('❌ 用户数据不完整，尝试使用备用数据源');
        
        // 尝试直接从userStore获取
        if (userStore.user && userStore.user.id) {
          console.log('- 使用userStore中的用户数据更新界面');
          this.updateProgressPercent(userStore.user);
          this.updateMemberDiscountText();
          return;
        }
        
        // 尝试从本地存储获取
        const localUserData = wx.getStorageSync('user_data');
        if (localUserData && localUserData.id) {
          console.log('- 使用本地存储中的用户数据更新界面');
          this.updateProgressPercent(localUserData);
          this.updateMemberDiscountText();
          return;
        }
        
        console.log('❌ 所有数据源都没有完整用户数据，跳过刷新');
        return;
      }
      
      // 重新获取用户资料
      console.log('发起用户资料请求，当前用户ID:', currentUser.id);
      const profileRes = await AuthApi.getUserProfile();
      
      if (profileRes && profileRes.success && profileRes.data) {
        console.log('刷新用户信息成功:', profileRes.data);
        
        // 更新用户数据
        that.setUser(profileRes.data);
        
        // 重新计算进度条和折扣文本
        this.updateProgressPercent(profileRes.data);
        this.updateMemberDiscountText();
        
        // 显示刷新成功提示
        that.showToast("个人信息已更新", "success");
      } else {
        console.error('用户资料请求失败:', profileRes);
        // 使用现有数据更新界面
        if (currentUser) {
          console.log('- API失败，使用现有用户数据更新界面');
          this.updateProgressPercent(currentUser);
          this.updateMemberDiscountText();
          that.showToast("获取最新信息失败，显示缓存数据", "warning");
        } else {
          that.showToast("获取用户信息失败", "error");
        }
      }
    } catch (error: any) {
      console.error('刷新用户数据失败:', error);
      const that = this as any;
      
      // 出错时尝试使用现有数据（重新检查所有数据源）
      let fallbackUser = null;
      if (that.user && that.user.id) {
        fallbackUser = that.user;
        console.log('- 使用Store绑定的用户数据作为备用');
      } else if (userStore.user && userStore.user.id) {
        fallbackUser = userStore.user;
        console.log('- 使用userStore的用户数据作为备用');
      } else {
        const localUserData = wx.getStorageSync('user_data');
        if (localUserData && localUserData.id) {
          fallbackUser = localUserData;
          console.log('- 使用本地存储的用户数据作为备用');
        }
      }
      
      if (fallbackUser) {
        console.log('- 网络错误，使用备用用户数据更新界面');
        this.updateProgressPercent(fallbackUser);
        this.updateMemberDiscountText();
        that.showToast("网络错误，显示缓存数据", "warning");
      } else {
        console.log('- 没有可用的备用用户数据');
        that.showToast("数据更新失败", "error");
      }
    }
  },

  // 头像选择事件处理
  async onChooseAvatar(e: any) {
    console.log('用户选择头像:', e.detail);
    const { avatarUrl } = e.detail;
    
    if (!avatarUrl) {
      (this as any).showToast("头像选择失败", "error");
      return;
    }

    try {
      (this as any).showLoading("更新头像中...");
      
      // 上传头像到服务器
      const uploadRes = await this.uploadAvatarToServer(avatarUrl);
      
      if (uploadRes.success) {
        // 因为设置了autoUpdate=true，服务器会自动更新用户资料
        // 所以我们需要刷新用户数据以获取最新信息
        await this.refreshUserData();
        
        (this as any).hideLoading();
        (this as any).showToast("头像更新成功", "success");
      } else {
        throw new Error(uploadRes.message || '头像上传失败');
      }
      
    } catch (error: any) {
      (this as any).hideLoading();
      console.error('头像更新失败:', error);
      (this as any).showToast("头像更新失败", "error");
    }
  },

  // 上传头像到服务器
  async uploadAvatarToServer(avatarUrl: string): Promise<any> {
    // 注意：这里需要根据实际的服务器配置设置正确的域名
    const baseUrl = wx.getStorageSync('apiBaseUrl') || 'http://localhost:8000';
    
    return new Promise((resolve, reject) => {
      wx.uploadFile({
        url: `${baseUrl}/api/miniprogram/app/user/avatar/upload/`,
        filePath: avatarUrl,
        name: 'avatar',  // 文件字段名
        formData: {
          quality: '85',        // 压缩质量，默认85
          autoUpdate: 'true'    // 自动更新用户资料
        },
        header: {
          'Authorization': `Bearer ${(this as any).accessToken}`
        },
        success: (res) => {
          try {
            const result = JSON.parse(res.data);
            resolve(result);
          } catch (e) {
            reject(new Error('响应格式错误'));
          }
        },
        fail: (error) => {
          reject(error);
        }
      });
    });
  },

  // 开始编辑昵称
  startNicknameEdit() {
    const that = this as any;
    this.setData({
      editingNickname: true,
      tempNickname: that.user?.nickname || ''
    });
  },

  // 取消编辑昵称
  cancelNicknameEdit() {
    this.setData({
      editingNickname: false,
      tempNickname: ''
    });
  },

  // 昵称输入框失焦事件
  onNicknameBlur(e: any) {
    this.setData({
      tempNickname: e.detail.value
    });
  },

  // 昵称输入确认事件
  onNicknameConfirm(e: any) {
    this.setData({
      tempNickname: e.detail.value
    });
    this.confirmNicknameEdit();
  },

  // 确认保存昵称
  async confirmNicknameEdit() {
    const tempNickname = this.data.tempNickname.trim();
    
    if (!tempNickname) {
      (this as any).showToast("昵称不能为空", "error");
      return;
    }

    if (tempNickname.length > 50) {
      (this as any).showToast("昵称长度不能超过50个字符", "error");
      return;
    }

    try {
      (this as any).showLoading("更新昵称中...");
      
      // 调用API更新昵称
      const updateRes = await AuthApi.updateProfile({
        nickname: tempNickname
      });
      
      if (updateRes.success) {
        // 更新本地数据
        const that = this as any;
        const updatedUser = { ...that.user, nickname: tempNickname };
        that.setUser(updatedUser);
        
        this.setData({
          editingNickname: false,
          tempNickname: ''
        });
        
        (this as any).hideLoading();
        (this as any).showToast("昵称更新成功", "success");
      } else {
        throw new Error(updateRes.message || '昵称更新失败');
      }
      
    } catch (error: any) {
      (this as any).hideLoading();
      console.error('昵称更新失败:', error);
      (this as any).showToast("昵称更新失败", "error");
    }
  },

  // 显示完善资料弹窗
  showProfileCompleteModal() {
    const that = this as any;
    this.setData({ 
      showProfileCompleteModal: true,
      profileFormData: {
        avatarUrl: that.user?.avatarUrl || this.data.defaultAvatar,
        nickname: that.user?.nickname === '敬昌茶友' ? '' : (that.user?.nickname || ''),
      }
    });
  },

  // 隐藏完善资料弹窗
  hideProfileCompleteModal() {
    this.setData({ showProfileCompleteModal: false });
  },

  // 完善资料弹窗 - 选择头像
  onProfileAvatarChoose(e: any) {
    console.log('完善资料 - 选择头像:', e.detail);
    const { avatarUrl } = e.detail;
    if (avatarUrl) {
      this.setData({
        'profileFormData.avatarUrl': avatarUrl
      });
    }
  },

  // 完善资料弹窗 - 昵称输入
  onProfileNicknameInput(e: any) {
    const nickname = e.detail.value;
    this.setData({
      'profileFormData.nickname': nickname
    });
  },

  // 完善资料弹窗 - 跳过
  onSkipProfileComplete() {
    this.hideProfileCompleteModal();
    // 开始经验值条更新
    setTimeout(() => {
      this.updateProgressPercent();
    }, 300);
  },

  // 完善资料弹窗 - 完成
  async onCompleteProfile() {
    const { avatarUrl, nickname } = this.data.profileFormData;
    
    if (!nickname.trim()) {
      (this as any).showToast("请输入昵称", "error");
      return;
    }

    if (nickname.trim().length > 50) {
      (this as any).showToast("昵称长度不能超过50个字符", "error");
      return;
    }

    try {
      (this as any).showLoading("完善资料中...");

      // 如果头像不是默认头像，需要上传
      if (avatarUrl !== this.data.defaultAvatar) {
        const uploadRes = await this.uploadAvatarToServer(avatarUrl);
        if (!uploadRes.success) {
          throw new Error(uploadRes.message || '头像上传失败');
        }
      }

      // 更新昵称
      const updateRes = await AuthApi.updateProfile({
        nickname: nickname.trim()
      });

      if (updateRes.success) {
        // 刷新用户数据
        await this.refreshUserData();
        
        (this as any).hideLoading();
        (this as any).showToast("资料完善成功", "success");
        
        // 隐藏弹窗
        this.hideProfileCompleteModal();
        
        // 开始经验值条更新
        setTimeout(() => {
          this.updateProgressPercent();
        }, 500);
      } else {
        throw new Error(updateRes.message || '资料更新失败');
      }

    } catch (error: any) {
      (this as any).hideLoading();
      console.error('完善资料失败:', error);
      (this as any).showToast("完善资料失败", "error");
    }
  },

  // 防止弹窗背景滚动
  preventMove() {
    // 空函数，阻止事件传播
  },

  // 弹窗内容点击事件（防止冒泡关闭弹窗）
  onModalTap() {
    // 空函数，阻止事件冒泡
  },

  
});
