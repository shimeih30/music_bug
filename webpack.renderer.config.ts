import path from 'path';
import { Configuration } from 'webpack';
import { TsconfigPathsPlugin } from 'tsconfig-paths-webpack-plugin';

const rendererConfig: Configuration = {
  entry: './src/renderer.ts', // your renderer entry file
  target: 'web', // renderer runs in a browser context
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
      {
        test: /\.css$/i,
        use: ['style-loader', 'css-loader'], // support CSS imports
      },
      {
        test: /\.(png|jpg|jpeg|gif|svg)$/i,
        type: 'asset/resource', // support image imports
      },
      {
        test: /\.html$/,
        use: [{ loader: 'html-loader' }], // allow HTML imports
      },
    ],
  },
  output: {
    path: path.resolve(__dirname, '.webpack/renderer'),
    filename: 'renderer.js',
  },
};

export { rendererConfig };
