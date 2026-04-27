import * as path from 'path';
import { createRequire } from 'module';
import HtmlWebpackPlugin from 'html-webpack-plugin';
import MonacoWebpackPlugin from 'monaco-editor-webpack-plugin';
import CopyWebpackPlugin from 'copy-webpack-plugin';

const require = createRequire(import.meta.url);
const __dirname = import.meta.dirname;
const MONACO_DIR = path.join(__dirname, 'node_modules', 'monaco-editor');

export default {
    entry: './src/platform/frontend/gui/index.tsx',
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
            { directory: path.resolve(__dirname, 'dist', 'extensions'), publicPath: '/extensions' },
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
                include: path.resolve(__dirname, 'src/platform/frontend'),
            },
            {
                test: /\.ts$/,
                use: 'ts-loader',
                exclude: /node_modules/,
                include: path.resolve(__dirname, 'src/contracts'),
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
                include: path.resolve(__dirname, 'src/platform/frontend'),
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
            template: 'src/platform/frontend/gui/index.html',
        }),
        new CopyWebpackPlugin({
            patterns: [
                { from: path.resolve(__dirname, 'src', 'media'), to: '../renderer/media' },
                { from: path.resolve(__dirname, 'src', 'media'), to: 'media' },
                { from: path.resolve(__dirname, 'node_modules', 'blockly', 'media'), to: '../renderer/media' },
                { from: path.resolve(__dirname, 'node_modules', 'blockly', 'media'), to: 'media' },
                { from: path.resolve(__dirname, 'src', 'extensions', 'builtin'), to: '../extensions/builtin' },
                { from: path.resolve(__dirname, 'src', 'features', 'devices', 'builtin'), to: '../devices/' }
            ]
        }),
        new MonacoWebpackPlugin({
            languages: ['cpp'],
            features: [],
        }),
    ],
};
