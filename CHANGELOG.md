# Changelog

All notable changes to this project will be documented in this file. See [commit-and-tag-version](https://github.com/absolute-version/commit-and-tag-version) for commit guidelines.

## [8.0.0](https://github.com/AnthonyLzq/TypeScriptProjectGenerator/compare/v7.0.0...v8.0.0) (2027-01-02)

### ⚠ BREAKING CHANGES

* Node.js 18, 20, 22, 23 and 25 are no longer supported.
* tpg requires Node.js 24.11+ or 26+. Generated projects target
  ES2023 and use Node.js 26 in Docker and in the workflows, instead of the
  version that runs tpg. Jest does not check types anymore, the typecheck script
  does.
* use yarn 4 instead of yarn 1 in the generated projects

### Features

* generate projects with TypeScript 7 and Node.js 26 ([f4bafa9](https://github.com/AnthonyLzq/TypeScriptProjectGenerator/commit/f4bafa9dbb058fadac68108bb20229b15a5d05bc))
* support only maintained Node.js LTS versions ([56f95e8](https://github.com/AnthonyLzq/TypeScriptProjectGenerator/commit/56f95e83e8fcd83b911d392b540b3afef0f35378))
* use yarn 4 instead of yarn 1 in the generated projects ([c13800e](https://github.com/AnthonyLzq/TypeScriptProjectGenerator/commit/c13800e2b5553533152323a885505d3ab4668983))

### Bug Fixes

* generate Jest projects without known vulnerabilities ([eb4ad8b](https://github.com/AnthonyLzq/TypeScriptProjectGenerator/commit/eb4ad8be9dadf7089a1cfd2f6fd8d0dd486c8ec0))
* generate projects on Windows ([00a0e25](https://github.com/AnthonyLzq/TypeScriptProjectGenerator/commit/00a0e25de0b9930e2d1d3518bfa220b960d099fd)), closes [#35](https://github.com/AnthonyLzq/TypeScriptProjectGenerator/issues/35)
* generate projects that install, build and lint cleanly ([b39fe0e](https://github.com/AnthonyLzq/TypeScriptProjectGenerator/commit/b39fe0e9e7dc7efb3fa11683837119bc2f9be691))
* make the generated GitHub workflows run ([dad9deb](https://github.com/AnthonyLzq/TypeScriptProjectGenerator/commit/dad9deb4736f944fc6ac0e96cbebd0bea5f7b268))
* remove leftover markup from the generated license ([a2cda2a](https://github.com/AnthonyLzq/TypeScriptProjectGenerator/commit/a2cda2ac4296d7bff9f0896fa15a02d9ea8cfd08))
* run the dev command on Windows with pnpm and yarn ([6c4ce75](https://github.com/AnthonyLzq/TypeScriptProjectGenerator/commit/6c4ce752307c25d9607b70ddf74f0372eff67859))

## [7.0.0](https://github.com/AnthonyLzq/typescript-project-generator/compare/v6.1.0...v7.0.0) (2025-07-28)


### Features

* allowing user to choose between jest and vitest ([f5cd9b4](https://github.com/AnthonyLzq/typescript-project-generator/commit/f5cd9b42849d6138969605cd36c409257c009e06))
* automated lint with biome ([2cd3d27](https://github.com/AnthonyLzq/typescript-project-generator/commit/2cd3d27b51f2737165da6f3f82c5d7666dc26034))
* ensure node major version is 18 or more ([29fb076](https://github.com/AnthonyLzq/typescript-project-generator/commit/29fb0769bca0bcef5ab6159c93f058349f9d05f8))
* improved project name management ([7730e96](https://github.com/AnthonyLzq/typescript-project-generator/commit/7730e9695ae85b82e46182304c4e9e1321087252))
* latest minimal updates ([258a1f4](https://github.com/AnthonyLzq/typescript-project-generator/commit/258a1f457403bf121ef2a171f3e34c6638705fab))
* migrated from eslint to biome ([c0e6217](https://github.com/AnthonyLzq/typescript-project-generator/commit/c0e62177ac2a35ebc466612a9c8aa239b94a262d))
* migrated generated linter tool, from eslint to biome ([4c64529](https://github.com/AnthonyLzq/typescript-project-generator/commit/4c645297afd0ed47c55a705959ed0e0f9993bf7a))
* migrated local testing from jest to vitest ([f4281b1](https://github.com/AnthonyLzq/typescript-project-generator/commit/f4281b19320bce02283e3e9e56bcef92bfe0abea))
* replaced eslint with biome ([56b14e8](https://github.com/AnthonyLzq/typescript-project-generator/commit/56b14e8f89a859cdeeae2948e88238ba713675f7))
* udpated test config ([18aa1ad](https://github.com/AnthonyLzq/typescript-project-generator/commit/18aa1ada358c3116ca32e70f25a63b74820ae202))
* updated docker config ([b502fa7](https://github.com/AnthonyLzq/typescript-project-generator/commit/b502fa7f6bd78f2ae261f06edc957aa45cb79b74))
* updated README.md ([fb7727d](https://github.com/AnthonyLzq/typescript-project-generator/commit/fb7727d613bc8294a1ae77f345ca1fa0327386b5))
* updated tsconfig ([c8ee11e](https://github.com/AnthonyLzq/typescript-project-generator/commit/c8ee11e3b6bfd3a702c14f83bcb23d8cd749e6c4))


### Bug Fixes

* correct lint action ([d44e9f7](https://github.com/AnthonyLzq/typescript-project-generator/commit/d44e9f733796d367d0fd99a303400af396d60781))
* minimal fixes on test action ([6dc6b9f](https://github.com/AnthonyLzq/typescript-project-generator/commit/6dc6b9f2fb09ebf03ab15bf500194f71783c0fc0))
* missing readme updates ([eee12e5](https://github.com/AnthonyLzq/typescript-project-generator/commit/eee12e5710125e650b1ae3ef53a2a1b9e90abcf0))
* readme.md ([c13c095](https://github.com/AnthonyLzq/typescript-project-generator/commit/c13c095b94c2499a1d6d3edd22439a4eb0493346))

## [6.1.0](https://github.com/AnthonyLzq/typescript-project-generator/compare/v6.0.0...v6.1.0) (2024-08-11)


### Features

* updated packages and tests ([fbe26df](https://github.com/AnthonyLzq/typescript-project-generator/commit/fbe26df3374f6b7b615ac729afba5fafb8dfd6f1))

## [6.0.0](https://github.com/AnthonyLzq/typescript-project-generator/compare/v5.1.0...v6.0.0) (2023-07-20)


### Features

* added auto publish step in the workflow ([62b0fbb](https://github.com/AnthonyLzq/typescript-project-generator/commit/62b0fbb1a9a131e2d53901b433b2184fe5389f93))
* improved workflows ([24c3d8e](https://github.com/AnthonyLzq/typescript-project-generator/commit/24c3d8ec09939214a9f21c6795c456a2d59db841))
* replacing lint and test workflows with publish ([f3a8bad](https://github.com/AnthonyLzq/typescript-project-generator/commit/f3a8bad37d81f13691be6e1b246d3a1a42809a37))
* successfully removed webpack ([1b1ff9e](https://github.com/AnthonyLzq/typescript-project-generator/commit/1b1ff9e9bf34b0d93772f8a17cdd3f49fe2211d5))
* updated packages and increased timeout in tests ([fc2e381](https://github.com/AnthonyLzq/typescript-project-generator/commit/fc2e381b1a5648416a92e086cbb9b1b25ee9c2db))


### Bug Fixes

* Dockerfile for pnpm ([aebf834](https://github.com/AnthonyLzq/typescript-project-generator/commit/aebf8340e81c8d90155ffbf1325f24ab3cf7111f))

## [5.1.0](https://github.com/AnthonyLzq/typescript-project-generator/compare/v5.0.0...v5.1.0) (2023-02-15)


### Features

* implemented logos ([d993033](https://github.com/AnthonyLzq/typescript-project-generator/commit/d993033d7bb09815fc3cb85d62ea951859b3ff1f))
* recovered example ([7d3b28a](https://github.com/AnthonyLzq/typescript-project-generator/commit/7d3b28a76d00bcf4bdfd04e365e3967c77786583))
* updated packages ([8420f25](https://github.com/AnthonyLzq/typescript-project-generator/commit/8420f25a08d90654e1fd2b2aae4b3d130b7acd08))

## [5.0.0](https://github.com/AnthonyLzq/typescript-project-generator/compare/v4.2.0...v5.0.0) (2022-12-27)


### Features

* implemented test gha ([ce83e24](https://github.com/AnthonyLzq/typescript-project-generator/commit/ce83e24c6f5355ac026acef5761dd76c60349e7e))
* removed heroku support, improved jest and unit testing config and added support for pnpm ([9d14a0d](https://github.com/AnthonyLzq/typescript-project-generator/commit/9d14a0d0b97362436be610b3052f4b1ee1b23a19))
* replaced readline-sync with prompts and implemented unit tests ([e779ab4](https://github.com/AnthonyLzq/typescript-project-generator/commit/e779ab411f81e0f502d58820ea351d93d6a4166d))
* updated docs ([b72f5f4](https://github.com/AnthonyLzq/typescript-project-generator/commit/b72f5f4e90310607e21394ef2d225e3efd9f9dca))
* updated example ([ab2e6bb](https://github.com/AnthonyLzq/typescript-project-generator/commit/ab2e6bb88e17b443a46b1f3d4c32475ef9fe3e34))


### Bug Fixes

* test gha ([79e8df6](https://github.com/AnthonyLzq/typescript-project-generator/commit/79e8df6cade91b6a0352cab00b5521bd1390c701))

## [4.2.0](https://github.com/AnthonyLzq/typescript-project-generator/compare/v4.1.1...v4.2.0) (2022-08-02)


### Features

* improved dockerfile and tests ([b9f3f72](https://github.com/AnthonyLzq/typescript-project-generator/commit/b9f3f7213889f7c1bc9a01a9ebdb76f64cd75e1d))


### Bug Fixes

* package.json ([edd8ff6](https://github.com/AnthonyLzq/typescript-project-generator/commit/edd8ff60ffa85a9171bbc5665db6031cd466e20a))

### [4.1.1](https://github.com/AnthonyLzq/typescript-project-generator/compare/v4.1.0...v4.1.1) (2022-07-11)


### Features

* implemented badges ([2a19379](https://github.com/AnthonyLzq/typescript-project-generator/commit/2a193790b6aaac5e52b3442c9afd6b21fdade2dd))


### Bug Fixes

* question for ghas ([de576d4](https://github.com/AnthonyLzq/typescript-project-generator/commit/de576d420a21aa312c6819c264e1cd3065dbf494))

## [4.1.0](https://github.com/AnthonyLzq/typescript-project-generator/compare/v3.2.0...v4.1.0) (2022-07-11)


### Features

* adding new eslint rule ([f23c7ae](https://github.com/AnthonyLzq/typescript-project-generator/commit/f23c7ae6edd39a093d004ff7e936e19cdd08d2b3))
* implemented .eslintignore ([1028cfd](https://github.com/AnthonyLzq/typescript-project-generator/commit/1028cfd56f92b0d289c05e0f555b48873a34850a))
* implemented files field in package.json ([71c0fc1](https://github.com/AnthonyLzq/typescript-project-generator/commit/71c0fc1b63f8897dcd5a9ab0876c15dba2c7f647))
* implemented gha for linting ([4577b53](https://github.com/AnthonyLzq/typescript-project-generator/commit/4577b536128cd794fcbd146460d50aac57f0b3e4))
* implemented linting gha ([47678f6](https://github.com/AnthonyLzq/typescript-project-generator/commit/47678f675d62c381187639473a1cdc96ebb850ad))
* improved versioning ([50fabd5](https://github.com/AnthonyLzq/typescript-project-generator/commit/50fabd559a73e0cc47e4599ade3d79e5ef37b00e))
* iplemented tests and a github action for them ([84c7bad](https://github.com/AnthonyLzq/typescript-project-generator/commit/84c7badb8b873d128b63d000fcebd15b52073aca))
* minor project improvements ([e76f9bd](https://github.com/AnthonyLzq/typescript-project-generator/commit/e76f9bd76a8859b9da62acd1bad3e8e1db763088))
* modifying the way of how src/index.ts is created ([e673114](https://github.com/AnthonyLzq/typescript-project-generator/commit/e6731147167adfd3c6673288c4b731412374300e))
* updated docs ([a7f8d2f](https://github.com/AnthonyLzq/typescript-project-generator/commit/a7f8d2fe11965713212a85aba422c1d0f796f59f))
* updated docs ([f908b24](https://github.com/AnthonyLzq/typescript-project-generator/commit/f908b24f55dff804da417bd902415d9c76c09e55))
* updated packages ([4e93d74](https://github.com/AnthonyLzq/typescript-project-generator/commit/4e93d74ba3d0b7b0b53ef910a8f1fd752f5f66c3))


### Bug Fixes

* package.json format ([71f9a46](https://github.com/AnthonyLzq/typescript-project-generator/commit/71f9a468078bdb26006a95b7f99c57f319012b7c))

## [4.0.0](https://github.com/AnthonyLzq/typescript-project-generator/compare/v3.2.0...v4.0.0) (2022-07-10)

### Features

* implemented files field in package.json ([71c0fc1](https://github.com/AnthonyLzq/typescript-project-generator/commit/71c0fc1b63f8897dcd5a9ab0876c15dba2c7f647))
* updated docs ([f908b24](https://github.com/AnthonyLzq/typescript-project-generator/commit/f908b24f55dff804da417bd902415d9c76c09e55))
* implemented tests and a github action for them ([84c7badb](https://github.com/AnthonyLzq/typescript-project-generator/commit/84c7badb8b873d128b63d000fcebd15b52073aca))
* updated packages ([4e93d74](https://github.com/AnthonyLzq/typescript-project-generator/commit/4e93d74ba3d0b7b0b53ef910a8f1fd752f5f66c3))
* minor project improvements ([e76f9bd](https://github.com/AnthonyLzq/typescript-project-generator/commit/e76f9bd76a8859b9da62acd1bad3e8e1db763088))

## [3.2.0](https://github.com/AnthonyLzq/typescript-project-generator/compare/v3.1.1...v3.2.0) (2022-03-07)


### Features

* updated example and packages ([6c07886](https://github.com/AnthonyLzq/typescript-project-generator/commit/6c0788689d0e9a18d6b6449098f16d2943085bb9))


### Bug Fixes

* first attempt to fix nodemon bug in windows ([2e716ac](https://github.com/AnthonyLzq/typescript-project-generator/commit/2e716ac4593c38b9647634671513867a4fe9398a))

### [3.1.1](https://github.com/AnthonyLzq/typescript-project-generator/compare/v3.1.0...v3.1.1) (2022-01-29)


### Bug Fixes

* eslint pair dependencies ([731b45d](https://github.com/AnthonyLzq/typescript-project-generator/commit/731b45d5b5351196252eeb3159fedf9ad5b0a1e8))

## [3.1.0](https://github.com/AnthonyLzq/typescript-project-generator/compare/v3.0.0...v3.1.0) (2022-01-29)


### Features

* updated packages ([5d5b3fe](https://github.com/AnthonyLzq/typescript-project-generator/commit/5d5b3fea15ca2f5967191ed7c5acc2794f85dff9))


### Bug Fixes

* .eslintrc content ([3bdcdb9](https://github.com/AnthonyLzq/typescript-project-generator/commit/3bdcdb92af111b0ef74dd53c7f4a066044563768))

## 3.0.0 (2021-12-25)


### Features

* removed creation of backend framework in favor of simba.js ([82dca65](https://github.com/AnthonyLzq/typescript-project-generator/commit/82dca65adc499a75a79fef97f88073c76579680b))
* removed old changelog ([2128e0d](https://github.com/AnthonyLzq/typescript-project-generator/commit/2128e0d534f0b72784a7e08c9ca132f5a4ec7d11))
* updated dependencies ([e1f2ed4](https://github.com/AnthonyLzq/typescript-project-generator/commit/e1f2ed40eaf18b5c6e389af9ade052ea9d05e5d7))
* updated docs ([48d7390](https://github.com/AnthonyLzq/typescript-project-generator/commit/48d7390b198cda734197cae415d0bc42511aa6c5))
