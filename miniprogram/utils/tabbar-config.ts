export type TabbarItem = {
  pagePath: string;
  text: string;
  iconText: string;
};

export const TABBAR_ITEMS: TabbarItem[] = [
  { pagePath: "/pages/index/index", text: "首页", iconText: "🏠" },
  { pagePath: "/pages/test/test", text: "测试", iconText: "🧪" },
  { pagePath: "/pages/userProfile/userProfile", text: "我的", iconText: "👤" },
];

export const TABBAR_PATHS = TABBAR_ITEMS.map((i) => i.pagePath);
