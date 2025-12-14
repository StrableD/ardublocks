import { existsSync, readdirSync } from 'fs';
import ArduinoService, { SerialOptions } from '..';
import path from 'path';
import * as protoLoader from '@grpc/proto-loader';
import * as grpc from '@grpc/grpc-js';
import type { ProtoGrpcType } from './proto_gen/commands';
import type { ArduinoCoreServiceClient } from './proto_gen/cc/arduino/cli/commands/v1/ArduinoCoreService';
import { BoardInfo } from '../common/ArduinoService';
import { Instance } from './proto_gen/cc/arduino/cli/commands/v1/Instance';

class CliArduinoGrpcClient extends ArduinoService {
  private address: string;
  private protoDir: string;
  private client: ArduinoCoreServiceClient | null;
  private instance: Instance | null;

  constructor() {
    super();
    this.address = 'localhost:50051';
    this.protoDir = path.join(__dirname, 'proto');
    this.client = null;
    this.instance = null;
  }

  private loadProtoFiles() {
    const commandDir = path.join(this.protoDir, 'cc', 'arduino', 'cli', 'commands', 'v1');
    const statusDir = path.join(this.protoDir, 'google', 'rpc');
    if (!existsSync(statusDir)) throw new Error(`Proto files not found in ${this.protoDir}`);
    if (!existsSync(commandDir)) throw new Error(`Proto files not found in ${this.protoDir}`);

    const commandProtoFile = readdirSync(commandDir)
      .filter(file => file.endsWith('.proto'))
      .map(file => path.join(commandDir, file));

    const statusProtoFile = readdirSync(statusDir)
      .filter(file => file.endsWith('.proto'))
      .map(file => path.join(statusDir, file));

    const protoFiles = commandProtoFile.concat(statusProtoFile);

    const packageDefinition = protoLoader.loadSync(protoFiles, {
      keepCase: true,
      longs: String,
      enums: String,
      defaults: true,
      oneofs: true,
      includeDirs: [this.protoDir]
    });
    return grpc.loadPackageDefinition(packageDefinition);
  }

  async init(options: SerialOptions & CliOptions = { port: '', baudRate: 9600 }): Promise<void> {
    this.options = options;
    if (options && options.protoDir) {
      this.protoDir = options.protoDir;
    }
    if (options && options.address) {
      this.address = options.address;
    }
    const root = this.loadProtoFiles() as unknown as ProtoGrpcType;

    const api = root.cc.arduino.cli.commands.v1;

    this.client = new api.ArduinoCoreService(this.address, grpc.credentials.createInsecure());

    try {
      this.instance = await this.getInstance();
    } catch (err) {
      throw new Error(`Failed to connect to Arduino CLI gRPC server. Please ensure that the Arduino CLI is running with gRPC enabled.\n${err}`);
    }
  }

  private unaryCall<RequestType, ResponseType, Response>(
    method: UnaryMethod<RequestType, ResponseType>,
    requestData: RequestType,
    onSuccess: (response: ResponseType) => Response,
    onError: (err: grpc.ServiceError) => Error = err => err
  ): Promise<Response> {
    return new Promise((resolve, reject) => {
      method.call(this.client, requestData, (err, response) => {
        if (err) {
          return reject(onError(err));
        }
        if (response) {
          return resolve(onSuccess(response));
        }
      });
    });
  }

  private async getInstance(): Promise<Instance> {
    if (!this.client) {
      throw new Error('Client not initialized');
    }
    const instance = await this.unaryCall(this.client.create, {}, response => response?.instance!);
    this.client.init({ instance: instance }, new grpc.Metadata());
    return instance;
  }

  async getVersion(): Promise<string> {
    if (!this.client) {
      throw new Error('Version service not available');
    }
    return this.unaryCall(this.client.version, {}, response => response?.version || 'unknown');
  }

  async listBoards(): Promise<BoardInfo[]> {
    if (!this.client) throw new Error('Board service not available');
    return this.unaryCall(this.client.boardList, { instance: this.instance}, response => {
        if (response?.warnings && response.warnings.length > 0) { console.warn('Board list warnings:', response.warnings); }
      const boards: BoardInfo[] = (response?.ports || []).map(entry => {
        return {
        port: entry.port?.address,
        protocol: entry.port?.protocol,
        matching: (entry.matching_boards || []).map(b => ({ name: b.name, fqbn: b.fqbn }))
      }
    });
      return boards;
    });
  }

  async compileCode(code: string, board: string): Promise<Buffer> {
    // Implementation here
    return Buffer.from([]);
  }

  async uploadCode(code: string): Promise<void> {
    // Implementation here
  }

  async openSerial(onData: (data: string) => void, options?: SerialOptions): Promise<void> {
    // Implementation here
  }

  async closeSerial(): Promise<void> {
    // Implementation here
  }

  async sendSerial(data: string): Promise<void> {
    // Implementation here
  }

  isSerialOpen(): boolean {
    // Implementation here
    return false;
  }

  async updateBaudRate(baudRate: number): Promise<void> {
    // Implementation here
  }
}

type UnaryCallback<ResponseType> = (error: grpc.ServiceError | null, response: ResponseType) => void;

type UnaryMethod<RequestType, ResponseType> = (request: RequestType, callback: UnaryCallback<ResponseType>) => void

interface CliOptions {
  address?: string;
  protoDir?: string;
}

export default CliArduinoGrpcClient;
