export type TabbarItem = {
  pagePath: string;
  text: string;
  iconName: string;
};

export const TABBAR_ITEMS: TabbarItem[] = [
  { pagePath: "/pages/index/index", text: "首页", iconName: "home" },
  { pagePath: "/pages/products/products", text: "商品", iconName: "shop" },
  { pagePath: "/pages/orders/orders", text: "订单", iconName: "bill" },
  { pagePath: "/pages/userProfile/userProfile", text: "我的", iconName: "user" },
];

export const TABBAR_PATHS = TABBAR_ITEMS.map((i) => i.pagePath);
