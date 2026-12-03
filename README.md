<p align="center">
  <img src="https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/readme-header.gif" width="100%" alt="dsh-git-graph — Git Graph for DeepSeek Harness Web">
</p>

<p align="center">
  <a href="https://awesome-dsh-plugin.com"><img src="https://awesome-dsh-plugin.com/badge.svg" alt="Listed in Awesome DSH Plugin"></a>
  <a href="https://github.com/WhitePlusMS/dsh-git-graph/releases/latest"><img src="https://img.shields.io/github/v/release/WhitePlusMS/dsh-git-graph?display_name=tag" alt="Latest GitHub Release"></a>
  <a href="package.json"><img src="https://img.shields.io/badge/DSH-%3E%3D0.2.2--rc.1%20%3C0.3.0-blue" alt="Supported DSH versions"></a>
  <a href="https://github.com/WhitePlusMS/dsh-git-graph/actions/workflows/release.yml"><img src="https://img.shields.io/github/actions/workflow/status/WhitePlusMS/dsh-git-graph/release.yml?branch=master&amp;label=build" alt="Build and test status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/WhitePlusMS/dsh-git-graph" alt="License"></a>
</p>

<p align="center">
  <a href="README.zh.md">中文说明</a> · <a href="https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/readme-header.svg">Static title</a>
</p>

# dsh-git-graph

