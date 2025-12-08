// app.ts
import { appStore, userStore, uiStore } from "./store/index";

App<IAppOption>({
  globalData: {},
  
  onLaunch() {
    
    // 初始化应用Store
    appStore.initSystemInfo();
    appStore.onAppLaunch();
    
    // 监听隐私授权需求事件
    // 当用户触发隐私接口（如 getLocation、chooseLocation 等）时，会触发此事件
    // 注意：此 API 需要基础库 3.0.0+ 支持
    // 微信官方弹窗会自动处理，这里可以添加自定义逻辑（如跳转到隐私政策页面）
    // 如果不需要自定义处理，可以注释掉此代码，直接使用官方弹窗
    if (typeof wx.onNeedPrivacyAuthorization === 'function') {
      wx.onNeedPrivacyAuthorization((resolve: any) => {
        
        // 显示授权提示，引导用户查看隐私政策
        wx.showModal({
          title: '隐私授权',
          content: '我们需要获取您的位置信息以提供更好的服务。请先查看隐私政策，了解我们如何保护您的隐私。',
          confirmText: '查看隐私政策',
          cancelText: '暂不同意',
          success: (res) => {
            if (res.confirm) {
              // 跳转到隐私政策列表页面，用户可以在那里查看详细内容
              wx.navigateTo({
                url: '/subpackages/policy/pages/policy-list/policy-list',
                success: () => {
                  // 用户查看隐私政策后，再次询问是否同意
                  // 注意：实际应用中可以在 policy-list 页面返回时通过事件或全局状态触发
                  setTimeout(() => {
                    wx.showModal({
                      title: '隐私授权',
                      content: '是否同意隐私政策并授权使用位置信息？',
                      confirmText: '同意',
                      cancelText: '拒绝',
                      success: (authRes) => {
                        if (authRes.confirm) {
                          resolve({ buttonId: 'agree' });
                        } else {
                          resolve({ buttonId: 'disagree' });
                          wx.showToast({
                            title: '需要授权才能使用该功能',
                            icon: 'none'
                          });
                        }
                      }
                    });
                  }, 500);
                },
                fail: () => {
                  // 跳转失败，直接询问
                  wx.showModal({
                    title: '隐私授权',
                    content: '是否同意隐私政策？',
                    success: (authRes) => {
                      if (authRes.confirm) {
                        resolve({ buttonId: 'agree' });
                      } else {
                        resolve({ buttonId: 'disagree' });
                      }
                    }
                  });
                }
              });
            } else {
              // 用户选择暂不同意
              resolve({ buttonId: 'disagree' });
              wx.showToast({
                title: '需要授权才能使用该功能',
                icon: 'none'
              });
            }
          }
        });
      });
    }
    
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
          // 发送 res.code 到后台换取 openId, sessionKey, unionId
          // 这里可以调用登录API
        },
        fail: (error) => {
          // 自动登录失败，静默处理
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
        const isConnected = res.networkType !== 'none';
        uiStore.updateNetworkStatus(isConnected, res.networkType);
      },
      fail: (error) => {
        // 如果获取失败，默认设置为已连接，避免阻塞用户操作
        uiStore.updateNetworkStatus(true, 'unknown');
      }
    });
  },

  onShow() {
    appStore.onAppForeground();
  },

  onHide() {
    appStore.onAppBackground();
  },

  onError(error) {
    // 显示错误提示
    uiStore.showToast('应用发生错误，请重试', 'error');
    
    // 这里可以添加错误上报逻辑
    // 生产环境可以上报到错误监控平台
  },
});
