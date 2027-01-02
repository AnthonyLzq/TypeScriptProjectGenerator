const getOverrides = require('../utils/getOverrides')
const getPnpmPackage = require('../utils/getPnpmPackage')
const writeFile = require('../utils/writeFile')

/**
 * Since v11, pnpm fails the installation unless every package with an install
 * script is allowed or denied in this file. Older versions do not need it, and
 * some of them reject it without a list of packages.
 *
 * @param {String} projectName
 * @param {'yarn add'|'npm i'|'pnpm i'} manager
 * @param {'jest'|'vitest'} testFramework
 * @returns {Promise<void>}
 */
module.exports = async (projectName, manager, testFramework) => {
  if (!manager.startsWith('pnpm')) return

  const [, major] = (await getPnpmPackage(projectName)).split('@')

  if (major < 11) return

  const overrides = Object.entries(
    (await getOverrides(projectName, manager, testFramework)).pnpmWorkspace
  ).map(([name, version]) => `  '${name}': ${version}\n`)

  await writeFile(
    `${projectName}/pnpm-workspace.yaml`,
    `# Packages allowed (true) or denied (false) to run their install scripts
allowBuilds:
  '@parcel/watcher': false
  esbuild: true
${
  overrides.length === 0
    ? ''
    : `
# Fixed versions of vulnerable packages that Jest requires
overrides:
${overrides.join('')}`
}`
  )
}
