import path from 'path';
import tsconfig from '../tsconfig.json' with { type: 'json' };
import webpack from 'webpack';

const rootDir = global.rootDir;

function extensionEntry(relativePath) {
    return path.resolve(rootDir, 'src', 'extensions', ...relativePath);
}

export default {
    entry: {
        'extensions/builtin/events/index': extensionEntry(['builtin', 'events', 'index.ts']),
        'extensions/builtin/lists/index': extensionEntry(['builtin', 'lists', 'index.ts']),
        'extensions/builtin/logic/index': extensionEntry(['builtin', 'logic', 'index.ts']),
        'extensions/builtin/loops/index': extensionEntry(['builtin', 'loops', 'index.ts']),
        'extensions/builtin/math/index': extensionEntry(['builtin', 'math', 'index.ts']),
        'extensions/builtin/procedures/index': extensionEntry(['builtin', 'procedures', 'index.ts']),
        'extensions/builtin/text/index': extensionEntry(['builtin', 'text', 'index.ts']),
        'extensions/builtin/variables/index': extensionEntry(['builtin', 'variables', 'index.ts']),
        'extensions/first-party/io/index': extensionEntry(['first-party', 'io', 'index.ts']),
        'extensions/first-party/time/index': extensionEntry(['first-party', 'time', 'index.ts'])
    },
    target: 'web',
    node: {
        __dirname: false
    },
    output: {
        filename: '[name].js',
        path: path.resolve(rootDir, tsconfig.compilerOptions.outDir, 'extensions'),
        clean: false,
        // Output as ES module for proper dynamic import() support
        // Each extension exports its module as the default export
        library: {
            type: 'module'
        }
    },
    experiments: {
        outputModule: true
    },
    optimization: {
        splitChunks: false,
        runtimeChunk: false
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
                include: path.resolve(rootDir, 'src')
            }
        ]
    },
    resolve: {
        extensions: ['.tsx', '.ts', '.js', '.jsx'],
        alias: Object.fromEntries(Object.entries(tsconfig.compilerOptions.paths).map(
            ([aliasKey, aliasPaths]) => {
                if (!Array.isArray(aliasPaths) || typeof aliasPaths[0] !== 'string') {
                    throw new Error(`Invalid tsconfig path mapping in extension bundles for ${aliasKey}: ${JSON.stringify(aliasPaths)}`);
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
            crypto: false
        }
    }
};