import * as path from 'path';
import { createRequire } from 'module';
import HtmlWebpackPlugin from 'html-webpack-plugin';
import MonacoWebpackPlugin from 'monaco-editor-webpack-plugin';

const require = createRequire(import.meta.url);
const __dirname = import.meta.dirname;
const MONACO_DIR = path.join(__dirname, 'node_modules', 'monaco-editor');

// Base config that applies to either development or production mode.
const config = {
    entry: './src/gui/index.tsx',
    node: {
        __dirname: 'node-module',
    },
    output: {
        // Compile the source files into a bundle.
        filename: 'bundle.js',
        path: path.resolve(__dirname, 'dist'),
        clean: true,
    },
    // Enable webpack-dev-server to get hot refresh of the app.
    devServer: {
        static: [
            './build',
            {
                directory: path.join(__dirname, 'src/media'),
                publicPath: '/media',
            },
            { directory: path.resolve(__dirname, 'public') },
        ],
        hot: true,
        historyApiFallback: true,
    },
    module: {
        rules: [
            {
                test: /\.ts$/,
                use: 'ts-loader',
                exclude: /node_modules/,
            },
            {
                // Load CSS files. They can be imported into JS files.
                test: /\.css$/i,
                use: ['style-loader', 'css-loader'],
                exclude: MONACO_DIR,
            },
            {
                // CSS for Monaco editor needs to be loaded separately.
                test: /\.css$/i,
                include: MONACO_DIR,
                use: ['style-loader', 'css-loader'],
            },
            {
                test: /\.[jt]sx$/,
                exclude: /node_modules/,
                use: {
                    loader: 'babel-loader',
                    options: {
                        presets: [
                            ['@babel/preset-env', { targets: 'defaults' }],
                            ['@babel/preset-react', { runtime: 'automatic' }],
                            '@babel/preset-typescript',
                        ],
                    },
                },
            },
            {
                test: /\.(png|svg|jpg|jpeg|gif)$/i,
                type: 'asset/resource',
                generator: {
                    filename: 'media/[name][ext]',
                },
            }
        ],
    },
    resolve: {
        extensions: ['.tsx', '.ts', '.js'],
    },
    plugins: [
        // Generate the HTML index page based on our template.
        // This will output the same index page with the bundle we
        // created above added in a script tag.
        new HtmlWebpackPlugin({
            template: 'src/gui/index.html',
        }),
        new MonacoWebpackPlugin({
            languages: ['cpp'],
            features: [],
        }),
    ],
};

export default (env, argv) => {
    if (argv.mode === 'development') {
        // Set the output path to the `build` directory
        // so we don't clobber production builds.
        config.output.path = path.resolve(__dirname, 'build');

        // Generate source maps for our code for easier debugging.
        // Not suitable for production builds. If you want source maps in
        // production, choose a different one from https://webpack.js.org/configuration/devtool
        config.devtool = 'eval-cheap-module-source-map';

        // Include the source maps for Blockly for easier debugging Blockly code.
        config.module.rules.push({
            test: /(blockly\/.*\.js)$/,
            use: [require.resolve('source-map-loader')],
            enforce: 'pre',
        });

        // Ignore spurious warnings from source-map-loader
        // It can't find source maps for some Closure modules and that is expected
        config.ignoreWarnings = [/Failed to parse source map/];
    }
    return config;
};
