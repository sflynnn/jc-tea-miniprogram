export type TabbarItem = {
  pagePath: string;
  text: string;
  iconPath: string; // 正常状态图标路径
  selectedIconPath: string; // 选中状态图标路径
};

export const TABBAR_ITEMS: TabbarItem[] = [
  { 
    pagePath: "/pages/index/index", 
    text: "首页", 
    iconPath: "/assets/images/首页UI 黑色.png",
    selectedIconPath: "/assets/images/首页UI选中 深蓝色.png"
  },
  // 对应商品列表页路径，需与 app.json 中 tabBar 配置保持一致
  { 
    pagePath: "/pages/products-list/products-list", 
    text: "商城", 
    iconPath: "/assets/images/商城UI 黑色.png",
    selectedIconPath: "/assets/images/商城UI打开 深蓝色.png"
  },
  // 购物车列表页
  { 
    pagePath: "/pages/cart-list/cart-list", 
    text: "购物车", 
    iconPath: "/assets/images/购物车UI 黑色.png",
    selectedIconPath: "/assets/images/购物车UI使用 深蓝色.png"
  },
  { 
    pagePath: "/pages/userProfile/userProfile", 
    text: "我的", 
    iconPath: "/assets/images/我的UI 黑色.png",
    selectedIconPath: "/assets/images/我的UI选中 深蓝色.png"
  },
];

export const TABBAR_PATHS = TABBAR_ITEMS.map((i) => i.pagePath);
