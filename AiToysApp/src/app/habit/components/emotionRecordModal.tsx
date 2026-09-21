/**
 * EmotionRecordModal
 *
 * 情绪记录弹窗
 * - 5 个情绪按钮横向排列（😊😐😢😡😨）
 * - 选中的高亮
 * - 事件描述输入框
 * - 提交 / 取消按钮
 *
 * 用法：
 *   <EmotionRecordModal
 *     visible={open}
 *     onClose={() => setOpen(false)}
 *     onSubmit={async (data) => { await submit(data) }}
 *   />
 */

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import { habitStyles } from '../styles';
import { EMOTION_META, type EmotionType } from './emotionMeta';
import { HABIT } from '@/constants/messages';
import { toast } from '@/store/useToastStore';

export interface EmotionSubmitPayload {
  emotionType?: EmotionType | null;
  eventText?: string;
}

interface Props {
  visible: boolean;
  /** 提交按钮 loading */
  submitting?: boolean;
  onClose: () => void;
  onSubmit: (payload: EmotionSubmitPayload) => Promise<void> | void;
}

const ORDER: EmotionType[] = ['happy', 'calm', 'sad', 'angry', 'scared'];

export const EmotionRecordModal = React.memo(function EmotionRecordModal({
  visible,
  submitting,
  onClose,
  onSubmit,
}: Props) {
  const [selected, setSelected] = useState<EmotionType | null>(null);
  const [note, setNote] = useState('');

  // 弹窗关闭后清空状态
  useEffect(() => {
    if (!visible) {
      setSelected(null);
      setNote('');
    }
  }, [visible]);

  // 是否可提交：情绪 + 文字至少有一项
  const trimmedNote = note.trim();
  const canSubmit = (selected !== null || trimmedNote.length > 0) && !submitting;

  const handleSubmit = async () => {
    if (submitting) return;
    // 校验：情绪和文字至少一项
    if (!selected && trimmedNote.length === 0) {
      toast.warning('请选择情绪或描述一下今天');
      return;
    }
    await onSubmit({
      emotionType: selected,
      eventText: trimmedNote || undefined,
    });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable style={habitStyles.modalBackdrop} onPress={onClose}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ width: '100%' }}
          pointerEvents="box-none"
        >
          <Pressable
            style={habitStyles.modalSheet}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={habitStyles.modalHandle} />
            <Text style={habitStyles.modalTitle}>{HABIT.EmotionTitle}</Text>

            {/* 五个情绪按钮 */}
            <View style={habitStyles.emotionOptionsRow}>
              {ORDER.map((key) => {
                const meta = EMOTION_META[key];
                const isSel = selected === key;
                return (
                  <TouchableOpacity
                    key={key}
                    style={[
                      habitStyles.emotionOption,
                      isSel && habitStyles.emotionOptionSelected,
                    ]}
                    activeOpacity={0.7}
                    onPress={() => setSelected(key)}
                  >
                    <Text style={habitStyles.emotionOptionEmoji}>{meta.emoji}</Text>
                    <Text
                      style={[
                        habitStyles.emotionOptionLabel,
                        isSel && habitStyles.emotionOptionLabelSelected,
                      ]}
                    >
                      {meta.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* 事件描述 */}
            <TextInput
              style={habitStyles.emotionNoteInput}
              placeholder={HABIT.EmotionPlaceholder}
              placeholderTextColor="#9AA3B2"
              multiline
              value={note}
              onChangeText={setNote}
              maxLength={200}
            />

            {/* 按钮 */}
            <View style={habitStyles.modalBtnRow}>
              <TouchableOpacity
                style={habitStyles.modalCancelBtn}
                onPress={onClose}
                activeOpacity={0.8}
              >
                <Text style={habitStyles.modalCancelBtnText}>{HABIT.Cancel}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  habitStyles.modalSubmitBtn,
                  !canSubmit && habitStyles.modalSubmitBtnDisabled,
                ]}
                onPress={handleSubmit}
                activeOpacity={0.8}
                disabled={!canSubmit}
              >
                {submitting ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={habitStyles.modalSubmitBtnText}>{HABIT.Submit}</Text>
                )}
              </TouchableOpacity>
            </View>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
});
