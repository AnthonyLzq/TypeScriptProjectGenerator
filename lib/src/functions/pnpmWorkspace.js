const getPnpmPackage = require('../utils/getPnpmPackage')
const writeFile = require('../utils/writeFile')

/**
 * Since v11, pnpm fails the installation unless every package with an install
 * script is allowed or denied in this file. Older versions do not need it, and
 * some of them reject it without a list of packages.
 *
 * @param {String} projectName
 * @param {'yarn add'|'npm i'|'pnpm i'} manager
 * @returns {Promise<void>}
 */
module.exports = async (projectName, manager) => {
  if (!manager.startsWith('pnpm')) return

  const [, major] = (await getPnpmPackage(projectName)).split('@')

  if (major < 11) return

  await writeFile(
    `${projectName}/pnpm-workspace.yaml`,
    `# Packages allowed (true) or denied (false) to run their install scripts
allowBuilds:
  '@parcel/watcher': false
  esbuild: true
`
  )
}
