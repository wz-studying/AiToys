/**
 * 习惯打卡 Tab
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';

const mockHabits = [
  { id: '1', name: '阅读', icon: '📚', points: 5 },
  { id: '2', name: '运动', icon: '🏃', points: 5 },
  { id: '3', name: '早睡', icon: '🌙', points: 5 },
  { id: '4', name: '整理', icon: '🧹', points: 5 },
];

export default function HabitsScreen() {
  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>习惯打卡</Text>
        <Text style={styles.subtitle}>坚持好习惯，获得更多积分</Text>

        <View style={styles.habitList}>
          {mockHabits.map((habit) => (
            <TouchableOpacity key={habit.id} style={styles.habitCard}>
              <Text style={styles.habitIcon}>{habit.icon}</Text>
              <View style={styles.habitInfo}>
                <Text style={styles.habitName}>{habit.name}</Text>
                <Text style={styles.habitPoints}>+{habit.points}积分/次</Text>
              </View>
              <View style={styles.checkButton}>
                <Text style={styles.checkButtonText}>打卡</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.statsCard}>
          <Text style={styles.statsTitle}>今日打卡</Text>
          <Text style={styles.statsNumber}>0 / 4</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = {
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  content: {
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#999',
    marginBottom: 20,
  },
  habitList: {
    marginBottom: 20,
  },
  habitCard: {
    flexDirection: 'row' as const,
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  habitIcon: {
    fontSize: 32,
    marginRight: 12,
  },
  habitInfo: {
    flex: 1,
  },
  habitName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  habitPoints: {
    fontSize: 13,
    color: '#FF9800',
  },
  checkButton: {
    backgroundColor: '#007AFF',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  checkButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  statsCard: {
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  statsTitle: {
    fontSize: 14,
    color: '#1976D2',
    marginBottom: 8,
  },
  statsNumber: {
    fontSize: 32,
    fontWeight: '700',
    color: '#1976D2',
  },
};
