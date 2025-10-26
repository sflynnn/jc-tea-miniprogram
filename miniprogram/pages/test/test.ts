import { updateTabBarSelected } from "../../utils/tabbar";

Page({
  data: {},

  onLoad() {
  },

  onReady() {
    // @ts-ignore
    updateTabBarSelected(this, "/pages/test/test");
  },

  onShow() {
    // @ts-ignore
    updateTabBarSelected(this, "/pages/test/test");
  },
});
