import { observable, action } from "mobx-miniprogram";

// 应用配置存储key
const APP_CONFIG_KEY = 'app_config';

// 从本地存储加载应用配置
function loadAppConfig() {
  try {
    const config = wx.getStorageSync(APP_CONFIG_KEY);
    return config || {};
  } catch (error) {
    console.warn('Failed to load app config from storage:', error);
    return {};
  }
}

// 保存应用配置到本地存储
function saveAppConfig(config: any) {
  try {
    wx.setStorageSync(APP_CONFIG_KEY, config);
  } catch (error) {
    console.error('Failed to save app config to storage:', error);
  }
}

const initialConfig = loadAppConfig();

export const appStore = observable({
  // 应用基本信息
  appInfo: {
    version: "1.0.0",
    name: "敬昌号茶叶小程序",
    environment: "development" as "development" | "production" | "staging",
  },
  
  // 系统信息
  systemInfo: {
    platform: "",
    system: "",
    version: "",
    SDKVersion: "",
    screenWidth: 0,
    screenHeight: 0,
    windowWidth: 0,
    windowHeight: 0,
    statusBarHeight: 0,
    safeArea: {
      top: 0,
      bottom: 0,
      left: 0,
      right: 0,
      width: 0,
      height: 0,
    },
  },
  
  // 应用配置
  config: {
    theme: initialConfig.theme || "light" as "light" | "dark",
    language: initialConfig.language || "zh-CN",
    enableDebug: initialConfig.enableDebug || false,
    autoLogin: initialConfig.autoLogin !== false,
    cacheExpireTime: initialConfig.cacheExpireTime || 24 * 60 * 60 * 1000, // 24小时
  },
  
  // 应用状态
  status: {
    isFirstLaunch: true,
    lastLaunchTime: Date.now(),
    launchCount: 0,
    isBackground: false,
  },

  // 页面刷新标记
  pageRefreshFlags: {
    userProfile: false,  // 我的页面需要刷新
  },
  
  // 权限状态
  permissions: {
    location: false,
    camera: false,
    microphone: false,
    notification: false,
  },

  // 初始化系统信息
  initSystemInfo: action(function (this: any) {
    try {
      // 使用新的 API 替代已废弃的 wx.getSystemInfoSync
      const deviceInfo = wx.getDeviceInfo();
      const windowInfo = wx.getWindowInfo();
      const appBaseInfo = wx.getAppBaseInfo();
      
      this.systemInfo = {
        platform: deviceInfo.platform,
        system: deviceInfo.system,
        version: appBaseInfo.version,
        SDKVersion: appBaseInfo.SDKVersion,
        screenWidth: windowInfo.screenWidth,
        screenHeight: windowInfo.screenHeight,
        windowWidth: windowInfo.windowWidth,
        windowHeight: windowInfo.windowHeight,
        statusBarHeight: windowInfo.statusBarHeight || 0,
        safeArea: windowInfo.safeArea || {
          top: 0,
          bottom: windowInfo.screenHeight,
          left: 0,
          right: windowInfo.screenWidth,
          width: windowInfo.screenWidth,
          height: windowInfo.screenHeight,
        },
      };
    } catch (error) {
      console.error('Failed to get system info:', error);
    }
  }),

  // 更新应用配置
  updateConfig: action(function (
    this: any,
    config: Partial<{
      theme: "light" | "dark";
      language: string;
      enableDebug: boolean;
      autoLogin: boolean;
      cacheExpireTime: number;
    }>
  ) {
    this.config = { ...this.config, ...config };
    saveAppConfig(this.config);
  }),

  // 设置主题
  setTheme: action(function (this: any, theme: "light" | "dark") {
    this.config.theme = theme;
    saveAppConfig(this.config);
  }),

  // 设置语言
  setLanguage: action(function (this: any, language: string) {
    this.config.language = language;
    saveAppConfig(this.config);
  }),

  // 更新应用状态
  updateStatus: action(function (
    this: any,
    status: Partial<{
      isFirstLaunch: boolean;
      lastLaunchTime: number;
      launchCount: number;
      isBackground: boolean;
    }>
  ) {
    this.status = { ...this.status, ...status };
  }),

  // 应用启动
  onAppLaunch: action(function (this: any) {
    this.status.lastLaunchTime = Date.now();
    this.status.launchCount += 1;
    this.status.isBackground = false;
    
    // 检查是否首次启动
    const hasLaunched = wx.getStorageSync('has_launched');
    if (!hasLaunched) {
      this.status.isFirstLaunch = true;
      wx.setStorageSync('has_launched', true);
    } else {
      this.status.isFirstLaunch = false;
    }
  }),

  // 应用进入后台
  onAppBackground: action(function (this: any) {
    this.status.isBackground = true;
  }),

  // 应用进入前台
  onAppForeground: action(function (this: any) {
    this.status.isBackground = false;
  }),

  // 更新权限状态
  updatePermissions: action(function (
    this: any,
    permissions: Partial<{
      location: boolean;
      camera: boolean;
      microphone: boolean;
      notification: boolean;
    }>
  ) {
    this.permissions = { ...this.permissions, ...permissions };
  }),

  // 检查权限
  checkPermission: action(async function (
    this: any,
    type: "location" | "camera" | "microphone" | "notification"
  ) {
    return new Promise((resolve) => {
      const scopeMap = {
        location: "scope.userLocation",
        camera: "scope.camera",
        microphone: "scope.record",
        notification: "scope.writePhotosAlbum", // 示例，实际根据需要调整
      };

      wx.getSetting({
        success: (res) => {
          const scope = scopeMap[type];
          const hasPermission = res.authSetting[scope as keyof WechatMiniprogram.AuthSetting] === true;
          this.permissions[type] = hasPermission;
          resolve(hasPermission);
        },
        fail: () => {
          this.permissions[type] = false;
          resolve(false);
        },
      });
    });
  }),

  // 请求权限
  requestPermission: action(async function (
    this: any,
    type: "location" | "camera" | "microphone"
  ) {
    return new Promise((resolve) => {
      const apiMap = {
        location: wx.getLocation,
        camera: () => wx.chooseImage({ count: 1, sizeType: ['original'], sourceType: ['camera'] }),
        microphone: () => wx.startRecord({}),
      };

      const api = apiMap[type];
      if (!api) {
        resolve(false);
        return;
      }

      api({
        success: () => {
          this.permissions[type] = true;
          resolve(true);
        },
        fail: () => {
          this.permissions[type] = false;
          resolve(false);
        },
      });
    });
  }),

  // 设置页面刷新标记
  setPageRefreshFlag: action(function (this: any, pageName: string, needRefresh: boolean) {
    if (this.pageRefreshFlags.hasOwnProperty(pageName)) {
      this.pageRefreshFlags[pageName] = needRefresh;
    }
  }),

  // 获取页面刷新标记
  getPageRefreshFlag: function (this: any, pageName: string) {
    return this.pageRefreshFlags[pageName] || false;
  },

  // 清除页面刷新标记
  clearPageRefreshFlag: action(function (this: any, pageName: string) {
    if (this.pageRefreshFlags.hasOwnProperty(pageName)) {
      this.pageRefreshFlags[pageName] = false;
    }
  }),

  // 获取应用统计信息
  getAppStats: function (this: any) {
    return {
      launchCount: this.status.launchCount,
      lastLaunchTime: this.status.lastLaunchTime,
      isFirstLaunch: this.status.isFirstLaunch,
      version: this.appInfo.version,
      environment: this.appInfo.environment,
    };
  },
});
