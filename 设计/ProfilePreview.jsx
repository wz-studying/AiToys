/**
 * ProfilePreview.jsx - 小智的家页面静态预览（第2版）
 *
 * 【重要】这是纯静态预览代码，不会修改项目任何原有文件
 * 仅用于 Expo web 模拟器查看布局效果
 *
 * 确认布局满意后，再执行真正重构 profile 与创建设置页面
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  SafeAreaView,
} from 'react-native';

// ============================================================
// 模拟数据（静态假数据）
// ============================================================

const MOCK_DATA = {
  childName: '乐乐',
  deviceName: '小智',
  deviceStatus: '精神饱满',
  battery: 78,
  todayGreeting: 5,
  todayDialogue: 12,
  understanding: '优秀',
  emotionalText: '✨ 小智今天很活跃，一直在关注小明哦',
  selectedPersonality: 'scholar',
  voiceStatus: '已启用',
  accountPhone: '138****1234',
};

// ============================================================
// 主题色（暖色调）
// ============================================================

const colors = {
  bg: '#F5F2EE',
  card: '#FFFFFF',
  brand: '#E8944A',
  brandLight: '#FDF0E4',
  green: '#5BAF7A',
  greenLight: '#E8F5EC',
  purple: '#9B7EC8',
  purpleLight: '#F3EFF9',
  blue: '#6BA3D6',
  blueLight: '#EBF4FB',
  text1: '#3D2B1F',
  text2: '#8C7355',
  text3: '#B5A090',
  border: 'rgba(180, 155, 120, 0.18)',
  danger: '#E05A5A',
};

const radius = {
  card: 20,
  sm: 12,
  pill: 20,
};

const shadow = {
  light: {
    shadowColor: 'rgba(120, 80, 40, 0.08)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 4,
  },
  lg: {
    shadowColor: 'rgba(120, 80, 40, 0.12)',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 32,
    elevation: 8,
  },
};

// ============================================================
// 主页组件
// ============================================================

export default function ProfilePreview() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.bg} />

      {/* 页面标题 */}
      <View style={styles.pageHeader}>
        <Text style={styles.pageTitle}>🏠 小智的家</Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ========== 1. 家庭信息卡片 ========== */}
        <FamilyCard />

        {/* ========== 2. 小智今日表现卡片 ========== */}
        <LivenessCard />

        {/* ========== 3. 聊天故事 ========== */}
        <ChatHistoryCard />

        {/* ========== 4. 小智的性格 ========== */}
        <PersonalityCard />

        {/* ========== 5. 录一段语音 ========== */}
        <VoiceCard />

        {/* ========== 6. 全部设置入口 ========== */}
        <SettingsButton />

        {/* 版本号 */}
        <Text style={styles.versionText}>版本 v2.1.3</Text>
      </ScrollView>

      {/* ================================================================
          模拟设置页面（仅预览布局，不实际渲染）
          ================================================================ */}
      {/*
      <SettingsPreviewPage />
      */}
    </SafeAreaView>
  );
}

// ============================================================
// 子组件：家庭信息卡片
// ============================================================

