import * as path from 'path';

const __dirname = import.meta.dirname;

export default {
    entry: './src/platform/backend/preload.ts',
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
                use: 'ts-loader',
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
