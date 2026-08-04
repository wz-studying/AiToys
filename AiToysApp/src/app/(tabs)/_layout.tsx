/**
 * (tabs) 路由组 - Tab 导航
 *
 * 五个温暖 Tab（Phase 1 骨架）：
 *   🌱 成长 - 家长端首页（成长看板）
 *   📋 习惯 - 习惯管理
 *   🏠 小智的家 - 我的
 *   💬 陪伴 - Tab 占位中（Phase 2 接管）
 *   ⭐ 积分 - 预留（Phase 2/3 启用）
 *
 * 风格：
 *   - 选中态使用温暖橙 #FF8A65 + emoji 高亮
 *   - 底部安全区适配（useSafeAreaInsets）
 *   - 顶部毛玻璃式渐变
 */

import React, { useRef } from 'react';
import { Tabs } from 'expo-router';
import { Text, View, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const TAB_ACTIVE = '#FF8A65';
const TAB_INACTIVE = '#999999';

function TabIcon({
  emoji,
  label,
  focused,
}: {
  emoji: string;
  label: string;
  focused: boolean;
}) {
  // 切换动画：选中时 emoji 放大+弹出，取消选中时收缩
  const scaleAnim = useRef(new Animated.Value(focused ? 1 : 0.85)).current;
  const opacityAnim = useRef(new Animated.Value(focused ? 1 : 0.7)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: focused ? 1 : 0.85,
        friction: 8,
        tension: 100,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: focused ? 1 : 0.7,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
  }, [focused, scaleAnim, opacityAnim]);

  // 「小智的家」专用：只显示文字（不显示 emoji 占位），其余 Tab 保留 emoji + label
  if (!emoji) {
    return (
      <View
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          paddingTop: 4,
        }}
      >
        <Text
          style={{
            fontSize: 11,
            fontWeight: focused ? '600' : '400',
            color: focused ? TAB_ACTIVE : TAB_INACTIVE,
          }}
        >
          {label}
        </Text>
      </View>
    );
  }

  return (
    <View
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 4,
      }}
    >
      <Animated.Text
        style={{
          fontSize: 26,
          marginBottom: 2,
          transform: [{ scale: scaleAnim }],
          opacity: opacityAnim,
        }}
      >
        {emoji}
      </Animated.Text>
      <Text
        style={{
          fontSize: 11,
          fontWeight: focused ? '600' : '400',
          color: focused ? TAB_ACTIVE : TAB_INACTIVE,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: TAB_ACTIVE,
        tabBarInactiveTintColor: TAB_INACTIVE,
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#F0E0D0',
          borderTopWidth: 0.5,
          height: 60 + insets.bottom,
          paddingBottom: insets.bottom,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
        },
        tabBarIconStyle: {
          marginTop: 0,
        },
        tabBarItemStyle: {
          paddingVertical: 4,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: '成长',
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="🌱" label="成长" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="habits"
        options={{
          title: '习惯',
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="📋" label="习惯" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: '小智的家',
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="🏠" label="小智的家" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: '陪伴',
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="💬" label="陪伴" focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}