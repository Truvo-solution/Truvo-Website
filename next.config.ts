import './src/shared/config/env';
import path from 'node:path';
import type { NextConfig } from 'next';
import { getMonitoringConfig } from './src/shared/config/monitoring';

const nextConfig: NextConfig = {
  devIndicators: false,
  productionBrowserSourceMaps: !!getMonitoringConfig(),
  images: {
    unoptimized: true,
  },
  turbopack: {
    root: path.resolve(import.meta.dirname),
  },
};

export default nextConfig;
