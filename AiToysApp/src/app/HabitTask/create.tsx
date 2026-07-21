/**
 * 习惯任务创建页面
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { alert } from '@/store';

const TASK_TYPES = [
  { id: 'sleep', icon: '🌙', name: '睡眠' },
  { id: 'hygiene', icon: '🧼', name: '卫生' },
  { id: 'study', icon: '📚', name: '学习' },
  { id: 'exercise', icon: '🏃', name: '运动' },
  { id: 'eye_care', icon: '👁️', name: '护眼' },
];

export default function CreateHabitTaskPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedType, setSelectedType] = useState('study');
  const [points, setPoints] = useState('10');

  const handleSubmit = () => {
    if (!name.trim()) {
      alert.show('提示', '请输入任务名称');
      return;
    }
    alert.show('成功', '任务创建成功', [
      { text: '确定', onPress: () => router.back() },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>创建任务</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.label}>任务名称</Text>
        <TextInput
          style={styles.input}
          placeholder="如：每天读书30分钟"
          placeholderTextColor="#999"
          value={name}
          onChangeText={setName}
        />

        <Text style={styles.label}>任务描述</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="描述任务的细节（可选）"
          placeholderTextColor="#999"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={3}
        />

        <Text style={styles.label}>任务类型</Text>
        <View style={styles.typeGrid}>
          {TASK_TYPES.map((type) => (
            <TouchableOpacity
              key={type.id}
              style={[
                styles.typeItem,
                selectedType === type.id && styles.typeItemSelected,
              ]}
              onPress={() => setSelectedType(type.id)}
            >
              <Text style={styles.typeIcon}>{type.icon}</Text>
              <Text style={styles.typeName}>{type.name}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>每次积分</Text>
        <TextInput
          style={styles.input}
          placeholder="10"
          placeholderTextColor="#999"
          value={points}
          onChangeText={setPoints}
          keyboardType="numeric"
        />

        <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
          <Text style={styles.submitButtonText}>创建任务</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = {
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E8E8E8',
  },
  backButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backText: {
    fontSize: 28,
    color: '#007AFF',
    fontWeight: '300',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#333',
  },
  placeholder: {
    width: 36,
  },
  scrollContent: {
    padding: 16,
  },
  label: {
    fontSize: 14,
    color: '#333',
    marginBottom: 8,
    fontWeight: '500',
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    marginBottom: 16,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top' as const,
  },
  typeGrid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    marginBottom: 16,
  },
  typeItem: {
    width: '30%',
    margin: '1.5%',
    padding: 12,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#E0E0E0',
    alignItems: 'center' as const,
    backgroundColor: '#fff',
  },
  typeItemSelected: {
    borderColor: '#007AFF',
    backgroundColor: '#E3F2FD',
  },
  typeIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  typeName: {
    fontSize: 12,
    color: '#333',
  },
  submitButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center' as const,
    marginTop: 16,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600' as const,
  },
};
