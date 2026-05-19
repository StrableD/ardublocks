import path from 'path';
import CopyWebpackPlugin from 'copy-webpack-plugin';
import tsconfig from '../tsconfig.json' with { type: 'json' };
import webpack from 'webpack';

const rootDir = global.rootDir;

export default {
    entry: path.resolve(rootDir, 'src', 'platform', 'backend', 'main.ts'),
    target: 'electron-main',
    node: {
        __dirname: false,
    },
    output: {
        filename: 'main.js',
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
        alias: Object.fromEntries(Object.entries(tsconfig.compilerOptions.paths).map(
            ([aliasKey, aliasPaths]) => {
                if (!Array.isArray(aliasPaths) || typeof aliasPaths[0] !== "string") {
                    throw new Error(`Invalid tsconfig path mapping in main for ${aliasKey}: ${JSON.stringify(aliasPaths)}`);
                }
                const key = aliasKey.replace('/*', '');
                const value = path.resolve(rootDir, aliasPaths[0].replace(/\/?\*/, ''));
                return [key, value];
            }
        )),
    },
    externals: {
        electron: 'commonjs electron',
    },
    plugins: [
        new webpack.IgnorePlugin({ resourceRegExp: /tests\// }),
        new CopyWebpackPlugin({
            patterns: [
                { from: path.resolve(rootDir, 'src', 'features', 'arduino-cli', 'backend', 'proto'), to: 'proto' },
                { from: path.resolve(rootDir, 'src', 'features', 'arduino-cli', 'backend', 'bin'), to: 'bin' },
                { from: path.resolve(rootDir, 'src', 'devices'), to: 'devices', globOptions: {ignore: [path.resolve('**', 'schema.json')]} }
            ],
        }),
    ],
};
