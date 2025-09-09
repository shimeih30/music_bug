import path from 'path';
import { Configuration } from 'webpack';
import { TsconfigPathsPlugin } from 'tsconfig-paths-webpack-plugin';
import nodeExternals from 'webpack-node-externals';

const mainConfig: Configuration = {
  entry: './src/index.ts', // main process entry
  target: 'electron-main',
  externals: [
    nodeExternals(), // keep all node_modules external
    'sqlite3',
    'music-metadata',
    'electron-store',
    'recursive-readdir',
  ],
  resolve: {
    extensions: ['.ts', '.js'],
    plugins: [new TsconfigPathsPlugin()],
  },
  module: {
    rules: [
      {
        test: /\.ts$/,
        include: path.resolve(__dirname, 'src'),
        use: [{ loader: 'ts-loader' }],
      },
    ],
  },
  output: {
    path: path.resolve(__dirname, '.webpack/main'),
    filename: 'index.js',
  },
  node: {
    __dirname: false,
    __filename: false,
  },
};

export { mainConfig };
