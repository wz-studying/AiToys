/**
 * 情绪记录弹窗
 *
 * 内容与 /emotion 页面一致（数据源共用 api/emotion），只是用 Modal 弹窗形式展示
 *
 * 用法：
 *   <EmotionRecordModal
 *     visible={modalOpen}
 *     childId={currentChild?.id}
 *     onClose={() => setModalOpen(false)}
 *     onSaved={(record) => setTodayEmotion(record)}
 *   />
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import {
  EMOTION_LIST,
  emotionStore,
  type EmotionTag,
  type EmotionRecord,
} from '@/api/emotionApi';

interface Props {
  visible: boolean;
  childId?: number;
  onClose: () => void;
  onSaved?: (record: EmotionRecord) => void;
}

export const EmotionRecordModal: React.FC<Props> = ({
  visible,
  childId,
  onClose,
  onSaved,
}) => {
  const [selected, setSelected] = useState<EmotionTag | null>(null);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const reset = useCallback(() => {
    setSelected(null);
    setNote('');
    setSaving(false);
  }, []);

  const handleClose = useCallback(() => {
    reset();
    onClose();
  }, [reset, onClose]);

  const handleSave = useCallback(async () => {
    if (!selected || !childId || saving) return;
    setSaving(true);
    try {
      const record = await emotionStore.addRecord(
        childId,
        selected,
        note.trim() || undefined,
      );
      onSaved?.(record);
      reset();
      onClose();
    } catch {
      setSaving(false);
    }
  }, [selected, childId, note, saving, onSaved, onClose, reset]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View style={styles.backdrop}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.kbWrap}
        >
          <View style={styles.sheet}>
            {/* 顶部条 */}
            <View style={styles.header}>
              <TouchableOpacity onPress={handleClose} hitSlop={10}>
                <Text style={styles.cancelText}>取消</Text>
              </TouchableOpacity>
              <Text style={styles.headerTitle}>记录今日情绪</Text>
              <TouchableOpacity
                onPress={handleSave}
                disabled={!selected || saving}
                hitSlop={10}
              >
                <Text
                  style={[
                    styles.saveText,
                    (!selected || saving) && styles.saveTextDisabled,
                  ]}
                >
                  {saving ? '保存中…' : '保存'}
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.title}>今天感觉怎么样？</Text>
              <Text style={styles.subtitle}>
                记录此刻的情绪，帮助更好地了解孩子
              </Text>

              {/* 情绪选择网格 */}
              <View style={styles.emotionGrid}>
                {EMOTION_LIST.map((item) => {
                  const isSelected = selected === item.key;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      style={[styles.emotionCard, isSelected && styles.emotionCardSelected]}
                      onPress={() => setSelected(item.key)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.emotionEmoji}>{item.emoji}</Text>
                      <Text
                        style={[
                          styles.emotionLabel,
                          isSelected && styles.emotionLabelSelected,
                        ]}
                      >
                        {item.label}
                      </Text>
                      <Text style={styles.emotionDesc}>{item.desc}</Text>
                      {isSelected && (
                        <View style={styles.checkBadge}>
                          <Text style={styles.checkText}>✓</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* 备注输入 */}
              <View style={styles.noteSection}>
                <Text style={styles.noteLabel}>写点什么（可选）</Text>
                <TextInput
                  style={styles.noteInput}
                  placeholder="描述一下此刻的心情..."
                  placeholderTextColor="#9AA3B2"
                  multiline
                  numberOfLines={3}
                  value={note}
                  onChangeText={setNote}
                  maxLength={200}
                />
                <Text style={styles.noteCount}>{note.length}/200</Text>
              </View>

              {saving && (
                <View style={styles.savingMask}>
                  <ActivityIndicator color="#007AFF" />
                </View>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.5)',
    justifyContent: 'flex-end',
  },
  kbWrap: {
    width: '100%',
  },
  sheet: {
    backgroundColor: '#F2F4F7',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  cancelText: {
    fontSize: 15,
    color: '#6B7280',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
  },
  saveText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#007AFF',
  },
  saveTextDisabled: {
    color: '#B0B7C3',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 18,
    textAlign: 'center',
  },
  emotionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
    marginBottom: 18,
  },
  emotionCard: {
    width: '30%',
    margin: '1.5%',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 10,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  emotionCardSelected: {
    borderColor: '#007AFF',
    backgroundColor: '#EAF4FF',
  },
  emotionEmoji: {
    fontSize: 30,
    marginBottom: 4,
  },
  emotionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 1,
  },
  emotionLabelSelected: {
    color: '#007AFF',
  },
  emotionDesc: {
    fontSize: 10,
    color: '#9AA3B2',
  },
  checkBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  noteSection: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
  },
  noteLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 8,
  },
  noteInput: {
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
    padding: 10,
    fontSize: 14,
    color: '#0F172A',
    minHeight: 80,
    textAlignVertical: 'top',
  },
  noteCount: {
    fontSize: 11,
    color: '#9AA3B2',
    textAlign: 'right',
    marginTop: 6,
  },
  savingMask: {
    paddingVertical: 10,
    alignItems: 'center',
  },
});
