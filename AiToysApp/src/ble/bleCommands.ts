/**
 * 蓝牙设备通信命令定义
 */

/** 命令类型枚举 */
export enum BLECommandType {
  // 设备控制
  PLAY_VOICE = 0x01,           // 播放语音
  SET_LED = 0x02,              // 设置LED灯
  VIBRATE = 0x03,              // 震动反馈
  
  // 状态查询
  GET_BATTERY = 0x10,          // 获取电量
  GET_STATUS = 0x11,           // 获取设备状态
  GET_VERSION = 0x12,          // 获取固件版本
  
  // 数据同步
  SYNC_TIME = 0x20,            // 同步时间
  SYNC_HABITS = 0x21,          // 同步习惯任务
  REPORT_POINTS = 0x22,        // 上报积分变化
  
  // 语音相关
  START_RECOGNIZE = 0x30,      // 开始语音识别
  STOP_RECOGNIZE = 0x31,       // 停止语音识别
  PLAY_TTS = 0x32,             // 播放TTS语音
  
  // 校准
  CALIBRATE_POSTURE = 0x40,    // 校准坐姿传感器
}

/** 命令构建工具 */
export class BLECommandBuilder {
  /** 构建通用命令包 */
  static build(type: BLECommandType, data: number[] = []): number[] {
    const header = [0x55, 0xAA]; // 协议头
    const length = data.length + 4; // 类型(1) + 数据长度(1) + 数据(n) + 校验和(1) + 结束符(1)
    const lengthByte = length;
    
    let checksum = type ^ lengthByte;
    for (const byte of data) {
      checksum ^= byte;
    }
    
    const packet = [
      ...header,
      type,
      lengthByte,
      ...data,
      checksum,
      0x0D, // 结束符
    ];
    
    return packet;
  }

  /** 播放语音命令 */
  static playVoice(textId: number): number[] {
    return this.build(BLECommandType.PLAY_VOICE, [textId]);
  }

  /** LED控制命令 */
  static setLED(red: number, green: number, blue: number, duration: number): number[] {
    return this.build(BLECommandType.SET_LED, [red, green, blue, duration]);
  }

  /** 震动命令 */
  static vibrate(intensity: number, duration: number): number[] {
    return this.build(BLECommandType.VIBRATE, [intensity, duration]);
  }

  /** 同步时间命令 */
  static syncTime(date: Date): number[] {
    const data = [
      Math.floor(date.getFullYear() / 100), // 年高位
      date.getFullYear() % 100,             // 年低位
      date.getMonth() + 1,                   // 月
      date.getDate(),                        // 日
      date.getHours(),                       // 时
      date.getMinutes(),                     // 分
      date.getSeconds(),                     // 秒
      date.getDay(),                         // 星期
    ];
    return this.build(BLECommandType.SYNC_TIME, data);
  }

  /** 同步习惯任务命令 */
  static syncHabits(tasks: Array<{ id: string; name: string; points: number }>): number[] {
    const data: number[] = [];
    
    // 任务数量
    data.push(tasks.length);
    
    for (const task of tasks) {
      // 任务ID (2字节)
      const idNum = parseInt(task.id.replace(/\D/g, '').slice(-4), 10) || 0;
      data.push((idNum >> 8) & 0xFF);
      data.push(idNum & 0xFF);
      
      // 积分 (2字节)
      data.push((task.points >> 8) & 0xFF);
      data.push(task.points & 0xFF);
    }
    
    return this.build(BLECommandType.SYNC_HABITS, data);
  }

  /** 上报积分变化 */
  static reportPoints(childId: string, points: number, taskId?: string): number[] {
    const data: number[] = [];
    
    // 儿童ID (简化处理)
    const childIdNum = parseInt(childId.replace(/\D/g, '').slice(-4), 10) || 0;
    data.push((childIdNum >> 8) & 0xFF);
    data.push(childIdNum & 0xFF);
    
    // 积分变化 (2字节, 正数表示增加)
    data.push((points >> 8) & 0xFF);
    data.push(points & 0xFF);
    
    return this.build(BLECommandType.REPORT_POINTS, data);
  }

  /** 开始语音识别 */
  static startRecognize(timeout = 10): number[] {
    return this.build(BLECommandType.START_RECOGNIZE, [timeout]);
  }

  /** 停止语音识别 */
  static stopRecognize(): number[] {
    return this.build(BLECommandType.STOP_RECOGNIZE);
  }

  /** 播放TTS语音 */
  static playTTS(text: string): number[] {
    // 简化实现：发送文本长度和文本
    const textBytes = this.stringToBytes(text.slice(0, 100)); // 限制长度
    return this.build(BLECommandType.PLAY_TTS, [textBytes.length, ...textBytes]);
  }

  /** 校准坐姿传感器 */
  static calibratePosture(): number[] {
    return this.build(BLECommandType.CALIBRATE_POSTURE);
  }

  /** 字符串转字节数组 */
  private static stringToBytes(str: string): number[] {
    const bytes: number[] = [];
    for (let i = 0; i < str.length; i++) {
      const charCode = str.charCodeAt(i);
      if (charCode > 255) {
        bytes.push(charCode >> 8);
        bytes.push(charCode & 0xFF);
      } else {
        bytes.push(charCode);
      }
    }
    return bytes;
  }
}

/** 响应解析工具 */
export class BLEResponseParser {
  /** 解析设备响应 */
  static parse(data: number[]): { type: number; data: number[]; valid: boolean } {
    if (data.length < 6) {
      return { type: 0, data: [], valid: false };
    }

    // 检查协议头
    if (data[0] !== 0x55 || data[1] !== 0xAA) {
      return { type: 0, data: [], valid: false };
    }

    // 检查结束符
    if (data[data.length - 1] !== 0x0D) {
      return { type: 0, data: [], valid: false };
    }

    const type = data[2];
    const length = data[3];
    const payloadLength = length - 4;
    
    if (data.length < length + 2) {
      return { type: 0, data: [], valid: false };
    }

    // 提取数据部分
    const payload = data.slice(4, 4 + payloadLength);
    
    // 验证校验和
    let checksum = type ^ length;
    for (const byte of payload) {
      checksum ^= byte;
    }
    
    const receivedChecksum = data[4 + payloadLength];
    if (checksum !== receivedChecksum) {
      return { type, data: payload, valid: false };
    }

    return { type, data: payload, valid: true };
  }

  /** 解析电量响应 */
  static parseBattery(data: number[]): number {
    if (data.length < 1) return 0;
    return Math.min(100, Math.max(0, data[0]));
  }

  /** 解析状态响应 */
  static parseStatus(data: number[]): {
    online: boolean;
    posture: number;
    battery: number;
  } {
    return {
      online: data[0] === 1,
      posture: data[1] || 0,
      battery: data[2] || 0,
    };
  }

  /** 解析语音识别结果 */
  static parseRecognizeResult(data: number[]): string {
    return this.bytesToString(data);
  }

  /** 字节数组转字符串 */
  private static bytesToString(bytes: number[]): string {
    let result = '';
    for (let i = 0; i < bytes.length; i++) {
      if (bytes[i] === 0 && bytes[i + 1] === 0) break;
      if (bytes[i] >= 0x80 && i + 1 < bytes.length) {
        result += String.fromCharCode((bytes[i] << 8) | bytes[i + 1]);
        i++;
      } else {
        result += String.fromCharCode(bytes[i]);
      }
    }
    return result;
  }
}
