import path from 'path';
import tsconfig from '../tsconfig.json' with {type: 'json'};
import webpack from 'webpack';

const rootDir = global.rootDir;

export default {
    entry: path.resolve(rootDir, 'src', 'platform', 'backend', 'preload.ts'),
    target: 'electron-preload',
    node: {
        __dirname: false,
    },
    output: {
        filename: 'preload.js',
        path: path.resolve(rootDir, tsconfig.compilerOptions.outDir),
        clean: false,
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
