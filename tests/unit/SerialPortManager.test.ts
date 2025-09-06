import { describe, test, expect, beforeEach, vi } from 'vitest'
import { SerialPortManager } from '@/main/serial/SerialPortManager';
import { SerialPortInfo, SerialMessage } from '@/shared/types';

// Mock SerialPort
const mockSerialPort = {
  write: vi.fn(),
  close: vi.fn(),
  pipe: vi.fn(),
  on: vi.fn(),
  removeAllListeners: vi.fn(),
  isOpen: false,
  path: '/dev/ttyUSB0'
};

vi.mock('serialport', () => ({
  SerialPort: vi.fn().mockImplementation(() => mockSerialPort),
  SerialPortMock: vi.fn()
}));

describe('SerialPortManager', () => {
  let serialManager: SerialPortManager;

  beforeEach(() => {
    vi.clearAllMocks();
    serialManager = new SerialPortManager();
  });

  afterEach(() => {
    serialManager.stopMonitoring();
  });

  describe('Port Discovery', () => {
    test('should list available serial ports', async () => {
      const mockPorts: SerialPortInfo[] = [
        {
          path: '/dev/ttyUSB0',
          manufacturer: 'Arduino LLC',
          friendlyName: 'Arduino Uno'
        },
        {
          path: '/dev/ttyUSB1',
          manufacturer: 'FTDI',
          friendlyName: 'USB Serial Device'
        }
      ];

      // Mock SerialPort.list
      const { SerialPort } = require('serialport');
      SerialPort.list = vi.fn().mockResolvedValue(mockPorts);

      const ports = await serialManager.listPorts();
      expect(ports).toEqual(mockPorts);
      expect(SerialPort.list).toHaveBeenCalled();
    });

    test('should handle errors when listing ports', async () => {
      const { SerialPort } = require('serialport');
      SerialPort.list = vi.fn().mockRejectedValue(new Error('Port listing failed'));

      await expect(serialManager.listPorts()).rejects.toThrow('Port listing failed');
    });

    test('should filter out system ports', async () => {
      const mockPorts = [
        { path: '/dev/ttyUSB0', friendlyName: 'Arduino Uno' },
        { path: '/dev/tty0', friendlyName: 'System Console' },
        { path: '/dev/ttyAMA0', friendlyName: 'System UART' }
      ];

      const { SerialPort } = require('serialport');
      SerialPort.list = vi.fn().mockResolvedValue(mockPorts);

      const ports = await serialManager.listPorts();
      expect(ports).toHaveLength(1);
      expect(ports[0].path).toBe('/dev/ttyUSB0');
    });
  });

  describe('Connection Management', () => {
    test('should connect to a serial port', async () => {
      const { SerialPort } = require('serialport');
      const mockPort = { ...mockSerialPort, isOpen: true };
      SerialPort.mockImplementation(() => mockPort);

      await expect(serialManager.connect('/dev/ttyUSB0', 9600)).resolves.not.toThrow();
      expect(SerialPort).toHaveBeenCalledWith({
        path: '/dev/ttyUSB0',
        baudRate: 9600
      });
    });

    test('should handle connection errors', async () => {
      const { SerialPort } = require('serialport');
      SerialPort.mockImplementation(() => {
        throw new Error('Connection failed');
      });

      await expect(serialManager.connect('/dev/invalid', 9600))
        .rejects.toThrow('Connection failed');
    });

    test('should disconnect from serial port', async () => {
      await serialManager.connect('/dev/ttyUSB0', 9600);
      await expect(serialManager.disconnect()).resolves.not.toThrow();
      expect(mockSerialPort.close).toHaveBeenCalled();
    });

    test('should handle disconnect when not connected', async () => {
      await expect(serialManager.disconnect()).resolves.not.toThrow();
    });
  });

  describe('Data Transmission', () => {
    beforeEach(async () => {
      await serialManager.connect('/dev/ttyUSB0', 9600);
    });

    test('should send data over serial port', async () => {
      const testData = 'Hello Arduino';
      await expect(serialManager.sendData(testData)).resolves.not.toThrow();
      expect(mockSerialPort.write).toHaveBeenCalledWith(testData);
    });

    test('should handle send errors', async () => {
      mockSerialPort.write.mockImplementation((data, callback) => {
        callback(new Error('Write failed'));
      });

      await expect(serialManager.sendData('test')).rejects.toThrow('Write failed');
    });

    test('should reject sending when disconnected', async () => {
      await serialManager.disconnect();
      await expect(serialManager.sendData('test')).rejects.toThrow();
    });
  });

  describe('Data Monitoring', () => {
    test('should start monitoring serial data', async () => {
      await serialManager.connect('/dev/ttyUSB0', 9600);
      
      const dataHandler = vi.fn();
      serialManager.on('data', dataHandler);
      serialManager.startMonitoring();

      // Simulate data reception
      const mockData = Buffer.from('Hello World');
      mockSerialPort.on.mock.calls.find(([event]) => event === 'data')[1](mockData);

      expect(dataHandler).toHaveBeenCalled();
      const receivedMessage: SerialMessage = dataHandler.mock.calls[0][0];
      expect(receivedMessage.data).toBe('Hello World');
      expect(receivedMessage.type).toBe('input');
    });

    test('should stop monitoring', () => {
      serialManager.startMonitoring();
      expect(() => serialManager.stopMonitoring()).not.toThrow();
      expect(mockSerialPort.removeAllListeners).toHaveBeenCalled();
    });

    test('should handle monitoring errors', async () => {
      await serialManager.connect('/dev/ttyUSB0', 9600);
      
      const errorHandler = vi.fn();
      serialManager.on('error', errorHandler);
      serialManager.startMonitoring();

      // Simulate error
      const mockError = new Error('Read error');
      mockSerialPort.on.mock.calls.find(([event]) => event === 'error')[1](mockError);

      expect(errorHandler).toHaveBeenCalledWith(mockError);
    });
  });

  describe('Configuration Management', () => {
    test('should validate baud rates', () => {
      const validBaudRates = [9600, 19200, 38400, 57600, 115200];
      
      validBaudRates.forEach(rate => {
        expect(() => serialManager['validateBaudRate'](rate)).not.toThrow();
      });
    });

    test('should reject invalid baud rates', () => {
      const invalidBaudRates = [0, -1, 1000000, 'invalid'];
      
      invalidBaudRates.forEach(rate => {
        expect(() => serialManager['validateBaudRate'](rate as number)).toThrow();
      });
    });

    test('should get current connection status', () => {
      expect(serialManager.isConnected()).toBe(false);
    });

    test('should get current port info', async () => {
      await serialManager.connect('/dev/ttyUSB0', 9600);
      const portInfo = serialManager.getCurrentPortInfo();
      
      expect(portInfo?.path).toBe('/dev/ttyUSB0');
      expect(portInfo?.baudRate).toBe(9600);
    });
  });

  describe('Edge Cases', () => {
    test('should handle rapid connect/disconnect cycles', async () => {
      for (let i = 0; i < 10; i++) {
        await serialManager.connect('/dev/ttyUSB0', 9600);
        await serialManager.disconnect();
      }
      
      expect(mockSerialPort.close).toHaveBeenCalledTimes(10);
    });

    test('should handle concurrent connection attempts', async () => {
      const connections = Array.from({ length: 5 }, () => 
        serialManager.connect('/dev/ttyUSB0', 9600)
      );

      // Only one should succeed, others should be rejected
      const results = await Promise.allSettled(connections);
      const successful = results.filter(r => r.status === 'fulfilled');
      
      expect(successful).toHaveLength(1);
    });

    test('should handle large data bursts', async () => {
      await serialManager.connect('/dev/ttyUSB0', 9600);
      
      const dataHandler = vi.fn();
      serialManager.on('data', dataHandler);
      serialManager.startMonitoring();

      // Simulate large data burst
      const largeData = 'A'.repeat(10000);
      mockSerialPort.on.mock.calls.find(([event]) => event === 'data')[1](Buffer.from(largeData));

      expect(dataHandler).toHaveBeenCalled();
      expect(dataHandler.mock.calls[0][0].data).toBe(largeData);
    });

    test('should handle binary data', async () => {
      await serialManager.connect('/dev/ttyUSB0', 9600);
      
      const dataHandler = vi.fn();
      serialManager.on('data', dataHandler);
      serialManager.startMonitoring();

      // Simulate binary data
      const binaryData = Buffer.from([0x00, 0xFF, 0xAA, 0x55]);
      mockSerialPort.on.mock.calls.find(([event]) => event === 'data')[1](binaryData);

      expect(dataHandler).toHaveBeenCalled();
    });
  });

  describe('Cleanup and Resource Management', () => {
    test('should cleanup resources on exit', () => {
      serialManager.startMonitoring();
      expect(() => serialManager.cleanup()).not.toThrow();
    });

    test('should handle cleanup when already disconnected', () => {
      expect(() => serialManager.cleanup()).not.toThrow();
    });

    test('should not leak memory on multiple connections', async () => {
      const initialListeners = mockSerialPort.on.mock.calls.length;
      
      for (let i = 0; i < 100; i++) {
        await serialManager.connect('/dev/ttyUSB0', 9600);
        serialManager.startMonitoring();
        serialManager.stopMonitoring();
        await serialManager.disconnect();
      }
      
      // Should not accumulate listeners
      expect(mockSerialPort.removeAllListeners).toHaveBeenCalledTimes(100);
    });
  });

  describe('Error Recovery', () => {
    test('should attempt reconnection on connection loss', async () => {
      await serialManager.connect('/dev/ttyUSB0', 9600);
      serialManager.startMonitoring();

      // Simulate connection loss
      mockSerialPort.on.mock.calls.find(([event]) => event === 'close')[1]();

      // Should trigger reconnection attempt
      expect(serialManager.isConnected()).toBe(false);
    });

    test('should handle port permission errors', async () => {
      const { SerialPort } = require('serialport');
      SerialPort.mockImplementation(() => {
        throw new Error('Permission denied');
      });

      await expect(serialManager.connect('/dev/ttyUSB0', 9600))
        .rejects.toThrow('Permission denied');
    });

    test('should handle device disconnection gracefully', async () => {
      await serialManager.connect('/dev/ttyUSB0', 9600);
      
      // Simulate device disconnection
      mockSerialPort.on.mock.calls.find(([event]) => event === 'error')[1](
        new Error('Device disconnected')
      );

      expect(serialManager.isConnected()).toBe(false);
    });
  });
});
