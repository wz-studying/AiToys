/**
 * 帮助中心
 *
 * 路由: /help
 *
 * 6 个常见问题（可折叠展开）
 * 底部"联系客服"按钮（调起拨号）
 */

import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Linking,
  LayoutAnimation,
  Platform,
  UIManager,
  Clipboard,
} from 'react-native';
import { useRouter } from 'expo-router';
import { palette, radius, spacing, fontSize, fontWeight } from '@/styles/designTokens';
import { PageHeader } from '@/components/ui';
import { toast } from '@/store/useToastStore';

const BG_COLOR = '#F5F7FA';
const CARD_COLOR = '#FFFFFF';
const SUPPORT_PHONE = '400-888-1234';
const SUPPORT_PHONE_DIAL = SUPPORT_PHONE.replace(/[^\d+]/g, '');
const SUPPORT_EMAIL = 'support@aitoys.example.com';

// 让 LayoutAnimation 在 Android 上也能用
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

/**
 * 关键词高亮组件
 * - 命中片段用 highlightBg / highlightFg 着色
 * - keyword 为空时直接渲染原文
 */
function HighlightedText({ text, keyword }: { text: string; keyword: string }) {
  if (!keyword) return <>{text}</>;

  const kw = keyword.toLowerCase();
  const lower = text.toLowerCase();
  const parts: Array<{ value: string; hit: boolean }> = [];
  let i = 0;
  while (i < text.length) {
    const idx = lower.indexOf(kw, i);
    if (idx === -1) {
      parts.push({ value: text.slice(i), hit: false });
      break;
    }
    if (idx > i) parts.push({ value: text.slice(i, idx), hit: false });
    parts.push({ value: text.slice(idx, idx + kw.length), hit: true });
    i = idx + kw.length;
  }

  return (
    <>
      {parts.map((p, idx) =>
        p.hit ? (
          <Text key={idx} style={styles.highlightHit}>
            {p.value}
          </Text>
        ) : (
          <Text key={idx}>{p.value}</Text>
        ),
      )}
    </>
  );
}

interface FAQ {
  id: string;
  question: string;
  answer: string;
}

const FAQS: FAQ[] = [
  {
    id: 'connect',
    question: '如何连接小智？',
    answer:
      '1. 长按小智背后的电源键 3 秒开机\n' +
      '2. 听到"等待连接"提示音后，进入 App 首页点击"添加设备"\n' +
      '3. App 会引导您输入家庭 Wi-Fi 密码\n' +
      '4. 小智指示灯变为绿色常亮即表示连接成功\n\n' +
      '💡 提示：请确保手机与小智处于同一 2.4G Wi-Fi 网络下',
  },
  {
    id: 'habit',
    question: '如何创建习惯？',
    answer:
      '1. 进入"习惯"Tab，点击右上角 ＋ 按钮\n' +
      '2. 输入习惯名称（如"刷牙"、"阅读"）\n' +
      '3. 选择每日打卡时间与重复规则（工作日 / 每天 / 自定义）\n' +
      '4. 设置奖励积分（建议 1-10 分）\n' +
      '5. 点击"创建"即可\n\n' +
      '💡 提示：习惯创建后，孩子在约定时间会自动收到小智的语音提醒',
  },
  {
    id: 'points',
    question: '积分怎么获得？',
    answer:
      '积分可通过以下方式获得：\n\n' +
      '• 完成一个习惯打卡 +10 分\n' +
      '• 连续打卡 7 天额外奖励 +20 分\n' +
      '• 连续打卡 30 天额外奖励 +50 分\n\n' +
      '积分可在"成长"Tab 中查看明细，并兑换虚拟勋章与奖品。',
  },
  {
    id: 'no-response',
    question: '小智没反应怎么办？',
    answer:
      '请按以下步骤排查：\n\n' +
      '1️⃣ 检查电量：电量低于 10% 会进入休眠，请充电后重试\n' +
      '2️⃣ 检查网络：确认小智指示灯为绿色常亮（联网正常）\n' +
      '3️⃣ 重启小智：长按电源键 8 秒强制重启\n' +
      '4️⃣ 重连 Wi-Fi：在 App 内点击"重新配网"\n' +
      '5️⃣ 以上无效请联系客服（页面底部）',
  },
  {
    id: 'reset',
    question: '如何重置设备？',
    answer:
      '⚠️ 重置将清除所有本地数据，请提前备份。\n\n' +
      '步骤：\n' +
      '1. 长按小智背后的电源键 + 音量 + 键 10 秒\n' +
      '2. 听到"恢复出厂设置"语音提示后松开\n' +
      '3. 等待 30 秒，小智将自动重启\n' +
      '4. 在 App 中删除该设备记录，重新配网\n\n' +
      '💡 提示：重置不会删除云端账号数据，但会解绑当前设备',
  },
  {
    id: 'wifi',
    question: '如何更换 WiFi？',
    answer:
      '方法一（推荐）：在 App 内操作\n' +
      '1. 进入"小智的家"→ "设备管理"→ "重新配网"\n' +
      '2. 选择新 Wi-Fi 并输入密码\n\n' +
      '方法二：手动重置\n' +
      '1. 长按小智电源键 + 音量 - 键 5 秒进入配网模式\n' +
      '2. 在 App 中按初次配网步骤操作\n\n' +
      '💡 提示：小智仅支持 2.4G Wi-Fi，不支持 5G 频段',
  },
];

