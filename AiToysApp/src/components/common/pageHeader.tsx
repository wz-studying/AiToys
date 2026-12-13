import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { spacing, fontSize, fontWeight } from '@/styles/designTokens';
import { headerAccent } from '@/styles/decorTokens';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';

interface Props {
  title: string;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
  centerTitle?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function PageHeader({
  title,
  onBack,
  rightSlot,
  centerTitle = true,
  style,
}: Props) {
  const styles = useStyles();

  return (
    <View style={[styles.header, style]}>
      {onBack ? (
        <TouchableOpacity onPress={onBack} hitSlop={10} style={styles.side}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.side} />
      )}
      <Text
        style={[styles.title, centerTitle && styles.titleCenter]}
        numberOfLines={1}
      >
        {title}
      </Text>
      <View style={[styles.side, styles.sideRight]}>{rightSlot}</View>
    </View>
  );
}

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: headerAccent,
  },
  side: {
    minWidth: 32,
    alignItems: 'flex-start',
  },
  sideRight: {
    alignItems: 'flex-end',
  },
  title: {
    flex: 1,
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: c.textInverse,
    marginHorizontal: spacing.xs,
  },
  titleCenter: {
    textAlign: 'center',
  },
  backArrow: {
    fontSize: 28,
    color: c.textInverse,
    lineHeight: 28,
  },
});

const useStyles = createThemedStyles(makeStyles);
