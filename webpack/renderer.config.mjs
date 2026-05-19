import * as path from 'path';
import { createRequire } from 'module';
import HtmlWebpackPlugin from 'html-webpack-plugin';
import MonacoWebpackPlugin from 'monaco-editor-webpack-plugin';
import CopyWebpackPlugin from 'copy-webpack-plugin';
import webpack from 'webpack';
import tsconfig from '../tsconfig.json' with {type: 'json'};

const rootDir = global.rootDir;
const MONACO_DIR = path.resolve(rootDir, 'node_modules', 'monaco-editor');

export default {
    entry: path.resolve(rootDir, 'src', 'platform', 'frontend', 'gui', 'index.tsx'),
    target: 'web',
    node: {
        __dirname: false,
    },
    output: {
        filename: 'renderer.js',
        path: path.resolve(rootDir, tsconfig.compilerOptions.outDir, 'renderer'),
        clean: false
    },
    devServer: {
        static: [
            './dist',
            { directory: path.resolve(rootDir, 'public') },
            { directory: path.resolve(rootDir, tsconfig.compilerOptions.outDir, 'devices'), publicPath: '/devices' },
            { directory: path.resolve(rootDir, tsconfig.compilerOptions.outDir, 'extensions'), publicPath: '/extensions' },
        ],
        hot: false,
        liveReload: false,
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
                        transpileOnly: true,
                        onlyCompileBundledFiles: true,
                        compilerOptions: {
                            rootDir: path.resolve(rootDir, 'src'),
                        },
                    },
                },
                exclude: [/node_modules/, /tests/],
                include: path.resolve(rootDir, 'src' ),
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
                exclude: [/node_modules/, /tests/],
                include: path.resolve(rootDir, 'src', 'platform', 'frontend'),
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
                    filename: path.resolve('media', '[name][ext]'),
                },
            }
        ],
    },
    resolve: {
        extensions: ['.tsx', '.ts', '.js', '.jsx'],
        alias: Object.fromEntries(Object.entries(tsconfig.compilerOptions.paths).map(
            ([aliasKey, aliasPaths]) => {
                if (!Array.isArray(aliasPaths) || typeof aliasPaths[0] !== "string") {
                    throw new Error(`Invalid tsconfig path mapping in renderer for ${aliasKey}: ${JSON.stringify(aliasPaths)}`);
                }
                const key = aliasKey.replace('/*', '');
                const value = path.resolve(rootDir, aliasPaths[0].replace(/\/?\*/, ''));
                return [key, value];
            }
        )),
        fallback: {
            fs: false,
            path: false,
            os: false,
            stream: false,
            crypto: false,
        },
    },
    plugins: [
        new webpack.IgnorePlugin({ resourceRegExp: /tests\// }),
        new HtmlWebpackPlugin({
            template: path.resolve('src', 'platform', 'frontend', 'gui', 'index.html'),
        }),
        new CopyWebpackPlugin({
            patterns: [
                { from: path.resolve(rootDir, 'src', 'media'), to: 'media' },
                { from: path.resolve(rootDir, 'node_modules', 'blockly', 'media'), to: 'media' },
                { from: path.resolve(rootDir, 'src', 'devices'), to: 'devices', globOptions: {ignore: [path.resolve('**', 'schema.json')]} }
            ]
        }),
        new MonacoWebpackPlugin({
            languages: ['cpp'],
            features: [],
        }),
    ],
};
