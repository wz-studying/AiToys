
import React, { useRef } from 'react';
import { Tabs } from 'expo-router';
import { Text, View, Animated, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSemanticColors } from '@/styles/useThemedStyles';
import { space } from '@/styles/decorTokens';

const TAB_ACTIVE = space.highlight;
const TAB_INACTIVE = space.textTertiary;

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
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(opacityAnim, {
        toValue: focused ? 1 : 0.7,
        duration: 150,
        useNativeDriver: Platform.OS !== 'web',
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
  const c = useSemanticColors();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: TAB_ACTIVE,
        tabBarInactiveTintColor: TAB_INACTIVE,
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: c.textPrimary,
          borderTopColor: c.page,
          borderTopWidth: 1,
          height: 60 + insets.bottom,
          paddingBottom: insets.bottom,
          paddingTop: 6,
          elevation: 0,
          boxShadow: 'none',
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
          title: '今日',
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="🌱" label="今日" focused={focused} />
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
      <Tabs.Screen
        name="profile"
        options={{
          title: '小智的家',
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="🏠" label="小智的家" focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}
