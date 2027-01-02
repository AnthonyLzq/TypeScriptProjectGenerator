const { dependencies } = require('../../template/package.json')

/**
 * Node.js major used by the generated projects in Docker and in the workflows.
 * It is the one of their types, and it does not depend on the version that runs
 * tpg. To change it, update @types/node in lib/template to another LTS.
 */
module.exports = dependencies['@types/node'].match(/\d+/)[0]
