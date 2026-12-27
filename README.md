<p align="center">
  <img src="https://raw.githubusercontent.com/WhitePlusMS/dsh-git-graph/5ba0965e68f8d80f4f1b3f2cf06076f77278e5d5/docs/screenshots/readme-header.gif" width="100%" alt="WhitePlusMS dsh-git-graph showing Git history in the DeepSeek Harness Web sidebar">
</p>

<p align="center">
  <a href="https://awesome-dsh-plugin.com"><img src="https://awesome-dsh-plugin.com/badge.svg" alt="Listed in Awesome DSH Plugin"></a>
  <a href="https://github.com/WhitePlusMS/dsh-git-graph/releases/latest"><img src="https://img.shields.io/github/v/release/WhitePlusMS/dsh-git-graph?display_name=tag" alt="Latest GitHub Release"></a>
  <a href="package.json"><img src="https://img.shields.io/badge/DSH-0.2.x%20%7C%200.3.x%20%7C%200.4%20RC1-blue" alt="Supported DSH versions"></a>
  <a href="https://github.com/WhitePlusMS/dsh-git-graph/actions/workflows/release.yml"><img src="https://img.shields.io/github/actions/workflow/status/WhitePlusMS/dsh-git-graph/release.yml?branch=master&amp;label=build" alt="Build and test status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/project%20code-MIT-blue" alt="Project code licensed under MIT"></a>
</p>

<p align="center">
  <a href="https://whiteplusms.github.io/dsh-git-graph/">Git Graph website</a> · <a href="https://whiteplusms.github.io/dsh-git-graph/install/">Installation guide</a> · <a href="README.zh.md">中文说明</a>
</p>

# dsh-git-graph — A visual Git client for DeepSeek Harness

**Supports all published DSH 0.2 and 0.3 releases, plus 0.4.0 RC1.**

**dsh-git-graph** by WhitePlusMS brings a Git commit graph to the right sidebar of DeepSeek Harness (DSH) Web. Follow branch history, compare commits, review files one at a time and switch between repositories and submodules.

Create or merge branches, cherry-pick or revert commits, pull and push changes, or save work in a stash. Viewing the graph requires no chat message or model API key.

**Quick facts**

