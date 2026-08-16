import { mkdirSync, existsSync, readFileSync, writeFileSync, chmodSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import type { ReleaseTarget } from './package.js';

export async function buildServerPackage(
  target: ReleaseTarget,
  outputPath: string,
  version: string
): Promise<string> {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
  const outputDir = path.dirname(outputPath);
  mkdirSync(outputDir, { recursive: true });

  const templatesDir = path.join(rootDir, 'scripts/packaging/templates');
  const distDir = path.join(rootDir, 'dist');

  // Ensure backend is built
  if (!existsSync(path.join(distDir, 'backend-server.js'))) {
    const npmBinary = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    execFileSync(npmBinary, ['run', 'build:web:backend'], {
      cwd: rootDir,
      stdio: 'inherit'
    });
  }

  if (target.format === 'deb' || target.format === 'rpm') {
    // Generate config for nfpm
    const nfpmTemplate = readFileSync(path.join(templatesDir, 'nfpm.yaml'), 'utf8');
    const nfpmConfig = nfpmTemplate
      .replace(/\$\{VERSION\}/g, version)
      .replace(/\$\{BUILD_DIR\}/g, rootDir)
      .replace(/\$\{TEMPLATES_DIR\}/g, templatesDir);
    
    const configPath = path.join(outputDir, '.nfpm.yaml');
    writeFileSync(configPath, nfpmConfig);

    try {
      // Assuming nfpm is installed or running via docker
      const nfpmArgs = ['package', '--config', configPath, '--packager', target.format, '--target', outputPath];
      let cmd = 'nfpm';
      
      try {
        execFileSync('which', ['nfpm']);
      } catch (e) {
        const binDir = path.join(rootDir, 'bin');
        cmd = path.join(binDir, 'nfpm');
        if (!existsSync(cmd)) {
          mkdirSync(binDir, { recursive: true });
          const arch = process.arch === 'x64' ? 'x86_64' : (process.arch === 'arm64' ? 'arm64' : 'i386');
          const platform = process.platform === 'linux' ? 'Linux' : (process.platform === 'darwin' ? 'Darwin' : 'Windows');
          const url = `https://github.com/goreleaser/nfpm/releases/download/v2.37.1/nfpm_2.37.1_${platform}_${arch}.tar.gz`;
          execFileSync('bash', ['-c', `curl -sL "${url}" | tar -xz -C "${binDir}" nfpm`], { stdio: 'inherit' });
        }
      }

      execFileSync(cmd, nfpmArgs, { stdio: 'inherit', cwd: outputDir });
    } catch (err) {
      console.warn(`Failed to build ${target.format} using nfpm. Ensure nfpm is installed.`);
      throw err;
    }

  } else if (target.format === 'sh') {
    // Build self-extracting archive
    const { tmpdir } = await import('node:os');
    const archivePath = path.join(tmpdir(), `payload-${Date.now()}.tar.gz`);
    
    // dist is clean now, no need to exclude packaging directories from the payload
    execFileSync('tar', ['-czf', archivePath, '-C', rootDir, 'dist', 'package.json', '-C', templatesDir, 'ardublocks.service', 'postinstall.sh'], {
      stdio: 'inherit'
    });

    const shScript = `#!/bin/sh
echo "Installing Ardublocks Server..."
PAYLOAD_LINE=$(awk '/^__PAYLOAD_BEGINS__/ {print NR + 1; exit 0; }' "$0")
mkdir -p /opt/ardublocks
tail -n +$PAYLOAD_LINE "$0" | tar -xz -C /opt/ardublocks
chmod +x /opt/ardublocks/postinstall.sh
/opt/ardublocks/postinstall.sh
echo "Installation complete."
exit 0
__PAYLOAD_BEGINS__
`;
    writeFileSync(outputPath, shScript);
    
    // Append tar to sh safely using node native fs instead of bash cat
    const payload = readFileSync(archivePath);
    const fs = await import('node:fs');
    fs.appendFileSync(outputPath, payload);
    chmodSync(outputPath, '755');
  } else {
    throw new Error(`Unsupported server format: ${target.format}`);
  }

  return outputPath;
}