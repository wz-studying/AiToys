/**
 * (tabs) 路由组 - Tab 导航
 *
 * 五个温暖 Tab：
 *   🌱 成长 - 家长端首页（成长看板）
 *   📋 习惯 - 习惯管理
 *   🏠 小智的家 - 我的
 *   💬 聊天 - 童言无忌 / 对话列表
 *   ⭐ 积分 - 勋章 / 积分商城
 *
 * 风格：
 *   - 选中态使用温暖橙 #FF8A65 + emoji 高亮
 *   - 底部安全区适配（useSafeAreaInsets）
 *   - 顶部毛玻璃式渐变
 */

import React from 'react';
import { Tabs } from 'expo-router';
import { Text, View } from 'react-native';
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
      <Text
        style={{
          fontSize: focused ? 26 : 22,
          marginBottom: 2,
          opacity: focused ? 1 : 0.7,
        }}
      >
        {emoji}
      </Text>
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
    </Tabs>
  );
}