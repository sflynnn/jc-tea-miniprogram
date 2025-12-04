export type TabbarItem = {
  pagePath: string;
  text: string;
  iconName: string;
};

export const TABBAR_ITEMS: TabbarItem[] = [
  { pagePath: "/pages/index/index", text: "首页", iconName: "home" },
  // 对应商品列表页路径，需与 app.json 中 tabBar 配置保持一致
  { pagePath: "/pages/products-list/products-list", text: "商品", iconName: "shop" },
  // 购物车列表页
  { pagePath: "/pages/cart-list/cart-list", text: "购物车", iconName: "cart" },
  { pagePath: "/pages/userProfile/userProfile", text: "我的", iconName: "user" },
];

export const TABBAR_PATHS = TABBAR_ITEMS.map((i) => i.pagePath);
