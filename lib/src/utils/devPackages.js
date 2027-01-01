/**
 * Packages installed in the generated project. Majors are pinned because a new
 * one can break the generated configuration. They are written as `name@major`,
 * without `^`, since cmd.exe treats that character as an escape.
 *
 * - jest: v30.5 added @parcel/watcher, whose build script makes pnpm >= 11 fail
 *   the installation until the user approves or denies it.
 * - typescript: ts-node and ts-jest need the compiler API removed in v7.
 * - vite: peer dependency of vitest, which yarn v1 does not install by itself.
 */
module.exports = {
  common: [
    '@biomejs/biome@2',
    '@types/node@26',
    'dotenv@18',
    'nodemon@3',
    'ts-node@10',
    'tsconfig-paths@4',
    'typescript@6'
  ],
  jest: ['jest@30.4', 'ts-jest@29', '@types/jest@30'],
  vitest: ['vitest@5', 'vite@8']
}
