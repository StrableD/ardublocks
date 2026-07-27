import path from 'node:path';
import webpack from 'webpack';
import tsconfigBase from '../../tsconfig.base.json' with { type: 'json' };
import tsconfig from './tsconfig.json' with { type: 'json' };

const mergedTsconfig = {
    ...tsconfigBase,
    ...tsconfig
};

const rootDir = path.resolve(mergedTsconfig.compilerOptions.rootDir);

/**
 * Webpack configuration for the Electron application. It defines the entry point for the main process, sets the target to 'electron-main', and configures how TypeScript files are handled. The output is set to generate a "main.js" file in the directory specified by "outDir" in tsconfig.json. It also sets up module resolution based on the paths defined in tsconfig and marks 'electron' as an external dependency to avoid bundling it. Additionally, it ignores any modules in the "tests" directory during bundling.
 */
export default {
    entry: 'main.ts',
    target: 'electron-main',
    node: {
        __dirname: false
    },
    output: {
        filename: 'main.js',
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
    externals: {
        electron: 'commonjs electron'
    },
    plugins: [new webpack.IgnorePlugin({ resourceRegExp: /tests\// })]
};
