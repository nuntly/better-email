// Typechecks the "Configure Better Auth" snippet of the README against the installed better-auth.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readme = readFileSync(join(root, '../../README.md'), 'utf8');

const section = readme.split('### 4. Configure Better Auth')[1];
const snippet = section?.match(/```typescript\n([\s\S]*?)```/)?.[1];
if (!snippet) {
  console.error('README snippet not found under "### 4. Configure Better Auth"');
  process.exit(1);
}

// TypeScript does not flag an unknown key nested in betterAuth({...}), so assert the nested option keys exist.
const keyChecks = `
import type { BetterAuthOptions } from 'better-auth';
type UserOptions = NonNullable<BetterAuthOptions['user']>;
type NoUnknownKeys<K extends never> = K;
type ChangeEmailKeys = NoUnknownKeys<Exclude<keyof typeof auth.options.user.changeEmail, keyof NonNullable<UserOptions['changeEmail']>>>;
type DeleteUserKeys = NoUnknownKeys<Exclude<keyof typeof auth.options.user.deleteUser, keyof NonNullable<UserOptions['deleteUser']>>>;
`;

const outDir = join(root, 'readme-check');
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'auth.ts'), snippet + keyChecks);

const version = JSON.parse(readFileSync(join(root, 'node_modules/better-auth/package.json'), 'utf8')).version;
console.log(`Typechecking the README snippet against better-auth ${version}`);
try {
  execFileSync(join(root, 'node_modules/.bin/tsc'), ['--project', 'tsconfig.readme.json'], { cwd: root, stdio: 'inherit' });
} catch {
  process.exit(1);
}
