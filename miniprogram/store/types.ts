// Store相关的类型定义

// 用户信息类型
export interface UserInfo {
  userId: number;
  nickname: string;
  currentLevel: string;
  levelOrder: number;
  currentPoints: number;
  totalPoints: number;
  usedPoints: number;
  totalCheckinDays: number;
  continuousCheckinDays: number;
  lastCheckinDate: string | null;
  discountRate: number;
  isNewUser: number;
  lastLoginTime: string;
  status: string;
}

// 认证Token类型
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

// Toast类型
export type ToastType = "success" | "error" | "warning" | "info";

// 模态框选项类型
export interface ModalOptions {
  title?: string;
  content: string;
  showCancel?: boolean;
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
}

// 系统信息类型
export interface SystemInfo {
  platform: string;
  system: string;
  version: string;
  SDKVersion: string;
  screenWidth: number;
  screenHeight: number;
  windowWidth: number;
  windowHeight: number;
  statusBarHeight: number;
  safeArea: {
    top: number;
    bottom: number;
    left: number;
    right: number;
    width: number;
    height: number;
  };
}

// 应用配置类型
export interface AppConfig {
  theme: "light" | "dark";
  language: string;
  enableDebug: boolean;
  autoLogin: boolean;
  cacheExpireTime: number;
}

// 权限类型
export type PermissionType = "location" | "camera" | "microphone" | "notification";

// 用户Store类型
export interface UserStore {
  user: UserInfo | null;
  isLoggedIn: boolean;
  accessToken: string;
  refreshToken: string;
  setUser: (payload: UserInfo) => void;
  setAuth: (payload: AuthTokens) => void;
  updateUser: (payload: Partial<UserInfo>) => void;
  clearUser: () => void;
  checkAuthStatus: () => boolean;
}

// UI Store类型
export interface UIStore {
  loading: boolean;
  loadingText: string;
  toast: {
    visible: boolean;
    message: string;
    type: ToastType;
    duration: number;
  };
  modal: {
    visible: boolean;
    title: string;
    content: string;
    showCancel: boolean;
    confirmText: string;
    cancelText: string;
    onConfirm: (() => void) | null;
    onCancel: (() => void) | null;
  };
  networkStatus: {
    isConnected: boolean;
    networkType: string;
  };
  pageStatus: {
    currentPage: string;
    isRefreshing: boolean;
    hasMore: boolean;
  };
  showLoading: (text?: string) => void;
  hideLoading: () => void;
  showToast: (message: string, type?: ToastType, duration?: number) => void;
  hideToast: () => void;
  showModal: (options: ModalOptions) => void;
  hideModal: () => void;
  updateNetworkStatus: (isConnected: boolean, networkType?: string) => void;
  setCurrentPage: (pagePath: string) => void;
  setRefreshing: (isRefreshing: boolean) => void;
  setHasMore: (hasMore: boolean) => void;
  resetPageStatus: () => void;
}

// 应用Store类型
export interface AppStore {
  appInfo: {
    version: string;
    name: string;
    environment: "development" | "production" | "staging";
  };
  systemInfo: SystemInfo;
  config: AppConfig;
  status: {
    isFirstLaunch: boolean;
    lastLaunchTime: number;
    launchCount: number;
    isBackground: boolean;
  };
  permissions: {
    location: boolean;
    camera: boolean;
    microphone: boolean;
    notification: boolean;
  };
  initSystemInfo: () => void;
  updateConfig: (config: Partial<AppConfig>) => void;
  setTheme: (theme: "light" | "dark") => void;
  setLanguage: (language: string) => void;
  updateStatus: (status: Partial<AppStore['status']>) => void;
  onAppLaunch: () => void;
  onAppBackground: () => void;
  onAppForeground: () => void;
  updatePermissions: (permissions: Partial<AppStore['permissions']>) => void;
  checkPermission: (type: PermissionType) => Promise<boolean>;
  requestPermission: (type: Exclude<PermissionType, "notification">) => Promise<boolean>;
  getAppStats: () => object;
}

// 所有Store的联合类型
export interface StoreType {
  user: UserStore;
  ui: UIStore;
  app: AppStore;
}

// Store绑定配置类型
export interface StoreBindingsConfig {
  store: any;
  fields: string[] | { [key: string]: string };
  actions?: string[] | { [key: string]: string };
}

// 页面Store绑定类型
export interface PageStoreBindings {
  storeBindings: any;
}
