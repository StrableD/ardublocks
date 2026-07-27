import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chdir } from 'node:process';
import { globSync } from 'fast-glob';

const root_path = resolve(__dirname, '..');
const link_paths = globSync('**/arduino-cli/**/backend', {
    cwd: root_path,
    ignore: ['node_modules', '.git'],
    absolute: true,
    onlyDirectories: true
});
if (link_paths.length > 1) {
    throw new Error(`I found too many paths to `);
}
const link_path = link_paths[0];
const script_path = join(root_path, 'scripts');
const bin_path = join(root_path, 'bin');
const proto_path = join(root_path, 'proto');
const proto_gen_path = resolve(link_path, 'proto_gen');

// Ensure we're running from the project root where the expected directories exist
if (!existsSync(script_path)) {
    throw new Error('Error: scripts directory not found. Please run this script from the project root.');
}

// Download the latest arduino-cli binary if it doesn't already exist in the bin directory
try {
    if (existsSync(bin_path) && globSync(join(bin_path, 'arduino-cli*')).length > 0) {
        console.log('arduino-cli already exists. Skipping fetch.');
    } else {
        console.log('Fetching latest arduino-cli ...');
        execSync(`npx tsx ${join(script_path, 'fetch-cli.ts')}`);
        console.log('Fetched latest arduino-cli successfully.');
    }
} catch (error) {
    throw new Error(`Error fetching arduino-cli`, {
        cause: error
    });
}

// Fetch the protobuf files if they don't already exist
try {
    if (existsSync(proto_path)) {
        console.log('Protobuf files already exist. Skipping fetch.');
    } else {
        console.log('Fetching protobuf files ...');
        execSync(`npx tsx ${join(script_path, 'fetch-protos.ts')}`);
        console.log('Fetched protobuf files successfully.');
    }
} catch (error) {
    throw new Error(`Error fetching protobuf files`, {
        cause: error
    });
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
    throw new Error(`Error generating TypeScript code from protobuf files`, {
        cause: error
    });
}

console.log('Setup completed successfully.');
