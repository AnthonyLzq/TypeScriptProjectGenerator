const { promisify } = require('node:util')
const exec = promisify(require('node:child_process').exec)
const devPackages = require('../utils/devPackages')
const writeFile = require('../utils/writeFile')

/**
 * Adds yarn to the project. The yarn of the user, the CI or Docker runs the one
 * that it finds there, even if it is yarn 1.22.
 *
 * @param {String} projectName
 * @param {'yarn add'|'npm i'|'pnpm i'} manager
 * @returns {Promise<void>}
 */
module.exports = async (projectName, manager) => {
  if (!manager.startsWith('yarn')) return

  await Promise.all([
    // By default yarn does not create node_modules, and tsc does not work
    writeFile(`${projectName}/.yarnrc.yml`, 'nodeLinker: node-modules\n'),
    // Without it, yarn looks for the project in the parent folders
    writeFile(`${projectName}/yarn.lock`, '')
  ])
  await exec(`npx --yes ${devPackages.yarn} set version self --yarn-path`, {
    cwd: `./${projectName}`,
    // A parent folder may set another version
    env: { ...process.env, YARN_IGNORE_PATH: '1' }
  })
}
