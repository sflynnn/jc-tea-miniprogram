// app.ts
import { appStore, userStore, uiStore } from "./store/index";

App<IAppOption>({
  globalData: {},
  
  onLaunch() {
    console.log('App Launch');
    
    // 初始化应用Store
    appStore.initSystemInfo();
    appStore.onAppLaunch();
    
    // 展示本地存储能力
    const logs = wx.getStorageSync("logs") || [];
    logs.unshift(Date.now());
    wx.setStorageSync("logs", logs);

    // 检查用户登录状态
    const isLoggedIn = userStore.checkAuthStatus();
    
    if (!isLoggedIn && appStore.config.autoLogin) {
      // 自动登录
      wx.login({
        success: (res) => {
          console.log('Auto login with code:', res.code);
          // 发送 res.code 到后台换取 openId, sessionKey, unionId
          // 这里可以调用登录API
        },
        fail: (error) => {
          console.error('Auto login failed:', error);
        },
      });
    }

    // 监听网络状态变化
    wx.onNetworkStatusChange((res) => {
      uiStore.updateNetworkStatus(res.isConnected, res.networkType);
    });

    // 获取初始网络状态
    wx.getNetworkType({
      success: (res) => {
        console.log('初始网络状态:', res);
        const isConnected = res.networkType !== 'none';
        uiStore.updateNetworkStatus(isConnected, res.networkType);
      },
      fail: (error) => {
        console.error('获取网络状态失败:', error);
        // 如果获取失败，默认设置为已连接，避免阻塞用户操作
        uiStore.updateNetworkStatus(true, 'unknown');
      }
    });
  },

  onShow() {
    console.log('App Show');
    appStore.onAppForeground();
  },

  onHide() {
    console.log('App Hide');
    appStore.onAppBackground();
  },

  onError(error) {
    console.error('App Error:', error);
    
    // 显示错误提示
    uiStore.showToast('应用发生错误，请重试', 'error');
    
    // 这里可以添加错误上报逻辑
    if (appStore.config.enableDebug) {
      console.error('App Error Details:', error);
    }
  },
});
