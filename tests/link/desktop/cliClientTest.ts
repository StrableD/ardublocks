import CliArduinoGrpcClient from '@/backend/link/CliArduinoGrpcClient';
import type { BoardInfo } from '@/shared/types/ArduinoService';
import { existsSync, readFileSync } from 'fs';
import path from 'path';
import os from 'os';

/**
 * A simple test script for the CliArduinoGrpcClient.
 * This script initializes the client, lists connected boards, compiles and uploads an example sketch,
 * and opens a serial monitor to read data from the board.
 */
async function main() {
    const client = new CliArduinoGrpcClient(); // Using default options
    await client.init(); // Initialize the client (necessary before other operations)
    console.log('Version:', await client.getVersion()); // Test the connection by getting the version
    const boards = await client.listBoards(); // List connected boards (needs at least one board connected) and tests if client correctly initialized
    console.log('Boards:', boards);
    if (boards.length > 0) {
        const board = boards.find((b: BoardInfo) => b.protocol?.includes('USB')) || boards[0]; // Pick the first USB board or the first board if none are USB
        const fqbn = board.matching[0]?.fqbn || 'arduino:avr:nano'; // Use the first matching FQBN or default to Arduino Nano
        const examplePath = path.join(os.homedir(), 'Downloads', 'Arduino-Example', 'SerialReping', 'SerialReping.ino'); // Path to an example sketch (make sure this path exists on your system) //TODO: Change to a path and example in the repo
        console.log('Using example path:', examplePath);
        console.log('Using board: ', board, '\nusing FQBN:', fqbn);
        if (existsSync(examplePath)) {
            const code = readFileSync(examplePath, 'utf-8');
            const buildPath = await client.compileCode(code, { fqbn: fqbn }); // Compile the example code for the selected board
            console.log('Build path:', buildPath);
            await client.uploadCode(buildPath, { fqbn: fqbn, address: board.port || '/dev/ttyUSB0' }); // Upload the compiled code to the board
            console.log('Upload complete');
            await client.openSerial(
                (data: string) => {
                    console.log('Serial data:', data);
                },
                { serialPort: board.port || '/dev/ttyUSB0', baudRate: 9600 }
            ); // Open serial monitor with a callback to handle incoming data and print it in the console
            console.log('Serial monitor opened, reading for 10 seconds...');
            //await new Promise(resolve => setTimeout(resolve, 10000)); // TODO: Find a way that the clients can send data without first waiting here (look at TODOs in client#isSerialOpen and client#sendSerial)
            await client.sendSerial('Hello from CLI client test!\n'); // Tries to send data to the board
            console.log('Sent data to serial monitor, waiting 5 seconds for response...');
            await new Promise(resolve => setTimeout(resolve, 5000)); // Wait for some time to receive data
            await client.closeSerial(); // Close the serial connection
            console.log('Serial monitor closed');
        }
    } else {
        console.log('No boards found');
    }
}

main().catch(err => {
    console.error('Error in CLI client test:', err);
    process.exit(1);
});
