/**
 * 全局 Alert 弹窗组件
 * 放置在应用根布局中
 */

import React, { useCallback } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet, Platform, Dimensions, Pressable } from 'react-native';
import { useDialogStore } from '@/store';
import { boxShadowOf } from '@/styles/shadow';


import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';
const { width: screenWidth } = Dimensions.get('window');
const alertWidth = Math.min(screenWidth - 80, 300);

export function AlertModal() {
  const styles = useStyles();

  const { visible, title, message, buttons, hide } = useDialogStore();

  const handleButtonPress = useCallback((button: any) => {
    hide();
    if (button.onPress) {
      setTimeout(() => button.onPress(), 150);
    }
  }, [hide]);

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={hide}
      statusBarTranslucent
    >
      <Pressable style={styles.overlay} onPress={hide}>
        <View style={styles.alertBox}>
          <Text style={styles.title}>{title}</Text>
          {message ? <Text style={styles.message}>{message}</Text> : null}
          <View
            style={[
              styles.buttonContainer,
              buttons?.length === 1 &&
                buttons[0]?.style !== 'destructive' &&
                styles.buttonContainerSingle,
            ]}
          >
            {buttons?.map((button, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.button,
                  index > 0 && styles.buttonBorder,
                  buttons?.length === 1 && button.style !== 'destructive' && styles.buttonSingle,
                  buttons?.length === 1 && button.style === 'destructive' && styles.buttonSingleDanger,
                ]}
                onPress={() => handleButtonPress(button)}
              >
                <Text
                  style={[
                    styles.buttonText,
                    buttons?.length === 1 && button.style !== 'destructive' && styles.buttonTextOnBlue,
                    button.style === 'cancel' && styles.cancelText,
                    button.style === 'destructive' && styles.destructiveText,
                  ]}
                >
                  {button.text}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Pressable>
    </Modal>
  );
}

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: c.overlay,
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertBox: {
    width: alertWidth,
    backgroundColor: c.card,
    borderRadius: 14,
    paddingTop: 20,
    paddingHorizontal: 16,
    paddingBottom: 16,
    zIndex: 10,
    elevation: 10,
    ...Platform.select({
      web: {
        boxShadow: boxShadowOf({ y: 5, blur: 20, color: c.textPrimary, opacity: 0.25 }),
      },
      default: {
        boxShadow: boxShadowOf({ y: 10, blur: 20, color: c.textPrimary, opacity: 0.25 }),
      },
    }),
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
    color: c.textPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    color: c.textSecondary,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
  },
  buttonContainer: {
    flexDirection: 'row',
    marginTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.border,
  },
  buttonContainerSingle: {
    borderTopWidth: 0,
    marginTop: 0,
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonBorder: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: c.border,
  },
  buttonSingle: {
    backgroundColor: c.info,
    borderRadius: 8,
    marginTop: 8,
  },
  buttonSingleDanger: {
    marginTop: 8,
  },
  buttonText: {
    fontSize: 17,
    color: c.info,
  },
  buttonTextOnBlue: {
    color: c.textInverse,
    fontWeight: '600',
  },
  cancelText: {
    color: c.textSecondary,
  },
  destructiveText: {
    color: c.danger,
  },
});

const useStyles = createThemedStyles(makeStyles);
