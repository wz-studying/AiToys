/**
 * Web平台BLE存根
 * react-native-ble-plx 不支持 Web，此文件提供空实现
 */

export const bleManager = {
  startScan: async () => {
    console.warn('BLE scan not supported on web');
    return [];
  },
  stopScan: async () => {
    console.warn('BLE stopScan not supported on web');
  },
  connect: async () => {
    throw new Error('BLE connect not supported on web');
  },
  disconnect: async () => {
    throw new Error('BLE disconnect not supported on web');
  },
  isBluetoothEnabled: async () => false,
};

export const BLECommandBuilder = {
  build: () => ({}),
};

export const BLEResponseParser = {
  parse: () => null,
};

export const BLECommandType = {};
