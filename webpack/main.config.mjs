import path from 'path';
import tsconfig from '../tsconfig.json' with { type: 'json' };
import tsconfigBase from '../tsconfig.base.json' with { type: 'json' };
import webpack from 'webpack';

const rootDir = global.rootDir;

/**
 * Webpack configuration for the Electron application. It defines the entry point for the main process, sets the target to 'electron-main', and configures how TypeScript files are handled. The output is set to generate a "main.js" file in the directory specified by "outDir" in tsconfig.json. It also sets up module resolution based on the paths defined in tsconfig and marks 'electron' as an external dependency to avoid bundling it. Additionally, it ignores any modules in the "tests" directory during bundling.
 */
export default {
    entry: path.resolve(rootDir, 'src', 'platform', 'backend', 'main.ts'),
    target: 'electron-main',
    node: {
        __dirname: false
    },
    output: {
        filename: 'main.js',
        path: path.resolve(rootDir, tsconfig.compilerOptions.outDir || tsconfigBase.compilerOptions.outDir),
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
    externals: {
        electron: 'commonjs electron'
    },
    plugins: [new webpack.IgnorePlugin({ resourceRegExp: /tests\// })]
};