[dsh-git-graph](https://github.com/WhitePlusMS/dsh-git-graph) by **WhitePlusMS** is a Git visualization plugin for the native right sidebar of **DeepSeek Harness (DSH) Web**. Browse your workspace's commit history, branches, and file changes without an API key or conversation message. The sidebar can also check out an existing local branch when you explicitly choose it; all graph/file reads and the model-facing `git_graph` tool remain read-only.

**Quick facts**

| Item | Value |
| --- | --- |
| Plugin name | `dsh-git-graph` (repository and DSH bundle row id) |
| Repository | https://github.com/WhitePlusMS/dsh-git-graph |
| Install source | GitHub Release archive (`dsh-git-graph.tgz`) or the Awesome DSH Plugin catalog |
| Requires | DSH **0.2.2-rc.1 or newer** (`>=0.2.2-rc.1 <0.3.0`), Node.js **24.9+**, `dsh` CLI, pnpm, Git on the DSH Host |
| Operations | Read-only graph plus explicit sidebar checkout/create of local branches, tracking-branch selection, local tag creation or confirmed overwrite, repository-configured signed annotated tags, and confirmed tag pushes to configured remotes; the model-facing `git_graph` tool is read-only. No stage, commit, pull, fetch, or merge |
| Languages and license | Chinese / English UI · MIT |

<p align="center">
  <a href="#install-or-update">Install</a> · <a href="#usage">Usage</a> · <a href="#keyboard-controls">Keyboard controls</a> · <a href="#faq">FAQ</a> · <a href="#scope">Scope</a> · <a href="#uninstall">Uninstall</a> · <a href="#documentation">Documentation</a>
</p>

![Native sidebar, commit graph, and filtering demo](https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/demo.gif)

The GIFs were recorded with 0.4.0; the comparison and full-source screenshots below are from 0.5.0. They show earlier versions. The new branch navigation, dropdown controls, and dynamic graph alignment in 0.6.0 were checked in real DSH; see the [fix and validation record](docs/ARCHITECTURE_FIX_REPORT_20261022.md).

<details>
<summary>More screenshots: commit comparison, full source, English, and narrow screens</summary>

![Real author avatars and inline commit details](https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/display-avatar.png)

![Two-commit file diff](https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/compare-diff-0.5.0.png)

![Full historical file text](https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/source-0.5.0.png)

![Full source at 360px](https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/source-360-0.5.0.png)

![English light theme](https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/display-light-en.png)

![360px sidebar](https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/display-360.png)

</details>

## What's new in 0.7.2

- Commit rows and graph nodes share a context menu for copying the full hash or subject and comparing the target with the selected commit. `Ctrl/Cmd`-click compares two commits in either direction; every parent hash has a jump control when loaded and visible, with copy/status fallback otherwise.
- Remote-tracking labels, merged remote chips, details references, and top-bar remote rows open the same tracking checkout confirmation. It shows the full remote ref, suggests a safe local name, supports renaming or explicitly using an existing same-named branch, and changes Git only after confirmation. Existing branches and upstreams are never overwritten.
- Check any number of exact local and remote refs in the branch panel for a union history, save filters, sorting and startup mode per repository, and save named glob presets. The Host's Git wildcard matcher remains authoritative.
- The plugin is now published to npm as `@whiteplusms/dsh-git-graph`, so `dsh plugin --profile web add @whiteplusms/dsh-git-graph` installs and upgrades it directly. The GitHub Release archive stays available. The unscoped npm name `dsh-git-graph` belongs to another plugin.
- The Loader name, Typert namespace and client bundle id follow the package name; the bundle row id stays `dsh-git-graph`, so existing installations upgrade in place.
- Fixed Git reads failing when DSH filters inherited `GIT_CONFIG_KEY_n` variables while keeping `GIT_CONFIG_COUNT`.
- Added Tag creation, repository-configured signing, explicit same-name overwrite, and confirmed Tag pushes. Local creation remains the default, ordinary pushes never force, and every create/push is verified by a Git read-back. See [Tag operations and DSH configuration mapping](#tag-operations-and-dsh-configuration-mapping).

## What's new in 0.7.1

- The prebuilt archive excludes demonstration images to reduce download size; screenshots remain available online.

## What's new in 0.7.0

- **Browse direct submodules from the sidebar.** Open the repository menu next to the branch control to switch between the main repository and a submodule. The graph, commit details, and file diff follow the selection.
- Uninitialized submodules are listed but disabled. Refresh after initializing one. The menu also lists a tracked Git repository such as `third_party/MinerU` if it already has a local worktree, even when the main repository has no `.gitmodules`.
- Verified in DSH **0.2.2-rc.1** with a real Git submodule fixture and the existing MinerU worktree. The first release covers direct submodules.

## What's new in 0.6.2

- Target **DSH 0.2.2-rc.1** and Node.js **24.9+**. The installed plugin was checked in a real DSH Host and sidebar; see the [validation record](docs/DSH_0.2.2_RC1_TEST_REPORT.md).

## What's new in 0.6.1

- Update the DSH runtime and peer dependencies to **0.2.1-rc.5** and Cordis to **4.0.5**. This release targets that runtime. Restart DSH after updating.

## What's new in 0.6.0

- Select a local or remote branch to focus its history and locate its tip, without checking it out. Branches, filters, and settings open from the top bar as dropdowns.
- Keep graph nodes aligned while commit details, file diffs, and uncommitted changes expand or collapse. Cancel obsolete reads when switching or closing views; load tag/stash metadata only when opened.
- Show when search stops at its 2,000-commit budget, preserve comma-containing references, use native Git branch patterns, and include file type changes. Root and subdirectory sessions share repository settings.

See the [0.6.0 release notes](CHANGELOG.md#060--2026-10-22) for fixes and upgrade details.

## Features

- **History** — Commit topology, branches, tags, HEAD, search, and history filters.
- **Branch navigation** — Search local/remote branches in the branch dropdown, focus one branch, and locate its latest commit without changing the working tree.
- **Branch actions** — Right-click a graph branch label, commit-detail reference, or top-bar branch row for **Focus and locate**, **Check out branch**, **Check out tracking branch**, **Add to/Remove from branch filter**, and **Copy branch name**; the menu key / `Shift+F10` opens the same menu. Checkout appears only for an exact non-current local branch. Double-clicking a non-current local graph label runs the same checkout; double-clicking a remote-tracking graph label opens the tracking confirmation. Copy remains in the context menu.
- **Commit actions** — Right-click a row or SVG node (or press Menu/`Shift+F10`) to copy its full hash or subject, or compare it with the selected commit. `Ctrl/Cmd`-click another row/node uses the earlier selection as the base and the second commit as the target. The comparison panel keeps the base-to-target file status and rename direction.
- **Parents** — Details list every parent hash. Loaded, visible parents have a jump action that selects, scrolls to, and focuses that row; filtered, unloaded, shallow, or deleted parents retain full-hash copying and an explicit status.
- **Branch filters and presets** — Check any number of exact local/remote refs for a deduplicated union history. Selection, startup mode, glob, type filter, and sort are stored per repository; named glob presets apply the Host's Git wildcard matching.
- **Submodules** — Switch between the main repository and its direct submodules from the repository dropdown.
- **Commit details** — Inline details with author/committer dates, parents, references, signature status, and copying.
- **References** — Every reference on a commit is shown; matching local/remote labels combine, chips wrap onto another line, and the row height follows. Two alternative layouts remain.
- **File changes** — File tree/list views, per-file diffs, and uncommitted changes; select two commits and open each changed file's diff. A historical commit and the actual on-disk working tree share one comparison surface, including staged + unstaged edits, untracked/recreated files, renames, binary files, conflicts, and missing files. File-row menus copy repository-relative or absolute paths, open historical source, compare against the current file, and open the working file.
- **File review** — Start a review using the review icon in the commit details or comparison. Pending files are bold, and opening a diff or file marks it as reviewed. Use the file context menu to mark a file reviewed or pending. Progress is saved in the current browser by repository and comparison direction. A review ends automatically when every file is reviewed, or earlier through the review icon.
- **Remotes and Fetch** — The download button fetches all remotes. Open Settings → Remote Configuration to fetch, prune, edit, delete or add a remote. New remotes fetch immediately by default. Single-remote fetch offers Prune and Prune Tags.
- **Tags and stashes** — Right-click a commit row or node for **Create Tag…**. Name, annotated/lightweight type, message and recent-tag hint follow the upstream flow. Local creation is the default; a configured default push is still split into create, Git read-back, and an explicit push to one remote. A same-name tag opens a second confirmation with **Overwrite existing Tag** and **Choose another name**; only overwrite replaces the local object, bound to the object hash shown at confirmation. Right-click a tag to view its annotation, delete it locally or on a selected remote, push, download a ZIP or TAR of its revision, or copy its name. Push follows Git configuration and stops on the first rejected remote. Remote deletion must succeed before local deletion. Graph tag labels and the metadata strip open one precise tag detail with annotated object/target/tagger/date/message and signature state. Stash entries open by full hash after a reflog check, with base/index/optional untracked-parent changes and adjacent-stash navigation.
- **Deep history and relations** — Configurable initial/incremental/auto paging within a 2000-commit safe limit, end-vs-limit status, optional reflog history, body/hash/date/ref search, exact-hash location across the loaded range, parent/child jumps, and on-demand reachability in the expanded commit.
- **File opening** — The graph uses the installed DSH Session Remote contract (`canOpenWorkspacePath()` / `openWorkspacePath`) and shows **Open in system application** only when the Host answer is true and the row resolves to a current working file. The built-in read-only preview is always available; a refused or failed desktop action is reported, and no system process or `file://` URL is created by this plugin.
- **Historical source** — Read and copy the complete text of an old or new file version, with its path, commit hash, line numbers, and size.
- **Messages & authors** — Commit messages with links, bold, italic, and inline code; real author avatars from GitHub, Gravatar, and the repository's own Git service (Gitea/Gogs).
- **Display settings** — Resizable columns, date display options, compact rows, optional dimming outside HEAD history, and colour presets, saved per repository.
- **Interface** — Chinese/English, light/dark themes, pane fullscreen, and narrow-screen support.

**Commit details and file diffs**

![Commit details and per-file diff demo](https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/diff.gif)

**Commit comparison and uncommitted changes**

![Changed-file comparison and working-tree diff demo](https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/compare.gif)

## Install or update

Requires DSH **0.2.2-rc.1 or newer** (`engines.dsh: >=0.2.2-rc.1 <0.3.0`), Node.js **24.9+**, the `dsh` CLI, pnpm for plugin installation, and Git installed on the DSH Host.

Install the latest prebuilt Release package through DSH's plugin page, the CLI, or [Awesome DSH Plugin](https://awesome-dsh-plugin.com/). The catalog lists **WhitePlusMS/dsh-git-graph** and derives its download count from npm, so the npm route below is the one that keeps it counted.

**npm (recommended)** — the package name is the install name, and updates are just a version bump:

```powershell
dsh plugin --profile web add @whiteplusms/dsh-git-graph
```

**Release archive** — without npm, open **Plugins → Add plugin** in DSH, paste this URL, install it, and choose **Enable now**:

```text
https://github.com/WhitePlusMS/dsh-git-graph/releases/latest/download/dsh-git-graph.tgz
```

Or install from the terminal:

```powershell
dsh plugin --profile web add https://github.com/WhitePlusMS/dsh-git-graph/releases/latest/download/dsh-git-graph.tgz
```

The archive includes the built `lib/` entry points. You do not need to clone this repository, build it locally, or keep a development folder at a fixed path.

The same archive URL works in the plugin page and the CLI. It tracks the latest Release and contains the files DSH needs to load the plugin.

> **Name note.** The unscoped npm package `dsh-git-graph` is a **different, unrelated plugin** (author `enoughpower`, version 0.1.x, with staging and commit features), so this project publishes as `@whiteplusms/dsh-git-graph`. `dsh-git-graph` remains only the DSH bundle row id.


Check the installed version:

```powershell
dsh plugin --profile web list @whiteplusms/dsh-git-graph
```

Start DSH Web with `dsh web`. Upgrading never needs a version in the command: the npm name and the `latest/download` archive both follow the newest Release. Re-run the same install command, then restart the same DSH instance.

```powershell
dsh plugin --profile web add https://github.com/WhitePlusMS/dsh-git-graph/releases/latest/download/dsh-git-graph.tgz
```

Use the same profile name for installation, startup, and removal.

For a custom profile, local `.tgz` installation, or source builds, see the [development guide](docs/DEVELOPMENT.md#本地安装与自定义-profile).

## Usage

1. Select a workspace in DSH Web and open the right sidebar.
2. Select **dsh-git-graph** from the sidebar's start page.
3. If the workspace has direct submodules, select the repository name in the top bar and choose one to browse its history. Select the main repository from the same menu to return.
4. Select a commit for inline details, or a file for its diff. Select **Uncommitted Changes** to inspect working-tree changes.
5. Right-click a branch label or top-bar branch row (or press Menu/Shift+F10) for **Focus and locate**, **Check out branch**, **Check out tracking branch**, or **Copy branch name**. Double-clicking a remote-tracking graph label opens the same tracking confirmation.
6. Right-click a commit row or node and choose **Create Tag…**, then enter its name, type, message and optional remote push. If the name exists, **Overwrite existing Tag** performs the bound replacement while **Choose another name** returns to the form with every value kept. Right-click a graph tag label for **Push Tag…**, choose configured remotes with checkboxes, and read a result for each remote.
7. Right-click a commit row or node for hash/subject copying or **Compare with selected commit**; `Ctrl/Cmd`-click a second commit for the same comparison. Close the panel to return to normal details.
8. Check exact refs in the branch panel to build a union filter, or save/apply a named glob preset in the filter panel. Branch selection and sorting are remembered per repository.
9. Choose **Compare commit…** and a base commit, then select a changed file. In a historical file viewer, switch between **Diff** and **Full source**, and choose the old or new version.

Use **Settings** to adjust the display. Settings are saved separately for each repository.

Initials are the default. Enabling real avatars for a repository allows external requests: GitHub repositories search public commits by author email; other repositories ask their own Git service first (Gitea/Gogs `/avatar` endpoint) and then Gravatar; GitHub noreply addresses resolve directly. Missing images or failed requests retain initials.

## Tag operations and DSH configuration mapping

Create Tag is available from a commit row or graph node. With one remote, **Push to remote** is a checkbox; with multiple remotes, the same label is a native select containing **Don't push** and the actual remote names. When a remote is selected, the plugin creates the tag, reads its actual ref and object back from Git, and only then calls the separate push operation. A failed push keeps the local tag visible and shows **Tag was created locally, but the push failed** with Git's reason; retry from the tag's context menu. Overwrite confirmation replaces only the local object. Ordinary pushes never include force.

The selected repository's effective Git configuration supplies the dialog defaults. The Host reads these keys; the browser receives only booleans, the type, the default remote name, and public remote names, never private signing material:

| DSH mapping key (Git config) | Default | Behavior |
| --- | --- | --- |
| `gitgraph.dialogAddTagPushToRemote` | `false` | Whether the create dialog preselects **Push to remote**; the field is hidden when no remote exists |
| `gitgraph.dialogAddTagType` | `annotated` | Default tag type; may be `lightweight` (case-insensitive) |
| `gitgraph.signTags` | `false` | When true, annotated tags use `git tag -s` with the repository's existing SSH/GPG signing configuration; lightweight tags are never signed |
| `remote.pushDefault` | unset | Preferred push target; if unavailable, `origin`, then the first configured remote |

For example, enable signed annotated tags and a default push for this repository only:

```powershell
git config --local gitgraph.signTags true
git config --local gitgraph.dialogAddTagPushToRemote true
git config --local remote.pushDefault origin
```

The model-facing `git_graph` tool neither reads nor writes these settings and has no tag or push tool. Tag push accepts only names returned by the selected repository's `git remote`; the Host revalidates the tag ref, the object hash when needed, and every remote. A remote string is never used as a URL, Git option, or refspec.

## Uninstall

```powershell
dsh plugin --profile web remove dsh-git-graph
```

Use the profile you installed into, and restart it after removal.

## Keyboard controls

| Control | Action |
| --- | --- |
| `Ctrl/Cmd+F` | Find within loaded results |
| `Ctrl/Cmd+Shift+F` | Toggle display settings |
| Right-click / menu key / `Shift+F10` on a branch | Open its branch menu: Focus and locate, Check out branch when eligible, Check out tracking branch, Add to/Remove from filter, Copy branch name |
| Double-click a non-current local graph label | Check out that exact local branch; copy remains in the branch menu |
| Double-click a remote-tracking graph label | Open the tracking checkout confirmation; no write happens before confirmation |
| Right-click / menu key / `Shift+F10` on a commit row or node | Open the commit menu: copy full hash, copy subject, compare with selected, create tag |
| Right-click / menu key / `Shift+F10` on a tag label | Open **Push Tag…**; no action is shown without configured remotes, and no native browser menu opens |
| `Ctrl/Cmd`-click another commit | Compare the earlier selection (base) with the clicked commit (target) |
| `Esc` | Close the commit/branch context menu or tracking dialog first, then the repository, branch, filter, or settings dropdown, then Find |
| `↑` / `↓` / `Home` / `End` | Move within an open action menu |
| `Tab` / `Shift+Tab` | Leave an action menu in that direction |
| `↑` / `↓` | Select a commit when Find is closed and cleared |
| `H` | Locate HEAD, or show an out-of-range hint |
| `Enter` / `Space` on a row or node | Select that commit |
| Drag a column divider / `←` / `→` | Resize a column; arrow keys work when the divider is focused |
| Double-click a divider | Restore its default width |

Shortcuts apply while focus is inside Git Graph. Normal navigation keys do not intercept typing in inputs or scrolling in a file viewer.

## FAQ

**How do I view commits and file diffs in DeepSeek Harness Web?**

[Install the plugin](#install-or-update) for DSH 0.2.2-rc.1 or newer, then open **dsh-git-graph** from the native right sidebar. See [Usage](#usage) for two-commit comparisons and full historical source.

**Why does DSH report `cannot resolve profile bundle "dsh-git-graph"`?**

A previous local-directory installation may still link to a folder that was moved or deleted. Reinstall the Release package in the same profile; removing it first also lets DSH register the bundle again if the old installation was no longer enabled:

```powershell
dsh plugin --profile web remove dsh-git-graph
dsh plugin --profile web add https://github.com/WhitePlusMS/dsh-git-graph/releases/latest/download/dsh-git-graph.tgz
```

Restart that DSH Web instance afterward. Running `dsh plugin --profile web install` alone reuses the saved package source and cannot repair a link to a missing folder.

**Is `dsh-git-graph` on npm?**

No. The npm package with this name belongs to a different project by another author. Install this plugin from the Release archive URL shown above; `dsh plugin --profile web add dsh-git-graph` (a bare package name) would resolve to that other project.

**Is this the same as other DSH Git plugins?**

No. Plugins such as `kp-z/dsh-dev-git-graph`, `lengmoXXL/dsh-git`, `EasyTZ/dsh-git`, and `LeonZ666/dsh-gitworktree-gui` are independent projects. This one is a Git Graph for the native right sidebar, installed only from this repository's Releases.

**Do I need an API key or a conversation message?**

No. Git Graph reads the current workspace's local Git data directly.

**Can Git Graph commit, merge, push, pull, or fetch?**

Not automatically. The sidebar can check out or create a local branch and create or overwrite a local tag only when you explicitly confirm it. A push happens only after **Push** is clicked and uses Git’s configured push behaviour, including `push.followTags`. It cannot stage, commit, merge, rebase, reset, or pull. The model-facing `git_graph` tool remains read-only, and refreshing never fetches remote changes.

## Scope

- Branch and tag writes are limited to local refs explicitly selected or confirmed in the sidebar. No stash, discard, pull, or implicit remote write occurs. Git refuses a branch occupied by another worktree and any overwrite of tracked or untracked changes or ignored files; those refusals are reported. The model-facing `git_graph` tool stays read-only.
- Initially loads 100 commits, with manual loading up to 500. Search scans up to 2,000 commits and shows a warning when earlier history remains unscanned; Find searches loaded results. Reference-type filters show commits directly carrying the selected kind of label.
- **Focus and locate** narrows the graph to the exact branch tip and clears only filters that hide it; **Copy branch name** writes to the clipboard. Neither action checks out, fetches, or modifies a ref.
- Historical file viewers provide unified diffs and full text up to 1 MiB per file. Binary and oversized files show their status; text is not truncated and presented as complete. Renamed, added, and deleted files use the available version and corresponding path.
- Side-by-side diffs, syntax highlighting, and stash diffs are not available. Tag details include signature verification state.

## Documentation

- [DSH 0.2.2-rc.1 validation](docs/DSH_0.2.2_RC1_TEST_REPORT.md)
- [DSH 0.2.2-rc.5 compatibility check](docs/DSH_0.2.2_RC5_TEST_REPORT.md)

- [0.6.0 fix and validation record](docs/ARCHITECTURE_FIX_REPORT_20261022.md)
- [Feature comparison with vscode-git-graph](docs/FEATURE_GAP_VS_VSCODE.md)

- [llms.txt](llms.txt) — compact machine-readable summary for AI assistants and indexes
- [Development, local installation, and API details](docs/DEVELOPMENT.md)
- [Release notes](CHANGELOG.md) · [References and avatar report](docs/REFS_AVATAR_TEST_REPORT.md)
- [Commit comparison and full source report](docs/COMPARE_SOURCE_TEST_REPORT.md)
- [Display acceptance report](docs/DISPLAY_TEST_REPORT.md)
- [P0 report](docs/P0_TEST_REPORT.md) · [DSH adaptation report](docs/DSH_0.2_TEST_REPORT.md)

---

Inspired by [vscode-git-graph](https://github.com/mhutchie/vscode-git-graph). Thanks to its authors and contributors.

Licensed under [MIT](LICENSE).
