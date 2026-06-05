import * as path from 'path';
import HtmlWebpackPlugin from 'html-webpack-plugin';
import MonacoWebpackPlugin from 'monaco-editor-webpack-plugin';
import CopyWebpackPlugin from 'copy-webpack-plugin';
import webpack from 'webpack';
import tsconfig from '../tsconfig.json' with { type: 'json' };
import tsconfigBase from '../tsconfig.base.json' with { type: 'json' };

const rootDir = global.rootDir;
const MONACO_DIR = path.resolve(rootDir, 'node_modules', 'monaco-editor');

// DISCUSSION: Is this webpack configuration even necessary anymore? The current (new) frontend/gui setup uses svelte and vite, so can we remove this? Same for the gui_old folder
/**
 * Webpack configuration for the Electron renderer process. It defines the entry point for the renderer, sets the target to 'web', and configures how TypeScript, CSS, and image files are handled. The output is set to generate a "renderer.js" file in a "renderer" subdirectory of the output directory specified in tsconfig.json. It also sets up module resolution based on the paths defined in tsconfig and marks certain Node.js modules as false to prevent bundling them. The configuration includes plugins for ignoring test files, generating an HTML file, copying static assets, and integrating the Monaco editor. This setup ensures that the renderer process is properly bundled and can utilize React, TypeScript, and other assets effectively.
 */
export default {
    entry: path.resolve(rootDir, 'src', 'platform', 'frontend', 'gui', 'index.tsx'),
    target: 'web',
    node: {
        __dirname: false
    },
    output: {
        filename: 'renderer.js',
        path: path.resolve(rootDir, tsconfig.compilerOptions.outDir, 'renderer'),
        clean: false
    },
    devServer: {
        static: ['./dist', { directory: path.resolve(rootDir, 'public') }],
        hot: false,
        liveReload: false,
        historyApiFallback: true,
        port: 8080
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
                exclude: [/node_modules/, /tests/],
                include: path.resolve(rootDir, 'src')
            },
            {
                test: /\.css$/i,
                use: ['style-loader', 'css-loader'],
                exclude: MONACO_DIR
            },
            {
                test: /\.css$/i,
                include: MONACO_DIR,
                use: ['style-loader', 'css-loader']
            },
            {
                test: /\.[jt]sx$/,
                exclude: [/node_modules/, /tests/],
                include: path.resolve(rootDir, 'src', 'platform', 'frontend'),
                use: {
                    loader: 'babel-loader',
                    options: {
                        presets: [['@babel/preset-env', { targets: 'defaults' }], ['@babel/preset-react', { runtime: 'automatic' }], '@babel/preset-typescript']
                    }
                }
            },
            {
                test: /\.(png|svg|jpg|jpeg|gif)$/i,
                type: 'asset/resource',
                generator: {
                    filename: path.resolve('media', '[name][ext]')
                }
            }
        ]
    },
    resolve: {
        extensions: ['.tsx', '.ts', '.js', '.jsx'],
        alias: Object.fromEntries(
            Object.entries(tsconfig.compilerOptions.paths || tsconfigBase.compilerOptions.paths || {}).map(([aliasKey, aliasPaths]) => {
                if (!Array.isArray(aliasPaths) || typeof aliasPaths[0] !== 'string') {
                        throw new Error(`Invalid tsconfig path mapping in renderer for ${aliasKey}: ${JSON.stringify(aliasPaths)}`);
                }
                const key = aliasKey.replace('/*', '');
                const value = path.resolve(rootDir, aliasPaths[0].replace(/\/?\*/, ''));
                return [key, value];
            })
        ),
        fallback: {
            fs: false,
            path: false,
            os: false,
            stream: false,
            crypto: false
        }
    },
    plugins: [
        new webpack.IgnorePlugin({ resourceRegExp: /tests\// }),
        new HtmlWebpackPlugin({
            template: path.resolve('src', 'platform', 'frontend', 'gui', 'index.html')
        }),
        new CopyWebpackPlugin({
            patterns: [
                { from: path.resolve(rootDir, 'src', 'media'), to: 'media' },
                { from: path.resolve(rootDir, 'node_modules', 'blockly', 'media'), to: 'media' },
                { from: path.resolve(rootDir, 'node_modules', 'blockly', 'blockly_compressed.js'), to: 'vendor/blockly/blockly_compressed.js' }
            ]
        }),
        new MonacoWebpackPlugin({
            languages: ['cpp'],
            features: []
        })
    ]
};
