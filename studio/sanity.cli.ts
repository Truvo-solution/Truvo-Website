import { defineCliConfig } from 'sanity/cli';

export default defineCliConfig({
  api: {
    projectId: '8n5v3xkx',
    dataset: 'production',
  },
  deployment: {
    autoUpdates: true,
  },
});
