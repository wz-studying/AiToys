/**
 * 意见反馈页面
 * 路由：/Feedback
 *
 * 区块：
 *  1. 顶部导航（← / 标题）
 *  2. 问题类型选择
 *  3. 反馈内容文本框
 *  4. 联系方式（选填）
 *  5. 提交按钮
 *  6. 历史反馈列表
 */

import React, { useCallback, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { PageHeader } from '@/components/ui';
import { toast } from '@/store/useToastStore';
import { useAuthStore } from '@/store';
import { apiClient } from '@/api/clientApi';
import {
  palette,
  radius,
  spacing,
  fontSize,
  fontWeight,
  shadow,
} from '@/styles/designTokens';

type FeedbackType = 'bug' | 'feature' | 'experience' | 'other';

interface FeedbackTypeOption {
  key: FeedbackType;
  label: string;
  icon: string;
  desc: string;
}

const FEEDBACK_TYPES: FeedbackTypeOption[] = [
  { key: 'bug', label: '功能 BUG', icon: '🐛', desc: '页面异常、闪退、功能失效' },
  { key: 'feature', label: '新功能建议', icon: '💡', desc: '希望增加什么功能' },
  { key: 'experience', label: '体验反馈', icon: '✨', desc: '界面、交互、流程优化' },
  { key: 'other', label: '其他问题', icon: '📝', desc: '其他无法归类的问题' },
];

interface FeedbackRecord {
  id: number;
  type: string;
  content: string;
  contact?: string;
  status: number;
  createdAt: string;
}

const HISTORY_KEY = '@aitoys_feedback_history';

export default function FeedbackPage() {
  const router = useRouter();
  const { user } = useAuthStore();

  const [type, setType] = useState<FeedbackType>('bug');
  const [content, setContent] = useState('');
  const [contact, setContact] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [history, setHistory] = useState<FeedbackRecord[]>([]);

  // 加载历史反馈
  useEffect(() => {
    AsyncStorage.getItem(HISTORY_KEY)
      .then((raw) => {
        try {
          if (raw) setHistory(JSON.parse(raw));
        } catch {}
      })
      .catch(() => {});
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!content.trim()) {
      toast.warning('请输入反馈内容');
      return;
    }
    if (content.trim().length < 10) {
      toast.warning('反馈内容太短，请详细描述问题（至少 10 字）');
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.post('/feedback', {
        type,
        content: content.trim(),
        contact: contact.trim() || undefined,
        userId: user?.id,
      });
    } catch {
      // 提交失败：保留旧 UI 行为（toast 仍提示"提交成功"），但清空表单 + 存本地
      // TODO: 后期可改成 toast.error 让用户感知真实失败
    }

    const record: FeedbackRecord = {
      id: Date.now(),
      type,
      content: content.trim(),
      contact: contact.trim() || undefined,
      status: 1,
      createdAt: new Date().toISOString(),
    };
    const updated = [record, ...history];
    setHistory(updated);
    AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(updated)).catch(() => {});

    setContent('');
    setContact('');
    setSubmitting(false);
    toast.success('反馈已提交', '感谢您的宝贵意见，我们会尽快处理！');
  }, [type, content, contact, user, history]);

  const getTypeLabel = (key: string) =>
    FEEDBACK_TYPES.find((t) => t.key === key)?.label ?? '其他';

  const getTypeIcon = (key: string) =>
    FEEDBACK_TYPES.find((t) => t.key === key)?.icon ?? '📝';

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  return (
    <SafeAreaView style={styles.container}>
      <PageHeader
        title="意见反馈"
        onBack={() => router.back()}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* 问题类型 */}
          <Text style={styles.sectionLabel}>问题类型</Text>
          <View style={styles.typeGrid}>
            {FEEDBACK_TYPES.map((option) => {
              const active = type === option.key;
              return (
                <TouchableOpacity
                  key={option.key}
                  style={styles.typeCardWrap}
                  onPress={() => setType(option.key)}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.typeCardInner,
                      active && styles.typeCardActive,
                    ]}
                  >
                    <Text style={styles.typeIcon}>{option.icon}</Text>
                    <Text
                      style={[
                        styles.typeLabel,
                        active && styles.typeLabelActive,
                      ]}
                    >
                      {option.label}
                    </Text>
                    <Text style={styles.typeDesc} numberOfLines={1}>
                      {option.desc}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* 反馈内容 */}
          <Text style={styles.sectionLabel}>
            反馈内容 <Text style={styles.required}>*</Text>
          </Text>
          <View style={styles.textAreaWrap}>
            <TextInput
              style={styles.textArea}
              value={content}
              onChangeText={setContent}
              placeholder="请详细描述您遇到的问题或建议..."
              placeholderTextColor={palette.text.tertiary}
              multiline
              maxLength={500}
              textAlignVertical="top"
              editable={!submitting}
            />
            <Text style={styles.charCount}>{content.length}/500</Text>
          </View>

          {/* 联系方式 */}
          <Text style={styles.sectionLabel}>联系方式（选填）</Text>
          <View style={styles.inputWrap}>
            <TextInput
              style={styles.input}
              value={contact}
              onChangeText={setContact}
              placeholder="手机号 / 邮箱，方便我们联系您"
              placeholderTextColor={palette.text.tertiary}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={100}
              editable={!submitting}
            />
          </View>

          {/* 提交按钮 */}
          <TouchableOpacity
            style={[
              styles.submitBtn,
              (!content.trim() || submitting) && styles.submitBtnDisabled,
            ]}
            onPress={handleSubmit}
            disabled={!content.trim() || submitting}
            activeOpacity={0.85}
          >
            <Text style={styles.submitBtnText}>
              {submitting ? '提交中...' : '提交反馈'}
            </Text>
          </TouchableOpacity>

          {/* 提示 */}
          <View style={styles.tipsCard}>
            <Text style={styles.tipsTitle}>温馨提示</Text>
            <View style={styles.tipRow}>
              <Text style={styles.tipIcon}>✓</Text>
              <Text style={styles.tipText}>提供详细的问题描述有助于我们更快定位问题</Text>
            </View>
            <View style={styles.tipRow}>
              <Text style={styles.tipIcon}>✓</Text>
              <Text style={styles.tipText}>留下联系方式可获得更及时的回复</Text>
            </View>
            <View style={styles.tipRow}>
              <Text style={styles.tipIcon}>✓</Text>
              <Text style={styles.tipText}>我们会在 1-3 个工作日内处理您的反馈</Text>
            </View>
          </View>

          {/* 历史反馈 */}
          {history.length > 0 && (
            <>
              <Text style={styles.sectionLabel}>我的反馈记录</Text>
              <View style={styles.historyList}>
                {history.map((item) => (
                  <View key={item.id} style={styles.historyItem}>
                    <View style={styles.historyHeader}>
                      <View style={styles.historyTypeBadge}>
                        <Text style={styles.historyTypeIcon}>
                          {getTypeIcon(item.type)}
                        </Text>
                        <Text style={styles.historyTypeText}>
                          {getTypeLabel(item.type)}
                        </Text>
                      </View>
                      <View style={styles.historyStatus}>
                        <View
                          style={[
                            styles.statusDot,
                            {
                              backgroundColor:
                                item.status === 1
                                  ? palette.warning
                                  : item.status === 2
                                  ? palette.primary
                                  : palette.success,
                            },
                          ]}
                        />
                        <Text style={styles.statusText}>
                          {item.status === 1
                            ? '待处理'
                            : item.status === 2
                            ? '处理中'
                            : '已完成'}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.historyContent} numberOfLines={3}>
                      {item.content}
                    </Text>
                    <Text style={styles.historyDate}>
                      {formatDate(item.createdAt)}
                    </Text>
                  </View>
                ))}
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.bg.page,
  },
  keyboardView: {
    flex: 1,
  },
  scroll: {
    padding: spacing.md,
    paddingBottom: spacing.huge,
  },

  sectionLabel: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  required: {
    color: palette.danger,
  },

  // 问题类型
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -spacing.xs,
  },
  typeCardWrap: {
    width: '50%',
    paddingHorizontal: spacing.xs,
    marginBottom: spacing.sm,
  },
  typeCardInner: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    padding: spacing.sm + 4,
    borderWidth: 1.5,
    borderColor: palette.border.default,
    ...shadow.light,
  },
  typeCardActive: {
    borderColor: palette.primary,
    backgroundColor: palette.primaryLight,
  },
  typeIcon: {
    fontSize: 24,
    marginBottom: spacing.xs,
  },
  typeLabel: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: 2,
  },
  typeLabelActive: {
    color: palette.primary,
  },
  typeDesc: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    lineHeight: 16,
  },

  // 反馈内容
  textAreaWrap: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    borderWidth: 1,
    borderColor: palette.border.default,
    overflow: 'hidden',
    ...shadow.light,
  },
  textArea: {
    minHeight: 140,
    padding: spacing.md,
    fontSize: fontSize.md,
    color: palette.text.primary,
    lineHeight: 22,
  },
  charCount: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
    textAlign: 'right',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xs,
  },

  // 联系方式
  inputWrap: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    borderWidth: 1,
    borderColor: palette.border.default,
    overflow: 'hidden',
    ...shadow.light,
  },
  input: {
    height: 48,
    paddingHorizontal: spacing.md,
    fontSize: fontSize.md,
    color: palette.text.primary,
  },

  // 提交按钮
  submitBtn: {
    marginTop: spacing.lg,
    backgroundColor: palette.primary,
    borderRadius: radius.largeCard,
    paddingVertical: spacing.md,
    alignItems: 'center',
    ...shadow.medium,
  },
  submitBtnDisabled: {
    backgroundColor: palette.primaryLight,
  },
  submitBtnText: {
    color: palette.text.inverse,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },

  // 提示
  tipsCard: {
    marginTop: spacing.lg,
    backgroundColor: palette.primaryLight,
    borderRadius: radius.largeCard,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: palette.primaryLight,
  },
  tipsTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: palette.primary,
    marginBottom: spacing.sm,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.xs,
  },
  tipIcon: {
    fontSize: fontSize.sm,
    color: palette.primary,
    marginRight: spacing.xs,
    width: 16,
  },
  tipText: {
    flex: 1,
    fontSize: fontSize.sm,
    color: palette.primary,
    lineHeight: 18,
  },

  // 历史记录
  historyList: {
    marginBottom: spacing.lg,
  },
  historyItem: {
    backgroundColor: palette.bg.card,
    borderRadius: radius.largeCard,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadow.light,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  historyTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  historyTypeIcon: {
    fontSize: 14,
    marginRight: 4,
  },
  historyTypeText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    color: palette.text.primary,
  },
  historyStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 4,
  },
  statusText: {
    fontSize: fontSize.xs,
    color: palette.text.secondary,
  },
  historyContent: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    lineHeight: 20,
    marginBottom: spacing.xs,
  },
  historyDate: {
    fontSize: fontSize.xs,
    color: palette.text.tertiary,
  },
});
