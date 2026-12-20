# Sidebery (patched)

[Sidebery](https://github.com/mbnuqw/sidebery) with one fix: dropping or pasting text in the
sidebar could open a blank tab instead of searching, when another addon provides the new tab page.
The fix is the `fix: tabs: ...` commit on this branch. Everything else is the original release.

## Build (also for reviewers)

Built on macOS with Node.js 26.15 and npm 11.21. All dependencies come from npm.

    npm ci
    node build/fork.js

`build/fork.js` runs the original build, then sets this fork's id, name and version in `./addon`.
It writes two files to `./dist`: `sidebery-fork.zip` (the addon) and `sources.zip` (this source).

## Sign

1. Open https://addons.mozilla.org/developers/addon/submit/distribution and choose "On your own".
2. Upload `dist/sidebery-fork.zip`. When asked about source code, upload `dist/sources.zip`.
3. Download the signed `.xpi` and open it in Firefox.

For later versions, upload to the existing addon in the Developer Hub instead of creating a new one.

## Update to a new Sidebery release

For example, to 5.8.0:

    git fetch upstream --tags
    git rebase v5.8.0 signed-fork
    npm ci
    node build/fork.js

Then sign it. To sign the same release again, raise the last number: `node build/fork.js 2`.

When Sidebery includes the fix, go back to the original addon.
