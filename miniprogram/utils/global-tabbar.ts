/**
 * 全局TabBar状态管理备用方案
 */

// 全局状态
let globalTabBarState = {
  selected: 0,
  instance: null as any,
};

/**
 * 注册TabBar实例
 */
export function registerTabBar(instance: any) {
  console.log("Registering TabBar instance:", instance);
  globalTabBarState.instance = instance;
}

/**
 * 更新TabBar状态（备用方案）
 */
export function updateTabBarGlobal(pagePath: string) {
  const tabBarPages = [
    "/pages/index/index",
    "/pages/test/test",
    "/pages/userProfile/userProfile",
  ];

  const index = tabBarPages.findIndex((page) => page === pagePath);

  if (index !== -1) {
    globalTabBarState.selected = index;

    if (globalTabBarState.instance && globalTabBarState.instance.setData) {
      globalTabBarState.instance.setData({
        selected: index,
      });
      console.log("Global TabBar state updated to:", index);
    }
  }
}

export { globalTabBarState };
