import path from 'path';
import webpack from 'webpack';
import tsconfig from '../tsconfig.json' with { type: 'json' };
import tsconfigBase from '../tsconfig.base.json' with { type: 'json' };

const rootDir = global.rootDir;

/**
 * Webpack configuration for bundling the backend server code. It specifies the entry point, output configuration, module rules for TypeScript files, and external dependencies that should not be bundled (like express, cors, ws, and gRPC libraries). The output file is named "backend-server.js" and is placed in the directory specified by "outDir" in tsconfig.json.
 */
export default {
    entry: path.resolve(rootDir, 'src', 'platform', 'backend', 'server-standalone.ts'),
    target: 'node',
    node: {
        __dirname: false
    },
    output: {
        filename: 'backend-server.js',
        path: path.resolve(rootDir, tsconfig.compilerOptions.outDir),
        clean: false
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
                            rootDir: path.resolve(rootDir, 'src')
                        }
                    }
                },
                exclude: [/node_modules/, /tests/]
            }
        ]
    },
    resolve: {
        extensions: ['.ts', '.js'],
        alias: Object.fromEntries(
            Object.entries(tsconfig.compilerOptions.paths || tsconfigBase.compilerOptions.paths || {}).map(([aliasKey, aliasPaths]) => {
                if (!Array.isArray(aliasPaths) || typeof aliasPaths[0] !== 'string') {
                    throw new Error(`Invalid tsconfig path mapping in backend for ${aliasKey}: ${JSON.stringify(aliasPaths)}`);
                }
                const key = aliasKey.replace('/*', '');
                const value = path.resolve(rootDir, aliasPaths[0].replace(/\/?\*/, ''));
                return [key, value];
            })
        )
    },
    plugins: [new webpack.IgnorePlugin({ resourceRegExp: /tests\// })],
    externals: {
        express: 'commonjs express',
        cors: 'commonjs cors',
        ws: 'commonjs ws',
        '@grpc/grpc-js': 'commonjs @grpc/grpc-js',
        '@grpc/proto-loader': 'commonjs @grpc/proto-loader'
    }
};
