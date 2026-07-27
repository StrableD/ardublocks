import fs from 'node:fs';
import path from 'node:path';
import { Octokit } from '@octokit/core';
import { restEndpointMethods } from '@octokit/plugin-rest-endpoint-methods';


// For easy fetching from the GitHub API
const MyOctokit = Octokit.plugin(restEndpointMethods);
const octokit = new MyOctokit();

// Directory where the CLI will be saved
const destDir = path.join(__dirname, '..', 'bin');
fs.mkdirSync(destDir, { recursive: true });

const run = async () => {
    const latest = await octokit.rest.repos.getLatestRelease({
        owner: 'arduino',
        repo: 'arduino-cli'
    });

    const osPlatform = process.platform;
    const osArch = process.arch;
    console.log('Detected OS:', osPlatform);
    const cliAssets = latest.data.assets.filter(asset => {
        if (!asset.name.endsWith('.zip') && !asset.name.endsWith('.tar.gz')) {
            return false;
        }
        if (osPlatform === 'win32' && asset.name.toLowerCase().includes('windows')) {
            if (osArch === 'x64' && asset.name.toLowerCase().includes('64')) {
                return true;
            } else if (osArch === 'ia32' && asset.name.toLowerCase().includes('32')) {
                return true;
            }
        } else if (osPlatform === 'darwin' && asset.name.toLowerCase().includes('macos')) {
            if (osArch === 'arm64' && asset.name.toLowerCase().includes('arm')) {
                return true;
            } else if (osArch === 'x64' && asset.name.toLowerCase().includes('64')) {
                return true;
            }
        } else if (osPlatform === 'linux' && asset.name.toLowerCase().includes('linux')) {
            if (osArch === 'x64' && asset.name.toLowerCase().includes('64')) {
                return true;
            } else if (osArch === 'arm64' && asset.name.toLowerCase().includes('arm64')) {
                return true;
            } else if (osArch === 'arm' && asset.name.toLowerCase().includes('armv7')) {
                return true;
            } else if (osArch === 'ia32' && asset.name.toLowerCase().includes('32')) {
                return true;
            }
        }
        return false;
    });

    if (cliAssets.length === 0) {
        throw new Error(`No CLI asset found for OS: ${osPlatform}, Arch: ${osArch}`);
    }

    const cliAsset = cliAssets[0];
    console.log('Found CLI asset:', cliAsset.name);
    const cliDataResponse = await octokit.rest.repos.getReleaseAsset({
        owner: 'arduino',
        repo: 'arduino-cli',
        asset_id: cliAsset.id,
        headers: {
            Accept: 'application/octet-stream'
        }
    });

    const cliData = Buffer.from(cliDataResponse.data as unknown as ArrayBuffer);
    const outputPath = path.join(destDir, cliAsset.name);
    fs.writeFileSync(outputPath, cliData);
    console.log(cliData.byteLength, 'bytes downloaded and saved to', outputPath);

    if (cliAsset.name.endsWith('.zip')) {
        const zip = (await import('adm-zip')).default;
        const zipFile = new zip(outputPath);
        zipFile.extractAllTo(destDir, true);
        console.log('Extracted CLI to', destDir);
    } else if (cliAsset.name.endsWith('.tar.gz')) {
        const tar = await import('tar');
        await tar.x({
            file: outputPath,
            cwd: destDir
        });
        console.log('Extracted CLI to', destDir);
    } else {
        console.log('Unknown CLI asset format:', cliAsset.name);
    }
    fs.unlinkSync(outputPath);
    console.log('CLI fetched successfully.');
};

run().catch(error => {
    console.error('Error fetching CLI:', error);
});
