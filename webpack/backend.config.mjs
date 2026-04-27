import * as path from 'path';
import CopyWebpackPlugin from 'copy-webpack-plugin';

const __dirname = import.meta.dirname;

export default {
    entry: './src/platform/backend/server-standalone.ts',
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
                use: 'ts-loader',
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
                { from: path.resolve(__dirname, 'src', 'features', 'link', 'backend', 'proto'), to: 'proto' },
                { from: path.resolve(__dirname, 'src', 'features', 'link', 'backend', 'bin'), to: 'bin' },
                { from: path.resolve(__dirname, 'src', 'extensions', 'builtin'), to: 'extensions/builtin' },
                { from: path.resolve(__dirname, 'src', 'features', 'devices', 'builtin'), to: 'devices/builtin' }
            ],
        }),
    ],
    externals: {
        express: 'commonjs express',
        cors: 'commonjs cors',
        ws: 'commonjs ws',
        '@grpc/grpc-js': 'commonjs @grpc/grpc-js',
        '@grpc/proto-loader': 'commonjs @grpc/proto-loader',
    },
};
