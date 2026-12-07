import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {fileURLToPath} from 'node:url';
const api=process.env.FLOW_API_ORIGIN||'auto';
if(api!=='auto'&&!/^https:\/\/[^/]+\/functions\/v1\/ruhub-flow\/?$/.test(api))throw Error('FLOW_API_ORIGIN must be the RUHUB Flow Edge Function URL');
export default defineConfig({
 root:fileURLToPath(new URL('./',import.meta.url)),
 base:process.env.FLOW_PAGES_BASE_PATH||'/ruhub-flow/',
 publicDir:fileURLToPath(new URL('../../public',import.meta.url)),
 plugins:[react()],
 define:{'import.meta.env.VITE_FLOW_API_ORIGIN':JSON.stringify(api),'import.meta.env.VITE_FLOW_SYNC_MS':'5000','import.meta.env.VITE_FLOW_HEARTBEAT_MS':'10000'},
 build:{outDir:fileURLToPath(new URL('../../outputs/github-pages',import.meta.url)),emptyOutDir:true},
 css:{postcss:fileURLToPath(new URL('../../',import.meta.url))}
});
