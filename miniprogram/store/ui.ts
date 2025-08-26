import { observable, action } from "mobx-miniprogram";

export const uiStore = observable({
  loading: false,
  toast: {
    visible: false,
    message: "",
    type: "success" as "success" | "error" | "warning",
  },

  showLoading: action(function (this: any) {
    this.loading = true;
  }),

  hideLoading: action(function (this: any) {
    this.loading = false;
  }),

  showToast: action(function (
    this: any,
    message: string,
    type: "success" | "error" | "warning" = "success"
  ) {
    this.toast = { visible: true, message, type };
  }),

  hideToast: action(function (this: any) {
    this.toast = { visible: false, message: "", type: "success" };
  }),
});
