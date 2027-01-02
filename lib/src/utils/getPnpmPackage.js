const { promisify } = require('node:util')
const exec = promisify(require('node:child_process').exec)

/**
 * CI and Docker must install the pnpm major that writes the lockfile: another
 * one may reject it. It is asked from the project, once its package.json exists,
 * because pnpm may refuse to run, or switch its version, based on the closest
 * package.json.
 *
 * @param {String} projectName
 * @returns {Promise<String>} `pnpm@major`, or `pnpm` if pnpm is not available
 */
module.exports = async projectName => {
  try {
    const { stdout } = await exec('pnpm --version', { cwd: `./${projectName}` })
    const version = stdout.match(/^(\d+)\.\d+\.\d+/m)

    return version ? `pnpm@${version[1]}` : 'pnpm'
  } catch {
    return 'pnpm'
  }
}
