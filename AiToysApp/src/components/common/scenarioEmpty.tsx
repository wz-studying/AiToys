
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ViewStyle,
  StyleProp,
  Pressable,
} from 'react-native';
import { radius, spacing, fontSize, fontWeight, shadow } from '@/styles/designTokens';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles, useSemanticColors } from '@/styles/useThemedStyles';
import { Button } from '@/components/common';

type Tone = 'brand' | 'success' | 'warning' | 'info' | 'danger';

interface Props {
  /** 主插画 emoji */
  icon: string;
  /** 插画底色，走语义 token；优先于 tone */
  iconBg?: string;
  /** 语义色调，EMPTY_SCENARIOS 展开时使用 */
  tone?: Tone;
  /** 标题 */
  title: string;
  /** 描述 */
  description?: string;
  /** 主按钮文案 */
  actionText?: string;
  /** 主按钮点击 */
  onAction?: () => void;
  /** 副按钮文案（链接式） */
  secondaryText?: string;
  /** 副按钮点击 */
  onSecondary?: () => void;
  /** 容器样式 */
  style?: StyleProp<ViewStyle>;
}

const TONE_COLOR = (c: SemanticColors, tone: Tone): string => {
  switch (tone) {
    case 'success':
      return c.success;
    case 'warning':
      return c.warning;
    case 'info':
      return c.info;
    case 'danger':
      return c.danger;
    default:
      return c.brand;
  }
};

export function ScenarioEmpty({
  icon,
  iconBg,
  tone = 'brand',
  title,
  description,
  actionText,
  onAction,
  secondaryText,
  onSecondary,
  style,
}: Props) {
  const styles = useStyles();
  const c = useSemanticColors();
  const tint = iconBg ?? TONE_COLOR(c, tone);

  return (
    <View style={[styles.container, style]}>
      <View style={[styles.iconCircle, { backgroundColor: tint + '20' }]}>
        <View style={[styles.iconInner, { backgroundColor: tint + '35' }]}>
          <Text style={styles.iconEmoji}>{icon}</Text>
        </View>
      </View>

      <Text style={styles.title}>{title}</Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}

      {actionText && onAction ? (
        <Button
          title={actionText}
          variant="primary"
          size="md"
          onPress={onAction}
          style={styles.actionBtn}
        />
      ) : null}

      {secondaryText && onSecondary ? (
        <Pressable onPress={onSecondary} hitSlop={10}>
          <Text style={styles.secondary}>{secondaryText}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** 场景文案；颜色由调用方从语义 token 取，这里只描述语义角色 */
export const EMPTY_SCENARIOS = {
  device: {
    icon: '🧸',
    tone: 'brand',
    title: '还没有绑定设备',
    description: '扫描包装盒上的二维码，绑定你的AI玩具吧',
    actionText: '立即绑定',
  },
  chat: {
    icon: '💬',
    tone: 'info',
    title: '还没有对话记录',
    description: '当孩子和AI玩具聊天后，对话会在这里显示',
  },
  emotion: {
    icon: '📖',
    tone: 'brand',
    title: '还没有情绪记录',
    description: '今晚陪孩子一起记录今天的情绪吧',
    actionText: '记录情绪',
  },
  habit: {
    icon: '📋',
    tone: 'success',
    title: '本月还没有打卡记录',
    description: '设置习惯任务后，每天完成打卡',
    actionText: '去添加任务',
  },
  weeklyReport: {
    icon: '📊',
    tone: 'info',
    title: '本周还没有数据',
    description: '陪伴孩子多互动，下周再来看看周报吧',
  },
  medals: {
    icon: '🏅',
    tone: 'warning',
    title: '还没有解锁勋章',
    description: '完成打卡任务，收集更多勋章吧！',
    actionText: '去打卡',
  },
} as const;

const makeStyles = (c: SemanticColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.huge,
    },
    iconCircle: {
      width: 140,
      height: 140,
      borderRadius: 70,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: spacing.lg,
    },
    iconInner: {
      width: 96,
      height: 96,
      borderRadius: 48,
      alignItems: 'center',
      justifyContent: 'center',
      ...shadow.light,
    },
    iconEmoji: {
      fontSize: 52,
    },
    title: {
      fontSize: fontSize.lg,
      fontWeight: fontWeight.semibold,
      color: c.textPrimary,
      textAlign: 'center',
      marginBottom: spacing.xs,
    },
    description: {
      fontSize: fontSize.sm,
      color: c.textSecondary,
      textAlign: 'center',
      lineHeight: 22,
      marginBottom: spacing.lg,
      maxWidth: 280,
    },
    actionBtn: {
      minWidth: 160,
    },
    secondary: {
      marginTop: spacing.md,
      fontSize: fontSize.sm,
      color: c.info,
      fontWeight: fontWeight.medium,
    },
  });

const useStyles = createThemedStyles(makeStyles);
