const devPackages = require('../utils/devPackages')
const getPnpmPackage = require('../utils/getPnpmPackage')
const nodeVersion = require('../utils/nodeVersion')
const writeFile = require('../utils/writeFile')

/**
 * @param {String} projectName
 * @param {'yarn add'|'npm i'|'pnpm i'} manager
 * @returns {Promise<void>}
 */
module.exports = async (projectName, manager) => {
  const managerName = manager.split(' ')[0]

  // The images do not ship pnpm, nor yarn since node:26
  const setupManager =
    managerName === 'pnpm'
      ? `\nRUN npm install -g ${await getPnpmPackage(projectName)}\n`
      : managerName === 'yarn'
        ? `\nRUN npm install -g ${devPackages.yarn}\n`
        : ''

  const data = {
    docker: {
      content: `FROM node:${nodeVersion}-alpine
${setupManager}
WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ${managerName === 'yarn' ? 'yarn.lock .yarnrc.yml' : managerName === 'pnpm' ? 'pnpm-*.yaml' : 'package-lock.json'} ./${managerName === 'yarn' ? '\nCOPY .yarn/releases ./.yarn/releases' : ''}
RUN ${managerName === 'yarn' ? 'yarn install --immutable' : managerName === 'npm' ? 'npm ci' : 'pnpm install --frozen-lockfile'}

# Copy source and build
COPY . .
RUN ${managerName === 'yarn' ? 'yarn build' : managerName === 'npm' ? 'npm run build' : 'pnpm build'}

EXPOSE 3000
CMD ["node", "dist/index.js"]`,
      file: 'Dockerfile'
    },
    dockerignore: {
      content: `# Git files
.git
.gitignore
.github

# Dependencies
node_modules
.yarn/cache
.yarn/unplugged
.yarn/install-state.gz

# Build artifacts
dist
coverage

# Configuration files (development)
biome.json
.biomeignore
jest.config.js
vitest.config.mts
.env.example

# Documentation
*.md
LICENSE
CHANGELOG.md

# Logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*

# Runtime data
pids
*.pid
*.seed
*.pid.lock

# Optional npm cache directory
.npm

# Optional eslint cache
.eslintcache

# IDE
.vscode
.idea

# OS
.DS_Store
Thumbs.db

# Test files
test/
*.test.ts
*.test.js
*.spec.ts
*.spec.js`,
      file: '.dockerignore'
    }
  }

  await Promise.all([
    writeFile(`${projectName}/${data.docker.file}`, data.docker.content),
    writeFile(
      `${projectName}/${data.dockerignore.file}`,
      data.dockerignore.content
    )
  ])
}
