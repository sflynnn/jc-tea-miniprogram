/**
 * API配置文件
 */

// 环境配置
export const ENV = {
  DEVELOPMENT: "development",
  PRODUCTION: "production",
} as const;

/**
 * 动态获取当前环境
 * - 开发版(develop): 使用开发环境
 * - 体验版(trial): 使用生产环境
 * - 正式版(release): 使用生产环境
 */
const getEnvByMiniProgramEnv = (): (typeof ENV)[keyof typeof ENV] => {
  try {
    const accountInfo = wx.getAccountInfoSync();
    const envVersion = accountInfo.miniProgram.envVersion;
    console.log("envVersion", envVersion);

    // 只有开发版使用开发环境，体验版和正式版都使用生产环境
    if (envVersion === "develop") {
      return ENV.DEVELOPMENT;
    }
    return ENV.PRODUCTION;
  } catch (e) {
    // 获取失败时默认使用开发环境
    return ENV.DEVELOPMENT;
  }
};

// 当前环境（动态判断）
export const CURRENT_ENV = getEnvByMiniProgramEnv();

// API基础配置
export const API_CONFIG = {
  [ENV.DEVELOPMENT]: {
    // BASE_URL: "http://localhost:8000", // 本地开发
    BASE_URL: "https://jingchangtea.cpolar.top", // 开发环境域名
    // BASE_URL: "https://www.jingchang.net.cn", // 生产环境域名
    TIMEOUT: 10000, // 10秒超时
  },
  [ENV.PRODUCTION]: {
    BASE_URL: "https://www.jingchang.net.cn", // 生产环境域名
    TIMEOUT: 15000, // 15秒超时
  },
};

// 获取当前环境的API配置
export const getCurrentApiConfig = () => API_CONFIG[CURRENT_ENV];

// API路径前缀
export const API_PREFIX = "/api";

// 响应码定义
export const RESPONSE_CODE = {
  SUCCESS: "0000",
  BAD_REQUEST: "0400", // 请求错误
  UNAUTHORIZED: "0401",
  FORBIDDEN: "0403",
  NOT_FOUND: "0404",
  SERVER_ERROR: "0500",
  NETWORK_ERROR: "0600", // 自定义网络错误码
} as const;

// Token相关配置
export const TOKEN_CONFIG = {
  HEADER_KEY: "Authorization",
  TOKEN_PREFIX: "Bearer ",
  STORAGE_KEY: "accessToken",
  REFRESH_STORAGE_KEY: "refreshToken",
} as const;

// 腾讯位置服务配置
export const TENCENT_MAP_CONFIG = {
  // 腾讯位置服务key，需要在小程序管理后台配置
  KEY: "YYGBZ-IL3KZ-DEZX7-74QIH-H2RJQ-B4BRB",
  // 逆地理编码API地址
  GEOCODER_URL: "https://apis.map.qq.com/ws/geocoder/v1/",
} as const;
