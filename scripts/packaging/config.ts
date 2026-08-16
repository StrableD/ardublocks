export default {
    targets: [
        // Desktop - Linux
        { product: 'desktop', platform: 'linux', format: 'appimage', arch: 'x64' },
        { product: 'desktop', platform: 'linux', format: 'deb', arch: 'x64' },
        { product: 'desktop', platform: 'linux', format: 'rpm', arch: 'x64' },
        // Desktop - Windows
        { product: 'desktop', platform: 'windows', format: 'exe', arch: 'x64' },
        { product: 'desktop', platform: 'windows', format: 'msi', arch: 'x64' },
        // Desktop - macOS
        { product: 'desktop', platform: 'macos', format: 'dmg', arch: 'x64' },
        { product: 'desktop', platform: 'macos', format: 'pkg', arch: 'x64' },
        // Server - Linux
        { product: 'server', platform: 'linux', format: 'deb', arch: 'x64' },
        { product: 'server', platform: 'linux', format: 'rpm', arch: 'x64' },
        { product: 'server', platform: 'linux', format: 'sh', arch: 'x64' }
    ]
};
