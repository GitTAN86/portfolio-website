// npm run release : builds the site and copies it into ../out/, which cPanel publishes. Files of the old site in out/ are left alone.
import { cpSync } from 'node:fs';
import { execSync } from 'node:child_process';

execSync('npx vite build', { stdio: 'inherit' });
cpSync('dist', '../out', { recursive: true, filter: (f) => !f.endsWith('.DS_Store') });
console.log('Copied into out/. Commit out/ with your change.');
