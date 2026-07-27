import fs from 'node:fs';
import path from 'node:path';
import { Octokit } from '@octokit/core';
import { restEndpointMethods } from '@octokit/plugin-rest-endpoint-methods';

// For easy fetching from the GitHub API
const MyOctokit = Octokit.plugin(restEndpointMethods);
const octokit = new MyOctokit();

// Directory where the proto files will be saved
const destDir = path.join(__dirname, '..', 'proto');
fs.mkdirSync(destDir, { recursive: true });

const run = async () => {
    const latest = await octokit.rest.repos.getLatestRelease({
        owner: 'arduino',
        repo: 'arduino-cli'
    });

    const protoAsset = latest.data.assets.find(asset => asset.name.toLowerCase().includes('proto'));
    if (!protoAsset) {
        throw new Error('No proto asset found in the latest release');
    }

    const protoDataResponse = await octokit.rest.repos.getReleaseAsset({
        owner: 'arduino',
        repo: 'arduino-cli',
        asset_id: protoAsset.id,
        headers: {
            Accept: 'application/octet-stream'
        }
    });

    const protoData = Buffer.from(protoDataResponse.data as unknown as ArrayBuffer);

    const outputPath = path.join(destDir, protoAsset.name);
    fs.writeFileSync(outputPath, protoData);
    console.log(protoData.byteLength, 'bytes downloaded and saved to', outputPath);

    if (protoAsset.name.endsWith('.zip')) {
        const zip = (await import('adm-zip')).default;
        const zipFile = new zip(outputPath);
        zipFile.extractAllTo(destDir, true);
        console.log('Extracted proto files to', destDir);
    } else if (protoAsset.name.endsWith('.tar.gz')) {
        const tar = await import('tar');
        await tar.x({
            file: outputPath,
            cwd: destDir
        });
        console.log('Extracted proto files to', destDir);
    } else {
        console.log('Unknown proto asset format:', protoAsset.name);
    }
    fs.unlinkSync(outputPath);
    console.log('Proto files fetched successfully.');
};

run().catch(error => {
    const message = error instanceof Error ? error.message : error;
    throw new Error(`Error fetching proto files:${message}`, error);
});
