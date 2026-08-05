/**
 * 全局 Dialog 状态管理
 * 用于跨平台的 Alert/Confirm 弹窗
 */

import { create } from 'zustand';

interface DialogButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

interface DialogState {
  visible: boolean;
  title: string;
  message: string;
  buttons: DialogButton[];
  show: (title: string, message?: string, buttons?: DialogButton[]) => void;
  hide: () => void;
}

export const useDialogStore = create<DialogState>()((set) => ({
  visible: false,
  title: '',
  message: '',
  buttons: [],

  show: (title, message = '', buttons = []) => {
    const defaultButtons = buttons.length > 0 ? buttons : [
      { text: '确定' }
    ];
    set({ visible: true, title, message, buttons: defaultButtons });
  },

  hide: () => {
    set({ visible: false });
  },
}));

// 便捷方法 - 替代 Alert.alert
export const alert = {
  show: (title: string, message?: string, buttons?: DialogButton[]) => {
    useDialogStore.getState().show(title, message, buttons);
  },
  hide: () => {
    useDialogStore.getState().hide();
  },
  alert: (title: string, message?: string) => {
    useDialogStore.getState().show(title, message);
  },
  confirm: (title: string, message: string, onConfirm: () => void) => {
    useDialogStore.getState().show(title, message, [
      { text: '取消', style: 'cancel' },
      { text: '确定', onPress: onConfirm },
    ]);
  },
};
