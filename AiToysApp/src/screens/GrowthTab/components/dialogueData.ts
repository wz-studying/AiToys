/**
 * 童言无忌对话数据
 */

import type { Dialogue } from '../../../types/state.types';

// Mock对话数据 - 今天日期
const today = new Date().toISOString().split('T')[0];

export const mockDialogues: Dialogue[] = [
  {
    id: '1',
    childName: '小明',
    date: today,
    hasAudio: true,
    messages: [
      {
        id: '1-1',
        speaker: 'child',
        text: '小智小智，为什么天是蓝色的呀？',
        time: '14:30',
      },
      {
        id: '1-2',
        speaker: 'ai',
        text: '哇！小明问的问题好棒！天空是蓝色的是因为阳光穿过大气层的时候，蓝色光最容易散射开来，所以我们就看到蓝色的天空啦！就像彩虹糖在水里融化一样，不同颜色的光会分开哦～',
        time: '14:31',
      },
    ],
  },
  {
    id: '2',
    childName: '小明',
    date: today,
    hasAudio: false,
    messages: [
      {
        id: '2-1',
        speaker: 'child',
        text: '小智，我想变成超级英雄！',
        time: '19:15',
      },
      {
        id: '2-2',
        speaker: 'ai',
        text: '小明已经是小英雄啦！每天按时起床、好好刷牙、帮助爸爸妈妈，这些都是超级英雄做的事情哦！你觉得什么样的超能力最酷呢？',
        time: '19:16',
      },
    ],
  },
  {
    id: '3',
    childName: '小明',
    date: today,
    hasAudio: true,
    messages: [
      {
        id: '3-1',
        speaker: 'child',
        text: '妈妈说吃蔬菜可以变聪明，我可以只吃西兰花吗？',
        time: '20:45',
      },
      {
        id: '3-2',
        speaker: 'ai',
        text: '哈哈，小明真可爱！虽然西兰花很厉害，但是不同的蔬菜有不同的超能力哦！胡萝卜有维生素A让眼睛亮晶晶，番茄有维生素C让身体棒棒的。要当最厉害的小英雄，就要像彩虹一样，吃各种颜色的蔬菜才最棒！',
        time: '20:46',
      },
    ],
  },
];

// 获取今天的对话
export function getTodayDialogues(): Dialogue[] {
  return mockDialogues.filter(d => d.date === today);
}

// 获取最后2条消息（从所有对话中取最新的）
export function getLatestMessages(): { dialogues: Dialogue[]; messages: Dialogue['messages'] } {
  const todayDialogues = getTodayDialogues();
  if (todayDialogues.length === 0) {
    return { dialogues: [], messages: [] };
  }

  // 按日期+时间排序，取最后2条消息
  const allMessages = todayDialogues
    .flatMap(d => d.messages)
    .sort((a, b) => {
      const dateA = todayDialogues.find(d => d.messages.some(m => m.id === a.id))?.date || '';
      const dateB = todayDialogues.find(d => d.messages.some(m => m.id === b.id))?.date || '';
      return (dateA + a.time).localeCompare(dateB + b.time);
    })
    .slice(-2);

  return { dialogues: todayDialogues, messages: allMessages };
}
