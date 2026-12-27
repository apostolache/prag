// @ts-check
import { defineConfig } from 'astro/config';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkPassword } from './password-gate.js';

export default defineConfig({
  vite: {
    plugins: [{
      name: 'local-password-protection',
      apply: 'serve',
      configureServer(server) {
        const envFile = fileURLToPath(new URL('.env', import.meta.url));
        if (existsSync(envFile)) process.loadEnvFile(envFile);

        const password = process.env.LOCAL_SITE_PASSWORD;
        if (!password) {
          throw new Error('Set LOCAL_SITE_PASSWORD in .env before starting the local development server.');
        }

        server.middlewares.use((request, response, next) => {
          const result = checkPassword(request.headers.authorization, password);
          if (!result) {
            next();
            return;
          }

          response.writeHead(result.status, result.headers);
          response.end(result.body);
        });
      }
    }]
  }
});
