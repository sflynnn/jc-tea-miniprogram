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
    iconPath: "/assets/images/home-tab-black.png",
    selectedIconPath: "/assets/images/home-tab-selected-blue.png",
  },
  // 对应商品列表页路径，需与 app.json 中 tabBar 配置保持一致
  {
    pagePath: "/pages/products-list/products-list",
    text: "商城",
    iconPath: "/assets/images/shop-tab-black.png",
    selectedIconPath: "/assets/images/shop-tab-selected-blue.png",
  },
  // 购物车列表页
  {
    pagePath: "/pages/cart-list/cart-list",
    text: "购物车",
    iconPath: "/assets/images/cart-tab-black.png",
    selectedIconPath: "/assets/images/cart-tab-selected-blue.png",
  },
  {
    pagePath: "/pages/userProfile/userProfile",
    text: "我的",
    iconPath: "/assets/images/profile-tab-black.png",
    selectedIconPath: "/assets/images/profile-tab-selected-blue.png",
  },
];

export const TABBAR_PATHS = TABBAR_ITEMS.map((i) => i.pagePath);
