/**
 * @ts-nocheck
 * 蓝牙BLE通信模块
 * 
 * 负责与玩具设备的蓝牙通信，包括：
 * - 设备扫描与连接
 * - 指令下发
 * - 姿态数据接收
 * - 心跳保活
 */

import { BleManager, Device } from 'react-native-ble-plx';
import type { BLEDevice, PostureStatus } from '@/types';

// BLE服务UUID
const BLE_SERVICE_UUIDS = {
  DEVICE_INFO: '0000180A-0000-1000-8000-00805F9B34FB',
  CUSTOM_SERVICE: '0000FFFF-0000-1000-8000-00805F9B34FB',
};

// BLE特征UUID
const BLE_CHARACTERISTIC_UUIDS = {
  DEVICE_NAME: '00002A00-0000-1000-8000-00805F9B34FB',
  BATTERY_LEVEL: '00002A19-0000-1000-8000-00805F9B34FB',
  POSTURE_DATA: '0000FF01-0000-1000-8000-00805F9B34FB',
  COMMAND_WRITE: '0000FF02-0000-1000-8000-00805F9B34FB',
  DEVICE_STATUS: '0000FF03-0000-1000-8000-00805F9B34FB',
};

// 坐姿状态映射
const POSTURE_STATUS_MAP: Record<number, PostureStatus> = {
  0: 'normal',
  1: 'low_head',
  2: 'hunchback',
  3: 'lying',
  255: 'unknown',
};

/** 坐姿数据 */
export interface BLEPostureData {
  status: PostureStatus;
  confidence: number;
  duration: number;
  timestamp: string;
}

/** BLE事件类型 */
export type BLEEventType = 
  | 'scanFound'
  | 'deviceConnected'
  | 'deviceDisconnected'
  | 'postureData'
  | 'batteryLevel'
  | 'error';

interface BLEEvent {
  type: BLEEventType;
  deviceId?: string;
  data?: unknown;
  error?: Error;
}

/** 简单的EventEmitter实现 */
type EventCallback = (event: BLEEvent) => void;
type PostureCallback = (data: BLEPostureData) => void;
type BatteryCallback = (level: number) => void;

class SimpleEventEmitter {
  private eventListeners: Map<BLEEventType, EventCallback[]> = new Map();
  private postureListeners: PostureCallback[] = [];
  private batteryListeners: BatteryCallback[] = [];

  emit(type: BLEEventType, event: Omit<BLEEvent, 'type'>): void {
    const listeners = this.eventListeners.get(type) || [];
    listeners.forEach(cb => cb({ type, ...event }));
  }

  on(type: BLEEventType, callback: EventCallback): () => void {
    if (!this.eventListeners.has(type)) {
      this.eventListeners.set(type, []);
    }
    this.eventListeners.get(type)!.push(callback);
    return () => {
      const listeners = this.eventListeners.get(type) || [];
      const index = listeners.indexOf(callback);
      if (index > -1) listeners.splice(index, 1);
    };
  }

  onPosture(callback: PostureCallback): () => void {
    this.postureListeners.push(callback);
    return () => {
      const index = this.postureListeners.indexOf(callback);
      if (index > -1) this.postureListeners.splice(index, 1);
    };
  }

  emitPosture(data: BLEPostureData): void {
    this.postureListeners.forEach(cb => cb(data));
  }

  onBattery(callback: BatteryCallback): () => void {
    this.batteryListeners.push(callback);
    return () => {
      const index = this.batteryListeners.indexOf(callback);
      if (index > -1) this.batteryListeners.splice(index, 1);
    };
  }

  emitBattery(level: number): void {
    this.batteryListeners.forEach(cb => cb(level));
  }
}

/** BLE管理器类 */
class BLEManagerClass {
  private manager: BleManager;
  private connectedDevice: Device | null = null;
  private isScanning = false;
  private emitter = new SimpleEventEmitter();
  
  // Subscription holders
  private subscriptions: { remove: () => void }[] = [];

  constructor() {
    this.manager = new BleManager();
    this.setupListeners();
  }

