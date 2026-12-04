# Contributing

Thanks for taking the time to contribute! :tada: :confetti_ball: :+1:

## Getting started

Looking for places to contribute to the codebase? Check out the
["help wanted"](https://github.com/palantir/blueprint/labels/help%20wanted) label.

### Installation

First, ensure you have a compatible version of [Node.js](https://nodejs.org/) and [pnpm](https://pnpm.io)
installed on your machine. We recommend using [nvm](https://github.com/nvm-sh/nvm) and running `nvm use` in
the repo to switch to right version of Node.

If you are a Palantir employee, you may join the [Palantir Github organization](https://github.com/palantir/)
through the internal OSS portal to gain write access to the Blueprint repository. This allows you to push
branches directly to this repo without forking.

For all external contributors, you will have to fork the Blueprint repo in order to contribute code.

Clone your fork onto your machine and then run the following commands to install dependencies and run a cold
build. Make sure you have an [SSH key set up with your Github account](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/adding-a-new-ssh-key-to-your-github-account#adding-a-new-ssh-key-to-your-account).

```sh
git clone git@github.com:<username>/blueprint.git
cd blueprint
pnpm install
pnpm compile
pnpm dist
```

## Developing

A typical contributor workflow looks like this:

1. Create a new feature branch. We like to use a format like `[your-initials]/[short-name]`:
   for example, `bd/refactor-buttons`.
2. Run development build tasks - follow the ["Developing libraries" steps in the README](https://github.com/palantir/blueprint/blob/develop/README.md#developing-libraries).
3. Visit http://localhost:9000 in your web browser to see the interactive docs web app.
4. Write some code. :hammer: **Refer to the wiki in this repo for detailed instructions on:**
    - [Development practices](https://github.com/palantir/blueprint/wiki/Development-practices)
    - [Coding guidelines](https://github.com/palantir/blueprint/wiki/Coding-guidelines)
    - [Editor integration](https://github.com/palantir/blueprint/wiki/Editor-integration)
5. Ensure your code **compiles properly** and is **tested**, **linted**, and **formatted**.
    - Run `pnpm compile` at the repo root to build all libraries.
    - Run `pnpm bundle` at the repo root to build the Blueprint documentation and other bundles.
    - Add unit tests as necessary when fixing bugs or adding features; run them with `pnpm test` in the relevant package directory.
    - Linting is best handled by your editor for real-time feedback (see [Editor integration](https://github.com/palantir/blueprint/wiki/Editor-integration)). Run `pnpm lint` to be 100% safe.
    - TypeScript lint errors can often be automatically fixed by ESLint. Run lint fixes with `pnpm lint-fix`.
    - Code formatting is enforced using [Prettier](https://prettier.io/). These errors can be fixed in your editor through the Prettier extension (make sure you have set up the editor integrations linked above). **Formatting checks will not run** during the `pnpm lint` package script. Instead, when using the CLI or in a CI environment you should run the `pnpm format` script to fix all formatting issues across the Blueprint monorepo.
    - A pre-commit hook runs `lint-staged` to auto-fix formatting and lint issues on staged files before commit.
    - If you need to bypass hooks temporarily, use `git commit --no-verify`
6. Submit a Pull Request on GitHub and fill out the template.
    - ⚠️ **DO NOT enable CircleCI for your fork of Blueprint.** When you open a PR, your branch will be checked out and built in palantir's CI pipeline automatically. There is no need to enable the CI build for your fork's pipeline. If you do, this may cause problems in the CI build.
        - If you have already opened a PR where CircleCI built the code in your own personal or organization pipeline, you will likely have to disable the project from building at app.circleci.com/settings/project/github/\<your-username\>/website and open a new PR.
7. Team members will review your code and merge it after approvals.
    - You may be asked to make modifications to code style or to fix bugs you may have not noticed.
    - Please respond to comments in a timely fashion (even if to tell us you need more time).
    - _Do not_ amend commits and `push --force` as they break the PR history. Please add more commits; we squash each PR to a single commit on merge.
8. Hooray, you contributed! :tophat:

## Visual tests

For a PR from a branch in `palantir/blueprint`, add the `visual-test` label to request Chromatic visual tests.
The existing CircleCI build checks the PR's current labels after building Storybook, just before running Chromatic.
Adding the label while CI is running takes effect if the check has not happened yet. Subsequent pushes run visual tests
while the label remains.

If the Chromatic job has already skipped the tests, open a CircleCI check's **Details** link from the PR and choose
**Rerun workflow from start**, or push another commit. Adding, removing, or re-adding the label does not start a build.
Open the PR's **UI Tests** check to review visual changes or **Storybook Publish** to browse the stories.
Remove the label to skip visual tests on future builds.
Fork PRs are excluded because Chromatic credentials are not shared with forks.

This uses the existing CircleCI Chromatic credentials and requires no additional tokens. Automatic tests on `develop`
and the manual `run-chromatic` pipeline parameter continue to work without the label.
