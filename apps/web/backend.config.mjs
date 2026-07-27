import path from 'node:path';
import webpack from 'webpack';
import tsconfigBase from '../../tsconfig.base.json' with { type: 'json' };
import assetsConfig from '../../webpack/assets.config.mjs';
import tsconfig from './tsconfig.json' with { type: 'json' };

const mergedTsconfig = {
    ...tsconfigBase,
    ...tsconfig
};

const rootDir = path.resolve(mergedTsconfig.compilerOptions.rootDir);

/**
 * Webpack configuration for bundling the backend server code. It specifies the entry point, output configuration, module rules for TypeScript files, and external dependencies that should not be bundled (like express, cors, ws, and gRPC libraries). The output file is named "backend-server.js" and is placed in the directory specified by "outDir" in tsconfig.json.
 */
export default [
    {
        entry: 'server-standalone.ts',
        target: 'node',
        node: {
            __dirname: false
        },
        output: {
            filename: 'backend-server.js',
            path: mergedTsconfig.compilerOptions.outDir,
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
                                rootDir: rootDir
                            }
                        }
                    },
                    exclude: [/node_modules/, /tests/, /proto/, /bin/, /extensions/, /devices/]
                }
            ]
        },
        resolve: {
            extensions: ['.ts', '.js']
        },
        plugins: [new webpack.IgnorePlugin({ resourceRegExp: /tests\// })],
        externals: {
            express: 'commonjs express',
            cors: 'commonjs cors',
            ws: 'commonjs ws',
            '@grpc/grpc-js': 'commonjs @grpc/grpc-js',
            '@grpc/proto-loader': 'commonjs @grpc/proto-loader'
        }
    },
    assetsConfig(path.resolve(rootDir, mergedTsconfig.compilerOptions.outDir))
];