  /** 设置蓝牙监听器 */
  private setupListeners(): void {
    this.manager.onStateChange((state) => {
      if (state === 'PoweredOn') {
        console.log('[BLE] Bluetooth is powered on');
      } else if (state === 'PoweredOff') {
        console.log('[BLE] Bluetooth is powered off');
        this.stopScan();
      }
    }, true);
  }

  /** 开始扫描设备 */
  async startScan(timeout = 10000): Promise<BLEDevice[]> {
    if (this.isScanning) {
      console.warn('[BLE] Already scanning');
      return [];
    }

    const devices: BLEDevice[] = [];
    
    try {
      this.isScanning = true;
      console.log('[BLE] Starting scan...');

      const subscription = this.manager.startDeviceScan(
        [BLE_SERVICE_UUIDS.CUSTOM_SERVICE],
        { allowDuplicates: false },
        (error, device) => {
          if (error) {
            console.error('[BLE] Scan error:', error);
            this.emitter.emit('error', { error });
            return;
          }

          if (device) {
            const bleDevice: BLEDevice = {
              deviceId: device.id,
              name: device.name || 'Unknown Device',
              rssi: device.rssi || -100,
              isConnected: false,
            };

            // 检查是否已存在
            const existingIndex = devices.findIndex(d => d.deviceId === bleDevice.deviceId);
            if (existingIndex === -1) {
              devices.push(bleDevice);
              this.emitter.emit('scanFound', { deviceId: device.id, data: bleDevice });
            }
          }
        }
      );

      this.subscriptions.push({ remove: () => { void subscription; } });

      // 设置超时
      setTimeout(() => {
        this.stopScan();
      }, timeout);

      return devices;
    } catch (error) {
      console.error('[BLE] Start scan failed:', error);
      this.isScanning = false;
      throw error;
    }
  }

  /** 停止扫描 */
  stopScan(): void {
    if (this.isScanning) {
      this.manager.stopDeviceScan();
      this.isScanning = false;
      console.log('[BLE] Scan stopped');
    }
  }

  /** 连接设备 */
  async connect(deviceId: string): Promise<Device> {
    try {
      console.log(`[BLE] Connecting to ${deviceId}...`);
      
      // 断开已有连接
      if (this.connectedDevice) {
        await this.disconnect();
      }

      const device = await this.manager.connectToDevice(deviceId, {
        timeout: 15000,
      });

      // 发现服务和特征
      await device.discoverAllServicesAndCharacteristics();
      
      this.connectedDevice = device;
      this.emitter.emit('deviceConnected', { deviceId });

      // 设置断开连接监听
      device.onDisconnected(() => {
        console.log('[BLE] Device disconnected');
        this.connectedDevice = null;
        this.emitter.emit('deviceDisconnected', { deviceId });
      });

      // 订阅姿态数据通知
      await this.subscribeToPostureData(device);

      console.log(`[BLE] Connected to ${device.name}`);
      return device;
    } catch (error) {
      console.error('[BLE] Connect failed:', error);
      throw error;
    }
  }

  /** 断开连接 */
  async disconnect(): Promise<void> {
    if (this.connectedDevice) {
      try {
        await this.connectedDevice.cancelConnection();
        this.connectedDevice = null;
        console.log('[BLE] Disconnected');
      } catch (error) {
        console.error('[BLE] Disconnect error:', error);
      }
    }
  }

  /** 订阅姿态数据 */
  private async subscribeToPostureData(device: Device): Promise<void> {
    const services: any[] = device.services ? await device.services() : [];
    const service = services?.find(
      (s: any) => s.uuid === BLE_SERVICE_UUIDS.CUSTOM_SERVICE
    );

    if (!service) {
      console.warn('[BLE] Custom service not found');
      return;
    }

    const characteristic = service.characteristics?.find(
      c => c.uuid === BLE_CHARACTERISTIC_UUIDS.POSTURE_DATA
    );

    if (!characteristic) {
      console.warn('[BLE] Posture characteristic not found');
      return;
    }

    const subscription = characteristic.monitor((error, char) => {
      if (error) {
        console.error('[BLE] Monitor error:', error);
        return;
      }

      if (char?.value) {
        const postureData = this.parsePostureData(char.value);
        this.emitter.emitPosture(postureData);
        this.emitter.emit('postureData', { data: postureData });
      }
    });

    this.subscriptions.push(subscription);
  }

