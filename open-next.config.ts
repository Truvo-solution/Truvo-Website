import { defineCloudflareConfig } from '@opennextjs/cloudflare';

// No R2, queues or image bindings: this site does not require persistent ISR caching.
export default defineCloudflareConfig();