function FamilyCard() {
  const [deviceExpanded, setDeviceExpanded] = useState(false);

  const quickEntries = [
    { id: 'profile', icon: '👶', label: '儿童档案' },
    { id: 'device', icon: '⚙️', label: '设备设置', hasArrow: true },
    { id: 'chat', icon: '💬', label: '消息中心' },
    { id: 'report', icon: '📊', label: '成长周报' },
  ];

  const deviceRows = [
    { icon: '🔄', title: '让小智变得更聪明', subtitle: '检查更新' },
    { icon: '📡', title: '重新连接小智', subtitle: '配网设置' },
    { icon: '❓', title: '帮助中心', subtitle: '常见问题与使用指南' },
    { icon: '⚠️', title: '解绑设备', subtitle: '解除与小智的连接', danger: true },
  ];

  return (
    <View style={styles.familyCard}>
      {/* 渐变顶部装饰条 */}
      <View style={styles.familyGradientBar} />

      {/* 孩子信息 */}
      <View style={styles.familyTop}>
        <View style={styles.familyAvatar}>
          <Text style={styles.familyAvatarEmoji}>👧</Text>
        </View>
        <View style={styles.familyInfo}>
          <Text style={styles.familyChildName}>{MOCK_DATA.childName} 的家</Text>
          <View style={styles.familyStatusRow}>
            <View style={[styles.statusDot, { backgroundColor: colors.green }]} />
            <Text style={styles.familyStatusText}>
              🤖 {MOCK_DATA.deviceName} · {MOCK_DATA.deviceStatus} · 🔋{MOCK_DATA.battery}%
            </Text>
          </View>
        </View>
      </View>

      {/* 四个快捷入口 */}
      <View style={styles.familyEntries}>
        {quickEntries.map((entry) => (
          <TouchableOpacity
            key={entry.id}
            style={styles.familyEntry}
            activeOpacity={entry.id === 'device' ? 0.7 : 1}
            onPress={entry.id === 'device' ? () => setDeviceExpanded(!deviceExpanded) : undefined}
          >
            <View style={styles.familyEntryIcon}>
              <Text style={styles.familyEntryIconText}>{entry.icon}</Text>
            </View>
            <Text style={styles.familyEntryLabel}>{entry.label}</Text>
            {entry.id === 'device' && (
              <Text style={[styles.deviceArrow, deviceExpanded && styles.deviceArrowOpen]}>›</Text>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* 模拟设备设置折叠面板 */}
      {deviceExpanded && (
        <View style={styles.devicePanel}>
          <View style={styles.devicePanelHeader}>
            <Text style={styles.devicePanelTitle}>⚙️ 设备设置</Text>
          </View>
          {deviceRows.map((row, index) => (
            <View key={index}>
              <View style={styles.deviceRow}>
                <Text style={styles.deviceRowIcon}>{row.icon}</Text>
                <View style={styles.deviceRowText}>
                  <Text style={[styles.deviceRowTitle, row.danger && styles.deviceRowTitleDanger]}>
                    {row.title}
                  </Text>
                  <Text style={[styles.deviceRowSubtitle, row.danger && styles.deviceRowSubtitleDanger]}>
                    {row.subtitle}
                  </Text>
                </View>
                <Text style={styles.deviceRowArrow}>›</Text>
              </View>
              {index < deviceRows.length - 1 && <View style={styles.deviceDivider} />}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

// ============================================================
// 子组件：小智今日表现卡片
// ============================================================

function LivenessCard() {
  const stats = [
    { icon: '👋', value: `${MOCK_DATA.todayGreeting}次`, label: '今日问候', bg: colors.greenLight },
    { icon: '💬', value: `${MOCK_DATA.todayDialogue}次`, label: '今日对话', bg: colors.blueLight },
    { icon: '🧠', value: MOCK_DATA.understanding, label: '理解力', bg: colors.purpleLight },
  ];

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>🤖 小智今日表现</Text>

      <View style={styles.livenessCard}>
        {/* 统计项 */}
        <View style={styles.livenessStats}>
          {stats.map((stat, index) => (
            <View key={index} style={styles.livenessStat}>
              <View style={[styles.livenessStatIcon, { backgroundColor: stat.bg }]}>
                <Text style={styles.livenessStatEmoji}>{stat.icon}</Text>
              </View>
              <Text style={styles.livenessStatValue}>{stat.value}</Text>
              <Text style={styles.livenessStatLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {/* 情感化文案 */}
        <View style={styles.emotionalBanner}>
          <Text style={styles.emotionalText}>{MOCK_DATA.emotionalText}</Text>
        </View>
      </View>
    </View>
  );
}

// ============================================================
// 子组件：聊天故事
// ============================================================

function ChatHistoryCard() {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>📻 聊天故事</Text>

      <View style={styles.chatCard}>
        {/* 今日对话数字 */}
        <View style={styles.chatHeader}>
          <Text style={styles.chatLabel}>今日</Text>
          <Text style={styles.chatCount}>{MOCK_DATA.todayDialogue}</Text>
          <Text style={styles.chatLabel}>条对话</Text>
        </View>

        {/* 查看所有对话按钮 */}
        <TouchableOpacity style={styles.chatButton} activeOpacity={0.7}>
          <Text style={styles.chatButtonText}>📻 查看所有对话</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ============================================================
// 子组件：小智的性格
// ============================================================

function PersonalityCard() {
  const personalities = [
    {
      key: 'scholar',
      emoji: '📚',
      title: '博学哥哥',
      desc: '爱讲知识，耐心回答为什么',
      selected: true,
    },
    {
      key: 'funny',
      emoji: '🎈',
      title: '搞笑伙伴',
      desc: '爱开玩笑，脑洞大开',
      selected: false,
    },
    {
      key: 'gentle',
      emoji: '💕',
      title: '温柔姐姐',
      desc: '爱安慰人，说话轻柔',
      selected: false,
    },
  ];

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>🎭 小智的性格</Text>

      <View style={styles.personalityGrid}>
        {personalities.map((person) => (
          <View
            key={person.key}
            style={[
              styles.personalityCard,
              person.selected && styles.personalityCardSelected,
            ]}
          >
            {person.selected && (
              <View style={styles.personalityCheck}>
                <Text style={styles.personalityCheckText}>✓</Text>
              </View>
            )}
            <Text style={styles.personalityEmoji}>{person.emoji}</Text>
            <Text
              style={[
                styles.personalityTitle,
                person.selected && styles.personalityTitleSelected,
              ]}
            >
              {person.title}
            </Text>
            <Text style={styles.personalityDesc}>{person.desc}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// ============================================================
// 子组件：录一段语音
// ============================================================

function VoiceCard() {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>🎤 让小智用你的声音说话</Text>

      <TouchableOpacity style={styles.voiceCard} activeOpacity={0.8}>
        <View style={styles.voiceIcon}>
          <Text style={styles.voiceIconText}>🎙️</Text>
        </View>
        <View style={styles.voiceInfo}>
          <Text style={styles.voiceTitle}>录一段语音</Text>
          <Text style={styles.voiceDesc}>小智会用你的声音和孩子聊天</Text>
          <View style={styles.voiceStatusRow}>
            <View style={[styles.voiceStatusDot, { backgroundColor: colors.green }]} />
            <Text style={styles.voiceStatusText}>{MOCK_DATA.voiceStatus}</Text>
          </View>
        </View>
        <Text style={styles.voiceArrow}>›</Text>
      </TouchableOpacity>
    </View>
  );
}

// ============================================================
// 子组件：全部设置入口
// ============================================================

function SettingsButton() {
  return (
    <View style={styles.section}>
      <TouchableOpacity style={styles.settingsButton} activeOpacity={0.8}>
        <Text style={styles.settingsButtonIcon}>⚙️</Text>
        <Text style={styles.settingsButtonText}>全部设置</Text>
        <Text style={styles.settingsButtonArrow}>›</Text>
      </TouchableOpacity>
    </View>
  );
}

// ============================================================
// 模拟设置页面（仅预览，不实际渲染）
// ============================================================

/*
function SettingsPreviewPage() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.bg} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.settingsPageTitle}>⚙️ 设置</Text>

        {/* ① 外观设置 * /}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🎨 外观设置</Text>
          <View style={styles.menuCard}>
            <TouchableOpacity style={styles.menuItem}>
              <View style={styles.menuIconDark}>
                <Text style={styles.menuIconText}>🌙</Text>
              </View>
              <View style={styles.menuInfo}>
                <Text style={styles.menuTitle}>深色模式</Text>
                <Text style={styles.menuSubtitle}>跟随系统 / 浅色 / 深色 / 自动时间</Text>
              </View>
              <View style={styles.menuBadge}>
                <Text style={styles.menuBadgeText}>跟随系统</Text>
              </View>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ② 通知设置 * /}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🔔 通知设置</Text>
          <View style={styles.menuCard}>
            <TouchableOpacity style={styles.menuItem}>
              <View style={[styles.menuIcon, { backgroundColor: '#FFF4E0' }]}>
                <Text style={styles.menuIconText}>🔔</Text>
              </View>
              <View style={styles.menuInfo}>
                <Text style={styles.menuTitle}>推送通知</Text>
                <Text style={styles.menuSubtitle}>管理预警和提醒通知</Text>
              </View>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ③ 账号与安全 * /}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>👤 账号与安全</Text>
          <View style={styles.menuCard}>
            <View style={styles.menuItem}>
              <View style={[styles.menuIcon, { backgroundColor: '#F5F3EF' }]}>
                <Text style={styles.menuIconText}>📱</Text>
              </View>
              <View style={styles.menuInfo}>
                <Text style={styles.menuTitle}>当前账号</Text>
              </View>
              <Text style={styles.menuValue}>{MOCK_DATA.accountPhone}</Text>
            </View>

            <View style={styles.menuDivider} />

            <TouchableOpacity style={styles.menuItem}>
              <View style={[styles.menuIcon, { backgroundColor: '#FFF4E0' }]}>
                <Text style={styles.menuIconText}>🔁</Text>
              </View>
              <View style={styles.menuInfo}>
                <Text style={styles.menuTitle}>切换账号</Text>
                <Text style={styles.menuSubtitle}>切换到其他已登录账号</Text>
              </View>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>

            <View style={styles.menuDivider} />

            <TouchableOpacity style={styles.menuItem}>
              <View style={[styles.menuIcon, { backgroundColor: '#FFF0F4' }]}>
                <Text style={styles.menuIconText}>🔒</Text>
              </View>
              <View style={styles.menuInfo}>
                <Text style={styles.menuTitle}>修改密码</Text>
                <Text style={styles.menuSubtitle}>定期更换密码更安全</Text>
              </View>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>

            <View style={styles.menuDivider} />

            <TouchableOpacity style={styles.menuItem}>
              <View style={[styles.menuIcon, { backgroundColor: '#FFF0F0' }]}>
                <Text style={styles.menuIconText}>🚪</Text>
              </View>
              <View style={styles.menuInfo}>
                <Text style={[styles.menuTitle, { color: colors.danger }]}>退出登录</Text>
                <Text style={styles.menuSubtitle}>退出当前账号</Text>
              </View>
              <Text style={[styles.menuArrow, { color: colors.danger }]}>›</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ④ 其他设置 * /}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📄 其他设置</Text>
          <View style={styles.menuCard}>
            <TouchableOpacity style={styles.menuItem}>
              <View style={[styles.menuIcon, { backgroundColor: '#EBF4FB' }]}>
                <Text style={styles.menuIconText}>📄</Text>
              </View>
              <View style={styles.menuInfo}>
                <Text style={styles.menuTitle}>用户协议</Text>
                <Text style={styles.menuSubtitle}>使用条款与服务说明</Text>
              </View>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>

            <View style={styles.menuDivider} />

            <TouchableOpacity style={styles.menuItem}>
              <View style={[styles.menuIcon, { backgroundColor: '#E8F5E9' }]}>
                <Text style={styles.menuIconText}>🛡️</Text>
              </View>
              <View style={styles.menuInfo}>
                <Text style={styles.menuTitle}>隐私协议</Text>
                <Text style={styles.menuSubtitle}>了解我们如何保护您的隐私</Text>
              </View>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>

            <View style={styles.menuDivider} />

            <TouchableOpacity style={styles.menuItem}>
              <View style={[styles.menuIcon, { backgroundColor: '#F3EFF9' }]}>
                <Text style={styles.menuIconText}>ℹ️</Text>
              </View>
              <View style={styles.menuInfo}>
                <Text style={styles.menuTitle}>关于我们</Text>
                <Text style={styles.menuSubtitle}>了解 AiToys 团队</Text>
              </View>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>

            <View style={styles.menuDivider} />

            <TouchableOpacity style={styles.menuItem}>
              <View style={[styles.menuIcon, { backgroundColor: '#F5F3EF' }]}>
                <Text style={styles.menuIconText}>❓</Text>
              </View>
              <View style={styles.menuInfo}>
                <Text style={styles.menuTitle}>帮助中心</Text>
                <Text style={styles.menuSubtitle}>常见问题与使用指南</Text>
              </View>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ⑤ 注销账户 * /}
        <View style={styles.section}>
          <TouchableOpacity style={styles.dangerButton}>
            <Text style={styles.dangerButtonText}>🗑️ 注销账户</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.versionText}>版本 v2.1.3</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
*/

// ============================================================
// 样式表
// ============================================================

const styles = StyleSheet.create({
  // ========== 基础布局 ==========
  safeArea: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  pageHeader: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
    backgroundColor: colors.bg,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text1,
    marginBottom: 10,
  },

  // ========== 家庭卡片 ==========
  familyCard: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    padding: 18,
    marginBottom: 16,
    ...shadow.lg,
    overflow: 'hidden',
  },
  familyGradientBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: colors.brand,
  },
  familyTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    marginTop: 4,
  },
  familyAvatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.brandLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  familyAvatarEmoji: {
    fontSize: 26,
  },
  familyInfo: {
    flex: 1,
  },
  familyChildName: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text1,
    marginBottom: 4,
  },
  familyStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  familyStatusText: {
    fontSize: 13,
    color: colors.text2,
  },
  familyEntries: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderRadius: radius.sm,
    padding: 12,
  },
  familyEntry: {
    alignItems: 'center',
    flex: 1,
    position: 'relative',
  },
  familyEntryIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    backgroundColor: '#F3E5F5',
  },
  familyEntryIconText: {
    fontSize: 20,
  },
  familyEntryLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.text2,
  },
  deviceArrow: {
    position: 'absolute',
    top: 4,
    right: 8,
    fontSize: 12,
    color: colors.text3,
    transform: [{ rotate: '90deg' }],
  },
  deviceArrowOpen: {
    transform: [{ rotate: '270deg' }],
  },

  // 设备设置折叠面板
  devicePanel: {
    marginTop: 12,
    backgroundColor: '#FAFAF8',
    borderRadius: radius.sm,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  devicePanelHeader: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  devicePanelTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text2,
  },
  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  deviceRowIcon: {
    fontSize: 16,
    width: 24,
    textAlign: 'center',
    marginRight: 10,
  },
  deviceRowText: {
    flex: 1,
  },
  deviceRowTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text1,
  },
  deviceRowTitleDanger: {
    color: colors.danger,
  },
  deviceRowSubtitle: {
    fontSize: 11,
    color: colors.text3,
    marginTop: 1,
  },
  deviceRowSubtitleDanger: {
    color: colors.danger,
  },
  deviceRowArrow: {
    fontSize: 16,
    color: colors.text3,
  },
  deviceDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 48,
  },

  // ========== 活人感卡片 ==========
  livenessCard: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    padding: 16,
    ...shadow.light,
  },
  livenessStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 14,
  },
  livenessStat: {
    alignItems: 'center',
    flex: 1,
  },
  livenessStatIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  livenessStatEmoji: {
    fontSize: 20,
  },
  livenessStatValue: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text1,
    marginBottom: 2,
  },
  livenessStatLabel: {
    fontSize: 11,
    color: colors.text3,
  },
  emotionalBanner: {
    backgroundColor: colors.brandLight,
    borderRadius: radius.sm,
    padding: 10,
    alignItems: 'center',
  },
  emotionalText: {
    fontSize: 13,
    color: colors.brand,
    fontWeight: '500',
  },

  // ========== 聊天故事 ==========
  chatCard: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    padding: 16,
    ...shadow.light,
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 14,
  },
  chatLabel: {
    fontSize: 14,
    color: colors.text2,
  },
  chatCount: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.brand,
    marginHorizontal: 6,
  },
  chatButton: {
    backgroundColor: colors.brandLight,
    borderRadius: radius.pill,
    paddingVertical: 12,
    alignItems: 'center',
  },
  chatButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.brand,
  },

  // ========== 性格选择 ==========
  personalityGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  personalityCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.card,
    padding: 14,
    alignItems: 'center',
    ...shadow.light,
    borderWidth: 1,
    borderColor: colors.border,
    position: 'relative',
  },
  personalityCardSelected: {
    backgroundColor: colors.brandLight,
    borderColor: colors.brand,
    borderWidth: 2,
  },
  personalityCheck: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  personalityCheckText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '700',
  },
  personalityEmoji: {
    fontSize: 28,
    marginBottom: 6,
  },
  personalityTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text1,
    marginBottom: 4,
  },
  personalityTitleSelected: {
    color: colors.brand,
  },
  personalityDesc: {
    fontSize: 10,
    color: colors.text3,
    textAlign: 'center',
    lineHeight: 14,
  },

  // ========== 语音卡片 ==========
  voiceCard: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    ...shadow.light,
  },
  voiceIcon: {
    width: 50,
    height: 50,
    borderRadius: 12,
    backgroundColor: colors.brandLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  voiceIconText: {
    fontSize: 24,
  },
  voiceInfo: {
    flex: 1,
  },
  voiceTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text1,
    marginBottom: 2,
  },
  voiceDesc: {
    fontSize: 12,
    color: colors.text3,
    marginBottom: 6,
  },
  voiceStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  voiceStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  voiceStatusText: {
    fontSize: 11,
    color: colors.green,
    fontWeight: '600',
  },
  voiceArrow: {
    fontSize: 24,
    color: colors.text3,
  },

  // ========== 全部设置按钮 ==========
  settingsButton: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    ...shadow.light,
  },
  settingsButtonIcon: {
    fontSize: 22,
    marginRight: 12,
  },
  settingsButtonText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: colors.text1,
  },
  settingsButtonArrow: {
    fontSize: 22,
    color: colors.text3,
  },

  // ========== 版本号 ==========
  versionText: {
    textAlign: 'center',
    fontSize: 11,
    color: colors.text3,
    marginTop: 16,
    marginBottom: 20,
  },

  // ================================================================
  // 以下为模拟设置页面的样式（供参考）
  // ================================================================

  settingsPageTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text1,
    paddingHorizontal: 4,
    marginBottom: 8,
  },

  // 通用菜单卡片
  menuCard: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    overflow: 'hidden',
    ...shadow.light,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  menuIconDark: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#1E1E1E',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  menuIconText: {
    fontSize: 18,
  },
  menuInfo: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text1,
    marginBottom: 1,
  },
  menuSubtitle: {
    fontSize: 11,
    color: colors.text3,
  },
  menuValue: {
    fontSize: 13,
    color: colors.text2,
    fontWeight: '500',
  },
  menuArrow: {
    fontSize: 20,
    color: colors.text3,
  },
  menuBadge: {
    backgroundColor: colors.brandLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    marginRight: 8,
  },
  menuBadgeText: {
    fontSize: 11,
    color: colors.brand,
    fontWeight: '600',
  },
  menuDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 62,
  },

  // 危险操作按钮
  dangerButton: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    paddingVertical: 14,
    alignItems: 'center',
    ...shadow.light,
  },
  dangerButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.danger,
  },
});
