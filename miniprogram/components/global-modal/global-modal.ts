import { createStoreBindings, uiStore } from "../../store/index";

Component({
  options: {
    multipleSlots: false,
  },
  data: {
    modal: {
      visible: false,
      title: "",
      content: "",
      showCancel: true,
      confirmText: "确定",
      cancelText: "取消",
      confirmColor: "",
    },
  },
  lifetimes: {
    attached() {
      // 通过 mobx bindings 将 uiStore.modal 绑定到组件 data.modal
      // @ts-ignore
      this.storeBindings = createStoreBindings(this, {
        store: uiStore,
        fields: ["modal"],
      });
    },
    detached() {
      // @ts-ignore
      this.storeBindings?.destroyStoreBindings();
    },
  },
  methods: {
    onConfirm() {
      uiStore.confirmModal();
    },
    onCancel() {
      uiStore.cancelModal();
    },
    onMaskTap() {
      // 点击遮罩等同于取消
      if (this.data.modal.showCancel) {
        uiStore.cancelModal();
      }
    },
  },
});

