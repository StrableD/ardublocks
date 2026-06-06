import path from 'path';
import CopyWebpackPlugin from 'copy-webpack-plugin';
import tsconfig from '../tsconfig.json' with { type: 'json' };

const rootDir = global.rootDir;
/**
 * Webpack configuration for copying static assets to the output directory.
 * This includes extensions, devices (excluding schema.json), proto files, and binary files.
 * The output path is determined by the "outDir" specified in tsconfig.json.
 */
export default {
    entry: {},
    output: {
        path: path.resolve(rootDir, tsconfig.compilerOptions.outDir),
        clean: false
    },
    plugins: [
        new CopyWebpackPlugin({
            patterns: [
                {
                    from: path.resolve(rootDir, 'src', 'extensions'),
                    to: 'extensions'
                },
                {
                    from: path.resolve(rootDir, 'src', 'devices'),
                    to: 'devices',
                    globOptions: { ignore: [path.resolve('**', 'schema.json')] }
                },
                { from: path.resolve(rootDir, 'proto'), to: 'proto' },
                { from: path.resolve(rootDir, 'bin'), to: 'bin' }
            ]
        })
    ]
};
