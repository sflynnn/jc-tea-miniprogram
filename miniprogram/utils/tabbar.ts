/**
 * TabBar状态管理工具
 */

// 使用页面上下文的 getTabBar()，不依赖全局声明

/**
 * 更新TabBar选中状态
 * @param pagePath 当前页面路径
 */
export function updateTabBarSelected(pageCtx: any, pagePath: string) {
  console.log("updateTabBarSelected called with:", pagePath);

  // 添加延时确保TabBar组件已加载
  setTimeout(() => {
    try {
      const tabbar =
        pageCtx && typeof pageCtx.getTabBar === "function"
          ? pageCtx.getTabBar()
          : null;
      console.log("TabBar instance:", tabbar);

      if (tabbar && tabbar.setData) {
        const list = tabbar.data.list;
        const index = list.findIndex((item: any) => item.pagePath === pagePath);

        console.log("TabBar update:", {
          pagePath,
          index,
          currentSelected: tabbar.data.selected,
          list: list.map((item: any) => item.pagePath),
        });

        if (index !== -1) {
          console.log(
            `Setting TabBar selected from ${tabbar.data.selected} to ${index}`
          );
          tabbar.setData({
            selected: index,
          });

          // 验证是否设置成功
          setTimeout(() => {
            console.log("TabBar selected after update:", tabbar.data.selected);
          }, 10);
        } else {
          console.warn("Page path not found in TabBar list:", pagePath);
        }
      } else {
        console.error("TabBar instance invalid or not ready:", tabbar);
      }
    } catch (error) {
      console.error("TabBar update error:", error);
    }
  }, 100); // 增加延时到100ms
}

/**
 * 获取当前页面的TabBar索引
 * @param pagePath 页面路径
 * @returns TabBar索引，如果不是TabBar页面返回-1
 */
export function getTabBarIndex(pagePath: string): number {
  const tabBarPages = [
    "/pages/index/index",
    "/pages/test/test",
    "/pages/userProfile/userProfile",
  ];

  return tabBarPages.findIndex((page) => page === pagePath);
}