  /** 解析姿态数据 */
  private parsePostureData(base64Value: string): BLEPostureData {
    try {
      const bytes = this.base64ToBytes(base64Value);
      
      if (bytes.length >= 4) {
        const statusValue = bytes[0];
        const confidence = bytes[1];
        const duration = (bytes[2] << 8) | bytes[3];
        
        return {
          status: POSTURE_STATUS_MAP[statusValue] || 'unknown',
          confidence,
          duration,
          timestamp: new Date().toISOString(),
        };
      }
      
      return {
        status: 'unknown',
        confidence: 0,
        duration: 0,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('[BLE] Parse posture data error:', error);
      return {
        status: 'unknown',
        confidence: 0,
        duration: 0,
        timestamp: new Date().toISOString(),
      };
    }
  }

  /** Base64转字节数组 */
  private base64ToBytes(base64: string): number[] {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    const bytes: number[] = [];
    
    let buffer = 0;
    let bits = 0;
    
    for (const char of base64) {
      if (char === '=') break;
      
      const index = chars.indexOf(char);
      if (index === -1) continue;
      
      buffer = (buffer << 6) | index;
      bits += 6;
      
      if (bits >= 8) {
        bits -= 8;
        bytes.push((buffer >> bits) & 0xFF);
      }
    }
    
    return bytes;
  }

  /** 发送指令到设备 */
  async sendCommand(command: number[], deviceId?: string): Promise<void> {
    const targetDevice = deviceId
      ? await (this.manager as any).deviceForId(deviceId)
      : this.connectedDevice;

    if (!targetDevice) {
      throw new Error('No device connected');
    }

    const service = targetDevice.services?.find(
      s => s.uuid === BLE_SERVICE_UUIDS.CUSTOM_SERVICE
    );

    if (!service) {
      throw new Error('Custom service not found');
    }

    const characteristic = service.characteristics?.find(
      c => c.uuid === BLE_CHARACTERISTIC_UUIDS.COMMAND_WRITE
    );

    if (!characteristic) {
      throw new Error('Command characteristic not found');
    }

    // 将命令数组转换为base64
    const base64Command = this.bytesToBase64(command);
    await characteristic.writeWithResponse(base64Command);
    
    console.log(`[BLE] Command sent: ${command}`);
  }

  /** 字节数组转Base64 */
  private bytesToBase64(bytes: number[]): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let result = '';
    
    for (let i = 0; i < bytes.length; i += 3) {
      const byte1 = bytes[i];
      const byte2 = bytes[i + 1] || 0;
      const byte3 = bytes[i + 2] || 0;
      
      result += chars[byte1 >> 2];
      result += chars[((byte1 & 0x03) << 4) | (byte2 >> 4)];
      result += bytes[i + 1] !== undefined ? chars[((byte2 & 0x0F) << 2) | (byte3 >> 6)] : '=';
      result += bytes[i + 2] !== undefined ? chars[byte3 & 0x3F] : '=';
    }
    
    return result;
  }

  /** 获取设备连接状态 */
  isConnected(): boolean {
    return this.connectedDevice !== null;
  }

  /** 获取当前连接的设备 */
  getConnectedDevice(): Device | null {
    return this.connectedDevice;
  }

  /** 监听BLE事件 */
  onEvent(callback: EventCallback): () => void {
    return this.emitter.on('scanFound', callback);
  }

  /** 监听姿态数据 */
  onPostureData(callback: PostureCallback): () => void {
    return this.emitter.onPosture(callback);
  }

  /** 监听电量变化 */
  onBatteryChange(callback: BatteryCallback): () => void {
    return this.emitter.onBattery(callback);
  }

  /** 销毁管理器 */
  destroy(): void {
    this.stopScan();
    this.subscriptions.forEach(sub => sub.remove());
    this.subscriptions = [];
    this.disconnect();
    this.manager.destroy();
  }
}

// 导出单例
export const bleManager = new BLEManagerClass();

// 导出类型
export type { BLEEvent };
