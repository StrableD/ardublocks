/**
 * Re-exported gRPC protobuf types and ArduinoService contracts used across the backend Arduino CLI feature.
 */
export type { ProtoGrpcType } from './proto_gen/commands';
export type { ArduinoCoreServiceClient } from './proto_gen/cc/arduino/cli/commands/v1/ArduinoCoreService';
export type { BoardInfo, SerialOptions } from '@/contracts/types/ArduinoService';
export type { Instance } from './proto_gen/cc/arduino/cli/commands/v1/Instance';
export type { BuilderResult } from './proto_gen/cc/arduino/cli/commands/v1/BuilderResult';
export type { MonitorRequest } from './proto_gen/cc/arduino/cli/commands/v1/MonitorRequest';
export type { MonitorResponse, MonitorResponse__Output } from './proto_gen/cc/arduino/cli/commands/v1/MonitorResponse';
export type { Board } from './proto_gen/cc/arduino/cli/commands/v1/Board';
export type { Port } from './proto_gen/cc/arduino/cli/commands/v1/Port';
export type { Library } from './proto_gen/cc/arduino/cli/commands/v1/Library';
export type { Platform } from './proto_gen/cc/arduino/cli/commands/v1/Platform';

