import path from 'node:path';
import tsconfig from './tsconfig.json' with { type: 'json' };

const rootDir = path.resolve(tsconfig.compilerOptions.rootDir);

/**
 * Webpack configuration for the Electron preload script. It specifies the entry point for the preload script, sets the target to 'electron-preload', and configures how TypeScript files are handled. The output is set to generate a "preload.js" file in the directory specified by "outDir" in tsconfig.json. It also marks 'electron' as an external dependency to avoid bundling it. This configuration ensures that the preload script is properly bundled and can be used in the Electron application to expose APIs to the renderer process while maintaining security best practices.
 */
export default {
    entry: 'preload.ts',
    target: 'electron-preload',
    node: {
        __dirname: false
    },
    output: {
        filename: 'preload.js',
        path: tsconfig.compilerOptions.outDir,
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
    }
};
