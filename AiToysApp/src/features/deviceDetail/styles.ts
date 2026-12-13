import { StyleSheet } from 'react-native';
import type { SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';

export const makeDeviceDetailStyles = (c: SemanticColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.card,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 12,
      paddingVertical: 8,
      backgroundColor: c.card,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    backBtn: {
      width: 40,
      height: 40,
      alignItems: 'center',
      justifyContent: 'center',
    },
    backIcon: {
      fontSize: 24,
      color: c.textPrimary,
    },
    headerTitle: {
      fontSize: 17,
      fontWeight: '600',
      color: c.textPrimary,
    },
    headerRight: {
      width: 40,
    },
    scrollView: {
      flex: 1,
    },
    scrollContent: {
      padding: 16,
    },
    statusCard: {
      padding: 20,
    },
    statusHeader: {
      marginBottom: 20,
    },
    statusRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
    },
    statusDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      marginRight: 8,
    },
    statusText: {
      fontSize: 14,
      color: c.textSecondary,
    },
    deviceName: {
      fontSize: 24,
      fontWeight: '700',
      color: c.textPrimary,
    },
    batterySection: {
      marginBottom: 20,
    },
    batteryLabel: {
      fontSize: 13,
      color: c.textSecondary,
      marginBottom: 8,
    },
    batteryBarLarge: {
      height: 12,
      backgroundColor: c.border,
      borderRadius: 6,
      overflow: 'hidden',
      marginBottom: 8,
    },
    batteryFillLarge: {
      height: '100%',
      borderRadius: 6,
    },
    batteryInfoRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    batteryPercent: {
      fontSize: 28,
      fontWeight: '700',
      color: c.textPrimary,
    },
    batteryRemaining: {
      fontSize: 13,
      color: c.textSecondary,
    },
    metaRow: {
      flexDirection: 'row',
      gap: 16,
    },
    metaItem: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    metaIcon: {
      fontSize: 16,
      marginRight: 6,
    },
    metaText: {
      fontSize: 13,
      color: c.textSecondary,
    },
    section: {
      marginTop: 16,
    },
    sectionTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: c.textSecondary,
      marginBottom: 8,
    },
    infoCard: {
      padding: 0,
      overflow: 'hidden',
    },
    infoRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 12,
      paddingHorizontal: 12,
    },
    infoRowBorder: {
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    infoLabel: {
      fontSize: 15,
      color: c.textPrimary,
    },
    infoRight: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      justifyContent: 'flex-end',
      marginLeft: 12,
    },
    infoValue: {
      fontSize: 14,
      color: c.textSecondary,
      maxWidth: 180,
    },
    infoAction: {
      marginLeft: 8,
      padding: 4,
    },
    infoActionText: {
      fontSize: 16,
    },
    actionCard: {
      padding: 0,
      overflow: 'hidden',
    },
    actionItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 12,
      paddingHorizontal: 12,
    },
    actionItemLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    actionItemIcon: {
      fontSize: 20,
      marginRight: 12,
    },
    actionItemText: {
      fontSize: 15,
      color: c.textPrimary,
    },
    actionItemArrow: {
      fontSize: 20,
      color: c.textSecondary,
    },
    updateBadge: {
      backgroundColor: c.danger,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 4,
      marginLeft: 8,
    },
    updateBadgeText: {
      fontSize: 10,
      color: c.textInverse,
      fontWeight: '600',
    },
    updateResult: {
      paddingHorizontal: 12,
      paddingBottom: 12,
      backgroundColor: c.chipBg,
    },
    updateResultText: {
      fontSize: 13,
      color: c.brandText,
    },
    unbindButton: {
      alignItems: 'center',
      paddingVertical: 16,
      backgroundColor: c.card,
      borderRadius: 12,
    },
    unbindText: {
      fontSize: 15,
      color: c.danger,
      fontWeight: '600',
    },
    bottomSpace: {
      height: 40,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: c.overlay,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 16,
    },
    modalOverlayBackdrop: {
      ...StyleSheet.absoluteFill,
      backgroundColor: 'transparent',
    },
    modalContent: {
      width: '100%',
      maxWidth: 360,
      backgroundColor: c.card,
      borderRadius: 16,
      padding: 20,
    },
    rebootModalContent: {
      alignItems: 'center',
    },
    modalTitle: {
      fontSize: 17,
      fontWeight: '700',
      color: c.textPrimary,
      marginBottom: 8,
    },
    modalDesc: {
      fontSize: 14,
      color: c.textSecondary,
      marginBottom: 20,
      lineHeight: 20,
    },
    modalInput: {
      backgroundColor: c.cardAlt,
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 12,
      fontSize: 15,
      color: c.textPrimary,
      borderWidth: 1,
      borderColor: c.border,
      marginBottom: 20,
    },
    modalActions: {
      flexDirection: 'row',
      gap: 8,
    },
    modalBtn: {
      flex: 1,
      height: 44,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalBtnCancel: {
      backgroundColor: c.cardAlt,
    },
    modalBtnCancelText: {
      fontSize: 15,
      color: c.textPrimary,
      fontWeight: '500',
    },
    modalBtnConfirm: {
      backgroundColor: c.brand,
    },
    modalBtnDisabled: {
      opacity: 0.6,
    },
    modalBtnConfirmText: {
      fontSize: 15,
      color: c.textInverse,
      fontWeight: '600',
    },
    modalBtnDanger: {
      backgroundColor: c.danger,
    },
    modalBtnDangerText: {
      fontSize: 15,
      color: c.textInverse,
      fontWeight: '600',
    },
  });

export const useDeviceDetailStyles = createThemedStyles(makeDeviceDetailStyles);

export type DeviceDetailStyles = ReturnType<typeof makeDeviceDetailStyles>;
