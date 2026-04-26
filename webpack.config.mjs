import * as path from 'path';
import { createRequire } from 'module';
import HtmlWebpackPlugin from 'html-webpack-plugin';
import MonacoWebpackPlugin from 'monaco-editor-webpack-plugin';
import CopyWebpackPlugin from 'copy-webpack-plugin';

const require = createRequire(import.meta.url);
const __dirname = import.meta.dirname;
const MONACO_DIR = path.join(__dirname, 'node_modules', 'monaco-editor');

// Renderer (frontend) config for both web and Electron
const rendererConfig = {
    entry: './src/frontend/gui/index.tsx',
    target: 'web',
    node: {
        __dirname: false,
    },
    output: {
        filename: 'renderer.js',
        path: path.resolve(__dirname, 'dist/renderer'),
        clean: true,
    },
    devServer: {
        static: [
            './build',
            { directory: path.resolve(__dirname, 'public') },
            { directory: path.resolve(__dirname, 'dist', 'devices'), publicPath: '/devices' },
        ],
        hot: true,
        historyApiFallback: true,
        port: 8080
    },
    module: {
        rules: [
            {
                test: /\.ts$/,
                use: {
                    loader: 'ts-loader',
                    options: {
                        onlyCompileBundledFiles: true,
                    },
                },
                exclude: /node_modules/,
                include: path.resolve(__dirname, 'src/frontend'),
            },
            {
                test: /\.ts$/,
                use: 'ts-loader',
                exclude: /node_modules/,
                include: path.resolve(__dirname, 'src/shared'),
            },
            {
                test: /\.css$/i,
                use: ['style-loader', 'css-loader'],
                exclude: MONACO_DIR,
            },
            {
                test: /\.css$/i,
                include: MONACO_DIR,
                use: ['style-loader', 'css-loader'],
            },
            {
                test: /\.[jt]sx$/,
                exclude: /node_modules/,
                include: path.resolve(__dirname, 'src/frontend'),
                use: {
                    loader: 'babel-loader',
                    options: {
                        presets: [
                            ['@babel/preset-env', { targets: 'defaults' }],
                            ['@babel/preset-react', { runtime: 'automatic' }],
                            '@babel/preset-typescript',
                        ],
                    },
                },
            },
            {
                test: /\.(png|svg|jpg|jpeg|gif)$/i,
                type: 'asset/resource',
                generator: {
                    filename: 'media/[name][ext]',
                },
            }
        ],
    },
    resolve: {
        extensions: ['.tsx', '.ts', '.js', '.jsx'],
        alias: {
            '@': path.resolve(__dirname, 'src'),
        },
        fallback: {
            fs: false,
            path: false,
            os: false,
            stream: false,
            crypto: false,
        },
    },
    plugins: [
        new HtmlWebpackPlugin({
            template: 'src/frontend/gui/index.html',
        }),
        new CopyWebpackPlugin({
            patterns: [
                { from: path.resolve(__dirname, 'src', 'media'), to: '../renderer/media' },
                { from: path.resolve(__dirname, 'src', 'media'), to: 'media' },
                { from: path.resolve(__dirname, 'node_modules', 'blockly', 'media'), to: '../renderer/media' },
                { from: path.resolve(__dirname, 'node_modules', 'blockly', 'media'), to: 'media' },
                { from: path.resolve(__dirname, 'src', 'backend', 'devices'), to: '../devices/', globOptions: { ignore: ['**/schema.json'] } }
            ]
        }),
        new MonacoWebpackPlugin({
            languages: ['cpp'],
            features: [],
        }),
    ],
};

// Main process config for Electron
const mainConfig = {
    entry: './src/backend/main.ts',
    target: 'electron-main',
    node: {
        __dirname: false,
    },
    output: {
        filename: 'main.js',
        path: path.resolve(__dirname, 'dist'),
        clean: false,
    },
    module: {
        rules: [
            {
                test: /\.ts$/,
                use: {
                    loader: 'ts-loader',
                    options: {
                        onlyCompileBundledFiles: true,
                    },
                },
                exclude: /node_modules/,
            },
        ],
    },
    resolve: {
        extensions: ['.ts', '.js'],
        alias: {
            '@': path.resolve(__dirname, 'src'),
        },
    },
    externals: {
        electron: 'commonjs electron',
    },
    plugins: [
        new CopyWebpackPlugin({
            patterns: [
                {
                    from: path.resolve(__dirname, 'src', 'backend', 'link', 'proto'),
                    to: 'proto',
                },
                {
                    from: path.resolve(__dirname, 'src', 'backend', 'link', 'bin'),
                    to: 'bin',
                },
            ],
        }),
    ],
};

// Preload script config for Electron
const preloadConfig = {
    entry: './src/backend/preload.ts',
    target: 'electron-preload',
    node: {
        __dirname: false,
    },
    output: {
        filename: 'preload.js',
        path: path.resolve(__dirname, 'dist'),
        clean: false,
    },
    module: {
        rules: [
            {
                test: /\.ts$/,
                use: {
                    loader: 'ts-loader',
                    options: {
                        onlyCompileBundledFiles: true,
                    },
                },
                exclude: /node_modules/,
            },
        ],
    },
    resolve: {
        extensions: ['.ts', '.js'],
    },
    externals: {
        electron: 'commonjs electron',
    },
};

// Backend server config for web deployments
const backendConfig = {
    entry: './src/backend/server-standalone.ts',
    target: 'node',
    node: {
        __dirname: false,
    },
    output: {
        filename: 'backend-server.js',
        path: path.resolve(__dirname, 'dist'),
        clean: false,
    },
    module: {
        rules: [
            {
                test: /\.ts$/,
                use: {
                    loader: 'ts-loader',
                    options: {
                        onlyCompileBundledFiles: true,
                    },
                },
                exclude: /node_modules/,
            },
        ],
    },
    resolve: {
        extensions: ['.ts', '.js'],
        alias: {
            '@': path.resolve(__dirname, 'src'),
        },
    },
    plugins: [
        new CopyWebpackPlugin({
            patterns: [
                {
                    from: path.resolve(__dirname, 'src', 'backend', 'link', 'proto'),
                    to: 'proto',
                },
                {
                    from: path.resolve(__dirname, 'src', 'backend', 'link', 'bin'),
                    to: 'bin',
                },
            ],
        }),
    ],
    externals: {
        // Don't bundle node_modules for Node.js backend
        express: 'commonjs express',
        cors: 'commonjs cors',
        ws: 'commonjs ws',
        '@grpc/grpc-js': 'commonjs @grpc/grpc-js',
        '@grpc/proto-loader': 'commonjs @grpc/proto-loader',
    },
};

export default (env, argv) => {
    const mode = argv.mode || 'development';
    const target = env?.target || process.env.TARGET || 'web';

    // Configure for development mode
    if (mode === 'development') {
        rendererConfig.devtool = 'eval-cheap-module-source-map';

        rendererConfig.module.rules.push({
            test: /(blockly\/.*\.js)$/,
            use: [require.resolve('source-map-loader')],
            enforce: 'pre',
        });

        rendererConfig.ignoreWarnings = [/Failed to parse source map/];
    }

    // Return appropriate configs based on target
    if (target === 'electron-shell') {
        console.log('Building Electron shell (main + preload)...');
        return [mainConfig, preloadConfig];
    } else if (target === 'electron') {
        console.log('Building for Electron...');
        return [rendererConfig, mainConfig, preloadConfig];
    } else if (target === 'backend') {
        console.log('Building backend server...');
        return backendConfig;
    } else {
        console.log('Building for web...');
        return rendererConfig;
    }
};
