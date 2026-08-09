export default {
    targets: [
        { product: 'desktop', platform: 'linux', format: 'appimage', arch: 'x64' },
        { product: 'desktop', platform: 'linux', format: 'deb', arch: 'x64' },
        { product: 'server', platform: 'linux', format: 'deb', arch: 'x64' }
    ]
};
