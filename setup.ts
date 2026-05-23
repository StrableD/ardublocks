/* eslint-disable no-console */
import { existsSync } from 'fs';
import { globSync } from 'fast-glob';
import { execSync } from 'child_process';
import { join } from 'path';
import { chdir } from 'process';

const link_path = join(__dirname, 'src', 'features', 'arduino-cli', 'backend');
const script_path = join(link_path, 'scripts');
const proto_gen_path = join(link_path, 'proto_gen');

if (!existsSync(script_path)) {
    console.error('Error: scripts directory not found. Please run this script from the project root.');
    process.exit(1);
}

try {
    if (existsSync(join(link_path, 'bin')) && globSync(join(link_path, 'bin', 'arduino-cli*')).length > 0) {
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

try {
    if (existsSync(join(link_path, 'proto'))) {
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

try {
    if (existsSync(proto_gen_path) && globSync(join(proto_gen_path, '**', '*.ts')).length > 0) {
        console.log('Generated TypeScript code from protobuf files already exists. Skipping generation.');
    } else {
        console.log('Generating TypeScript code from protobuf files ...');
        chdir(join(link_path, 'proto'));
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
