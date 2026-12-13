import { StyleSheet } from 'react-native';
import type { SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';

/** 右侧"删除"按钮区域宽度 */
export const ACTION_WIDTH = 96;

export const makeAccountSwitchStyles = (c: SemanticColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: c.cardAlt,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: c.card,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  backButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backText: {
    fontSize: 28,
    color: c.info,
    fontWeight: '300',
  },
  headerAction: {
    minWidth: 60,
    height: 36,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: 8,
  },
  headerActionText: {
    fontSize: 15,
    color: c.info,
    fontWeight: '500',
  },
  body: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: c.textPrimary,
  },
  placeholder: {
    width: 36,
  },
  scrollContent: {
    padding: 12,
    paddingBottom: 32,
  },
  sectionTitle: {
    fontSize: 13,
    color: c.textTertiary,
    marginBottom: 8,
    marginTop: 12,
    marginLeft: 4,
    fontWeight: '500',
  },
  emptyCard: {
    backgroundColor: c.card,
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    marginBottom: 4,
  },
  emptyEmoji: {
    fontSize: 40,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: c.textTertiary,
  },
  accountCard: {
    backgroundColor: c.card,
    borderRadius: 12,
    overflow: 'hidden',
  },
  accountItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    backgroundColor: c.card,
  },
  accountItemInner: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  checkboxTick: {
    color: c.textInverse,
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 16,
  },
  accountAvatarCurrent: {
    opacity: 0.55,
  },
  accountAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: c.tints.sky,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  accountAvatarText: {
    fontSize: 18,
    fontWeight: '600',
    color: c.info,
  },
  accountInfo: {
    flex: 1,
  },
  accountNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  accountName: {
    fontSize: 15,
    fontWeight: '600',
    color: c.textPrimary,
    marginRight: 6,
  },
  currentBadge: {
    backgroundColor: c.success,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  currentBadgeText: {
    fontSize: 10,
    color: c.textInverse,
    fontWeight: '600',
  },
  accountMeta: {
    fontSize: 12,
    color: c.textTertiary,
    marginTop: 2,
  },
  accountTime: {
    fontSize: 11,
    color: c.textTertiary,
    marginTop: 4,
  },
  // 账号摘要：设备 / 习惯 / 积分
  accountStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 6,
    gap: 8,
  },
  accountStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.infoTint,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    maxWidth: 140,
  },
  accountStatIcon: {
    fontSize: 11,
    marginRight: 4,
  },
  accountStatText: {
    fontSize: 11,
    color: c.info,
    fontWeight: '500',
  },
  accountArrow: {
    fontSize: 20,
    color: c.textTertiary,
  },
  divider: {
    position: 'absolute',
    left: 16,
    right: 0,
    bottom: 0,
    height: 1,
    backgroundColor: c.cardAlt,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.card,
    borderRadius: 12,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: c.info,
    borderStyle: 'dashed',
  },
  addBtnIcon: {
    fontSize: 18,
    marginRight: 8,
    color: c.info,
  },
  addBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: c.info,
  },
  hint: {
    fontSize: 12,
    color: c.textTertiary,
    textAlign: 'center',
    marginTop: 20,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: c.overlay,
  },
  modalContent: {
    backgroundColor: c.card,
    borderRadius: 16,
    padding: 20,
    width: '85%',
    maxWidth: 340,
    zIndex: 1,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: c.textPrimary,
    textAlign: 'center',
  },
  modalSubTitle: {
    fontSize: 13,
    color: c.textTertiary,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 14,
  },
  modalField: {
    marginBottom: 12,
  },
  modalFieldLabel: {
    fontSize: 13,
    color: c.textSecondary,
    marginBottom: 6,
    fontWeight: '500',
  },
  modalInputBare: {
    backgroundColor: c.cardAlt,
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    borderWidth: 1,
    borderColor: c.border,
    color: c.textPrimary,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.cardAlt,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: c.border,
  },
  passwordInput: {
    flex: 1,
    padding: 12,
    fontSize: 15,
    color: c.textPrimary,
  },
  eyeButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  eyeIcon: {
    fontSize: 18,
  },
  modalButtons: {
    flexDirection: 'row',
    marginTop: 8,
  },
  modalCancelButton: {
    flex: 1,
    padding: 14,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: c.cardAlt,
    marginRight: 8,
  },
  modalCancelText: {
    fontSize: 15,
    color: c.textSecondary,
  },
  modalConfirmButton: {
    flex: 1,
    padding: 14,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: c.info,
    marginLeft: 8,
  },
  modalConfirmText: {
    fontSize: 15,
    color: c.textInverse,
    fontWeight: '600',
  },
  dangerButton: {
    backgroundColor: c.danger,
  },
  confirmMessage: {
    fontSize: 14,
    color: c.textSecondary,
    textAlign: 'center',
    marginBottom: 18,
    lineHeight: 20,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: c.cardAlt,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  modalCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: c.borderStrong,
    backgroundColor: c.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginTop: 1,
  },
  modalCheckboxSelected: {
    backgroundColor: c.info,
    borderColor: c.info,
  },
  checkboxTextWrap: {
    flex: 1,
  },
  checkboxLabel: {
    fontSize: 14,
    color: c.textPrimary,
    fontWeight: '500',
    marginBottom: 4,
  },
  checkboxSubLabel: {
    fontSize: 12,
    color: c.textTertiary,
    lineHeight: 17,
  },
  // 行左滑删除
  swipeWrapper: {
    backgroundColor: c.danger,
    overflow: 'hidden',
  },
  swipeActionLayer: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: ACTION_WIDTH,
    justifyContent: 'center',
    alignItems: 'stretch',
  },
  swipeDeleteBtn: {
    flex: 1,
    backgroundColor: c.danger,
    justifyContent: 'center',
    alignItems: 'center',
  },
  swipeDeleteText: {
    color: c.textInverse,
    fontSize: 15,
    fontWeight: '600',
  },
  // 管理模式下每行最左侧的圆形删除标记
  deleteMark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: c.danger,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  deleteMarkDisabled: {
    backgroundColor: c.dangerTint,
  },
  deleteMarkIcon: {
    color: c.textInverse,
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 16,
  },

  // 切换动画遮罩
  switchOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: c.info,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchContent: {
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  switchEmoji: {
    fontSize: 56,
    marginBottom: 16,
  },
  switchTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: c.textInverse,
    marginBottom: 6,
  },
  switchSub: {
    fontSize: 14,
    color: c.textOnBrandMuted,
  },
});

export const useAccountSwitchStyles = createThemedStyles(makeAccountSwitchStyles);

export type AccountSwitchStyles = ReturnType<typeof makeAccountSwitchStyles>;
