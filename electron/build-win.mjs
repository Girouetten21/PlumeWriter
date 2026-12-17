import { execFileSync } from 'node:child_process';

const isPackOnly = process.argv.includes('--dir');
const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';

execFileSync(npxCmd, ['vite', 'build'], { stdio: 'inherit', shell: process.platform === 'win32' });

const builderArgs = isPackOnly
  ? ['electron-builder', '--win', '--dir', '--publish', 'never']
  : ['electron-builder', '--win', '--publish', 'never'];
execFileSync(npxCmd, builderArgs, { stdio: 'inherit', shell: process.platform === 'win32' });
