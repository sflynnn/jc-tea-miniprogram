import { updateTabBarSelected } from "../../utils/tabbar";

Page({
  data: {},

  onLoad() {
    console.log("Test page onLoad");
  },

  onReady() {
    console.log("Test page onReady");
    // @ts-ignore
    updateTabBarSelected(this, "/pages/test/test");
  },

  onShow() {
    console.log("Test page onShow");
    // @ts-ignore
    updateTabBarSelected(this, "/pages/test/test");
  },
});
