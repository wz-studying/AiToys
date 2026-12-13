
import React, { useState, useCallback } from 'react';

import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { EMOTION_LIST, emotionStore, type EmotionTag, type EmotionRecord } from '@/api/emotionApi';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';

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
  const styles = useStyles();
  const c = useSemanticColors();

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
                  placeholderTextColor={c.textTertiary}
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
                  <ActivityIndicator color={c.info} />
                </View>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: c.overlay,
    justifyContent: 'flex-end',
  },
  kbWrap: {
    width: '100%',
  },
  sheet: {
    backgroundColor: c.cardAlt,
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
    backgroundColor: c.card,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  cancelText: {
    fontSize: 15,
    color: c.textSecondary,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: c.textPrimary,
  },
  saveText: {
    fontSize: 15,
    fontWeight: '600',
    color: c.info,
  },
  saveTextDisabled: {
    color: c.textTertiary,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: c.textPrimary,
    marginBottom: 4,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: c.textSecondary,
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
    backgroundColor: c.card,
    borderRadius: 14,
    padding: 10,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  emotionCardSelected: {
    borderColor: c.info,
    backgroundColor: c.infoTint,
  },
  emotionEmoji: {
    fontSize: 30,
    marginBottom: 4,
  },
  emotionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: c.textPrimary,
    marginBottom: 1,
  },
  emotionLabelSelected: {
    color: c.info,
  },
  emotionDesc: {
    fontSize: 10,
    color: c.textTertiary,
  },
  checkBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: c.info,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkText: {
    color: c.textInverse,
    fontSize: 11,
    fontWeight: '700',
  },
  noteSection: {
    backgroundColor: c.card,
    borderRadius: 14,
    padding: 14,
  },
  noteLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: c.textPrimary,
    marginBottom: 8,
  },
  noteInput: {
    backgroundColor: c.cardAlt,
    borderRadius: 10,
    padding: 10,
    fontSize: 14,
    color: c.textPrimary,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  noteCount: {
    fontSize: 11,
    color: c.textTertiary,
    textAlign: 'right',
    marginTop: 6,
  },
  savingMask: {
    paddingVertical: 10,
    alignItems: 'center',
  },
});

const useStyles = createThemedStyles(makeStyles);
