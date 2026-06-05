/* eslint-disable no-console */
import { existsSync } from 'fs';
import { globSync } from 'fast-glob';
import { execSync } from 'child_process';
import { join, resolve } from 'path';
import { chdir } from 'process';

const root_path = resolve(__dirname, '..');
const link_path = join(root_path, 'src', 'features', 'arduino-cli', 'backend');
const script_path = join(root_path, 'scripts');
const bin_path = join(root_path, 'bin');
const proto_path = join(root_path, 'proto');
const proto_gen_path = resolve(link_path, 'proto_gen');

// Ensure we're running from the project root where the expected directories exist
if (!existsSync(script_path)) {
    console.error('Error: scripts directory not found. Please run this script from the project root.');
    process.exit(1);
}

// Download the latest arduino-cli binary if it doesn't already exist in the bin directory
try {
    if (existsSync(bin_path) && globSync(join(bin_path, 'arduino-cli*')).length > 0) {
        console.log('arduino-cli already exists. Skipping fetch.');
    } else {
        console.log('Fetching latest arduino-cli ...');
        execSync(`npx tsx ${join(script_path, 'fetch-cli.cts')}`);
        console.log('Fetched latest arduino-cli successfully.');
    }
} catch (error) {
    console.error('Error fetching arduino-cli:', error);
    process.exit(1);
}

// Fetch the protobuf files if they don't already exist
try {
    if (existsSync(proto_path)) {
        console.log('Protobuf files already exist. Skipping fetch.');
    } else {
        console.log('Fetching protobuf files ...');
        execSync(`npx tsx ${join(script_path, 'fetch-protos.cts')}`);
        console.log('Fetched protobuf files successfully.');
    }
} catch (error) {
    console.error('Error fetching protobuf files:', error);
    process.exit(1);
}

// Generate TypeScript code from protobuf files if it doesn't already exist
try {
    if (existsSync(proto_gen_path) && globSync(join(proto_gen_path, '**', '*.ts')).length > 0) {
        console.log('Generated TypeScript code from protobuf files already exists. Skipping generation.');
    } else {
        console.log('Generating TypeScript code from protobuf files ...');
        chdir(proto_path);
        for (const proto_file of globSync('**/*.proto')) {
            execSync(`npx proto-loader-gen-types \
            --grpcLib=@grpc/grpc-js \
            --outDir=${proto_gen_path} \
            --includeDirs=. \
            --keepCase \
            --longs=String \
            --enums=String \
            --defaults \
            --oneofs \
            ${proto_file}`);
        }
        console.log('Generated TypeScript code from protobuf files successfully.');
    }
} catch (error) {
    console.error('Error generating TypeScript code from protobuf files:', error);
    process.exit(1);
}

console.log('Setup completed successfully.');
