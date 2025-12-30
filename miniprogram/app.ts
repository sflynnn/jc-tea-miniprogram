// app.ts
import { appStore, userStore, uiStore } from "./store/index";

App<IAppOption>({
  globalData: {},

  onLaunch(options?: WechatMiniprogram.LaunchOptionsApp) {
    // 初始化应用Store
    appStore.initSystemInfo();
    appStore.onAppLaunch();

    // 处理启动参数（邀请码等）
    this.handleLaunchOptions(options);

    // 监听隐私授权需求事件
    // 当用户触发隐私接口（如 getLocation、chooseLocation 等）时，会触发此事件
    // 注意：此 API 需要基础库 3.0.0+ 支持
    // 微信官方弹窗会自动处理，这里可以添加自定义逻辑（如跳转到隐私政策页面）
    // 如果不需要自定义处理，可以注释掉此代码，直接使用官方弹窗
    if (typeof wx.onNeedPrivacyAuthorization === "function") {
      wx.onNeedPrivacyAuthorization((resolve: any) => {
        // 使用全局 modal 引导用户查看隐私政策并选择是否同意
        uiStore
          .showModal({
          title: "隐私授权",
          content:
            "我们需要获取您的位置信息以提供更好的服务。请先查看隐私政策，了解我们如何保护您的隐私。",
          confirmText: "查看隐私政策",
          cancelText: "暂不同意",
          })
          .then((res) => {
            if (res.confirm) {
              // 跳转到隐私政策列表页面，用户可以在那里查看详细内容
              wx.navigateTo({
                url: "/subpackages/policy/pages/policy-list/policy-list",
                success: () => {
                  // 用户查看隐私政策后，再次询问是否同意
                  setTimeout(async () => {
                    const authRes = await uiStore.showModal({
                      title: "隐私授权",
                      content: "是否同意隐私政策并授权使用位置信息？",
                      confirmText: "同意",
                      cancelText: "拒绝",
                    });
                        if (authRes.confirm) {
                          resolve({ buttonId: "agree" });
                        } else {
                          resolve({ buttonId: "disagree" });
                          uiStore.showToast("需要授权才能使用该功能", "info");
                        }
                  }, 500);
                },
                fail: async () => {
                  // 跳转失败，直接询问
                  const authRes = await uiStore.showModal({
                    title: "隐私授权",
                    content: "是否同意隐私政策？",
                    confirmText: "同意",
                    cancelText: "拒绝",
                  });
                      if (authRes.confirm) {
                        resolve({ buttonId: "agree" });
                      } else {
                        resolve({ buttonId: "disagree" });
                      }
                },
              });
            } else {
              // 用户选择暂不同意
              resolve({ buttonId: "disagree" });
              uiStore.showToast("需要授权才能使用该功能", "info");
            }
        });
      });
    }

    // 记录启动日志（限制最多保留100条，避免存储超限）
    const logs = wx.getStorageSync("logs") || [];
    logs.unshift(Date.now());
    // 只保留最近100条日志
    if (logs.length > 100) {
      logs.length = 100;
    }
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
        const isConnected = res.networkType !== "none";
        uiStore.updateNetworkStatus(isConnected, res.networkType);
      },
      fail: (error) => {
        // 如果获取失败，默认设置为已连接，避免阻塞用户操作
        uiStore.updateNetworkStatus(true, "unknown");
      },
    });
  },

  // 处理小程序启动参数
  handleLaunchOptions(options?: WechatMiniprogram.LaunchOptionsApp) {
    if (!options) return;

    // 处理邀请码：优先从 query.inviteCode，其次从 query.scene 解析
    let inviteCode = "";

    // 方式1：直接从 query.inviteCode 获取（分享链接方式）
    if (options.query?.inviteCode) {
      inviteCode = options.query.inviteCode as string;
    }

    // 方式2：从 query.scene 解析（小程序码方式）
    if (!inviteCode && options.query?.scene) {
      try {
        const sceneStr = decodeURIComponent(options.query.scene as string);
        // 解析 scene 参数（格式：ic=TE3Q7D3Q 或 key=val&key2=val2）
        const params: Record<string, string> = {};
        sceneStr.split("&").forEach((pair) => {
          const idx = pair.indexOf("=");
          if (idx > -1) {
            const k = pair.slice(0, idx);
            const v = pair.slice(idx + 1);
            if (k) params[k] = v;
          }
        });
        // 支持多种 key：ic, inviteCode, code
        inviteCode = params.ic || params.inviteCode || params.code || "";
      } catch (e) {
        // decodeURIComponent 解析失败，静默处理
      }
    }

    // 存储邀请码到本地缓存
    if (inviteCode) {
      wx.setStorageSync("inviteCode", inviteCode);
    }

    // 处理场景值
    if (options.scene) {
      // 扫码进入的场景值：1011-1013, 1047-1049, 1124-1126
      const scanScenes = [1011, 1012, 1013, 1047, 1048, 1049, 1124, 1125, 1126];
      if (scanScenes.includes(options.scene)) {
        // 通过扫码进入小程序
      }
    }
  },

  onShow() {
    appStore.onAppForeground();
  },

  onHide() {
    appStore.onAppBackground();
  },

  onError(error) {
    // 显示错误提示
    uiStore.showToast("应用发生错误，请重试", "error");

    // 这里可以添加错误上报逻辑
    // 生产环境可以上报到错误监控平台
  },
});
