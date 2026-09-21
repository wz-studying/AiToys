/**
 * AI对话聊天页面
 * 路由：/ai-chat
 */

import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChatBubble, PostureTipBar } from '@/components/business';
import { Loading, EmptyState } from '@/components/common';
import { useChatStore, useChildStore, useHabitStore, usePostureStore } from '@/store';
import { getAIAgent, initAIAgent } from '@/aiAgent';
import type { ChatMessage } from '@/types';

export default function AiChatPage() {
  const router = useRouter();
  const params = useLocalSearchParams<{ childId?: string }>();
  const flatListRef = useRef<FlatList>(null);
  
  const { messages, isLoading, isSending, initChat, sendMessage } = useChatStore();
  const { currentChild } = useChildStore();
  const { todayTasks } = useHabitStore();
  const { realTimeStatus } = usePostureStore();
  
  const [inputText, setInputText] = useState('');

  useEffect(() => {
    const childId = (params.childId || currentChild?.id?.toString()) as string | undefined;
    if (childId) {
      initChat(childId);
    }
  }, [params.childId, currentChild]);

  const handleSend = async () => {
    if (!inputText.trim() || isSending) return;
    
    const text = inputText.trim();
    setInputText('');
    
    try {
      const response = await sendMessage(text);
      
      // 滚动到底部
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (error) {
      console.error('Send message error:', error);
    }
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => (
    <ChatBubble message={item} />
  );

  const renderHeader = () => (
    <View style={styles.header}>
      {realTimeStatus && currentChild && (
        <PostureTipBar
          status={realTimeStatus.status}
          age={currentChild.age}
          duration={realTimeStatus.duration}
          style={styles.postureBar}
        />
      )}
    </View>
  );

  const renderEmpty = () => (
    <EmptyState
      icon="💬"
      title="开始对话吧"
      description="和小朋友打个招呼，开启今天的AI陪伴之旅"
    />
  );

  if (isLoading) {
    return <Loading fullScreen text="正在初始化..." />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
        keyboardVerticalOffset={90}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => {
            flatListRef.current?.scrollToEnd({ animated: false });
          }}
        />

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            value={inputText}
            onChangeText={setInputText}
            placeholder="输入消息..."
            placeholderTextColor="#999"
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
            onPress={handleSend}
            disabled={!inputText.trim() || isSending}
          >
            <Text style={styles.sendButtonText}>
              {isSending ? '...' : '发送'}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  postureBar: {
    marginBottom: 8,
  },
  listContent: {
    flexGrow: 1,
    paddingVertical: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  input: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxHeight: 100,
    fontSize: 16,
  },
  sendButton: {
    marginLeft: 10,
    backgroundColor: '#007AFF',
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  sendButtonDisabled: {
    backgroundColor: '#ccc',
  },
  sendButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
