/**
 * 全局 Alert 弹窗组件
 * 放置在应用根布局中
 */

import React, { useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Platform,
  Dimensions,
  Pressable,
} from 'react-native';
import { useDialogStore } from '@/store';

const { width: screenWidth } = Dimensions.get('window');
const alertWidth = Math.min(screenWidth - 80, 300);

export function AlertModal() {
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
        <Pressable style={styles.alertBox} onPress={() => {}}>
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
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertBox: {
    width: alertWidth,
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingTop: 20,
    paddingHorizontal: 16,
    paddingBottom: 16,
    zIndex: 10,
    elevation: 10,
    ...Platform.select({
      web: {
        boxShadow: '0 10px 40px rgba(0,0,0,0.25)',
      },
      default: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 20,
      },
    }),
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
  },
  buttonContainer: {
    flexDirection: 'row',
    marginTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E0E0E0',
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
    borderLeftColor: '#E0E0E0',
  },
  buttonSingle: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    marginTop: 8,
  },
  buttonSingleDanger: {
    marginTop: 8,
  },
  buttonText: {
    fontSize: 17,
    color: '#007AFF',
  },
  buttonTextOnBlue: {
    color: '#fff',
    fontWeight: '600',
  },
  cancelText: {
    color: '#666',
  },
  destructiveText: {
    color: '#FF3B30',
  },
});