| Item | Value |
| --- | --- |
| Plugin | `dsh-git-graph` in the DSH sidebar · [WhitePlusMS/dsh-git-graph](https://github.com/WhitePlusMS/dsh-git-graph) |
| Install | npm package `@whiteplusms/dsh-git-graph` or the prebuilt [GitHub Release archive](https://github.com/WhitePlusMS/dsh-git-graph/releases/latest) |
| Requires | [Check DSH and Node.js compatibility](#install-and-open) · `dsh` CLI · pnpm · Git on the DSH Host |
| Git access | The sidebar can change the selected repository when you run a Git action. The model’s read-only `git_graph` tool shows history, references and working-tree status. |
| Languages and license | English and Chinese UI · [MIT](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md) |

<p align="center">
  <a href="#features">Features</a> · <a href="#install-and-open">Install</a> · <a href="#git-operations">Git operations</a> · <a href="#keyboard-controls">Keyboard controls</a> · <a href="#faq">FAQ</a> · <a href="#scope">Scope</a> · <a href="#update-or-uninstall">Update or uninstall</a> · <a href="#documentation">Docs</a>
</p>

[Explore 14 video walkthroughs and full-size screenshots](https://whiteplusms.github.io/dsh-git-graph/#features)

---

## Features

- **Explore a workspace.** Switch between worktrees and submodules, distinguish repositories by path, and follow a branch to its tip. [Choose a repository](#choose-a-repository)
- **Trace a change.** Open a commit in the graph, inspect its parents and reachability, and read a patch alongside the complete historical file. [Compare and review](#compare-and-review)
- **Resume a review.** Compare two commits or a commit with the working tree. Track reviewed files in a commit or two-commit comparison and reopen an unfinished review. [File review workflow](#compare-and-review)
- **Work with Git.** Fetch, pull, push, merge, cherry-pick or revert from the sidebar. Save work in a stash, restore it later or archive a tagged revision. [Git operations](#git-operations)
- **Connect history to your workflow.** Link issue numbers to your tracker, save branch filters and choose how the graph displays authors and dates. [Settings and shortcuts](#settings-and-shortcuts)

## Install and open

Run `dsh --version` first. Use the full package name including `@whiteplusms/`. The unscoped npm package belongs to a different project.

Git Graph `1.2.2` uses one package for all supported versions. Coverage is based on npm releases and the plugin’s dependency ranges as of December 27, 2026.

| DSH series | Supported versions | Passed Chrome baseline checks |
| --- | --- | --- |
| 0.2 | All 23 releases starting at `0.2.0-rc.1` | `0.2.2-rc.5` |
| 0.3 | All 6 releases, including alpha.1 and RC1–RC5 | `0.3.0-rc.5` |
| 0.4 | `0.4.0-rc.1` with multi-directory workspaces | `0.4.0-rc.1` |

The minimum version is `0.2.0-rc.1`. DSH 0.1 and `0.4.0-alpha.1` through `0.4.0-alpha.3` are unsupported.

Install Git and pnpm on the DSH Host and stop any running Web profile before choosing one of the commands below.

### First install

```sh
dsh plugin --profile web add @whiteplusms/dsh-git-graph
```

### Update Git Graph

```sh
dsh plugin --profile web add @whiteplusms/dsh-git-graph@latest
```

This command updates Git Graph from npm. If you installed a local archive, it switches the installation to npm.

### Verify and start

Check the installed version with `dsh plugin --profile web list @whiteplusms/dsh-git-graph`. Use Node.js 24.9.0 or later and meet the requirements of your DSH release. For example, DSH 0.4.0-rc.1 requires `^24.22.3 || >=26.13.1`.

If pnpm delays a new release, install the prebuilt **dsh-git-graph.tgz** from [GitHub Releases](https://github.com/WhitePlusMS/dsh-git-graph/releases/latest). Paste the download URL into the DSH plugin installer, or pass it to the CLI:

```sh
dsh plugin --profile web add https://github.com/WhitePlusMS/dsh-git-graph/releases/latest/download/dsh-git-graph.tgz
```

Run `dsh web`, then select **Choose workspace**, open the right sidebar, and select **dsh-git-graph** from its start page. The guide and tab use the short name. On npm, use the full name including `@whiteplusms/`.

## Choose a repository

In DSH 0.4, add independent directories in workspace settings, then scan again in Git Graph. Extra worktrees appear with full paths. Manage these directories in DSH. Manual paths in Git Graph stay relative to the session directory.

The repository name in the toolbar opens **Switch repository**. Choose the main repository, an initialized submodule, or another Git worktree inside the workspace. The graph, files and Git actions follow that selection. An uninitialized submodule stays disabled until you initialize it and refresh.

- For a workspace that contains several repositories, set **Scan depth** and click **Scan repositories**. The scan stops when it reaches a worktree root. If the workspace is already inside a repository, add independent repositories nested within it by path.
- If you know the location, enter its workspace-relative root in **Repository path** and click **Add repository**. In the example, the paths distinguish `apps/api/atlas` from `apps/web/atlas`. Removing an entry hides it from the picker and later scans. Add its path again to restore it, or use **Restore main repository** for the main entry.

![Scanning a Git workspace and distinguishing apps/api/atlas from apps/web/atlas in the repository picker](https://whiteplusms.github.io/media/en/repositories.png)

Open **Branches** and click a branch to focus its history and locate its tip. **Focus and locate** leaves HEAD and the files on disk in place. To work on another local branch, right-click its label and choose **Check out branch**, or double-click its graph label. For a remote-tracking label, **Check out tracking branch** opens a dialog to create a tracking branch or explicitly use an existing local branch.

## Compare and review

**Read one change.** Click a commit row or graph node to expand its details inline. Expand **Commit reachability** there to see its relationship to HEAD, branches, tags and stashes. Click a changed file to open its **Diff**. Switch between **Side by side** and **Single column**, or select **Full source** and the available **Old version** or **New version** to read or copy the file at that revision. For a rename, each version follows its own path.

![Inspect a commit diff and open file history](https://whiteplusms.github.io/media/en/commit-diff.gif)

**Choose what to compare.** Click **Uncommitted changes** above the history to inspect staged, unstaged and untracked files. To compare a past commit with what is on disk now, open its context menu and choose **Compare with current working tree**. For two commits, click the base, then Ctrl-click the target (Cmd-click on macOS). The range reads **base → target**. You can also right-click the target and choose **Compare with selected commit**, or use **Compare commit…** in its details to choose a base.

**Review one file at a time.** In the changed-files header of a commit or comparison, click the **Start review** icon. Pending filenames are bold. Opening a file or its diff marks it reviewed and returns its name to normal weight. Right-click a file for **Mark as Reviewed** or **Mark as Not Reviewed**. Close the comparison and reopen the same pair in the same direction to resume in this browser. Reversing the pair has its own progress. Opening the last pending file ends the review automatically. **End review** clears that review early.

![Compare two commits and review the changed files](https://whiteplusms.github.io/media/en/compare-review.gif)

After reopening, **clock.ts** and **example.txt** are still pending. The normal weight of format.ts marks it as reviewed.

## Git operations

Choose **Commit** to review staged and unstaged changes separately. If you edit a file after staging it, only the staged version goes into the commit. **Amend** rewrites the latest commit.

Right-click a historical file to trace line authors or preview a restore. Restoring changes only the working tree. You can undo up to ten recent restores during the current server session if the files have not changed again. Right-click a branch to open a PR or MR creation page or delete an unused local branch.

The following commands run when **you** choose them in the sidebar. The model-facing `git_graph` tool is read-only. It can inspect commit history, refs, HEAD and working-tree status.

| To… | Start here |
| --- | --- |
| Fetch remote updates | Click **Fetch from Remote(s)** in the toolbar to fetch all configured remotes. **Refresh** rereads local Git state. For a single remote and its prune options, open **Settings → Remote Configuration**. A remote-tracking branch also offers **Fetch into local branch…** when a same-named local branch exists and is not checked out as the current branch. |
| Pull into the checked-out branch | Right-click the **remote-tracking branch** and choose **Pull into current branch…**. Check the source and destination before confirming. The dialog offers a merge commit even when a fast-forward is possible, or a squash. |
| Push a local branch | Right-click the **local branch** and choose **Push Branch…**. Confirm the remote or select the destinations when several are configured. The dialog shows the normal push mode and offers an upstream setting where applicable. |
| Merge a branch or commit | Right-click the **source** branch label or commit and choose **Merge into current branch…**. In the example below, `time-labels` supplies the changes and the checked-out `main` receives them. **No Commit** lets you inspect a staged merge result. A fast-forward moves the branch immediately. |

![Merge confirmation naming time-labels as the source and main as the current branch](https://whiteplusms.github.io/media/en/merge-direction.png)

**Cherry-pick or revert.** Right-click a commit. **Cherry Pick…** applies its change to the current checkout. **Revert…** creates a new commit that undoes the change. For a merge commit, select the mainline parent to define which change Git should apply or undo. Cherry-pick also offers recording the source and staging the changes for a later commit.

**If there is a conflict**, resolve the files in the worktree, stage them with Git, then refresh the graph. An active merge offers **Abort merge**, and **Continue merge** once conflicts are staged. An active cherry-pick or revert offers **Skip** and **Abort**, with **Continue** available after resolution. These controls follow the operation Git reports. A conflict without an active operation marker must be handled in the worktree.

**Stash.** Right-click **Uncommitted changes → Stash uncommitted changes…**. Add a message if helpful and select **Include Untracked** to save new files too. Click the saved stash in the graph to expand its changed files beneath the row. Click a file to read its diff. Once you’ve checked the contents, right-click the stash and choose **Apply Stash…** to restore changes and keep the entry, or **Pop Stash…** to remove it after a successful restore. **Reinstate Index** also attempts to restore what was staged. A conflicted pop keeps the stash. The menu also offers **Create Branch from Stash…** and **Drop Stash…**.

In repositories using `reftable` for refs, you can apply a stash or copy its name or hash. Use Git directly to pop or drop a stash or create a branch from it. The sidebar hides those three actions.

**Tags.** Right-click the commit and select **Create Tag…**. A lightweight tag names the revision and is always unsigned. An annotated tag also stores a message. The sidebar creates annotated tags unsigned by default. Set `gitgraph.signTags=true` to sign them with the repository’s Git signing identity. With signing off, the sidebar passes `--no-sign`, which takes precedence over `tag.gpgSign=true`. Creation defaults to local, with a separate confirmation for an existing name. If you select a remote, the plugin creates and verifies the local tag before pushing. A failed push leaves it available locally. Right-click a tag label for **Push Tag…** or **Create Archive…** to download that revision as ZIP or TAR. Each archive is limited to 8 MiB. The Host service can generate up to two archives at a time. The same menu provides details for annotated tags, deletion and name copying.

<details>
<summary>Advanced options for the Tag dialog</summary>

| Git configuration key | Effect |
| --- | --- |
| `gitgraph.dialogAddTagType` | Defaults to an annotated tag. Set it to `lightweight` to change the default. |
| `gitgraph.dialogAddTagPushToRemote` | Preselects a push in the creation dialog. Off by default. |
| `gitgraph.signTags` | Off by default. When enabled, the sidebar signs annotated tags with the repository’s Git signing identity. When disabled, it passes `--no-sign` even if `tag.gpgSign=true`. Lightweight tags are always unsigned. |
| `remote.pushDefault` | Sets the preferred remote for a push from the creation dialog. |

</details>

## Settings and shortcuts

- **Issue links.** Open **Settings → Issue Linking → Add Issue Linking**. For example, pair `#([0-9]+)` with `https://github.com/OWNER/REPO/issues/$1`, substituting your repository. Clicking `#123` in a commit message opens issue 123. Right-click to copy its URL. **Use Globally** supplies a default that individual repositories can override.
- **History and display.** Use the branch checkboxes for a combined history. Open **Filter** to save a named branch-glob preset. To change the commit order, right-click a column header in the graph and select an ordering. Settings cover paging, reflog history, columns, dates, and **Dim commits outside the HEAD ancestry**. Author initials are the default. Enable **Fetch real author avatars** for the selected repository to allow external avatar requests.
- **Other branch actions.** The commit menu offers **Create branch…** at the selected revision and **Checkout** to enter detached HEAD. The local branch menu offers **Rename branch…**. Double-click a local branch label to return to that branch.
- **File menu.** Right-click a path to copy it, view historical source, or compare it with the current working file. **Open in system application** is available when the Host supports opening that file.

## Keyboard controls

With focus inside Git Graph:

| Gesture | Action |
| --- | --- |
| Ctrl/Cmd+F · Ctrl/Cmd+Shift+F | Find a loaded commit · toggle settings |
| ↑ / ↓ · H | Move between commits · locate HEAD |
| Ctrl/Cmd-click a second commit | Compare the selected base with the clicked target |
| Right-click or Shift+F10 · Esc | Open the focused item’s menu · dismiss it |
| Double-click a branch label | Check out a local branch, or open tracking checkout for a remote branch |
| Drag or double-click a column divider | Resize the column or restore its default width |

## Scope

**Find** matches the commits already loaded. To reach older history, load more commits or locate a commit by its full hash. **Full source** reads text up to 1 MiB per file version. For a binary or oversized file, the viewer explains why it cannot show the text.

## FAQ

### Is there a plugin like VS Code Git Graph for DeepSeek Harness?

Yes. [Install](#install-and-open) `@whiteplusms/dsh-git-graph` and open the right sidebar in DSH Web. Click a commit to inspect its changes.

### How do I view Git history for a branch?

Select a branch under **Branches** to focus the graph on its history without checking it out. [Choose a repository and branch](#choose-a-repository)

### How do I compare two Git commits?

Click the base, then Ctrl-click the target (Cmd-click on macOS). Open a file for a side-by-side or single-column diff. [Compare and review](#compare-and-review)

### How do I switch, create or merge branches?

Double-click a local branch label to check it out. Right-click a commit to create a branch. To merge, check out the receiving branch, then right-click the source and choose **Merge into current branch…**. [Git operations](#git-operations)

### Can I fetch, pull and push in DSH?

Yes. Fetch from the toolbar, pull from a remote-tracking branch or push from a local branch using its context menu. [Remote actions](#git-operations)

### How do I work with multiple Git repositories?

Click the repository name to scan the workspace or add a path. The graph and Git actions follow the selected repository. [Choose a repository](#choose-a-repository)

### Does Git Graph support Git submodules?

Yes. Select an initialized submodule in the [repository picker](#choose-a-repository). For a disabled submodule, initialize it first and refresh.

### How do I save and restore changes with Git stash?

Right-click **Uncommitted changes** to save a stash. Apply it to keep the entry. With the default `files` ref storage, you can also pop it to remove the entry after a successful restore. [Stash actions](#git-operations)

### Do I need a model API key to view Git history?

No. The sidebar uses Git directly on the DSH Host.

### Can an AI model change my repository through Git Graph?

The plugin’s `git_graph` tool only reads Git data. Actions you run in the sidebar can change the local repository or a remote. [Git operations](#git-operations)

### Which plugin version should I install?

Use Git Graph 1.2.2 for all published DSH 0.2 and 0.3 releases and 0.4.0 RC1. See the [compatibility table and install command](#install-and-open). Check the [latest GitHub release](https://github.com/WhitePlusMS/dsh-git-graph/releases/latest) or run `npm view @whiteplusms/dsh-git-graph version`.

### Why does DSH report `cannot resolve profile bundle` after I moved a local installation?

Stop that Web profile and reinstall the scoped npm package or the Release archive in the same profile. Restart DSH Web so it loads the installed bundle. [Installation commands](#install-and-open)

### Where did my file review go?

Reopen the same repository and commit, or the same base → target comparison, in the browser where you started. Pending filenames are bold. Reviewing the last file or selecting **End review** clears that review’s progress.

### Why don’t I see a teammate’s new commits after clicking Refresh?

**Refresh** rereads the local repository. Click **Fetch from Remote(s)** to retrieve new remote references. If you also want the changes on your checked-out branch, use **Pull into current branch…** on the remote-tracking branch.

## Update or uninstall

Stop the running Web profile, rerun the same npm or Release install command to upgrade, then restart DSH Web. Check the installed version in the same profile:

```sh
dsh plugin --profile web list @whiteplusms/dsh-git-graph
```

To uninstall, stop that profile, remove the package, then restart DSH Web:

```sh
dsh plugin --profile web remove @whiteplusms/dsh-git-graph
```

## Documentation

[Changelog](CHANGELOG.md) · [Glossary](GLOSSARY.md) · [AI reading guide](llms.txt) · [Development and packaging (Chinese)](docs/DEVELOPMENT.md) · [Report an issue](https://github.com/WhitePlusMS/dsh-git-graph/issues)

---

Inspired by [vscode-git-graph](https://github.com/mhutchie/vscode-git-graph). The project’s own code uses the [MIT license](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for upstream terms and attribution.