export default function HelpPage() {
  const router = useRouter();
  const [openId, setOpenId] = useState<string | null>(null);
  const [keyword, setKeyword] = useState('');

  const trimmed = keyword.trim();
  const filtered = useMemo(() => {
    if (!trimmed) return FAQS;
    const kw = trimmed.toLowerCase();
    return FAQS.filter(
      (f) =>
        f.question.toLowerCase().includes(kw) ||
        f.answer.toLowerCase().includes(kw),
    );
  }, [trimmed]);

  const handleBack = useCallback(() => {
    if (router.canGoBack?.()) router.back();
    else router.replace('/(tabs)/profile' as any);
  }, [router]);

  const toggle = useCallback((id: string) => {
    // 平滑展开/收起动画
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpenId((prev) => (prev === id ? null : id));
  }, []);

  const handleContact = useCallback(() => {
    Linking.openURL(`tel:${SUPPORT_PHONE_DIAL}`).catch(() => {});
  }, []);

  // 任务规范 #3：联系客服（邮箱复制 + 邮件跳转）
  const handleCopyEmail = useCallback(() => {
    try {
      Clipboard.setString(SUPPORT_EMAIL);
      toast.success('邮箱已复制', '可粘贴到邮箱 App 中联系我们');
    } catch {
      toast.warning('复制失败，请手动复制：' + SUPPORT_EMAIL);
    }
  }, []);

  const handleEmailLink = useCallback(() => {
    Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=咨询&body=您好，`).catch(() => {
      // 邮件 App 没装就复制
      handleCopyEmail();
    });
  }, [handleCopyEmail]);

  const handleClearKeyword = useCallback(() => {
    setKeyword('');
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={BG_COLOR} />

      {/* 顶部导航 */}
      <PageHeader title="帮助中心" onBack={handleBack} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 头部说明 */}
        <View style={styles.hero}>
          <Text style={styles.heroEmoji}>🤝</Text>
          <Text style={styles.heroTitle}>您好，请问需要什么帮助？</Text>
          <Text style={styles.heroDesc}>点击下方问题查看解答</Text>
        </View>

        {/* 搜索框（可选） */}
        <View style={styles.searchWrap}>
          <View style={styles.searchBox}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              value={keyword}
              onChangeText={setKeyword}
              placeholder="搜索常见问题"
              placeholderTextColor={palette.text.tertiary}
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="none"
              maxLength={30}
            />
            {trimmed ? (
              <TouchableOpacity
                onPress={handleClearKeyword}
                hitSlop={10}
                style={styles.searchClear}
                accessibilityRole="button"
                accessibilityLabel="清除搜索"
              >
                <Text style={styles.searchClearText}>✕</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {/* FAQ 列表 */}
        {filtered.length > 0 ? (
          <View style={styles.card}>
            {filtered.map((faq, idx) => {
              const open = openId === faq.id;
              return (
                <View key={faq.id}>
                  {idx > 0 ? <View style={styles.divider} /> : null}
                  <TouchableOpacity
                    style={styles.faqItem}
                    activeOpacity={0.7}
                    onPress={() => toggle(faq.id)}
                  >
                    <Text style={[styles.faqIndex, open && styles.faqIndexOpen]}>
                      {String(idx + 1).padStart(2, '0')}
                    </Text>
                    <Text style={styles.faqQuestion}>
                      <HighlightedText text={faq.question} keyword={trimmed} />
                    </Text>
                    <Text style={[styles.faqArrow, open && styles.faqArrowOpen]}>
                      ⌄
                    </Text>
                  </TouchableOpacity>
                  {open ? (
                    <View style={styles.faqAnswerWrap}>
                      <Text style={styles.faqAnswer}>
                        <HighlightedText text={faq.answer} keyword={trimmed} />
                      </Text>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyEmoji}>🔎</Text>
            <Text style={styles.emptyTitle}>没有找到相关问题</Text>
            <Text style={styles.emptyDesc}>
              换个关键词试试，或在底部直接联系客服
            </Text>
          </View>
        )}

        {/* 联系客服：电话 + 邮箱 */}
        <View style={styles.contactRow}>
          <TouchableOpacity
            style={[styles.contactBtn, styles.contactPhoneBtn]}
            activeOpacity={0.85}
            onPress={handleContact}
          >
            <Text style={styles.contactIcon}>📞</Text>
            <View style={styles.contactTextWrap}>
              <Text style={styles.contactTitle}>电话客服</Text>
              <Text style={styles.contactSub}>{SUPPORT_PHONE}</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.contactBtn, styles.contactEmailBtn]}
            activeOpacity={0.85}
            onPress={handleEmailLink}
            onLongPress={handleCopyEmail}
          >
            <Text style={styles.contactIcon}>✉️</Text>
            <View style={styles.contactTextWrap}>
              <Text style={styles.contactTitle}>邮件客服</Text>
              <Text style={styles.contactSub} numberOfLines={1}>
                {SUPPORT_EMAIL}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        <Text style={styles.footnote}>
          工作时间：周一至周日 9:00 - 21:00 · 长按邮箱可复制
        </Text>

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG_COLOR },
  scrollContent: {
    paddingBottom: spacing.xl,
  },

  // ===== Hero =====
  hero: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  heroEmoji: {
    fontSize: 40,
    marginBottom: spacing.sm,
  },
  heroTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: 4,
  },
  heroDesc: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
  },

  // ===== 搜索 =====
  searchWrap: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CARD_COLOR,
    borderRadius: radius.largeCard,
    paddingHorizontal: spacing.md,
    height: 44,
    borderWidth: 1,
    borderColor: palette.border.light,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: spacing.xs,
  },
  searchInput: {
    flex: 1,
    fontSize: fontSize.md,
    color: palette.text.primary,
    paddingVertical: 0,
  },
  searchClear: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: palette.text.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchClearText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 14,
  },

  // ===== 空态 =====
  emptyWrap: {
    backgroundColor: CARD_COLOR,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    borderRadius: radius.largeCard,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  emptyEmoji: {
    fontSize: 36,
    marginBottom: spacing.sm,
  },
  emptyTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: palette.text.primary,
    marginBottom: 4,
  },
  emptyDesc: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    textAlign: 'center',
  },

  // ===== 关键词高亮 =====
  highlightHit: {
    backgroundColor: 'rgba(255, 149, 0, 0.22)',
    color: palette.primary,
    fontWeight: fontWeight.semibold,
  },

  // ===== FAQ 卡片 =====
  card: {
    backgroundColor: CARD_COLOR,
    borderRadius: radius.largeCard,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  faqItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  faqIndex: {
    width: 32,
    fontSize: 13,
    fontWeight: fontWeight.bold,
    color: palette.text.tertiary,
    marginRight: spacing.sm,
  },
  faqIndexOpen: {
    color: palette.primary,
  },
  faqQuestion: {
    flex: 1,
    fontSize: fontSize.md,
    color: palette.text.primary,
    fontWeight: '500',
  },
  faqArrow: {
    fontSize: 18,
    color: palette.text.tertiary,
    marginLeft: spacing.xs,
    fontWeight: '600',
  },
  faqArrowOpen: {
    color: palette.primary,
    transform: [{ rotate: '180deg' }],
  },
  faqAnswerWrap: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    paddingTop: 2,
    backgroundColor: '#F8FAFC',
  },
  faqAnswer: {
    fontSize: fontSize.sm,
    color: palette.text.secondary,
    lineHeight: 22,
    paddingLeft: 32 + spacing.sm,
  },

  divider: {
    height: 1,
    backgroundColor: palette.border.light,
    marginLeft: spacing.md,
  },

  // ===== 联系客服 =====
  contactRow: {
    flexDirection: 'row',
    marginHorizontal: spacing.md,
    gap: spacing.sm,
  },
  contactBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.largeCard,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  contactPhoneBtn: {
    backgroundColor: palette.primary,
  },
  contactEmailBtn: {
    backgroundColor: '#3B82F6',
  },
  contactIcon: {
    fontSize: 28,
    marginRight: spacing.sm,
  },
  contactTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  contactTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: '#FFFFFF',
    marginBottom: 2,
  },
  contactSub: {
    fontSize: 13,
    color: '#FFFFFF',
    opacity: 0.92,
  },
  contactArrow: {
    fontSize: 22,
    color: '#FFFFFF',
    fontWeight: '300',
  },

  footnote: {
    fontSize: 12,
    color: palette.text.tertiary,
    textAlign: 'center',
    marginTop: spacing.md,
  },
});
