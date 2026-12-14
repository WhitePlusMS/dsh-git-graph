window.__ModuleLoader__.load({
  id: "@whiteplusms/dsh-git-graph",
  factory: (require) => {
    var cache = {};
    var factories = [
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.spaces = exports.workspaceResult = exports.workspaceInput = void 0;
  exports.parseSpace = parseSpace;
  function invalid() {
      throw new Error('Invalid Git workspace message');
  }
  function record(x) {
      if (!x || typeof x !== 'object' || Array.isArray(x))
          invalid();
      return x;
  }
  function shape(fields) {
      return (value) => {
          const x = record(value);
          if (Object.keys(x).some((k) => !Object.hasOwn(fields, k)))
              invalid();
          const result = {};
          for (const k in fields)
              result[k] = fields[k](x[k]);
          return result;
      };
  }
  const str = (x) => (typeof x === 'string' && !x.includes('\0') ? x : invalid());
  const bool = (x) => (typeof x === 'boolean' ? x : invalid());
  const num = (x) => (typeof x === 'number' && Number.isSafeInteger(x) && x >= 0 ? x : invalid());
  const hash = (x) => (/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(str(x)) ? str(x) : invalid());
  const list = (parse) => (x) => Array.isArray(x) ? x.map(parse) : invalid();
  function variant(action, fields) {
      return shape({ action: (x) => (x === action ? action : invalid()), ...fields });
  }
  const file = { hash, path: str };
  const inputs = {
      sync: variant('sync', {}),
      blame: variant('blame', { ...file, start: num }),
      image: variant('image', { hash: (x) => (x === 'WORKTREE' ? x : hash(x)), path: str }),
      inspect: variant('inspect', { branch: str, hash }),
      delete: variant('delete', { branch: str, hash, token: hash, force: bool }),
      preview: variant('preview', file),
      restore: variant('restore', { ...file, token: hash }),
      undo: variant('undo', { path: str, token: hash }),
      status: variant('status', {}),
      patch: variant('patch', { path: str, staged: bool }),
      stage: variant('stage', { paths: list(str), staged: bool, token: hash }),
      commit: variant('commit', { message: str, amend: bool, token: hash }),
  };
  const change = shape({ path: str, oldPath: str, index: str, work: str, conflict: bool });
  const outputs = {
      sync: variant('sync', { upstream: str, ahead: num, behind: num, known: bool }),
      blame: variant('blame', {
          lines: list(shape({ hash, author: str, date: num, summary: str, text: str, line: num })),
      }),
      image: variant('image', { url: str, bytes: num }),
      inspect: variant('inspect', { count: num, token: hash }),
      preview: variant('preview', { patch: str, token: hash, exists: bool }),
      restored: variant('restored', { token: hash }),
      status: variant('status', {
          branch: str,
          head: str,
          message: str,
          token: hash,
          changes: list(change),
          undos: list(shape({ path: str, token: hash })),
      }),
      patch: variant('patch', { patch: str }),
      done: variant('done', {}),
  };
  function parse(schemas, value) {
      const key = str(record(value).action);
      if (!Object.hasOwn(schemas, key))
          invalid();
      return schemas[key](value);
  }
  exports.workspaceInput = { parse: (x) => parse(inputs, x) };
  exports.workspaceResult = { parse: (x) => parse(outputs, x) };
  exports.spaces = ['amount', 'all', 'eol', 'cr'];
  function parseSpace(value) {
      return exports.spaces.find((s) => s === value) ?? invalid();
  }

  }),
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.MAX_AVATAR_BATCH = exports.MAX_PUSH_TAG_REMOTES = exports.COMMIT_HASH_PATTERN = exports.MAX_BRANCH_FILTER = exports.MAX_SEARCH_COMMITS = exports.MAX_COMMITS = exports.WORKTREE_HASH = exports.MAX_REPOSITORY_PATH_LENGTH = exports.MAX_ADDED_REPOSITORIES = exports.MAX_REPOSITORY_SCAN_DEPTH = void 0;
  exports.validGitGraphSnapshot = validGitGraphSnapshot;
  exports.isRepositoryPath = isRepositoryPath;
  exports.normalizeRepositoryPath = normalizeRepositoryPath;
  exports.repositoryId = repositoryId;
  exports.isRepositoryId = isRepositoryId;
  exports.parseRepositoryId = parseRepositoryId;
  exports.repositoryIgnoreKey = repositoryIgnoreKey;
  exports.stashOrdinalFromSelector = stashOrdinalFromSelector;
  exports.branchRef = branchRef;
  exports.localBranchNameFromRef = localBranchNameFromRef;
  exports.remoteTrackingNameFromRef = remoteTrackingNameFromRef;
  exports.localBranchRefFromName = localBranchRefFromName;
  exports.tagNameFromRef = tagNameFromRef;
  exports.tagRefFromName = tagRefFromName;
  /** Cross-field rules shared by both graph snapshot decoders. */
  function validGitGraphSnapshot(snapshot) {
      if (snapshot.state === 'not-git') {
          return snapshot.head === null && snapshot.branch === null && snapshot.remotes.length === 0
              && snapshot.branches.length === 0 && snapshot.commits.length === 0 && !snapshot.workingTree.changed
              && !snapshot.hasMore && !snapshot.searchTruncated && snapshot.focus === undefined;
      }
      if (snapshot.state === 'empty' && (snapshot.commits.length !== 0 || snapshot.hasMore))
          return false;
      const branches = new Set();
      for (const branch of snapshot.branches) {
          const ref = branchRef(branch);
          if (branches.has(ref) || (branch.isCurrent && (branch.kind !== 'local' || branch.name !== snapshot.branch || branch.hash !== snapshot.head)))
              return false;
          branches.add(ref);
      }
      const commits = new Set();
      for (const commit of snapshot.commits) {
          if (commits.has(commit.hash) || commit.isHead !== (commit.hash === snapshot.head))
              return false;
          commits.add(commit.hash);
      }
      return true;
  }
  exports.MAX_REPOSITORY_SCAN_DEPTH = 5;
  exports.MAX_ADDED_REPOSITORIES = 100;
  exports.MAX_REPOSITORY_PATH_LENGTH = 1024;
  /** One relative repository path, independent of the host platform separator. */
  function isRepositoryPath(path) {
      if (path.length === 0 || path.length > exports.MAX_REPOSITORY_PATH_LENGTH)
          return false;
      if (path.includes('\\') || path.includes('\u0000') || path.startsWith('/') || /^[A-Za-z]:/u.test(path))
          return false;
      return !path.split('/').some(part => part === '' || part === '.' || part === '..');
  }
  /** Normalize one user-entered workspace-relative path, or reject it. */
  function normalizeRepositoryPath(value) {
      const path = value.trim().replace(/\\/gu, '/');
      return isRepositoryPath(path) ? path : null;
  }
  function repositoryId(kind, path) {
      return `${kind === 'submodule' ? 'sub' : 'ws'}:${path}`;
  }
  function isRepositoryId(id) {
      return parseRepositoryId(id) !== null;
  }
  function parseRepositoryId(id) {
      if (id.startsWith('sub:')) {
          const path = id.slice(4);
          return isRepositoryPath(path) ? { kind: 'submodule', path } : null;
      }
      if (id.startsWith('ws:')) {
          const path = id.slice(3);
          return isRepositoryPath(path) ? { kind: 'workspace', path } : null;
      }
      return null;
  }
  /** A persisted ignore slot can also name the session's main repository. */
  function repositoryIgnoreKey(id) {
      return id ?? 'main';
  }
  /** Sentinel hash for the actual on-disk working-tree side of a comparison. */
  exports.WORKTREE_HASH = 'WORKTREE';
  /** Upper bound for persisted graph metadata in one tool result. */
  exports.MAX_COMMITS = 2000;
  /** Search resource budget, independent of the number of matches displayed. */
  exports.MAX_SEARCH_COMMITS = exports.MAX_COMMITS;
  /** Upper bound on exact branch names accepted in one query. */
  exports.MAX_BRANCH_FILTER = 64;
  exports.COMMIT_HASH_PATTERN = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/iu;
  /** Git's %gD supplies the full reflog selector when listing refs/stash. */
  function stashOrdinalFromSelector(selector) {
      const match = /^refs\/stash@\{(0|[1-9]\d*)\}$/u.exec(selector);
      if (!match)
          return null;
      const ordinal = Number(match[1]);
      return Number.isSafeInteger(ordinal) ? ordinal : null;
  }
  function branchRef(branch) {
      return `refs/${branch.kind === 'local' ? 'heads' : 'remotes'}/${branch.name}`;
  }
  /**
   * Return the exact short name for a full local-branch ref, or null when the
   * ref is not a syntactically valid name under refs/heads, or uses an
   * option-like/ambiguous short name such as `-`, `@`, or exact uppercase `HEAD`. Git still
   * verifies that the ref exists and is direct; this guard keeps the write request
   * inside that namespace before any command or repository is selected.
   */
  function localBranchNameFromRef(ref) {
      if (!ref.startsWith('refs/heads/'))
          return null;
      const name = ref.slice('refs/heads/'.length);
      if (name.length === 0 || name.startsWith('-') || name === '@' || name === 'HEAD'
          || /[\u0000-\u0020\u007f~^:?*\[\\]/u.test(name)
          || name.includes('//') || name.includes('..') || name.includes('@{'))
          return null;
      for (const component of name.split('/')) {
          if (component.length === 0 || component.startsWith('.') || component.endsWith('.lock'))
              return null;
      }
      return name;
  }
  /**
   * Return the short name for an exact remote-tracking ref, or null when the ref
   * is outside `refs/remotes/` or is not a valid, non-option-like ref name. The
   * Host still verifies that the ref exists and is direct; this keeps a write
   * request inside the tracking namespace before a process starts.
   */
  function remoteTrackingNameFromRef(ref) {
      if (!ref.startsWith('refs/remotes/'))
          return null;
      const name = ref.slice('refs/remotes/'.length);
      if (name.length === 0 || name === '@' || /[\u0000-\u0020\u007f~^:?*[\\]/u.test(name)
          || name.includes('//') || name.includes('..') || name.includes('@{'))
          return null;
      for (const component of name.split('/')) {
          if (component.length === 0 || component.startsWith('.') || component.endsWith('.lock'))
              return null;
      }
      return name;
  }
  /** Translate a short local branch name into its exact full ref. */
  function localBranchRefFromName(name) {
      if (name.length === 0)
          return null;
      const ref = `refs/heads/${name}`;
      return localBranchNameFromRef(ref) === name ? ref : null;
  }
  /**
   * Return the exact short name for a full tag ref, or null when it is not a
   * syntactically valid ref under refs/tags. Tag names are otherwise preserved
   * byte for byte, including Unicode and slashes; an option-like leading dash is
   * rejected so it can never become a command-line option.
   */
  function tagNameFromRef(ref) {
      if (!ref.startsWith('refs/tags/'))
          return null;
      const name = ref.slice('refs/tags/'.length);
      if (name.length === 0 || name.startsWith('-') || name.endsWith('.')
          || /[\u0000-\u0020\u007f~^:?*\[\\]/u.test(name)
          || name.includes('//') || name.includes('..') || name.includes('@{'))
          return null;
      for (const component of name.split('/')) {
          if (component.length === 0 || component.startsWith('.') || component.endsWith('.lock'))
              return null;
      }
      return name;
  }
  /** Translate a short tag name into its exact full ref. */
  function tagRefFromName(name) {
      if (name.length === 0)
          return null;
      const ref = `refs/tags/${name}`;
      return tagNameFromRef(ref) === name ? ref : null;
  }
  /** Upper bound on remotes attempted for one confirmed tag push. */
  exports.MAX_PUSH_TAG_REMOTES = 32;
  /** Avatar reads are bound to actual commit authors in the current workspace. */
  exports.MAX_AVATAR_BATCH = 24;

  }),
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.gitGraphDeleteTagInvocation = exports.gitGraphAddTagInvocation = exports.gitGraphCreateBranchInvocation = exports.gitGraphTrackingCheckoutInvocation = exports.gitGraphCheckoutCommitInvocation = exports.gitGraphRemoteOperationInvocation = exports.gitGraphWorkspaceInvocation = exports.gitGraphCheckoutInvocation = exports.gitGraphMetadataInvocation = exports.gitGraphCompareInvocation = exports.gitGraphWorkingTreeFileInvocation = exports.gitGraphWorkingTreeInvocation = exports.gitGraphWatchInvocation = exports.gitGraphFileDiffInvocation = exports.gitGraphFileInvocation = exports.gitGraphReadCommitInvocation = exports.gitGraphInvocation = exports.gitGraphAddRepositoryInvocation = exports.gitGraphAvatarResultSchema = exports.gitGraphAvatarRequestSchema = exports.gitGraphAddRepositoryResultSchema = exports.gitGraphAddRepositoryRequestSchema = exports.gitGraphRepositoriesRequestSchema = exports.gitGraphRepositoriesSchema = exports.gitGraphMetadataSchema = exports.gitGraphTrackingCheckoutResultSchema = exports.gitGraphTrackingCheckoutRequestSchema = exports.gitGraphRenameBranchResultSchema = exports.gitGraphRenameBranchRequestSchema = exports.gitGraphPushTagResultSchema = exports.gitGraphPushTagRequestSchema = exports.gitGraphAddTagResultSchema = exports.gitGraphAddTagRequestSchema = exports.gitGraphCreateBranchResultSchema = exports.gitGraphCreateBranchRequestSchema = exports.gitGraphCheckoutResultSchema = exports.gitGraphCheckoutRequestSchema = exports.gitGraphCompareResultSchema = exports.gitGraphCompareRequestSchema = exports.gitGraphWorkingTreeFileRequestSchema = exports.gitGraphWorkingTreeChangesSchema = exports.gitGraphFileDiffSchema = exports.gitGraphFileContentSchema = exports.gitGraphFileDiffRequestSchema = exports.gitGraphFileRequestSchema = exports.gitGraphCommitDetailsSchema = exports.gitGraphCommitRequestSchema = exports.gitGraphSnapshotSchema = exports.gitGraphQuerySchema = exports.TYPERT_PACKAGE = void 0;
  exports.gitGraphDescriptors = exports.gitGraphRenameBranchInvocation = exports.gitGraphPushTagInvocation = exports.gitGraphArchiveTagInvocation = void 0;
  exports.validFileText = validFileText;
  exports.createGitGraphInvocation = createGitGraphInvocation;
  const workspace_contract_ts_1 = require(0);
  const domain_ts_1 = require(1);
  // Namespace for this package's Remote contributions. It equals the npm package
  // name: scripts/verify-package.mjs asserts TYPERT_REMOTE.package === manifest.name.
  exports.TYPERT_PACKAGE = '@whiteplusms/dsh-git-graph';
  const SESSION_ID_TYPE = '@deepseek-ai/dsh-session/types#SessionId';
  function fail(path, expected) {
      throw new TypeError(`Git Graph Remote: ${path} must be ${expected}`);
  }
  function objectAt(value, path) {
      if (typeof value !== 'object' || value === null || Array.isArray(value))
          fail(path, 'an object');
      return value;
  }
  function rejectUnknown(value, allowed, path) {
      const allowedSet = new Set(allowed);
      for (const key of Object.keys(value)) {
          if (!allowedSet.has(key))
              fail(`${path}.${key}`, 'a supported field');
      }
  }
  function stringAt(value, path) {
      if (typeof value !== 'string')
          fail(path, 'a string');
      return value;
  }
  function booleanAt(value, path) {
      if (typeof value !== 'boolean')
          fail(path, 'a boolean');
      return value;
  }
  function integerAt(value, path, min, max) {
      if (!Number.isSafeInteger(value) || typeof value !== 'number' || value < min || value > max) {
          fail(path, `an integer from ${min} to ${max}`);
      }
      return value;
  }
  function nullableStringAt(value, path) {
      if (value === null)
          return null;
      return stringAt(value, path);
  }
  function arrayAt(value, path) {
      if (!Array.isArray(value))
          fail(path, 'an array');
      return value;
  }
  function refKindAt(value, path) {
      const kind = stringAt(value, path);
      if (kind === 'head' || kind === 'remote' || kind === 'tag' || kind === 'stash')
          return kind;
      fail(path, 'head, remote, tag, or stash');
  }
  function parseRef(value, path) {
      const object = objectAt(value, path);
      rejectUnknown(object, ['kind', 'name'], path);
      return {
          kind: refKindAt(object.kind, `${path}.kind`),
          name: stringAt(object.name, `${path}.name`),
      };
  }
  function parseCommit(value, path) {
      const object = objectAt(value, path);
      rejectUnknown(object, ['hash', 'parents', 'author', 'email', 'date', 'committerDate', 'subject', 'body', 'refs', 'isHead', 'headAncestor'], path);
      return {
          hash: stringAt(object.hash, `${path}.hash`),
          parents: arrayAt(object.parents, `${path}.parents`).map((parent, index) => stringAt(parent, `${path}.parents[${index}]`)),
          author: stringAt(object.author, `${path}.author`),
          email: stringAt(object.email, `${path}.email`),
          date: stringAt(object.date, `${path}.date`),
          committerDate: stringAt(object.committerDate, `${path}.committerDate`),
          subject: stringAt(object.subject, `${path}.subject`),
          ...(Object.hasOwn(object, 'body') ? { body: stringAt(object.body, `${path}.body`) } : {}),
          refs: arrayAt(object.refs, `${path}.refs`).map((ref, index) => parseRef(ref, `${path}.refs[${index}]`)),
          ...(object.headAncestor === undefined ? {} : { headAncestor: booleanAt(object.headAncestor, path + '.headAncestor') }),
          isHead: booleanAt(object.isHead, `${path}.isHead`),
      };
  }
  function parseInput(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['fileHistory', 'maxCommits', 'all', 'firstParent', 'glob', 'branches', 'hiddenRemotes', 'locate', 'search', 'reflog', 'sort', 'headAncestry'], '$');
      const result = {};
      if (object.fileHistory !== undefined) {
          const file = objectAt(object.fileHistory, '$.fileHistory');
          rejectUnknown(file, ['path', 'hash'], '$.fileHistory');
          result.fileHistory = { path: stringAt(file.path, '$.fileHistory.path'), hash: hashStringAt(file.hash, '$.fileHistory.hash') };
      }
      if (Object.hasOwn(object, 'maxCommits'))
          result.maxCommits = integerAt(object.maxCommits, '$.maxCommits', 1, domain_ts_1.MAX_COMMITS);
      if (Object.hasOwn(object, 'all'))
          result.all = booleanAt(object.all, '$.all');
      if (Object.hasOwn(object, 'firstParent'))
          result.firstParent = booleanAt(object.firstParent, '$.firstParent');
      if (Object.hasOwn(object, 'glob')) {
          result.glob = arrayAt(object.glob, '$.glob').map((item, index) => stringAt(item, `$.glob[${index}]`));
          if (result.glob.length > domain_ts_1.MAX_BRANCH_FILTER)
              fail('$.glob', `at most ${domain_ts_1.MAX_BRANCH_FILTER} patterns`);
      }
      if (Object.hasOwn(object, 'hiddenRemotes'))
          result.hiddenRemotes = stringListAt(object.hiddenRemotes, '$.hiddenRemotes');
      if (Object.hasOwn(object, 'branches')) {
          const branches = arrayAt(object.branches, '$.branches').map((item, index) => stringAt(item, `$.branches[${index}]`));
          if (branches.length > domain_ts_1.MAX_BRANCH_FILTER)
              fail('$.branches', `at most ${domain_ts_1.MAX_BRANCH_FILTER} branch names`);
          result.branches = branches;
      }
      if (Object.hasOwn(object, 'locate')) {
          if (object.locate !== true)
              fail('$.locate', 'the literal true');
          result.locate = true;
      }
      if (Object.hasOwn(object, 'search'))
          result.search = stringAt(object.search, '$.search');
      if (Object.hasOwn(object, 'headAncestry'))
          result.headAncestry = booleanAt(object.headAncestry, '$.headAncestry');
      if (Object.hasOwn(object, 'reflog'))
          result.reflog = booleanAt(object.reflog, '$.reflog');
      if (Object.hasOwn(object, 'sort')) {
          const sort = stringAt(object.sort, '$.sort');
          if (sort !== 'date' && sort !== 'author-date' && sort !== 'topological')
              fail('$.sort', 'date, author-date, or topological');
          result.sort = sort;
      }
      return result;
  }
  function parseBranch(value, path) {
      const object = objectAt(value, path);
      rejectUnknown(object, ['name', 'hash', 'kind', 'isCurrent', 'aliases'], path);
      const kind = stringAt(object.kind, `${path}.kind`);
      if (kind !== 'local' && kind !== 'remote')
          fail(`${path}.kind`, 'local or remote');
      return {
          name: stringAt(object.name, `${path}.name`),
          hash: stringAt(object.hash, `${path}.hash`),
          kind,
          ...(object.aliases === undefined ? {} : { aliases: stringListAt(object.aliases, path + '.aliases') }),
          isCurrent: booleanAt(object.isCurrent, `${path}.isCurrent`),
      };
  }
  function parseFocus(value) {
      const object = objectAt(value, '$.focus');
      rejectUnknown(object, ['ref', 'tip', 'search', 'glob'], '$.focus');
      return {
          ref: stringAt(object.ref, '$.focus.ref'),
          tip: nullableStringAt(object.tip, '$.focus.tip'),
          search: stringAt(object.search, '$.focus.search'),
          glob: arrayAt(object.glob, '$.focus.glob').map((pattern, index) => stringAt(pattern, `$.focus.glob[${index}]`)),
      };
  }
  function parseSnapshot(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['path', 'state', 'branch', 'head', 'remotes', 'branches', 'workingTree', 'commits', 'hasMore', 'searchTruncated', 'focus'], '$');
      const workingTree = objectAt(object.workingTree, '$.workingTree');
      rejectUnknown(workingTree, ['changed', 'summary'], '$.workingTree');
      const state = stringAt(object.state, '$.state');
      if (state !== 'not-git' && state !== 'empty' && state !== 'ready')
          fail('$.state', 'not-git, empty, or ready');
      const snapshot = {
          path: stringAt(object.path, '$.path'),
          state: state,
          branch: nullableStringAt(object.branch, '$.branch'),
          head: nullableStringAt(object.head, '$.head'),
          remotes: arrayAt(object.remotes, '$.remotes').map((remote, index) => stringAt(remote, `$.remotes[${index}]`)),
          branches: arrayAt(object.branches, '$.branches').map((branch, index) => parseBranch(branch, `$.branches[${index}]`)),
          workingTree: {
              changed: booleanAt(workingTree.changed, '$.workingTree.changed'),
              summary: stringAt(workingTree.summary, '$.workingTree.summary'),
          },
          commits: arrayAt(object.commits, '$.commits').map((commit, index) => parseCommit(commit, `$.commits[${index}]`)),
          hasMore: booleanAt(object.hasMore, '$.hasMore'),
          searchTruncated: booleanAt(object.searchTruncated, '$.searchTruncated'),
          ...(Object.hasOwn(object, 'focus') ? { focus: parseFocus(object.focus) } : {}),
      };
      if (!(0, domain_ts_1.validGitGraphSnapshot)(snapshot))
          fail('$', 'consistent graph snapshot refs and commits');
      return snapshot;
  }
  /** Strict wire schemas intentionally use only the Typert `.parse()` contract. */
  exports.gitGraphQuerySchema = { parse: parseInput };
  exports.gitGraphSnapshotSchema = { parse: parseSnapshot };
  const sessionIdSchema = { parse: value => stringAt(value, '$.agentId') };
  /* ------------------------------------------------------------------ *
   * On-demand detail DTO schemas (strict, parse-only).
   * ------------------------------------------------------------------ */
  function hashStringAt(value, path) {
      const text = stringAt(value, path);
      if (!domain_ts_1.COMMIT_HASH_PATTERN.test(text))
          fail(path, 'a full 40- or 64-character commit hash');
      return text;
  }
  /**
   * The Host validates UTF-8 from raw bytes. A valid replacement character is
   * ordinary text. Enforce the same result contract on both Typert faces.
   */
  function validFileText(value) {
      return value.kind === 'text' ? value.text !== null && !value.text.includes('\u0000') && !value.truncated : value.text === null;
  }
  function parseFileChange(value, path) {
      const object = objectAt(value, path);
      rejectUnknown(object, ['type', 'oldPath', 'newPath', 'additions', 'deletions'], path);
      const type = stringAt(object.type, `${path}.type`);
      if (type !== 'A' && type !== 'M' && type !== 'D' && type !== 'R' && type !== 'T' && type !== 'U') {
          fail(`${path}.type`, 'A, M, D, R, T, or U');
      }
      return {
          type,
          oldPath: stringAt(object.oldPath, `${path}.oldPath`),
          newPath: stringAt(object.newPath, `${path}.newPath`),
          additions: nullableIntAt(object.additions, `${path}.additions`),
          deletions: nullableIntAt(object.deletions, `${path}.deletions`),
      };
  }
  function nullableIntAt(value, path) {
      if (value === null)
          return null;
      if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0)
          fail(path, 'a non-negative integer or null');
      return value;
  }
  function parseSignature(value, path) {
      if (value === null)
          return null;
      const object = objectAt(value, path);
      rejectUnknown(object, ['status', 'key', 'signer'], path);
      const status = stringAt(object.status, `${path}.status`);
      if (!/^[GUXRYEB]$/u.test(status))
          fail(`${path}.status`, 'G, U, X, Y, R, E, or B');
      return {
          status: status,
          key: nullableStringAt(object.key, `${path}.key`),
          signer: nullableStringAt(object.signer, `${path}.signer`),
      };
  }
  function parseCommitDetails(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['hash', 'parents', 'author', 'authorEmail', 'committer', 'committerEmail', 'timestamps', 'signature', 'body', 'fileChanges', 'inspection'], '$');
      const timestamps = objectAt(object.timestamps, '$.timestamps');
      rejectUnknown(timestamps, ['authorDate', 'committerDate'], '$.timestamps');
      return {
          hash: stringAt(object.hash, '$.hash'),
          parents: arrayAt(object.parents, '$.parents').map((parent, index) => stringAt(parent, `$.parents[${index}]`)),
          author: stringAt(object.author, '$.author'),
          authorEmail: stringAt(object.authorEmail, '$.authorEmail'),
          committer: stringAt(object.committer, '$.committer'),
          committerEmail: stringAt(object.committerEmail, '$.committerEmail'),
          timestamps: {
              authorDate: stringAt(timestamps.authorDate, '$.timestamps.authorDate'),
              committerDate: stringAt(timestamps.committerDate, '$.timestamps.committerDate'),
          },
          signature: parseSignature(object.signature, '$.signature'),
          body: stringAt(object.body, '$.body'),
          fileChanges: arrayAt(object.fileChanges, '$.fileChanges').map((entry, index) => parseFileChange(entry, `$.fileChanges[${index}]`)),
          ...(Object.hasOwn(object, 'inspection') ? { inspection: parseInspection(object.inspection) } : {}),
      };
  }
  function parseCommitRequest(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['hash', 'relationsOnly'], '$');
      return {
          hash: hashStringAt(object.hash, '$.hash'),
          ...(object.relationsOnly === undefined ? {} : { relationsOnly: booleanAt(object.relationsOnly, '$.relationsOnly') }),
      };
  }
  function parseFileRequest(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['hash', 'path'], '$');
      const hash = stringAt(object.hash, '$.hash');
      if (hash !== domain_ts_1.WORKTREE_HASH && !domain_ts_1.COMMIT_HASH_PATTERN.test(hash))
          fail('$.hash', 'a full 40- or 64-character commit hash or WORKTREE');
      return { hash, path: stringAt(object.path, '$.path') };
  }
  /** File diffs accept an explicit base; blob reads remain hash/path-only. */
  function parseFileDiffRequest(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['hash', 'path', 'baseHash', 'contextLines', 'whitespace'], '$');
      return {
          ...(object.whitespace === undefined ? {} : { whitespace: (0, workspace_contract_ts_1.parseSpace)(object.whitespace) }),
          ...(object.contextLines === undefined ? {} : { contextLines: integerAt(object.contextLines, '$.contextLines', 3, 500) }),
          hash: hashStringAt(object.hash, '$.hash'),
          path: stringAt(object.path, '$.path'),
          ...(object.baseHash === undefined ? {} : { baseHash: hashStringAt(object.baseHash, '$.baseHash') }),
      };
  }
  function parseCompareRequest(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['baseHash', 'targetHash'], '$');
      const targetHash = stringAt(object.targetHash, '$.targetHash');
      if (targetHash !== domain_ts_1.WORKTREE_HASH && !domain_ts_1.COMMIT_HASH_PATTERN.test(targetHash)) {
          fail('$.targetHash', 'a full commit hash or WORKTREE');
      }
      return { baseHash: hashStringAt(object.baseHash, '$.baseHash'), targetHash };
  }
  function parseFileContent(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['hash', 'path', 'kind', 'text', 'size', 'truncated'], '$');
      const kind = stringAt(object.kind, '$.kind');
      if (kind !== 'text' && kind !== 'binary')
          fail('$.kind', 'text or binary');
      const text = object.text === null ? null : stringAt(object.text, '$.text');
      const truncated = booleanAt(object.truncated, '$.truncated');
      if (!validFileText({ kind, text, truncated }))
          fail('$.text', 'text content consistent with kind and truncation');
      return {
          hash: stringAt(object.hash, '$.hash'),
          path: stringAt(object.path, '$.path'),
          kind,
          text,
          size: integerAt(object.size, '$.size', 0, Number.MAX_SAFE_INTEGER),
          truncated,
      };
  }
  function parseDiffLine(value, path) {
      const object = objectAt(value, path);
      rejectUnknown(object, ['type', 'content', 'oldLine', 'newLine'], path);
      const type = stringAt(object.type, `${path}.type`);
      if (type !== 'context' && type !== 'added' && type !== 'removed')
          fail(`${path}.type`, 'context, added, or removed');
      return {
          type,
          content: stringAt(object.content, `${path}.content`),
          oldLine: nullableIntAt(object.oldLine, `${path}.oldLine`),
          newLine: nullableIntAt(object.newLine, `${path}.newLine`),
      };
  }
  function parseFileDiff(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['hash', 'path', 'oldPath', 'status', 'binary', 'additions', 'deletions', 'hunks'], '$');
      const status = stringAt(object.status, '$.status');
      if (status !== 'A' && status !== 'M' && status !== 'D' && status !== 'R' && status !== 'T' && status !== 'U')
          fail('$.status', 'A, M, D, R, T, or U');
      return {
          hash: stringAt(object.hash, '$.hash'),
          path: stringAt(object.path, '$.path'),
          oldPath: stringAt(object.oldPath, '$.oldPath'),
          status,
          binary: booleanAt(object.binary, '$.binary'),
          additions: integerAt(object.additions, '$.additions', 0, Number.MAX_SAFE_INTEGER),
          deletions: integerAt(object.deletions, '$.deletions', 0, Number.MAX_SAFE_INTEGER),
          hunks: arrayAt(object.hunks, '$.hunks').map((entry, index) => {
              const path = `$.hunks[${index}]`;
              const hunk = objectAt(entry, path);
              rejectUnknown(hunk, ['header', 'lines'], path);
              return { header: stringAt(hunk.header, `${path}.header`),
                  lines: arrayAt(hunk.lines, `${path}.lines`).map((line, lineIndex) => parseDiffLine(line, `${path}.lines[${lineIndex}]`)) };
          }),
      };
  }
  function parseWorkingTreeChanges(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['changes'], '$');
      return {
          changes: arrayAt(object.changes, '$.changes').map((entry, index) => parseFileChange(entry, `$.changes[${index}]`)),
      };
  }
  function parseWorkingTreeFileRequest(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['path', 'baseHash', 'oldPath', 'contextLines', 'whitespace'], '$');
      return {
          ...(object.whitespace === undefined ? {} : { whitespace: (0, workspace_contract_ts_1.parseSpace)(object.whitespace) }),
          ...(object.contextLines === undefined ? {} : { contextLines: integerAt(object.contextLines, '$.contextLines', 3, 500) }),
          path: stringAt(object.path, '$.path'),
          ...(object.baseHash === undefined ? {} : { baseHash: hashStringAt(object.baseHash, '$.baseHash') }),
          ...(object.oldPath === undefined ? {} : { oldPath: stringAt(object.oldPath, '$.oldPath') }),
      };
  }
  function stringListAt(value, path) {
      return arrayAt(value, path).map((entry, index) => stringAt(entry, `${path}[${index}]`));
  }
  function parseInspection(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['hash', 'commit', 'rows', 'parents', 'children', 'head', 'branches', 'tags', 'stashes', 'shallow', 'complete', 'unreachable'], '$');
      return {
          hash: stringAt(object.hash, '$.hash'),
          commit: parseCommit(object.commit, '$.commit'),
          rows: arrayAt(object.rows, '$.rows').map((entry, index) => parseCommit(entry, `$.rows[${index}]`)),
          parents: stringListAt(object.parents, '$.parents'),
          children: stringListAt(object.children, '$.children'),
          head: booleanAt(object.head, '$.head'),
          branches: stringListAt(object.branches, '$.branches'),
          tags: stringListAt(object.tags, '$.tags'),
          stashes: stringListAt(object.stashes, '$.stashes'),
          shallow: booleanAt(object.shallow, '$.shallow'),
          complete: booleanAt(object.complete, '$.complete'),
          unreachable: booleanAt(object.unreachable, '$.unreachable'),
      };
  }
  function parseCompareResult(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['baseHash', 'targetHash', 'changes'], '$');
      return {
          baseHash: stringAt(object.baseHash, '$.baseHash'),
          targetHash: stringAt(object.targetHash, '$.targetHash'),
          changes: arrayAt(object.changes, '$.changes').map((entry, index) => parseFileChange(entry, `$.changes[${index}]`)),
      };
  }
  function remoteConfig(value) {
      const o = objectAt(value, 'remote');
      rejectUnknown(o, ['name', 'url', 'pushUrl'], 'remote');
      return { name: stringAt(o.name, 'name'), url: nullableStringAt(o.url, 'url'), pushUrl: nullableStringAt(o.pushUrl, 'pushUrl') };
  }
  function stashTarget(o) {
      const selector = stringAt(o.selector, 'selector');
      if ((0, domain_ts_1.stashOrdinalFromSelector)(selector) === null)
          return fail('selector', 'an exact stash reflog selector');
      return { selector, hash: hashStringAt(o.hash, 'hash') };
  }
  const remoteActionSchema = { parse(value) {
          const o = objectAt(value, '$');
          const action = o.action;
          switch (action) {
              case 'list':
                  rejectUnknown(o, ['action'], '$');
                  return { action };
              case 'add':
                  rejectUnknown(o, ['action', 'remote', 'fetch'], '$');
                  return { action, remote: remoteConfig(o.remote), fetch: booleanAt(o.fetch, 'fetch') };
              case 'edit':
                  rejectUnknown(o, ['action', 'remote', 'previous'], '$');
                  return { action, remote: remoteConfig(o.remote), previous: remoteConfig(o.previous) };
              case 'prune':
              case 'remove':
                  rejectUnknown(o, ['action', 'name'], '$');
                  return { action, name: stringAt(o.name, 'name') };
              case 'dropStash':
                  rejectUnknown(o, ['action', 'selector', 'hash'], '$');
                  return { action, ...stashTarget(o) };
              case 'branchFromStash': {
                  rejectUnknown(o, ['action', 'selector', 'hash', 'branch'], '$');
                  const branch = stringAt(o.branch, 'branch');
                  if (!(0, domain_ts_1.localBranchRefFromName)(branch))
                      return fail('branch', 'a valid branch name');
                  return { action, ...stashTarget(o), branch };
              }
              case 'popStash':
              case 'applyStash':
                  rejectUnknown(o, ['action', 'selector', 'hash', 'reinstateIndex'], '$');
                  return { action, ...stashTarget(o), reinstateIndex: booleanAt(o.reinstateIndex, 'reinstateIndex') };
              case 'pushStash':
                  rejectUnknown(o, ['action', 'message', 'includeUntracked'], '$');
                  return { action, message: stringAt(o.message, 'message'), includeUntracked: booleanAt(o.includeUntracked, 'includeUntracked') };
              case 'cherryPick':
              case 'revert': {
                  rejectUnknown(o, ['action', 'currentBranch', 'expectedHead', 'commitHash', 'parentIndex', ...(action === 'cherryPick' ? ['recordOrigin', 'noCommit'] : [])], '$');
                  const target = { ...mergeDestination(o), commitHash: hashStringAt(o.commitHash, 'commitHash'), parentIndex: integerAt(o.parentIndex, 'parentIndex', 0, Number.MAX_SAFE_INTEGER) };
                  return action === 'revert' ? { action, ...target } : { action, ...target, recordOrigin: booleanAt(o.recordOrigin, 'recordOrigin'), noCommit: booleanAt(o.noCommit, 'noCommit') };
              }
              case 'recoverReplay': {
                  rejectUnknown(o, ['action', 'currentBranch', 'expectedHead', 'commitHash', 'kind', 'step'], '$');
                  if (o.step !== 'continue' && o.step !== 'skip' && o.step !== 'abort')
                      return fail('step', 'continue, skip or abort');
                  return { action, ...mergeDestination(o), commitHash: hashStringAt(o.commitHash, 'commitHash'), kind: replayKind(o.kind), step: o.step };
              }
              case 'continueMerge':
              case 'abortMerge':
                  rejectUnknown(o, ['action', 'currentBranch', 'expectedHead', 'mergeHead'], '$');
                  return { action, ...mergeDestination(o), mergeHead: hashStringAt(o.mergeHead, 'mergeHead') };
              case 'merge': {
                  rejectUnknown(o, ['action', 'source', 'sourceHash', 'currentBranch', 'expectedHead', 'createNewCommit', 'squash', 'noCommit'], '$');
                  const source = stringAt(o.source, 'source'), sourceHash = hashStringAt(o.sourceHash, 'sourceHash');
                  if (source !== sourceHash && !(0, domain_ts_1.localBranchNameFromRef)(source) && !(0, domain_ts_1.remoteTrackingNameFromRef)(source))
                      return fail('source', 'a branch ref or the selected commit');
                  return { action, ...mergeDestination(o), source, sourceHash, createNewCommit: booleanAt(o.createNewCommit, 'createNewCommit'),
                      squash: booleanAt(o.squash, 'squash'), noCommit: booleanAt(o.noCommit, 'noCommit') };
              }
              case 'pullBranch': {
                  rejectUnknown(o, ['action', 'name', 'branch', 'currentBranch', 'expectedHead', 'createNewCommit', 'squash'], '$');
                  const branch = stringAt(o.branch, 'branch'), currentBranch = nullableStringAt(o.currentBranch, 'currentBranch');
                  if (!(0, domain_ts_1.localBranchRefFromName)(branch) || (currentBranch !== null && !(0, domain_ts_1.localBranchRefFromName)(currentBranch)))
                      return fail('branch', 'a valid branch name');
                  return { action, name: stringAt(o.name, 'name'), branch, currentBranch, expectedHead: hashStringAt(o.expectedHead, 'expectedHead'),
                      createNewCommit: booleanAt(o.createNewCommit, 'createNewCommit'), squash: booleanAt(o.squash, 'squash') };
              }
              case 'pushBranch': {
                  rejectUnknown(o, ['action', 'branch', 'expectedLocalHash', 'remotes', 'setUpstream'], '$');
                  const branch = stringAt(o.branch, 'branch');
                  if ((0, domain_ts_1.localBranchRefFromName)(branch) === null)
                      return fail('branch', 'a valid local branch name');
                  return { action, branch, expectedLocalHash: hashStringAt(o.expectedLocalHash, 'expectedLocalHash'),
                      remotes: arrayAt(o.remotes, 'remotes').map(value => stringAt(value, 'remote')), setUpstream: booleanAt(o.setUpstream, 'setUpstream') };
              }
              case 'fetchBranch': {
                  rejectUnknown(o, ['action', 'name', 'branch', 'expectedLocalHash', 'force'], '$');
                  const branch = stringAt(o.branch, 'branch');
                  if ((0, domain_ts_1.localBranchRefFromName)(branch) === null)
                      return fail('branch', 'a valid local branch name');
                  return { action, name: stringAt(o.name, 'name'), branch, expectedLocalHash: hashStringAt(o.expectedLocalHash, 'expectedLocalHash'), force: booleanAt(o.force, 'force') };
              }
              case 'fetch':
                  rejectUnknown(o, ['action', 'name', 'prune', 'pruneTags'], '$');
                  return { action, name: nullableStringAt(o.name, 'name'), prune: booleanAt(o.prune, 'prune'), pruneTags: booleanAt(o.pruneTags, 'pruneTags') };
              default: return fail('action', 'a remote operation');
          }
      } };
  function replayKind(value) {
      if (value === 'revert' || value === 'cherryPick')
          return value;
      return fail('kind', 'revert or cherryPick');
  }
  function mergeDestination(o) {
      const currentBranch = nullableStringAt(o.currentBranch, 'currentBranch');
      if (currentBranch !== null && !(0, domain_ts_1.localBranchRefFromName)(currentBranch))
          return fail('currentBranch', 'a valid local branch');
      return { currentBranch, expectedHead: hashStringAt(o.expectedHead, 'expectedHead') };
  }
  const remoteSettingsSchema = { parse(value) {
          const o = objectAt(value, '$');
          rejectUnknown(o, ['remotes', 'fetchAndPrune', 'fetchAndPruneTags', 'prune', 'pruneTags', 'forceFetch', 'showFetchIntoLocalBranch', 'pushDefaults', 'showPushBranch', 'showPullBranch', 'pullNoFastForward', 'pullSquash', 'pullResult', 'merge', 'activeMerge', 'mergeResult', 'replay', 'activeReplay', 'stash'], '$');
          const pushDefaults = arrayAt(o.pushDefaults, 'pushDefaults').map(value => {
              const item = objectAt(value, 'pushDefault');
              rejectUnknown(item, ['branch', 'remote'], 'pushDefault');
              return { branch: nullableStringAt(item.branch, 'branch'), remote: stringAt(item.remote, 'remote') };
          });
          const stashFlags = objectAt(o.stash, 'stash');
          rejectUnknown(stashFlags, ['spaceSubstitution', 'applyStash', 'copyName', 'dropStash', 'popStash', 'branchFromStash', 'copyHash', 'applyIndex', 'popIndex', 'save', 'includeUntracked'], 'stash');
          const spaceSubstitution = nullableStringAt(stashFlags.spaceSubstitution, 'spaceSubstitution');
          if (spaceSubstitution !== null && spaceSubstitution !== '-' && spaceSubstitution !== '_')
              return fail('spaceSubstitution', 'hyphen, underscore or null');
          const stash = {
              spaceSubstitution,
              branchFromStash: booleanAt(stashFlags.branchFromStash, 'branchFromStash'),
              popStash: booleanAt(stashFlags.popStash, 'popStash'),
              dropStash: booleanAt(stashFlags.dropStash, 'dropStash'),
              applyStash: booleanAt(stashFlags.applyStash, 'applyStash'), copyName: booleanAt(stashFlags.copyName, 'copyName'),
              popIndex: booleanAt(stashFlags.popIndex, 'popIndex'),
              copyHash: booleanAt(stashFlags.copyHash, 'copyHash'), applyIndex: booleanAt(stashFlags.applyIndex, 'applyIndex'),
              save: booleanAt(stashFlags.save, 'save'), includeUntracked: booleanAt(stashFlags.includeUntracked, 'includeUntracked')
          };
          const flags = objectAt(o.replay, 'replay');
          rejectUnknown(flags, ['cherryPick', 'revert', 'recordOrigin', 'noCommit'], 'replay');
          const replay = { cherryPick: booleanAt(flags.cherryPick, 'cherryPick'), revert: booleanAt(flags.revert, 'revert'),
              recordOrigin: booleanAt(flags.recordOrigin, 'recordOrigin'), noCommit: booleanAt(flags.noCommit, 'noCommit') };
          const seq = o.activeReplay === undefined ? undefined : objectAt(o.activeReplay, 'activeReplay');
          if (seq)
              rejectUnknown(seq, ['kind', 'commitHash', 'expectedHead', 'currentBranch', 'conflicts'], 'activeReplay');
          const m = objectAt(o.merge, 'merge');
          rejectUnknown(m, ['noFastForward', 'squash', 'noCommit', 'local', 'remote', 'commit'], 'merge');
          const merge = { noFastForward: booleanAt(m.noFastForward, 'noFastForward'), squash: booleanAt(m.squash, 'squash'), noCommit: booleanAt(m.noCommit, 'noCommit'),
              local: booleanAt(m.local, 'local'), remote: booleanAt(m.remote, 'remote'), commit: booleanAt(m.commit, 'commit') };
          const active = o.activeMerge === undefined ? undefined : objectAt(o.activeMerge, 'activeMerge');
          if (active)
              rejectUnknown(active, ['currentBranch', 'expectedHead', 'mergeHead', 'conflicts'], 'activeMerge');
          const result = o.mergeResult;
          if (result !== undefined && result !== 'merged' && result !== 'unchanged' && result !== 'staged')
              return fail('mergeResult', 'a merge outcome');
          const pull = o.pullResult === undefined ? undefined : objectAt(o.pullResult, 'pullResult');
          if (pull)
              rejectUnknown(pull, ['before', 'after'], 'pullResult');
          return { stash, replay, ...(seq ? { activeReplay: { ...mergeDestination(seq), commitHash: hashStringAt(seq.commitHash, 'commitHash'), kind: replayKind(seq.kind), conflicts: booleanAt(seq.conflicts, 'conflicts') } } : {}), merge, ...(result ? { mergeResult: result } : {}), ...(active ? { activeMerge: { ...mergeDestination(active), mergeHead: hashStringAt(active.mergeHead, 'mergeHead'), conflicts: booleanAt(active.conflicts, 'conflicts') } } : {}),
              ...(pull ? { pullResult: { before: hashStringAt(pull.before, 'before'), after: hashStringAt(pull.after, 'after') } } : {}),
              pullNoFastForward: booleanAt(o.pullNoFastForward, 'pullNoFastForward'), pullSquash: booleanAt(o.pullSquash, 'pullSquash'),
              showPullBranch: booleanAt(o.showPullBranch, 'showPullBranch'), pushDefaults, showPushBranch: booleanAt(o.showPushBranch, 'showPushBranch'), forceFetch: booleanAt(o.forceFetch, 'forceFetch'), showFetchIntoLocalBranch: booleanAt(o.showFetchIntoLocalBranch, 'showFetchIntoLocalBranch'), remotes: arrayAt(o.remotes, 'remotes').map(remoteConfig),
              fetchAndPrune: booleanAt(o.fetchAndPrune, 'fetchAndPrune'), fetchAndPruneTags: booleanAt(o.fetchAndPruneTags, 'fetchAndPruneTags'),
              prune: booleanAt(o.prune, 'prune'), pruneTags: booleanAt(o.pruneTags, 'pruneTags') };
      } };
  const gitGraphCommitTargetSchema = { parse(value) {
          const input = objectAt(value, '$');
          rejectUnknown(input, ['hash'], '$');
          return { hash: hashStringAt(input.hash, '$.hash') };
      } };
  function parseCheckoutRequest(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['ref'], '$');
      const ref = stringAt(object.ref, '$.ref');
      if ((0, domain_ts_1.localBranchNameFromRef)(ref) === null)
          fail('$.ref', 'a valid full refs/heads/... branch ref');
      return { ref };
  }
  function parseCheckoutResult(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['ref', 'branch', 'head', 'alreadyCurrent'], '$');
      const ref = stringAt(object.ref, '$.ref');
      const name = (0, domain_ts_1.localBranchNameFromRef)(ref);
      if (name === null)
          fail('$.ref', 'a valid full refs/heads/... branch ref');
      const branch = stringAt(object.branch, '$.branch');
      if (branch !== name)
          fail('$.branch', 'the short name of $.ref');
      return {
          ref,
          branch,
          head: hashStringAt(object.head, '$.head'),
          alreadyCurrent: booleanAt(object.alreadyCurrent, '$.alreadyCurrent'),
      };
  }
  exports.gitGraphCommitRequestSchema = { parse: parseCommitRequest };
  exports.gitGraphCommitDetailsSchema = { parse: parseCommitDetails };
  exports.gitGraphFileRequestSchema = { parse: parseFileRequest };
  exports.gitGraphFileDiffRequestSchema = { parse: parseFileDiffRequest };
  exports.gitGraphFileContentSchema = { parse: parseFileContent };
  exports.gitGraphFileDiffSchema = { parse: parseFileDiff };
  exports.gitGraphWorkingTreeChangesSchema = { parse: parseWorkingTreeChanges };
  exports.gitGraphWorkingTreeFileRequestSchema = { parse: parseWorkingTreeFileRequest };
  exports.gitGraphCompareRequestSchema = { parse: parseCompareRequest };
  exports.gitGraphCompareResultSchema = { parse: parseCompareResult };
  exports.gitGraphCheckoutRequestSchema = { parse: parseCheckoutRequest };
  exports.gitGraphCheckoutResultSchema = { parse: parseCheckoutResult };
  function parseCreateBranchRequest(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['commitHash', 'branchName', 'checkout'], '$');
      const branchName = stringAt(object.branchName, '$.branchName');
      if ((0, domain_ts_1.localBranchRefFromName)(branchName) === null)
          fail('$.branchName', 'a valid short local branch name');
      return {
          commitHash: hashStringAt(object.commitHash, '$.commitHash'),
          branchName,
          checkout: booleanAt(object.checkout, '$.checkout'),
      };
  }
  function parseCreateBranchResult(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['ref', 'branch', 'commitHash', 'head', 'checkout', 'checkedOut'], '$');
      const ref = stringAt(object.ref, '$.ref');
      const branch = (0, domain_ts_1.localBranchNameFromRef)(ref);
      if (branch === null || stringAt(object.branch, '$.branch') !== branch) {
          fail('$.branch', 'the short name of $.ref');
      }
      const checkout = booleanAt(object.checkout, '$.checkout');
      const checkedOut = booleanAt(object.checkedOut, '$.checkedOut');
      if (checkedOut && !checkout)
          fail('$.checkedOut', 'false when checkout was not requested');
      return {
          ref,
          branch,
          commitHash: hashStringAt(object.commitHash, '$.commitHash'),
          head: object.head === null ? null : hashStringAt(object.head, '$.head'),
          checkout,
          checkedOut,
      };
  }
  exports.gitGraphCreateBranchRequestSchema = { parse: parseCreateBranchRequest };
  exports.gitGraphCreateBranchResultSchema = { parse: parseCreateBranchResult };
  function parseAddTagRequest(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['commitHash', 'tagName', 'annotated', 'message', 'force', 'expectedObjectHash'], '$');
      const tagName = stringAt(object.tagName, '$.tagName');
      if ((0, domain_ts_1.tagRefFromName)(tagName) === null)
          fail('$.tagName', 'a valid short tag name');
      const annotated = booleanAt(object.annotated, '$.annotated');
      if (annotated)
          stringAt(object.message, '$.message');
      else if (Object.hasOwn(object, 'message'))
          stringAt(object.message, '$.message');
      const force = Object.hasOwn(object, 'force') ? booleanAt(object.force, '$.force') : undefined;
      const expectedObjectHash = Object.hasOwn(object, 'expectedObjectHash')
          ? hashStringAt(object.expectedObjectHash, '$.expectedObjectHash') : undefined;
      if (force === true && expectedObjectHash === undefined)
          fail('$.expectedObjectHash', 'required when force is true');
      return {
          commitHash: hashStringAt(object.commitHash, '$.commitHash'),
          tagName,
          annotated,
          ...(Object.hasOwn(object, 'message') ? { message: stringAt(object.message, '$.message') } : {}),
          ...(force === undefined ? {} : { force }),
          ...(expectedObjectHash === undefined ? {} : { expectedObjectHash }),
      };
  }
  function parseAddTagResult(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['ref', 'name', 'objectHash', 'targetHash', 'annotated'], '$');
      const ref = stringAt(object.ref, '$.ref');
      const name = (0, domain_ts_1.tagNameFromRef)(ref);
      if (name === null || stringAt(object.name, '$.name') !== name)
          fail('$.name', 'the short name of $.ref');
      return {
          ref,
          name,
          objectHash: hashStringAt(object.objectHash, '$.objectHash'),
          targetHash: hashStringAt(object.targetHash, '$.targetHash'),
          annotated: booleanAt(object.annotated, '$.annotated'),
      };
  }
  exports.gitGraphAddTagRequestSchema = { parse: parseAddTagRequest };
  exports.gitGraphAddTagResultSchema = { parse: parseAddTagResult };
  function tagTarget(object) {
      const ref = stringAt(object.ref, '$.ref');
      if ((0, domain_ts_1.tagNameFromRef)(ref) === null)
          fail('$.ref', 'a valid full tag ref');
      return { ref, objectHash: hashStringAt(object.objectHash, '$.objectHash') };
  }
  const gitGraphDeleteTagRequestSchema = { parse(value) {
          const object = objectAt(value, '$');
          rejectUnknown(object, ['ref', 'objectHash', 'remote'], '$');
          const remote = object.remote === null ? null : stringAt(object.remote, '$.remote');
          if (remote !== null && !validTagRemote(remote))
              fail('$.remote', 'a remote name');
          return { ...tagTarget(object), remote };
      } };
  const gitGraphArchiveTagRequestSchema = { parse(value) {
          const object = objectAt(value, '$');
          rejectUnknown(object, ['ref', 'objectHash', 'format'], '$');
          const format = object.format;
          if (format !== 'zip' && format !== 'tar')
              return fail('$.format', 'zip or tar');
          return { ...tagTarget(object), format };
      } };
  const gitGraphDeleteTagResultSchema = { parse(value) {
          const object = objectAt(value, '$');
          rejectUnknown(object, ['ref'], '$');
          const ref = stringAt(object.ref, '$.ref');
          if ((0, domain_ts_1.tagNameFromRef)(ref) === null)
              fail('$.ref', 'a valid full tag ref');
          return { ref };
      } };
  const gitGraphArchiveTagResultSchema = { parse(value) {
          const object = objectAt(value, '$');
          rejectUnknown(object, ['base64'], '$');
          return { base64: stringAt(object.base64, '$.base64') };
      } };
  function validTagRemote(remote) {
      return remote.length > 0 && remote.length <= 256 && !remote.startsWith('-') && !/[\u0000-\u0020\u007f]/u.test(remote);
  }
  function parsePushTagRequest(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['ref', 'objectHash', 'remotes'], '$');
      const ref = stringAt(object.ref, '$.ref');
      if ((0, domain_ts_1.tagNameFromRef)(ref) === null)
          fail('$.ref', 'a valid full refs/tags/... ref');
      const remotes = stringListAt(object.remotes, '$.remotes');
      if (remotes.length === 0 || remotes.length > domain_ts_1.MAX_PUSH_TAG_REMOTES || new Set(remotes).size !== remotes.length) {
          fail('$.remotes', `1 to ${domain_ts_1.MAX_PUSH_TAG_REMOTES} unique configured remote names`);
      }
      for (const remote of remotes) {
          if (remote.length === 0 || remote.length > 256 || remote.startsWith('-') || /[\u0000-\u0020\u007f]/u.test(remote)) {
              fail('$.remotes', 'remote names that are not URLs or command options');
          }
      }
      return { ref, objectHash: hashStringAt(object.objectHash, '$.objectHash'), remotes };
  }
  function parsePushTagResult(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['ref', 'name', 'objectHash', 'remotes'], '$');
      const ref = stringAt(object.ref, '$.ref');
      const name = (0, domain_ts_1.tagNameFromRef)(ref);
      if (name === null || stringAt(object.name, '$.name') !== name)
          fail('$.name', 'the short name of $.ref');
      return {
          ref,
          name,
          objectHash: hashStringAt(object.objectHash, '$.objectHash'),
          remotes: arrayAt(object.remotes, '$.remotes').map((entry, index) => {
              const path = `$.remotes[${index}]`;
              const result = objectAt(entry, path);
              rejectUnknown(result, ['remote', 'ok', 'reason'], path);
              const ok = booleanAt(result.ok, `${path}.ok`);
              const reason = nullableStringAt(result.reason, `${path}.reason`);
              if (ok !== (reason === null))
                  fail(`${path}.reason`, 'null exactly on success');
              return { remote: stringAt(result.remote, `${path}.remote`), ok, reason };
          }),
      };
  }
  exports.gitGraphPushTagRequestSchema = { parse: parsePushTagRequest };
  exports.gitGraphPushTagResultSchema = { parse: parsePushTagResult };
  function parseRenameBranchRequest(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['ref', 'expectedHash', 'newBranchName'], '$');
      const ref = stringAt(object.ref, '$.ref');
      if ((0, domain_ts_1.localBranchNameFromRef)(ref) === null)
          fail('$.ref', 'a valid full refs/heads/... branch ref');
      const newBranchName = stringAt(object.newBranchName, '$.newBranchName');
      if ((0, domain_ts_1.localBranchRefFromName)(newBranchName) === null)
          fail('$.newBranchName', 'a valid short local branch name');
      return {
          ref,
          expectedHash: hashStringAt(object.expectedHash, '$.expectedHash'),
          newBranchName,
      };
  }
  function parseRenameBranchResult(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['oldRef', 'ref', 'branch', 'commitHash', 'head', 'wasCurrent', 'upstream'], '$');
      const oldRef = stringAt(object.oldRef, '$.oldRef');
      if ((0, domain_ts_1.localBranchNameFromRef)(oldRef) === null)
          fail('$.oldRef', 'a valid full refs/heads/... branch ref');
      const ref = stringAt(object.ref, '$.ref');
      const branch = (0, domain_ts_1.localBranchNameFromRef)(ref);
      if (branch === null || stringAt(object.branch, '$.branch') !== branch)
          fail('$.branch', 'the short name of $.ref');
      return {
          oldRef,
          ref,
          branch,
          commitHash: hashStringAt(object.commitHash, '$.commitHash'),
          head: object.head === null ? null : hashStringAt(object.head, '$.head'),
          wasCurrent: booleanAt(object.wasCurrent, '$.wasCurrent'),
          upstream: nullableStringAt(object.upstream, '$.upstream'),
      };
  }
  exports.gitGraphRenameBranchRequestSchema = { parse: parseRenameBranchRequest };
  exports.gitGraphRenameBranchResultSchema = { parse: parseRenameBranchResult };
  function parseTrackingCheckoutRequest(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['ref', 'localBranch', 'expectedHash', 'mode'], '$');
      const ref = stringAt(object.ref, '$.ref');
      if ((0, domain_ts_1.remoteTrackingNameFromRef)(ref) === null)
          fail('$.ref', 'a valid full refs/remotes/... tracking ref');
      const localBranch = stringAt(object.localBranch, '$.localBranch');
      if ((0, domain_ts_1.localBranchRefFromName)(localBranch) === null)
          fail('$.localBranch', 'a valid short local branch name');
      const mode = stringAt(object.mode, '$.mode');
      if (mode !== 'create' && mode !== 'existing')
          fail('$.mode', 'create or existing');
      return {
          ref,
          localBranch,
          expectedHash: hashStringAt(object.expectedHash, '$.expectedHash'),
          mode,
      };
  }
  function parseTrackingCheckoutResult(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['ref', 'remoteHash', 'branch', 'head', 'upstream', 'alreadyCurrent', 'created'], '$');
      const ref = stringAt(object.ref, '$.ref');
      if ((0, domain_ts_1.remoteTrackingNameFromRef)(ref) === null)
          fail('$.ref', 'a valid full refs/remotes/... tracking ref');
      const branch = stringAt(object.branch, '$.branch');
      if ((0, domain_ts_1.localBranchRefFromName)(branch) === null)
          fail('$.branch', 'a valid short local branch name');
      const upstream = nullableStringAt(object.upstream, '$.upstream');
      return {
          ref,
          remoteHash: hashStringAt(object.remoteHash, '$.remoteHash'),
          branch,
          head: hashStringAt(object.head, '$.head'),
          upstream,
          alreadyCurrent: booleanAt(object.alreadyCurrent, '$.alreadyCurrent'),
          created: booleanAt(object.created, '$.created'),
      };
  }
  exports.gitGraphTrackingCheckoutRequestSchema = { parse: parseTrackingCheckoutRequest };
  exports.gitGraphTrackingCheckoutResultSchema = { parse: parseTrackingCheckoutResult };
  /* ------------------------------------------------------------------ *
   * Repository metadata (tags + stashes) for the on-demand view.
   * ------------------------------------------------------------------ */
  function parseTagDetails(value, path) {
      if (value === null)
          return null;
      const object = objectAt(value, path);
      rejectUnknown(object, ['objectHash', 'targetHash', 'targetType', 'tagger', 'taggerEmail', 'taggerDate', 'message', 'signature'], path);
      return {
          objectHash: stringAt(object.objectHash, `${path}.objectHash`),
          ...(Object.hasOwn(object, 'targetHash') ? { targetHash: stringAt(object.targetHash, `${path}.targetHash`) } : {}),
          ...(Object.hasOwn(object, 'targetType') ? { targetType: stringAt(object.targetType, `${path}.targetType`) } : {}),
          tagger: stringAt(object.tagger, `${path}.tagger`),
          taggerEmail: stringAt(object.taggerEmail, `${path}.taggerEmail`),
          taggerDate: stringAt(object.taggerDate, `${path}.taggerDate`),
          message: stringAt(object.message, `${path}.message`),
          signature: parseSignature(object.signature, `${path}.signature`),
      };
  }
  function parseTagConfig(value, path) {
      const object = objectAt(value, path);
      rejectUnknown(object, ['dialogAddTagPushToRemote', 'dialogAddTagType', 'signTags', 'pushDefault'], path);
      const type = stringAt(object.dialogAddTagType, `${path}.dialogAddTagType`);
      if (type !== 'annotated' && type !== 'lightweight')
          fail(`${path}.dialogAddTagType`, 'annotated or lightweight');
      return {
          dialogAddTagPushToRemote: booleanAt(object.dialogAddTagPushToRemote, `${path}.dialogAddTagPushToRemote`),
          dialogAddTagType: type,
          signTags: booleanAt(object.signTags, `${path}.signTags`),
          pushDefault: nullableStringAt(object.pushDefault, `${path}.pushDefault`),
      };
  }
  function parseTag(value, path) {
      const object = objectAt(value, path);
      rejectUnknown(object, ['name', 'annotated', 'objectHash', 'targetHash', 'targetType', 'detail'], path);
      const annotated = booleanAt(object.annotated, `${path}.annotated`);
      return {
          name: stringAt(object.name, `${path}.name`),
          annotated,
          objectHash: hashStringAt(object.objectHash, `${path}.objectHash`),
          ...(Object.hasOwn(object, 'targetHash') ? { targetHash: stringAt(object.targetHash, `${path}.targetHash`) } : {}),
          ...(Object.hasOwn(object, 'targetType') ? { targetType: stringAt(object.targetType, `${path}.targetType`) } : {}),
          detail: annotated ? parseTagDetails(object.detail, `${path}.detail`) : null,
      };
  }
  function parseStash(value, path) {
      const object = objectAt(value, path);
      rejectUnknown(object, ['selector', 'hash', 'baseHash', 'untrackedFilesHash', 'author', 'email', 'date', 'message'], path);
      return {
          selector: stringAt(object.selector, `${path}.selector`),
          hash: stringAt(object.hash, `${path}.hash`),
          baseHash: stringAt(object.baseHash, `${path}.baseHash`),
          untrackedFilesHash: nullableStringAt(object.untrackedFilesHash, `${path}.untrackedFilesHash`),
          author: stringAt(object.author, `${path}.author`),
          email: stringAt(object.email, `${path}.email`),
          date: stringAt(object.date, `${path}.date`),
          message: stringAt(object.message, `${path}.message`),
      };
  }
  function parseMetadata(value) {
      const object = objectAt(value, '$');
      rejectUnknown(object, ['tags', 'stashes', 'config'], '$');
      return {
          tags: arrayAt(object.tags, '$.tags').map((entry, index) => parseTag(entry, `$.tags[${index}]`)),
          stashes: arrayAt(object.stashes, '$.stashes').map((entry, index) => parseStash(entry, `$.stashes[${index}]`)),
          config: parseTagConfig(object.config, '$.config'),
      };
  }
  exports.gitGraphMetadataSchema = { parse: parseMetadata };
  function parseRepository(value, path) {
      const object = objectAt(value, path);
      rejectUnknown(object, ['id', 'path', 'label', 'kind', 'available', 'added'], path);
      const id = nullableStringAt(object.id, `${path}.id`);
      if (id !== null && !(0, domain_ts_1.isRepositoryId)(id))
          fail(`${path}.id`, 'a validated repository identifier');
      const kind = stringAt(object.kind, `${path}.kind`);
      if (kind !== 'main' && kind !== 'submodule' && kind !== 'workspace')
          fail(`${path}.kind`, 'main, submodule, or workspace');
      const repositoryPath = stringAt(object.path, `${path}.path`);
      if (repositoryPath.length === 0)
          fail(`${path}.path`, 'a non-empty path');
      if (kind !== 'main' && !(0, domain_ts_1.isRepositoryPath)(repositoryPath))
          fail(`${path}.path`, 'a relative repository path');
      if ((kind === 'main') !== (id === null))
          fail(`${path}.id`, 'null exactly for the main repository');
      const label = stringAt(object.label, `${path}.label`);
      if (label.length === 0)
          fail(`${path}.label`, 'a non-empty label');
      return {
          id,
          path: repositoryPath,
          label,
          kind,
          available: booleanAt(object.available, `${path}.available`),
          added: booleanAt(object.added, `${path}.added`),
      };
  }
  exports.gitGraphRepositoriesSchema = { parse(value) {
          const object = objectAt(value, '$');
          rejectUnknown(object, ['workspace', 'main', 'repositories'], '$');
          const workspace = stringAt(object.workspace, '$.workspace');
          if (workspace.length === 0)
              fail('$.workspace', 'a non-empty path');
          const repositories = arrayAt(object.repositories, '$.repositories').map((item, index) => parseRepository(item, `$.repositories[${index}]`));
          const identities = new Set();
          for (const repository of repositories) {
              const identity = repository.id ?? 'main';
              if (identities.has(identity))
                  fail('$.repositories', 'unique repository identifiers');
              identities.add(identity);
          }
          const main = nullableStringAt(object.main, '$.main');
          if (main !== null && !repositories.some(repository => repository.kind === 'main' && repository.path === main)) {
              fail('$.main', 'the main repository entry');
          }
          return { workspace, main, repositories };
      } };
  exports.gitGraphRepositoriesRequestSchema = { parse(value) {
          const object = objectAt(value, '$');
          rejectUnknown(object, ['scanDepth', 'added'], '$');
          const scanDepth = integerAt(object.scanDepth, '$.scanDepth', 0, domain_ts_1.MAX_REPOSITORY_SCAN_DEPTH);
          const added = arrayAt(object.added, '$.added').map((item, index) => {
              const path = stringAt(item, `$.added[${index}]`);
              if (!(0, domain_ts_1.isRepositoryPath)(path) || path.length > domain_ts_1.MAX_REPOSITORY_PATH_LENGTH)
                  fail(`$.added[${index}]`, 'a workspace-relative repository path');
              return path;
          });
          if (added.length > domain_ts_1.MAX_ADDED_REPOSITORIES)
              fail('$.added', `at most ${domain_ts_1.MAX_ADDED_REPOSITORIES} paths`);
          return { scanDepth, added };
      } };
  exports.gitGraphAddRepositoryRequestSchema = { parse(value) {
          const object = objectAt(value, '$');
          rejectUnknown(object, ['path'], '$');
          const path = stringAt(object.path, '$.path');
          if (!(0, domain_ts_1.isRepositoryPath)(path) || path.length > domain_ts_1.MAX_REPOSITORY_PATH_LENGTH)
              fail('$.path', 'a workspace-relative repository path');
          return { path };
      } };
  exports.gitGraphAddRepositoryResultSchema = { parse(value) {
          const object = objectAt(value, '$');
          rejectUnknown(object, ['repository'], '$');
          return { repository: parseRepository(object.repository, '$.repository') };
      } };
  const repositoryScopeSchema = { parse(value) {
          const object = objectAt(value, '$');
          rejectUnknown(object, ['repository'], '$');
          const repository = nullableStringAt(object.repository, '$.repository');
          if (repository !== null && !(0, domain_ts_1.isRepositoryId)(repository))
              fail('$.repository', 'a validated repository identifier');
          return { repository };
      } };
  /** Keep repository identity separate from file paths and graph options. */
  function repositoryRequestSchema(input) {
      return { parse(value) {
              const object = objectAt(value, '$');
              rejectUnknown(object, ['repository', 'input'], '$');
              const repository = nullableStringAt(object.repository, '$.repository');
              if (repository !== null && !(0, domain_ts_1.isRepositoryId)(repository))
                  fail('$.repository', 'a validated repository identifier');
              return { repository, input: input.parse(object.input) };
          } };
  }
  exports.gitGraphAvatarRequestSchema = { parse(value) {
          const request = objectAt(value, '$');
          rejectUnknown(request, ['hashes', 'source'], '$');
          const hashes = arrayAt(request.hashes, '$.hashes').map((hash, index) => hashStringAt(hash, `$.hashes[${index}]`));
          if (hashes.length === 0 || hashes.length > domain_ts_1.MAX_AVATAR_BATCH)
              fail('$.hashes', '1 to 24 commit hashes');
          const source = stringAt(request.source, '$.source');
          if (source !== 'auto' && source !== 'gravatar')
              fail('$.source', 'auto or gravatar');
          return { hashes, source };
      } };
  exports.gitGraphAvatarResultSchema = { parse(value) {
          const result = objectAt(value, '$');
          rejectUnknown(result, ['avatars'], '$');
          const entries = arrayAt(result.avatars, '$.avatars');
          if (entries.length > domain_ts_1.MAX_AVATAR_BATCH)
              fail('$.avatars', 'at most 24 avatars');
          return { avatars: entries.map((entry, index) => {
                  const path = `$.avatars[${index}]`;
                  const avatar = objectAt(entry, path);
                  rejectUnknown(avatar, ['email', 'image', 'provider', 'unavailable'], path);
                  const email = stringAt(avatar.email, `${path}.email`);
                  const image = nullableStringAt(avatar.image, `${path}.image`);
                  const provider = nullableStringAt(avatar.provider, `${path}.provider`);
                  if (email.length > 320)
                      fail(`${path}.email`, 'at most 320 characters');
                  if (image !== null && (image.length > 100000 || !/^data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/]+=*$/u.test(image)))
                      fail(`${path}.image`, 'a bounded raster data URL');
                  if (provider !== null && provider !== 'github' && provider !== 'gravatar' && provider !== 'host')
                      fail(`${path}.provider`, 'github, gravatar, host, or null');
                  const unavailable = booleanAt(avatar.unavailable, `${path}.unavailable`);
                  if ((image === null) !== (provider === null) || (unavailable && image !== null))
                      fail(path, 'matching image and provider availability');
                  return { email, image, provider, unavailable };
              }) };
      } };
  /** Build the shared endpoint metadata with a face-specific schema runtime. */
  function createGitGraphInvocation(spec) {
      return {
          id: `${exports.TYPERT_PACKAGE}#gitGraph/${spec.method}`,
          service: 'gitGraph',
          namespace: 'gitGraph',
          method: spec.method,
          invocation: { kind: 'direct' },
          cancellation: { parameter: 'signal' },
          scope: {
              context: 'agent',
              wire: 'agentId',
          },
          parameters: [
              {
                  name: 'agent',
                  wire: 'agentId',
                  source: 'lookup',
                  lookup: 'agent',
                  codec: {
                      mode: 'strict',
                      typeSymbol: SESSION_ID_TYPE,
                      create: () => spec.schemas.sessionId,
                  },
              },
              {
                  name: 'request',
                  wire: 'request',
                  source: 'json',
                  codec: {
                      mode: 'strict',
                      typeSymbol: `${exports.TYPERT_PACKAGE}#${spec.inputSymbol}`,
                      create: () => spec.schemas.input,
                  },
              },
          ],
          result: {
              mode: 'strict',
              typeSymbol: `${exports.TYPERT_PACKAGE}#${spec.resultSymbol}`,
              create: () => spec.schemas.result,
              // Gateway unary results use these hooks; create().parse alone only
              // validates inputs. Validate both sides so DTO drift fails at the seam.
              encode: value => spec.schemas.result.parse(value),
              decode: value => spec.schemas.result.parse(value),
          },
      };
  }
  /** Client descriptors use the local parse-only schemas to keep the bundle closed. */
  const gitGraphRepositoriesInvocation = createGitGraphInvocation({
      method: 'repositories',
      inputSymbol: 'GitGraphRepositoriesRequest',
      resultSymbol: 'GitGraphRepositories',
      schemas: { input: exports.gitGraphRepositoriesRequestSchema, result: exports.gitGraphRepositoriesSchema, sessionId: sessionIdSchema },
  });
  exports.gitGraphAddRepositoryInvocation = createGitGraphInvocation({
      method: 'addRepository',
      inputSymbol: 'GitGraphAddRepositoryRequest',
      resultSymbol: 'GitGraphAddRepositoryResult',
      schemas: { input: exports.gitGraphAddRepositoryRequestSchema, result: exports.gitGraphAddRepositoryResultSchema, sessionId: sessionIdSchema },
  });
  exports.gitGraphInvocation = createGitGraphInvocation({
      method: 'read',
      inputSymbol: 'GitGraphQuery',
      resultSymbol: 'GitGraphSnapshot',
      schemas: { input: repositoryRequestSchema(exports.gitGraphQuerySchema), result: exports.gitGraphSnapshotSchema, sessionId: sessionIdSchema },
  });
  exports.gitGraphReadCommitInvocation = createGitGraphInvocation({
      method: 'readCommit',
      inputSymbol: 'GitGraphCommitRequest',
      resultSymbol: 'GitGraphCommitDetails',
      schemas: { input: repositoryRequestSchema(exports.gitGraphCommitRequestSchema), result: exports.gitGraphCommitDetailsSchema, sessionId: sessionIdSchema },
  });
  exports.gitGraphFileInvocation = createGitGraphInvocation({
      method: 'readFile',
      inputSymbol: 'GitGraphFileRequest',
      resultSymbol: 'GitGraphFileContent',
      schemas: { input: repositoryRequestSchema(exports.gitGraphFileRequestSchema), result: exports.gitGraphFileContentSchema, sessionId: sessionIdSchema },
  });
  exports.gitGraphFileDiffInvocation = createGitGraphInvocation({
      method: 'readFileDiff',
      inputSymbol: 'GitGraphFileDiffRequest',
      resultSymbol: 'GitGraphFileDiff',
      schemas: { input: repositoryRequestSchema(exports.gitGraphFileDiffRequestSchema), result: exports.gitGraphFileDiffSchema, sessionId: sessionIdSchema },
  });
  exports.gitGraphWatchInvocation = createGitGraphInvocation({
      method: 'watchRepository', inputSymbol: 'GitGraphRepositoryScope', resultSymbol: 'number',
      schemas: { input: repositoryScopeSchema, result: { parse: (value) => integerAt(value, '$', 1, Number.MAX_SAFE_INTEGER) }, sessionId: sessionIdSchema },
  });
  exports.gitGraphWorkingTreeInvocation = createGitGraphInvocation({
      method: 'readWorkingTree', inputSymbol: 'GitGraphRepositoryScope', resultSymbol: 'GitGraphWorkingTreeChanges',
      schemas: { input: repositoryScopeSchema, result: exports.gitGraphWorkingTreeChangesSchema, sessionId: sessionIdSchema },
  });
  exports.gitGraphWorkingTreeFileInvocation = createGitGraphInvocation({
      method: 'readWorkingTreeFile',
      inputSymbol: 'GitGraphWorkingTreeFileRequest',
      resultSymbol: 'GitGraphFileDiff',
      schemas: { input: repositoryRequestSchema(exports.gitGraphWorkingTreeFileRequestSchema), result: exports.gitGraphFileDiffSchema, sessionId: sessionIdSchema },
  });
  exports.gitGraphCompareInvocation = createGitGraphInvocation({
      method: 'compare',
      inputSymbol: 'GitGraphCompareRequest',
      resultSymbol: 'GitGraphCompareResult',
      schemas: { input: repositoryRequestSchema(exports.gitGraphCompareRequestSchema), result: exports.gitGraphCompareResultSchema, sessionId: sessionIdSchema },
  });
  exports.gitGraphMetadataInvocation = createGitGraphInvocation({
      method: 'metadata', inputSymbol: 'GitGraphRepositoryScope', resultSymbol: 'GitGraphMetadata',
      schemas: { input: repositoryScopeSchema, result: exports.gitGraphMetadataSchema, sessionId: sessionIdSchema },
  });
  exports.gitGraphCheckoutInvocation = createGitGraphInvocation({
      method: 'checkout', inputSymbol: 'GitGraphCheckoutRequest', resultSymbol: 'GitGraphCheckoutResult',
      schemas: { input: repositoryRequestSchema(exports.gitGraphCheckoutRequestSchema), result: exports.gitGraphCheckoutResultSchema, sessionId: sessionIdSchema },
  });
  exports.gitGraphWorkspaceInvocation = createGitGraphInvocation({
      method: 'workspace', inputSymbol: 'WorkspaceRequest', resultSymbol: 'WorkspaceResult',
      schemas: { input: repositoryRequestSchema(workspace_contract_ts_1.workspaceInput), result: workspace_contract_ts_1.workspaceResult, sessionId: sessionIdSchema },
  });
  exports.gitGraphRemoteOperationInvocation = createGitGraphInvocation({
      method: 'remoteOperation', inputSymbol: 'GitGraphRemoteAction', resultSymbol: 'GitGraphRemoteSettings',
      schemas: { input: repositoryRequestSchema(remoteActionSchema), result: remoteSettingsSchema, sessionId: sessionIdSchema },
  });
  exports.gitGraphCheckoutCommitInvocation = createGitGraphInvocation({
      method: 'checkoutCommit', inputSymbol: 'GitGraphCommitTarget', resultSymbol: 'GitGraphCommitTarget',
      schemas: { input: repositoryRequestSchema(gitGraphCommitTargetSchema), result: gitGraphCommitTargetSchema, sessionId: sessionIdSchema },
  });
  exports.gitGraphTrackingCheckoutInvocation = createGitGraphInvocation({
      method: 'trackingCheckout', inputSymbol: 'GitGraphTrackingCheckoutRequest', resultSymbol: 'GitGraphTrackingCheckoutResult',
      schemas: { input: repositoryRequestSchema(exports.gitGraphTrackingCheckoutRequestSchema), result: exports.gitGraphTrackingCheckoutResultSchema, sessionId: sessionIdSchema },
  });
  exports.gitGraphCreateBranchInvocation = createGitGraphInvocation({
      method: 'createBranch', inputSymbol: 'GitGraphCreateBranchRequest', resultSymbol: 'GitGraphCreateBranchResult',
      schemas: { input: repositoryRequestSchema(exports.gitGraphCreateBranchRequestSchema), result: exports.gitGraphCreateBranchResultSchema, sessionId: sessionIdSchema },
  });
  exports.gitGraphAddTagInvocation = createGitGraphInvocation({
      method: 'addTag', inputSymbol: 'GitGraphAddTagRequest', resultSymbol: 'GitGraphAddTagResult',
      schemas: { input: repositoryRequestSchema(exports.gitGraphAddTagRequestSchema), result: exports.gitGraphAddTagResultSchema, sessionId: sessionIdSchema },
  });
  exports.gitGraphDeleteTagInvocation = createGitGraphInvocation({
      method: 'deleteTag', inputSymbol: 'GitGraphDeleteTagRequest', resultSymbol: 'GitGraphDeleteTagResult',
      schemas: { input: repositoryRequestSchema(gitGraphDeleteTagRequestSchema), result: gitGraphDeleteTagResultSchema, sessionId: sessionIdSchema },
  });
  exports.gitGraphArchiveTagInvocation = createGitGraphInvocation({
      method: 'archiveTag', inputSymbol: 'GitGraphArchiveTagRequest', resultSymbol: 'GitGraphArchiveTagResult',
      schemas: { input: repositoryRequestSchema(gitGraphArchiveTagRequestSchema), result: gitGraphArchiveTagResultSchema, sessionId: sessionIdSchema },
  });
  exports.gitGraphPushTagInvocation = createGitGraphInvocation({
      method: 'pushTag', inputSymbol: 'GitGraphPushTagRequest', resultSymbol: 'GitGraphPushTagResult',
      schemas: { input: repositoryRequestSchema(exports.gitGraphPushTagRequestSchema), result: exports.gitGraphPushTagResultSchema, sessionId: sessionIdSchema },
  });
  exports.gitGraphRenameBranchInvocation = createGitGraphInvocation({
      method: 'renameBranch', inputSymbol: 'GitGraphRenameBranchRequest', resultSymbol: 'GitGraphRenameBranchResult',
      schemas: { input: repositoryRequestSchema(exports.gitGraphRenameBranchRequestSchema), result: exports.gitGraphRenameBranchResultSchema, sessionId: sessionIdSchema },
  });
  exports.gitGraphDescriptors = [
      gitGraphRepositoriesInvocation,
      exports.gitGraphAddRepositoryInvocation,
      createGitGraphInvocation({
          method: 'avatars', inputSymbol: 'GitGraphAvatarRequest', resultSymbol: 'GitGraphAvatarResult',
          schemas: { input: repositoryRequestSchema(exports.gitGraphAvatarRequestSchema), result: exports.gitGraphAvatarResultSchema, sessionId: sessionIdSchema },
      }),
      exports.gitGraphInvocation,
      exports.gitGraphReadCommitInvocation,
      exports.gitGraphFileInvocation,
      exports.gitGraphFileDiffInvocation,
      exports.gitGraphWatchInvocation,
      exports.gitGraphWorkingTreeInvocation,
      exports.gitGraphWorkingTreeFileInvocation,
      exports.gitGraphCompareInvocation,
      exports.gitGraphMetadataInvocation,
      exports.gitGraphCheckoutInvocation,
      exports.gitGraphWorkspaceInvocation,
      exports.gitGraphRemoteOperationInvocation,
      exports.gitGraphCheckoutCommitInvocation,
      exports.gitGraphTrackingCheckoutInvocation,
      exports.gitGraphCreateBranchInvocation,
      exports.gitGraphAddTagInvocation,
      exports.gitGraphDeleteTagInvocation,
      exports.gitGraphArchiveTagInvocation,
      exports.gitGraphPushTagInvocation,
      exports.gitGraphRenameBranchInvocation,
  ];

  }),
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.gitGraphRenameBranchInvocation = exports.gitGraphPushTagInvocation = exports.gitGraphArchiveTagInvocation = exports.gitGraphDeleteTagInvocation = exports.gitGraphAddTagInvocation = exports.gitGraphCreateBranchInvocation = exports.gitGraphTrackingCheckoutInvocation = exports.gitGraphWorkspaceInvocation = exports.gitGraphRemoteOperationInvocation = exports.gitGraphCheckoutCommitInvocation = exports.gitGraphCheckoutInvocation = exports.gitGraphMetadataInvocation = exports.gitGraphCompareInvocation = exports.gitGraphWorkingTreeFileInvocation = exports.gitGraphWorkingTreeInvocation = exports.gitGraphWatchInvocation = exports.gitGraphFileDiffInvocation = exports.gitGraphFileInvocation = exports.gitGraphReadCommitInvocation = exports.gitGraphAddRepositoryInvocation = exports.TYPERT_REMOTE = void 0;
  const typert_shared_ts_1 = require(2);
  Object.defineProperty(exports, "gitGraphAddRepositoryInvocation", { enumerable: true, get: function () { return typert_shared_ts_1.gitGraphAddRepositoryInvocation; } });
  Object.defineProperty(exports, "gitGraphAddTagInvocation", { enumerable: true, get: function () { return typert_shared_ts_1.gitGraphAddTagInvocation; } });
  Object.defineProperty(exports, "gitGraphCheckoutInvocation", { enumerable: true, get: function () { return typert_shared_ts_1.gitGraphCheckoutInvocation; } });
  Object.defineProperty(exports, "gitGraphCheckoutCommitInvocation", { enumerable: true, get: function () { return typert_shared_ts_1.gitGraphCheckoutCommitInvocation; } });
  Object.defineProperty(exports, "gitGraphRemoteOperationInvocation", { enumerable: true, get: function () { return typert_shared_ts_1.gitGraphRemoteOperationInvocation; } });
  Object.defineProperty(exports, "gitGraphWorkspaceInvocation", { enumerable: true, get: function () { return typert_shared_ts_1.gitGraphWorkspaceInvocation; } });
  Object.defineProperty(exports, "gitGraphCompareInvocation", { enumerable: true, get: function () { return typert_shared_ts_1.gitGraphCompareInvocation; } });
  Object.defineProperty(exports, "gitGraphCreateBranchInvocation", { enumerable: true, get: function () { return typert_shared_ts_1.gitGraphCreateBranchInvocation; } });
  Object.defineProperty(exports, "gitGraphFileDiffInvocation", { enumerable: true, get: function () { return typert_shared_ts_1.gitGraphFileDiffInvocation; } });
  Object.defineProperty(exports, "gitGraphFileInvocation", { enumerable: true, get: function () { return typert_shared_ts_1.gitGraphFileInvocation; } });
  Object.defineProperty(exports, "gitGraphMetadataInvocation", { enumerable: true, get: function () { return typert_shared_ts_1.gitGraphMetadataInvocation; } });
  Object.defineProperty(exports, "gitGraphDeleteTagInvocation", { enumerable: true, get: function () { return typert_shared_ts_1.gitGraphDeleteTagInvocation; } });
  Object.defineProperty(exports, "gitGraphArchiveTagInvocation", { enumerable: true, get: function () { return typert_shared_ts_1.gitGraphArchiveTagInvocation; } });
  Object.defineProperty(exports, "gitGraphPushTagInvocation", { enumerable: true, get: function () { return typert_shared_ts_1.gitGraphPushTagInvocation; } });
  Object.defineProperty(exports, "gitGraphReadCommitInvocation", { enumerable: true, get: function () { return typert_shared_ts_1.gitGraphReadCommitInvocation; } });
  Object.defineProperty(exports, "gitGraphRenameBranchInvocation", { enumerable: true, get: function () { return typert_shared_ts_1.gitGraphRenameBranchInvocation; } });
  Object.defineProperty(exports, "gitGraphTrackingCheckoutInvocation", { enumerable: true, get: function () { return typert_shared_ts_1.gitGraphTrackingCheckoutInvocation; } });
  Object.defineProperty(exports, "gitGraphWorkingTreeFileInvocation", { enumerable: true, get: function () { return typert_shared_ts_1.gitGraphWorkingTreeFileInvocation; } });
  Object.defineProperty(exports, "gitGraphWatchInvocation", { enumerable: true, get: function () { return typert_shared_ts_1.gitGraphWatchInvocation; } });
  Object.defineProperty(exports, "gitGraphWorkingTreeInvocation", { enumerable: true, get: function () { return typert_shared_ts_1.gitGraphWorkingTreeInvocation; } });
  /** Client contract selected by the graph view's Cordis fiber. */
  exports.TYPERT_REMOTE = {
      package: typert_shared_ts_1.TYPERT_PACKAGE,
      descriptors: typert_shared_ts_1.gitGraphDescriptors,
  };
  exports.default = exports.TYPERT_REMOTE;

  }),
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.en = exports.zh = exports.NS = void 0;
  /** Typed copy shared by the sidebar entry and its nested Git panels. */
  exports.NS = 'gitGraph';
  exports.zh = {
      'ws.commit': "提交",
      'ws.stage': "暂存",
      'ws.unstage': "取消暂存",
      'ws.allStage': "全部暂存",
      'ws.allUnstage': "全部取消暂存",
      'ws.index': "已暂存",
      'ws.work': "未暂存",
      'ws.conflict': "有冲突，请先解决",
      'ws.amend': "修改上次提交（会改写历史）",
      'ws.message': "提交说明",
      'ws.restore': "恢复到此版本…",
      'ws.apply': "恢复到工作区",
      'ws.exists': "会覆盖此文件的本地内容，暂存区保持不变。",
      'ws.missing': "会按历史路径新建文件。若文件已改名，新路径会保留。",
      'ws.undo': "撤销恢复",
      'ws.restored': "已恢复。本次服务运行期间可撤销最近 10 次恢复。",
      'ws.delete': "删除本地分支",
      'ws.force': "条提交未合入 HEAD，确认强制删除",
      'ws.merged': "所有提交均已合入 HEAD",
      'ws.pr': "创建 PR / MR",
      'ws.open': "打开创建页面 ↗",
      'ws.remote': "远端",
      'ws.provider': "平台",
      'ws.source': "源分支",
      'ws.target': "目标分支",
      'ws.push': "未找到对应远端分支，请先推送并刷新。",
      'ws.custom': "自定义",
      'ws.blame': "逐行追溯",
      'ws.next': "下 200 行",
      'ws.prev': "上 200 行",
      'ws.normal': "显示空白差异",
      'ws.amount': "忽略空白数量",
      'ws.all': "忽略全部空白",
      'ws.eol': "忽略行尾空白",
      'ws.cr': "忽略行尾 CR",
      'ws.old': "旧版本",
      'ws.new': "新版本",
      'ws.upstream': "上游（本地记录）",
      'ws.none': "未设置上游",
      'ws.unknown': "上游不可用",
      'ws.same': "内容相同",
      'ws.done': "已完成",
      'ws.edit': "查看差异",
      'issue.title': '工单链接',
      'issue.description': '将提交说明中的工单号链接到工单跟踪系统。',
      'issue.add': '添加工单链接',
      'issue.remove': '移除',
      'issue.edit': '编辑',
      'issue.addTitle': '为此仓库添加工单链接',
      'issue.editTitle': '编辑此仓库的工单链接',
      'issue.regex': '工单正则',
      'issue.regexHelp': '用正则匹配工单号，括号内的捕获组将填入工单 URL。',
      'issue.urlHelp': '用 $1、$2 等占位符引用正则捕获的各部分。',
      'issue.url': '工单 URL',
      'issue.global': '全局使用',
      'issue.globalHelp': '作为所有仓库的默认规则，每个仓库可以单独覆盖。',
      'issue.example': '例如，将提交说明中的 #123 链接到 GitHub 工单 123。',
      'issue.detected': '已根据此仓库的提交标题预填正则，请核对。',
      'issue.save': '保存',
      'issue.back': '返回修改',
      'issue.invalidRegex': '工单正则无效',
      'issue.invalidUrl': '工单 URL 无效',
      'issue.groupRequired': '正则表达式缺少捕获组 ( )。',
      'issue.placeholderRequired': '工单 URL 需要包含 $1、$2 等捕获组占位符。',
      'issue.removeGlobal': '确定移除 Git Graph 的全局工单链接吗？',
      'issue.removeLocal': '确定移除此仓库的工单链接吗？',
      'issue.removeOverride': '确定移除此仓库单独配置的工单链接吗？',
      'issue.yesRemove': '确认移除',
      'issue.open': '打开 URL',
      'issue.copy': '复制 URL 到剪贴板',
      'issue.saveFailed': '工单链接保存失败',
      'remote.configuration': '远端配置',
      'remote.col.remote': '远端',
      'remote.col.url': 'URL',
      'remote.col.type': '类型',
      'remote.col.action': '操作',
      'remote.add': '添加远端',
      'remote.fetch': '从远端获取…',
      'remote.prune': '清理远端…',
      'remote.edit': '编辑远端…',
      'remote.remove': '删除远端…',
      'remote.empty': '此仓库尚未配置远端。',
      'remote.name': '名称',
      'remote.fallback': '留空以使用 Fetch URL',
      'remote.immediate': '立即获取',
      'remote.show': '显示此远端的分支',
      'remote.hide': '隐藏此远端的分支',
      'remote.unset': '未设置',
      'remote.fetchAll': '从所有远端获取',
      'remote.fetchAllPrune': '从所有远端获取并清理',
      'remote.pruneInfo': '获取前清理远端已删除的远端跟踪引用。',
      'remote.tagsInfo': '获取前删除远端已不存在的本地 Tag。需要启用 Prune，且 Git 版本至少为 2.17。',
      'remote.prompt.add': '向此仓库添加远端',
      'remote.prompt.edit': '编辑远端 {name}',
      'remote.prompt.fetch': '确认从远端 {name} 获取？',
      'remote.prompt.prune': '确认清理远端 {name} 已不存在的远端跟踪引用？',
      'remote.prompt.remove': '确认删除远端 {name}？',
      'remote.submit.add': '添加远端',
      'remote.submit.edit': '保存更改',
      'remote.submit.fetch': '确认获取',
      'remote.submit.prune': '确认清理',
      'remote.submit.remove': '确认删除',
      'remote.running.add': '正在添加远端…',
      'remote.running.edit': '正在保存远端更改…',
      'remote.running.remove': '正在删除远端…',
      'remote.running.fetch': '正在从远端获取…',
      'remote.running.fetchAll': '正在从所有远端获取…',
      'remote.pushStash': '保存未提交的更改到 Stash…',
      'remote.prompt.pushStash': '确认将未提交的更改保存到 Stash？',
      'remote.submit.pushStash': '确认保存',
      'remote.running.pushStash': '正在保存 Stash…',
      'remote.pushStashError': '无法保存未提交的更改',
      'stash.message': '说明',
      'stash.optional': '选填',
      'stash.includeUntracked': '包含未跟踪文件',
      'stash.includeInfo': '将未跟踪文件一起保存，并从工作目录移除。',
      'remote.applyStash': '应用 Stash…',
      'remote.copyName': '复制 Stash 名称',
      'remote.copyHash': '复制 Stash 哈希',
      'remote.prompt.applyStash': '确认应用 {name}？',
      'remote.submit.applyStash': '确认应用',
      'remote.running.applyStash': '正在应用 Stash…',
      'remote.applyStashError': '无法应用 Stash',
      'stash.reinstateIndex': '恢复索引',
      'stash.indexInfo': '恢复工作区更改时，尝试同时恢复暂存区的更改。',
      'remote.branchFromStash': '从 Stash 创建分支…',
      'remote.prompt.branchFromStash': '从 {name} 创建分支，名称为',
      'remote.submit.branchFromStash': '创建分支',
      'remote.running.branchFromStash': '正在创建分支…',
      'remote.branchFromStashError': '无法从 Stash 创建分支',
      'stash.branchName': '分支名称',
      'remote.popStash': '弹出 Stash…',
      'remote.prompt.popStash': '确认弹出 {name}？',
      'remote.submit.popStash': '确认弹出',
      'remote.running.popStash': '正在弹出 Stash…',
      'remote.popStashError': '无法弹出 Stash',
      'remote.dropStash': '丢弃 Stash…',
      'remote.prompt.dropStash': '确认丢弃 {name}？',
      'remote.submit.dropStash': '确认丢弃',
      'remote.running.dropStash': '正在丢弃 Stash…',
      'remote.dropStashError': '无法丢弃 Stash',
      'stash.invalidName': '无法创建分支，名称包含无效字符。',
      'remote.cherryPick': '拣选提交…',
      'remote.revert': '还原提交…',
      'remote.prompt.cherryPick': '确认拣选提交 {name}？',
      'remote.prompt.revert': '确认还原提交 {name}？',
      'remote.prompt.revertMerge': '确认还原合并提交 {name}？请选择主线上的父提交。',
      'remote.parentHash': '主线父提交',
      'remote.parentInfo': '选择主线上的父提交，拣选相对于它的改动。',
      'remote.recordOrigin': '记录来源',
      'remote.recordOriginInfo': '在提交说明中附加 (cherry picked from commit …)。',
      'remote.pickNoCommitInfo': '把拣选的改动放入暂存区，供审阅和自行提交。',
      'remote.submit.cherryPick': '确认拣选',
      'remote.submit.revert': '确认还原',
      'remote.running.cherryPick': '正在拣选提交…',
      'remote.running.revert': '正在还原提交…',
      'remote.running.recoverReplay': '正在处理未完成的操作…',
      'remote.cherryPickError': '无法拣选提交',
      'remote.revertError': '无法还原提交',
      'remote.recoverReplayError': '无法完成操作',
      'remote.confirm.continue': '继续处理提交 {name}？',
      'remote.confirm.abort': '中止对提交 {name} 的操作并撤销本次操作的改动？',
      'remote.confirm.skip': '跳过正在处理的提交 {name}？',
      'remote.step.continue': '继续',
      'remote.step.abort': '中止',
      'remote.step.skip': '跳过',
      'remote.active.cherryPick': '拣选进行中',
      'remote.active.revert': '还原进行中',
      'remote.merge': '合并到当前分支…',
      'remote.prompt.merge': '将{kind} {name} 合并到当前 {branch}？',
      'remote.mergeKind.local': '本地分支',
      'remote.mergeKind.remote': '远端跟踪分支',
      'remote.mergeKind.commit': '提交',
      'remote.mergeSquashInfo': '创建一条提交，包含合并此{kind}所带来的改动。',
      'remote.noCommit': '暂不提交',
      'remote.noCommitInfo': '合并改动会暂存，供提交前审阅。快进时 Git 直接移动分支。',
      'remote.submit.merge': '确认合并',
      'remote.running.merge': '正在合并…',
      'remote.mergeError': '无法合并到当前分支',
      'remote.mergeResult.merged': '合并完成。',
      'remote.mergeResult.unchanged': '已经包含所选提交。',
      'remote.mergeResult.staged': '合并改动已暂存。',
      'remote.mergeConflicts': '合并中，冲突文件解决后请暂存并刷新。',
      'remote.mergeReady': '合并已准备好提交。',
      'remote.submit.continueMerge': '继续合并',
      'remote.submit.abortMerge': '中止合并',
      'remote.prompt.continueMerge': '提交 {branch} 中已暂存的合并结果？',
      'remote.prompt.abortMerge': '中止 {branch} 的合并并撤销此次合并的改动？',
      'remote.running.continueMerge': '正在完成合并…',
      'remote.running.abortMerge': '正在中止合并…',
      'remote.continueMergeError': '无法继续合并',
      'remote.abortMergeError': '无法中止合并',
      'remote.pullBranch': '拉取到当前分支…',
      'remote.prompt.pullBranch': '将远端分支 {name} 拉取到当前 {branch}？如果需要合并：',
      'remote.pullNoFastForward': '即使可以快进，也创建新的合并提交',
      'remote.pullSquash': '压缩提交（Squash）',
      'remote.pullSquashInfo': '在当前分支创建一条提交，包含合并此远端分支所带来的改动。',
      'remote.submit.pullBranch': '确认拉取',
      'remote.running.pullBranch': '正在拉取分支…',
      'remote.pullBranchError': '无法拉取到当前分支',
      'remote.pullRefreshFailed': '拉取已完成，图谱刷新失败。',
      'remote.retryRefresh': '重试刷新',
      'remote.pullCurrent': '拉取完成，当前 HEAD 未改变。',
      'remote.pullAdvanced': '拉取完成：{before} → {after}',
      'remote.pushBranch': '推送分支…',
      'remote.prompt.pushBranch': '确认推送本地分支 {branch}？',
      'remote.prompt.pushBranchSingle': '确认将本地分支 {branch} 推送到远端 {name}？',
      'remote.pushTo': '推送到远端',
      'remote.chooseRemotes': '选择远端',
      'remote.setUpstream': '设置上游',
      'remote.pushMode': '推送模式',
      'remote.normal': '普通',
      'remote.submit.pushBranch': '确认推送',
      'remote.running.pushBranch': '正在推送分支…',
      'remote.pushBranchError': '错误：无法推送分支',
      'remote.fetchBranchError': '错误：无法获取到本地分支',
      'remote.fetchBranch': '获取到本地分支…',
      'remote.prompt.fetchBranch': '确认将远端分支 {name} 获取到本地分支 {branch}？',
      'remote.forceFetch': '强制获取',
      'remote.forceFetchInfo': '强制将本地分支重置为此远端分支。',
      'remote.submit.fetchBranch': '确认获取',
      'remote.running.fetchBranch': '正在获取分支…',
      'remote.running.prune': '正在清理远端…',
      'remote.error': '远端操作失败',
      'remote.dismiss': '关闭',
      'common.unknown': '未知',
      'details.authorDate': '作者日期',
      'details.committerDate': '提交者日期',
      'details.key': '签名 Key ID',
      'details.copyKey': '复制签名 Key ID',
      'signature.G': '签名有效',
      'signature.U': '签名正确，信任状态未知',
      'signature.X': '签名正确，但签名已过期',
      'signature.Y': '签名正确，但密钥已过期',
      'signature.R': '签名使用已撤销的密钥',
      'signature.E': '无法验证签名',
      'signature.B': '签名无效',
      'settings.groupRefs': '引用',
      'settings.groupDate': '日期',
      'settings.groupAuthor': '作者与头像',
      'settings.groupColumns': '提交列表',
      'settings.groupGraph': '图形',
      'settings.combineReferences': '合并同名本地与远端标签',
      'settings.dateSource': '日期来源',
      'settings.richText': '提交正文格式与链接',
      'settings.showAvatars': '获取真实作者头像',
      'settings.avatarSource': '头像来源',
      'settings.avatarAuto': '自动获取',
      'settings.avatarGravatar': '仅 Gravatar',
      'settings.avatarHint': '开启后访问外部头像服务：GitHub 仓库按作者邮箱查公开提交；其他仓库先查所在 Git 服务（Gitea/Gogs），再查 Gravatar。无图时保留首字母。',
      'avatar.source': '{provider} 作者头像',
      'avatar.providerHost': '仓库所在 Git 服务',
      'avatar.missing': '{name} · 该邮箱没有公开头像（Gravatar 未注册，仓库所在 Git 服务也没有该账号头像）· {email}',
      'view.title': 'dsh-git-graph',
      'guide.description': '查看提交图与文件差异，管理分支和仓库',
      'branch.aria': '分支',
      'branch.title': '分支',
      'branch.local': '本地分支',
      'branch.remote': '远端分支',
      'branch.current': '当前',
      'branch.jump': '定位到 {name} 的最新提交',
      'branch.focusHint': '只显示此分支的提交',
      'branch.focusActive': '只显示 {name}',
      'branch.menuAria': '分支操作：{name}',
      'branch.focusAndLocate': '聚焦并定位',
      'branch.checkout': '检出分支',
      'branch.checkoutPendingShort': '正在检出…',
      'branch.checkoutLabel': '检出分支 {name}',
      'branch.doubleClickCheckout': '双击检出分支',
      'branch.checkoutPending': '正在检出 {name}…',
      'branch.checkoutSuccess': '已检出 {branch}，当前 HEAD {head}',
      'branch.checkoutAlready': '已位于分支 {branch}',
      'branch.checkoutFailed': '检出分支失败：{message}',
      'branch.checkoutReadFailed': '分支已切换，但图谱回读失败，当前显示可能仍是旧状态。请刷新确认当前 HEAD。',
      'branch.copyName': '复制分支名',
      'branch.showAll': '显示全部分支',
      'branch.menu.aria': '{name} 的分支操作',
      'branch.menu.focus': '聚焦并定位',
      'branch.menu.copy': '复制分支名',
      'branch.rename': '重命名分支…',
      'branch.filterAdd': '加入分支筛选',
      'branch.filterRemove': '从分支筛选中移除',
      'branch.filterAria': '筛选分支 {name}',
      'branch.filterActive': '正在筛选 {count} 个分支',
      'branch.filterLimit': '最多可同时筛选 {limit} 个分支。',
      'branch.presets': '命名预设',
      'branch.applyPreset': '应用预设 {name}',
      'branch.trackCheckout': '跟踪分支检出',
      'branch.trackCheckoutAria': '从 {name} 创建或选择本地分支',
      'branch.missing': '该分支已不存在，未更改当前视图。',
      'branch.search': '筛选分支名…',
      'branch.empty': '这个仓库还没有分支。',
      'branch.detached': '游离 HEAD',
      'repository.switch': '切换仓库',
      'repository.current': '切换仓库，当前 {name}',
      'repository.main': '主仓库',
      'repository.submodules': '子模块',
      'repository.uninitialized': '未初始化',
      'repository.error': '无法读取仓库列表：{message}',
      'repository.workspace': '工作区仓库',
      'repository.none': '未选择仓库',
      'repository.noneHint': '选择、扫描或添加一个仓库以查看图谱。',
      'repository.scanDepth': '扫描深度',
      'repository.scan': '扫描仓库',
      'repository.scanning': '正在扫描…',
      'repository.add': '添加仓库',
      'repository.adding': '正在添加…',
      'repository.addPath': '仓库路径',
      'repository.remove': '从列表移除 {path}',
      'repository.restoreMain': '恢复主仓库',
      'repository.empty': '没有可显示的仓库。',
      'repository.addErrorInvalid': '请输入工作区内的相对仓库路径。',
      'repository.addErrorOutside': '仓库路径超出当前工作区或包含链接。',
      'repository.addErrorNotRoot': '目标不是独立的 Git 工作树根。',
      'repository.addErrorPermission': '无法访问该仓库路径。',
      'repository.addErrorUnavailable': '仓库路径不存在或已失效。',
      'repository.addErrorLimit': '最多手工添加 {limit} 个仓库，请先移除一个仓库。',
      'repository.addErrorNotGit': '目标目录不是 Git 仓库。',
      'repository.addErrorGeneric': '无法添加仓库：{message}',
      'branch.loading': '正在读取分支…',
      'status.detached': '游离 HEAD',
      'filter.title': '筛选提交',
      'filter.scope': '历史范围',
      'filter.head': '仅当前 HEAD',
      'filter.matching': '匹配的分支',
      'filter.selected': '已选 {count} 个分支',
      'filter.activeCount': '{count} 项筛选',
      'filter.reset': '重置筛选',
      'filter.startup': '启动时显示',
      'filter.startupAll': '全部分支',
      'filter.startupCurrent': '当前分支',
      'filter.startupSelected': '指定分支',
      'filter.presetName': '预设名称',
      'filter.savePreset': '保存预设',
      'filter.presetSaved': '已保存预设 {name}',
      'filter.presetInvalid': '请先填写分支 glob，并给预设一个有效名称。',
      'filter.presetNoMatch': '没有匹配“{name}”的分支。',
      'filter.cancel': '取消',
      'filter.branchPresetPlaceholder': '如 release-*',
      'common.close': '关闭',
      'common.copied': '已复制',
      'common.copyFailed': '复制失败，请重试',
      'common.retry': '重试',
      'common.copyHash': '复制 Hash',
      'common.copyPath': '复制路径',
      'common.noSubject': '（无提交主题）',
      'status.clean': '工作区干净',
      'status.dirty': '存在未提交变更',
      'status.notGit': '当前目录不是 Git 仓库。',
      'status.empty': '当前是 Git 仓库，但还没有任何提交。',
      'status.noMatches': '当前筛选条件没有匹配的提交。',
      'status.loadingWorkspace': '正在读取当前工作区…',
      'status.loadingGraph': '正在读取 Git Graph…',
      'error.graph': '读取 Git Graph 失败：{message}',
      'refs.aria': '引用',
      'refs.copy': '复制引用 {name}',
      'refs.current': '当前分支',
      'refs.filterHint': '仅显示已加载结果中带所选引用类型标签的提交；虚线表示父提交未加载或被筛选。',
      'refs.remoteHint': '远端跟踪引用来自本地记录，刷新不会执行 Fetch。',
      'graph.aria': 'Git 提交图',
      'graph.selectCommit': '选择提交 {hash} {subject}',
      'graph.head': '当前 HEAD',
      'file.status.A': '新增',
      'file.status.M': '修改',
      'file.status.D': '删除',
      'file.status.R': '重命名',
      'file.status.T': '类型变化',
      'file.status.U': '冲突',
      'file.openDiff': '查看 Diff · {path}',
      'file.contentMode': '文件查看模式',
      'file.diffMode': 'Diff',
      'review.start': '开始审阅',
      'review.end': '结束审阅',
      'review.count': '已阅 {count}/{total}',
      'review.pending': '待审阅',
      'review.reviewed': '已阅',
      'review.markPending': '标记为未阅',
      'review.markReviewed': '标记为已阅',
      'review.storageUnavailable': '无法保存审阅进度，本次仅保留在当前页面。',
      'source.mode': '完整原文',
      'source.side': '原文版本',
      'source.old': '旧版本',
      'source.new': '新版本',
      'source.absent': '该版本中不存在此文件。',
      'source.version': '版本 {hash} · {path}',
      'source.size': '{size} 字节',
      'source.copy': '复制原文',
      'source.aria': '完整历史原文',
      'source.loading': '正在读取完整原文…',
      'source.error': '读取完整原文失败：{message}',
      'source.empty': '该版本为空文件。',
      'source.binary': '二进制文件，无法显示文本原文。',
      'source.tooLarge': '文件大小 {size} 字节，超过原文读取上限，未加载正文。',
      'file.noStats': '无文本统计',
      'file.changedCount': '变更文件 ({count})',
      'details.message': '提交说明',
      'graph.headUnavailable': 'HEAD 不在当前加载或筛选范围内。',
      'find.invalidRegex': '正则表达式无效',
      'file.viewMode': '切换文件视图',
      'file.list': '列表',
      'file.tree': '树',
      'details.select': '选择一条提交查看详情',
      'details.info': '提交信息',
      'details.collapse': '收起提交详情',
      'details.empty': '本次提交没有文件变更',
      'details.search': '搜索文件',
      'details.noMatch': '没有匹配的文件',
      'details.all': '全部文件',
      'details.unread': '仅看未阅',
      'details.prev': '上一个文件',
      'details.next': '下一个文件',
      'details.back': '返回文件',
      'details.resize': '上下拖动调整高度，双击恢复默认',
      'details.width': '左右拖动调整宽度，双击恢复默认',
      'details.timeline': '文件提交历史',
      'details.moreHistory': '加载更早的提交',
      'details.historyEmpty': '此版本下没有文件提交记录',
      'details.searchDiff': '搜索差异',
      'details.prevChange': '上一处修改',
      'details.nextChange': '下一处修改',
      'details.expand': '增加上下文',
      'details.collapseContext': '恢复默认上下文',
      'details.prevHit': '上一个匹配',
      'details.nextHit': '下一个匹配',
      'details.aria': '提交详情',
      'details.author': '作者',
      'details.date': '时间',
      'details.committer': '提交者',
      'details.signature': '签名',
      'details.signed': '签名 {status}',
      'details.unsigned': '未签名',
      'details.parents': '父提交',
      'details.root': '（根提交）',
      'details.parentJump': '跳转到父提交 {hash}',
      'details.parentHidden': '该父提交在当前筛选结果中不可见',
      'details.parentUnloaded': '该父提交未加载或属于浅历史',
      'details.parentCopy': '复制完整父提交 Hash',
      'details.refs': '引用',
      'details.loading': '正在读取提交详情…',
      'details.error': '读取详情失败：{message}',
      'diff.old': '旧',
      'diff.new': '新',
      'diff.content': '内容',
      'diff.error': '读取文件 Diff 失败：{message}',
      'diff.loading': '正在读取文件变更…',
      'diff.binary': '二进制文件变更，无法以文本 Diff 预览',
      'diff.noChanges': '所选版本在此文件上没有行级变更。',
      'worktree.title': '未提交变更',
      'worktree.open': '查看未提交变更',
      'worktree.error': '读取未提交变更失败：{message}',
      'worktree.loading': '正在读取未提交变更…',
      'worktree.empty': '工作区没有未提交变更。',
      'worktree.label': '工作区',
      'worktree.diffError': '读取工作区文件 Diff 失败：{message}',
      'worktree.diffLoading': '正在读取工作区文件变更…',
      'worktree.noChanges': '该文件在工作区没有行级变更。',
      'compare.title': '提交比较',
      'compare.open': '比较提交…',
      'compare.close': '关闭比较',
      'compare.base': '比较基准提交',
      'compare.range': '比较范围 {base} → {target}',
      'compare.loading': '正在比较提交…',
      'compare.selectDifferent': '请选择不同的基准提交。',
      'compare.error': '比较失败：{message}',
      'compare.empty': '两个提交之间没有文件变更。',
      'commit.menuAria': '提交操作：{subject}',
      'commit.copyHash': '复制完整 Hash',
      'commit.copySubject': '复制提交标题',
      'commit.compareWithSelected': '与选中提交比较',
      'commit.compareWorkingTree': '与当前工作区比较',
      'commit.hideObject': '在图中隐藏此对象',
      'commit.createBranch': '创建分支…',
      'commit.checkout': '检出此提交',
      'commit.checkoutPrompt': '检出 {hash} 后将进入游离 HEAD。双击本地分支标签即可回到分支。',
      'commit.alwaysAccept': '总是接受',
      'commit.confirmCheckout': '确认检出',
      'commit.checkoutFailed': '检出提交失败：{message}',
      'commit.detachedAt': '游离 HEAD · {hash}',
      'commit.addTag': '新建 Tag…',
      'commit.copyFailed': '复制失败，请重试',
      'file.menuAria': '文件操作：{path}',
      'file.menu.diff': '查看 Diff',
      'file.menu.history': '查看历史原文',
      'file.menu.compareWorking': '与当前工作文件比较',
      'file.menu.openWorking': '查看当前工作文件',
      'file.menu.openExternal': '在系统应用打开',
      'file.openExternalError': '系统应用打开失败：{message}',
      'file.externalUnavailable': '当前宿主未提供系统应用打开能力，已保留内置只读预览。',
      'file.menu.copyRelative': '复制相对路径',
      'file.menu.copyAbsolute': '复制绝对路径',
      'worktree.compareTitle': '历史提交 ↔ 当前工作区',
      'worktree.compareBase': '历史基准',
      'worktree.compareFiles': '工作区变更 ({count})',
      'worktree.compareLoading': '正在比较历史提交与实际工作区…',
      'worktree.compareError': '读取工作区比较失败：{message}',
      'worktree.baseline': '选择历史基准提交',
      'worktree.chooseBaseline': '与历史提交比较…',
      'worktree.compareBaseline': '比较所选历史提交',
      'worktree.current': '当前工作文件',
      'worktree.currentLoading': '正在读取当前工作文件…',
      'worktree.currentError': '读取当前工作文件失败：{message}',
      'diff.layout': '切换并排/单列 Diff',
      'diff.split': '并排',
      'diff.unified': '单列',
      'tag.detailsAria': 'Tag 详情：{name}',
      'tag.annotated': '附注标签',
      'tag.lightweight': '轻量标签',
      'tag.object': '附注对象',
      'tag.target': '目标',
      'tag.tagger': '标注者',
      'tag.date': '标注时间',
      'tag.message': '标签正文',
      'tag.signature': '签名状态',
      'tag.signaturePending': '检测到签名标识，待验证；未视为可信',
      'tag.unreachable': 'Tag 目标不可达或对象缺失',
      'tag.locate': '定位到目标提交',
      'tag.copyTarget': '复制目标 Hash',
      'tag.missing': 'Tag {name} 已不存在或无法读取',
      'tag.menuAria': 'Tag 操作：{name}',
      'tag.detailsMenu': '查看详情',
      'tag.deleteMenu': '删除 Tag…',
      'tag.archiveMenu': '创建归档…',
      'tag.copyMenu': '复制 Tag 名称',
      'tag.deleteFrom': '同时从 {remote} 删除',
      'tag.deleteRemote': '同时删除远端 Tag',
      'tag.localOnly': '仅删除本地',
      'tag.archiveFormat': '归档格式',
      'tag.deleteSubmit': '删除',
      'tag.archiveSubmit': '下载',
      'tag.pushMenu': '推送 Tag…',
      'tag.pushAria': '推送 Tag',
      'tag.pushTitle': '推送 Tag',
      'tag.pushTag': 'Tag',
      'tag.pushRemote': '远端',
      'tag.pushRemotes': '远端',
      'tag.pushRemoteSuccess': '已推送到 {remote}',
      'tag.pushRemoteFailed': '推送到 {remote} 失败：{message}',
      'tag.pushFailed': '推送 Tag 失败：{message}',
      'tag.pushPending': '正在推送 Tag…',
      'tag.pushCancel': '取消',
      'tag.pushSubmit': '推送',
      'tag.pushSuccess': '已推送 Tag {name} 到 {remotes}',
      'stash.detailsAria': 'Stash 详情：{selector}',
      'stash.open': '打开 {selector}',
      'stash.more': '详细信息',
      'stash.noFiles': '没有文件改动',
      'stash.selector': '选择器',
      'stash.hash': '完整 Hash',
      'stash.base': '原基准',
      'stash.index': '索引提交',
      'stash.untracked': '未跟踪提交',
      'stash.worktreeChanges': '工作区改动',
      'stash.indexChanges': '暂存区改动',
      'stash.untrackedChanges': '未跟踪改动',
      'stash.copySelector': '复制选择器',
      'stash.copyHash': '复制完整 Hash',
      'stash.missing': 'Stash 已失效或不在当前 reflog 中',
      'history.group': '历史加载',
      'history.initial': '初始提交数',
      'history.increment': '每次加载条数',
      'history.auto': '滚动到底自动加载',
      'history.reflog': '包含 reflog 历史',
      'history.showTags': 'Tag',
      'history.showBranches': '分支',
      'history.showStashes': 'Stash',
      'history.end': '已加载全部 {count} 条提交',
      'history.limit': '已达到 {limit} 条安全上限，仍有更早历史',
      'history.loaded': '已加载 {count} 条提交',
      'settings.groupVisibility': '可见性与淡化',
      'settings.dimNonHead': '淡化非 HEAD 历史',
      'settings.hiddenCount': '已隐藏 {count} 个对象',
      'settings.unhide': '恢复 {hash}',
      'settings.unhideAll': '全部恢复',
      'settings.groupMenu': '图中提交菜单项',
      'settings.menuCopyHash': '显示“复制 Hash”',
      'settings.menuCopySubject': '显示“复制提交标题”',
      'settings.menuCompare': '显示“与选中提交比较”',
      'settings.menuCompareWorktree': '显示“与工作区比较”',
      'settings.menuHide': '显示“在图中隐藏此对象”',
      'find.locatePlaceholder': '定位完整 40/64 位 Hash',
      'find.locate': '定位提交 Hash',
      'find.locateNotFound': '当前仓库中找不到该完整 Hash；可能属于浅克隆、已被回收或对象缺失。',
      'find.locateBeyondLimit': '在 {limit} 条安全上限内找不到该完整 Hash；可能属于更早历史、浅克隆或缺失对象。',
      'find.locateMissing': '该完整 Hash 在本地对象库中不存在；可能是缺失对象、已回收或浅克隆边界。',
      'find.locateError': '精确读取提交失败：{message}',
      'find.locateShallow': '该提交位于浅克隆边界，父提交对象缺失，祖先关系可能不完整。',
      'find.locateUnreachable': '该提交存在，但不属于当前分支、Tag、HEAD 或 Stash 的可达关系。',
      'find.locateFiltered': '该提交被当前筛选或搜索遮挡，已作为精确对象临时显示。',
      'find.locateInvalid': '请输入完整的 40 或 64 位十六进制 Hash。',
      'find.loadedOnly': '普通查找仅覆盖已加载的 {count} 条提交；可继续加载或使用完整 Hash 定位。',
      'details.children': '子提交',
      'details.childJump': '跳转到子提交 {hash}',
      'details.childHidden': '该子提交在当前筛选结果中不可见',
      'details.childUnloaded': '该子提交未加载',
      'reachability.aria': '提交关系',
      'reachability.loading': '查询提交关系…',
      'reachability.unknown': '关系未知（查询失败或不完整）',
      'reachability.head': 'HEAD',
      'reachability.branch': '分支',
      'reachability.tag': 'Tag',
      'reachability.stash': 'Stash',
      'tracking.title': '跟踪分支检出',
      'tracking.aria': '跟踪分支检出确认',
      'tracking.remoteRef': '远端跟踪引用',
      'tracking.localName': '目标本地分支',
      'tracking.existing': '检出已存在的同名本地分支 {name}（不修改 upstream）',
      'tracking.createHint': '将创建本地分支 {name}，并设置 upstream 为 {upstream}。',
      'tracking.existingHint': '将直接检出已有本地分支 {name}，不覆盖其提交，也不改写 upstream。',
      'tracking.nameOccupied': '同名本地分支 {name} 已存在。勾选上方选项以检出它，或换一个名称。',
      'tracking.create': '创建并检出',
      'tracking.selectExisting': '检出分支',
      'tracking.cancel': '取消',
      'tracking.pending': '正在跟踪检出…',
      'tracking.failed': '跟踪分支检出失败：{message}',
      'tracking.readFailed': '分支已处理，但图谱回读失败，请刷新确认当前 HEAD。',
      'tracking.partial': 'Git 状态可能已部分改变，已回读真实状态。',
      'tracking.success': '已创建 {branch}，HEAD {head}，upstream {upstream}',
      'tracking.successExisting': '已检出 {branch}，upstream {upstream}',
      'tracking.noUpstream': '未设置',
      'createBranch.title': '创建分支',
      'createBranch.aria': '创建分支',
      'createBranch.repository': '目标仓库',
      'createBranch.commit': '提交 Hash',
      'createBranch.name': '分支名',
      'createBranch.checkout': '创建后检出',
      'createBranch.create': '创建分支',
      'createBranch.cancel': '取消',
      'createBranch.pending': '正在创建分支…',
      'createBranch.failed': '创建分支失败：{message}',
      'createBranch.createHint': '只创建本地分支引用；HEAD、索引和工作区文件保持不变。',
      'createBranch.checkoutHint': '创建后切换到新分支；不会建立跟踪关系，并沿用 Git 的工作区写保护。',
      'createBranch.success': '已创建分支 {branch}，tip {tip}，HEAD {head}',
      'createBranch.successCheckedOut': '已创建并检出分支 {branch}，HEAD {head}',
      'createBranch.readFailed': '分支已创建，但图谱回读失败，请刷新确认实际分支 tip 与 HEAD。',
      'addTag.title': '新建 Tag',
      'addTag.aria': '新建 Tag',
      'addTag.repository': '目标仓库',
      'addTag.commit': '提交 Hash',
      'addTag.name': '标签名',
      'addTag.type': '标签类型',
      'addTag.annotated': '附注',
      'addTag.lightweight': '轻量',
      'addTag.message': '标签说明',
      'addTag.create': '新建 Tag',
      'addTag.cancel': '取消',
      'addTag.pending': '正在新建 Tag…',
      'addTag.failed': '新建 Tag 失败：{message}',
      'addTag.recentTags': '已加载提交中的最近 Tag：{tags}。',
      'addTag.annotatedHint': '创建附注 Tag，说明按输入原样保存；是否签名由所选仓库的 gitgraph.signTags 决定，不会强推远端。',
      'addTag.annotatedSignedHint': '创建附注 Tag，并使用 Git 的正常签名配置执行 git tag -s；签名失败会如实回传。',
      'addTag.lightweightHint': '轻量 Tag 只创建 refs/tags 引用，不创建标签对象，也不使用签名。',
      'addTag.pushToRemote': '推送到远端',
      'addTag.noPush': '不推送',
      'addTag.pushLocalHint': '默认只在本地创建；创建并从 Git 回读成功后才可推送。',
      'addTag.pushHint': '创建并从 Git 回读成功后，推送到远端 {remote}；不会强推远端已有 Tag。',
      'addTag.conflict': '名为 {name} 的 Tag 已存在。只有明确覆盖才会替换本地 Tag。',
      'addTag.conflictObject': '当前 Tag 对象 {object}，指向 {target}。覆盖会绑定这个旧对象并重新从 Git 回读。',
      'addTag.overwritePending': '正在覆盖本地 Tag…',
      'addTag.chooseAnother': '换个名字',
      'addTag.overwrite': '覆盖现有 Tag',
      'addTag.success': '已新建 Tag {name}（{type}），指向 {target}',
      'addTag.successPushed': '已新建 Tag {name}，指向 {target}，并推送到 {remotes}',
      'addTag.pushFailedLocal': 'Tag 已在本地创建，推送失败：{name}',
      'addTag.readFailed': 'Tag 已创建，但图谱回读失败，请刷新确认实际引用与目标。',
      'renameBranch.title': '重命名分支',
      'renameBranch.aria': '重命名分支',
      'renameBranch.repository': '目标仓库',
      'renameBranch.oldBranch': '旧分支',
      'renameBranch.oldRef': '完整引用',
      'renameBranch.name': '新分支名',
      'renameBranch.rename': '重命名',
      'renameBranch.cancel': '取消',
      'renameBranch.pending': '正在重命名分支…',
      'renameBranch.failed': '重命名分支失败：{message}',
      'renameBranch.hint': '只重命名本地分支引用；不会覆盖现有分支，也不操作远端引用。Git 会保留 HEAD、reflog、分支配置和 upstream。',
      'renameBranch.success': '已将分支重命名为 {branch}，tip {tip}，HEAD {head}',
      'renameBranch.readFailed': '分支已重命名，但图谱回读失败，请刷新确认实际引用与 HEAD。',
      'metadata.empty': '无标签与 Stash 条目',
      'metadata.loading': '正在读取标签与 Stash…',
      'metadata.error': '标签与 Stash 暂不可用：{message}',
      'metadata.tags': '标签',
      'metadata.stashes': 'Stash',
      'metadata.lightweight': '轻量标签',
      'settings.showDate': '日期',
      'settings.showAuthor': '作者',
      'settings.showHash': 'Hash',
      'settings.dateFormat': '日期格式',
      'settings.short': '简短',
      'settings.full': '完整',
      'settings.local': '本地（含周几）',
      'settings.graphStyle': '图样式',
      'settings.palette': '泳道配色',
      'settings.classic': '经典',
      'settings.accessible': '易辨识',
      'settings.resize': '调整图谱预览高度',
      'settings.appearance': '显示偏好',
      'settings.integration': '仓库与集成',
      'settings.graphTab': '图谱与标签',
      'settings.menuTab': '右键菜单',
      'settings.resetPage': '重置本页',
      'settings.resetHint': '恢复当前仓库的显示偏好、列宽和远端分支可见性。保留远端配置、工单规则和隐藏的提交。',
      'settings.diagnostics': '构建与布局诊断',
      'settings.widths': '列宽设置（像素）',
      'settings.fit': '提交说明自动填满剩余空间',
      'settings.labels': '显示标签',
      'settings.columns': '显示列',
      'settings.reset': '恢复默认显示',
      'column.resize': '调整{column}列宽（拖拽或方向键，双击恢复）',
      'column.settings': '列设置',
      'settings.compact': '紧凑',
      'settings.close': '关闭设置',
      'find.noMatches': '无匹配',
      'find.previous': '◂ 上一个',
      'find.next': '下一个 ▸',
      'find.clear': '清除',
      'find.placeholder': '查找提交',
      'find.aria': '查找提交',
      'find.case': '区分大小写',
      'find.regex': '正则',
      'toolbar.aria': 'Git 图谱控件',
      'toolbar.searchPlaceholder': '搜索提交、作者、引用或日期',
      'toolbar.search': '搜索提交',
      'search.truncated': '仅搜索了当前范围内最近 {limit} 条提交，更早的历史尚未扫描。可缩小分支范围后重试。',
      'toolbar.branchPlaceholder': '例如 main, release-*，逗号分隔',
      'toolbar.branch': '分支过滤',
      'toolbar.refFilter': '显示提交',
      'toolbar.allRefs': '全部',
      'toolbar.localBranches': '本地分支',
      'toolbar.remoteBranches': '远程分支',
      'toolbar.sort': '提交排序',
      'toolbar.sortDate': '日期排序',
      'toolbar.sortAuthorDate': '作者日期排序',
      'toolbar.sortTopological': '拓扑排序',
      'toolbar.includeAll': '所有引用',
      'toolbar.firstParent': '合并时仅沿第一父提交回溯',
      'toolbar.find': '查找',
      'toolbar.filter': '筛选',
      'toolbar.settings': '设置',
      'toolbar.loading': '读取中…',
      'toolbar.refresh': '刷新',
      'toolbar.loadMore': '加载更多提交',
      'column.graph': '图谱',
      'column.description': '提交说明',
      'column.date': '日期',
      'column.author': '作者',
      'column.commit': '提交',
  };
  /** English must cover every key in the Chinese dictionary. */
  exports.en = {
      'ws.commit': "Commit",
      'ws.stage': "Stage",
      'ws.unstage': "Unstage",
      'ws.allStage': "Stage all",
      'ws.allUnstage': "Unstage all",
      'ws.index': "Staged",
      'ws.work': "Unstaged",
      'ws.conflict': "Resolve conflicts first",
      'ws.amend': "Amend last commit (rewrites history)",
      'ws.message': "Commit message",
      'ws.restore': "Restore this version…",
      'ws.apply': "Restore to working tree",
      'ws.exists': "Overwrite the working file and keep the index intact.",
      'ws.missing': "Recreate the historical path. Renamed files are kept.",
      'ws.undo': "Undo restore",
      'ws.restored': "Restored. The last 10 restores can be undone in this server session.",
      'ws.delete': "Delete local branch",
      'ws.force': "commits outside HEAD. Force delete",
      'ws.merged': "All commits are in HEAD",
      'ws.pr': "Create PR / MR",
      'ws.open': "Open in browser ↗",
      'ws.remote': "Remote",
      'ws.provider': "Provider",
      'ws.source': "Source branch",
      'ws.target': "Target branch",
      'ws.push': "Push the source branch and refresh first.",
      'ws.custom': "Custom",
      'ws.blame': "Blame",
      'ws.next': "Next 200 lines",
      'ws.prev': "Previous 200 lines",
      'ws.normal': "Show whitespace changes",
      'ws.amount': "Ignore space changes",
      'ws.all': "Ignore all whitespace",
      'ws.eol': "Ignore trailing whitespace",
      'ws.cr': "Ignore CR at EOL",
      'ws.old': "Before",
      'ws.new': "After",
      'ws.upstream': "Upstream (local refs)",
      'ws.none': "No upstream",
      'ws.unknown': "Upstream unavailable",
      'ws.same': "Identical content",
      'ws.done': "Done",
      'ws.edit': "View diff",
      'issue.title': 'Issue Linking',
      'issue.description': 'Issue Linking converts issue numbers in commit messages into hyperlinks that open the issue in your issue tracking system.',
      'issue.add': 'Add Issue Linking',
      'issue.remove': 'Remove',
      'issue.edit': 'Edit',
      'issue.addTitle': 'Add Issue Linking to this Repository',
      'issue.editTitle': 'Edit Issue Linking for this Repository',
      'issue.regex': 'Issue Regex',
      'issue.regexHelp': 'Match the issue number with a regular expression. Its capturing groups are substituted into the Issue URL.',
      'issue.urlHelp': 'Use placeholders ($1, $2, etc.) for the groups captured by the Issue Regex.',
      'issue.url': 'Issue URL',
      'issue.global': 'Use Globally',
      'issue.globalHelp': 'Use as the default for all repositories. Individual repositories can override it.',
      'issue.example': 'For example, link #123 in commit messages to issue 123 on GitHub.',
      'issue.detected': 'The prefilled Issue Regex was detected in commit messages in this repository. Review it before saving.',
      'issue.save': 'Save',
      'issue.back': 'Go Back',
      'issue.invalidRegex': 'Invalid Issue Regex',
      'issue.invalidUrl': 'Invalid Issue URL',
      'issue.groupRequired': 'The regular expression does not contain a capturing group ( ).',
      'issue.placeholderRequired': 'The Issue URL does not contain any placeholders ($1, $2, etc.) for the issue number components captured in the Issue Regex.',
      'issue.removeGlobal': 'Are you sure you want to remove the globally configured Issue Linking in Git Graph?',
      'issue.removeLocal': 'Are you sure you want to remove Issue Linking from this repository?',
      'issue.removeOverride': 'Are you sure you want to remove the locally configured Issue Linking from this repository?',
      'issue.yesRemove': 'Yes, remove',
      'issue.open': 'Open URL',
      'issue.copy': 'Copy URL to Clipboard',
      'issue.saveFailed': 'Unable to save Issue Linking',
      'remote.configuration': 'Remote Configuration',
      'remote.col.remote': 'Remote',
      'remote.col.url': 'URL',
      'remote.col.type': 'Type',
      'remote.col.action': 'Action',
      'remote.add': 'Add Remote',
      'remote.fetch': 'Fetch from Remote…',
      'remote.prune': 'Prune Remote…',
      'remote.edit': 'Edit Remote…',
      'remote.remove': 'Delete Remote…',
      'remote.empty': 'There are no remotes configured for this repository.',
      'remote.name': 'Name',
      'remote.fallback': 'Leave blank to use the Fetch URL',
      'remote.immediate': 'Fetch Immediately',
      'remote.show': 'Show branches of this remote',
      'remote.hide': 'Hide branches of this remote',
      'remote.unset': 'Not Set',
      'remote.fetchAll': 'Fetch from Remote(s)',
      'remote.fetchAllPrune': 'Fetch & Prune from Remote(s)',
      'remote.pruneInfo': 'Before fetching, remove any remote-tracking references that no longer exist on the remote.',
      'remote.tagsInfo': 'Before fetching, remove any local tags that no longer exist on the remote. Requires Git >= 2.17.0, and Prune to be enabled.',
      'remote.prompt.add': 'Add a new remote to this repository:',
      'remote.prompt.edit': 'Edit the remote {name}:',
      'remote.prompt.fetch': 'Are you sure you want to fetch from the remote {name}?',
      'remote.prompt.prune': 'Are you sure you want to prune remote-tracking references that no longer exist on the remote {name}?',
      'remote.prompt.remove': 'Are you sure you want to delete the remote {name}?',
      'remote.submit.add': 'Add Remote',
      'remote.submit.edit': 'Save Changes',
      'remote.submit.fetch': 'Yes, fetch',
      'remote.submit.prune': 'Yes, prune',
      'remote.submit.remove': 'Yes, delete',
      'remote.running.add': 'Adding Remote…',
      'remote.running.edit': 'Saving Changes to Remote…',
      'remote.running.remove': 'Deleting Remote…',
      'remote.running.fetch': 'Fetching from Remote…',
      'remote.running.fetchAll': 'Fetching from Remote(s)…',
      'remote.pushStash': 'Stash uncommitted changes…',
      'remote.prompt.pushStash': 'Are you sure you want to stash the uncommitted changes?',
      'remote.submit.pushStash': 'Yes, stash',
      'remote.running.pushStash': 'Stashing Uncommitted Changes…',
      'remote.pushStashError': 'Unable to Stash Uncommitted Changes',
      'stash.message': 'Message',
      'stash.optional': 'Optional',
      'stash.includeUntracked': 'Include Untracked',
      'stash.includeInfo': 'Include all untracked files in the stash, and then clean them from the working directory.',
      'remote.applyStash': 'Apply Stash…',
      'remote.copyName': 'Copy Stash Name to Clipboard',
      'remote.copyHash': 'Copy Stash Hash to Clipboard',
      'remote.prompt.applyStash': 'Are you sure you want to apply the stash {name}?',
      'remote.submit.applyStash': 'Yes, apply stash',
      'remote.running.applyStash': 'Applying Stash…',
      'remote.applyStashError': 'Unable to Apply Stash',
      'stash.reinstateIndex': 'Reinstate Index',
      'stash.indexInfo': 'Attempt to reinstate the indexed changes, in addition to the working tree’s changes.',
      'remote.branchFromStash': 'Create Branch from Stash…',
      'remote.prompt.branchFromStash': 'Create a branch from stash {name} with the name:',
      'remote.submit.branchFromStash': 'Create Branch',
      'remote.running.branchFromStash': 'Creating Branch…',
      'remote.branchFromStashError': 'Unable to Create Branch from Stash',
      'stash.branchName': 'Branch name',
      'remote.popStash': 'Pop Stash…',
      'remote.prompt.popStash': 'Are you sure you want to pop the stash {name}?',
      'remote.submit.popStash': 'Yes, pop stash',
      'remote.running.popStash': 'Popping Stash…',
      'remote.popStashError': 'Unable to Pop Stash',
      'remote.dropStash': 'Drop Stash…',
      'remote.prompt.dropStash': 'Are you sure you want to drop the stash {name}?',
      'remote.submit.dropStash': 'Yes, drop',
      'remote.running.dropStash': 'Dropping Stash…',
      'remote.dropStashError': 'Unable to Drop Stash',
      'stash.invalidName': 'Unable to Create Branch, one or more invalid characters entered.',
      'remote.cherryPick': 'Cherry Pick…',
      'remote.revert': 'Revert…',
      'remote.prompt.cherryPick': 'Are you sure you want to cherry pick commit {name}?',
      'remote.prompt.revert': 'Are you sure you want to revert commit {name}?',
      'remote.prompt.revertMerge': 'Revert merge commit {name}? Choose the parent hash on the main branch to revert relative to.',
      'remote.parentHash': 'Parent Hash',
      'remote.parentInfo': 'Choose the parent hash on the main branch, to cherry pick the commit relative to.',
      'remote.recordOrigin': 'Record Origin',
      'remote.recordOriginInfo': 'Append (cherry picked from commit …) to the commit message.',
      'remote.pickNoCommitInfo': 'Stage the cherry-picked changes so you can select and commit specific parts.',
      'remote.submit.cherryPick': 'Yes, cherry pick',
      'remote.submit.revert': 'Yes, revert',
      'remote.running.cherryPick': 'Cherry picking Commit…',
      'remote.running.revert': 'Reverting Commit…',
      'remote.running.recoverReplay': 'Updating commit operation…',
      'remote.cherryPickError': 'Unable to Cherry Pick Commit',
      'remote.revertError': 'Unable to Revert Commit',
      'remote.recoverReplayError': 'Unable to update operation',
      'remote.confirm.continue': 'Continue the operation on {name}?',
      'remote.confirm.abort': 'Abort the operation on {name} and undo its changes?',
      'remote.confirm.skip': 'Skip commit {name}?',
      'remote.step.continue': 'Continue',
      'remote.step.abort': 'Abort',
      'remote.step.skip': 'Skip',
      'remote.active.cherryPick': 'Cherry pick in progress',
      'remote.active.revert': 'Revert in progress',
      'remote.merge': 'Merge into current branch…',
      'remote.prompt.merge': 'Merge {kind} {name} into {branch} (the current branch)?',
      'remote.mergeKind.local': 'branch',
      'remote.mergeKind.remote': 'remote-tracking branch',
      'remote.mergeKind.commit': 'commit',
      'remote.mergeSquashInfo': 'Create one commit with the changes from this {kind}.',
      'remote.noCommit': 'No Commit',
      'remote.noCommitInfo': 'Stage the merge result for review before committing. A fast-forward moves the branch immediately.',
      'remote.submit.merge': 'Yes, merge',
      'remote.running.merge': 'Merging…',
      'remote.mergeError': 'Unable to merge into current branch',
      'remote.mergeResult.merged': 'Merge completed.',
      'remote.mergeResult.unchanged': 'Already up to date.',
      'remote.mergeResult.staged': 'Merge changes are staged.',
      'remote.mergeConflicts': 'Resolve and stage conflicting files, then refresh.',
      'remote.mergeReady': 'Merge ready to commit.',
      'remote.submit.continueMerge': 'Continue merge',
      'remote.submit.abortMerge': 'Abort merge',
      'remote.prompt.continueMerge': 'Commit the staged merge result on {branch}?',
      'remote.prompt.abortMerge': 'Abort the merge on {branch} and undo its changes?',
      'remote.running.continueMerge': 'Completing merge…',
      'remote.running.abortMerge': 'Aborting merge…',
      'remote.continueMergeError': 'Unable to continue merge',
      'remote.abortMergeError': 'Unable to abort merge',
      'remote.pullBranch': 'Pull into current branch…',
      'remote.prompt.pullBranch': 'Pull the remote branch {name} into {branch}? If a merge is required:',
      'remote.pullNoFastForward': 'Create a new commit even if fast-forward is possible',
      'remote.pullSquash': 'Squash Commits',
      'remote.pullSquashInfo': 'Create a single commit on the current branch whose effect is the same as merging this remote branch.',
      'remote.submit.pullBranch': 'Yes, pull',
      'remote.running.pullBranch': 'Pulling Branch…',
      'remote.pullBranchError': 'Unable to Pull Branch',
      'remote.pullRefreshFailed': 'Pull completed, but refreshing the graph failed.',
      'remote.retryRefresh': 'Retry refresh',
      'remote.pullCurrent': 'Pull completed. HEAD is unchanged.',
      'remote.pullAdvanced': 'Pull completed: {before} → {after}',
      'remote.pushBranch': 'Push Branch…',
      'remote.prompt.pushBranch': 'Are you sure you want to push the branch {branch}?',
      'remote.prompt.pushBranchSingle': 'Are you sure you want to push the branch {branch} to the remote {name}?',
      'remote.pushTo': 'Push to Remote(s)',
      'remote.chooseRemotes': 'Select remotes',
      'remote.setUpstream': 'Set Upstream',
      'remote.pushMode': 'Push Mode',
      'remote.normal': 'Normal',
      'remote.submit.pushBranch': 'Yes, push',
      'remote.running.pushBranch': 'Pushing Branch…',
      'remote.pushBranchError': 'Error: Unable to Push Branch',
      'remote.fetchBranchError': 'Error: Unable to Fetch into Local Branch',
      'remote.fetchBranch': 'Fetch into local branch…',
      'remote.prompt.fetchBranch': 'Are you sure you want to fetch the remote branch {name} into the local branch {branch}?',
      'remote.forceFetch': 'Force Fetch',
      'remote.forceFetchInfo': 'Force the local branch to be reset to this remote branch.',
      'remote.submit.fetchBranch': 'Yes, fetch',
      'remote.running.fetchBranch': 'Fetching Branch…',
      'remote.running.prune': 'Pruning Remote…',
      'remote.error': 'Remote operation failed',
      'remote.dismiss': 'Dismiss',
      'common.unknown': 'Unknown',
      'details.authorDate': 'Author date',
      'details.committerDate': 'Committer date',
      'details.key': 'Signature Key ID',
      'details.copyKey': 'Copy signature Key ID',
      'signature.G': 'Valid signature',
      'signature.U': 'Good signature; unknown trust',
      'signature.X': 'Good but expired signature',
      'signature.Y': 'Good signature; expired key',
      'signature.R': 'Signature made by a revoked key',
      'signature.E': 'Signature cannot be verified',
      'signature.B': 'Invalid signature',
      'settings.groupRefs': 'References',
      'settings.groupDate': 'Dates',
      'settings.groupAuthor': 'Author and avatars',
      'settings.groupColumns': 'Commit list',
      'settings.groupGraph': 'Graph',
      'settings.combineReferences': 'Combine matching local and remote labels',
      'settings.dateSource': 'Date source',
      'settings.richText': 'Commit message formatting and links',
      'settings.showAvatars': 'Fetch real author avatars',
      'settings.avatarSource': 'Avatar source',
      'settings.avatarAuto': 'Automatic',
      'settings.avatarGravatar': 'Gravatar only',
      'settings.avatarHint': 'Uses external avatar services: GitHub repositories look up public commits by author email; other repositories ask the Git host (Gitea/Gogs), then Gravatar. Initials remain when no image is found.',
      'avatar.source': '{provider} author avatar',
      'avatar.providerHost': 'this repository\'s Git host',
      'avatar.missing': '{name} · no public avatar for this email (no Gravatar account, and this repository\'s Git host has none either) · {email}',
      'view.title': 'dsh-git-graph',
      'guide.description': 'Explore Git history, review diffs and manage branches and repositories',
      'branch.aria': 'Branches',
      'branch.title': 'Branches',
      'branch.local': 'Local branches',
      'branch.remote': 'Remote branches',
      'branch.current': 'current',
      'branch.jump': 'Go to the latest commit of {name}',
      'branch.focusHint': 'Show this branch only',
      'branch.focusActive': 'Showing {name} only',
      'branch.menuAria': 'Branch actions for {name}',
      'branch.focusAndLocate': 'Focus and locate',
      'branch.checkout': 'Check out branch',
      'branch.checkoutPendingShort': 'Checking out…',
      'branch.checkoutLabel': 'Check out branch {name}',
      'branch.doubleClickCheckout': 'Double-click to check out',
      'branch.checkoutPending': 'Checking out {name}…',
      'branch.checkoutSuccess': 'Checked out {branch}; HEAD is now {head}',
      'branch.checkoutAlready': 'Already on branch {branch}',
      'branch.checkoutFailed': 'Could not check out branch: {message}',
      'branch.checkoutReadFailed': 'The branch was switched, but the graph could not be re-read. The view may be stale; refresh to confirm the current HEAD.',
      'branch.copyName': 'Copy branch name',
      'branch.showAll': 'Show all branches',
      'branch.menu.aria': 'Branch actions for {name}',
      'branch.menu.focus': 'Focus and locate',
      'branch.menu.copy': 'Copy branch name',
      'branch.rename': 'Rename branch…',
      'branch.filterAdd': 'Add to branch filter',
      'branch.filterRemove': 'Remove from branch filter',
      'branch.filterAria': 'Filter branch {name}',
      'branch.filterActive': 'Filtering {count} branches',
      'branch.filterLimit': 'You can filter up to {limit} branches at once.',
      'branch.presets': 'Named presets',
      'branch.applyPreset': 'Apply preset {name}',
      'branch.trackCheckout': 'Check out tracking branch',
      'branch.trackCheckoutAria': 'Create or select a local branch from {name}',
      'branch.missing': 'The branch no longer exists; the current view was not changed.',
      'branch.search': 'Filter branch names…',
      'branch.empty': 'This repository has no branches yet.',
      'branch.detached': 'Detached HEAD',
      'repository.switch': 'Switch repository',
      'repository.current': 'Switch repository, current: {name}',
      'repository.main': 'Main repository',
      'repository.submodules': 'Submodules',
      'repository.uninitialized': 'Not initialized',
      'repository.error': 'Could not load repositories: {message}',
      'repository.workspace': 'Workspace repositories',
      'repository.none': 'No repository selected',
      'repository.noneHint': 'Select, scan, or add a repository to view its graph.',
      'repository.scanDepth': 'Scan depth',
      'repository.scan': 'Scan repositories',
      'repository.scanning': 'Scanning…',
      'repository.add': 'Add repository',
      'repository.adding': 'Adding…',
      'repository.addPath': 'Repository path',
      'repository.remove': 'Remove {path} from list',
      'repository.restoreMain': 'Restore main repository',
      'repository.empty': 'No repositories to show.',
      'repository.addErrorInvalid': 'Enter a workspace-relative repository path.',
      'repository.addErrorOutside': 'The repository path escapes the workspace or contains a link.',
      'repository.addErrorNotRoot': 'The target is not its own Git worktree root.',
      'repository.addErrorPermission': 'The repository path is not accessible.',
      'repository.addErrorUnavailable': 'The repository path is missing or stale.',
      'repository.addErrorLimit': 'Up to {limit} repositories can be added. Remove one first.',
      'repository.addErrorNotGit': 'The target directory is not a Git repository.',
      'repository.addErrorGeneric': 'Could not add repository: {message}',
      'branch.loading': 'Loading branches…',
      'status.detached': 'Detached HEAD',
      'filter.title': 'Filter commits',
      'filter.scope': 'History scope',
      'filter.head': 'HEAD only',
      'filter.matching': 'Matching branches',
      'filter.selected': '{count} selected branches',
      'filter.activeCount': '{count} filters',
      'filter.reset': 'Reset filters',
      'filter.startup': 'On startup',
      'filter.startupAll': 'All branches',
      'filter.startupCurrent': 'Current branch',
      'filter.startupSelected': 'Selected branches',
      'filter.presetName': 'Preset name',
      'filter.savePreset': 'Save preset',
      'filter.presetSaved': 'Preset {name} saved',
      'filter.presetInvalid': 'Enter a branch glob and a valid preset name first.',
      'filter.presetNoMatch': 'No branches match “{name}”.',
      'filter.cancel': 'Cancel',
      'filter.branchPresetPlaceholder': 'e.g. release-*',
      'common.close': 'Close',
      'common.copied': 'Copied',
      'common.copyFailed': 'Copy failed; retry',
      'common.retry': 'Retry',
      'common.copyHash': 'Copy hash',
      'common.copyPath': 'Copy path',
      'common.noSubject': '(no subject)',
      'status.clean': 'Working tree clean',
      'status.dirty': 'Uncommitted changes',
      'status.notGit': 'The current directory is not a Git repository.',
      'status.empty': 'This Git repository has no commits yet.',
      'status.noMatches': 'No commits match the current filters.',
      'status.loadingWorkspace': 'Reading the current workspace…',
      'status.loadingGraph': 'Loading Git Graph…',
      'error.graph': 'Could not load Git Graph: {message}',
      'refs.aria': 'References',
      'refs.copy': 'Copy reference {name}',
      'refs.current': 'Current branch',
      'refs.filterHint': 'Only loaded commits carrying this reference type are shown; dashed lines indicate unloaded or filtered parents.',
      'refs.remoteHint': 'Remote-tracking references are local records. Refresh does not fetch.',
      'graph.aria': 'Git commit graph',
      'graph.selectCommit': 'Select commit {hash} {subject}',
      'graph.head': 'Current HEAD',
      'file.status.A': 'Added',
      'file.status.M': 'Modified',
      'file.status.D': 'Deleted',
      'file.status.R': 'Renamed',
      'file.status.T': 'Type changed',
      'file.status.U': 'Conflicted',
      'file.openDiff': 'View diff · {path}',
      'file.contentMode': 'File content view',
      'file.diffMode': 'Diff',
      'review.start': 'Start review',
      'review.end': 'End review',
      'review.count': 'Reviewed {count}/{total}',
      'review.pending': 'Pending review',
      'review.reviewed': 'Reviewed',
      'review.markPending': 'Mark as Not Reviewed',
      'review.markReviewed': 'Mark as Reviewed',
      'review.storageUnavailable': 'Review progress could not be saved; it will last for this view only.',
      'source.mode': 'Full source',
      'source.side': 'Source version',
      'source.old': 'Old version',
      'source.new': 'New version',
      'source.absent': 'This file does not exist in this version.',
      'source.version': 'Version {hash} · {path}',
      'source.size': '{size} bytes',
      'source.copy': 'Copy source',
      'source.aria': 'Full historical source',
      'source.loading': 'Loading full source…',
      'source.error': 'Could not load full source: {message}',
      'source.empty': 'This version is an empty file.',
      'source.binary': 'Binary files cannot be displayed as text source.',
      'source.tooLarge': 'The file is {size} bytes and exceeds the source read limit. Its content was not loaded.',
      'file.noStats': 'No text statistics',
      'file.changedCount': 'Changed files ({count})',
      'details.message': 'Commit message',
      'graph.headUnavailable': 'HEAD is outside the loaded or filtered results.',
      'find.invalidRegex': 'Invalid regular expression',
      'file.viewMode': 'File view mode',
      'file.list': 'List',
      'file.tree': 'Tree',
      'details.select': 'Select a commit to view its details',
      'details.info': 'Commit info',
      'details.collapse': 'Collapse commit details',
      'details.empty': 'No files changed',
      'details.search': 'Search files',
      'details.noMatch': 'No matching files',
      'details.all': 'All files',
      'details.unread': 'Unread only',
      'details.prev': 'Previous file',
      'details.next': 'Next file',
      'details.back': 'Back to files',
      'details.resize': 'Drag vertically to resize, double-click to reset',
      'details.width': 'Drag horizontally to resize, double-click to reset',
      'details.timeline': 'File history',
      'details.moreHistory': 'Load older commits',
      'details.historyEmpty': 'No file history at this revision',
      'details.searchDiff': 'Search diff',
      'details.prevChange': 'Previous change',
      'details.nextChange': 'Next change',
      'details.expand': 'Show more context',
      'details.collapseContext': 'Reset context',
      'details.prevHit': 'Previous match',
      'details.nextHit': 'Next match',
      'details.aria': 'Commit details',
      'details.author': 'Author',
      'details.date': 'Date',
      'details.committer': 'Committer',
      'details.signature': 'Signature',
      'details.signed': 'Signature {status}',
      'details.unsigned': 'Unsigned',
      'details.parents': 'Parents',
      'details.root': '(root)',
      'details.parentJump': 'Jump to parent {hash}',
      'details.parentHidden': 'This parent is hidden by the current filter',
      'details.parentUnloaded': 'This parent is not loaded or is beyond a shallow boundary',
      'details.parentCopy': 'Copy full parent hash',
      'details.refs': 'References',
      'details.loading': 'Loading commit details…',
      'details.error': 'Could not load details: {message}',
      'diff.old': 'Old',
      'diff.new': 'New',
      'diff.content': 'Content',
      'diff.error': 'Could not load file diff: {message}',
      'diff.loading': 'Loading file changes…',
      'diff.binary': 'Binary file changes cannot be previewed as a text diff',
      'diff.noChanges': 'These versions have no line changes in this file.',
      'worktree.title': 'Uncommitted changes',
      'worktree.open': 'View uncommitted changes',
      'worktree.error': 'Could not load uncommitted changes: {message}',
      'worktree.loading': 'Loading uncommitted changes…',
      'worktree.empty': 'The working tree has no uncommitted changes.',
      'worktree.label': 'Working tree',
      'worktree.diffError': 'Could not load working-tree file diff: {message}',
      'worktree.diffLoading': 'Loading working-tree file changes…',
      'worktree.noChanges': 'This file has no line changes in the working tree.',
      'compare.title': 'Compare commits',
      'compare.open': 'Compare commit…',
      'compare.close': 'Close comparison',
      'compare.base': 'Base commit',
      'compare.range': 'Comparing {base} → {target}',
      'compare.loading': 'Comparing commits…',
      'compare.selectDifferent': 'Select a different base commit.',
      'compare.error': 'Comparison failed: {message}',
      'compare.empty': 'There are no file changes between these commits.',
      'commit.menuAria': 'Commit actions for {subject}',
      'commit.copyHash': 'Copy full hash',
      'commit.copySubject': 'Copy commit subject',
      'commit.compareWithSelected': 'Compare with selected commit',
      'commit.compareWorkingTree': 'Compare with current working tree',
      'commit.hideObject': 'Hide this object from the graph',
      'commit.createBranch': 'Create branch…',
      'commit.checkout': 'Checkout',
      'commit.checkoutPrompt': 'Checking out {hash} will result in a detached HEAD. Double-click a local branch label to return to a branch.',
      'commit.alwaysAccept': 'Always Accept',
      'commit.confirmCheckout': 'Yes, checkout',
      'commit.checkoutFailed': 'Could not check out commit: {message}',
      'commit.detachedAt': 'Detached HEAD · {hash}',
      'commit.addTag': 'Create Tag…',
      'commit.copyFailed': 'Copy failed; retry',
      'file.menuAria': 'File actions for {path}',
      'file.menu.diff': 'View Diff',
      'file.menu.history': 'View historical source',
      'file.menu.compareWorking': 'Compare with current working file',
      'file.menu.openWorking': 'View current working file',
      'file.menu.openExternal': 'Open in system application',
      'file.openExternalError': 'Could not open in a system application: {message}',
      'file.externalUnavailable': 'The Host did not offer a system application opener; the built-in read-only preview remains available.',
      'file.menu.copyRelative': 'Copy relative path',
      'file.menu.copyAbsolute': 'Copy absolute path',
      'worktree.compareTitle': 'Historical commit ↔ current working tree',
      'worktree.compareBase': 'History baseline',
      'worktree.compareFiles': 'Working-tree changes ({count})',
      'worktree.compareLoading': 'Comparing the historical commit with the actual working tree…',
      'worktree.compareError': 'Could not read the working-tree comparison: {message}',
      'worktree.baseline': 'Choose a historical baseline commit',
      'worktree.chooseBaseline': 'Compare with a historical commit…',
      'worktree.compareBaseline': 'Compare selected historical commit',
      'worktree.current': 'Current working file',
      'worktree.currentLoading': 'Loading current working file…',
      'worktree.currentError': 'Could not read current working file: {message}',
      'diff.layout': 'Toggle side-by-side or single-column Diff',
      'diff.split': 'Side by side',
      'diff.unified': 'Single column',
      'tag.detailsAria': 'Tag details: {name}',
      'tag.annotated': 'Annotated tag',
      'tag.lightweight': 'Lightweight tag',
      'tag.object': 'Tag object',
      'tag.target': 'Target',
      'tag.tagger': 'Tagger',
      'tag.date': 'Tagger date',
      'tag.message': 'Tag message',
      'tag.signature': 'Signature status',
      'tag.signaturePending': 'Signature marker detected; verification is pending and not trusted',
      'tag.unreachable': 'Tag target is unreachable or missing',
      'tag.locate': 'Locate target commit',
      'tag.copyTarget': 'Copy target hash',
      'tag.missing': 'Tag {name} no longer exists or cannot be read',
      'tag.menuAria': 'Tag actions: {name}',
      'tag.detailsMenu': 'View Details',
      'tag.deleteMenu': 'Delete Tag…',
      'tag.archiveMenu': 'Create Archive…',
      'tag.copyMenu': 'Copy Tag Name',
      'tag.deleteFrom': 'Also delete from {remote}',
      'tag.deleteRemote': 'Also delete from remote',
      'tag.localOnly': 'Local only',
      'tag.archiveFormat': 'Archive format',
      'tag.deleteSubmit': 'Delete',
      'tag.archiveSubmit': 'Download',
      'tag.pushMenu': 'Push Tag…',
      'tag.pushAria': 'Push Tag',
      'tag.pushTitle': 'Push Tag',
      'tag.pushTag': 'Tag',
      'tag.pushRemote': 'Remote',
      'tag.pushRemotes': 'Remotes',
      'tag.pushRemoteSuccess': 'Pushed to {remote}',
      'tag.pushRemoteFailed': 'Push to {remote} failed: {message}',
      'tag.pushFailed': 'Could not push tag: {message}',
      'tag.pushPending': 'Pushing tag…',
      'tag.pushCancel': 'Cancel',
      'tag.pushSubmit': 'Push',
      'tag.pushSuccess': 'Pushed tag {name} to {remotes}',
      'stash.detailsAria': 'Stash details: {selector}',
      'stash.open': 'Open {selector}',
      'stash.more': 'Details',
      'stash.noFiles': 'No file changes',
      'stash.selector': 'Selector',
      'stash.hash': 'Full hash',
      'stash.base': 'Base commit',
      'stash.index': 'Index commit',
      'stash.untracked': 'Untracked commit',
      'stash.worktreeChanges': 'Working-tree changes',
      'stash.indexChanges': 'Staged changes',
      'stash.untrackedChanges': 'Untracked changes',
      'stash.copySelector': 'Copy selector',
      'stash.copyHash': 'Copy full hash',
      'stash.missing': 'Stash is stale or absent from the current reflog',
      'history.group': 'History paging',
      'history.initial': 'Initial commits',
      'history.increment': 'Commits per load',
      'history.auto': 'Auto-load when scrolled to bottom',
      'history.reflog': 'Include reflog history',
      'history.showTags': 'Tags',
      'history.showBranches': 'Branches',
      'history.showStashes': 'Stashes',
      'history.end': 'All {count} commits are loaded',
      'history.limit': 'The safe limit of {limit} commits is reached; older history remains',
      'history.loaded': '{count} commits loaded',
      'settings.groupVisibility': 'Visibility and dimming',
      'settings.dimNonHead': 'Dim commits outside the HEAD ancestry',
      'settings.hiddenCount': '{count} hidden objects',
      'settings.unhide': 'Restore {hash}',
      'settings.unhideAll': 'Restore all',
      'settings.groupMenu': 'Commit context menu',
      'settings.menuCopyHash': 'Show “Copy hash”',
      'settings.menuCopySubject': 'Show “Copy subject”',
      'settings.menuCompare': 'Show “Compare with selected commit”',
      'settings.menuCompareWorktree': 'Show “Compare with working tree”',
      'settings.menuHide': 'Show “Hide this object from the graph”',
      'find.locatePlaceholder': 'Locate full 40/64-character hash',
      'find.locate': 'Locate commit hash',
      'find.locateNotFound': 'That full hash is not in this repository; it may be beyond a shallow boundary, pruned, or a missing object.',
      'find.locateBeyondLimit': 'That full hash is not within the safe limit of {limit} commits; it may be older, beyond a shallow boundary, pruned, or missing.',
      'find.locateMissing': 'That full hash is absent from the local object database; it may be missing, pruned, or beyond a shallow boundary.',
      'find.locateError': 'Could not inspect the exact commit: {message}',
      'find.locateShallow': 'This commit sits on a shallow boundary with missing parent objects; ancestry may be incomplete.',
      'find.locateUnreachable': 'The commit exists but is not contained by any current branch, tag, HEAD, or stash.',
      'find.locateFiltered': 'The current filter or search hides this commit; it is shown temporarily as the exact located object.',
      'find.locateInvalid': 'Enter a complete 40- or 64-character hexadecimal hash.',
      'find.loadedOnly': 'Find covers only the {count} loaded commits; load more or locate an exact hash.',
      'details.children': 'Children',
      'details.childJump': 'Jump to child {hash}',
      'details.childHidden': 'This child is hidden by the current filter',
      'details.childUnloaded': 'This child is not loaded',
      'reachability.aria': 'Commit reachability',
      'reachability.loading': 'Inspecting commit relations…',
      'reachability.unknown': 'Relations unknown (query failed or incomplete)',
      'reachability.head': 'HEAD',
      'reachability.branch': 'Branches',
      'reachability.tag': 'Tags',
      'reachability.stash': 'Stashes',
      'tracking.title': 'Check out tracking branch',
      'tracking.aria': 'Confirm tracking branch checkout',
      'tracking.remoteRef': 'Remote-tracking reference',
      'tracking.localName': 'Local branch name',
      'tracking.existing': 'Check out the existing local branch {name} (leave its upstream unchanged)',
      'tracking.createHint': 'Create local branch {name} with upstream {upstream}.',
      'tracking.existingHint': 'Check out the existing local branch {name} without overwriting its commit or upstream.',
      'tracking.nameOccupied': 'Local branch {name} already exists. Select the option above to use it, or choose another name.',
      'tracking.create': 'Create and check out',
      'tracking.selectExisting': 'Check out branch',
      'tracking.cancel': 'Cancel',
      'tracking.pending': 'Checking out tracking branch…',
      'tracking.failed': 'Tracking checkout failed: {message}',
      'tracking.readFailed': 'The branch was handled, but the graph could not be re-read. Refresh to confirm HEAD.',
      'tracking.partial': 'Git may have changed partially; its real state was re-read.',
      'tracking.success': 'Created {branch}; HEAD {head}; upstream {upstream}',
      'tracking.successExisting': 'Checked out {branch}; upstream {upstream}',
      'tracking.noUpstream': 'none',
      'createBranch.title': 'Create branch',
      'createBranch.aria': 'Create branch',
      'createBranch.repository': 'Target repository',
      'createBranch.commit': 'Commit hash',
      'createBranch.name': 'Branch name',
      'createBranch.checkout': 'Check out after creating',
      'createBranch.create': 'Create branch',
      'createBranch.cancel': 'Cancel',
      'createBranch.pending': 'Creating branch…',
      'createBranch.failed': 'Could not create branch: {message}',
      'createBranch.createHint': 'Only the local branch ref is created; HEAD, the index and working-tree files stay unchanged.',
      'createBranch.checkoutHint': 'Switch to the new branch after creating it. No upstream is configured and Git still protects the working tree.',
      'createBranch.success': 'Created {branch}; tip {tip}; HEAD {head}',
      'createBranch.successCheckedOut': 'Created and checked out {branch}; HEAD {head}',
      'createBranch.readFailed': 'The branch was created, but the graph could not be re-read. Refresh to confirm its actual tip and HEAD.',
      'addTag.title': 'Create Tag',
      'addTag.aria': 'Create Tag',
      'addTag.repository': 'Target repository',
      'addTag.commit': 'Commit hash',
      'addTag.name': 'Tag name',
      'addTag.type': 'Tag type',
      'addTag.annotated': 'Annotated',
      'addTag.lightweight': 'Lightweight',
      'addTag.message': 'Tag message',
      'addTag.create': 'Create Tag',
      'addTag.cancel': 'Cancel',
      'addTag.pending': 'Creating tag…',
      'addTag.failed': 'Could not create tag: {message}',
      'addTag.recentTags': 'Most recent tag(s) in the loaded commits: {tags}.',
      'addTag.annotatedHint': 'Creates an annotated tag and preserves the message verbatim. Signing follows the selected repository’s gitgraph.signTags setting; remotes are never force-pushed.',
      'addTag.annotatedSignedHint': 'Creates an annotated tag with git tag -s using Git’s normal signing configuration; signing failures are reported as Git returns them.',
      'addTag.lightweightHint': 'A lightweight tag creates only the refs/tags ref. It never creates a tag object and is never signed.',
      'addTag.pushToRemote': 'Push to remote',
      'addTag.noPush': 'Don’t push',
      'addTag.pushLocalHint': 'Local creation is the default. A remote is pushed only after Git reads the created tag back.',
      'addTag.pushHint': 'After creating and reading the tag back from Git, push it to {remote}. A remote tag is never force-pushed.',
      'addTag.conflict': 'A tag named {name} already exists. The local tag is replaced only after an explicit overwrite.',
      'addTag.conflictObject': 'Current tag object {object}, target {target}. Overwrite is bound to this old object and read back from Git.',
      'addTag.overwritePending': 'Replacing the local tag…',
      'addTag.chooseAnother': 'Choose another name',
      'addTag.overwrite': 'Overwrite existing Tag',
      'addTag.success': 'Created tag {name} ({type}) at {target}',
      'addTag.successPushed': 'Created tag {name} at {target} and pushed it to {remotes}',
      'addTag.pushFailedLocal': 'Tag was created locally, but the push failed: {name}',
      'addTag.readFailed': 'The tag was created, but the graph could not be re-read. Refresh to confirm the actual ref and target.',
      'renameBranch.title': 'Rename branch',
      'renameBranch.aria': 'Rename branch',
      'renameBranch.repository': 'Target repository',
      'renameBranch.oldBranch': 'Old branch',
      'renameBranch.oldRef': 'Full ref',
      'renameBranch.name': 'New branch name',
      'renameBranch.rename': 'Rename',
      'renameBranch.cancel': 'Cancel',
      'renameBranch.pending': 'Renaming branch…',
      'renameBranch.failed': 'Could not rename branch: {message}',
      'renameBranch.hint': 'Only a local branch ref is renamed; no existing branch is overwritten and no remote ref is touched. Git keeps HEAD, reflog, branch configuration and upstream.',
      'renameBranch.success': 'Renamed branch to {branch}; tip {tip}; HEAD {head}',
      'renameBranch.readFailed': 'The branch was renamed, but the graph could not be re-read. Refresh to confirm the actual ref and HEAD.',
      'metadata.empty': 'No tags or stash entries',
      'metadata.loading': 'Loading tags and stashes…',
      'metadata.error': 'Tags and stashes unavailable: {message}',
      'metadata.tags': 'Tags',
      'metadata.stashes': 'Stashes',
      'metadata.lightweight': 'Lightweight tag',
      'settings.showDate': 'Date',
      'settings.showAuthor': 'Author',
      'settings.showHash': 'Hash',
      'settings.dateFormat': 'Date format',
      'settings.short': 'Short',
      'settings.full': 'Full',
      'settings.local': 'Local (including weekday)',
      'settings.graphStyle': 'Graph style',
      'settings.palette': 'Lane colours',
      'settings.classic': 'Classic',
      'settings.accessible': 'Distinct',
      'settings.resize': 'Resize graph preview',
      'settings.appearance': 'Display',
      'settings.integration': 'Repository',
      'settings.graphTab': 'Graph & labels',
      'settings.menuTab': 'Context menu',
      'settings.resetPage': 'Reset page',
      'settings.resetHint': 'Reset display preferences, column widths and remote visibility for this repository. Keep remotes, issue rules and hidden commits.',
      'settings.diagnostics': 'Build and layout diagnostics',
      'settings.widths': 'Column widths (px)',
      'settings.fit': 'Expand description to fill space',
      'settings.labels': 'Labels',
      'settings.columns': 'Columns',
      'settings.reset': 'Reset display defaults',
      'column.resize': 'Resize {column} column (drag or arrow keys; double-click to reset)',
      'column.settings': 'Column settings',
      'settings.compact': 'Compact',
      'settings.close': 'Close settings',
      'find.noMatches': 'No matches',
      'find.previous': '◂ Previous',
      'find.next': 'Next ▸',
      'find.clear': 'Clear',
      'find.placeholder': 'Find commits',
      'find.aria': 'Find commits',
      'find.case': 'Match case',
      'find.regex': 'Regex',
      'toolbar.aria': 'Git graph controls',
      'toolbar.searchPlaceholder': 'Search commits, authors, references or dates',
      'toolbar.search': 'Search commits',
      'search.truncated': 'Only the most recent {limit} commits in this scope were searched. Earlier history was not scanned. Narrow the branch scope and retry.',
      'toolbar.branchPlaceholder': 'e.g. main, release-* (comma separated)',
      'toolbar.branch': 'Branch glob filter',
      'toolbar.refFilter': 'Show commits',
      'toolbar.allRefs': 'All',
      'toolbar.localBranches': 'Local branches',
      'toolbar.remoteBranches': 'Remote branches',
      'toolbar.sort': 'Commit order',
      'toolbar.sortDate': 'Date order',
      'toolbar.sortAuthorDate': 'Author date order',
      'toolbar.sortTopological': 'Topological order',
      'toolbar.includeAll': 'All refs',
      'toolbar.firstParent': 'Follow first parent only',
      'toolbar.find': 'Find',
      'toolbar.filter': 'Filter',
      'toolbar.settings': 'Settings',
      'toolbar.loading': 'Loading…',
      'toolbar.refresh': 'Refresh',
      'toolbar.loadMore': 'Load more commits',
      'column.graph': 'Graph',
      'column.description': 'Description',
      'column.date': 'Date',
      'column.author': 'Author',
      'column.commit': 'Commit',
  };

  }),
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.css = void 0;
  exports.installGitGraphStyles = installGitGraphStyles;
  /**
   * Git Graph styles are injected at runtime so the package remains usable as a
   * direct `file:` dependency. The variables deliberately follow DSH surface
   * tokens of the active Harness theme.
   */
  exports.css = {
      card: 'dsh-git-graph-card',
      header: 'dsh-git-graph-header',
      titleBlock: 'dsh-git-graph-title-block',
      path: 'dsh-git-graph-path',
      clean: 'dsh-git-graph-clean',
      dirty: 'dsh-git-graph-dirty',
      toolbar: 'dsh-git-graph-toolbar',
      toolbarGroup: 'dsh-git-graph-toolbar-group',
      toolbarActions: 'dsh-git-graph-toolbar-actions',
      hint: 'dsh-git-graph-hint',
      headerCell: 'dsh-git-graph-header-cell',
      columnResize: 'dsh-git-graph-column-resize',
      search: 'dsh-git-graph-search',
      select: 'dsh-git-graph-select',
      check: 'dsh-git-graph-check',
      primaryButton: 'dsh-git-graph-primary-button',
      secondaryButton: 'dsh-git-graph-secondary-button',
      graphPanel: 'dsh-git-graph-panel',
      graph: 'dsh-git-graph-svg',
      graphHeader: 'dsh-git-graph-graph-header',
      commitHeader: 'dsh-git-graph-commit-header',
      graphShadow: 'dsh-git-graph-shadow',
      graphLine: 'dsh-git-graph-line',
      graphHitArea: 'dsh-git-graph-hit-area',
      graphNode: 'dsh-git-graph-node',
      graphNodeSelected: 'dsh-git-graph-node-selected',
      workingTreeEdge: 'dsh-git-graph-working-tree-edge',
      workingTreeNode: 'dsh-git-graph-working-tree-node',
      commitList: 'dsh-git-graph-commit-list',
      workingTreeRow: 'dsh-git-graph-working-tree-row',
      workingTreePanel: 'dsh-git-graph-working-tree-panel',
      workingTreeHeader: 'dsh-git-graph-working-tree-header',
      commit: 'dsh-git-graph-commit',
      commitSelected: 'dsh-git-graph-commit-selected',
      commitDescription: 'dsh-git-graph-commit-description',
      commitBody: 'dsh-git-graph-commit-body',
      commitDate: 'dsh-git-graph-commit-date',
      commitAuthor: 'dsh-git-graph-commit-author',
      commitHash: 'dsh-git-graph-commit-hash',
      headDot: 'dsh-git-graph-head-dot',
      hash: 'dsh-git-graph-hash',
      mono: 'dsh-git-graph-mono',
      subject: 'dsh-git-graph-subject',
      refs: 'dsh-git-graph-refs',
      ref: 'dsh-git-graph-ref',
      refIcon: 'dsh-git-graph-ref-icon',
      refName: 'dsh-git-graph-ref-name',
      refCopy: 'dsh-git-graph-ref-copy',
      currentBranch: 'dsh-git-graph-current-branch',
      remoteJoined: 'dsh-git-graph-remote-joined',
      avatar: 'dsh-git-graph-avatar',
      metadataStrip: 'dsh-git-graph-metadata-strip',
      metadataGroup: 'dsh-git-graph-metadata-group',
      metadataLabel: 'dsh-git-graph-metadata-label',
      metaTag: 'dsh-git-graph-meta-tag',
      metaStash: 'dsh-git-graph-meta-stash',
      detailsPanel: 'dsh-git-graph-details-panel',
      detailsHeading: 'dsh-git-graph-details-heading',
      detailsActions: 'dsh-git-graph-details-actions',
      detailsList: 'dsh-git-graph-details-list',
      emptyDetails: 'dsh-git-graph-empty-details',
      detailBody: 'dsh-git-graph-detail-body',
      message: 'dsh-git-graph-message',
      metaCopy: 'dsh-git-graph-meta-copy',
      fileStatus: 'dsh-git-graph-file-status',
      fileChanges: 'dsh-git-graph-file-changes',
      fileChangesHeader: 'dsh-git-graph-file-changes-header',
      fileChangesHeaderRow: 'dsh-git-graph-file-changes-header-row',
      fileChangesTitle: 'dsh-git-graph-file-changes-title',
      fileReviewControls: 'dsh-git-graph-file-review-controls',
      fileReviewCount: 'dsh-git-graph-file-review-count',
      fileReviewHint: 'dsh-git-graph-file-review-hint',
      viewToggle: 'dsh-git-graph-view-toggle',
      viewToggleBtn: 'dsh-git-graph-view-toggle-btn',
      viewToggleActive: 'dsh-git-graph-view-toggle-active',
      fileChangesList: 'dsh-git-graph-file-changes-list',
      fileChange: 'dsh-git-graph-file-change',
      fileChangeStat: 'dsh-git-graph-file-change-stat',
      tree: 'dsh-git-graph-tree',
      treeChildren: 'dsh-git-graph-tree-children',
      treeFolder: 'dsh-git-graph-tree-folder',
      treeFolderToggle: 'dsh-git-graph-tree-folder-toggle',
      treeFolderName: 'dsh-git-graph-tree-folder-name',
      fileList: 'dsh-git-graph-file-list',
      fileLeaf: 'dsh-git-graph-file-leaf',
      fileRecord: 'dsh-git-graph-file-record',
      fileRecordDisabled: 'dsh-git-graph-file-record-disabled',
      fileGlyph: 'dsh-git-graph-file-glyph',
      fileName: 'dsh-git-graph-file-name',
      renamePath: 'dsh-git-graph-rename-path',
      fileCopy: 'dsh-git-graph-file-copy',
      copyIconButton: 'dsh-git-graph-copy-icon-button',
      visuallyHidden: 'dsh-git-graph-visually-hidden',
      relatedHash: 'dsh-git-graph-related-hash',
      hunkHeader: 'dsh-git-graph-hunk-header',
      fileAddDel: 'dsh-git-graph-file-add-del',
      fileAdd: 'dsh-git-graph-file-add',
      fileDel: 'dsh-git-graph-file-del',
      inlineDetails: 'dsh-git-graph-inline-details',
      linkButton: 'dsh-git-graph-link-button',
      fileViewer: 'dsh-git-graph-file-viewer',
      fileViewerHeader: 'dsh-git-graph-file-viewer-header',
      fileViewerTitle: 'dsh-git-graph-file-viewer-title',
      fileViewerMeta: 'dsh-git-graph-file-viewer-meta',
      fileViewerContent: 'dsh-git-graph-file-viewer-content',
      fileViewerToolbar: 'dsh-git-graph-file-viewer-toolbar',
      sourceViewer: 'dsh-git-graph-source-viewer',
      sourceLineNumbers: 'dsh-git-graph-source-line-numbers',
      sourceText: 'dsh-git-graph-source-text',
      diffViewer: 'dsh-git-graph-diff-viewer',
      diffHeader: 'dsh-git-graph-diff-header',
      diffBody: 'dsh-git-graph-diff-body',
      diffLine: 'dsh-git-graph-diff-line',
      diffAdded: 'dsh-git-graph-diff-added',
      diffRemoved: 'dsh-git-graph-diff-removed',
      diffContext: 'dsh-git-graph-diff-context',
      diffLineNo: 'dsh-git-graph-diff-line-no',
      diffMarker: 'dsh-git-graph-diff-marker',
      diffContent: 'dsh-git-graph-diff-content',
      comparePanel: 'dsh-git-graph-compare-panel',
      compareRow: 'dsh-git-graph-compare-row',
      compareHint: 'dsh-git-graph-compare-hint',
      selectWide: 'dsh-git-graph-select-wide',
      loadMore: 'dsh-git-graph-load-more',
      findContainer: 'dsh-git-graph-find-container',
      findInputRow: 'dsh-git-graph-find-input-row',
      findInput: 'dsh-git-graph-find-input',
      findBar: 'dsh-git-graph-find-bar',
      findCount: 'dsh-git-graph-find-count',
      findHighlight: 'dsh-git-graph-find-highlight',
      error: 'dsh-git-graph-error',
      pending: 'dsh-git-graph-pending',
      headerMain: 'dsh-git-graph-header-main',
      branchButton: 'dsh-git-graph-branch-button',
      repositoryButton: 'dsh-git-graph-repository-button',
      repositoryDropdown: 'dsh-git-graph-repository-dropdown',
      repositoryRow: 'dsh-git-graph-repository-row',
      repositoryRowItem: 'dsh-git-graph-repository-row-item',
      repositoryCheck: 'dsh-git-graph-repository-check',
      repositoryUnavailable: 'dsh-git-graph-repository-unavailable',
      repositoryRemove: 'dsh-git-graph-repository-remove',
      repositoryScan: 'dsh-git-graph-repository-scan',
      repositoryEmpty: 'dsh-git-graph-repository-empty',
      repositoryAdd: 'dsh-git-graph-repository-add',
      repositoryAddRow: 'dsh-git-graph-repository-add-row',
      repositoryError: 'dsh-git-graph-repository-error',
      branchLabel: 'dsh-git-graph-branch-label',
      branchName: 'dsh-git-graph-branch-name',
      iconButton: 'dsh-git-graph-icon-button',
      filterButton: 'dsh-git-graph-filter-button',
      filterLabel: 'dsh-git-graph-filter-label',
      filterBadge: 'dsh-git-graph-filter-badge',
      activeFilter: 'dsh-git-graph-active-filter',
      activeFilterClear: 'dsh-git-graph-active-filter-clear',
      body: 'dsh-git-graph-body',
      dropdown: 'dsh-git-graph-dropdown',
      dropdownBody: 'dsh-git-graph-dropdown-body',
      sheet: 'dsh-git-graph-sheet',
      sheetHeader: 'dsh-git-graph-sheet-header',
      sheetTitle: 'dsh-git-graph-sheet-title',
      sheetBody: 'dsh-git-graph-sheet-body',
      sheetGroup: 'dsh-git-graph-sheet-group',
      sheetGroupTitle: 'dsh-git-graph-sheet-group-title',
      sheetField: 'dsh-git-graph-sheet-field',
      sheetLabel: 'dsh-git-graph-sheet-label',
      sheetControl: 'dsh-git-graph-sheet-control',
      sheetNote: 'dsh-git-graph-sheet-note',
      sheetFooter: 'dsh-git-graph-sheet-footer',
      branchList: 'dsh-git-graph-branch-list',
      branchRow: 'dsh-git-graph-branch-row',
      branchRowActive: 'dsh-git-graph-branch-row-active',
      branchRowName: 'dsh-git-graph-branch-row-name',
      branchRowMeta: 'dsh-git-graph-branch-row-meta',
      branchRowBadge: 'dsh-git-graph-branch-row-badge',
      branchRowActions: 'dsh-git-graph-branch-row-actions',
      branchPickerRow: 'dsh-git-graph-branch-picker-row',
      branchFilterCheck: 'dsh-git-graph-branch-filter-check',
      branchPresetList: 'dsh-git-graph-branch-preset-list',
      parentList: 'dsh-git-graph-parent-list',
      parentRow: 'dsh-git-graph-parent-row',
      parentState: 'dsh-git-graph-parent-state',
      dialogBackdrop: 'dsh-git-graph-dialog-backdrop',
      dialog: 'dsh-git-graph-dialog',
      dialogForm: 'dsh-git-graph-dialog-form',
      dialogTitle: 'dsh-git-graph-dialog-title',
      dialogBody: 'dsh-git-graph-dialog-body',
      dialogField: 'dsh-git-graph-dialog-field',
      dialogCheck: 'dsh-git-graph-dialog-check',
      dialogActions: 'dsh-git-graph-dialog-actions',
      dialogError: 'dsh-git-graph-dialog-error',
      trackingRef: 'dsh-git-graph-tracking-ref',
      presetRow: 'dsh-git-graph-preset-row',
      branchContextMenu: 'dsh-git-graph-branch-context-menu',
      branchMenuItem: 'dsh-git-graph-branch-menu-item',
      branchSearch: 'dsh-git-graph-branch-search',
      contextMenu: 'dsh-git-graph-context-menu',
      contextMenuItem: 'dsh-git-graph-context-menu-item',
      copyNotice: 'dsh-git-graph-copy-notice',
      findStrip: 'dsh-git-graph-find-strip',
      findStripInput: 'dsh-git-graph-find-strip-input',
      tagDetails: 'dsh-git-graph-tag-details',
      stashSection: 'dsh-git-graph-stash-section',
      diffLayoutToggle: 'dsh-git-graph-diff-layout-toggle',
      dimmed: 'dsh-git-graph-dimmed',
      fileMenu: 'dsh-git-graph-file-menu',
      historyStatus: 'dsh-git-graph-history-status',
      syntaxComment: 'dsh-git-graph-syntax-comment',
      syntaxString: 'dsh-git-graph-syntax-string',
      syntaxNumber: 'dsh-git-graph-syntax-number',
      syntaxKeyword: 'dsh-git-graph-syntax-keyword',
  };
  const STYLE_ID = 'dsh-git-graph-styles';
  const CSS = `
  .dsh-git-graph-card {
    --git-graph-bg: var(--dsw-alias-bg-base);
    --git-graph-layer: var(--dsw-alias-bg-layer-1);
    --git-graph-text: var(--dsw-alias-label-primary);
    --git-graph-secondary: var(--dsw-alias-label-secondary);
    --git-graph-tertiary: var(--dsw-alias-label-tertiary);
    --git-graph-border: var(--dsw-alias-border-l2);
    --git-graph-hover: var(--dsw-alias-interactive-bg-hover);
    display: flex;
    flex-direction: column;
    min-height: 0;
    height: 100%;
    min-width: 0;
    overflow: hidden;
    container-type: inline-size;
    container-name: git-graph;
    font-family: inherit;
    font-size: 13px;
    line-height: 1.5;
    border: 0;
    background: var(--git-graph-bg);
    color: var(--git-graph-text);
    outline: none;
  }
  .dsh-git-graph-card :where(button, input, select, textarea) { font-family: inherit; }
  /* ---- Repo bar: one line. The branch is the entry point, not a text field. ---- */
  .dsh-git-graph-header {
    position: relative;
    flex: none;
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 40px;
    padding: 8px 14px;
    border-bottom: 1px solid var(--git-graph-border);
    background: var(--git-graph-bg);
  }
  /* A picker is a menu, not a page: it hangs under the bar it belongs to and
     leaves the graph visible behind it. */
  .dsh-git-graph-dropdown {
    position: absolute;
    top: 100%;
    left: 8px;
    right: 8px;
    z-index: 40;
    display: flex;
    flex-direction: column;
    max-height: min(58vh, 400px);
    margin-top: 2px;
    overflow: hidden;
    border: 1px solid var(--git-graph-border);
    border-radius: 8px;
    background: var(--git-graph-layer);
    box-shadow: 0 14px 30px color-mix(in srgb, #000 34%, transparent);
  }
  .dsh-git-graph-dropdown-body {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    gap: 4px;
    min-height: 0;
    padding: 8px 10px 10px;
    overflow: auto;
  }
  .dsh-git-graph-dropdown[data-filter-menu] {
    left:auto; width:min(372px, calc(100% - 16px)); box-sizing:border-box;
    max-height:min(72vh, 490px); border-radius:12px; font-size:13px;
    box-shadow:0 8px 30px #1018281a,0 2px 6px #1018280d;
    --filter-blue:var(--dsw-alias-label-link, #477eff);
  }
  [data-filter-menu] .gg-filter-head, [data-filter-menu] .gg-filter-label,
  [data-filter-menu] .gg-history label, [data-filter-menu] .gg-preset {
    display:flex; align-items:center; justify-content:space-between; gap:8px;
  }
  [data-filter-menu] .gg-filter-head { padding:9px 12px 9px 16px; border-bottom:1px solid var(--git-graph-border); }
  [data-filter-menu] .gg-filter-head strong { margin-right:auto; font-size:14px; }
  [data-filter-menu] button { padding:4px 6px; color:var(--git-graph-secondary); background:transparent; border:0; border-radius:6px; font:inherit; cursor:pointer; }
  [data-filter-menu] button:enabled:hover { background:var(--git-graph-hover); }
  [data-filter-menu] .gg-filter-head button:last-child { font-size:19px; line-height:18px; width:26px; }
  [data-filter-menu] .dsh-git-graph-dropdown-body { padding:14px 16px; gap:15px; }
  [data-filter-menu] .gg-filter-label { margin-bottom:7px; font-weight:550; min-height:19px; }
  [data-filter-menu] .gg-filter-kinds { display:grid; grid-template-columns:repeat(4,1fr); padding:3px; background:color-mix(in srgb,var(--git-graph-text) 5%,transparent); border-radius:8px; }
  [data-filter-menu] .gg-filter-kinds button { padding:5px 1px; font-size:12px; }
  [data-filter-menu] .gg-filter-kinds button[aria-pressed=true] { background:var(--git-graph-layer); box-shadow:0 1px 4px #10182820; color:var(--filter-blue); font-weight:600; }
  [data-filter-menu] input[type=text] { width:100%; min-width:0; box-sizing:border-box; height:33px; border:1px solid var(--git-graph-border); background:var(--git-graph-layer); border-radius:7px; padding:0 9px; font:inherit; }
  [data-filter-menu] .gg-preset { margin-top:8px; }
  [data-filter-menu] .gg-preset button { flex:none; color:var(--filter-blue); }
  [data-filter-menu] button:disabled { opacity:.5; cursor:default; }
  [data-filter-menu] [role=status] { font-size:12px; color:var(--git-graph-secondary); margin-top:6px; overflow-wrap:anywhere; }
  [data-filter-menu] .gg-history { border-top:1px solid var(--git-graph-border); padding-top:9px; }
  [data-filter-menu] .gg-history label { min-height:36px; cursor:pointer; }
  [data-filter-menu] select { background:var(--git-graph-layer); border:1px solid var(--git-graph-border); color:inherit; font:inherit; padding:3px 6px; max-width:60%; border-radius:6px; height:28px; }
  [data-filter-menu] .gg-filter-label select { height:24px; font-size:12px; border:0; color:var(--filter-blue); }
  [data-filter-menu] .gg-history input { accent-color:var(--filter-blue); width:15px; height:15px; margin:0 5px; }
  [data-filter-menu] .gg-history span { color:var(--git-graph-secondary); }
  [data-filter-menu] :focus-visible { outline:2px solid var(--filter-blue); outline-offset:1px; }
  .dsh-git-graph-header-main { display: flex; align-items: center; gap: 6px; min-width: 0; flex: 1 1 auto; }
  .dsh-git-graph-branch-button {
    display: inline-flex;
    align-items: center;
    flex: 0 1 auto;
    gap: 5px;
    min-width: 0;
    max-width: 100%;
    min-height: 26px;
    padding: 0 7px;
    border: 1px solid var(--git-graph-border);
    border-radius: 6px;
    background: var(--git-graph-layer);
    color: var(--git-graph-text);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }
  .dsh-git-graph-branch-button:hover { background: var(--git-graph-hover); }
  .dsh-git-graph-branch-button > svg { flex: none; color: var(--git-graph-secondary); }
  .dsh-git-graph-branch-button[data-detached='true'] { color: var(--dsw-alias-state-warn-label); }
  .dsh-git-graph-repository-button { max-width: min(57%, 270px); }
  .dsh-git-graph-repository-button[aria-expanded='true'] { border-color: var(--dsw-alias-link); }
  .dsh-git-graph-repository-dropdown { right: auto; width: min(365px, calc(100% - 16px)); }
  .dsh-git-graph-repository-dropdown .dsh-git-graph-repository-row { min-height: 34px; }
  .dsh-git-graph-repository-row > svg { flex: none; color: var(--git-graph-secondary); }
  .dsh-git-graph-repository-dropdown .dsh-git-graph-repository-row:disabled { color: var(--git-graph-tertiary); background: transparent; cursor: not-allowed; }
  .dsh-git-graph-repository-row:disabled > svg { color: inherit; }
  .dsh-git-graph-repository-row > .dsh-git-graph-repository-check { color: var(--dsw-alias-link); stroke-width: 1.35; stroke-linecap: round; stroke-linejoin: round; }
  .dsh-git-graph-repository-unavailable { flex: none; font-size: 12px; }
  .dsh-git-graph-repository-row-item { display: flex; align-items: stretch; gap: 2px; }
  .dsh-git-graph-repository-row-item > .dsh-git-graph-repository-row { flex: 1 1 auto; min-width: 0; }
  .dsh-git-graph-repository-remove {
    display: inline-flex; align-items: center; justify-content: center; flex: none;
    width: 28px; min-height: 34px; padding: 0; border: 0; border-radius: 5px;
    background: transparent; color: var(--git-graph-tertiary); cursor: pointer;
  }
  .dsh-git-graph-repository-remove:hover { background: var(--git-graph-hover); color: var(--git-graph-text); }
  .dsh-git-graph-repository-remove:focus-visible { outline: 2px solid var(--dsw-alias-link); outline-offset: -2px; }
  .dsh-git-graph-repository-scan,
  .dsh-git-graph-repository-add {
    display: flex; flex-wrap: wrap; align-items: center; gap: 6px;
    padding: 6px 10px; border-bottom: 1px solid var(--git-graph-border); font-size: 12px;
  }
  .dsh-git-graph-repository-add { border-top: 1px solid var(--git-graph-border); border-bottom: 0; }
  .dsh-git-graph-repository-scan label,
  .dsh-git-graph-repository-add label { color: var(--git-graph-secondary); }
  .dsh-git-graph-repository-scan input,
  .dsh-git-graph-repository-add input {
    min-width: 0; height: 28px; padding: 0 7px;
    border: 1px solid var(--git-graph-border); border-radius: 5px;
    background: var(--git-graph-bg); color: var(--git-graph-text); font: inherit;
  }
  .dsh-git-graph-repository-scan input[type='number'] { width: 58px; }
  .dsh-git-graph-repository-scan .dsh-git-graph-secondary-button { margin-left: auto; }
  .dsh-git-graph-repository-add-row { display: flex; flex: 1 1 100%; gap: 6px; }
  .dsh-git-graph-repository-add-row input { flex: 1 1 auto; }
  .dsh-git-graph-repository-empty { padding: 8px 10px; color: var(--git-graph-tertiary); font-size: 12px; }
  .dsh-git-graph-repository-error { flex: 1 1 100%; color: var(--dsw-alias-state-error-label, #d33); font-size: 12px; }
  /* Same identity as the button, but not interactive: used when the Host cannot
     list branches, so the current branch stays readable without a dead control. */
  .dsh-git-graph-branch-label {
    display: inline-flex;
    align-items: center;
    flex: 0 1 auto;
    gap: 5px;
    min-width: 0;
    max-width: 100%;
    min-height: 26px;
    padding: 0 2px;
    color: var(--git-graph-secondary);
    font-weight: 600;
  }
  .dsh-git-graph-branch-label > svg { flex: none; }
  .dsh-git-graph-branch-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .dsh-git-graph-path {
    flex: 1 1 0;
    min-width: 0;
    overflow: hidden;
    color: var(--git-graph-tertiary);
    font-size: 12px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  /* The working-tree state is a dot, not a pill: the commit list already carries
     a "uncommitted changes" row, so the bar only needs a status light. */
  .dsh-git-graph-clean,
  .dsh-git-graph-dirty {
    flex: none;
    box-sizing: border-box;
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }
  .dsh-git-graph-clean { background: var(--dsw-alias-state-success-primary); }
  .dsh-git-graph-dirty { background: var(--dsw-alias-state-warn-primary); }

  /* ---- Controls: one search field, one filter entry, one icon per action ---- */
  .dsh-git-graph-toolbar {
    flex: none;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px 8px;
    border-bottom: 1px solid var(--git-graph-border);
    background: var(--git-graph-bg);
  }
  .dsh-git-graph-toolbar-group,
  .dsh-git-graph-toolbar-actions { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .dsh-git-graph-toolbar-actions { margin-left: auto; flex: none; }
  .dsh-git-graph-hint { display: flex; gap: 8px; align-items: center; padding: 6px 12px; font-size: 12px; color: var(--git-graph-secondary); flex: none; }
  .dsh-git-graph-search,
  .dsh-git-graph-select {
    min-height: 28px;
    border: 1px solid var(--git-graph-border);
    border-radius: 6px;
    background: var(--git-graph-layer);
    color: inherit;
    font: inherit;
  }
  .dsh-git-graph-search { flex: 1 1 auto; min-width: 0; padding: 0 8px; }
  .dsh-git-graph-select { padding: 0 6px; }
  .dsh-git-graph-icon-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 28px;
    height: 28px;
    padding: 0;
    border: 1px solid transparent;
    border-radius: 6px;
    background: transparent;
    color: var(--git-graph-secondary);
    cursor: pointer;
  }
  .dsh-git-graph-icon-button:hover { background: var(--git-graph-hover); color: var(--git-graph-text); }
  .dsh-git-graph-icon-button:disabled { cursor: wait; opacity: .6; }
  /* A reload must be visible: the graph can come back byte-identical, and
     "nothing changed" then reads as "the click did nothing". */
  .dsh-git-graph-icon-button[data-loading='true'] > svg { animation: dsh-git-graph-spin .9s linear infinite; }
  @keyframes dsh-git-graph-spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) {
    .dsh-git-graph-icon-button[data-loading='true'] > svg { animation: none; }
  }
  .dsh-git-graph-icon-button[aria-pressed='true'],
  .dsh-git-graph-icon-button[aria-expanded='true'] {
    border-color: color-mix(in srgb, var(--dsw-alias-link) 55%, var(--git-graph-border));
    background: color-mix(in srgb, var(--dsw-alias-link) 14%, var(--git-graph-layer));
    color: var(--git-graph-text);
  }
  .dsh-git-graph-filter-button {
    position: relative;
    display: inline-flex;
    align-items: center;
    flex: none;
    gap: 4px;
    min-height: 28px;
    padding: 0 9px;
    border: 1px solid var(--git-graph-border);
    border-radius: 6px;
    background: var(--git-graph-layer);
    color: var(--git-graph-secondary);
    font: inherit;
    cursor: pointer;
  }
  .dsh-git-graph-filter-button:hover { background: var(--git-graph-hover); color: var(--git-graph-text); }
  .dsh-git-graph-filter-button[aria-expanded='true'] {
    border-color: color-mix(in srgb, var(--dsw-alias-link) 55%, var(--git-graph-border));
    background: color-mix(in srgb, var(--dsw-alias-link) 14%, var(--git-graph-layer));
    color: var(--git-graph-text);
  }
  /* The count is the only always-visible evidence that a filter is narrowing the
     graph, so it sits on the button rather than in a separate line of text. */
  .dsh-git-graph-filter-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 15px;
    height: 15px;
    padding: 0 4px;
    border-radius: 999px;
    background: var(--dsw-alias-button-primary-fill);
    color: var(--dsw-alias-label-primary-inverted);
    font-size: 10px;
    font-weight: 700;
    line-height: 1;
  }
  .dsh-git-graph-active-filter {
    display: inline-flex;
    align-items: center;
    flex: none;
    gap: 4px;
    max-width: 46%;
    min-height: 28px;
    padding: 0 4px 0 8px;
    border: 1px solid color-mix(in srgb, var(--dsw-alias-link) 45%, var(--git-graph-border));
    border-radius: 6px;
    background: color-mix(in srgb, var(--dsw-alias-link) 12%, var(--git-graph-layer));
    color: var(--git-graph-text);
    font: inherit;
  }
  .dsh-git-graph-active-filter > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .dsh-git-graph-active-filter-clear {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 18px;
    height: 18px;
    padding: 0;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: var(--git-graph-secondary);
    font: inherit;
    font-size: 13px;
    line-height: 1;
    cursor: pointer;
  }
  .dsh-git-graph-active-filter-clear:hover { background: var(--git-graph-hover); color: var(--git-graph-text); }
  .dsh-git-graph-check {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--git-graph-secondary);
    white-space: nowrap;
  }
  .dsh-git-graph-check input { margin: 0; }

  /* ---- Panel body: sheets stack over the graph instead of pushing it down ----
     Every secondary surface (branches, filters) is an absolutely
     positioned sheet inside this body, so opening one never scrolls the commit
     list away or changes the graph's measured geometry. */
  .dsh-git-graph-body {
    position: relative;
    display: flex;
    flex-direction: column;
    flex: 1 1 0;
    min-height: 0;
    min-width: 0;
  }
  .dsh-git-graph-sheet {
    position: absolute;
    inset: 0;
    z-index: 10;
    display: flex;
    flex-direction: column;
    min-height: 0;
    background: var(--git-graph-bg);
    box-shadow: 0 -1px 0 var(--git-graph-border), 0 10px 28px color-mix(in srgb, #000 16%, transparent);
  }
  .dsh-git-graph-sheet-header {
    flex: none;
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 38px;
    padding: 6px 8px 6px 12px;
    border-bottom: 1px solid var(--git-graph-border);
    background: var(--git-graph-layer);
  }
  .dsh-git-graph-sheet-title {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .dsh-git-graph-sheet-body {
    display: flex;
    flex-direction: column;
    flex: 1 1 0;
    gap: 12px;
    min-height: 0;
    padding: 10px 12px 14px;
    overflow: auto;
  }
  .dsh-git-graph-sheet-group { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  .dsh-git-graph-sheet-group-title { color: var(--git-graph-secondary); font-weight: 600; letter-spacing: .04em; }
  .dsh-git-graph-sheet-field { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .dsh-git-graph-sheet-label { flex: 0 0 auto; min-width: 5.6em; color: var(--git-graph-tertiary); }
  .dsh-git-graph-sheet-control { flex: 1 1 0; min-width: 0; min-height: 28px; }
  .dsh-git-graph-sheet-note { margin: 0; color: var(--git-graph-tertiary); font-size: 12px; line-height: 1.55; }
  .dsh-git-graph-sheet-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex: none;
    gap: 8px;
    padding: 8px 12px;
    border-top: 1px solid var(--git-graph-border);
    background: var(--git-graph-layer);
  }

  /* ---- Branch picker: pick a real branch, never type a glob by hand ---- */
  .dsh-git-graph-branch-search { flex: none; min-height: 28px; margin: 8px 10px 6px; padding: 0 8px; border: 1px solid var(--git-graph-border); border-radius: 6px; background: var(--git-graph-bg); color: inherit; font: inherit; }
  .dsh-git-graph-branch-list {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    gap: 2px;
    min-height: 0;
    margin: 0;
    padding: 2px 8px 10px;
    overflow: auto;
    list-style: none;
  }
  .dsh-git-graph-branch-row {
    display: flex;
    align-items: center;
    gap: 8px;
    box-sizing: border-box;
    width: 100%;
    min-height: 30px;
    padding: 4px 8px;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--git-graph-text);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .dsh-git-graph-branch-row:hover { background: var(--git-graph-hover); }
  .dsh-git-graph-branch-row[data-current='true'] { font-weight: 600; }
  .dsh-git-graph-branch-row-active {
    background: color-mix(in srgb, var(--dsw-alias-link) 14%, transparent);
    box-shadow: inset 2px 0 var(--dsw-alias-link);
  }
  .dsh-git-graph-branch-row-name { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .dsh-git-graph-branch-row-meta {
    flex: none;
    color: var(--git-graph-tertiary);
    font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
    font-size: 12px;
  }
  .dsh-git-graph-branch-row-badge {
    flex: none;
    padding: 1px 6px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 16%, transparent);
    color: var(--dsw-alias-state-success-primary);
    font-size: 12px;
  }
  .dsh-git-graph-branch-row-actions { display: flex; flex: none; gap: 4px; opacity: 0; }
  .dsh-git-graph-branch-row:hover .dsh-git-graph-branch-row-actions,
  .dsh-git-graph-branch-row:focus-within .dsh-git-graph-branch-row-actions { opacity: 1; }
  .dsh-git-graph-branch-picker-row { display: flex; align-items: center; gap: 2px; min-width: 0; }
  .dsh-git-graph-branch-picker-row > .dsh-git-graph-branch-row { flex: 1 1 auto; min-width: 0; }
  .dsh-git-graph-branch-filter-check { display: flex; flex: none; align-items: center; justify-content: center; width: 26px; min-height: 30px; }
  .dsh-git-graph-branch-filter-check input { width: 14px; height: 14px; margin: 0; }
  .dsh-git-graph-branch-preset-list { display: flex; flex-wrap: wrap; gap: 6px; padding: 4px 8px 8px; }
  .dsh-git-graph-branch-preset-list > .dsh-git-graph-sheet-group-title { flex: 1 0 100%; padding: 4px 0 0; }
  .dsh-git-graph-preset-row { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .dsh-git-graph-preset-row .dsh-git-graph-sheet-control { flex: 1 1 8em; }
  .dsh-git-graph-parent-list { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
  .dsh-git-graph-parent-row { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; min-width: 0; }
  .dsh-git-graph-parent-row code { overflow-wrap: anywhere; }
  .dsh-git-graph-parent-state { color: var(--git-graph-tertiary); font-size: 12px; }
  /* The loaded hash is the only hash text in its row; the icon repeats the value
     without adding another visible copy label. */
  .dsh-git-graph-related-hash {
    display: inline-block;
    min-width: 0;
    max-width: calc(100% - 30px);
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    line-height: 18px;
    text-align: left;
    overflow-wrap: anywhere;
    word-break: break-word;
  }
  button.dsh-git-graph-related-hash { color: var(--dsw-alias-link); cursor: pointer; }
  button.dsh-git-graph-related-hash:hover { text-decoration: underline; }
  .dsh-git-graph-copy-icon-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    box-sizing: border-box;
    width: 24px;
    height: 24px;
    min-width: 24px;
    min-height: 24px;
    padding: 0;
    border: 1px solid transparent;
    border-radius: 4px;
    background: transparent;
    color: var(--git-graph-secondary);
    cursor: pointer;
  }
  .dsh-git-graph-copy-icon-button:hover { background: var(--git-graph-hover); color: var(--git-graph-text); }
  .dsh-git-graph-copy-icon-button[data-copy-state='copied'] { color: var(--dsw-alias-state-success-primary); }
  .dsh-git-graph-copy-icon-button[data-copy-state='failed'] { color: var(--dsw-alias-state-error-primary); }
  .dsh-git-graph-copy-icon-button > svg { display: block; }
  .dsh-git-graph-visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .dsh-git-graph-dialog-backdrop {
    position: fixed;
    inset: 0;
    z-index: 70;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 12px;
    background: color-mix(in srgb, #000 42%, transparent);
  }
  .dsh-git-graph-dialog {
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    width: min(420px, calc(100vw - 24px));
    max-height: calc(100vh - 24px);
    overflow: hidden;
    border: 1px solid var(--git-graph-border);
    border-radius: 9px;
    background: var(--git-graph-layer);
    color: var(--git-graph-text);
    box-shadow: 0 18px 44px color-mix(in srgb, #000 45%, transparent);
  }
  button[data-fetch-all] svg { width: 18px; height: 18px; }
  dialog.dsh-git-graph-dialog { margin: auto; padding: 0; }

  dialog.dsh-git-graph-dialog[data-workspace] { width:min(680px,94vw); max-height:88vh; overflow:auto; font-size:13px; }
  dialog[data-workspace=blame].dsh-git-graph-dialog { width:min(1024px,96vw); }
  dialog[data-workspace] fieldset { min-width:0; border:0; margin:0; }
  dialog[data-workspace] :is(button,textarea,input:not([type=checkbox])) { background:var(--git-graph-bg); color:inherit; font:inherit; border:1px solid var(--git-graph-border); padding:5px 9px; border-radius:6px; }
  dialog[data-workspace] button { cursor:pointer; white-space:nowrap; }
  dialog[data-workspace] button:is(:hover,[aria-pressed=true]) { background:#5184fd22; }
  dialog[data-workspace] button.ws-primary { background:#245bda; color:white; }
  dialog[data-workspace] button:disabled { opacity:.5; cursor:default; }
  dialog[data-workspace] .ws-line { display:flex; align-items:center; justify-content:space-between; gap:8px; overflow-wrap:anywhere; }
  dialog[data-workspace] .ws-files { max-height:35vh; overflow:auto; }
  dialog[data-workspace] section { padding:6px 0; border-bottom:1px solid var(--git-graph-border); }
  dialog[data-workspace] .ws-path { text-align:left; flex:1; overflow:hidden; text-overflow:ellipsis; border:0; }
  dialog[data-workspace] :is(.ws-code,.ws-patch) { max-height:55vh; overflow:auto; white-space:pre; font:12px/1.6 monospace; margin:0; }
  dialog[data-workspace] .ws-patch { max-height:30vh; }
  dialog[data-workspace] .ws-code button { width:172px; overflow:hidden; text-overflow:ellipsis; text-align:left; vertical-align:middle; color:var(--git-graph-tertiary); border:0; padding:2px; }
  dialog[data-workspace] small { display:inline-block; text-align:right; width:52px; opacity:.65; }
  dialog.dsh-git-graph-dialog::backdrop { background: color-mix(in srgb, #000 42%, transparent); }
  .dsh-git-graph-dialog-form { display: flex; flex-direction: column; min-height: 0; }
  .dsh-git-graph-dialog-title { padding: 12px 14px 5px; font-weight: 700; }
  .dsh-git-graph-dialog-body { display: flex; flex-direction: column; gap: 10px; padding: 5px 14px 12px; overflow: auto; }
  .dsh-git-graph-dialog-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .dsh-git-graph-dialog-field > span { color: var(--git-graph-tertiary); }
  .dsh-git-graph-dialog-field input[type='text'],
  .dsh-git-graph-dialog-field select,
  .dsh-git-graph-dialog-field textarea { box-sizing: border-box; width: 100%; min-height: 30px; padding: 5px 8px; border: 1px solid var(--git-graph-border); border-radius: 6px; background: var(--git-graph-bg); color: inherit; font: inherit; }
  .dsh-git-graph-dialog-field textarea { min-height: 84px; resize: vertical; line-height: 1.45; }
  .dsh-git-graph-tracking-ref { overflow-wrap: anywhere; padding: 6px 8px; border-radius: 5px; background: var(--git-graph-bg); font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 12px; }
  .dsh-git-graph-dialog-check { display: flex; align-items: flex-start; gap: 7px; line-height: 1.45; }
  .dsh-git-graph-dialog-check input { margin: 2px 0 0; }
  .dsh-git-graph-dialog-actions { display: flex; justify-content: flex-end; gap: 8px; padding: 9px 14px; border-top: 1px solid var(--git-graph-border); }
  .dsh-git-graph-dialog-error { color: var(--dsw-alias-state-error-primary); overflow-wrap: anywhere; }
  [data-issue-dialog] code { overflow-wrap: anywhere; }
  [data-issue-settings] button + button { margin-inline-start: 6px; }
  [data-issue-link] { color: var(--dsw-alias-link); text-decoration: underline; }
  /* Match the remote dialog within the embedded graph's available width. */
  dialog:is([data-remote-dialog],[data-remote-feedback],[data-issue-dialog]) { position: fixed; inset: auto; transform: translate(-50%, -50%); margin: 0; width: max-content; overflow: auto; padding: 10px; border: 1px solid rgb(128 128 128 / 50%); border-radius: 5px; box-shadow: 0 0 30px 5px var(--git-graph-border); font-size: 13px; line-height: 17px; text-align: center; }
  dialog:is([data-remote-dialog],[data-remote-feedback],[data-issue-dialog])::backdrop { background: transparent; }
  dialog.dsh-git-graph-dialog[data-issue-dialog] { width: 380px; }
  dialog[data-remote-dialog] .dsh-git-graph-dialog-title { max-width: 360px; padding: 0; font-weight: normal; overflow-wrap: anywhere; }
  dialog[data-remote-dialog] .dsh-git-graph-dialog-body { width: 360px; max-width: 100%; padding: 0; display: grid; grid-template-columns: auto minmax(0,1fr); align-items: center; gap: 0 5px; text-align: left; }
  dialog[data-remote-dialog] .dsh-git-graph-dialog-body:empty { display: none; }
  dialog[data-remote-dialog] .dsh-git-graph-dialog-field { display: grid; grid-template-columns: subgrid; grid-column: 1 / -1; align-items: center; margin-top: 8px; }
  dialog[data-remote-dialog] input[type=text] { min-height: 0; padding: 4px 6px; border-radius: 3px; background: rgb(128 128 128 / 10%); }
  dialog[data-remote-dialog] input[type=checkbox] { appearance: none; position: relative; box-sizing: content-box; width: 15px; height: 15px; margin: 0; padding: 0; border: 1px solid rgb(128 128 128 / 65%); border-radius: 3px; background: rgb(128 128 128 / 10%); color: inherit; cursor: pointer; }
  dialog[data-remote-dialog] input[type=checkbox]:checked::after { content: ''; position: absolute; left: 5px; top: 2px; width: 3px; height: 7px; border: solid currentColor; border-width: 0 2px 2px 0; transform: rotate(45deg); }
  dialog[data-remote-dialog] label { cursor: pointer; }
  dialog[data-remote-dialog] .dsh-git-graph-dialog-check { grid-column: 1 / -1; align-items: center; margin-top: 8px; gap: 5px; }
  [data-git-graph] button[data-fetch-dialog-active] { background: rgb(128 128 128 / 10%); }
  dialog[data-remote-dialog=pushBranch] details { border: 1px solid var(--git-graph-border); padding: 3px 6px; border-radius: 3px; }
  dialog[data-remote-dialog=pushBranch] summary { cursor: pointer; overflow-wrap: anywhere; }
  dialog[data-remote-dialog=pushBranch] details label { display: flex; }
  dialog[data-remote-dialog=fetchBranch] .dsh-git-graph-dialog-check { justify-content: center; }
  dialog[data-remote-dialog] .remote-info { display: inline-flex; cursor: help; opacity: .75; }
  dialog[data-remote-dialog] .remote-info svg { width: 15px; height: 15px; }
  dialog:is([data-remote-dialog],[data-remote-feedback],[data-issue-dialog]) .dsh-git-graph-dialog-actions { justify-content: center; gap: 12px; padding: 10px 0 0; border: 0; }
  dialog:is([data-remote-dialog],[data-remote-feedback],[data-issue-dialog]) button { font: inherit; color: inherit; padding: 0 15px; line-height: 22px; border: 1px solid var(--git-graph-border); border-radius: 11px; background: transparent; cursor: pointer; }
  dialog[data-remote-dialog] button[type=submit] { background: rgb(128 128 128 / 15%); border-color: rgb(128 128 128 / 80%); box-shadow: 0 0 1px 1px rgb(128 128 128 / 20%); }
  dialog:is([data-remote-dialog],[data-remote-feedback],[data-issue-dialog]) button:hover { background: rgb(128 128 128 / 25%); }
  dialog[data-remote-feedback] { max-inline-size: 382px; }
  dialog[data-remote-feedback] [role=status] { margin: 0 16px; line-height: 24px; }
  dialog[data-remote-feedback] svg { vertical-align: middle; opacity: .75; margin-right: 8px; }
  dialog[data-remote-feedback] [role=status] svg { width: 15px; height: 20px; animation: dsh-git-graph-spin 2s linear infinite; }
  dialog[data-remote-feedback] [role=alert] p { max-width: 360px; margin: 10px 0 0; white-space: pre-wrap; overflow-wrap: anywhere; text-align: left; font-style: italic; }
  @media (prefers-reduced-motion: reduce) { dialog[data-remote-feedback] [role=status] svg { animation: none; } }
  /* Branch actions live in a native top-layer popover, so a narrow pane cannot
     clip them and no portal stacking context can cover them. */
  .dsh-git-graph-branch-context-menu {
    position: fixed;
    inset: auto;
    z-index: 1000;
    display: flex;
    flex-direction: column;
    min-width: 168px;
    max-width: calc(100vw - 16px);
    margin: 0;
    padding: 4px;
    border: 1px solid var(--git-graph-border, var(--dsw-alias-border-l2, #4a4a4a));
    border-radius: 8px;
    background: var(--git-graph-layer, var(--dsw-alias-bg-layer-1, #1f1f1f));
    color: var(--git-graph-text, var(--dsw-alias-label-primary, #f2f2f2));
    box-shadow: 0 8px 24px color-mix(in srgb, #000 34%, transparent);
  }
  .dsh-git-graph-branch-menu-item {
    display: block;
    width: 100%;
    min-height: 30px;
    padding: 5px 9px;
    border: 0;
    border-radius: 5px;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    white-space: nowrap;
    cursor: pointer;
  }
  .dsh-git-graph-branch-menu-item:hover,
  .dsh-git-graph-branch-menu-item:focus-visible { background: color-mix(in srgb, var(--dsw-alias-link, #4c9aff) 20%, transparent); outline: none; }
  /* Group captions are list items inside the scrolling branch list. */
  .dsh-git-graph-branch-list > .dsh-git-graph-sheet-group-title { display: block; padding: 10px 8px 2px; }

  /* ---- Branch commands: two flat buttons, placed at the trigger and kept on screen ---- */
  .dsh-git-graph-context-menu {
    position: fixed;
    z-index: 50;
    display: flex;
    flex-direction: column;
    gap: 2px;
    box-sizing: border-box;
    width: max-content;
    min-width: 168px;
    max-width: min(260px, calc(100vw - 16px));
    max-height: calc(100vh - 16px);
    padding: 4px;
    overflow-y: auto;
    border: 1px solid var(--git-graph-border);
    border-radius: 7px;
    background: var(--git-graph-layer);
    box-shadow: 0 10px 24px color-mix(in srgb, #000 30%, transparent);
    color: var(--git-graph-text);
  }
  .dsh-git-graph-context-menu-item {
    display: flex;
    align-items: center;
    box-sizing: border-box;
    width: 100%;
    min-height: 28px;
    padding: 0 9px;
    border: 0;
    border-radius: 5px;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    white-space: nowrap;
    cursor: pointer;
  }
  .dsh-git-graph-context-menu-item:hover,
  .dsh-git-graph-context-menu-item:focus-visible { background: var(--git-graph-hover); }
  .dsh-git-graph-copy-notice {
    position: fixed;
    z-index: 50;
    box-sizing: border-box;
    max-width: min(260px, calc(100vw - 16px));
    padding: 5px 8px;
    overflow-wrap: anywhere;
    border: 1px solid var(--git-graph-border);
    border-radius: 6px;
    background: var(--git-graph-layer);
    box-shadow: 0 6px 16px color-mix(in srgb, #000 24%, transparent);
    color: var(--git-graph-secondary);
    font-size: 12px;
    pointer-events: none;
  }
  .dsh-git-graph-copy-notice[data-copy-state='failed'] {
    border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 55%, var(--git-graph-border));
    color: var(--dsw-alias-state-error-primary);
  }

  /* ---- Find: a single strip, not a three-row block ---- */
  .dsh-git-graph-find-strip {
    display: flex;
    align-items: center;
    flex: none;
    gap: 6px;
    padding: 6px 10px;
    border-bottom: 1px solid var(--git-graph-border);
    background: var(--git-graph-layer);
  }
  .dsh-git-graph-find-strip-input {
    flex: 1 1 auto;
    min-width: 0;
    min-height: 28px;
    padding: 0 8px;
    border: 1px solid var(--git-graph-border);
    border-radius: 6px;
    background: var(--git-graph-bg);
    color: inherit;
    font: inherit;
  }
  .dsh-git-graph-primary-button,
  .dsh-git-graph-secondary-button,
  .dsh-git-graph-load-more {
    min-height: 30px;
    border-radius: 6px;
    font: inherit;
    cursor: pointer;
  }
  .dsh-git-graph-primary-button {
    padding: 0 11px;
    border: 1px solid var(--dsw-alias-button-primary-fill);
    background: var(--dsw-alias-button-primary-fill);
    color: var(--dsw-alias-label-primary-inverted);
  }
  .dsh-git-graph-secondary-button {
    padding: 0 8px;
    border: 1px solid var(--git-graph-border);
    background: var(--git-graph-layer);
    color: var(--git-graph-secondary);
  }
  .dsh-git-graph-primary-button:hover,
  .dsh-git-graph-secondary-button:hover,
  .dsh-git-graph-load-more:hover { filter: brightness(.96); }
  /* Open find/settings keep their button lit, so the panel above has an owner. */
  .dsh-git-graph-secondary-button[aria-pressed='true'],
  .dsh-git-graph-secondary-button[aria-expanded='true'] {
    border-color: color-mix(in srgb, var(--dsw-alias-link) 55%, var(--git-graph-border));
    background: color-mix(in srgb, var(--dsw-alias-link) 14%, var(--git-graph-layer));
    color: var(--git-graph-text);
  }
  .dsh-git-graph-primary-button:focus-visible,
  .dsh-git-graph-secondary-button:focus-visible,
  .dsh-git-graph-load-more:focus-visible,
  .dsh-git-graph-search:focus-visible,
  .dsh-git-graph-select:focus-visible,
  .dsh-git-graph-commit:focus-visible,
  .dsh-git-graph-node:focus-visible,
  .dsh-git-graph-node-selected:focus-visible { outline: 2px solid var(--dsw-alias-link); outline-offset: 1px; }
  .dsh-git-graph-primary-button:disabled,
  .dsh-git-graph-load-more:disabled { cursor: wait; opacity: .65; }
  .dsh-git-graph-panel {
    display: grid;
    grid-template-columns: max-content minmax(var(--git-graph-row-min), 1fr);
    grid-template-rows: 32px minmax(0, auto);
    flex: 1 1 0;
    min-height: 160px;
    min-width: 0;
    overflow: auto;
  }
  .dsh-git-graph-graph-header,
  .dsh-git-graph-commit-header {
    position:sticky; top:0; z-index:2; box-sizing:border-box; min-height:32px;
    border-bottom:1px solid var(--git-graph-border);
    background:color-mix(in srgb,var(--git-graph-text) 3%,var(--git-graph-bg));
    color:var(--git-graph-secondary); font-size:12px;
    font-weight: 600;
  }
  .dsh-git-graph-header-cell { position: relative; min-width: 0; padding-right: 10px; overflow: visible; white-space: nowrap; }
  .dsh-git-graph-column-resize { position: absolute; right: -5px; top: -8px; bottom: -8px; width: 10px; cursor: col-resize; touch-action: none; border-right:1px solid transparent; }
  .dsh-git-graph-column-resize:hover,
  .dsh-git-graph-column-resize:focus-visible { background: color-mix(in srgb, var(--dsw-alias-link) 18%, transparent); outline: 1px solid var(--dsw-alias-link); }
  .dsh-git-graph-graph-header {
    display: flex;
    align-items: center;
    justify-content: center;
    grid-column: 1;
    grid-row: 1;
    min-width: 64px;
    padding: 0 8px;
  }
  .dsh-git-graph-commit-header {
    display: grid;
    grid-template-columns: var(--git-graph-columns);
    align-items: center;
    grid-column: 2;
    grid-row: 1;
    gap: 8px;
    padding: 0 10px 0 2px;
  }
  .dsh-git-graph-svg {
    display: block;
    grid-column: 1;
    grid-row: 2;
    margin: 0 4px;
    overflow: visible;
  }
  .dsh-git-graph-svg path { fill: none; stroke-linecap: round; pointer-events: none; }
  .dsh-git-graph-svg .dsh-git-graph-shadow { stroke: var(--git-graph-bg); stroke-width: 4; stroke-opacity: .9; }
  .dsh-git-graph-svg .dsh-git-graph-line { stroke-width: 2; }
  .dsh-git-graph-svg .dsh-git-graph-working-tree-edge { stroke: var(--dsw-alias-state-warn-primary); stroke-dasharray: 3 2; }
  .dsh-git-graph-svg .dsh-git-graph-working-tree-node { fill: var(--git-graph-bg); stroke: var(--dsw-alias-state-warn-primary); stroke-width: 1.5; }
  .dsh-git-graph-svg circle { stroke-width: 1.5; }
  .dsh-git-graph-svg .dsh-git-graph-hit-area { fill: transparent; stroke: transparent; stroke-width: 0; pointer-events: all; }
  .dsh-git-graph-node,
  .dsh-git-graph-node-selected { cursor: pointer; }
  .dsh-git-graph-commit-list {
    grid-column: 2;
    grid-row: 2;
    min-width: 0;
  }
  /* A row is at least one line tall and grows when its reference chips wrap;
     the graph column is measured from the rendered rows, not from a constant. */
  .dsh-git-graph-working-tree-row,
  .dsh-git-graph-commit {
    box-sizing: border-box;
    width: 100%;
    min-height: var(--git-graph-row-height);
    border: 0;
    border-bottom: 1px solid var(--git-graph-border);
    background: transparent;
    text-align: left;
  }
  .dsh-git-graph-working-tree-row {
    display: grid;
    grid-template-columns: var(--git-graph-columns);
    align-items: center;
    gap: 8px;
    padding: 0 10px 0 2px;
    color: var(--dsw-alias-state-warn-primary);
    cursor: pointer;
    font: inherit;
  }
  .dsh-git-graph-working-tree-row:hover { background: var(--git-graph-hover); }
  .dsh-git-graph-working-tree-panel { margin: 12px 0 0; }
  .dsh-git-graph-working-tree-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-bottom: 6px;
  }
  /* Let the history picker wrap before it squeezes the change count into a vertical column. */
  .dsh-git-graph-working-tree-header .dsh-git-graph-file-viewer-title { flex: 1 0 auto; white-space: nowrap; }
  .dsh-git-graph-working-tree-header .dsh-git-graph-select { flex: 1 1 14em; min-width: 0; max-width: 100%; }
  .dsh-git-graph-working-tree-header .dsh-git-graph-view-toggle { margin-left: auto; }
  .dsh-git-graph-working-tree-header .dsh-git-graph-secondary-button { min-height: 24px; padding: 0 8px; flex: none; }
  .dsh-git-graph-commit {
    display: grid;
    grid-template-columns: var(--git-graph-columns);
    align-items: center;
    gap: 8px;
    padding: 0 10px 0 2px;
    cursor: pointer;
    color: inherit;
    font: inherit;
  }
  .dsh-git-graph-commit { position:relative; border-color:color-mix(in srgb,var(--git-graph-text) 7%,transparent); }
  .dsh-git-graph-commit:hover { --gg-highlight:var(--git-graph-hover); }
  .dsh-git-graph-commit-selected { --gg-highlight:color-mix(in srgb,var(--dsw-alias-link) 8%,var(--git-graph-bg)); }
  .dsh-git-graph-commit:is(:hover,.dsh-git-graph-commit-selected) { background:var(--gg-highlight); }
  .dsh-git-graph-commit:is(:hover,.dsh-git-graph-commit-selected)::before { content:""; position:absolute; inset:0 100% 0 auto; width:var(--git-graph-svg-width); background:var(--gg-highlight); pointer-events:none; }
  .dsh-git-graph-svg { position:relative; z-index:1; }
  .dsh-git-graph-commit-description {
    display: flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
    overflow: hidden;
  }
  .dsh-git-graph-commit-body { flex:1; display: flex; flex-wrap: wrap; align-items: center; align-content: center; gap: 4px 5px; min-width: 0; }
  /* Every reference of the commit is rendered at its natural size. Chips wrap to a
     second line inside their own box; when the labels no longer leave room for the
     subject, the subject drops to a full-width line instead of being squeezed, and
     the row grows (the graph column is measured from the rendered rows). */
  .dsh-git-graph-commit-description .dsh-git-graph-refs { flex: 0 1 auto; max-width: 100%; min-width: 0; flex-wrap: wrap; row-gap: 2px; }
  .dsh-git-graph-commit-description .dsh-git-graph-ref { flex: 0 0 auto; }
  .dsh-git-graph-avatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background:color-mix(in srgb,currentColor 12%,transparent);
    font-size: 10px;
    font-weight: 700;
    user-select: none;
  }
  .dsh-git-graph-avatar img { width: 100%; height: 100%; object-fit: cover; border-radius: inherit; }
  .dsh-git-graph-remote-joined { flex: none; max-width: 64px; border: 0; border-left: 1px solid var(--git-graph-border); padding: 0 4px; overflow: hidden; text-overflow: ellipsis; color: var(--dsw-alias-state-business-primary); background: transparent; font: inherit; cursor: pointer; }
  .dsh-git-graph-ref > .dsh-git-graph-ref-copy { flex: 1; }
  .dsh-git-graph-settings-hint { flex: 1 1 100%; color: var(--git-graph-tertiary); font-size: 12px; }
  .dsh-git-graph-metadata-strip {
    flex: none;
    max-height: 120px;
    overflow: auto;
    margin: 0;
    padding: 8px 12px;
    border-top: 1px solid var(--git-graph-border);
    background: var(--git-graph-layer);
    font-size: 12px;
  }
  .dsh-git-graph-metadata-strip summary { color: var(--git-graph-secondary); cursor: pointer; }
  .dsh-git-graph-metadata-strip[open] .dsh-git-graph-metadata-group { margin-top: 8px; }
  .dsh-git-graph-meta-copy { border: 0; background: transparent; color: inherit; font: inherit; cursor: pointer; padding: 0; }
  .dsh-git-graph-metadata-strip.empty { color: var(--git-graph-tertiary); }
  .dsh-git-graph-metadata-group { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
  .dsh-git-graph-metadata-label { color: var(--git-graph-tertiary); font-size: 12px; margin-right: 2px; }
  .dsh-git-graph-meta-tag,
  .dsh-git-graph-meta-stash {
    padding: 1px 7px;
    border-radius: 999px;
    font-size: 12px;
    border: 1px solid var(--git-graph-border);
  }
  .dsh-git-graph-meta-tag { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent); color: var(--dsw-alias-state-business-primary); }
  .dsh-git-graph-meta-stash { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); color: var(--dsw-alias-state-success-primary); }
  .dsh-git-graph-head-dot {
    box-sizing: border-box;
    width: 8px;
    height: 8px;
    flex: 0 0 8px;
    border: 2px solid var(--dsw-alias-state-business-primary);
    border-radius: 50%;
  }
  .dsh-git-graph-commit-date,
  .dsh-git-graph-commit-author,
  .dsh-git-graph-commit-hash {
    min-width: 0;
    overflow: hidden;
    color: var(--git-graph-tertiary);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .dsh-git-graph-commit-date,
  .dsh-git-graph-commit-author { color: var(--git-graph-secondary); }
  .dsh-git-graph-commit-hash { text-align: right; }
  .dsh-git-graph-hash {
    color: var(--git-graph-tertiary);
    font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  }
  .dsh-git-graph-mono { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; }
  .dsh-git-graph-subject {
    /* A zero basis keeps the subject on the reference line while a readable slice
       still fits; only when it cannot, the wrapping body moves it to its own line. */
    flex: 1 1 0;
    min-width: min(14ch, 100%);
    overflow: hidden;
    font-weight: 400;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .dsh-git-graph-commit[data-head='true'] .dsh-git-graph-subject { font-weight: 700; }
  .dsh-git-graph-refs { display: inline-flex; flex: 0 0 auto; gap: 4px; margin: 0 3px 0 0; min-width: 0; }
  .dsh-git-graph-details-list .dsh-git-graph-refs { flex-wrap: wrap; }
  .dsh-git-graph-ref-copy { display: inline-flex; align-items: center; min-width: 0; padding: 0; border: 0; color: inherit; background: transparent; cursor: pointer; font: inherit; }
  .dsh-git-graph-ref-copy > span { display: inline-flex; align-items: center; min-width: 0; }
  .dsh-git-graph-current-branch { padding: 0 4px; font-size: 12px; color: var(--gg-tone); }
  .dsh-git-graph-commit-description .dsh-git-graph-current-branch { display: none; }
  .dsh-git-graph-ref {
    --gg-tone: var(--dsw-alias-state-business-primary);
    display: inline-flex;
    align-items: center;
    min-width: 0;
    max-width: 200px;
    min-height: 20px;
    overflow: hidden;
    white-space: nowrap;
    border: 1px solid color-mix(in srgb, var(--gg-tone) 70%, transparent);
    border-radius: 5px;
    background: var(--git-graph-layer);
    color: var(--git-graph-text);
    font-size: 12px;
    line-height: 18px;
    font-weight: 500;
  }
  .dsh-git-graph-ref[data-kind=head] { --gg-tone: var(--dsw-alias-state-success-primary); }
  .dsh-git-graph-ref[data-kind=stash] { --gg-tone: #da4594; }
  .dsh-git-graph-ref[data-kind=tag] {
    --gg-tone: var(--dsw-alias-state-warn-label);
    background: color-mix(in srgb, var(--gg-tone) 10%, var(--git-graph-layer));
  }
  .dsh-git-graph-ref-icon {
    display: block;
    box-sizing: border-box;
    width: 20px;
    height: 20px;
    flex: 0 0 20px;
    padding: 2px;
    background: color-mix(in srgb, var(--gg-tone) 15%, transparent);
    color: var(--gg-tone);
  }
  .dsh-git-graph-ref[data-current=true] { font-weight: 600; }
  .dsh-git-graph-ref:hover { border-color: var(--gg-tone); }
  .dsh-git-graph-ref-name {
    min-width: 0;
    overflow: hidden;
    padding: 0 7px;
    text-overflow: ellipsis;
  }
  .dsh-git-graph-details-panel {
    margin: 10px 12px 12px;
    padding: 10px 12px 12px;
    border: 1px solid var(--git-graph-border);
    border-radius: 8px;
    background: var(--git-graph-layer);
    font-size: 13px;
    line-height: 18px;
  }
  .dsh-git-graph-details-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 6px 10px;
  }
  .dsh-git-graph-details-heading strong { min-width: 0; overflow-wrap: anywhere; font-size: 13px; font-weight: 700; line-height: 18px; }
  .dsh-git-graph-details-actions {
    display: flex;
    align-items: center;
    flex: none;
    gap: 6px;
    margin-left: auto;
  }
  .dsh-git-graph-details-actions .dsh-git-graph-secondary-button,
  .dsh-git-graph-parent-row .dsh-git-graph-secondary-button {
    min-height: 24px;
    padding: 0 8px;
  }
  .dsh-git-graph-details-list {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    gap: 6px 12px;
    margin: 12px 0 0;
    color: var(--git-graph-secondary);
    font-size: 13px;
    line-height: 18px;
  }
  .dsh-git-graph-details-list dt { color: var(--git-graph-tertiary); }
  .dsh-git-graph-details-list dd { min-width: 0; margin: 0; overflow-wrap: anywhere; color: var(--git-graph-text); }
  .dsh-git-graph-details-list .dsh-git-graph-link-button { margin-right: 8px; }
  .dsh-git-graph-message { margin-top: 12px; border-top: 1px solid var(--git-graph-border); padding-top: 8px; }
  .dsh-git-graph-message summary { cursor: pointer; color: var(--git-graph-secondary); }
  .dsh-git-graph-detail-body {
    margin: 12px 0 0;
    padding: 10px;
    overflow: auto;
    max-height: 240px;
    border: 1px solid var(--git-graph-border);
    border-radius: 6px;
    background: var(--dsw-alias-markdown-code-block);
    color: var(--git-graph-text);
    line-height: 1.5;
    white-space: pre-wrap;
    word-break: break-word;
  }
  .dsh-git-graph-detail-body a { color: var(--dsw-alias-link); text-decoration: underline; }
  .dsh-git-graph-detail-body code { padding: 1px 3px; border-radius: 3px; background: var(--git-graph-hover); font-family: ui-monospace, SFMono-Regular, Consolas, monospace; }
  [data-commit-card] { padding:0; overflow:hidden; container-type:inline-size; }
  .gg-summary { padding:12px 15px 7px; }
  .gg-summary .dsh-git-graph-refs { flex-wrap:wrap; max-width:100%; }
  .gg-summary > strong { display:block; font-size:15px; line-height:1.45; overflow-wrap:anywhere; margin:8px 0; }
  .gg-short,.gg-byline,.gg-stats,.gg-nav,.gg-nav label,.gg-progress,.gg-tools,.gg-tabs { display:flex; align-items:center; gap:6px; }
  .gg-short,.gg-byline { font-size:12px; color:var(--git-graph-secondary); }
  .gg-short { border:1px solid var(--git-graph-border); padding-left:6px; border-radius:5px; }
  .gg-byline { flex-wrap:wrap; overflow-wrap:anywhere; }
  .gg-tabs { flex-wrap:wrap; padding:0 14px; gap:0 16px; border-bottom:1px solid var(--git-graph-border); }
  .gg-tabs button { font:inherit; padding:10px 0 8px; color:var(--git-graph-secondary); cursor:pointer; background:none; border:0; border-bottom:2px solid transparent; }
  .gg-tabs [aria-pressed=true] { color:var(--dsw-alias-link); border-color:currentColor; font-weight:600; }
  .gg-stats { margin-left:auto; font-size:12px; font-variant-numeric:tabular-nums; }
  .gg-stats > i { width:56px; height:10px; border-radius:2px; overflow:hidden; background:#dc4854; mask:repeating-linear-gradient(90deg,black 0 6px,transparent 6px 8px); }
  .gg-stats i i { display:block; height:100%; background:#19aa77; }
  [data-commit-card] .dsh-git-graph-details-list { margin:14px; }
  .gg-browser { display:grid; grid-template-columns:minmax(0,1fr); font-size:12px; }
  .gg-browser[data-wide=true][data-previewing=true] { grid-template-columns:clamp(190px,var(--gg-file-width,clamp(225px,32%,340px)),calc(100% - 280px)) 0 minmax(0,1fr); }
  .gg-browser[data-wide=false][data-previewing=true] .gg-files { display:none; }
  .gg-files { display:flex; flex-direction:column; min-width:0; }
  .gg-tools,.gg-progress { padding:6px 9px; min-height:28px; flex-wrap:wrap; }
  .gg-tools { border-bottom:1px solid var(--git-graph-border); }
  .gg-tools input { background:transparent; border:1px solid transparent; padding:4px; font:inherit; color:inherit; flex:1; min-width:60px; border-radius:4px; }
  .gg-tools input:focus { outline:1px solid var(--dsw-alias-link); }
  .gg-progress { border-top:1px solid var(--git-graph-border); }
  .gg-progress [data-file-review-count] { position:static; width:auto; height:auto; clip-path:none; }
  .gg-progress [data-file-review-action=start] { width:auto; gap:6px; color:var(--dsw-alias-link); }
  .gg-progress progress { accent-color:var(--dsw-alias-link); flex:1; min-width:26px; height:6px; width:40px; }
  .gg-paths { padding:5px; overflow:auto; flex:1 1 auto; max-height:clamp(200px,42vh,480px); }
  .gg-paths .dsh-git-graph-file-record,.gg-paths .dsh-git-graph-tree-folder-toggle { min-height:26px; }
  .gg-paths .dsh-git-graph-file-record .dsh-git-graph-file-glyph { display:none; }
  .gg-paths .dsh-git-graph-file-add-del { margin-left:auto; padding-left:4px; }
  .gg-paths .dsh-git-graph-file-name[data-status] { color:var(--git-graph-text); }
  .gg-paths .dsh-git-graph-file-leaf { position:relative; }
  .gg-paths .dsh-git-graph-file-copy { position:absolute; right:2px; background:var(--git-graph-layer); }
  .gg-paths .dsh-git-graph-file-leaf:is(:hover,:focus-within) .dsh-git-graph-file-add-del { visibility:hidden; }
  .gg-paths .dsh-git-graph-tree-children { padding-left:12px; }
  .gg-paths .dsh-git-graph-file-add-del { font-size:0; }
  .gg-paths .dsh-git-graph-file-add-del span { font-size:11px; padding-inline:2px; }
  @media (hover:none),(pointer:coarse) {
    .gg-paths .dsh-git-graph-file-copy { position:static; }
  }
  .gg-paths [aria-current=true] { background:color-mix(in srgb,var(--dsw-alias-link) 10%,transparent); }
  .gg-paths [aria-current=true] .dsh-git-graph-file-name { color:var(--dsw-alias-link); }
  .gg-browser .dsh-git-graph-file-viewer { margin:0; min-width:0; }
  .gg-browser[data-wide=true] .dsh-git-graph-file-viewer { border-left:1px solid var(--git-graph-border); }
  .gg-browser .dsh-git-graph-file-viewer-header,.gg-browser .dsh-git-graph-file-viewer-toolbar { margin:0; padding:6px 9px; border:0; border-bottom:1px solid var(--git-graph-border); min-height:28px; border-radius:0; }
  .gg-browser .dsh-git-graph-file-viewer-title { flex:1 1 95px; white-space:nowrap; }
  .gg-browser .dsh-git-graph-file-viewer-title .dsh-git-graph-mono { text-overflow:ellipsis; }
  .gg-nav { order:1; margin-left:auto; gap:2px; }
  .gg-nav button:disabled { opacity:.35; }
  .gg-browser .dsh-git-graph-diff-viewer { border:none; border-radius:0; max-height:clamp(200px,42vh,480px); }
  .gg-browser .dsh-git-graph-diff-body { width:100%; }
  .gg-browser .dsh-git-graph-diff-line { align-items:flex-start; }
  .gg-browser .dsh-git-graph-diff-content { white-space:pre-wrap; overflow-wrap:anywhere; min-width:0; }
  .gg-width-handle { align-self:stretch; width:9px; margin-left:-4px; z-index:2; cursor:ew-resize; touch-action:none; display:grid; place-items:center; }
  .gg-width-handle::after { content:''; width:3px; height:38px; border-radius:4px; background:var(--git-graph-tertiary); }
  .gg-width-handle:is(:hover,:focus-visible,:active)::after { background:var(--dsw-alias-link); height:100%; }
  .gg-height-handle {
    height:12px; display:grid; place-items:center; cursor:ns-resize; touch-action:none;
    border-top:1px solid var(--git-graph-border); color:var(--git-graph-tertiary);
  }
  .gg-height-handle::after { content:''; width:44px; height:3px; border-radius:3px; background:currentColor; }
  .gg-height-handle:is(:hover,:active,:focus-visible) {
    color:var(--dsw-alias-link); background:color-mix(in srgb,currentColor 9%,transparent);
  }
  .gg-browser[data-resized] { grid-template-rows:minmax(0,1fr); }
  .gg-browser[data-resized] :is(.gg-files,[data-file-viewer],[data-source-file]) {
    min-height:0; display:flex; flex-direction:column; overflow:auto;
  }
  .gg-browser[data-resized][data-wide=false][data-previewing=true] .gg-files { display:none; }
  .gg-browser[data-resized] :is(.gg-paths,[data-diff-viewer],[data-source-file],[data-source-viewer]) {
    flex:1 1 0; min-height:60px; max-height:none;
  }
  @container (max-width:460px) {
    .gg-tabs { padding:0 9px; gap:0 10px; font-size:12px; }
    .gg-summary { padding:9px; }
    .gg-stats > i { display:none; }
    .gg-stats { padding-block:4px; }
  }
  .dsh-git-graph-file-changes { margin: 12px 0 0; }
  .dsh-git-graph-file-changes-header {
    margin-bottom: 6px;
    color: var(--git-graph-secondary);
    font-weight: 600;
  }
  .dsh-git-graph-file-changes-header-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px 8px;
    margin-bottom: 6px;
  }
  .dsh-git-graph-file-changes-title {
    min-width: 0;
    margin-right: auto;
    color: var(--git-graph-secondary);
    font-weight: 600;
  }
  .dsh-git-graph-file-review-controls {
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    min-width: 0;
  }
  .dsh-git-graph-file-review-count {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .dsh-git-graph-file-review-hint {
    flex: 1 1 100%;
    color: var(--git-graph-tertiary);
    font-size: 12px;
  }
  .dsh-git-graph-file-review-controls [data-file-review-action='end'] {
    color: var(--dsw-alias-link);
    background: var(--git-graph-hover);
  }
  [data-file-review='pending'] > :is(.dsh-git-graph-file-name, .dsh-git-graph-tree-folder-name) { font-weight: 700; }
  .dsh-git-graph-view-toggle {
    display: inline-flex;
    flex: none;
    overflow: hidden;
    border: 1px solid var(--git-graph-border);
    border-radius: 5px;
    background: var(--git-graph-layer);
  }
  .dsh-git-graph-view-toggle-btn {
    padding: 2px 10px;
    border: 0;
    background: transparent;
    color: var(--git-graph-tertiary);
    font: inherit;
    line-height: 16px;
    cursor: pointer;
  }
  .dsh-git-graph-view-toggle-btn + .dsh-git-graph-view-toggle-btn { border-left: 1px solid var(--git-graph-border); }
  .dsh-git-graph-view-toggle-btn:hover { color: var(--git-graph-text); }
  .dsh-git-graph-view-toggle-active {
    background: var(--git-graph-hover);
    color: var(--git-graph-text);
  }
  .dsh-git-graph-file-changes-list { margin: 0; padding: 0; list-style: none; }
  .dsh-git-graph-file-change {
    display: grid;
    grid-template-columns: 28px minmax(0, 1fr) auto auto;
    align-items: center;
    gap: 8px;
    min-height: 24px;
    border-bottom: 1px solid var(--git-graph-border);
  }
  .dsh-git-graph-file-change:last-child { border-bottom: 0; }
  .dsh-git-graph-file-status {
    padding: 1px 5px;
    border-radius: 4px;
    font-size: 10px;
    font-weight: 700;
    text-align: center;
  }
  .dsh-git-graph-file-status[data-status='A'] { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); color: var(--dsw-alias-state-success-primary); }
  .dsh-git-graph-file-status[data-status='M'] { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent); color: var(--dsw-alias-state-warn-primary); }
  .dsh-git-graph-file-status[data-status='D'] { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent); color: var(--dsw-alias-state-error-primary); }
  .dsh-git-graph-file-status[data-status='R'] { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent); color: var(--dsw-alias-state-business-primary); }
  .dsh-git-graph-file-status[data-status='U'] { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent); color: var(--dsw-alias-state-error-primary); }
  .dsh-git-graph-file-change-stat { color: var(--git-graph-tertiary); font-size: 12px; }
  .dsh-git-graph-tree,
  .dsh-git-graph-file-list { margin: 0; padding: 0; list-style: none; }
  .dsh-git-graph-tree-children { margin: 0; padding: 0 0 0 18px; list-style: none; }
  .dsh-git-graph-tree-folder,
  .dsh-git-graph-file-leaf { margin-top: 2px; }
  .dsh-git-graph-file-leaf { display: flex; align-items: center; gap: 4px; min-width: 0; }
  .dsh-git-graph-file-leaf > .dsh-git-graph-file-record { flex: 1; min-width: 0; }
  .dsh-git-graph-file-copy { flex: none; opacity: 0; }
  .dsh-git-graph-file-leaf:hover .dsh-git-graph-file-copy,
  .dsh-git-graph-file-leaf:focus-within .dsh-git-graph-file-copy,
  .dsh-git-graph-file-copy:focus-visible,
  .dsh-git-graph-file-copy[data-copy-state='copied'],
  .dsh-git-graph-file-copy[data-copy-state='failed'] { opacity: 1; }
  @media (hover: none), (pointer: coarse) {
    .dsh-git-graph-file-copy { opacity: 1; }
  }
  .dsh-git-graph-file-record .dsh-git-graph-file-status { margin-right: 6px; flex: none; }
  .dsh-git-graph-rename-path { min-width: 0; margin-left: 8px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--git-graph-secondary); font-size: 12px; }
  .dsh-git-graph-tree > li:first-child,
  .dsh-git-graph-tree-children > li:first-child,
  .dsh-git-graph-file-list > li:first-child { margin-top: 0; }
  .dsh-git-graph-tree-folder-toggle,
  .dsh-git-graph-file-record {
    display: flex;
    align-items: center;
    box-sizing: border-box;
    width: 100%;
    min-height: 22px;
    padding: 2px 4px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: var(--git-graph-secondary);
    font: inherit;
    cursor: pointer;
    text-align: left;
  }
  .dsh-git-graph-tree-folder-toggle:hover,
  .dsh-git-graph-file-record:hover { background: var(--git-graph-hover); }
  .dsh-git-graph-file-record-disabled { cursor: default; }
  .dsh-git-graph-file-record-disabled:hover { background: transparent; }
  .dsh-git-graph-file-glyph {
    width: 13px;
    height: 13px;
    flex: none;
    margin-right: 6px;
    color: var(--git-graph-tertiary);
  }
  .dsh-git-graph-tree-folder-name,
  .dsh-git-graph-file-name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .dsh-git-graph-file-name { color: var(--git-graph-text); }
  .dsh-git-graph-file-name[data-status='A'],
  .dsh-git-graph-file-name[data-status='U'] { color: var(--dsw-alias-state-success-primary); }
  .dsh-git-graph-file-name[data-status='M'] { color: var(--dsw-alias-state-warn-primary); }
  .dsh-git-graph-file-name[data-status='D'] { color: var(--dsw-alias-state-error-primary); }
  .dsh-git-graph-file-name[data-status='R'] { color: var(--dsw-alias-state-business-primary); }
  .dsh-git-graph-file-add-del { margin-left: 8px; flex: none; color: var(--git-graph-tertiary); font-size: 12px; }
  .dsh-git-graph-file-add { padding: 0 3px; color: var(--dsw-alias-state-success-primary); }
  .dsh-git-graph-file-del { padding: 0 3px; color: var(--dsw-alias-state-error-primary); }
  .dsh-git-graph-inline-details {
    box-sizing: border-box;
    width: min(100%, calc(100cqw - var(--git-graph-svg-width)));
    min-width: 200px;
    padding: 8px 10px;
    border-bottom: 1px solid var(--git-graph-border);
    background: var(--git-graph-hover);
  }
  .dsh-git-graph-inline-details .dsh-git-graph-details-panel,
  .dsh-git-graph-inline-details .dsh-git-graph-working-tree-panel { margin: 0; }
  .dsh-git-graph-link-button {
    border: 0;
    background: transparent;
    color: var(--dsw-alias-link);
    cursor: pointer;
    font: inherit;
    padding: 0;
  }
  .dsh-git-graph-link-button:hover { text-decoration: underline; }
  .dsh-git-graph-file-viewer { margin: 12px 0 0; }
  .dsh-git-graph-file-viewer-header {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px;
    border: 1px solid var(--git-graph-border);
    border-radius: 6px 6px 0 0;
    background: var(--git-graph-layer);
    flex-wrap: wrap;
  }
  .dsh-git-graph-file-viewer-header .dsh-git-graph-link-button,
  .dsh-git-graph-file-viewer-header .dsh-git-graph-secondary-button {
    min-height: 24px;
    padding: 0 8px;
    flex: none;
  }
  .dsh-git-graph-file-viewer-title {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    font-weight: 600;
    color: var(--git-graph-secondary);
    flex: 1 1 100%;
    overflow-wrap: anywhere;
  }
  .dsh-git-graph-file-viewer-title .dsh-git-graph-mono {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .dsh-git-graph-file-viewer-meta {
    margin-right: auto;
    color: var(--git-graph-tertiary);
    font-size: 12px;
    white-space: nowrap;
  }
  .dsh-git-graph-file-viewer-content {
    max-height: 320px;
    margin: 0;
    padding: 10px;
    overflow: auto;
    border: 1px solid var(--git-graph-border);
    border-radius: 6px;
    background: var(--dsw-alias-markdown-code-block);
    color: var(--git-graph-text);
    font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
    line-height: 1.5;
    white-space: pre-wrap;
    word-break: break-word;
  }
  .dsh-git-graph-file-viewer-toolbar { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin: 8px 0; }
  .dsh-git-graph-source-viewer {
    display: flex;
    max-height: 380px;
    overflow: auto;
    border: 1px solid var(--git-graph-border);
    border-radius: 6px;
    background: var(--dsw-alias-markdown-code-block);
    color: var(--git-graph-text);
    font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
    line-height: 18px;
  }
  .dsh-git-graph-source-line-numbers,
  .dsh-git-graph-source-text { margin: 0; font: inherit; white-space: pre; tab-size: 4; }
  .dsh-git-graph-source-line-numbers {
    position: sticky;
    left: 0;
    flex: none;
    padding: 8px;
    text-align: right;
    color: var(--git-graph-tertiary);
    background: var(--git-graph-layer);
    user-select: none;
  }
  .dsh-git-graph-source-text { flex: 1; min-width: max-content; padding: 8px 12px; }
  .dsh-git-graph-diff-viewer {
    max-height: 380px;
    overflow: auto;
    border: 1px solid var(--git-graph-border);
    border-radius: 0 0 6px 6px;
    background: var(--dsw-alias-markdown-code-block);
    font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
    line-height: 18px;
  }
  .dsh-git-graph-diff-header,
  .dsh-git-graph-diff-line {
    display: flex;
    align-items: center;
    padding: 0 8px;
  }
  .dsh-git-graph-diff-line { min-height: 20px; }
  .dsh-git-graph-diff-body { min-width: 100%; width: max-content; }
  .dsh-git-graph-hunk-header {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 5px 10px;
    font-size: 12px;
    line-height: 18px;
    background: color-mix(in srgb, #459bff 13%, var(--git-graph-layer));
    border-block: 1px solid color-mix(in srgb, #459bff 20%, transparent);
    border-inline-start: 3px solid #459bff;
  }
  .dsh-git-graph-hunk-header > :first-child {
    color: color-mix(in srgb, var(--dsw-alias-link) 72%, var(--git-graph-text));
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .dsh-git-graph-hunk-header > button { margin-left:auto; min-width:24px; font-weight:600; }
  .dsh-git-graph-hunk-header > span:nth-child(2) {
    flex: 1 1 0;
    min-width: 0;
    color: var(--git-graph-secondary);
    white-space: pre;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .dsh-git-graph-diff-header {
    position: sticky;
    top: 0;
    z-index: 1;
    min-height: 24px;
    background: var(--git-graph-layer);
    border-bottom: 1px solid var(--git-graph-border);
    color: var(--git-graph-tertiary);
    font-weight: 600;
  }
  .dsh-git-graph-diff-line-no {
    width: 40px;
    flex: none;
    text-align: right;
    padding-right: 8px;
    color: var(--git-graph-tertiary);
    user-select: none;
  }
  .dsh-git-graph-diff-marker {
    width: 14px;
    flex: none;
    text-align: center;
    color: var(--git-graph-tertiary);
    user-select: none;
  }
  .dsh-git-graph-diff-content { white-space: pre; tab-size: 4; }
  .dsh-git-graph-diff-added { background: var(--dsw-alias-file-diff-added-bg); }
  .dsh-git-graph-diff-added .dsh-git-graph-diff-marker { color: var(--dsw-alias-file-diff-added-marker); }
  .dsh-git-graph-diff-removed { background: var(--dsw-alias-file-diff-deleted-bg); }
  .dsh-git-graph-diff-removed .dsh-git-graph-diff-marker { color: var(--dsw-alias-file-diff-deleted-marker); }
  .dsh-git-graph-diff-context .dsh-git-graph-diff-marker { color: var(--git-graph-tertiary); }
  .dsh-git-graph-compare-panel { margin: 12px 0 0; }
  .dsh-git-graph-compare-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .dsh-git-graph-compare-hint { color: var(--git-graph-tertiary); }
  .dsh-git-graph-select-wide { flex: 1 1 220px; min-width: 160px; }
  /* The toolbar also anchors the live settings preview. */
  .dsh-git-graph-header-main { gap:3px; }
  .dsh-git-graph-header-main .dsh-git-graph-branch-button {
    border:0; padding:0 5px; background:transparent; min-height:30px; gap:7px;
  }
  .dsh-git-graph-header-main .dsh-git-graph-branch-button:hover,
  .dsh-git-graph-header-main .dsh-git-graph-branch-button[aria-expanded=true] { background:var(--git-graph-hover); }
  .dsh-git-graph-header-main .dsh-git-graph-repository-button > svg:first-child { color:var(--dsw-alias-link); width:18px; height:18px; }
  .dsh-git-graph-header-main [data-git-graph-branch-trigger]::before { content:"/"; color:var(--git-graph-tertiary); font-weight:400; margin-right:4px; }
  .dsh-git-graph-header-main .dsh-git-graph-branch-button > svg:last-child { opacity:.55; }
  .dsh-git-graph-toolbar-actions .dsh-git-graph-filter-button { border:0; background:transparent; }
  .dsh-git-graph-toolbar-actions :is(.dsh-git-graph-icon-button,.dsh-git-graph-filter-button) { border:0; border-radius:7px; }
  .dsh-git-graph-toolbar-actions button:hover { background:var(--git-graph-hover); }
  .dsh-git-graph-toolbar-actions button[aria-expanded=true] { background:color-mix(in srgb,var(--dsw-alias-link) 10%,transparent); color:var(--dsw-alias-link); }
  .dsh-git-graph-header[data-preview] .dsh-git-graph-toolbar-actions > :not([data-settings-trigger]),
  .dsh-git-graph-header[data-preview] .dsh-git-graph-branch-button > svg:last-child,
  .dsh-git-graph-header[data-preview] .dsh-git-graph-header-main > span { display:none; }
  .dsh-git-graph-header[data-preview] [data-settings-trigger] { width:auto; height:32px; gap:7px; padding:0 11px; font:inherit; font-weight:600; }
  .dsh-git-graph-header[data-preview] .dsh-git-graph-repository-button { max-width:65%; }
  .dsh-git-graph-commit-author { display:flex; align-items:center; gap:6px; }
  .dsh-git-graph-commit-author > span:last-child { overflow:hidden; text-overflow:ellipsis; }

  .dsh-git-graph-body[data-settings-preview] :is(.dsh-git-graph-graph-header,.dsh-git-graph-commit-header) { display:none; }
  .dsh-git-graph-body[data-settings-preview] .dsh-git-graph-panel { grid-template-rows:0 minmax(0, auto); }
  .dsh-git-graph-body[data-settings-preview][data-fit-description] .dsh-git-graph-panel {
    grid-template-columns:max-content minmax(0,1fr);
    --git-graph-columns:minmax(0,1fr);
  }
  .dsh-git-graph-body[data-settings-preview][data-fit-description] :is(.dsh-git-graph-commit,.dsh-git-graph-working-tree-row) { grid-auto-flow:column; grid-auto-columns:max-content; padding-inline-end:16px; }
  .dsh-git-graph-body[data-settings-preview][data-fit-description] .dsh-git-graph-commit-author { width:min(var(--gg-author),18cqw); }
  .dsh-git-graph-body[data-settings-preview][data-fit-description] .dsh-git-graph-commit-date { width:min(var(--gg-date),16cqw); }
  .dsh-git-graph-body[data-settings-preview][data-fit-description] .dsh-git-graph-commit-hash { width:min(var(--gg-hash),11cqw); }
  @container git-graph (max-width:680px) {
    .dsh-git-graph-body[data-settings-preview][data-fit-description] :is(.dsh-git-graph-commit-author,.dsh-git-graph-commit-hash) { display:none; }
    .dsh-git-graph-body[data-settings-preview][data-fit-description] .dsh-git-graph-commit-date { width:72px; text-align:end; }
    .dsh-git-graph-body[data-settings-preview] .dsh-git-graph-ref { max-width:min(110px,35cqw); }
    .dsh-git-graph-body[data-settings-preview] .dsh-git-graph-subject { min-width:min(8ch,100%); }
    .dsh-git-graph-header:not([data-preview]) { padding-inline:5px; gap:3px; }
    .dsh-git-graph-toolbar-actions { gap:2px; }
  }
  @container git-graph (max-width:355px) {
    .dsh-git-graph-body[data-settings-preview][data-fit-description] .dsh-git-graph-commit-date { display:none; }
  }

  /* Keep expanded content mounted so closing settings restores the same review. */
  .dsh-git-graph-body[data-settings-preview] { overflow:hidden; }
  .dsh-git-graph-body[data-settings-preview] .dsh-git-graph-panel { min-height:0; }
  .dsh-git-graph-body[data-settings-preview] :is(.dsh-git-graph-inline-details, .dsh-git-graph-load-more, .dsh-git-graph-history-status, .dsh-git-graph-metadata-strip) { display:none; }
  .gg-settings {
    --gg-blue: var(--dsw-alias-link, #2864d7);
    --gg-wash: color-mix(in srgb, var(--gg-blue) 10%, transparent);
    --gg-soft: color-mix(in srgb, var(--git-graph-text) 5%, var(--git-graph-bg));
    display:flex; flex-direction:column; min-width:0; min-height:min(230px, 66%); max-height:85%; flex-shrink:1;
    background:var(--git-graph-bg); border-top:1px solid var(--git-graph-border); z-index:1;
    font-size:13px; text-align:start; container:gg-dock / size;
  }
  .gg-settings * { box-sizing:border-box; }
  .gg-settings :where(button:not(dialog button)) { color:inherit; font:inherit; border:0; background:none; border-radius:6px; cursor:pointer; padding:6px 9px; }
  .gg-settings button:hover:not(:disabled) { background-color:var(--git-graph-hover); }
  .gg-settings button:disabled { opacity:.5; cursor:default; }
  .gg-settings :focus-visible { outline:2px solid var(--gg-blue); outline-offset:-2px; }
  .gg-divider { height:10px; flex:none; cursor:ns-resize; touch-action:none; display:grid; place-items:center; }
  .gg-divider::before { content:""; width:40px; height:3px; border-radius:4px; background:var(--git-graph-tertiary); opacity:.5; }
  .gg-divider:hover::before,.gg-divider:focus-visible::before { background:var(--gg-blue); opacity:1; }
  .gg-heading,.gg-actions { display:flex; align-items:center; flex:none; gap:8px; padding:0 16px; }
  .gg-heading { height:37px; border-bottom:1px solid var(--git-graph-border); padding-bottom:5px; }
  .gg-heading strong { font-size:14px; }
  .gg-heading span { overflow:hidden; text-overflow:ellipsis; color:var(--git-graph-secondary); font-size:12px; white-space:nowrap; }
  .gg-heading button { margin-inline-start:auto; font-size:20px; line-height:1; padding:4px 7px; }
  .gg-content { display:flex; min-height:0; flex:1; }
  .gg-content nav { background:color-mix(in srgb,var(--git-graph-text) 2%,var(--git-graph-bg)); border-inline-end:1px solid var(--git-graph-border); padding:10px; width:166px; flex:none; }
  .gg-content nav,.gg-page { overflow:auto; scrollbar-width:thin; overscroll-behavior:contain; }
  .gg-content nav h3 {
    display:flex; align-items:center; gap:9px; margin:8px 6px 6px;
    color:var(--git-graph-secondary); font-size:12px; font-weight:650; line-height:18px;
  }
  .gg-content nav h3::after { content:""; flex:1; height:1px; background:var(--git-graph-border); }
  .gg-content nav h3:not(:first-child) { margin-top:20px; }
  .gg-content nav button { display:block; width:100%; text-align:start; padding:8px 8px 8px 21px; margin-bottom:2px; color:var(--git-graph-text); }
  .gg-content nav button[aria-pressed=true],.gg-chips input:checked + span { background:var(--gg-wash); color:var(--gg-blue); font-weight:600; }
  .gg-page { flex:1; min-width:0; padding:0 22px 14px; overflow-wrap:anywhere; }
  .gg-page h3 { margin:17px 0 4px; font-size:14px; font-weight:600; }
  .gg-page p { font-size:12px; color:var(--git-graph-secondary); margin:8px 0; line-height:1.65; }
  .gg-page summary { padding:12px 0; cursor:pointer; color:var(--git-graph-secondary); }
  .gg-row { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:7px; min-height:44px; border-bottom:1px solid var(--git-graph-border); padding:7px 0; }
  .gg-row > span { flex:1 1 auto; }
  .gg-row > input[type=number] { width:92px; font-size:13px; background:var(--git-graph-bg); color:inherit; border:1px solid var(--git-graph-border); border-radius:6px; padding:5px 9px; }
  .gg-row > input:invalid { border-color:var(--dsw-alias-state-error-primary); }
  .gg-row:has(>input[type=checkbox]) { cursor:pointer; flex-wrap:nowrap; }
  .gg-row > input[type=checkbox] { appearance:none; flex:none; width:34px; height:19px; border:0; border-radius:14px; margin:0; padding:2px; cursor:pointer; background:color-mix(in srgb,var(--git-graph-text) 28%,var(--git-graph-bg)); }
  .gg-row > input[type=checkbox]::after { display:block; content:""; width:15px; height:15px; border-radius:50%; background:white; box-shadow:0 1px 3px #0002; }
  .gg-row > input[type=checkbox]:checked { background:var(--gg-blue); }
  .gg-row > input[type=checkbox]:checked::after { transform:translateX(15px); }
  .gg-segments,.gg-chips { display:flex; gap:4px; align-items:center; flex-wrap:wrap; font-size:12px; }
  .gg-segments { background:var(--gg-soft); padding:3px; border-radius:8px; }
  .gg-segments button { padding:4px 10px; color:var(--git-graph-secondary); }
  .gg-segments button[aria-pressed=true] { color:var(--git-graph-text); background:var(--git-graph-bg); box-shadow:0 1px 4px #0002; font-weight:600; }
  .gg-segments i { display:inline-block; width:6px; height:6px; border-radius:50%; background:#0085d9; box-shadow:8px 0 #d9008f,16px 0 #00a86b; margin:0 22px 2px 0; }
  .gg-segments [data-option=accessible] i { background:#0072b2; box-shadow:8px 0 #d55e00,16px 0 #009e73; }
  .gg-chips label { position:relative; cursor:pointer; }
  .gg-chips input { position:absolute; inset:0; opacity:0; width:100%; height:100%; margin:0; cursor:pointer; }
  .gg-chips span { display:block; border:1px solid var(--git-graph-border); border-radius:6px; padding:4px 7px; }
  .gg-chips input:checked + span { border-color:color-mix(in srgb,var(--gg-blue) 32%,transparent); }
  .gg-chips input:checked + span::before { content:"✓ "; }
  .gg-chips input:focus-visible + span { outline:2px solid var(--gg-blue); }
  .gg-actions { border-top:1px solid var(--git-graph-border); padding:8px 12px; gap:4px; font-size:12px; }
  .gg-actions button { padding:6px 10px; }
  .gg-actions .gg-primary { background:#245dcc; color:white; margin-inline-start:auto; padding:7px 16px; }
  .gg-actions .gg-primary:hover:not(:disabled) { background:#174ba8; }
  .gg-page [data-hidden-objects] button,.gg-page button[data-remote-add] { color:var(--gg-blue); }
  .gg-page table { text-align:start; width:100%; table-layout:fixed; font-size:12px; }
  .gg-page td { padding:4px 0; overflow-wrap:anywhere; white-space:normal; }
  .gg-page td:first-child { width:58px; color:var(--git-graph-secondary); }
  .gg-page [data-issue-settings] td:first-child { width:28%; }
  .gg-page [data-remote-name] { border-bottom:1px solid var(--git-graph-border); padding:12px 0; }
  .gg-page [data-remote-name] > button { display:flex; gap:7px; align-items:center; max-width:100%; padding:4px; }
  .gg-page .remote-name { white-space:nowrap; text-overflow:ellipsis; overflow:hidden; font-weight:600; }
  .gg-page [data-remote-name] svg,.gg-page [data-remote-add] svg { width:15px; height:15px; flex:none; vertical-align:middle; }
  .gg-page .dsh-git-graph-remote-actions { display:flex; gap:6px; flex-wrap:wrap; margin-top:8px; }
  .gg-page [data-remote-action] { background:var(--gg-soft); font-size:12px; padding:5px 8px; }
  .gg-page [data-remote-action=remove] { color:var(--dsw-alias-state-error-primary); }
  .gg-page button[data-remote-add] { display:flex; align-items:center; gap:6px; margin-top:8px; }
  @container gg-dock (max-width:640px) {
    .gg-content { flex-direction:column; }
    .gg-content nav { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); width:100%; padding:4px 8px; gap:2px; border:0; border-bottom:1px solid var(--git-graph-border); }
    .gg-content nav h3 { display:none; }
    .gg-content nav button { padding:5px 2px; font-size:12px; margin:0; text-align:center; overflow-wrap:anywhere; }
    .gg-page { padding:0 14px 14px; }
    .gg-row { min-height:42px; }
    .gg-actions { padding:6px; flex-wrap:wrap; }
    .gg-actions button { padding:6px; }
    .gg-segments button { padding:4px 7px; }
  }
  @container gg-dock (max-height:320px) {
    .gg-heading { display:none; }
    .gg-content nav { padding:4px; }
    .gg-content nav h3 { display:none; }
    .gg-content nav button { padding-block:4px; }
  }
  .dsh-git-graph-find-bar { display: flex; align-items: center; gap: 6px; font-size: 12px; min-width: 0; }
  .dsh-git-graph-find-count { color: var(--git-graph-secondary); font-weight: 600; }
  .dsh-git-graph-find-highlight {
    background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 22%, transparent);
    border-radius: 3px;
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-state-warn-primary) 28%, transparent);
  }
  .dsh-git-graph-card[data-graph-style='compact'] .dsh-git-graph-avatar { width: 15px; height: 15px; font-size: 9px; }
  .dsh-git-graph-empty-details,
  .dsh-git-graph-pending,
  .dsh-git-graph-error { padding: 14px; }
  .dsh-git-graph-empty-details,
  .dsh-git-graph-pending { color: var(--git-graph-tertiary); }
  .dsh-git-graph-error { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, var(--git-graph-bg)); }
  .dsh-git-graph-error .dsh-git-graph-secondary-button { margin-left: 8px; }
  .dsh-git-graph-card button:focus-visible { outline: 2px solid var(--dsw-alias-link); outline-offset: -2px; }
  .dsh-git-graph-load-more { display: block; margin: 10px auto; padding: 0 12px; border: 1px solid var(--git-graph-border); background: var(--git-graph-layer); color: var(--git-graph-secondary); }
  @container git-graph (max-width: 480px) {
    .dsh-git-graph-details-list { gap: 6px; }
    .dsh-git-graph-details-actions { margin-left: 0; }
    /* The filter entry keeps its label only while there is room for one. */
    .dsh-git-graph-filter-button > .dsh-git-graph-filter-label { display: none; }
  }
  /* Phase 5–6 surfaces: tag/stash detail, reachability, file menu and split diff. */
  .dsh-git-graph-tag-details {
    margin: 8px; padding: 10px; border: 1px solid var(--git-graph-border);
    border-radius: 7px; background: var(--git-graph-layer); min-width: 0;
  }
  .dsh-git-graph-stash-section { margin-top: 8px; padding-top: 7px; border-top: 1px solid var(--git-graph-border); }
  dialog[data-file-timeline] { width:min(550px,90vw); overflow-wrap:anywhere; }
  [data-file-timeline] .dsh-git-graph-dialog-body { max-height:55vh; overflow:auto; display:block; }
  [data-timeline-hash] { display:grid; width:100%; padding:9px; background:transparent; text-align:left; cursor:pointer; color:inherit; font:inherit; border:0; border-bottom:1px solid var(--git-graph-border); }
  [data-timeline-hash]:hover { background:var(--git-graph-hover); }
  [data-timeline-hash] span { color:var(--git-graph-secondary); font-size:12px; }
  .gg-diff-tools,.gg-diff-steps { display:flex; align-items:center; flex-wrap:wrap; gap:3px; font-size:12px; color:var(--git-graph-secondary); }
  .gg-diff-tools { padding:4px 8px; background:var(--git-graph-layer); border-bottom:1px solid var(--git-graph-border); }
  .gg-diff-tools input { flex:1; min-width:70px; max-width:230px; background:transparent; color:inherit; padding:4px; border:1px solid var(--git-graph-border); border-radius:4px; font:inherit; }
  .gg-diff-steps { margin-left:auto; }
  .gg-diff-tools button:disabled { opacity:.5; }
  [data-diff-viewer] [data-hit] { background:#ffe786; color:#362600; }
  [data-diff-viewer] [data-current] { background:#ffb037; outline:1px solid #c67500; }
  [data-diff-type=removed] .gg-edit { background:rgba(239,68,68,.27); }
  [data-diff-type=added] .gg-edit { background:rgba(22,180,105,.28); }
  .gg-pair,[data-diff-layout=split] .dsh-git-graph-diff-header { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); padding:0; }
  .gg-pair > :last-child { border-left:1px solid var(--git-graph-border); }
  .gg-pair .dsh-git-graph-diff-line { padding:0 3px; align-items:flex-start; }
  .gg-pair .dsh-git-graph-diff-line-no { width:3ch; }
  .gg-pair .dsh-git-graph-diff-content { min-width:0; white-space:pre-wrap; overflow-wrap:anywhere; }
  .gg-gap { background:var(--git-graph-hover); }
  [data-diff-layout=split] .dsh-git-graph-diff-body { width:100%; }
  .dsh-git-graph-dimmed { opacity: .42; }
  .dsh-git-graph-file-menu { z-index: 50; }
  .dsh-git-graph-history-status { padding: 7px 12px; color: var(--git-graph-tertiary); text-align: center; font-size: 12px; }
  .dsh-git-graph-syntax-comment { color: var(--git-graph-tertiary); font-style: italic; }
  .dsh-git-graph-syntax-string { color: var(--dsw-alias-state-success-primary, #2b8a3e); }
  .dsh-git-graph-syntax-number { color: var(--dsw-alias-state-warn-primary, #a15c00); }
  .dsh-git-graph-syntax-keyword { color: var(--dsw-alias-link, #0969da); font-weight: 600; }
  .dsh-git-graph-commit[data-find-current='true'] { outline: 1px solid var(--dsw-alias-link); outline-offset: -1px; }
  `;
  /** Install the graph-only stylesheet and return its unload disposer. */
  function installGitGraphStyles() {
      if (typeof document === 'undefined')
          return () => undefined;
      if (document.getElementById(STYLE_ID) !== null)
          return () => undefined;
      const target = document.head ?? document.documentElement;
      if (target === null)
          return () => undefined;
      const style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = CSS;
      target.append(style);
      return () => style.remove();
  }

  }),
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.webRepo = webRepo;
  exports.pullLink = pullLink;
  // Git Graph's provider templates, restricted to the selected repository.
  function webRepo(raw) {
      try {
          const url = new URL(raw.replace(/^(?:[^@/:]+@)?([\w.-]+):(?=[^/])/, 'ssh://$1/'));
          if (!['ssh:', 'git:', 'https:', 'http:'].includes(url.protocol) || !url.hostname)
              return;
          const path = url.pathname.replace(/\/$/, '').replace(/\.git$/, '');
          if (path.split('/').length < 3)
              return;
          return 'https://' + (url.protocol === 'https:' ? url.host : url.hostname) + path;
      }
      catch {
          return;
      }
  }
  function pullLink(repo, provider, source, target, template) {
      if (!source || !target || source === target || !repo)
          return;
      const a = encodeURIComponent(source), b = encodeURIComponent(target);
      switch (provider) {
          case 'GitHub':
              return repo + '/compare/' + b + '...' + a + '?expand=1';
          case 'GitLab':
              return (repo + '/-/merge_requests/new?merge_request[source_branch]=' + a + '&merge_request[target_branch]=' + b);
          case 'Bitbucket':
              return repo + '/pull-requests/new?source=' + a + '&dest=' + b;
          case 'Gitee':
              return repo + '/pulls/new?head=' + a + '&base=' + b;
          case 'Gitea':
              return repo + '/compare/' + b + '...' + a;
          default:
              if (template.startsWith('/') && template.includes('{source}') && template.includes('{target}'))
                  return repo + template.replaceAll('{source}', a).replaceAll('{target}', b);
      }
  }

  }),
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.Actions = void 0;
  exports.Sync = Sync;
  exports.Manage = Manage;
  exports.SpaceSelect = SpaceSelect;
  exports.BlameButton = BlameButton;
  exports.Pictures = Pictures;
  exports.WorkspaceDialog = WorkspaceDialog;
  const jsx_runtime_1 = require("react/jsx-runtime");
  const react_1 = require("react");
  const workspace_contract_ts_1 = require(0);
  const styles_ts_1 = require(5);
  const pull_request_ts_1 = require(6);
  exports.Actions = (0, react_1.createContext)(undefined);
  function useRead(action, q, revision = 0) {
      const ws = (0, react_1.useContext)(exports.Actions);
      const [value, set] = (0, react_1.useState)();
      const key = JSON.stringify([ws?.snapshot.path, q, revision]);
      const latest = (0, react_1.useRef)({ ws, q });
      latest.current = { ws, q };
      (0, react_1.useEffect)(() => {
          const { ws, q } = latest.current;
          if (!ws || !q)
              return;
          const controller = new AbortController();
          void ws
              .run(q, controller.signal)
              .then((data) => {
              if (data.action !== action)
                  throw Error('Invalid response');
              if (!controller.signal.aborted)
                  set({ key, data: data });
          })
              .catch((e) => {
              if (!controller.signal.aborted)
                  set({ key, error: String(e) });
          });
          return () => controller.abort();
      }, [key, action]);
      return value?.key === key ? value : { data: undefined, error: undefined };
  }
  function Sync({ revision }) {
      const ws = (0, react_1.useContext)(exports.Actions);
      const { data, error } = useRead('sync', { action: 'sync' }, revision);
      if (!ws)
          return null;
      if (!data)
          return error ? (0, jsx_runtime_1.jsx)("span", { title: error, children: "?" }) : null;
      const title = data.upstream ? ws.t('ws.upstream') + ' · ' + data.upstream : ws.t('ws.none');
      return ((0, jsx_runtime_1.jsx)("span", { style: { whiteSpace: 'nowrap', fontSize: 12 }, title: data.known ? title : data.upstream ? title + ' · ' + ws.t('ws.unknown') : title, "data-sync": true, children: data.known ? '↑' + data.ahead + ' ↓' + data.behind : data.upstream ? '↑? ↓?' : '↑–' }));
  }
  function Manage() {
      const ws = (0, react_1.useContext)(exports.Actions);
      return ws ? ((0, jsx_runtime_1.jsx)("button", { className: styles_ts_1.css.secondaryButton, "data-manage": true, disabled: ws.busy, onClick: () => ws.open({ action: 'status' }), children: ws.t('ws.commit') })) : null;
  }
  function SpaceSelect({ value, set, }) {
      const ws = (0, react_1.useContext)(exports.Actions);
      return ws ? ((0, jsx_runtime_1.jsxs)("select", { className: styles_ts_1.css.select, value: value ?? '', "aria-label": ws.t('ws.normal'), onChange: (e) => set(workspace_contract_ts_1.spaces.find((v) => v === e.target.value)), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: ws.t('ws.normal') }), workspace_contract_ts_1.spaces.map((s) => ((0, jsx_runtime_1.jsx)("option", { value: s, children: ws.t(('ws.' + s)) }, s)))] })) : null;
  }
  function BlameButton({ hash, path }) {
      const ws = (0, react_1.useContext)(exports.Actions);
      return ws ? ((0, jsx_runtime_1.jsx)("button", { className: styles_ts_1.css.secondaryButton, onClick: () => ws.open({ action: 'blame', hash, path }), children: ws.t('ws.blame') })) : null;
  }
  function Picture({ hash, path, title }) {
      const { data, error } = useRead('image', { action: 'image', hash, path });
      const [zoom, set] = (0, react_1.useState)(false);
      return ((0, jsx_runtime_1.jsxs)("div", { style: { flex: '1 1 0', overflow: 'auto', textAlign: 'center' }, children: [title, ' ', error ??
                  (data ? ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(data.bytes / 1024).toFixed(1), " KB", (0, jsx_runtime_1.jsx)("img", { alt: path, src: data.url, style: {
                                  display: 'block',
                                  margin: '8px auto',
                                  maxWidth: zoom ? 'none' : '100%',
                                  cursor: zoom ? 'zoom-out' : 'zoom-in',
                              }, onClick: () => set(!zoom) })] })) : ('…'))] }));
  }
  function Pictures({ base, hash, path, oldPath, fallback, }) {
      const ws = (0, react_1.useContext)(exports.Actions);
      if (!ws || !/\.(png|jpe?g|gif|webp|bmp)$/i.test(path))
          return fallback;
      return ((0, jsx_runtime_1.jsxs)("div", { style: { display: 'flex', overflow: 'auto', gap: 12, padding: 10 }, children: [base && (0, jsx_runtime_1.jsx)(Picture, { hash: base, path: oldPath, title: ws.t('ws.old') }), hash && (0, jsx_runtime_1.jsx)(Picture, { hash: hash, path: path, title: ws.t('ws.new') })] }));
  }
  function Trace({ panel }) {
      const { t, jump } = (0, react_1.useContext)(exports.Actions);
      const [start, set] = (0, react_1.useState)(1);
      const { data, error } = useRead('blame', { ...panel, action: 'blame', start });
      if (!data)
          return error ?? '…';
      return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("div", { className: "ws-line", children: [(0, jsx_runtime_1.jsx)("button", { disabled: start === 1, onClick: () => set(start - 200), children: t('ws.prev') }), (0, jsx_runtime_1.jsx)("button", { disabled: data.lines.length <= 200, onClick: () => set(start + 200), children: t('ws.next') })] }), (0, jsx_runtime_1.jsx)("div", { className: "ws-code", children: data.lines.slice(0, 200).map((l, i) => ((0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("button", { title: l.hash + ' · ' + new Date(l.date * 1000).toLocaleString() + '\n' + l.summary, onClick: () => jump(l.hash), children: data.lines[i - 1]?.hash === l.hash ? '│' : l.hash.slice(0, 7) + ' ' + l.author }), (0, jsx_runtime_1.jsx)("small", { children: l.line }), " ", l.text] }, l.line))) })] }));
  }
  function Pull({ branch }) {
      const { settings, snapshot, t } = (0, react_1.useContext)(exports.Actions);
      const remotes = settings?.remotes ?? [];
      const [name, choose] = (0, react_1.useState)(remotes.find((r) => branch.startsWith(r.name + '/'))?.name ?? remotes[0]?.name ?? '');
      const repo = (0, pull_request_ts_1.webRepo)(remotes.find((r) => r.name === name)?.url ?? '') ?? '';
      const names = snapshot.branches
          .filter((b) => b.kind === 'remote' && b.name.startsWith(name + '/'))
          .map((b) => b.name.slice(name.length + 1));
      const [source, setSource] = (0, react_1.useState)(branch.startsWith(name + '/') ? branch.slice(name.length + 1) : branch);
      const [target, setTarget] = (0, react_1.useState)('');
      const dest = target ||
          ['main', 'master', snapshot.branch, ...names].find((n) => n && names.includes(n) && n !== source) ||
          '';
      const providers = ['GitHub', 'GitLab', 'Bitbucket', 'Gitee', 'Gitea'];
      const [provider, setProvider] = (0, react_1.useState)('');
      const kind = provider ||
          providers.find((p) => repo.toLowerCase().startsWith('https://' + p.toLowerCase() + '.')) ||
          'custom';
      const [template, setTemplate] = (0, react_1.useState)('/compare/{target}...{source}');
      const url = (0, pull_request_ts_1.pullLink)(repo, kind, source, dest, template);
      const select = (label, value, values, set) => ((0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogField, children: [label, (0, jsx_runtime_1.jsx)("select", { value: value, onChange: (e) => set(e.target.value), children: values.map((v) => ((0, jsx_runtime_1.jsx)("option", { value: v, children: v === 'custom' ? t('ws.custom') : v }, v))) })] }));
      return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [select(t('ws.remote'), name, remotes.map((r) => r.name), (v) => {
                  choose(v);
                  setProvider('');
                  setTarget('');
              }), select(t('ws.provider'), kind, [...providers, 'custom'], setProvider), kind === 'custom' && (0, jsx_runtime_1.jsx)("input", { value: template, onChange: (e) => setTemplate(e.target.value) }), select(t('ws.source'), source, [...new Set([source, ...names])], setSource), select(t('ws.target'), dest, names, setTarget), !names.includes(source) ? (t('ws.push')) : url && names.includes(dest) ? ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("code", { style: { overflowWrap: 'anywhere' }, children: url }), (0, jsx_runtime_1.jsx)("a", { href: url, rel: "noopener noreferrer", target: "_blank", children: t('ws.open') })] })) : (repo || t('ws.unknown'))] }));
  }
  function Patch({ text }) {
      return ((0, jsx_runtime_1.jsx)("pre", { className: "ws-patch", children: text.split('\n').map((line, i) => ((0, jsx_runtime_1.jsx)("div", { style: {
                  background: line.startsWith('+') ? '#18b66920' : line.startsWith('-') ? '#ef444421' : undefined,
              }, children: line || ' ' }, i))) }));
  }
  function Stage({ status, write }) {
      const { t, open } = (0, react_1.useContext)(exports.Actions);
      const [message, setMessage] = (0, react_1.useState)('');
      const [amend, setAmend] = (0, react_1.useState)(false);
      const [draft, setDraft] = (0, react_1.useState)('');
      const [selected, setSelected] = (0, react_1.useState)();
      const { data, error } = useRead('patch', selected);
      const { changes, head, branch, token } = status;
      const conflicts = changes.filter((c) => c.conflict);
      const group = (staged) => {
          const rows = changes.filter((c) => !c.conflict && (staged ? c.index : c.work) !== ' ');
          const apply = (paths) => {
              setSelected(undefined);
              write({ action: 'stage', paths, staged: !staged, token });
          };
          return ((0, jsx_runtime_1.jsxs)("section", { children: [(0, jsx_runtime_1.jsxs)("div", { className: "ws-line", children: [(0, jsx_runtime_1.jsxs)("strong", { children: [t(staged ? 'ws.index' : 'ws.work'), " (", rows.length, ")"] }), (0, jsx_runtime_1.jsx)("button", { disabled: !rows.length, onClick: () => apply(rows.map((c) => c.path)), children: t(staged ? 'ws.allUnstage' : 'ws.allStage') })] }), rows.map((c) => ((0, jsx_runtime_1.jsxs)("div", { className: "ws-line", children: [(0, jsx_runtime_1.jsxs)("button", { className: "ws-path", "aria-pressed": selected?.path === c.path && selected.staged === staged, title: c.path, onClick: () => setSelected({ action: 'patch', path: c.path, staged }), children: [staged ? c.index : c.work, "\u3000", c.path] }), (0, jsx_runtime_1.jsx)("button", { onClick: () => apply([c.path]), children: t(staged ? 'ws.unstage' : 'ws.stage') })] }, c.path)))] }));
      };
      return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("div", { children: [branch || 'HEAD', " \u00B7 ", head.slice(0, 8)] }), conflicts.length > 0 && ((0, jsx_runtime_1.jsxs)("div", { role: "alert", children: [t('ws.conflict'), " \u00B7 ", conflicts.map((c) => c.path).join(', ')] })), (0, jsx_runtime_1.jsxs)("div", { className: "ws-files", children: [group(false), group(true)] }), selected && (data ? (0, jsx_runtime_1.jsx)(Patch, { text: data.patch }) : (error ?? '…')), !!status.undos.length && ((0, jsx_runtime_1.jsxs)("details", { children: [(0, jsx_runtime_1.jsxs)("summary", { children: [t('ws.undo'), " (", status.undos.length, ")"] }), status.undos.map((item) => ((0, jsx_runtime_1.jsxs)("div", { className: "ws-line", children: [item.path, (0, jsx_runtime_1.jsxs)("button", { onClick: () => open({ action: 'undo', ...item }), children: [t('ws.undo'), "\u2026"] })] }, item.token)))] })), (0, jsx_runtime_1.jsx)("textarea", { rows: 3, maxLength: 8192, value: message, placeholder: t('ws.message'), onChange: (e) => setMessage(e.target.value) }), (0, jsx_runtime_1.jsxs)("div", { className: "ws-line", children: [(0, jsx_runtime_1.jsxs)("label", { children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", disabled: !head, checked: amend, onChange: (e) => {
                                      if (e.target.checked) {
                                          setDraft(message);
                                          setMessage(message || status.message);
                                      }
                                      else if (message === status.message)
                                          setMessage(draft);
                                      setAmend(e.target.checked);
                                  } }), t('ws.amend')] }), (0, jsx_runtime_1.jsx)("button", { className: "ws-primary", disabled: !!conflicts.length || !message.trim() || (!amend && !changes.some((c) => c.index !== ' ')), onClick: () => write({ action: 'commit', message, amend, token }), children: amend ? 'Amend' : t('ws.commit') })] })] }));
  }
  function WorkspaceDialog({ panel, close }) {
      const { t, run, refresh, open, busy } = (0, react_1.useContext)(exports.Actions);
      const ref = (0, react_1.useRef)(null);
      (0, react_1.useEffect)(() => {
          const dialog = ref.current;
          dialog.showModal();
          return () => dialog.close();
      }, []);
      const [revision, reload] = (0, react_1.useState)(0);
      const [pending, set] = (0, react_1.useState)(false);
      const [failure, fail] = (0, react_1.useState)('');
      const [force, setForce] = (0, react_1.useState)(false);
      const query = panel.action === 'status' || panel.action === 'inspect' || panel.action === 'preview' ? panel : undefined;
      const { data, error } = useRead(query?.action ?? 'done', query, revision);
      const [last, setLast] = (0, react_1.useState)();
      (0, react_1.useEffect)(() => {
          if (data?.action === 'status')
              setLast(data);
      }, [data]);
      const status = data?.action === 'status' ? data : last;
      const write = (q) => {
          set(true);
          fail('');
          void run(q)
              .then((result) => {
              refresh();
              if (result.action === 'restored' && q.action === 'restore')
                  open({ action: 'undo', path: q.path, token: result.token });
              else if (q.action === 'stage')
                  reload((v) => v + 1);
              else
                  close();
          })
              .catch((e) => {
              fail(String(e));
          })
              .finally(() => set(false));
      };
      const title = t({
          pr: 'ws.pr',
          blame: 'ws.blame',
          preview: 'ws.restore',
          undo: 'ws.restored',
          inspect: 'ws.delete',
          status: 'ws.commit',
      }[panel.action]);
      return ((0, jsx_runtime_1.jsxs)("dialog", { "data-workspace": panel.action, className: styles_ts_1.css.dialog, ref: ref, "aria-label": title, onCancel: (e) => {
              e.preventDefault();
              if (!pending)
                  close();
          }, children: [(0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogTitle + ' ws-line', children: [(0, jsx_runtime_1.jsxs)("strong", { children: [title, " ", 'path' in panel ? panel.path : 'branch' in panel ? panel.branch : '', ' ', 'hash' in panel ? ' · ' + panel.hash.slice(0, 8) : ''] }), (0, jsx_runtime_1.jsx)("button", { disabled: pending, onClick: close, children: t('common.close') })] }), (0, jsx_runtime_1.jsxs)("fieldset", { className: styles_ts_1.css.dialogBody, disabled: pending || busy || (!!query && !data), children: [panel.action === 'blame' && (0, jsx_runtime_1.jsx)(Trace, { panel: panel }), panel.action === 'pr' && (0, jsx_runtime_1.jsx)(Pull, { branch: panel.branch }), panel.action === 'status' && status && ((0, jsx_runtime_1.jsx)(Stage, { status: status, write: write }, status.head + status.branch)), panel.action === 'undo' && (0, jsx_runtime_1.jsx)("button", { onClick: () => write(panel), children: t('ws.undo') }), data?.action === 'preview' && panel.action === 'preview' && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [t(data.exists ? 'ws.exists' : 'ws.missing'), data.patch ? (0, jsx_runtime_1.jsx)(Patch, { text: data.patch }) : t('ws.same'), (0, jsx_runtime_1.jsx)("button", { className: "ws-primary", onClick: () => write({ ...panel, action: 'restore', token: data.token }), children: t('ws.apply') })] })), data?.action === 'inspect' && panel.action === 'inspect' && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [data.count ? ((0, jsx_runtime_1.jsxs)("label", { children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: force, onChange: (e) => setForce(e.target.checked) }), data.count, " ", t('ws.force')] })) : (t('ws.merged')), (0, jsx_runtime_1.jsx)("button", { style: { color: '#d54545' }, disabled: !!data.count && !force, onClick: () => write({ ...panel, action: 'delete', token: data.token, force }), children: t('ws.delete') })] })), pending || (query && !data && !error) ? '…' : null] }), (error || failure) && ((0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.error, role: "alert", children: [error || failure, query && ((0, jsx_runtime_1.jsx)("button", { onClick: () => {
                              fail('');
                              setForce(false);
                              reload((v) => v + 1);
                          }, children: t('common.retry') }))] }))] }));
  }

  }),
  (function (module, exports, require) {
  "use strict";
  /**
   * Client-only display settings keyed by the canonical Git working-tree path.
   */
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.DEFAULT_BRANCH_PREFERENCES = exports.DEFAULT_DISPLAY_SETTINGS = exports.COLUMN_LIMITS = void 0;
  exports.clampColumnWidth = clampColumnWidth;
  exports.loadDisplaySettings = loadDisplaySettings;
  exports.saveDisplaySettings = saveDisplaySettings;
  exports.validBranchPreset = validBranchPreset;
  exports.loadBranchPreferences = loadBranchPreferences;
  exports.saveBranchPreferences = saveBranchPreferences;
  exports.fileReviewStorageKey = fileReviewStorageKey;
  exports.withFileReviewWrite = withFileReviewWrite;
  exports.fileChangeReviewKey = fileChangeReviewKey;
  exports.loadFileReview = loadFileReview;
  exports.startFileReview = startFileReview;
  exports.toggleFileReview = toggleFileReview;
  exports.clearFileReview = clearFileReview;
  const domain_ts_1 = require(1);
  /** Width bounds apply equally to persisted settings, pointer and keyboard input. */
  exports.COLUMN_LIMITS = {
      description: [180, 1200], date: [80, 360], author: [80, 480], hash: [76, 200],
  };
  function clampColumnWidth(column, width) {
      const [min, max] = exports.COLUMN_LIMITS[column];
      return Math.round(Math.min(max, Math.max(min, width)));
  }
  exports.DEFAULT_DISPLAY_SETTINGS = {
      showDate: true,
      showAuthor: true,
      showHash: true,
      dateFormat: 'short',
      graphStyle: 'full',
      palette: 'classic',
      columnWidths: { description: 360, date: 112, author: 140, hash: 88 },
      fitDescription: true,
      combineReferences: true,
      dateSource: 'author',
      richText: true,
      onlineAvatarsEnabled: false,
      avatarSource: 'auto',
      historyInitial: 100,
      historyIncrement: 100,
      historyAuto: false,
      historyReflog: false,
      showTags: true,
      showBranches: true,
      showStashes: true,
      dimNonHeadAncestors: false,
      menuCopyHash: true,
      menuCopySubject: true,
      menuCompare: true,
      menuCompareWorktree: true,
      hiddenRemotes: [],
      menuHide: true,
  };
  const STORAGE_PREFIX = 'dsh-git-graph:s:';
  function storageKey(path) {
      return `${STORAGE_PREFIX}${path}`;
  }
  function isPartial(value) {
      return typeof value === 'object' && value !== null;
  }
  /** Load settings for a repository path, falling back to defaults on error. */
  function loadDisplaySettings(path) {
      if (typeof window === 'undefined')
          return exports.DEFAULT_DISPLAY_SETTINGS;
      try {
          const raw = window.localStorage.getItem(storageKey(path));
          if (raw === null)
              return exports.DEFAULT_DISPLAY_SETTINGS;
          const parsed = JSON.parse(raw);
          if (!isPartial(parsed))
              return exports.DEFAULT_DISPLAY_SETTINGS;
          const bool = (value, fallback) => typeof value === 'boolean' ? value : fallback;
          const dateFormat = parsed.dateFormat === 'short' || parsed.dateFormat === 'full' || parsed.dateFormat === 'local'
              ? parsed.dateFormat
              : exports.DEFAULT_DISPLAY_SETTINGS.dateFormat;
          const graphStyle = parsed.graphStyle === 'compact' || parsed.graphStyle === 'full'
              ? parsed.graphStyle
              : exports.DEFAULT_DISPLAY_SETTINGS.graphStyle;
          const widths = parsed.columnWidths;
          const width = (column) => {
              const value = typeof widths === 'object' && widths !== null && column in widths ? Reflect.get(widths, column) : undefined;
              return typeof value === 'number' && Number.isFinite(value)
                  ? clampColumnWidth(column, value) : exports.DEFAULT_DISPLAY_SETTINGS.columnWidths[column];
          };
          const bounded = (value, fallback, min, max) => typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max ? value : fallback;
          return {
              showDate: bool(parsed.showDate, exports.DEFAULT_DISPLAY_SETTINGS.showDate),
              showAuthor: bool(parsed.showAuthor, exports.DEFAULT_DISPLAY_SETTINGS.showAuthor),
              showHash: bool(parsed.showHash, exports.DEFAULT_DISPLAY_SETTINGS.showHash),
              dateFormat,
              graphStyle,
              palette: parsed.palette === 'accessible' ? 'accessible' : 'classic',
              columnWidths: { description: width('description'), date: width('date'), author: width('author'), hash: width('hash') },
              fitDescription: bool(parsed.fitDescription, exports.DEFAULT_DISPLAY_SETTINGS.fitDescription),
              combineReferences: bool(parsed.combineReferences, exports.DEFAULT_DISPLAY_SETTINGS.combineReferences),
              dateSource: parsed.dateSource === 'committer' ? 'committer' : 'author',
              richText: bool(parsed.richText, exports.DEFAULT_DISPLAY_SETTINGS.richText),
              onlineAvatarsEnabled: bool(parsed.onlineAvatarsEnabled, exports.DEFAULT_DISPLAY_SETTINGS.onlineAvatarsEnabled),
              avatarSource: parsed.avatarSource === 'gravatar' ? 'gravatar' : 'auto',
              historyInitial: bounded(parsed.historyInitial, exports.DEFAULT_DISPLAY_SETTINGS.historyInitial, 1, domain_ts_1.MAX_COMMITS),
              historyIncrement: bounded(parsed.historyIncrement, exports.DEFAULT_DISPLAY_SETTINGS.historyIncrement, 1, 500),
              historyAuto: bool(parsed.historyAuto, exports.DEFAULT_DISPLAY_SETTINGS.historyAuto),
              historyReflog: bool(parsed.historyReflog, exports.DEFAULT_DISPLAY_SETTINGS.historyReflog),
              showTags: bool(parsed.showTags, exports.DEFAULT_DISPLAY_SETTINGS.showTags),
              showBranches: bool(parsed.showBranches, exports.DEFAULT_DISPLAY_SETTINGS.showBranches),
              showStashes: bool(parsed.showStashes, exports.DEFAULT_DISPLAY_SETTINGS.showStashes),
              dimNonHeadAncestors: bool(parsed.dimNonHeadAncestors, exports.DEFAULT_DISPLAY_SETTINGS.dimNonHeadAncestors),
              menuCopyHash: bool(parsed.menuCopyHash, exports.DEFAULT_DISPLAY_SETTINGS.menuCopyHash),
              menuCopySubject: bool(parsed.menuCopySubject, exports.DEFAULT_DISPLAY_SETTINGS.menuCopySubject),
              menuCompare: bool(parsed.menuCompare, exports.DEFAULT_DISPLAY_SETTINGS.menuCompare),
              menuCompareWorktree: bool(parsed.menuCompareWorktree, exports.DEFAULT_DISPLAY_SETTINGS.menuCompareWorktree),
              hiddenRemotes: Array.isArray(parsed.hiddenRemotes) && parsed.hiddenRemotes.length > 0
                  ? parsed.hiddenRemotes.filter((name) => typeof name === 'string') : exports.DEFAULT_DISPLAY_SETTINGS.hiddenRemotes,
              menuHide: bool(parsed.menuHide, exports.DEFAULT_DISPLAY_SETTINGS.menuHide),
          };
      }
      catch {
          return exports.DEFAULT_DISPLAY_SETTINGS;
      }
  }
  /** Persist settings for a repository path. Never throws. */
  function saveDisplaySettings(path, settings) {
      if (typeof window === 'undefined')
          return;
      try {
          window.localStorage.setItem(storageKey(path), JSON.stringify(settings));
      }
      catch {
          // Storage quota or privacy mode; display settings are best-effort.
      }
  }
  exports.DEFAULT_BRANCH_PREFERENCES = {
      selectedRefs: [],
      startup: 'all',
      refFilter: 'all',
      sort: 'date',
      includeAll: true,
      firstParent: false,
      branchGlob: '',
      presets: [],
  };
  const PREFERENCES_PREFIX = 'dsh-git-graph:p:';
  const MAX_PRESET_NAME = 60;
  const MAX_GLOB_TEXT = 500;
  function preferencesKey(path) {
      return `${PREFERENCES_PREFIX}${path}`;
  }
  function validRef(ref) {
      return (0, domain_ts_1.localBranchNameFromRef)(ref) !== null || (0, domain_ts_1.remoteTrackingNameFromRef)(ref) !== null;
  }
  function refList(value) {
      if (!Array.isArray(value))
          return [];
      const result = [];
      for (const entry of value) {
          if (typeof entry !== 'string' || entry.length > 512 || !validRef(entry) || result.includes(entry))
              continue;
          result.push(entry);
          if (result.length >= domain_ts_1.MAX_BRANCH_FILTER)
              break;
      }
      return result;
  }
  function validBranchPreset(name, glob) {
      return name.length > 0 && name.length <= MAX_PRESET_NAME && !/[\r\n\u0000]/u.test(name)
          && glob.length > 0 && glob.length <= MAX_GLOB_TEXT && !glob.includes('\u0000');
  }
  function presetList(value) {
      if (!Array.isArray(value))
          return [];
      const result = [];
      const names = new Set();
      for (const entry of value) {
          if (typeof entry !== 'object' || entry === null)
              continue;
          const raw = entry;
          if (typeof raw.name !== 'string' || typeof raw.glob !== 'string')
              continue;
          const name = raw.name.trim();
          const glob = raw.glob.trim();
          if (!validBranchPreset(name, glob))
              continue;
          if (names.has(name))
              continue;
          names.add(name);
          result.push({ name, glob });
      }
      return result;
  }
  /** Load branch preferences for one repository; malformed fields fall back. */
  function loadBranchPreferences(path) {
      if (typeof window === 'undefined')
          return exports.DEFAULT_BRANCH_PREFERENCES;
      try {
          const raw = window.localStorage.getItem(preferencesKey(path));
          if (raw === null)
              return exports.DEFAULT_BRANCH_PREFERENCES;
          const parsed = JSON.parse(raw);
          if (typeof parsed !== 'object' || parsed === null)
              return exports.DEFAULT_BRANCH_PREFERENCES;
          const value = parsed;
          const startup = value.startup === 'current' || value.startup === 'selected' ? value.startup : 'all';
          const refFilter = value.refFilter === 'head' || value.refFilter === 'remote' || value.refFilter === 'tag'
              ? value.refFilter : 'all';
          const sort = value.sort === 'author-date' || value.sort === 'topological' ? value.sort : 'date';
          const branchGlob = typeof value.branchGlob === 'string' && value.branchGlob.length <= MAX_GLOB_TEXT
              && !value.branchGlob.includes('\u0000') ? value.branchGlob.trim() : '';
          return {
              selectedRefs: refList(value.selectedRefs),
              startup,
              refFilter,
              sort,
              includeAll: typeof value.includeAll === 'boolean' ? value.includeAll : true,
              firstParent: typeof value.firstParent === 'boolean' ? value.firstParent : false,
              branchGlob,
              presets: presetList(value.presets),
          };
      }
      catch {
          return exports.DEFAULT_BRANCH_PREFERENCES;
      }
  }
  /** Persist branch preferences; a failed storage stays non-fatal. */
  function saveBranchPreferences(path, preferences) {
      if (typeof window === 'undefined')
          return;
      try {
          window.localStorage.setItem(preferencesKey(path), JSON.stringify(preferences));
      }
      catch {
          // Branch filters are best-effort, like display settings.
      }
  }
  const REVIEW_PREFIX = 'dsh-git-graph:r:';
  const MAX_REVIEW_PART = 4096;
  const MAX_REVIEW_KEY = MAX_REVIEW_PART * 4;
  const MAX_REVIEW_FILES = 100_000;
  /** Exported so same-origin pages can ignore storage events for other repos. */
  function fileReviewStorageKey(path) {
      return `${REVIEW_PREFIX}${path}`;
  }
  let reviewWriteDatabase;
  /** Serialize synchronous localStorage edits across pages of the same origin, including HTTP hosts. */
  async function withFileReviewWrite(write) {
      reviewWriteDatabase ??= new Promise((resolve, reject) => {
          const request = indexedDB.open('dsh-git-graph-file-review', 1);
          request.onupgradeneeded = () => { request.result.createObjectStore('writes'); };
          request.onerror = () => reject(request.error);
          request.onsuccess = () => {
              request.result.onversionchange = () => { request.result.close(); reviewWriteDatabase = undefined; };
              resolve(request.result);
          };
      }).catch((error) => { reviewWriteDatabase = undefined; throw error; });
      const database = await reviewWriteDatabase;
      // Two readwrite transactions on the same store cannot run simultaneously.
      return new Promise((resolve, reject) => {
          const transaction = database.transaction('writes', 'readwrite');
          transaction.oncomplete = () => resolve();
          transaction.onabort = () => reject(transaction.error);
          transaction.objectStore('writes').get(0).onsuccess = () => {
              try {
                  write();
              }
              catch (error) {
                  reject(error);
                  transaction.abort();
              }
          };
      });
  }
  function validReviewPart(value) {
      return typeof value === 'string' && value.length <= MAX_REVIEW_PART && !value.includes('\u0000');
  }
  function isReviewView(value) {
      return value === 'commit' || value === 'comparison';
  }
  function isChangeType(value) {
      return value === 'A' || value === 'M' || value === 'D' || value === 'R' || value === 'T' || value === 'U';
  }
  /**
   * File identity is the change kind and both path sides. Hash-only or new-path
   * keys would merge a rename with an add and same-named files across folders.
   */
  function fileChangeReviewKey(change) {
      return JSON.stringify([change.type, change.oldPath, change.newPath]);
  }
  function parseFileReviewKey(value) {
      if (typeof value !== 'string' || value.length > MAX_REVIEW_KEY)
          return undefined;
      let parsed;
      try {
          parsed = JSON.parse(value);
      }
      catch {
          return undefined;
      }
      if (!Array.isArray(parsed) || parsed.length !== 3)
          return undefined;
      const [type, oldPath, newPath] = parsed;
      if (!isChangeType(type) || !validReviewPart(oldPath) || !validReviewPart(newPath)
          || oldPath.length === 0 || newPath.length === 0)
          return undefined;
      return value;
  }
  function sameReviewScope(review, scope) {
      return review.view === scope.view && review.base === scope.base && review.target === scope.target;
  }
  function validScope(scope) {
      return validReviewPart(scope.repository) && scope.repository.length > 0
          && isReviewView(scope.view) && validReviewPart(scope.base) && validReviewPart(scope.target);
  }
  function parseStoredReviews(raw) {
      let parsed;
      try {
          parsed = JSON.parse(raw);
      }
      catch {
          return [];
      }
      if (typeof parsed !== 'object' || parsed === null)
          return [];
      const version = Reflect.get(parsed, 'version');
      const rows = Reflect.get(parsed, 'reviews');
      if (version !== 1 || !Array.isArray(rows))
          return [];
      const reviews = [];
      const scopes = new Set();
      for (const row of rows) {
          if (typeof row !== 'object' || row === null)
              continue;
          const view = Reflect.get(row, 'view');
          const base = Reflect.get(row, 'base');
          const target = Reflect.get(row, 'target');
          const entries = Reflect.get(row, 'files');
          if (!isReviewView(view) || !validReviewPart(base) || !validReviewPart(target) || !Array.isArray(entries))
              continue;
          const identity = JSON.stringify([view, base, target]);
          if (scopes.has(identity))
              continue;
          const files = [];
          const seen = new Set();
          for (const entry of entries) {
              const key = parseFileReviewKey(entry);
              if (key === undefined || seen.has(key))
                  continue;
              seen.add(key);
              files.push(key);
              if (files.length >= MAX_REVIEW_FILES)
                  break;
          }
          scopes.add(identity);
          reviews.push({ view, base, target, files });
      }
      return reviews;
  }
  function readStoredReviews(path) {
      try {
          const raw = window.localStorage.getItem(fileReviewStorageKey(path));
          return raw === null ? [] : parseStoredReviews(raw);
      }
      catch {
          return undefined;
      }
  }
  /** Restore one review. Missing and malformed data both fall back to inactive. */
  function loadFileReview(scope) {
      if (typeof window === 'undefined')
          return { kind: 'inactive' };
      if (!validScope(scope))
          return { kind: 'inactive' };
      const reviews = readStoredReviews(scope.repository);
      if (reviews === undefined)
          return { kind: 'unavailable' };
      const review = reviews.find(candidate => sameReviewScope(candidate, scope));
      return review === undefined ? { kind: 'inactive' } : { kind: 'active', files: review.files };
  }
  function writeStoredReview(scope, files) {
      if (typeof window === 'undefined' || !validScope(scope))
          return false;
      const reviews = readStoredReviews(scope.repository);
      if (reviews === undefined)
          return false;
      const next = reviews.filter(review => !sameReviewScope(review, scope));
      if (files !== undefined) {
          const checked = [];
          const seen = new Set();
          for (const entry of files) {
              const key = parseFileReviewKey(entry);
              if (key === undefined || seen.has(key))
                  continue;
              seen.add(key);
              checked.push(key);
              if (checked.length >= MAX_REVIEW_FILES)
                  break;
          }
          next.push({ view: scope.view, base: scope.base, target: scope.target, files: checked });
      }
      try {
          window.localStorage.setItem(fileReviewStorageKey(scope.repository), JSON.stringify({ version: 1, reviews: next }));
          return true;
      }
      catch {
          return false;
      }
  }
  /**
   * Start one review. If another page already started this exact scope, retain
   * its latest checked set instead of replacing it with this page's stale view.
   */
  function startFileReview(scope) {
      if (typeof window === 'undefined' || !validScope(scope))
          return { kind: 'unavailable' };
      const reviews = readStoredReviews(scope.repository);
      if (reviews === undefined)
          return { kind: 'unavailable' };
      const existing = reviews.find(review => sameReviewScope(review, scope));
      if (existing !== undefined)
          return { kind: 'active', files: existing.files, saved: true };
      const saved = writeStoredReview(scope, []);
      return { kind: 'active', files: [], saved };
  }
  /**
   * Apply one file checkbox against the latest stored record. This is a merge,
   * not a whole-set save: two stale views can each check a different file without
   * erasing the other page's progress. A removed record stays removed.
   */
  function toggleFileReview(scope, file, checked) {
      if (typeof window === 'undefined' || !validScope(scope))
          return { kind: 'unavailable' };
      const key = parseFileReviewKey(file);
      if (key === undefined)
          return { kind: 'unavailable' };
      const reviews = readStoredReviews(scope.repository);
      if (reviews === undefined)
          return { kind: 'unavailable' };
      const existing = reviews.find(review => sameReviewScope(review, scope));
      if (existing === undefined)
          return { kind: 'inactive' };
      const files = new Set(existing.files);
      // The checkbox's target state, not the stored value, decides the write.
      // Two stale pages both checking one file therefore stay checked.
      if (checked) {
          if (files.has(key))
              return { kind: 'active', files: existing.files, saved: true };
          files.add(key);
      }
      else {
          if (!files.has(key))
              return { kind: 'active', files: existing.files, saved: true };
          files.delete(key);
      }
      const next = [...files];
      const saved = writeStoredReview(scope, next);
      return { kind: 'active', files: next, saved };
  }
  /** Remove only the exact review scope; every other saved review survives. */
  function clearFileReview(scope) {
      return writeStoredReview(scope, undefined);
  }

  }),
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.FetchIcon = FetchIcon;
  exports.useGraphDialog = useGraphDialog;
  exports.useRemoteSettings = useRemoteSettings;
  exports.RemoteFeedback = RemoteFeedback;
  exports.RemoteDialog = RemoteDialog;
  exports.RemoteSettings = RemoteSettings;
  const jsx_runtime_1 = require("react/jsx-runtime");
  const react_1 = require("react");
  const domain_ts_1 = require(1);
  const styles_ts_1 = require(5);
  // Reference icon geometry and Octicons attribution are recorded in LICENSE.
  const icons = {
      download: { viewBox: '0 -0.5 16 16.5', path: 'M9 12h2l-3 3-3-3h2V7h2v5zm3-8c0-.44-.91-3-4.5-3C5.08 1 3 2.92 3 5 1.02 5 0 6.52 0 8c0 1.53 1 3 3 3h3V9.7H3C1.38 9.7 1.3 8.28 1.3 8c0-.17.05-1.7 1.7-1.7h1.3V5c0-1.39 1.56-2.7 3.2-2.7 2.55 0 3.13 1.55 3.2 1.8v1.2H12c.81 0 2.7.22 2.7 2.2 0 2.09-2.25 2.2-2.7 2.2h-2V11h2c2.08 0 4-1.16 4-3.5C16 5.06 14.08 4 12 4z' },
      eyeOpen: { viewBox: '0 0 16 16', path: 'M8.06 2C3 2 0 8 0 8s3 6 8.06 6C13 14 16 8 16 8s-3-6-7.94-6zM8 12c-2.2 0-4-1.78-4-4 0-2.2 1.8-4 4-4 2.22 0 4 1.8 4 4 0 2.22-1.78 4-4 4zm2-4c0 1.11-.89 2-2 2-1.11 0-2-.89-2-2 0-1.11.89-2 2-2 1.11 0 2 .89 2 2z' },
      eyeClosed: { viewBox: '0 -1 16 16', path: 'M14.822.854a.5.5 0 1 0-.707-.708l-2.11 2.11C10.89 1.483 9.565.926 8.06.926c-5.06 0-8.06 6-8.06 6s1.162 2.323 3.258 4.078l-2.064 2.065a.5.5 0 1 0 .707.707L14.822.854zM4.86 9.403L6.292 7.97A1.999 1.999 0 0 1 6 6.925c0-1.11.89-2 2-2 .384 0 .741.106 1.045.292l1.433-1.433A3.98 3.98 0 0 0 8 2.925c-2.2 0-4 1.8-4 4 0 .938.321 1.798.859 2.478zm7.005-3.514l1.993-1.992A14.873 14.873 0 0 1 16 6.925s-3 6-7.94 6a6.609 6.609 0 0 1-2.661-.57l1.565-1.566c.33.089.678.136 1.036.136 2.22 0 4-1.78 4-4 0-.358-.047-.705-.136-1.036zM9.338 8.415l.152-.151a1.996 1.996 0 0 1-.152.151z' },
      plus: { viewBox: '0 0 14 14', path: 'M6,2V6H2v2h4v4H8V8h4V6H8V2Z' },
      info: { viewBox: '0 0 14 16', path: 'M6.3 5.69a.942.942 0 0 1-.28-.7c0-.28.09-.52.28-.7.19-.18.42-.28.7-.28.28 0 .52.09.7.28.18.19.28.42.28.7 0 .28-.09.52-.28.7a1 1 0 0 1-.7.3c-.28 0-.52-.11-.7-.3zM8 7.99c-.02-.25-.11-.48-.31-.69-.2-.19-.42-.3-.69-.31H6c-.27.02-.48.13-.69.31-.2.2-.3.44-.31.69h1v3c.02.27.11.5.31.69.2.2.42.31.69.31h1c.27 0 .48-.11.69-.31.2-.19.3-.42.31-.69H8V7.98v.01zM7 2.3c-3.14 0-5.7 2.54-5.7 5.68 0 3.14 2.56 5.7 5.7 5.7s5.7-2.55 5.7-5.7c0-3.15-2.56-5.69-5.7-5.69v.01zM7 .98c3.86 0 7 3.14 7 7s-3.14 7-7 7-7-3.12-7-7 3.14-7 7-7z' },
      loading: { viewBox: '0 0 12 16', path: 'M10.24 7.4a4.15 4.15 0 0 1-1.2 3.6 4.346 4.346 0 0 1-5.41.54L4.8 10.4.5 9.8l.6 4.2 1.31-1.26c2.36 1.74 5.7 1.57 7.84-.54a5.876 5.876 0 0 0 1.74-4.46l-1.75-.34zM2.96 5a4.346 4.346 0 0 1 5.41-.54L7.2 5.6l4.3.6-.6-4.2-1.31 1.26c-2.36-1.74-5.7-1.57-7.85.54C.5 5.03-.06 6.65.01 8.26l1.75.35A4.17 4.17 0 0 1 2.96 5z' },
      alert: { viewBox: '0 0 16 16', path: 'M8.893 1.5c-.183-.31-.52-.5-.887-.5s-.703.19-.886.5L.138 13.499a.98.98 0 0 0 0 1.001c.193.31.53.501.886.501h13.964c.367 0 .704-.19.877-.5a1.03 1.03 0 0 0 .01-1.002L8.893 1.5zm.133 11.497H6.987v-2.003h2.039v2.003zm0-3.004H6.987V5.987h2.039v4.006z' },
  };
  function glyph(icon) {
      return (0, jsx_runtime_1.jsx)("svg", { viewBox: icon.viewBox, width: "16", height: "16", fill: "currentColor", "aria-hidden": "true", children: (0, jsx_runtime_1.jsx)("path", { fillRule: "evenodd", d: icon.path }) });
  }
  function FetchIcon() { return glyph(icons.download); }
  // DSH embeds the graph in a resizable pane. Center native top-layer dialogs on that pane.
  function useGraphDialog() {
      const modal = (0, react_1.useRef)(null);
      (0, react_1.useLayoutEffect)(() => {
          const dialog = modal.current;
          const graph = dialog?.closest('[data-git-graph]');
          if (!dialog || !graph)
              return;
          const position = () => {
              const rect = graph.getBoundingClientRect();
              dialog.style.left = (rect.left + rect.width / 2) + 'px';
              dialog.style.top = (rect.top + rect.height / 2) + 'px';
              dialog.style.maxWidth = Math.max(1, rect.width - 20) + 'px';
              dialog.style.maxHeight = Math.max(1, rect.height - 20) + 'px';
          };
          position();
          dialog.showModal();
          const observer = new ResizeObserver(position);
          observer.observe(graph);
          window.addEventListener('resize', position);
          window.addEventListener('scroll', position, true);
          return () => {
              observer.disconnect();
              window.removeEventListener('resize', position);
              window.removeEventListener('scroll', position, true);
              dialog.close();
          };
      }, []);
      return modal;
  }
  function useRemoteSettings(reader, ready, revision, refresh, settingsOpen, setPullRefreshFailed) {
      const [settings, setSettings] = (0, react_1.useState)();
      const [mergeResult, setMergeResult] = (0, react_1.useState)();
      const [pullResult, setPullResult] = (0, react_1.useState)();
      const [error, setError] = (0, react_1.useState)();
      const [dismissed, setDismissed] = (0, react_1.useState)(false);
      const [operation, setOperation] = (0, react_1.useState)();
      const writer = (0, react_1.useRef)();
      (0, react_1.useEffect)(() => () => writer.current?.abort(), []);
      (0, react_1.useEffect)(() => {
          if (!reader || !ready)
              return;
          const controller = new AbortController();
          void reader({ action: 'list' }, controller.signal).then(result => {
              if (controller.signal.aborted)
                  return;
              if (result.ok)
                  setSettings(result.value);
              else
                  setError({ message: result.error.message });
          }).catch((cause) => { if (!controller.signal.aborted)
              setError({ message: String(cause) }); });
          return () => controller.abort();
      }, [reader, ready, revision, settingsOpen]);
      const run = (0, react_1.useCallback)(async (action) => {
          if (!reader || writer.current)
              return;
          const controller = new AbortController();
          writer.current = controller;
          setDismissed(false);
          setPullResult(undefined);
          setMergeResult(undefined);
          setOperation(typeof action === 'string' ? action : action.action);
          setError(undefined);
          const branchAction = typeof action !== 'string' && (action.action === 'branchFromStash' || action.action === 'popStash' || action.action === 'dropStash' || action.action === 'applyStash' || action.action === 'pushStash' || action.action === 'cherryPick' || action.action === 'revert' || action.action === 'recoverReplay' || action.action === 'merge' || action.action === 'continueMerge' || action.action === 'abortMerge' || action.action === 'fetchBranch' || action.action === 'pushBranch' || action.action === 'pullBranch') ? action.action : undefined;
          let completed;
          let failure;
          try {
              if (action === 'fetchAll') {
                  const config = await reader({ action: 'list' }, controller.signal);
                  if (!config.ok)
                      throw new Error(config.error.message);
                  action = { action: 'fetch', name: null, prune: config.value.fetchAndPrune, pruneTags: config.value.fetchAndPrune && config.value.fetchAndPruneTags };
              }
              const result = await reader(action, controller.signal);
              if (!result.ok)
                  throw new Error(result.error.message);
              completed = result.value;
          }
          catch (cause) {
              failure = cause instanceof Error ? cause.message : String(cause);
          }
          finally {
              if (!controller.signal.aborted) {
                  // Pull moves visible branch labels. Publish its outcome only once those labels are current.
                  const refreshed = refresh();
                  if (branchAction && branchAction !== 'fetchBranch' && branchAction !== 'pushBranch') {
                      const applied = await refreshed;
                      if (completed && branchAction === 'pullBranch' && !controller.signal.aborted)
                          setPullRefreshFailed(!applied);
                  }
                  if (!controller.signal.aborted) {
                      if (completed) {
                          setSettings(completed);
                          setPullResult(completed.pullResult);
                          setMergeResult(completed.mergeResult);
                      }
                      if (failure !== undefined) {
                          setDismissed(false);
                          setError({ message: failure, branchAction });
                      }
                      setOperation(undefined);
                  }
              }
              writer.current = undefined;
          }
          return completed !== undefined && !controller.signal.aborted;
      }, [reader, refresh, setPullRefreshFailed]);
      return { settings, mergeResult, clearMergeResult: () => setMergeResult(undefined), pullResult, clearPullResult: () => setPullResult(undefined), pending: operation !== undefined, operation, error, run, dismissed, dismiss: () => { setDismissed(true); setError(undefined); } };
  }
  function RemoteFeedback({ controls, t }) {
      const modal = useGraphDialog();
      const status = controls.operation && controls.operation !== 'list' ? t(`remote.running.${controls.operation}`) : '';
      return (0, jsx_runtime_1.jsxs)("dialog", { ref: modal, className: styles_ts_1.css.dialog, "data-remote-feedback": true, "aria-label": t('remote.configuration'), onCancel: event => { event.preventDefault(); controls.dismiss(); }, onKeyDown: event => {
              event.stopPropagation();
              if (event.key === 'Enter')
                  event.preventDefault();
          }, children: [controls.error
                  ? (0, jsx_runtime_1.jsxs)("div", { role: "alert", "data-remote-error": true, children: [(0, jsx_runtime_1.jsxs)("strong", { children: [glyph(icons.alert), " ", t(controls.error.branchAction ? `remote.${controls.error.branchAction}Error` : 'remote.error')] }), (0, jsx_runtime_1.jsx)("p", { children: controls.error.message })] })
                  : (0, jsx_runtime_1.jsxs)("div", { role: "status", children: [glyph(icons.loading), " ", status] }), (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.dialogActions, children: (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: controls.dismiss, children: t('remote.dismiss') }) })] });
  }
  function RemoteDialog({ form, settings, t, close, submit }) {
      const remote = 'remote' in form ? form.remote : undefined;
      const target = form.action === 'fetchBranch' || form.action === 'pullBranch' ? form.target : undefined;
      const [selectedRemotes, setSelectedRemotes] = (0, react_1.useState)(() => {
          if (form.action !== 'pushBranch')
              return [];
          const name = settings.pushDefaults.find(item => item.branch === form.branch)?.remote
              ?? settings.pushDefaults.find(item => item.branch === null)?.remote ?? settings.remotes[0]?.name;
          return name ? [name] : [];
      });
      const [setUpstream, changeUpstream] = (0, react_1.useState)(true);
      const [name, setName] = (0, react_1.useState)(remote?.name ?? '');
      const [url, setUrl] = (0, react_1.useState)(remote?.url ?? '');
      const [pushUrl, setPushUrl] = (0, react_1.useState)(remote?.pushUrl ?? '');
      const [fetch, setFetch] = (0, react_1.useState)(true);
      const [createNewCommit, setCreateNewCommit] = (0, react_1.useState)(form.action === 'merge' ? settings.merge.noFastForward : settings.pullNoFastForward);
      const [squash, setSquash] = (0, react_1.useState)(form.action === 'merge' ? settings.merge.squash : settings.pullSquash);
      const [noCommit, setNoCommit] = (0, react_1.useState)(settings.merge.noCommit);
      const [force, setForce] = (0, react_1.useState)(settings.forceFetch);
      const [prune, setPrune] = (0, react_1.useState)(settings.prune);
      const [tags, setTags] = (0, react_1.useState)(settings.pruneTags);
      const [reinstateIndex, setReinstateIndex] = (0, react_1.useState)(form.action === 'popStash' ? settings.stash.popIndex : settings.stash.applyIndex);
      const [includeUntracked, setIncludeUntracked] = (0, react_1.useState)(settings.stash.includeUntracked);
      const [recordOrigin, setRecordOrigin] = (0, react_1.useState)(settings.replay.recordOrigin);
      const [pickNoCommit, setPickNoCommit] = (0, react_1.useState)(settings.replay.noCommit);
      const [parentIndex, setParentIndex] = (0, react_1.useState)('parents' in form && form.parents.length > 1 ? 1 : 0);
      const modal = useGraphDialog();
      // Match the reference dialog's extra punctuation restrictions as well as Git's branch rules.
      const validBranchName = (0, domain_ts_1.localBranchRefFromName)(name) !== null && !/["<>]|\.$/u.test(name);
      const save = () => {
          const config = { name, url: url || null, pushUrl: pushUrl || null };
          switch (form.action) {
              case 'dropStash':
                  submit({ action: form.action, ...form.stash });
                  break;
              case 'branchFromStash':
                  if (!validBranchName)
                      return;
                  submit({ action: form.action, ...form.stash, branch: name });
                  break;
              case 'popStash':
              case 'applyStash':
                  submit({ action: form.action, ...form.stash, reinstateIndex });
                  break;
              case 'pushStash':
                  submit({ action: form.action, message: name, includeUntracked });
                  break;
              case 'add':
                  submit({ action: 'add', remote: config, fetch });
                  break;
              case 'edit':
                  submit({ action: 'edit', previous: form.remote, remote: config });
                  break;
              case 'cherryPick':
                  submit({ action: form.action, ...form.target, parentIndex, recordOrigin, noCommit: pickNoCommit });
                  break;
              case 'revert':
                  submit({ action: form.action, ...form.target, parentIndex });
                  break;
              case 'recoverReplay': {
                  const { currentBranch, expectedHead, commitHash, kind } = form.active;
                  submit({ action: form.action, step: form.step, currentBranch, expectedHead, commitHash, kind });
                  break;
              }
              case 'merge':
                  submit({ action: 'merge', ...form.target, createNewCommit, squash, noCommit });
                  break;
              case 'continueMerge':
              case 'abortMerge': {
                  const { currentBranch, expectedHead, mergeHead } = form.active;
                  submit({ action: form.action, currentBranch, expectedHead, mergeHead });
                  break;
              }
              case 'pullBranch':
                  submit({ action: 'pullBranch', ...form.target, createNewCommit, squash });
                  break;
              case 'pushBranch':
                  submit({ action: 'pushBranch', branch: form.branch, expectedLocalHash: form.hash,
                      remotes: settings.remotes.map(item => item.name).filter(name => selectedRemotes.includes(name)), setUpstream });
                  break;
              case 'fetchBranch':
                  submit({ action: 'fetchBranch', ...form.target, force });
                  break;
              case 'fetch':
                  submit({ action: 'fetch', name: form.remote.name, prune, pruneTags: prune && tags });
                  break;
              default: submit({ action: form.action, name: form.remote.name });
          }
          close();
      };
      const editing = form.action === 'edit' || form.action === 'add';
      const singlePush = form.action === 'pushBranch' && settings.remotes.length === 1;
      const source = form.action === 'merge' ? form.target.source : '';
      const kind = source.startsWith('refs/heads/') ? 'local' : source.startsWith('refs/remotes/') ? 'remote' : 'commit';
      const names = { kind: t(`remote.mergeKind.${kind}`), name: 'stash' in form ? form.stash.selector.slice(5) : 'parents' in form ? form.target.commitHash.slice(0, 8) : form.action === 'recoverReplay' ? form.active.commitHash.slice(0, 8) : form.action === 'merge' ? (kind === 'commit' ? source.slice(0, 8) : source.replace(/^refs\/(heads|remotes)\//u, '')) : target ? target.name + '/' + target.branch : singlePush ? settings.remotes[0].name : remote?.name ?? '',
          branch: 'active' in form ? form.active.currentBranch ?? 'HEAD' : form.action === 'pushBranch' ? form.branch : form.action === 'merge' || form.action === 'pullBranch' ? form.target.currentBranch ?? 'HEAD' : target?.branch ?? '' };
      const prompt = form.action === 'recoverReplay' ? `remote.confirm.${form.step}` : form.action === 'revert' && parentIndex > 0 ? 'remote.prompt.revertMerge' : singlePush ? 'remote.prompt.pushBranchSingle' : `remote.prompt.${form.action}`;
      const title = t(prompt, names);
      const template = t(prompt, { kind: names.kind, name: '{name}', branch: '{branch}' });
      return (0, jsx_runtime_1.jsx)("dialog", { ref: modal, className: styles_ts_1.css.dialog, "aria-label": title, "data-remote-dialog": form.action, onCancel: event => { event.preventDefault(); close(); }, onKeyDown: event => {
              event.stopPropagation();
              if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  close();
                  return;
              }
              if (event.target instanceof Element && event.target.closest('[data-push-remotes], select'))
                  return;
              if (event.key === 'Enter' && !event.nativeEvent.isComposing && event.nativeEvent.keyCode !== 229) {
                  event.preventDefault();
                  event.currentTarget.querySelector('form')?.requestSubmit();
              }
          }, children: (0, jsx_runtime_1.jsxs)("form", { className: styles_ts_1.css.dialogForm, onSubmit: event => { event.preventDefault(); save(); }, children: [(0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.dialogTitle, children: template.split(/(\{name\}|\{branch\})/u).map((part, index) => part === '{name}' || part === '{branch}' ? (0, jsx_runtime_1.jsx)("b", { children: (0, jsx_runtime_1.jsx)("i", { children: part === '{name}' ? names.name : names.branch }) }, index) : part) }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogBody, children: [form.action === 'branchFromStash' && (0, jsx_runtime_1.jsx)("input", { type: "text", "aria-label": t('stash.branchName'), autoFocus: true, value: name, onChange: e => setName(settings.stash.spaceSubstitution === null ? e.target.value
                                  : e.target.value.replace(/\s/gu, settings.stash.spaceSubstitution)) }), (form.action === 'applyStash' || form.action === 'popStash') && (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogCheck, children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: reinstateIndex, onChange: e => setReinstateIndex(e.target.checked) }), t('stash.reinstateIndex'), (0, jsx_runtime_1.jsx)("span", { className: "remote-info", title: t('stash.indexInfo'), children: glyph(icons.info) })] }), form.action === 'pushStash' && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogField, children: [t('stash.message'), (0, jsx_runtime_1.jsx)("input", { type: "text", autoFocus: true, value: name, placeholder: t('stash.optional'), onChange: e => setName(e.target.value) })] }), (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogCheck, children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: includeUntracked, onChange: e => setIncludeUntracked(e.target.checked) }), t('stash.includeUntracked'), (0, jsx_runtime_1.jsx)("span", { className: "remote-info", title: t('stash.includeInfo'), children: glyph(icons.info) })] })] }), 'parents' in form && form.parents.length > 1 && (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogField, children: [t('remote.parentHash'), (0, jsx_runtime_1.jsx)("select", { value: parentIndex, onChange: e => setParentIndex(Number(e.target.value)), children: form.parents.map((label, index) => (0, jsx_runtime_1.jsx)("option", { value: index + 1, children: label }, index)) }), form.action === 'cherryPick' && (0, jsx_runtime_1.jsx)("span", { className: "remote-info", title: t('remote.parentInfo'), children: glyph(icons.info) })] }), form.action === 'cherryPick' && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogCheck, children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: recordOrigin, onChange: e => setRecordOrigin(e.target.checked) }), t('remote.recordOrigin'), (0, jsx_runtime_1.jsx)("span", { className: "remote-info", title: t('remote.recordOriginInfo'), children: glyph(icons.info) })] }), (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogCheck, children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: pickNoCommit, onChange: e => setPickNoCommit(e.target.checked) }), t('remote.noCommit'), (0, jsx_runtime_1.jsx)("span", { className: "remote-info", title: t('remote.pickNoCommitInfo'), children: glyph(icons.info) })] })] }), editing && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogField, children: [t('remote.name'), (0, jsx_runtime_1.jsx)("input", { type: "text", autoFocus: true, value: name, onChange: e => setName(e.target.value) })] }), (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogField, children: ["Fetch URL", (0, jsx_runtime_1.jsx)("input", { type: "text", value: url, onChange: e => setUrl(e.target.value) })] }), (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogField, children: ["Push URL", (0, jsx_runtime_1.jsx)("input", { type: "text", value: pushUrl, placeholder: t('remote.fallback'), onChange: e => setPushUrl(e.target.value) })] })] }), form.action === 'add' && (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogField, children: [t('remote.immediate'), (0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: fetch, onChange: e => setFetch(e.target.checked) })] }), form.action === 'pushBranch' && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [!singlePush && (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogField, children: [(0, jsx_runtime_1.jsx)("span", { children: t('remote.pushTo') }), (0, jsx_runtime_1.jsxs)("details", { "data-push-remotes": true, children: [(0, jsx_runtime_1.jsx)("summary", { children: selectedRemotes.join(', ') || t('remote.chooseRemotes') }), settings.remotes.map(({ name }) => (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogCheck, children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: selectedRemotes.includes(name), onChange: e => { const checked = e.target.checked; setSelectedRemotes(prev => checked ? [...prev, name] : prev.filter(item => item !== name)); } }), name] }, name))] })] }), (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogField, children: [t('remote.setUpstream'), (0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: setUpstream, onChange: e => changeUpstream(e.target.checked) })] }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogField, children: [(0, jsx_runtime_1.jsx)("span", { children: t('remote.pushMode') }), (0, jsx_runtime_1.jsx)("span", { children: t('remote.normal') })] })] }), (form.action === 'pullBranch' || form.action === 'merge') && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogCheck, children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: createNewCommit, onChange: e => setCreateNewCommit(e.target.checked) }), t('remote.pullNoFastForward')] }), (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogCheck, children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: squash, onChange: e => setSquash(e.target.checked) }), t('remote.pullSquash'), (0, jsx_runtime_1.jsx)("span", { className: "remote-info", "aria-hidden": "true", title: form.action === 'merge' ? t('remote.mergeSquashInfo', { kind: names.kind }) : t('remote.pullSquashInfo'), children: glyph(icons.info) })] })] }), form.action === 'merge' && (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogCheck, children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: noCommit, onChange: e => setNoCommit(e.target.checked) }), t('remote.noCommit'), (0, jsx_runtime_1.jsx)("span", { className: "remote-info", "aria-hidden": "true", title: t('remote.noCommitInfo'), children: glyph(icons.info) })] }), form.action === 'fetchBranch' && (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogCheck, children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: force, onChange: e => setForce(e.target.checked) }), t('remote.forceFetch'), (0, jsx_runtime_1.jsx)("span", { className: "remote-info", "aria-hidden": "true", title: t('remote.forceFetchInfo'), children: glyph(icons.info) })] }), form.action === 'fetch' && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogCheck, children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: prune, onChange: e => setPrune(e.target.checked) }), "Prune", (0, jsx_runtime_1.jsx)("span", { className: "remote-info", "aria-hidden": "true", title: t('remote.pruneInfo'), children: glyph(icons.info) })] }), (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogCheck, children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", disabled: !prune, checked: prune && tags, onChange: e => setTags(e.target.checked) }), "Prune Tags", (0, jsx_runtime_1.jsx)("span", { className: "remote-info", "aria-hidden": "true", title: t('remote.tagsInfo'), children: glyph(icons.info) })] })] })] }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogActions, children: [(0, jsx_runtime_1.jsx)("button", { type: "submit", disabled: form.action === 'branchFromStash' && !validBranchName, title: form.action === 'branchFromStash' && name && !validBranchName ? t('stash.invalidName') : undefined, children: form.action === 'recoverReplay' ? t(`remote.step.${form.step}`) : t(`remote.submit.${form.action}`) }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: close, children: t('tag.pushCancel') })] })] }) });
  }
  function RemoteSettings({ controls, hidden, onToggle, t }) {
      const [form, setForm] = (0, react_1.useState)();
      const { settings, pending } = controls;
      if (!settings)
          return null;
      return (0, jsx_runtime_1.jsxs)("section", { className: "dsh-git-graph-remote-settings", "data-remote-settings": true, children: [(0, jsx_runtime_1.jsx)("h3", { children: t('remote.configuration') }), settings.remotes.map(remote => {
                  const shown = !hidden.includes(remote.name);
                  const fetchUrl = remote.url || t('remote.unset');
                  const push = remote.pushUrl || fetchUrl;
                  return (0, jsx_runtime_1.jsxs)("div", { "data-remote-name": remote.name, children: [(0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": shown, "aria-label": t(shown ? 'remote.hide' : 'remote.show'), title: t(shown ? 'remote.hide' : 'remote.show'), onClick: () => onToggle(remote.name), children: [glyph(shown ? icons.eyeOpen : icons.eyeClosed), (0, jsx_runtime_1.jsx)("span", { className: "remote-name", title: remote.name, children: remote.name })] }), (0, jsx_runtime_1.jsx)("table", { children: (0, jsx_runtime_1.jsxs)("tbody", { children: [(0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: "Fetch" }), (0, jsx_runtime_1.jsx)("td", { title: 'Fetch URL: ' + fetchUrl, children: fetchUrl })] }), (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: "Push" }), (0, jsx_runtime_1.jsx)("td", { title: 'Push URL: ' + push, children: push })] })] }) }), (0, jsx_runtime_1.jsx)("div", { className: "dsh-git-graph-remote-actions", children: ['fetch', 'prune', 'edit', 'remove'].map(action => (0, jsx_runtime_1.jsx)("button", { type: "button", disabled: pending, "data-remote-action": action, onClick: () => setForm({ action, remote }), children: t(`remote.${action}`) }, action)) })] }, remote.name);
              }), settings.remotes.length === 0 && (0, jsx_runtime_1.jsx)("p", { children: t('remote.empty') }), (0, jsx_runtime_1.jsxs)("button", { className: styles_ts_1.css.secondaryButton, disabled: pending, type: "button", "data-remote-add": true, onClick: () => setForm({ action: 'add' }), children: [glyph(icons.plus), " ", t('remote.add')] }), form && (0, jsx_runtime_1.jsx)(RemoteDialog, { form: form, settings: settings, t: t, close: () => setForm(undefined), submit: controls.run })] });
  }

  }),
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.SettingsPanel = SettingsPanel;
  const jsx_runtime_1 = require("react/jsx-runtime");
  const react_1 = require("react");
  const domain_ts_1 = require(1);
  const settings_ts_1 = require(8);
  const RemoteSettings_tsx_1 = require(9);
  const styles_ts_1 = require(5);
  const pages = {
      graph: ['graphStyle', 'palette', 'combineReferences', 'showBranches', 'showTags', 'showStashes', 'dimNonHeadAncestors'],
      list: ['showDate', 'showAuthor', 'showHash', 'dateSource', 'dateFormat', 'richText', 'onlineAvatarsEnabled', 'avatarSource', 'columnWidths', 'fitDescription'],
      history: ['historyInitial', 'historyIncrement', 'historyAuto', 'historyReflog'],
      menu: ['menuCopyHash', 'menuCopySubject', 'menuCompare', 'menuCompareWorktree', 'menuHide'],
  };
  function NumberField({ label, value, min = 1, max, onChange, ...attrs }) {
      const [draft, setDraft] = (0, react_1.useState)();
      return (0, jsx_runtime_1.jsxs)("label", { className: "gg-row", children: [(0, jsx_runtime_1.jsx)("span", { children: label }), (0, jsx_runtime_1.jsx)("input", { type: "number", ...attrs, value: draft ?? value, min: min, max: max, "aria-label": label, onChange: e => setDraft(e.currentTarget.value), onKeyDown: e => { if (e.key === 'Enter')
                      e.currentTarget.blur(); }, onBlur: e => {
                      const n = e.currentTarget.valueAsNumber;
                      if (Number.isSafeInteger(n) && n >= min && n <= max && n !== value)
                          onChange(n);
                      setDraft(undefined);
                  } })] });
  }
  function ResetDialog({ t, cancel, apply }) {
      const ref = (0, RemoteSettings_tsx_1.useGraphDialog)();
      return (0, jsx_runtime_1.jsx)("dialog", { className: styles_ts_1.css.dialog, ref: ref, "aria-label": t('settings.reset'), onCancel: cancel, onKeyDown: e => e.stopPropagation(), children: (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogForm, children: [(0, jsx_runtime_1.jsx)("strong", { className: styles_ts_1.css.dialogTitle, children: t('settings.reset') }), (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.dialogBody, children: t('settings.resetHint') }), (0, jsx_runtime_1.jsxs)("div", { className: "gg-actions", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: cancel, children: t('tag.pushCancel') }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: "gg-primary", onClick: apply, children: t('settings.reset') })] })] }) });
  }
  function Divider({ height, setHeight, label }) {
      const resize = (value) => setHeight(Math.max(30, Math.min(85, Math.round(value))));
      return (0, jsx_runtime_1.jsx)("div", { className: "gg-divider", role: "separator", tabIndex: 0, "aria-label": label, "aria-orientation": "horizontal", "aria-valuenow": height, "aria-valuemin": 30, "aria-valuemax": 85, onDoubleClick: () => setHeight(62), onKeyDown: e => {
              if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')
                  return;
              e.preventDefault();
              resize(height + (e.key === 'ArrowUp' ? 4 : -4));
          }, onPointerDown: e => { if (e.button === 0)
              e.currentTarget.setPointerCapture(e.pointerId); }, onPointerMove: e => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId))
                  return;
              const bounds = e.currentTarget.closest('[data-git-graph]')?.getBoundingClientRect();
              if (bounds?.height)
                  resize((bounds.bottom - e.clientY) * 100 / bounds.height);
          } });
  }
  function SettingsPanel({ t, settings: s, onChange, onClose, remote, issue, hiddenHashes, onUnhide, diagnostics, repository }) {
      const [selected, select] = (0, react_1.useState)('graph');
      const [height, setHeight] = (0, react_1.useState)(62);
      const [confirm, setConfirm] = (0, react_1.useState)(false);
      const page = (selected === 'remote' && !remote) || (selected === 'issue' && !issue) ? 'graph' : selected;
      const update = (key, value) => onChange({ ...s, [key]: value });
      const resetPage = () => {
          if (page === 'remote' || page === 'issue')
              return;
          const patch = Object.fromEntries(pages[page].map(key => [key, settings_ts_1.DEFAULT_DISPLAY_SETTINGS[key]]));
          onChange({ ...s, ...patch });
      };
      const tab = (id, label) => (0, jsx_runtime_1.jsx)("button", { type: "button", "data-settings-tab": id, "aria-pressed": page === id, onClick: () => select(id), children: label });
      const toggle = (key, label, attrs = {}) => (0, jsx_runtime_1.jsxs)("label", { className: "gg-row", children: [(0, jsx_runtime_1.jsx)("span", { children: label }), (0, jsx_runtime_1.jsx)("input", { type: "checkbox", ...attrs, checked: s[key], onChange: e => update(key, e.currentTarget.checked) })] });
      const choice = (key, label, options) => (0, jsx_runtime_1.jsxs)("div", { className: "gg-row", children: [(0, jsx_runtime_1.jsx)("span", { children: label }), (0, jsx_runtime_1.jsx)("div", { className: "gg-segments", role: "group", "aria-label": label, children: options.map(([value, text]) => (0, jsx_runtime_1.jsxs)("button", { type: "button", "data-option": value, "aria-pressed": s[key] === value, onClick: () => update(key, value), children: [key === 'palette' && (0, jsx_runtime_1.jsx)("i", { "aria-hidden": "true" }), text] }, value)) })] });
      const chips = (label, items) => (0, jsx_runtime_1.jsxs)("div", { className: "gg-row", children: [(0, jsx_runtime_1.jsx)("span", { children: label }), (0, jsx_runtime_1.jsx)("div", { className: "gg-chips", role: "group", "aria-label": label, children: items.map(([key, text, attr]) => (0, jsx_runtime_1.jsxs)("label", { children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", ...(attr ? { [attr]: true } : {}), checked: s[key], onChange: e => update(key, e.currentTarget.checked) }), (0, jsx_runtime_1.jsx)("span", { children: text })] }, key)) })] });
      return (0, jsx_runtime_1.jsxs)("div", { className: "gg-settings", "data-settings-panel": true, role: "dialog", "aria-label": t('toolbar.settings'), style: { flexBasis: height + '%' }, children: [(0, jsx_runtime_1.jsx)(Divider, { height: height, setHeight: setHeight, label: t('settings.resize') }), (0, jsx_runtime_1.jsxs)("div", { className: "gg-heading", children: [(0, jsx_runtime_1.jsx)("strong", { children: t('toolbar.settings') }), (0, jsx_runtime_1.jsx)("span", { title: repository, children: repository }), (0, jsx_runtime_1.jsx)("button", { type: "button", "aria-label": t('common.close'), onClick: onClose, children: "\u00D7" })] }), (0, jsx_runtime_1.jsxs)("div", { className: "gg-content", children: [(0, jsx_runtime_1.jsxs)("nav", { "aria-label": t('toolbar.settings'), children: [(0, jsx_runtime_1.jsx)("h3", { children: t('settings.appearance') }), tab('graph', t('settings.graphTab')), tab('list', t('settings.groupColumns')), tab('history', t('history.group')), tab('menu', t('settings.menuTab')), (remote || issue) && (0, jsx_runtime_1.jsx)("h3", { children: t('settings.integration') }), remote && tab('remote', t('remote.configuration')), issue && tab('issue', t('issue.title'))] }), (0, jsx_runtime_1.jsxs)("div", { className: "gg-page", "data-settings-page": page, children: [page === 'graph' && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("h3", { children: t('settings.groupGraph') }), choice('graphStyle', t('settings.graphStyle'), [['full', t('settings.full') + ' · 36px'], ['compact', t('settings.compact') + ' · 28px']]), choice('palette', t('settings.palette'), [['classic', t('settings.classic')], ['accessible', t('settings.accessible')]]), toggle('dimNonHeadAncestors', t('settings.dimNonHead')), (0, jsx_runtime_1.jsx)("h3", { children: t('settings.groupRefs') }), chips(t('settings.labels'), [['showBranches', t('history.showBranches'), 'data-history-show-branches'], ['showTags', t('history.showTags'), 'data-history-show-tags'], ['showStashes', t('history.showStashes'), 'data-history-show-stashes']]), toggle('combineReferences', t('settings.combineReferences')), hiddenHashes.length > 0 && (0, jsx_runtime_1.jsxs)("div", { "data-hidden-objects": true, children: [(0, jsx_runtime_1.jsxs)("div", { className: "gg-row", children: [(0, jsx_runtime_1.jsx)("strong", { children: t('settings.hiddenCount', { count: hiddenHashes.length }) }), (0, jsx_runtime_1.jsx)("button", { type: "button", "data-unhide-all": true, onClick: () => onUnhide(), children: t('settings.unhideAll') })] }), hiddenHashes.map(hash => (0, jsx_runtime_1.jsx)("button", { type: "button", title: hash, "data-unhide-hash": hash, onClick: () => onUnhide(hash), children: t('settings.unhide', { hash: hash.slice(0, 8) }) }, hash))] }), (0, jsx_runtime_1.jsxs)("details", { children: [(0, jsx_runtime_1.jsx)("summary", { children: t('settings.diagnostics') }), (0, jsx_runtime_1.jsx)("p", { className: styles_ts_1.css.mono, "data-build-id": true, children: diagnostics })] })] }), page === 'list' && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("h3", { children: t('settings.groupColumns') }), chips(t('settings.columns'), [['showDate', t('settings.showDate')], ['showAuthor', t('settings.showAuthor')], ['showHash', t('settings.showHash')]]), choice('dateSource', t('settings.dateSource'), [['author', t('details.authorDate')], ['committer', t('details.committerDate')]]), choice('dateFormat', t('settings.dateFormat'), [['short', t('settings.short')], ['full', t('settings.full')], ['local', t('settings.local')]]), toggle('richText', t('settings.richText')), (0, jsx_runtime_1.jsx)("h3", { children: t('settings.groupAuthor') }), toggle('onlineAvatarsEnabled', t('settings.showAvatars')), choice('avatarSource', t('settings.avatarSource'), [['auto', t('settings.avatarAuto')], ['gravatar', t('settings.avatarGravatar')]]), (0, jsx_runtime_1.jsx)("p", { children: t('settings.avatarHint') }), (0, jsx_runtime_1.jsxs)("details", { children: [(0, jsx_runtime_1.jsx)("summary", { children: t('settings.widths') }), toggle('fitDescription', t('settings.fit')), ['description', 'date', 'author', 'hash'].map(key => (0, jsx_runtime_1.jsx)(NumberField, { label: key === 'hash' ? 'Hash' : t(`column.${key}`), min: settings_ts_1.COLUMN_LIMITS[key][0], max: settings_ts_1.COLUMN_LIMITS[key][1], value: s.columnWidths[key], onChange: value => update('columnWidths', { ...s.columnWidths, [key]: value }) }, key))] })] }), page === 'history' && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("h3", { children: t('history.group') }), (0, jsx_runtime_1.jsx)(NumberField, { "data-history-initial": true, label: t('history.initial'), max: domain_ts_1.MAX_COMMITS, value: s.historyInitial, onChange: v => update('historyInitial', v) }), (0, jsx_runtime_1.jsx)(NumberField, { "data-history-increment": true, label: t('history.increment'), max: 500, value: s.historyIncrement, onChange: v => update('historyIncrement', v) }), toggle('historyAuto', t('history.auto'), { 'data-history-auto': true }), toggle('historyReflog', t('history.reflog'), { 'data-history-reflog': true })] }), page === 'menu' && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("h3", { children: t('settings.groupMenu') }), toggle('menuCopyHash', t('settings.menuCopyHash')), toggle('menuCopySubject', t('settings.menuCopySubject')), toggle('menuCompare', t('settings.menuCompare')), toggle('menuCompareWorktree', t('settings.menuCompareWorktree')), toggle('menuHide', t('settings.menuHide'), { 'data-graph-menu-hide': true })] }), page === 'remote' && remote, page === 'issue' && issue] }, page)] }), (0, jsx_runtime_1.jsxs)("div", { className: "gg-actions", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => setConfirm(true), children: t('settings.reset') }), page !== 'remote' && page !== 'issue' && (0, jsx_runtime_1.jsx)("button", { type: "button", "data-reset-page": true, onClick: resetPage, children: t('settings.resetPage') }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: "gg-primary", onClick: onClose, children: t('settings.close') })] }), confirm && (0, jsx_runtime_1.jsx)(ResetDialog, { t: t, cancel: () => setConfirm(false), apply: () => { onChange(settings_ts_1.DEFAULT_DISPLAY_SETTINGS); setConfirm(false); } })] });
  }

  }),
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.layoutGraph = layoutGraph;
  const NULL_VERTEX = -1;
  function pointOf(vertex) {
      return { lane: vertex.lane, row: vertex.id };
  }
  function nextPointOf(vertex) {
      return { lane: vertex.nextLane, row: vertex.id };
  }
  function connectPoint(vertex, target, branch) {
      for (let lane = 0; lane < vertex.connections.length; lane += 1) {
          const connection = vertex.connections[lane];
          if (connection?.target === target && connection.branch === branch) {
              return { lane, row: vertex.id };
          }
      }
      return undefined;
  }
  function reservePoint(vertex, lane, target, branch) {
      if (lane !== vertex.nextLane)
          return;
      vertex.nextLane += 1;
      vertex.connections[lane] = { target, branch };
  }
  function addEdge(branch, from, to, missingParent = false) {
      const previous = branch.edges.at(-1);
      if (previous !== undefined && previous.toRow === from.row && previous.fromLane === from.lane
          && previous.toLane === from.lane && from.lane === to.lane && previous.missingParent === missingParent) {
          // A straight path crossing many rows only needs one drawable segment.
          branch.edges[branch.edges.length - 1] = { ...previous, toRow: to.row };
          return;
      }
      branch.edges.push({
          fromLane: from.lane,
          toLane: to.lane,
          row: from.row,
          toRow: to.row,
          colour: branch.colour,
          missingParent,
      });
  }
  function availableColour(startAt, branchEnds) {
      for (let colour = 0; colour < branchEnds.length; colour += 1) {
          const end = branchEnds[colour];
          if (end !== undefined && startAt > end)
              return colour;
      }
      branchEnds.push(0);
      return branchEnds.length - 1;
  }
  function determinePath(startAt, vertices, branches, branchEnds) {
      let row = startAt;
      let vertex = vertices[row];
      if (vertex === undefined)
          return;
      let parent = vertex.parents[vertex.nextParent];
      let lastPoint = vertex.branch === undefined ? nextPointOf(vertex) : pointOf(vertex);
      // A merge can connect two branches that have already been laid out. Follow
      // the existing parent branch until its reserved connection point appears.
      if (parent !== undefined
          && parent !== NULL_VERTEX
          && vertex.parents.length > 1
          && vertex.branch !== undefined
          && vertices[parent]?.branch !== undefined) {
          const parentBranch = vertices[parent]?.branch;
          if (parentBranch === undefined)
              return;
          const targetBranch = branches[parentBranch];
          if (targetBranch === undefined)
              return;
          let foundParentPoint = false;
          for (row = startAt + 1; row < vertices.length; row += 1) {
              const current = vertices[row];
              if (current === undefined)
                  continue;
              const connectedPoint = connectPoint(current, parent, parentBranch);
              const currentPoint = connectedPoint ?? nextPointOf(current);
              foundParentPoint = connectedPoint !== undefined;
              addEdge(targetBranch, lastPoint, currentPoint);
              reservePoint(current, currentPoint.lane, parent, parentBranch);
              lastPoint = currentPoint;
              if (foundParentPoint) {
                  vertex.nextParent += 1;
                  break;
              }
          }
          if (!foundParentPoint)
              vertex.nextParent += 1;
          return;
      }
      const branchIndex = branches.length;
      const branch = {
          colour: availableColour(startAt, branchEnds),
          edges: [],
      };
      branches.push(branch);
      if (vertex.branch === undefined) {
          vertex.branch = branchIndex;
          vertex.lane = lastPoint.lane;
      }
      reservePoint(vertex, lastPoint.lane, vertex.id, branchIndex);
      // A root is an endpoint, even when another unrelated history follows it.
      // Continuing its lane would suggest a parent relationship that does not exist.
      if (parent === undefined) {
          branchEnds[branch.colour] = startAt;
          return;
      }
      for (row = startAt + 1; row < vertices.length; row += 1) {
          const current = vertices[row];
          if (current === undefined)
              continue;
          const currentPoint = parent === current.id && current.branch !== undefined
              ? pointOf(current)
              : nextPointOf(current);
          addEdge(branch, lastPoint, currentPoint, parent === NULL_VERTEX);
          reservePoint(current, currentPoint.lane, parent ?? NULL_VERTEX, branchIndex);
          lastPoint = currentPoint;
          if (parent === current.id) {
              vertex.nextParent += 1;
              const parentAlreadyOnBranch = current.branch !== undefined;
              if (!parentAlreadyOnBranch) {
                  current.branch = branchIndex;
                  current.lane = currentPoint.lane;
              }
              vertex = current;
              parent = vertex.parents[vertex.nextParent];
              if (parent === undefined || parentAlreadyOnBranch)
                  break;
          }
      }
      // A missing parent is represented by the end of the visible graph. Mark it
      // processed so the outer pass cannot try to lay out the same branch again.
      if (row === vertices.length && parent === NULL_VERTEX) {
          addEdge(branch, lastPoint, { lane: lastPoint.lane, row }, true);
          vertex.nextParent += 1;
      }
      branchEnds[branch.colour] = row;
  }
  function createVertices(commits, rows) {
      return commits.map((commit, id) => ({
          id,
          commit,
          parents: commit.parents.map(parent => rows.get(parent) ?? NULL_VERTEX).filter(row => row === NULL_VERTEX || row > id),
          connections: [],
          branch: undefined,
          lane: 0,
          nextLane: 0,
          nextParent: 0,
      }));
  }
  /**
   * Lay out commits using the same reserved-point strategy as VS Code Git
   * Graph: a branch owns a continuous path, while merge paths reuse the
   * already-reserved point of their target parent branch. This keeps unrelated
   * lanes from shifting diagonally on every following row.
   */
  function layoutGraph(commits) {
      const rows = new Map(commits.map((commit, row) => [commit.hash, row]));
      const vertices = createVertices(commits, rows);
      const branches = [];
      const branchEnds = [];
      let row = 0;
      while (row < vertices.length) {
          const vertex = vertices[row];
          if (vertex !== undefined && (vertex.branch === undefined || vertex.nextParent < vertex.parents.length)) {
              determinePath(row, vertices, branches, branchEnds);
          }
          else {
              row += 1;
          }
      }
      const nodes = vertices.map(vertex => ({
          commit: vertex.commit,
          lane: vertex.lane,
          row: vertex.id,
          colour: vertex.branch === undefined ? 0 : branches[vertex.branch]?.colour ?? 0,
      }));
      const edges = branches.flatMap(branch => branch.edges);
      let highestLane = 0;
      for (const node of nodes) {
          highestLane = Math.max(highestLane, node.lane);
          for (const parentHash of node.commit.parents) {
              const parentRow = rows.get(parentHash);
              const parent = parentRow === undefined ? undefined : nodes[parentRow];
              if (parent !== undefined && parent.row < node.row) {
                  // Located rows can be added after a parent already visible above them.
                  edges.push({ row: node.row, toRow: parent.row, fromLane: node.lane, toLane: parent.lane,
                      colour: node.colour, missingParent: false });
              }
          }
      }
      for (const edge of edges)
          highestLane = Math.max(highestLane, edge.fromLane, edge.toLane);
      return { nodes, edges, laneCount: highestLane + 1 };
  }

  }),
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.DEFAULT_REPOSITORY_PREFERENCES = void 0;
  exports.loadRepositoryPreferences = loadRepositoryPreferences;
  exports.saveRepositoryPreferences = saveRepositoryPreferences;
  exports.isRepositoryHidden = isRepositoryHidden;
  exports.nextRepository = nextRepository;
  const domain_ts_1 = require(1);
  exports.DEFAULT_REPOSITORY_PREFERENCES = {
      scanDepth: 0,
      added: [],
      ignored: [],
  };
  const STORAGE_PREFIX = 'dsh-git-graph:repos:';
  const MAX_IGNORED_REPOSITORIES = 200;
  const MAX_IGNORED_KEY = domain_ts_1.MAX_REPOSITORY_PATH_LENGTH + 8;
  function storageKey(workspace) {
      return `${STORAGE_PREFIX}${workspace}`;
  }
  function stringList(value, limit) {
      if (!Array.isArray(value))
          return [];
      const result = [];
      const seen = new Set();
      for (const item of value) {
          if (typeof item !== 'string' || item.length > MAX_IGNORED_KEY || seen.has(item))
              continue;
          seen.add(item);
          result.push(item);
          if (result.length >= limit)
              break;
      }
      return result;
  }
  /** Load one workspace's preferences, dropping malformed or unbounded values. */
  function loadRepositoryPreferences(workspace) {
      if (typeof window === 'undefined' || typeof workspace !== 'string' || workspace.length === 0) {
          return exports.DEFAULT_REPOSITORY_PREFERENCES;
      }
      try {
          const raw = window.localStorage.getItem(storageKey(workspace));
          if (raw === null)
              return exports.DEFAULT_REPOSITORY_PREFERENCES;
          const parsed = JSON.parse(raw);
          if (typeof parsed !== 'object' || parsed === null)
              return exports.DEFAULT_REPOSITORY_PREFERENCES;
          const value = parsed;
          const depth = typeof value.scanDepth === 'number' && Number.isSafeInteger(value.scanDepth)
              && value.scanDepth >= 0 && value.scanDepth <= domain_ts_1.MAX_REPOSITORY_SCAN_DEPTH
              ? value.scanDepth : 0;
          const added = [];
          const addedSeen = new Set();
          for (const item of stringList(value.added, domain_ts_1.MAX_ADDED_REPOSITORIES)) {
              const path = (0, domain_ts_1.normalizeRepositoryPath)(item);
              if (path === null || addedSeen.has(path))
                  continue;
              addedSeen.add(path);
              added.push(path);
          }
          const ignored = stringList(value.ignored, MAX_IGNORED_REPOSITORIES)
              .filter(item => item === 'main' || (0, domain_ts_1.isRepositoryId)(item));
          return { scanDepth: depth, added, ignored };
      }
      catch {
          return exports.DEFAULT_REPOSITORY_PREFERENCES;
      }
  }
  /** Persist one workspace's preferences; storage failures stay non-fatal. */
  function saveRepositoryPreferences(workspace, preferences) {
      if (typeof window === 'undefined' || typeof workspace !== 'string' || workspace.length === 0)
          return;
      try {
          window.localStorage.setItem(storageKey(workspace), JSON.stringify(preferences));
      }
      catch {
          // The repository list remains usable without persistence.
      }
  }
  function isRepositoryHidden(repository, ignored) {
      return ignored.includes((0, domain_ts_1.repositoryIgnoreKey)(repository.id));
  }
  /**
   * Keep a still-valid selection. A stale or ignored selection falls back to the
   * main repository when visible. Other workspaces deliberately keep no selection
   * until the user chooses one, so a scan does not close the open list. An
   * explicit removal may ask for the first valid repository instead.
   */
  function nextRepository(entries, current, ignored, firstWhenUnselected = false) {
      const visible = entries.filter(repository => repository.available && !isRepositoryHidden(repository, ignored));
      if (current !== undefined && visible.some(repository => repository.id === current))
          return current;
      const main = visible.find(repository => repository.kind === 'main');
      if (main !== undefined)
          return main.id;
      return firstWhenUnselected ? visible[0]?.id : undefined;
  }

  }),
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.useFileReview = useFileReview;
  const react_1 = require("react");
  const settings_ts_1 = require(8);
  const EMPTY_CHECKED = new Set();
  function scopeKey(scope) {
      return JSON.stringify([scope.repository, scope.view, scope.base, scope.target]);
  }
  function loadState(scope, key) {
      const saved = (0, settings_ts_1.loadFileReview)(scope);
      return {
          scope: key,
          active: saved.kind === 'active',
          checked: saved.kind === 'active' ? new Set(saved.files) : EMPTY_CHECKED,
          storageUnavailable: saved.kind === 'unavailable',
      };
  }
  /**
   * Review progress for one exact commit or comparison scope. A key change never
   * exposes the previous scope's checks while the replacement record is loading.
   */
  function useFileReview(repository, view, base, target, changes) {
      const scope = { repository, view, base, target };
      const key = scopeKey(scope);
      const [state, setState] = (0, react_1.useState)(() => loadState(scope, key));
      const stateRef = (0, react_1.useRef)(state);
      const activeScope = (0, react_1.useRef)(key);
      activeScope.current = key;
      (0, react_1.useEffect)(() => {
          const next = loadState({ repository, view, base, target }, key);
          stateRef.current = next;
          setState(next);
          // The scope string already contains every identity field.
      }, [key, repository, view, base, target]);
      // Storage events arrive only in other same-origin pages. Reload this exact
      // scope so a review started, changed or ended there is reflected here.
      (0, react_1.useEffect)(() => {
          if (typeof window === 'undefined' || typeof window.addEventListener !== 'function')
              return undefined;
          const storageKey = (0, settings_ts_1.fileReviewStorageKey)(repository);
          const onStorage = (event) => {
              if (event.key !== null && event.key !== storageKey)
                  return;
              if (stateRef.current.scope === key && stateRef.current.active && stateRef.current.storageUnavailable)
                  return;
              const next = loadState({ repository, view, base, target }, key);
              stateRef.current = next;
              setState(next);
          };
          window.addEventListener('storage', onStorage);
          return () => window.removeEventListener('storage', onStorage);
      }, [key, repository, view, base, target]);
      const active = state.scope === key && state.active;
      const checked = state.scope === key ? state.checked : EMPTY_CHECKED;
      const storageUnavailable = state.scope === key && state.storageUnavailable;
      const fileKeys = new Set(changes.map(settings_ts_1.fileChangeReviewKey));
      const write = (nextActive, nextChecked, failed) => {
          if (activeScope.current !== key)
              return;
          const next = { scope: key, active: nextActive, checked: nextChecked, storageUnavailable: failed };
          stateRef.current = next;
          setState(next);
      };
      const mutate = (persisted, temporary) => {
          void (0, settings_ts_1.withFileReviewWrite)(() => {
              if (activeScope.current === key)
                  persisted();
          }).catch(() => {
              if (activeScope.current === key)
                  temporary();
          });
      };
      const start = () => mutate(() => {
          const result = (0, settings_ts_1.startFileReview)(scope);
          if (result.kind === 'active')
              write(true, new Set(result.files), !result.saved);
          else
              write(true, EMPTY_CHECKED, true);
      }, () => write(true, EMPTY_CHECKED, true));
      const end = () => mutate(() => {
          const saved = (0, settings_ts_1.clearFileReview)(scope);
          write(false, EMPTY_CHECKED, !saved);
      }, () => write(false, EMPTY_CHECKED, true));
      const onToggle = (change, nextChecked) => {
          const changeKey = (0, settings_ts_1.fileChangeReviewKey)(change);
          if (!fileKeys.has(changeKey))
              return;
          const apply = (next, failed) => {
              // Like Git Graph, completing all files ends this review.
              if (nextChecked && [...fileKeys].every(file => next.has(file))) {
                  write(false, EMPTY_CHECKED, failed || !(0, settings_ts_1.clearFileReview)(scope));
              }
              else
                  write(true, next, failed);
          };
          const localToggle = () => {
              const current = stateRef.current;
              if (current.scope !== key || !current.active)
                  return;
              const next = new Set(current.checked);
              if (nextChecked)
                  next.add(changeKey);
              else
                  next.delete(changeKey);
              apply(next, true);
          };
          mutate(() => {
              const current = stateRef.current;
              if (current.scope !== key || !current.active)
                  return;
              if (current.storageUnavailable) {
                  localToggle();
                  return;
              }
              const result = (0, settings_ts_1.toggleFileReview)(scope, changeKey, nextChecked);
              if (result.kind === 'active')
                  apply(new Set(result.files), !result.saved);
              else if (result.kind === 'inactive')
                  write(false, EMPTY_CHECKED, false);
              else
                  localToggle();
          }, localToggle);
      };
      let count = 0;
      for (const changeKey of fileKeys) {
          if (checked.has(changeKey))
              count += 1;
      }
      return {
          active,
          checked,
          onToggle,
          count,
          total: fileKeys.size,
          storageUnavailable,
          start,
          end,
      };
  }

  }),
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.graphRowHeight = graphRowHeight;
  exports.graphDisplayWidth = graphDisplayWidth;
  exports.visibleColumns = visibleColumns;
  exports.commitDate = commitDate;
  exports.referenceLabels = referenceLabels;
  function graphRowHeight(settings) {
      return settings.graphStyle === 'compact' ? 28 : 36;
  }
  function graphDisplayWidth(laneCount) {
      return Math.max(64, 32 + Math.max(0, laneCount - 1) * 16 + 8);
  }
  function visibleColumns(settings) {
      return ['description', ...(settings.showDate ? ['date'] : []),
          ...(settings.showAuthor ? ['author'] : []), ...(settings.showHash ? ['hash'] : [])];
  }
  function commitDate(commit, source) {
      return source === 'committer' ? commit.committerDate : commit.date;
  }
  /** Combine labels only using real remote names and exact local branch matches. */
  function referenceLabels(refs, remotes, combine, currentBranch) {
      const labels = refs.filter(ref => ref.kind !== 'remote').map(ref => ({ ref, remotes: [] }));
      const local = new Map(labels.filter(label => label.ref.kind === 'head').map(label => [label.ref.name, label]));
      const remoteNames = [...remotes].sort((a, b) => b.length - a.length);
      for (const ref of refs.filter(ref => ref.kind === 'remote')) {
          const remote = remoteNames.find(name => ref.name.startsWith(`${name}/`));
          const target = combine && remote !== undefined ? local.get(ref.name.slice(remote.length + 1)) : undefined;
          if (target !== undefined)
              target.remotes.push(ref);
          else
              labels.push({ ref, remotes: [] });
      }
      const rank = (ref) => ref.kind === 'head' && ref.name === currentBranch ? -1 : ref.kind === 'head' ? 0 : ref.kind === 'remote' ? 1 : 2;
      return labels.sort((a, b) => rank(a.ref) - rank(b.ref) || a.ref.name.localeCompare(b.ref.name));
  }

  }),
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.avatarEmail = avatarEmail;
  exports.useAvatars = useAvatars;
  const react_1 = require("react");
  const domain_ts_1 = require(1);
  function avatarEmail(email) { return email.trim().toLowerCase(); }
  /** Keep photos while refreshing; the Host decides cache expiry and re-fetching. */
  function useAvatars(commits, repo, source, enabled, read, revision) {
      const cache = (0, react_1.useRef)({ key: '', revision, images: new Map() });
      const [images, setImages] = (0, react_1.useState)(cache.current.images);
      const [loading, setLoading] = (0, react_1.useState)(false);
      (0, react_1.useEffect)(() => {
          const key = `${repo ?? ''}:${source}`;
          if (cache.current.key !== key) {
              cache.current = { key, revision, images: new Map() };
              setImages(cache.current.images);
          }
          setLoading(false);
          if (!enabled || repo === undefined)
              return;
          const refresh = cache.current.revision !== revision;
          cache.current.revision = revision;
          const authors = [...new Map(commits.map(commit => [avatarEmail(commit.email), commit])).values()]
              .filter(commit => refresh || cache.current.images.get(avatarEmail(commit.email))?.unavailable !== false);
          if (authors.length === 0)
              return;
          let cancelled = false;
          const controller = new AbortController();
          setLoading(true);
          void (async () => {
              try {
                  for (let start = 0; start < authors.length && !cancelled; start += domain_ts_1.MAX_AVATAR_BATCH) {
                      const result = await read({ hashes: authors.slice(start, start + domain_ts_1.MAX_AVATAR_BATCH).map(commit => commit.hash), source }, controller.signal);
                      if (cancelled)
                          return;
                      if (!result.ok)
                          throw new Error(result.error.message);
                      const next = new Map(cache.current.images);
                      for (const avatar of result.value.avatars)
                          next.set(avatarEmail(avatar.email), avatar);
                      while (next.size > 512) {
                          const oldest = next.keys().next().value;
                          if (oldest === undefined)
                              break;
                          next.delete(oldest);
                      }
                      cache.current.images = next;
                      setImages(next);
                  }
              }
              catch {
                  // A failed refresh falls back to initials for the requested authors.
                  if (!cancelled) {
                      const next = new Map(cache.current.images);
                      for (const author of authors)
                          next.delete(avatarEmail(author.email));
                      cache.current.images = next;
                      setImages(next);
                  }
              }
              finally {
                  if (!cancelled)
                      setLoading(false);
              }
          })();
          return () => { cancelled = true; controller.abort(); };
      }, [commits, repo, source, enabled, read, revision]);
      return { images, loading };
  }

  }),
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.BUILD_ID = void 0;
  /** Timestamp of the build that produced this bundle, or `dev` when unbundled. */
  exports.BUILD_ID = typeof "package" === 'string' ? "package" : 'dev';

  }),
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.useIssueRules = useIssueRules;
  exports.detectIssueRegex = detectIssueRegex;
  exports.validateIssueRule = validateIssueRule;
  exports.compileIssueRule = compileIssueRule;
  exports.issueMatches = issueMatches;
  const react_1 = require("react");
  const prefix = 'dsh-git-graph:issue-linking:';
  const changed = prefix + 'changed';
  // Repository keys use the canonical path returned by the host. The global
  // default is shared by all Git Graph panes on the same DSH Web origin.
  function subscribe(notify) {
      window.addEventListener('storage', notify);
      window.addEventListener(changed, notify);
      return () => {
          window.removeEventListener('storage', notify);
          window.removeEventListener(changed, notify);
      };
  }
  function useStoredRule(key) {
      const raw = (0, react_1.useSyncExternalStore)(subscribe, () => {
          try {
              return window.localStorage.getItem(key);
          }
          catch {
              return null;
          }
      }, () => null);
      return (0, react_1.useMemo)(() => {
          if (raw === null)
              return null;
          try {
              const value = JSON.parse(raw);
              return typeof value === 'object' && value !== null && 'issue' in value && typeof value.issue === 'string'
                  && 'url' in value && typeof value.url === 'string' ? { issue: value.issue, url: value.url } : null;
          }
          catch {
              return null;
          }
      }, [raw]);
  }
  function useIssueRules(repository) {
      const localKey = prefix + 'repo:' + repository;
      const globalKey = prefix + 'global';
      const local = useStoredRule(localKey);
      const global = useStoredRule(globalKey);
      function save(rule, globally) {
          if (!repository)
              return;
          const key = globally ? globalKey : localKey;
          if (rule)
              window.localStorage.setItem(key, JSON.stringify(rule));
          else
              window.localStorage.removeItem(key);
          // Promoting a rule also removes this repository's override.
          if (globally)
              window.localStorage.removeItem(localKey);
          window.dispatchEvent(new Event(changed));
      }
      return { local, global, save };
  }
  function detectIssueRegex(commits) {
      let best = '', bestCount = commits.length * 0.1;
      for (const pattern of ['#(\\d+)', '^(\\d+)\\.(?=\\s|$)', '^(\\d+):(?=\\s|$)', '([A-Za-z]+-\\d+)']) {
          const regexp = new RegExp(pattern);
          const count = commits.filter(commit => regexp.test(commit.subject)).length;
          if (count > bestCount) {
              best = pattern;
              bestCount = count;
          }
      }
      return best;
  }
  function validateIssueRule(rule) {
      let groupCount;
      // The empty alternative guarantees a match and the engine reports all numbered groups.
      try {
          groupCount = new RegExp(`(?:${rule.issue})|`, 'u').exec('').length - 1;
      }
      catch (error) {
          return { kind: 'syntax', message: String(error) };
      }
      if (groupCount === 0)
          return { kind: 'group' };
      const placeholders = [...rule.url.matchAll(/\$([1-9]\d*)/gu)];
      if (placeholders.length === 0 || placeholders.some(([, group]) => Number(group) > groupCount))
          return { kind: 'url' };
      return null;
  }
  function compileIssueRule(rule) {
      if (!rule || validateIssueRule(rule) !== null)
          return null;
      try {
          return { regexp: new RegExp(rule.issue, 'gu'), url: rule.url };
      }
      catch {
          return null;
      }
  }
  function issueMatches(line, rule) {
      const links = [];
      const placeholders = [...rule.url.matchAll(/\$([1-9]\d*)/gu)];
      for (const match of line.matchAll(rule.regexp)) {
          if (!match[0].length)
              break;
          if (placeholders.some(([, group]) => match[Number(group)] === undefined))
              continue;
          const href = rule.url.replace(/\$([1-9]\d*)/gu, (_, group) => match[Number(group)]);
          // A browser anchor is an execution surface. Only absolute tracker web
          // URLs are actionable; other schemes keep their original visible text.
          if (!URL.canParse(href) || !['https:', 'http:'].includes(new URL(href).protocol))
              continue;
          links.push({ start: match.index, end: match.index + match[0].length, label: match[0], href });
      }
      return links;
  }

  }),
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.IssueContext = void 0;
  exports.IssueLink = IssueLink;
  const jsx_runtime_1 = require("react/jsx-runtime");
  const react_1 = require("react");
  const styles_ts_1 = require(5);
  exports.IssueContext = (0, react_1.createContext)(null);
  function IssueLink({ href, label }) {
      const context = (0, react_1.useContext)(exports.IssueContext);
      const anchor = (0, react_1.useRef)(null);
      const menu = (0, react_1.useRef)(null);
      const [point, setPoint] = (0, react_1.useState)();
      const [copyError, setCopyError] = (0, react_1.useState)(false);
      function close() {
          setPoint(undefined);
          setCopyError(false);
          anchor.current?.focus({ preventScroll: true });
      }
      (0, react_1.useLayoutEffect)(() => {
          if (!menu.current || !point)
              return;
          const box = menu.current.getBoundingClientRect();
          menu.current.style.left = Math.max(4, Math.min(point.x, innerWidth - box.width - 4)) + 'px';
          menu.current.style.top = Math.max(4, Math.min(point.y, innerHeight - box.height - 4)) + 'px';
          menu.current.querySelector('button')?.focus({ preventScroll: true });
      }, [point]);
      (0, react_1.useEffect)(() => {
          if (!point)
              return;
          const dismiss = (event) => {
              if (event.target instanceof Node && menu.current?.contains(event.target))
                  return;
              setPoint(undefined);
          };
          document.addEventListener('pointerdown', dismiss, true);
          window.addEventListener('resize', dismiss);
          return () => {
              document.removeEventListener('pointerdown', dismiss, true);
              window.removeEventListener('resize', dismiss);
          };
      }, [point]);
      return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("a", { ref: anchor, href: href, "data-issue-link": true, target: "_blank", rel: "noopener noreferrer", tabIndex: -1, onClick: event => event.stopPropagation(), onDoubleClick: event => event.stopPropagation(), onContextMenu: event => {
                      event.preventDefault();
                      event.stopPropagation();
                      const rect = event.currentTarget.getBoundingClientRect();
                      setCopyError(false);
                      setPoint({ x: event.clientX || rect.left, y: event.clientY || rect.bottom });
                  }, children: label }), point && context && (0, jsx_runtime_1.jsxs)("span", { ref: menu, className: styles_ts_1.css.contextMenu, role: "menu", "data-git-graph-context-menu": true, "data-issue-menu": true, style: { left: point.x, top: point.y }, onClick: event => event.stopPropagation(), onKeyDown: event => {
                      event.stopPropagation();
                      if (event.key === 'Escape' || event.key === 'Tab') {
                          close();
                          return;
                      }
                      const items = event.currentTarget.querySelectorAll('button');
                      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                          event.preventDefault();
                          items[document.activeElement === items[0] ? 1 : 0]?.focus();
                      }
                  }, children: [(0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", className: styles_ts_1.css.contextMenuItem, onClick: () => { anchor.current?.click(); close(); }, children: context.t('issue.open') }), (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", className: styles_ts_1.css.contextMenuItem, onClick: async () => {
                              if (!anchor.current)
                                  return;
                              try {
                                  await navigator.clipboard.writeText(anchor.current.href);
                                  close();
                              }
                              catch {
                                  setCopyError(true);
                              }
                          }, children: context.t('issue.copy') }), copyError && (0, jsx_runtime_1.jsx)("span", { role: "alert", children: context.t('common.copyFailed') })] })] });
  }

  }),
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.IssueSettings = IssueSettings;
  const jsx_runtime_1 = require("react/jsx-runtime");
  const react_1 = require("react");
  const RemoteSettings_tsx_1 = require(9);
  const issue_linking_ts_1 = require(17);
  const styles_ts_1 = require(5);
  function IssueDialog({ rules, commits, t, remove, close }) {
      const modal = (0, RemoteSettings_tsx_1.useGraphDialog)();
      const rule = rules.local ?? rules.global;
      const [detected] = (0, react_1.useState)(() => rule || remove ? '' : (0, issue_linking_ts_1.detectIssueRegex)(commits));
      const [showDetection, setShowDetection] = (0, react_1.useState)(!!detected);
      const [issue, setIssue] = (0, react_1.useState)(rule?.issue ?? detected);
      const [url, setUrl] = (0, react_1.useState)(rule?.url ?? '');
      const [global, setGlobal] = (0, react_1.useState)(!rules.local && !!rules.global);
      const [error, setError] = (0, react_1.useState)();
      const title = error?.title ?? t(remove ? (rules.local ? (rules.global ? 'issue.removeOverride' : 'issue.removeLocal') : 'issue.removeGlobal')
          : rule ? 'issue.editTitle' : 'issue.addTitle');
      function submit() {
          if (error) {
              setError(undefined);
              setShowDetection(false);
              return;
          }
          const next = { issue: issue.trim(), url: url.trim() };
          if (!remove) {
              setIssue(next.issue);
              setUrl(next.url);
              const invalid = (0, issue_linking_ts_1.validateIssueRule)(next);
              if (invalid) {
                  setError({ title: t(invalid.kind === 'url' ? 'issue.invalidUrl' : 'issue.invalidRegex'),
                      message: invalid.kind === 'syntax' ? invalid.message : t(invalid.kind === 'group' ? 'issue.groupRequired' : 'issue.placeholderRequired') });
                  return;
              }
          }
          try {
              rules.save(remove ? null : next, global);
              close();
          }
          catch (reason) {
              setError({ title: t('issue.saveFailed'), message: String(reason) });
          }
      }
      return (0, jsx_runtime_1.jsx)("dialog", { ref: modal, className: styles_ts_1.css.dialog, "data-issue-dialog": true, "aria-label": title, onKeyDown: event => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing && event.target instanceof Element && !event.target.closest('button')) {
                  event.preventDefault();
                  event.currentTarget.querySelector('form')?.requestSubmit();
              }
          }, onCancel: event => { event.preventDefault(); close(); }, children: (0, jsx_runtime_1.jsxs)("form", { className: styles_ts_1.css.dialogForm, onSubmit: event => { event.preventDefault(); submit(); }, children: [(0, jsx_runtime_1.jsx)("strong", { className: styles_ts_1.css.dialogTitle, children: title }), (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.dialogBody, children: error ? (0, jsx_runtime_1.jsx)("span", { role: "alert", children: error.message }) : !remove && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("span", { children: t('issue.example') }), (0, jsx_runtime_1.jsx)("code", { children: '#(\\d+) → https://github.com/mhutchie/repo/issues/$1' }), showDetection && (0, jsx_runtime_1.jsx)("i", { children: t('issue.detected') }), (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogField, children: [t('issue.regex'), (0, jsx_runtime_1.jsx)("input", { autoFocus: true, title: t('issue.regexHelp'), type: "text", value: issue, onChange: e => setIssue(e.target.value) })] }), (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogField, children: [t('issue.url'), (0, jsx_runtime_1.jsx)("input", { title: t('issue.urlHelp'), type: "text", value: url, onChange: e => setUrl(e.target.value) })] }), (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogCheck, title: t('issue.globalHelp'), children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: global, onChange: e => setGlobal(e.target.checked) }), t('issue.global')] })] }) }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogActions, children: [(0, jsx_runtime_1.jsx)("button", { type: "submit", children: t(error ? 'issue.back' : remove ? 'issue.yesRemove' : 'issue.save') }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: close, children: t(error ? 'remote.dismiss' : 'filter.cancel') })] })] }) });
  }
  function IssueSettings(props) {
      const { rules, t } = props;
      const rule = rules.local ?? rules.global;
      const [dialog, setDialog] = (0, react_1.useState)();
      return (0, jsx_runtime_1.jsxs)("section", { className: "dsh-git-graph-remote-settings", "data-issue-settings": true, children: [(0, jsx_runtime_1.jsx)("h3", { children: t('issue.title') }), rule ? (0, jsx_runtime_1.jsx)("table", { children: (0, jsx_runtime_1.jsx)("tbody", { children: ['issue', 'url'].map(key => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: t(key === 'issue' ? 'issue.regex' : 'issue.url') }), (0, jsx_runtime_1.jsx)("td", { title: rule[key], children: rule[key] })] }, key)) }) }) : (0, jsx_runtime_1.jsx)("p", { children: t('issue.description') }), (0, jsx_runtime_1.jsx)("button", { className: styles_ts_1.css.secondaryButton, onClick: () => setDialog('edit'), children: t(rule ? 'issue.edit' : 'issue.add') }), rule && (0, jsx_runtime_1.jsx)("button", { className: styles_ts_1.css.secondaryButton, onClick: () => setDialog('remove'), children: t('issue.remove') }), dialog && (0, jsx_runtime_1.jsx)(IssueDialog, { ...props, remove: dialog === 'remove', close: () => setDialog(undefined) })] });
  }

  }),
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.expandEmoji = expandEmoji;
  exports.messageTokens = messageTokens;
  exports.MessageText = MessageText;
  exports.RichMessage = RichMessage;
  const jsx_runtime_1 = require("react/jsx-runtime");
  const react_1 = require("react");
  const IssueLink_tsx_1 = require(18);
  const issue_linking_ts_1 = require(17);
  const styles_ts_1 = require(5);
  /** A deliberately small, inert emoji shortcode map (no HTML is ever parsed). */
  const EMOJI = {
      rocket: '🚀', sparkles: '✨', tada: '🎉', fire: '🔥', bug: '🐛', warning: '⚠️',
      white_check_mark: '✅', heavy_check_mark: '✔️', x: '❌', memo: '📝', package: '📦',
      lock: '🔒', key: '🔑', wrench: '🔧', hammer: '🔨', eyes: '👀', heart: '❤️',
      '+1': '👍', '-1': '👎', smile: '😄', thinking: '🤔', zap: '⚡',
  };
  function expandEmoji(text) {
      return text.replace(/:([a-z0-9_+-]+):/gu, (raw, name) => EMOJI[name.toLocaleLowerCase()] ?? raw);
  }
  /** A bounded inline subset: the source is always text, never executable HTML. */
  function messageTokens(text) {
      const source = expandEmoji(text);
      const tokens = [];
      const pattern = /\\[\\*_`]|`([^`\n]+)`|\*\*([^\n]+?)\*\*|__([^\n]+?)__|\*([^*\n]+?)\*|(?<![\p{L}\p{N}])_([^_\n]+?)_(?![\p{L}\p{N}])|https?:\/\/[^\s<>`]+/gu;
      let start = 0;
      for (const match of source.matchAll(pattern)) {
          if (match.index > start)
              tokens.push({ kind: 'text', value: source.slice(start, match.index) });
          const raw = match[0];
          if (raw.startsWith('\\'))
              tokens.push({ kind: 'text', value: raw.slice(1) });
          else if (match[1] !== undefined)
              tokens.push({ kind: 'code', value: match[1] });
          else if (match[2] !== undefined || match[3] !== undefined)
              tokens.push({ kind: 'strong', value: match[2] ?? match[3] ?? '' });
          else if (match[4] !== undefined || match[5] !== undefined)
              tokens.push({ kind: 'em', value: match[4] ?? match[5] ?? '' });
          else {
              let url = raw.replace(/[.,;:!?]+$/u, '');
              // Keep balanced URL parentheses, but leave surrounding prose punctuation.
              for (const [open, close] of [['(', ')'], ['[', ']'], ['{', '}']]) {
                  while (url.endsWith(close) && url.split(close).length > url.split(open).length)
                      url = url.slice(0, -1);
              }
              tokens.push({ kind: 'link', value: url });
              if (url.length < raw.length)
                  tokens.push({ kind: 'text', value: raw.slice(url.length) });
          }
          start = match.index + raw.length;
      }
      if (start < source.length)
          tokens.push({ kind: 'text', value: source.slice(start) });
      return tokens;
  }
  function inlineMessage(text, renderText = value => value, depth = 0) {
      if (depth >= 4)
          return renderText(text);
      return messageTokens(text).map((token, index) => {
          if (token.kind === 'link')
              return (0, jsx_runtime_1.jsx)("a", { href: token.value, target: "_blank", rel: "noopener noreferrer", children: token.value }, index);
          if (token.kind === 'code')
              return (0, jsx_runtime_1.jsx)("code", { children: token.value }, index);
          if (token.kind === 'strong')
              return (0, jsx_runtime_1.jsx)("strong", { children: inlineMessage(token.value, renderText, depth + 1) }, index);
          if (token.kind === 'em')
              return (0, jsx_runtime_1.jsx)("em", { children: inlineMessage(token.value, renderText, depth + 1) }, index);
          return (0, jsx_runtime_1.jsx)(react_1.Fragment, { children: renderText(token.value) }, index);
      });
  }
  /** Match each original line before emoji/Markdown processing. The temporary
   * markers keep a matched label intact inside surrounding bold or italic text. */
  function MessageText({ text, formatted = false, subject = false, markdown = formatted }) {
      const rule = (0, react_1.useContext)(IssueLink_tsx_1.IssueContext)?.rule;
      const plain = (value) => subject ? value : expandEmoji(value);
      if (!rule)
          return formatted ? inlineMessage(text) : plain(text);
      return text.split('\n').map((line, index) => {
          const candidates = (0, issue_linking_ts_1.issueMatches)(line, rule);
          // The original formatter reserves inline code and (outside the graph
          // subject column) explicit URL ranges before matching issue numbers.
          const reserved = [
              ...(markdown ? line.matchAll(/`+([^`\n]+)`+/gu) : []),
              ...(!subject ? line.matchAll(/https?:\/\/\S+[^,.?!'":;\s]/gu) : []),
          ];
          const links = candidates.filter(link => !reserved.some(m => m.index < link.end && m.index + m[0].length > link.start));
          let content;
          if (!links.length)
              content = formatted ? inlineMessage(line) : plain(line);
          else {
              // Choose a separator absent from the source, including pasted control characters.
              let separator = '\u0000';
              while (line.includes(separator))
                  separator += '\u0000';
              let masked = '', cursor = 0;
              links.forEach((link, i) => {
                  masked += line.slice(cursor, link.start) + separator + i + separator;
                  cursor = link.end;
              });
              masked += line.slice(cursor);
              const restore = (value) => value.split(separator).map((part, i) => {
                  if (i % 2 === 0)
                      return part;
                  const link = links[Number(part)];
                  return (0, jsx_runtime_1.jsx)(IssueLink_tsx_1.IssueLink, { href: link.href, label: link.label }, link.start);
              });
              content = formatted ? inlineMessage(masked, restore) : restore(plain(masked));
          }
          return (0, jsx_runtime_1.jsxs)(react_1.Fragment, { children: [index > 0 && '\n', content] }, index);
      });
  }
  function RichMessage({ text, formatted, markdown = formatted }) {
      return (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.detailBody, "data-rich-message": formatted, children: (0, jsx_runtime_1.jsx)(MessageText, { text: text, formatted: formatted, markdown: markdown }) });
  }

  }),
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.diffBlocks = diffBlocks;
  /** Weighted sequence alignment. A gap preserves the opposite side's line numbers. */
  function align(m, n, score) {
      const width = n + 1;
      const table = new Float64Array((m + 1) * width);
      const paired = new Uint8Array(table.length);
      for (let a = m - 1; a >= 0; a--) {
          for (let b = n - 1; b >= 0; b--) {
              const k = a * width + b;
              const skip = Math.max(table[k + width], table[k + 1]);
              const weight = score(a, b);
              const match = weight + table[k + width + 1];
              table[k] = Math.max(skip, match);
              // Prefer the common prefix when repeated characters have equal scores.
              if (weight > 0 && match >= skip)
                  paired[k] = 1;
          }
      }
      const result = [];
      for (let a = 0, b = 0; a < m && b < n;) {
          const k = a * width + b;
          if (paired[k])
              result.push([a++, b++]);
          else if (table[k + width] >= table[k + 1])
              a++;
          else
              b++;
      }
      return result;
  }
  function differences(text, matching) {
      const ranges = [];
      let cursor = 0, offset = 0;
      for (const index of [...matching, text.length]) {
          const start = offset;
          while (cursor < index)
              offset += text[cursor++].length;
          if (offset > start)
              ranges.push([start, offset]);
          offset += text[cursor++]?.length ?? 0;
      }
      return ranges;
  }
  function tokens(text) {
      return new Set(text.slice(0, 256).match(/[\p{L}\p{N}_]+|[^\s]/gu));
  }
  function diffBlocks(lines) {
      const blocks = [];
      let budget = 600_000;
      for (let i = 0; i < lines.length;) {
          if (lines[i].type === 'context') {
              const cell = { line: lines[i++], edits: [] };
              blocks.push([[cell, cell]]);
              continue;
          }
          const old = [];
          const next = [];
          while (i < lines.length && lines[i].type !== 'context') {
              const line = lines[i++];
              const side = line.type === 'added' ? next : old;
              side.push({ line, edits: [] });
          }
          const rows = [];
          let l = 0, r = 0;
          const pair = () => {
              const a = old[l++], b = next[r++];
              rows.push([a, b]);
              const size = a.line.content.length * b.line.content.length;
              if (size === 0 || size > 65000 || size > budget)
                  return;
              budget -= size;
              const x = Array.from(a.line.content), y = Array.from(b.line.content);
              const matches = align(x.length, y.length, (i, j) => x[i] === y[j] ? 1 : 0);
              a.edits = differences(x, matches.map(([p]) => p));
              b.edits = differences(y, matches.map(([, q]) => q));
          };
          const gap = (a, b) => {
              while (l < a && r < b)
                  pair();
              while (l < a)
                  rows.push([old[l++], undefined]);
              while (r < b)
                  rows.push([undefined, next[r++]]);
          };
          const cost = old.length * next.length;
          if (cost > 1 && cost <= 10000 && cost <= budget) {
              budget -= cost;
              const left = old.map(cell => tokens(cell.line.content));
              const right = next.map(cell => tokens(cell.line.content));
              const matches = align(old.length, next.length, (i, j) => {
                  const x = left[i], y = right[j];
                  let common = 0;
                  for (const key of x)
                      if (y.has(key))
                          common++;
                  const similarity = 2 * common / (x.size + y.size || 1);
                  return similarity < .35 ? 0 : similarity ** 2;
              });
              for (const [a, b] of matches) {
                  gap(a, b);
                  pair();
              }
          }
          gap(old.length, next.length);
          blocks.push(rows);
      }
      return blocks;
  }

  }),
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.syntaxLanguage = syntaxLanguage;
  exports.highlightedLine = highlightedLine;
  const jsx_runtime_1 = require("react/jsx-runtime");
  const react_1 = require("react");
  /** A very small, dependency-free syntax tokenizer for the diff view. */
  const LANGUAGES = {
      ts: ['export', 'import', 'from', 'const', 'let', 'var', 'function', 'class', 'interface', 'type', 'extends', 'implements', 'return', 'if', 'else', 'for', 'while', 'new', 'async', 'await', 'throw', 'try', 'catch', 'finally', 'true', 'false', 'null', 'undefined', 'readonly', 'public', 'private', 'protected', 'static'],
      js: ['export', 'import', 'from', 'const', 'let', 'var', 'function', 'class', 'extends', 'return', 'if', 'else', 'for', 'while', 'new', 'async', 'await', 'throw', 'try', 'catch', 'finally', 'true', 'false', 'null', 'undefined'],
      py: ['def', 'class', 'import', 'from', 'return', 'if', 'elif', 'else', 'for', 'while', 'try', 'except', 'finally', 'with', 'as', 'lambda', 'True', 'False', 'None', 'async', 'await'],
      sh: ['if', 'then', 'else', 'fi', 'for', 'in', 'do', 'done', 'case', 'esac', 'function', 'export', 'local', 'return'],
      css: [],
      json: ['true', 'false', 'null'],
  };
  const EXTENSIONS = {
      ts: 'ts', tsx: 'ts', mts: 'ts', cts: 'ts', js: 'js', jsx: 'js', mjs: 'js', cjs: 'js',
      py: 'py', sh: 'sh', bash: 'sh', zsh: 'sh', css: 'css', scss: 'css', less: 'css', json: 'json',
  };
  function syntaxLanguage(path) {
      const name = path.split(/[\\/]/u).at(-1)?.toLocaleLowerCase() ?? '';
      const ext = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1) : name;
      return EXTENSIONS[ext];
  }
  const TOKEN = /(\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][\w$]*\b)/gu;
  /** Tokenize one diff line. The returned nodes concatenate to exactly `text`. */
  function highlightedLine(path, text) {
      const language = syntaxLanguage(path);
      if (language === undefined || text.length === 0)
          return text;
      const keywords = new Set(LANGUAGES[language] ?? []);
      const nodes = [];
      let cursor = 0;
      for (const match of text.matchAll(TOKEN)) {
          const index = match.index;
          if (index > cursor)
              nodes.push((0, jsx_runtime_1.jsx)(react_1.Fragment, { children: text.slice(cursor, index) }, `p${cursor}`));
          const raw = match[0];
          let className;
          if (raw.startsWith('//') || raw.startsWith('#') || raw.startsWith('/*'))
              className = 'syntaxComment';
          else if (/^["'`]/u.test(raw))
              className = 'syntaxString';
          else if (/^\d/u.test(raw))
              className = 'syntaxNumber';
          else if (keywords.has(raw))
              className = 'syntaxKeyword';
          nodes.push(className === undefined
              ? (0, jsx_runtime_1.jsx)(react_1.Fragment, { children: raw }, `t${index}`)
              : (0, jsx_runtime_1.jsx)("span", { className: className, "data-syntax-token": className.slice(6).toLocaleLowerCase(), children: raw }, `t${index}`));
          cursor = index + raw.length;
      }
      if (cursor < text.length)
          nodes.push((0, jsx_runtime_1.jsx)(react_1.Fragment, { children: text.slice(cursor) }, `p${cursor}`));
      return (0, jsx_runtime_1.jsx)(jsx_runtime_1.Fragment, { children: nodes });
  }

  }),
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.DiffBody = DiffBody;
  const jsx_runtime_1 = require("react/jsx-runtime");
  const react_1 = require("react");
  const diff_model_ts_1 = require(21);
  const highlight_tsx_1 = require(22);
  const styles_ts_1 = require(5);
  function renderText(path, cell, matches) {
      const text = cell.line.content;
      if (!matches.length && !cell.edits.length)
          return (0, highlight_tsx_1.highlightedLine)(path, text);
      const parts = [];
      let cursor = 0;
      for (const [start, end] of matches.length ? matches : cell.edits) {
          if (cursor < start)
              parts.push(text.slice(cursor, start));
          parts.push(matches.length
              ? (0, jsx_runtime_1.jsx)("mark", { "data-hit": true, children: text.slice(start, end) }, start)
              : (0, jsx_runtime_1.jsx)("span", { className: "gg-edit", children: text.slice(start, end) }, start));
          cursor = end;
      }
      parts.push(text.slice(cursor));
      return parts;
  }
  function DiffHunkHeader({ header, label, expand }) {
      const range = header.match(/^@@ -\d+(?:,\d+)? \+\d+(?:,\d+)? @@/)?.[0] ?? header;
      const context = header.slice(range.length);
      return (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.hunkHeader, title: header, children: [(0, jsx_runtime_1.jsx)("span", { children: range }), context && (0, jsx_runtime_1.jsx)("span", { children: context }), expand && (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.linkButton, title: label, "aria-label": label, onClick: expand, children: "\u2195" })] });
  }
  function DiffBody({ diff, path = diff.path, layout, t, context, expand }) {
      const viewer = (0, react_1.useRef)(null);
      const anchor = (0, react_1.useRef)();
      const [query, setQuery] = (0, react_1.useState)('');
      const [hit, setHit] = (0, react_1.useState)(0);
      const [change, setChange] = (0, react_1.useState)(-1);
      const split = layout === 'split';
      function requestContext(lines) {
          const root = viewer.current;
          if (root) {
              const top = root.getBoundingClientRect().top;
              const visible = Array.from(root.querySelectorAll('[data-line-key]'))
                  .find(el => el.getBoundingClientRect().top >= top + 24);
              if (visible?.dataset.lineKey)
                  anchor.current = { line: visible.dataset.lineKey, offset: visible.getBoundingClientRect().top - top };
          }
          expand(lines);
      }
      const more = () => requestContext(Math.min(500, context === 3 ? 13 : context * 2));
      (0, react_1.useLayoutEffect)(() => {
          const root = viewer.current;
          const saved = anchor.current;
          if (!root || !saved)
              return;
          anchor.current = undefined;
          const el = root.querySelector('[data-line-key="' + saved.line + '"]');
          if (el)
              root.scrollTop += el.getBoundingClientRect().top - root.getBoundingClientRect().top - saved.offset;
      }, [diff]);
      const hunks = (0, react_1.useMemo)(() => diff.hunks.map(h => ({ header: h.header, blocks: (0, diff_model_ts_1.diffBlocks)(h.lines) })), [diff]);
      const changes = hunks.reduce((n, h) => n + h.blocks.filter(block => block[0]?.[0]?.line.type !== 'context').length, 0);
      const search = (0, react_1.useMemo)(() => {
          const results = new Map();
          let count = 0;
          if (query) {
              const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu');
              for (const h of hunks)
                  for (const block of h.blocks)
                      for (const row of block)
                          for (const cell of row) {
                              if (!cell || results.has(cell))
                                  continue;
                              const ranges = [];
                              for (const match of cell.line.content.matchAll(pattern)) {
                                  ranges.push([match.index, match.index + match[0].length]);
                                  count++;
                              }
                              results.set(cell, ranges);
                          }
          }
          return { results, count };
      }, [hunks, query]);
      const scroll = (el) => {
          const root = viewer.current;
          if (!root || !el)
              return;
          root.scrollTop += el.getBoundingClientRect().top - root.getBoundingClientRect().top - Math.min(80, root.clientHeight / 3);
      };
      (0, react_1.useLayoutEffect)(() => {
          const hits = viewer.current?.querySelectorAll('[data-hit]');
          const current = hits?.[hit];
          if (!current)
              return;
          current.setAttribute('data-current', '');
          scroll(current);
          return () => current.removeAttribute('data-current');
      }, [hit, search, layout]);
      function jump(step) {
          const next = change < 0 ? (step > 0 ? 0 : changes - 1) : (change + step + changes) % changes;
          setChange(next);
          scroll(viewer.current?.querySelectorAll('[data-change-block]')[next]);
      }
      const moveHit = (step) => {
          if (search.count)
              setHit((hit + step + search.count) % search.count);
      };
      const line = (cell, side, key) => {
          if (!cell)
              return (0, jsx_runtime_1.jsx)("div", { className: "gg-gap", "aria-hidden": "true" }, key);
          const { type, oldLine, newLine } = cell.line;
          const marks = search.results.get(cell) ?? [];
          return (0, jsx_runtime_1.jsxs)("div", { "data-line-key": oldLine + ':' + newLine, className: styles_ts_1.css.diffLine + ' ' + (type === 'added' ? styles_ts_1.css.diffAdded : type === 'removed' ? styles_ts_1.css.diffRemoved : styles_ts_1.css.diffContext), "data-diff-type": type, children: [side !== 'new' && (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.diffLineNo, children: oldLine ?? '' }), side !== 'old' && (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.diffLineNo, children: newLine ?? '' }), (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.diffMarker, children: type === 'added' ? '+' : type === 'removed' ? '−' : ' ' }), (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.diffContent, children: side === 'new' && type === 'context' && marks.length
                          ? (0, highlight_tsx_1.highlightedLine)(path, cell.line.content) : renderText(path, cell, marks) })] }, key);
      };
      const button = (label, icon, action, disabled = false) => (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.iconButton, onClick: action, title: label, "aria-label": label, disabled: disabled, children: icon });
      return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("div", { className: "gg-diff-tools", children: [(0, jsx_runtime_1.jsx)("input", { type: "search", "data-diff-search": true, "aria-label": t('details.searchDiff'), placeholder: t('details.searchDiff'), value: query, onChange: event => { setQuery(event.target.value); setHit(0); }, onKeyDown: event => {
                              if (event.key === 'Enter') {
                                  event.preventDefault();
                                  moveHit(event.shiftKey ? -1 : 1);
                              }
                              if (event.key === 'Escape') {
                                  setQuery('');
                                  setHit(0);
                              }
                          } }), query && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("span", { role: "status", children: [search.count ? hit + 1 : 0, "/", search.count] }), button(t('details.prevHit'), '↑', () => moveHit(-1), !search.count), button(t('details.nextHit'), '↓', () => moveHit(1), !search.count)] }), (0, jsx_runtime_1.jsxs)("span", { className: "gg-diff-steps", children: [button(t('details.prevChange'), '‹', () => jump(-1), !changes), (0, jsx_runtime_1.jsxs)("span", { children: [change < 0 ? '–' : change + 1, "/", changes] }), button(t('details.nextChange'), '›', () => jump(1), !changes)] }), (0, jsx_runtime_1.jsxs)("button", { type: "button", className: styles_ts_1.css.linkButton, title: t('details.expand'), "aria-label": t('details.expand'), disabled: context >= 500, onClick: more, children: ["\u00B1", context] }), context > 3 && button(t('details.collapseContext'), '↺', () => requestContext(3))] }), (0, jsx_runtime_1.jsxs)("div", { ref: viewer, tabIndex: 0, className: styles_ts_1.css.diffViewer, "data-diff-viewer": true, "data-diff-layout": layout, "data-syntax-language": (0, highlight_tsx_1.syntaxLanguage)(path), children: [(0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.diffHeader, "aria-hidden": "true", children: [(0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.diffLineNo, children: t('diff.old') }), (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.diffLineNo, children: t('diff.new') }), !split && (0, jsx_runtime_1.jsx)("span", { children: t('diff.content') })] }), (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.diffBody, children: hunks.map((hunk, index) => (0, jsx_runtime_1.jsxs)(react_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(DiffHunkHeader, { header: hunk.header, label: t('details.expand'), expand: context < 500 ? more : undefined }), hunk.blocks.map((block, i) => {
                                      const unchanged = block[0]?.[0]?.line.type === 'context';
                                      if (unchanged && !split)
                                          return line(block[0]?.[0], 'both', i);
                                      return (0, jsx_runtime_1.jsx)("div", { "data-change-block": unchanged ? undefined : '', children: split ? block.map(([a, b], j) => (0, jsx_runtime_1.jsxs)("div", { className: "gg-pair", children: [line(a, 'old', 0), line(b, 'new', 1)] }, j)) : (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [block.map(([a], j) => a && line(a, 'both', j)), block.map(([, b], j) => b && line(b, 'both', j))] }) }, i);
                                  })] }, index)) })] })] });
  }

  }),
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.TextContext = void 0;
  exports.FileSource = FileSource;
  exports.MetadataStrip = MetadataStrip;
  exports.GitGraphView = GitGraphView;
  const jsx_runtime_1 = require("react/jsx-runtime");
  const Workspace_tsx_1 = require(7);
  const SettingsPanel_tsx_1 = require(10);
  const react_1 = require("react");
  const domain_ts_1 = require(1);
  const graph_layout_ts_1 = require(11);
  const settings_ts_1 = require(8);
  const repository_preferences_ts_1 = require(12);
  const file_review_ts_1 = require(13);
  const presentation_ts_1 = require(14);
  const avatars_ts_1 = require(15);
  const build_info_ts_1 = require(16);
  const IssueLink_tsx_1 = require(18);
  const IssueSettings_tsx_1 = require(19);
  const issue_linking_ts_1 = require(17);
  const RichMessage_tsx_1 = require(20);
  const DiffBody_tsx_1 = require(23);
  const styles_ts_1 = require(5);
  const RemoteSettings_tsx_1 = require(9);
  const NO_COMMITS = [];
  /** Share the slot-owned translator with the nested detail and diff panels. */
  exports.TextContext = (0, react_1.createContext)(undefined);
  function queryKey(request) {
      return JSON.stringify(request);
  }
  function useText() {
      const t = (0, react_1.useContext)(exports.TextContext);
      if (t === undefined)
          throw new Error('Git Graph locale provider is missing');
      return t;
  }
  const BranchMenuContext = (0, react_1.createContext)(undefined);
  const BranchCheckoutContext = (0, react_1.createContext)(undefined);
  const TrackingCheckoutContext = (0, react_1.createContext)(undefined);
  const FileMenuContext = (0, react_1.createContext)(undefined);
  const TagOpenContext = (0, react_1.createContext)(undefined);
  const TagMenuContext = (0, react_1.createContext)(undefined);
  const StashOpenContext = (0, react_1.createContext)(undefined);
  const MENU_WIDTH = 192;
  const MENU_ITEM_HEIGHT = 32;
  const FLOATING_MARGIN = 8;
  /** Convert an event position into a small fixed menu that never leaves the viewport. */
  function floatingPoint(x, y, width, height) {
      const viewportWidth = typeof window === 'undefined' ? 0 : window.innerWidth || document.documentElement.clientWidth;
      const viewportHeight = typeof window === 'undefined' ? 0 : window.innerHeight || document.documentElement.clientHeight;
      return {
          left: Math.max(FLOATING_MARGIN, Math.min(x, viewportWidth - width - FLOATING_MARGIN)),
          top: Math.max(FLOATING_MARGIN, Math.min(y, viewportHeight - height - FLOATING_MARGIN)),
      };
  }
  /** A graph label proposes a target; openBranchMenu confirms it against the snapshot. */
  function branchForRef(ref, hash, currentBranch) {
      if (ref.kind === 'tag')
          return undefined;
      return {
          name: ref.name,
          hash,
          kind: ref.kind === 'head' ? 'local' : 'remote',
          isCurrent: ref.kind === 'head' && ref.name === currentBranch,
      };
  }
  /** Only branch targets opt into the context menu; tags and commit rows keep native behavior. */
  function branchMenuHandlers(open, branch, fallback) {
      if (open === undefined || branch === undefined)
          return undefined;
      const openAt = (source, point) => {
          if (!open(branch, source, point, fallback))
              return false;
          source.focus();
          return true;
      };
      return {
          onContextMenu: event => {
              const box = event.currentTarget.getBoundingClientRect();
              if (!openAt(event.currentTarget, event.clientX === 0 && event.clientY === 0
                  ? { x: box.left, y: box.bottom }
                  : { x: event.clientX, y: event.clientY }))
                  return;
              event.preventDefault();
              event.stopPropagation();
          },
          onKeyDown: event => {
              if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10'))
                  return;
              const box = event.currentTarget.getBoundingClientRect();
              if (!openAt(event.currentTarget, { x: box.left, y: box.bottom }))
                  return;
              event.preventDefault();
              event.stopPropagation();
          },
      };
  }
  /** Tag labels keep left-click details and gain only the explicit push menu. */
  function tagMenuHandlers(open, name, commitHash, fallback) {
      if (open === undefined || name === undefined)
          return undefined;
      const openAt = (source, point) => {
          if (!open(name, commitHash, source, point, fallback))
              return false;
          source.focus();
          return true;
      };
      return {
          onContextMenu: event => {
              event.preventDefault();
              event.stopPropagation();
              const box = event.currentTarget.getBoundingClientRect();
              openAt(event.currentTarget, event.clientX === 0 && event.clientY === 0
                  ? { x: box.left, y: box.bottom }
                  : { x: event.clientX, y: event.clientY });
          },
          onKeyDown: event => {
              if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10'))
                  return;
              event.preventDefault();
              event.stopPropagation();
              const box = event.currentTarget.getBoundingClientRect();
              openAt(event.currentTarget, { x: box.left, y: box.bottom });
          },
      };
  }
  function shortHash(hash) {
      return hash.slice(0, 8);
  }
  /** Read the stable Remote error code without depending on an Error subclass. */
  function remoteErrorCode(value) {
      return typeof value === 'object' && value !== null && 'code' in value
          && typeof value.code === 'string'
          ? value.code : undefined;
  }
  function formatDate(value) {
      const date = new Date(value);
      return Number.isNaN(date.valueOf()) ? value : date.toLocaleString();
  }
  function formatDateValue(value, format) {
      const date = new Date(value);
      if (Number.isNaN(date.valueOf()))
          return value;
      if (format === 'full')
          return date.toLocaleString();
      if (format === 'local')
          return date.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', weekday: 'short' });
      return date.toLocaleDateString();
  }
  /** Upstream default: remote.pushDefault, then origin, then the first configured remote. */
  function defaultPushRemote(remotes, pushDefault) {
      if (pushDefault !== null && remotes.includes(pushDefault))
          return pushDefault;
      if (remotes.includes('origin'))
          return 'origin';
      return remotes[0] ?? null;
  }
  function refMatches(commit, filter) {
      return filter === 'all' || commit.refs.some(ref => ref.kind === filter);
  }
  function revealGraphRow(panel, hash) {
      const row = panel?.querySelector(`[data-commit-hash="${hash}"]`);
      if (panel === null || row == null)
          return null;
      const bounds = panel.getBoundingClientRect();
      const target = row.getBoundingClientRect();
      // Keep the sticky header clear and leave the graph's horizontal position alone.
      const top = bounds.top + 36;
      if (target.top < top)
          panel.scrollTop += target.top - top;
      else if (target.bottom > bounds.bottom)
          panel.scrollTop += target.bottom - bounds.bottom;
      return row;
  }
  /** One clipboard behavior for hashes, paths and refs, including denied access. */
  function CopyButton({ value, label, iconOnly = false, className, children, hint, onContextMenu, onKeyDown, onDoubleClick, onClick, branch, copy = true, tagRef, stashRef }) {
      const t = useText();
      const [state, setState] = (0, react_1.useState)('idle');
      (0, react_1.useEffect)(() => { setState('idle'); }, [value]);
      (0, react_1.useEffect)(() => {
          if (state === 'idle')
              return;
          const timer = setTimeout(() => setState('idle'), 2500);
          return () => clearTimeout(timer);
      }, [state]);
      const feedback = state === 'copied' ? t('common.copied') : state === 'failed' ? t('common.copyFailed') : undefined;
      const buttonClass = iconOnly
          ? `${styles_ts_1.css.copyIconButton}${className === undefined ? '' : ` ${className}`}`
          : className ?? styles_ts_1.css.secondaryButton;
      return (0, jsx_runtime_1.jsx)("button", { type: "button", className: buttonClass, title: feedback ?? hint ?? `${label} · ${value}`, "aria-label": label, "data-copy-state": state, "data-branch-ref": branch === undefined ? undefined : (0, domain_ts_1.branchRef)(branch), "data-tag-ref": tagRef, "data-stash-ref": stashRef, "data-stash-selector": stashRef ? value : undefined, onContextMenu: onContextMenu, onKeyDown: onKeyDown, onDoubleClick: onDoubleClick, onClick: event => {
              event.stopPropagation();
              if (onClick !== undefined) {
                  event.preventDefault();
                  onClick();
                  return;
              }
              if (!copy) {
                  // A double-click is a checkout gesture, not a clipboard gesture. Both
                  // preceding click events are stopped here so the commit row stays put.
                  event.preventDefault();
                  return;
              }
              void (async () => {
                  try {
                      await navigator.clipboard.writeText(value);
                      setState('copied');
                  }
                  catch {
                      setState('failed');
                  }
              })();
          }, children: iconOnly ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("svg", { viewBox: "0 0 16 16", width: "14", height: "14", fill: "none", stroke: "currentColor", strokeWidth: "1.3", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: state === 'copied' ? (0, jsx_runtime_1.jsx)("path", { d: "m3 8 3 3 7-7" }) : state === 'failed' ? (0, jsx_runtime_1.jsx)("path", { d: "m4 4 8 8m0-8-8 8" }) : (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("rect", { x: "5.5", y: "5.5", width: "7", height: "8", rx: "1" }), (0, jsx_runtime_1.jsx)("path", { d: "M10.5 5.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h2" })] }) }), (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.visuallyHidden, "aria-live": "polite", children: feedback })] }) : (0, jsx_runtime_1.jsx)("span", { "aria-live": "polite", children: feedback ?? children ?? label }) });
  }
  /**
   * Branch actions for graph labels, details refs and list rows. It is
   * deliberately not a copy of the top-bar dropdown: the source label can live in
   * a wrapping row, so a fixed, measured surface is clamped inside the viewport
   * instead of inheriting row clipping.
   */
  function BranchContextMenu({ menu, canCheckout, canTrack, canRename, onFetchBranch, onMerge, onPullBranch, onPushBranch, filterActive, checkoutPending, onFocus, onCheckout, onTrack, onRename, onFilter, onCopy, onClose }) {
      const t = useText();
      const ws = (0, react_1.useContext)(Workspace_tsx_1.Actions);
      const root = (0, react_1.useRef)(null);
      const firstItem = (0, react_1.useRef)(null);
      const estimatedHeight = 12 + (3 + Number(!!ws?.settings?.remotes.length) + Number(!!ws && menu.branch.kind === 'local' && !menu.branch.isCurrent) + (canCheckout ? 1 : 0) + (canTrack ? 1 : 0) + (canRename ? 1 : 0) + (onFetchBranch ? 1 : 0) + (onPushBranch ? 1 : 0) + (onPullBranch ? 1 : 0) + (onMerge ? 1 : 0)) * MENU_ITEM_HEIGHT;
      const [position, setPosition] = (0, react_1.useState)(() => floatingPoint(menu.point.x + 2, menu.point.y + 2, MENU_WIDTH, estimatedHeight));
      (0, react_1.useLayoutEffect)(() => {
          const box = root.current?.getBoundingClientRect();
          setPosition(floatingPoint(menu.point.x + 2, menu.point.y + 2, box?.width === undefined || box.width === 0 ? MENU_WIDTH : box.width, box?.height === undefined || box.height === 0 ? estimatedHeight : box.height));
      }, [menu, estimatedHeight]);
      (0, react_1.useLayoutEffect)(() => { firstItem.current?.focus(); }, []);
      const focusSource = () => {
          const target = menu.source.isConnected ? menu.source
              : menu.fallback?.isConnected === true ? menu.fallback
                  : null;
          target?.focus();
      };
      const closeToSource = () => {
          focusSource();
          onClose(false);
      };
      // Capture phase also sees clicks that a sibling dropdown would otherwise use
      // to close itself. Restore only when the click left focus on the body; a real
      // external control keeps the browser's own focus.
      (0, react_1.useEffect)(() => {
          const onPointerDown = (event) => {
              if (event.target instanceof Node && root.current?.contains(event.target) === true)
                  return;
              onClose(false);
              window.setTimeout(() => {
                  if (document.activeElement === null || document.activeElement === document.body)
                      focusSource();
              }, 0);
          };
          document.addEventListener('mousedown', onPointerDown, true);
          return () => document.removeEventListener('mousedown', onPointerDown, true);
      }, [menu, onClose]);
      (0, react_1.useEffect)(() => {
          const onResize = () => onClose(true);
          window.addEventListener('resize', onResize);
          return () => window.removeEventListener('resize', onResize);
      }, [onClose]);
      const onKeyDown = (event) => {
          // The graph's global keys must not move the selected commit under an open menu.
          event.stopPropagation();
          const items = Array.from(root.current?.querySelectorAll('[role="menuitem"]') ?? []);
          // The key event starts on the focused command; prefer that target so the
          // same frame cannot re-read a focus change as the starting position.
          const index = items.findIndex(item => item === event.target || item === document.activeElement);
          if (event.key === 'Tab') {
              // Let the browser continue from the restored trigger, so one Tab leaves
              // the menu and lands on the actual next/previous control.
              closeToSource();
              return;
          }
          if (event.key === 'Escape') {
              event.preventDefault();
              closeToSource();
              return;
          }
          if (items.length === 0)
              return;
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              const step = event.key === 'ArrowDown' ? 1 : -1;
              const next = index < 0
                  ? (step > 0 ? 0 : items.length - 1)
                  : (index + step + items.length) % items.length;
              items[next]?.focus();
              return;
          }
          if (event.key === 'Home' || event.key === 'End') {
              event.preventDefault();
              items[event.key === 'Home' ? 0 : items.length - 1]?.focus();
          }
      };
      return ((0, jsx_runtime_1.jsxs)("div", { ref: root, className: styles_ts_1.css.contextMenu, role: "menu", "aria-label": t('branch.menuAria', { name: menu.aliasName ?? menu.branch.name }), "data-git-graph-context-menu": true, "data-branch-menu": true, "data-branch-kind": menu.branch.kind, "data-branch-name": menu.branch.name, style: { left: position.left, top: position.top }, onKeyDown: onKeyDown, children: [(0, jsx_runtime_1.jsx)("button", { ref: firstItem, type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-branch-action": "focus", "data-menu-action": "focus", onClick: onFocus, children: t('branch.focusAndLocate') }), canCheckout && (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-branch-action": "checkout", disabled: checkoutPending, onClick: onCheckout, children: checkoutPending ? t('branch.checkoutPendingShort') : t('branch.checkout') }), canTrack && (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-branch-action": "track", disabled: checkoutPending, onClick: onTrack, children: t('branch.trackCheckout') }), onFetchBranch && (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-branch-action": "fetch-local", disabled: checkoutPending, onClick: onFetchBranch, children: t('remote.fetchBranch') }), canRename && (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-branch-action": "rename", disabled: checkoutPending, onClick: onRename, children: t('branch.rename') }), ws && menu.branch.kind === 'local' && !menu.branch.isCurrent && (0, jsx_runtime_1.jsxs)("button", { role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-branch-action": "delete", disabled: checkoutPending, onClick: () => { onClose(true); ws.open({ action: 'inspect', branch: menu.branch.name, hash: menu.branch.hash }); }, children: [t('ws.delete'), "\u2026"] }), !!ws?.settings?.remotes.length && (0, jsx_runtime_1.jsxs)("button", { role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-branch-action": "pr", onClick: () => { onClose(true); ws.open({ action: 'pr', branch: menu.branch.name }); }, children: [t('ws.pr'), "\u2026"] }), onMerge && (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-branch-action": "merge", disabled: checkoutPending, onClick: onMerge, children: t('remote.merge') }), onPullBranch && (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-branch-action": "pull", disabled: checkoutPending, onClick: onPullBranch, children: t('remote.pullBranch') }), onPushBranch && (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-branch-action": "push", disabled: checkoutPending, onClick: onPushBranch, children: t('remote.pushBranch') }), (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-branch-action": "filter", onClick: onFilter, children: filterActive ? t('branch.filterRemove') : t('branch.filterAdd') }), (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-branch-action": "copy", "data-menu-action": "copy", onClick: () => {
                      onClose(true);
                      void onCopy();
                  }, children: t('branch.copyName') })] }));
  }
  const CHECKOUT_CONFIRMATION_KEY = 'dsh-git-graph.alwaysAcceptCheckoutCommit';
  function acceptsCommitCheckout() {
      try {
          return window.localStorage.getItem(CHECKOUT_CONFIRMATION_KEY) === 'true';
      }
      catch {
          return false;
      }
  }
  function CheckoutCommitDialog({ hash, onCancel, onConfirm }) {
      const t = useText();
      const modal = (0, react_1.useRef)(null);
      const [alwaysAccept, setAlwaysAccept] = (0, react_1.useState)(false);
      // Native modal ownership traps keyboard focus and keeps other DSH panes inert.
      (0, react_1.useLayoutEffect)(() => {
          const dialog = modal.current;
          dialog?.showModal();
          return () => dialog?.close();
      }, []);
      return (0, jsx_runtime_1.jsx)("dialog", { ref: modal, className: styles_ts_1.css.dialog, "aria-label": t('commit.checkout'), "data-checkout-commit-dialog": true, onKeyDown: event => event.stopPropagation(), onCancel: event => { event.preventDefault(); onCancel(); }, children: (0, jsx_runtime_1.jsxs)("form", { className: styles_ts_1.css.dialogForm, onSubmit: event => { event.preventDefault(); onConfirm(alwaysAccept); }, children: [(0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.dialogTitle, children: t('commit.checkout') }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogBody, children: [(0, jsx_runtime_1.jsx)("p", { children: t('commit.checkoutPrompt', { hash: shortHash(hash) }) }), (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogCheck, children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: alwaysAccept, onChange: event => setAlwaysAccept(event.target.checked) }), t('commit.alwaysAccept')] })] }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogActions, children: [(0, jsx_runtime_1.jsx)("button", { type: "button", autoFocus: true, className: styles_ts_1.css.secondaryButton, onClick: onCancel, children: t('tag.pushCancel') }), (0, jsx_runtime_1.jsx)("button", { type: "submit", className: styles_ts_1.css.primaryButton, children: t('commit.confirmCheckout') })] })] }) });
  }
  /**
   * Commit commands share one menu for a row and its SVG node. Opening never
   * selects the target, copies, or starts a read; copy targets the menu commit
   * and comparison always uses the still-selected commit as the baseline.
   */
  function CommitContextMenu({ menu, compareAvailable, compareWorkingAvailable, showCopyHash, showCopySubject, showCompare, showCompareWorking, showHide, onCopyHash, onCopySubject, onCompare, onCompareWorking, onHide, onAddTag, onCreateBranch, onCherryPick, onRevert, onMerge, onCheckoutCommit, alwaysAccept, writePending, onClose }) {
      const t = useText();
      const root = (0, react_1.useRef)(null);
      const firstItem = (0, react_1.useRef)(null);
      const itemCount = 2 + Number(!!onCherryPick) + Number(!!onRevert) + Number(onMerge !== undefined) + Number(onCheckoutCommit !== undefined) + (showCopyHash ? 1 : 0) + (showCopySubject ? 1 : 0) + (showCompare && compareAvailable ? 1 : 0)
          + (showCompareWorking && compareWorkingAvailable ? 1 : 0) + (showHide ? 1 : 0);
      const addTagFirst = !showCopyHash && !showCopySubject
          && !(showCompare && compareAvailable) && !(showCompareWorking && compareWorkingAvailable) && !showHide;
      const [position, setPosition] = (0, react_1.useState)(() => floatingPoint(menu.point.x + 2, menu.point.y + 2, MENU_WIDTH, 12 + itemCount * MENU_ITEM_HEIGHT));
      (0, react_1.useLayoutEffect)(() => {
          const box = root.current?.getBoundingClientRect();
          setPosition(floatingPoint(menu.point.x + 2, menu.point.y + 2, box?.width === undefined || box.width === 0 ? MENU_WIDTH : box.width, box?.height === undefined || box.height === 0 ? 12 + itemCount * MENU_ITEM_HEIGHT : box.height));
      }, [menu, itemCount]);
      (0, react_1.useLayoutEffect)(() => { firstItem.current?.focus({ preventScroll: true }); }, []);
      const focusSource = () => {
          if (menu.source.isConnected)
              menu.source.focus?.();
          else
              menu.fallback?.focus();
      };
      const closeToSource = () => {
          focusSource();
          onClose(false);
      };
      (0, react_1.useEffect)(() => {
          const onPointerDown = (event) => {
              if (event.target instanceof Node && root.current?.contains(event.target) === true)
                  return;
              onClose(false);
              window.setTimeout(() => {
                  if (document.activeElement === null || document.activeElement === document.body)
                      focusSource();
              }, 0);
          };
          const onResize = () => closeToSource();
          document.addEventListener('mousedown', onPointerDown, true);
          window.addEventListener('resize', onResize);
          return () => {
              document.removeEventListener('mousedown', onPointerDown, true);
              window.removeEventListener('resize', onResize);
          };
      }, [onClose]);
      const onKeyDown = (event) => {
          event.stopPropagation();
          const items = Array.from(root.current?.querySelectorAll('[role="menuitem"]') ?? []);
          const index = items.findIndex(item => item === event.target || item === document.activeElement);
          if (event.key === 'Tab') {
              closeToSource();
              return;
          }
          if (event.key === 'Escape') {
              event.preventDefault();
              closeToSource();
              return;
          }
          if (items.length === 0)
              return;
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              const step = event.key === 'ArrowDown' ? 1 : -1;
              const next = index < 0 ? (step > 0 ? 0 : items.length - 1) : (index + step + items.length) % items.length;
              items[next]?.focus();
              return;
          }
          if (event.key === 'Home' || event.key === 'End') {
              event.preventDefault();
              items[event.key === 'Home' ? 0 : items.length - 1]?.focus();
          }
      };
      const runCopy = (copy) => {
          onClose(true);
          void copy();
      };
      return ((0, jsx_runtime_1.jsxs)("div", { ref: root, className: styles_ts_1.css.contextMenu, role: "menu", "aria-label": t('commit.menuAria', { subject: menu.commit.subject }), "data-git-graph-context-menu": true, "data-commit-menu": true, "data-commit-hash": menu.commit.hash, style: { left: position.left, top: position.top }, onKeyDown: onKeyDown, children: [showCopyHash && (0, jsx_runtime_1.jsx)("button", { ref: firstItem, type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-commit-action": "copy-hash", onClick: () => runCopy(onCopyHash), children: t('commit.copyHash') }), showCopySubject && (0, jsx_runtime_1.jsx)("button", { ref: showCopyHash ? undefined : firstItem, type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-commit-action": "copy-subject", onClick: () => runCopy(onCopySubject), children: t('commit.copySubject') }), showCompare && compareAvailable && (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-commit-action": "compare", onClick: () => {
                      onClose(true);
                      onCompare();
                  }, children: t('commit.compareWithSelected') }), showCompareWorking && compareWorkingAvailable && (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-compare-working-tree": true, "data-commit-action": "compare-working-tree", onClick: () => {
                      onClose(true);
                      onCompareWorking();
                  }, children: t('commit.compareWorkingTree') }), (0, jsx_runtime_1.jsx)("button", { ref: addTagFirst ? firstItem : undefined, type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-commit-action": "add-tag", "data-tag-action": "create", onClick: () => {
                      onClose(false);
                      onAddTag();
                  }, children: t('commit.addTag') }), (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-commit-action": "create-branch", onClick: () => {
                      onClose(false);
                      onCreateBranch();
                  }, children: t('commit.createBranch') }), onCheckoutCommit && (0, jsx_runtime_1.jsxs)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-commit-action": "checkout", disabled: writePending, onClick: () => { onClose(false); onCheckoutCommit(); }, children: [t('commit.checkout'), alwaysAccept ? '' : '…'] }), onCherryPick && (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-commit-action": "cherryPick", disabled: writePending, onClick: () => { onClose(false); onCherryPick(); }, children: t('remote.cherryPick') }), onRevert && (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-commit-action": "revert", disabled: writePending, onClick: () => { onClose(false); onRevert(); }, children: t('remote.revert') }), onMerge && (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-commit-action": "merge", disabled: writePending, onClick: () => { onClose(false); onMerge(); }, children: t('remote.merge') }), showHide && (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-commit-action": "hide", onClick: () => {
                      onClose(true);
                      onHide();
                  }, children: t('commit.hideObject') })] }));
  }
  /** One command on a graph tag label. Left-click details stay untouched. */
  function TagContextMenu({ menu, hasRemotes, onAction, onClose }) {
      const t = useText();
      const items = [];
      if (menu.tag.annotated)
          items.push('details');
      items.push('delete');
      if (hasRemotes)
          items.push('push');
      items.push('archive', 'copy');
      return (0, jsx_runtime_1.jsx)(ReferenceMenu, { menu: menu, label: t('tag.menuAria', { name: menu.tag.name }), attributes: { 'data-tag-menu': '', 'data-tag-name': menu.tag.name, 'data-tag-object': menu.tag.objectHash }, onClose: onClose, items: items.map(action => ({ action, label: t(`tag.${action}Menu`), separator: action === 'archive',
              run: () => { onClose(action === 'copy' || action === 'details'); onAction(action); } })), kind: "tag" });
  }
  function ReferenceMenu({ menu, label, items, kind, attributes, onClose }) {
      const root = (0, react_1.useRef)(null);
      const firstItem = (0, react_1.useRef)(null);
      const [position, setPosition] = (0, react_1.useState)(() => floatingPoint(menu.point.x + 2, menu.point.y + 2, MENU_WIDTH, 12 + MENU_ITEM_HEIGHT));
      (0, react_1.useLayoutEffect)(() => {
          const box = root.current?.getBoundingClientRect();
          setPosition(floatingPoint(menu.point.x + 2, menu.point.y + 2, box?.width === undefined || box.width === 0 ? MENU_WIDTH : box.width, box?.height === undefined || box.height === 0 ? 12 + MENU_ITEM_HEIGHT : box.height));
      }, [menu]);
      (0, react_1.useLayoutEffect)(() => { firstItem.current?.focus({ preventScroll: true }); }, []);
      const focusSource = () => {
          if (menu.source.isConnected)
              menu.source.focus();
          else
              menu.fallback?.focus();
      };
      const closeToSource = () => {
          focusSource();
          onClose(false);
      };
      (0, react_1.useEffect)(() => {
          const onPointerDown = (event) => {
              if (event.target instanceof Node && root.current?.contains(event.target) === true)
                  return;
              onClose(false);
              window.setTimeout(() => {
                  if (document.activeElement === null || document.activeElement === document.body)
                      focusSource();
              }, 0);
          };
          const onResize = () => closeToSource();
          document.addEventListener('mousedown', onPointerDown, true);
          window.addEventListener('resize', onResize);
          return () => {
              document.removeEventListener('mousedown', onPointerDown, true);
              window.removeEventListener('resize', onResize);
          };
      }, [onClose]);
      const onKeyDown = (event) => {
          event.stopPropagation();
          if (event.key === 'Tab') {
              closeToSource();
              return;
          }
          if (event.key === 'Escape') {
              event.preventDefault();
              closeToSource();
              return;
          }
          const buttons = Array.from(event.currentTarget.querySelectorAll('button'));
          const index = buttons.findIndex(button => button === event.target || button === document.activeElement);
          const next = event.key === 'ArrowDown' ? index + 1 : event.key === 'ArrowUp' ? index - 1
              : event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : undefined;
          if (next === undefined)
              return;
          event.preventDefault();
          buttons[(next + buttons.length) % buttons.length]?.focus();
      };
      return ((0, jsx_runtime_1.jsx)("div", { ref: root, className: styles_ts_1.css.contextMenu, role: "menu", "aria-label": label, "data-git-graph-context-menu": true, ...attributes, style: { left: position.left, top: position.top }, onKeyDown: onKeyDown, children: items.map((item, index) => (0, jsx_runtime_1.jsxs)(react_1.Fragment, { children: [item.separator && (0, jsx_runtime_1.jsx)("hr", { role: "separator" }), (0, jsx_runtime_1.jsx)("button", { ref: index === 0 ? firstItem : undefined, type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-tag-action": kind === 'tag' ? item.action : undefined, "data-stash-action": kind === 'stash' ? item.action : undefined, onClick: item.run, children: item.label })] }, item.action)) }));
  }
  /** Commands for a changed-file row; every operation uses this row's exact side. */
  function FileTimeline({ file, read, close, locate }) {
      const t = useText();
      const dialog = (0, react_1.useRef)(null);
      const [limit, setLimit] = (0, react_1.useState)(50);
      const [page, setPage] = (0, react_1.useState)();
      const [error, setError] = (0, react_1.useState)();
      const [loading, setLoading] = (0, react_1.useState)(true);
      (0, react_1.useLayoutEffect)(() => {
          const el = dialog.current;
          el?.showModal();
          return () => el?.close();
      }, []);
      (0, react_1.useEffect)(() => {
          const controller = new AbortController();
          setLoading(true);
          void read({ fileHistory: file, maxCommits: limit, all: false }, controller.signal).then(result => {
              if (controller.signal.aborted)
                  return;
              if (result.ok)
                  setPage(result.value);
              else
                  setError(result.error.message);
          }).catch((e) => {
              if (!controller.signal.aborted)
                  setError(String(e));
          }).finally(() => { if (!controller.signal.aborted)
              setLoading(false); });
          return () => controller.abort();
      }, [file, read, limit]);
      return (0, jsx_runtime_1.jsxs)("dialog", { ref: dialog, className: styles_ts_1.css.dialog, "data-file-timeline": true, "aria-label": t('details.timeline'), onCancel: close, children: [(0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.dialogTitle, children: t('details.timeline') }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogBody, children: [(0, jsx_runtime_1.jsxs)("code", { children: [file.path, " \u00B7 ", shortHash(file.hash)] }), page?.commits.map(commit => (0, jsx_runtime_1.jsxs)("button", { type: "button", "data-timeline-hash": commit.hash, onClick: () => { close(); locate(commit.hash); }, children: [(0, jsx_runtime_1.jsx)("strong", { children: commit.subject || t('common.noSubject') }), (0, jsx_runtime_1.jsxs)("span", { children: [shortHash(commit.hash), " \u00B7 ", commit.author, " \u00B7 ", formatDate(commit.date)] })] }, commit.hash)), loading && (0, jsx_runtime_1.jsx)("div", { role: "status", children: t('details.loading') }), error && (0, jsx_runtime_1.jsx)("div", { role: "alert", children: error }), page?.commits.length === 0 && (0, jsx_runtime_1.jsx)("p", { children: t('details.historyEmpty') }), page?.hasMore && (limit < domain_ts_1.MAX_COMMITS
                          ? (0, jsx_runtime_1.jsx)("button", { className: styles_ts_1.css.linkButton, type: "button", disabled: loading, onClick: () => setLimit(Math.min(limit + 50, domain_ts_1.MAX_COMMITS)), children: t('details.moreHistory') })
                          : (0, jsx_runtime_1.jsx)("span", { children: t('history.limit', { limit }) }))] }), (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.dialogActions, children: (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: close, children: t('common.close') }) })] });
  }
  function FileContextMenu({ menu, canOpenExternal, onDiff, onHistory, onVersion, onTimeline, onCompareWorking, onOpenWorking, onOpenExternal, onCopyRelative, onCopyAbsolute, onClose }) {
      const t = useText();
      const root = (0, react_1.useRef)(null);
      const firstItem = (0, react_1.useRef)(null);
      const versions = !!(0, react_1.useContext)(Workspace_tsx_1.Actions) && !!(menu.historyHash || menu.hash || menu.baseHash);
      const itemCount = 6 + (versions ? 2 : 0) + Number(canOpenExternal) + Number(menu.review !== undefined);
      const [position, setPosition] = (0, react_1.useState)(() => floatingPoint(menu.point.x + 2, menu.point.y + 2, MENU_WIDTH + 48, 12 + itemCount * MENU_ITEM_HEIGHT));
      (0, react_1.useLayoutEffect)(() => {
          const box = root.current?.getBoundingClientRect();
          setPosition(floatingPoint(menu.point.x + 2, menu.point.y + 2, box?.width === undefined || box.width === 0 ? MENU_WIDTH + 48 : box.width, box?.height === undefined || box.height === 0 ? 12 + itemCount * MENU_ITEM_HEIGHT : box.height));
      }, [menu]);
      (0, react_1.useLayoutEffect)(() => { firstItem.current?.focus({ preventScroll: true }); }, []);
      const focusSource = () => {
          if (menu.source.isConnected)
              menu.source.focus();
          else
              menu.fallback?.focus();
      };
      const closeToSource = () => {
          focusSource();
          onClose(false);
      };
      (0, react_1.useEffect)(() => {
          const onPointerDown = (event) => {
              if (event.target instanceof Node && root.current?.contains(event.target) === true)
                  return;
              onClose(false);
              window.setTimeout(() => {
                  if (document.activeElement === null || document.activeElement === document.body)
                      focusSource();
              }, 0);
          };
          const onResize = () => closeToSource();
          document.addEventListener('mousedown', onPointerDown, true);
          window.addEventListener('resize', onResize);
          return () => {
              document.removeEventListener('mousedown', onPointerDown, true);
              window.removeEventListener('resize', onResize);
          };
      }, [onClose]);
      const onKeyDown = (event) => {
          event.stopPropagation();
          const items = Array.from(root.current?.querySelectorAll('[role="menuitem"]') ?? []);
          const index = items.findIndex(item => item === event.target || item === document.activeElement);
          if (event.key === 'Tab') {
              closeToSource();
              return;
          }
          if (event.key === 'Escape') {
              event.preventDefault();
              closeToSource();
              return;
          }
          if (items.length === 0)
              return;
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              const step = event.key === 'ArrowDown' ? 1 : -1;
              items[index < 0 ? (step > 0 ? 0 : items.length - 1) : (index + step + items.length) % items.length]?.focus();
          }
          else if (event.key === 'Home' || event.key === 'End') {
              event.preventDefault();
              items[event.key === 'Home' ? 0 : items.length - 1]?.focus();
          }
      };
      const run = (action) => { onClose(true); action(); };
      return ((0, jsx_runtime_1.jsxs)("div", { ref: root, className: `${styles_ts_1.css.contextMenu} ${styles_ts_1.css.fileMenu}`, role: "menu", "aria-label": t('file.menuAria', { path: menu.change.newPath }), "data-git-graph-context-menu": true, "data-file-menu": true, "data-file-path": menu.change.newPath, style: { left: position.left, top: position.top }, onKeyDown: onKeyDown, children: [(0, jsx_runtime_1.jsx)("button", { ref: firstItem, type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-file-action": "diff", onClick: () => run(onDiff), children: t('file.menu.diff') }), (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-file-action": "history", onClick: () => run(onHistory), children: t('file.menu.history') }), versions && ['blame', 'preview'].map(action => (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-file-action": action, onClick: () => run(() => onVersion(action)), children: t(action === 'blame' ? 'ws.blame' : 'ws.restore') }, action)), (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-file-action": "timeline", onClick: () => run(onTimeline), children: t('details.timeline') }), (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-file-action": "compare-working", onClick: () => run(onCompareWorking), children: t('file.menu.compareWorking') }), (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-file-action": "open-working", onClick: () => run(onOpenWorking), children: t('file.menu.openWorking') }), canOpenExternal && (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-file-action": "open-external", onClick: () => run(onOpenExternal), children: t('file.menu.openExternal') }), menu.review !== undefined && (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-file-action": "review", onClick: () => run(() => menu.review?.mark(!menu.review.reviewed)), children: t(menu.review.reviewed ? 'review.markPending' : 'review.markReviewed') }), (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-file-action": "copy-relative", onClick: () => run(onCopyRelative), children: t('file.menu.copyRelative') }), (0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", tabIndex: -1, className: styles_ts_1.css.contextMenuItem, "data-file-action": "copy-absolute", onClick: () => run(onCopyAbsolute), children: t('file.menu.copyAbsolute') })] }));
  }
  /** Prefer the bare remote short name, then avoid replacing an existing local branch. */
  function defaultTrackingName(ref, branches, remotes) {
      const name = (0, domain_ts_1.remoteTrackingNameFromRef)(ref) ?? '';
      const remote = [...remotes].sort((left, right) => right.length - left.length)
          .find(candidate => name.startsWith(`${candidate}/`));
      const base = (remote === undefined ? name : name.slice(remote.length + 1)).replaceAll('/', '-');
      const safe = base.length > 0 && base !== 'HEAD' && !base.endsWith('-HEAD') ? base : 'tracking-branch';
      const local = (candidate) => (0, domain_ts_1.localBranchRefFromName)(candidate) !== null
          && branches.some(branch => branch.kind === 'local' && branch.name === candidate);
      if (!local(safe))
          return safe;
      const stem = `${remote === undefined ? 'remote' : remote.replaceAll('/', '-')}-${safe}`;
      let candidate = stem;
      let suffix = 2;
      while (local(candidate) || (0, domain_ts_1.localBranchRefFromName)(candidate) === null) {
          candidate = `${stem}-${suffix}`;
          suffix += 1;
      }
      return candidate;
  }
  /**
   * A confirmation, not a write on open. It shows the exact remote ref and local
   * target, permits a rename, and offers the existing same-name branch as an
   * explicit choice that never rewrites that branch or its upstream.
   */
  function TrackingCheckoutDialog({ branch, branches, remotes, pending, error, onCancel, onSubmit }) {
      const t = useText();
      const root = (0, react_1.useRef)(null);
      const nameRef = (0, react_1.useRef)(null);
      const [localName, setLocalName] = (0, react_1.useState)(() => defaultTrackingName((0, domain_ts_1.branchRef)(branch), branches, remotes));
      const [useExisting, setUseExisting] = (0, react_1.useState)(false);
      const localRef = (0, domain_ts_1.localBranchRefFromName)(localName);
      const existing = localRef === null ? undefined
          : branches.find(candidate => candidate.kind === 'local' && (0, domain_ts_1.branchRef)(candidate) === localRef);
      const effectiveExisting = useExisting && existing !== undefined;
      const remoteName = (0, domain_ts_1.remoteTrackingNameFromRef)((0, domain_ts_1.branchRef)(branch)) ?? branch.name;
      (0, react_1.useEffect)(() => { nameRef.current?.focus(); nameRef.current?.select(); }, []);
      (0, react_1.useEffect)(() => {
          if (existing === undefined)
              setUseExisting(false);
      }, [existing]);
      const onKeyDown = (event) => {
          if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              if (!pending)
                  onCancel();
              return;
          }
          if (event.key !== 'Tab')
              return;
          const focusable = Array.from(root.current?.querySelectorAll('button:not(:disabled), input:not(:disabled)') ?? []);
          if (focusable.length === 0)
              return;
          const index = focusable.findIndex(item => item === document.activeElement);
          const next = event.shiftKey ? (index <= 0 ? focusable.length - 1 : index - 1) : (index + 1) % focusable.length;
          event.preventDefault();
          focusable[next]?.focus();
      };
      const submit = () => {
          if (pending || localRef === null)
              return;
          onSubmit({
              ref: (0, domain_ts_1.branchRef)(branch),
              localBranch: localName,
              expectedHash: branch.hash,
              mode: effectiveExisting ? 'existing' : 'create',
          });
      };
      return ((0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.dialogBackdrop, onMouseDown: event => {
              if (event.target === event.currentTarget && !pending)
                  onCancel();
          }, children: (0, jsx_runtime_1.jsxs)("div", { ref: root, className: styles_ts_1.css.dialog, role: "dialog", "aria-modal": "true", "aria-label": t('tracking.aria'), "data-tracking-checkout": true, "data-tracking-ref": (0, domain_ts_1.branchRef)(branch), "data-tracking-pending": pending, onKeyDown: onKeyDown, children: [(0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.dialogTitle, children: t('tracking.title') }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogBody, children: [(0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogField, children: [(0, jsx_runtime_1.jsx)("span", { children: t('tracking.remoteRef') }), (0, jsx_runtime_1.jsx)("code", { className: styles_ts_1.css.trackingRef, "data-tracking-remote-ref": true, children: (0, domain_ts_1.branchRef)(branch) })] }), (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogField, children: [(0, jsx_runtime_1.jsx)("span", { children: t('tracking.localName') }), (0, jsx_runtime_1.jsx)("input", { ref: nameRef, type: "text", value: localName, disabled: pending, "aria-label": t('tracking.localName'), "data-tracking-local-name": true, onChange: event => setLocalName(event.target.value) })] }), existing !== undefined && ((0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogCheck, children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: useExisting, disabled: pending, "data-tracking-existing": true, onChange: event => setUseExisting(event.target.checked) }), (0, jsx_runtime_1.jsx)("span", { children: t('tracking.existing', { name: localName }) })] })), (0, jsx_runtime_1.jsx)("p", { className: styles_ts_1.css.sheetNote, children: effectiveExisting
                                  ? t('tracking.existingHint', { name: localName })
                                  : t('tracking.createHint', { name: localName, upstream: remoteName }) }), existing !== undefined && !effectiveExisting && (0, jsx_runtime_1.jsx)("p", { className: styles_ts_1.css.sheetNote, role: "status", children: t('tracking.nameOccupied', { name: localName }) }), pending && (0, jsx_runtime_1.jsx)("p", { className: styles_ts_1.css.sheetNote, role: "status", children: t('tracking.pending') }), error !== undefined && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.dialogError, role: "alert", "data-tracking-error": true, children: t('tracking.failed', { message: error }) })] }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogActions, children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, disabled: pending, onClick: onCancel, children: t('tracking.cancel') }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.primaryButton, disabled: pending || localRef === null, "data-tracking-submit": true, onClick: submit, children: effectiveExisting ? t('tracking.selectExisting') : t('tracking.create') })] })] }) }));
  }
  /**
   * Create one local branch at the commit that opened the menu. The form carries
   * the exact session repository and full commit hash captured on open; the Host
   * re-resolves both before writing. Keep the native form (Enter works) but stop
   * an IME confirmation key from submitting a half-composed branch name.
   */
  function CreateBranchDialog({ dialog, pending, error, onCancel, onSubmit }) {
      const t = useText();
      const root = (0, react_1.useRef)(null);
      const nameRef = (0, react_1.useRef)(null);
      const composing = (0, react_1.useRef)(false);
      const compositionGuardUntil = (0, react_1.useRef)(0);
      const [branchName, setBranchName] = (0, react_1.useState)('');
      const [checkout, setCheckout] = (0, react_1.useState)(false);
      const nameId = 'dsh-git-graph-create-branch-name';
      const checkoutId = 'dsh-git-graph-create-branch-checkout';
      (0, react_1.useEffect)(() => { nameRef.current?.focus(); nameRef.current?.select(); }, []);
      const onKeyDown = (event) => {
          if (event.key === 'Enter' && (event.nativeEvent.isComposing || composing.current
              || event.nativeEvent.keyCode === 229 || Date.now() < compositionGuardUntil.current)) {
              event.preventDefault();
              event.stopPropagation();
              return;
          }
          if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              if (!pending)
                  onCancel();
              return;
          }
          if (event.key !== 'Tab')
              return;
          const focusable = Array.from(root.current?.querySelectorAll('button:not(:disabled), input:not(:disabled)') ?? []);
          if (focusable.length === 0)
              return;
          const index = focusable.findIndex(item => item === document.activeElement);
          const next = event.shiftKey ? (index <= 0 ? focusable.length - 1 : index - 1) : (index + 1) % focusable.length;
          event.preventDefault();
          focusable[next]?.focus();
      };
      const submit = (event) => {
          event.preventDefault();
          if (pending || composing.current || Date.now() < compositionGuardUntil.current)
              return;
          const name = branchName.trim();
          if (name.length === 0)
              return;
          onSubmit({ commitHash: dialog.commit.hash, branchName: name, checkout });
      };
      return ((0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.dialogBackdrop, onMouseDown: event => {
              if (event.target === event.currentTarget && !pending)
                  onCancel();
          }, children: (0, jsx_runtime_1.jsx)("div", { ref: root, className: styles_ts_1.css.dialog, role: "dialog", "aria-modal": "true", "aria-label": t('createBranch.aria'), "data-create-branch": true, "data-create-branch-hash": dialog.commit.hash, "data-create-branch-repository": dialog.repositoryPath, "data-create-branch-pending": pending, onKeyDown: onKeyDown, children: (0, jsx_runtime_1.jsxs)("form", { className: styles_ts_1.css.dialogForm, onSubmit: submit, "data-create-branch-form": true, onCompositionStart: () => { composing.current = true; }, onCompositionEnd: () => {
                      composing.current = false;
                      // Some IMEs emit the form submit in the same task as compositionend.
                      compositionGuardUntil.current = Date.now() + 50;
                  }, children: [(0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.dialogTitle, id: "dsh-git-graph-create-branch-title", children: t('createBranch.title') }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogBody, children: [(0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogField, children: [(0, jsx_runtime_1.jsx)("span", { children: t('createBranch.repository') }), (0, jsx_runtime_1.jsx)("code", { className: styles_ts_1.css.trackingRef, "data-create-branch-repository-label": true, title: dialog.repositoryPath, children: dialog.repositoryLabel })] }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogField, children: [(0, jsx_runtime_1.jsx)("span", { children: t('createBranch.commit') }), (0, jsx_runtime_1.jsx)("code", { className: styles_ts_1.css.trackingRef, "data-create-branch-commit": true, title: dialog.commit.hash, children: shortHash(dialog.commit.hash) })] }), (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogField, htmlFor: nameId, children: [(0, jsx_runtime_1.jsx)("span", { children: t('createBranch.name') }), (0, jsx_runtime_1.jsx)("input", { ref: nameRef, id: nameId, type: "text", value: branchName, disabled: pending, "aria-label": t('createBranch.name'), "data-create-branch-name": true, onChange: event => setBranchName(event.target.value) })] }), (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogCheck, htmlFor: checkoutId, children: [(0, jsx_runtime_1.jsx)("input", { id: checkoutId, type: "checkbox", checked: checkout, disabled: pending, "data-create-branch-checkout": true, onChange: event => setCheckout(event.target.checked) }), (0, jsx_runtime_1.jsx)("span", { children: t('createBranch.checkout') })] }), (0, jsx_runtime_1.jsx)("p", { className: styles_ts_1.css.sheetNote, children: checkout ? t('createBranch.checkoutHint') : t('createBranch.createHint') }), pending && (0, jsx_runtime_1.jsx)("p", { className: styles_ts_1.css.sheetNote, role: "status", "data-create-branch-pending-label": true, children: t('createBranch.pending') }), error !== undefined && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.dialogError, role: "alert", "data-create-branch-error": true, children: t('createBranch.failed', { message: error }) })] }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogActions, children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, disabled: pending, "data-create-branch-cancel": true, onClick: onCancel, children: t('createBranch.cancel') }), (0, jsx_runtime_1.jsx)("button", { type: "submit", className: styles_ts_1.css.primaryButton, disabled: pending || branchName.trim().length === 0, "data-create-branch-submit": true, children: t('createBranch.create') })] })] }) }) }));
  }
  /**
   * Create one tag at the commit that opened the menu. The repository, commit and
   * full hash are fixed on open; defaults and push options come from the selected
   * repository's Git config. A collision is a second explicit confirmation that
   * keeps every form value intact when the user chooses another name.
   *
   * Adapted from mhutchie/vscode-git-graph (MIT), web/main.ts addTagAction at
   * 881a9e613045bacbbadf8940f6b6c5b8bd699335.
   */
  function AddTagDialog({ dialog, collision, pending, error, onCancel, onSubmit, onOverwrite, onRename }) {
      const t = useText();
      const root = (0, react_1.useRef)(null);
      const nameRef = (0, react_1.useRef)(null);
      const composing = (0, react_1.useRef)(false);
      const compositionGuardUntil = (0, react_1.useRef)(0);
      const typeEdited = (0, react_1.useRef)(false);
      const pushEdited = (0, react_1.useRef)(false);
      const [tagName, setTagName] = (0, react_1.useState)('');
      const [tagType, setTagType] = (0, react_1.useState)(dialog.config.dialogAddTagType);
      const [message, setMessage] = (0, react_1.useState)('');
      const initialPush = dialog.remotes.length === 0 ? null
          : dialog.config.dialogAddTagPushToRemote ? defaultPushRemote(dialog.remotes, dialog.config.pushDefault) : null;
      const [pushRemote, setPushRemote] = (0, react_1.useState)(initialPush ?? '');
      const pushRemoteRef = (0, react_1.useRef)(initialPush ?? '');
      const nameId = 'dsh-git-graph-add-tag-name';
      const typeId = 'dsh-git-graph-add-tag-type';
      const messageId = 'dsh-git-graph-add-tag-message';
      const pushId = 'dsh-git-graph-add-tag-push';
      const multipleRemotes = dialog.remotes.length > 1;
      const selectedPush = dialog.remotes.includes(pushRemote) ? pushRemote : null;
      const currentPushRemote = () => dialog.remotes.includes(pushRemoteRef.current)
          ? pushRemoteRef.current : null;
      (0, react_1.useEffect)(() => { nameRef.current?.focus(); nameRef.current?.select(); }, []);
      // Metadata is read in parallel with the graph. If it lands after the dialog
      // opened, apply the repository-bound defaults unless the user already chose.
      (0, react_1.useEffect)(() => {
          if (!typeEdited.current)
              setTagType(dialog.config.dialogAddTagType);
      }, [dialog.config.dialogAddTagType]);
      (0, react_1.useEffect)(() => {
          if (pushEdited.current)
              return;
          const next = dialog.remotes.length === 0 ? '' : dialog.config.dialogAddTagPushToRemote
              ? defaultPushRemote(dialog.remotes, dialog.config.pushDefault) ?? '' : '';
          pushRemoteRef.current = next;
          setPushRemote(next);
      }, [dialog.config.dialogAddTagPushToRemote, dialog.config.pushDefault, dialog.remotes]);
      const onKeyDown = (event) => {
          if (event.key === 'Enter' && (event.nativeEvent.isComposing || composing.current
              || event.nativeEvent.keyCode === 229 || Date.now() < compositionGuardUntil.current)) {
              event.preventDefault();
              event.stopPropagation();
              return;
          }
          if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              if (!pending)
                  onCancel();
              return;
          }
          if (event.key !== 'Tab')
              return;
          const focusable = Array.from(root.current?.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)') ?? []);
          if (focusable.length === 0)
              return;
          const index = focusable.findIndex(item => item === document.activeElement);
          const next = event.shiftKey ? (index <= 0 ? focusable.length - 1 : index - 1) : (index + 1) % focusable.length;
          event.preventDefault();
          focusable[next]?.focus();
      };
      const submit = (event) => {
          event.preventDefault();
          if (collision !== undefined || pending || composing.current || Date.now() < compositionGuardUntil.current
              || tagName.length === 0)
              return;
          const annotated = tagType === 'annotated';
          // Native select/checkbox state is authoritative at submit time, including
          // immediately after a select change and before a collision re-render.
          const control = root.current?.querySelector('[data-add-tag-push]');
          if (control instanceof HTMLSelectElement && dialog.remotes.includes(control.value)) {
              pushRemoteRef.current = control.value;
          }
          else if (control instanceof HTMLInputElement && control.checked && dialog.remotes[0] !== undefined) {
              pushRemoteRef.current = dialog.remotes[0];
          }
          else {
              pushRemoteRef.current = '';
          }
          onSubmit({
              commitHash: dialog.commit.hash,
              tagName,
              annotated,
              ...(annotated ? { message } : {}),
              // The push target is deliberately not part of addTag. The parent first
              // reads the created tag from Git, then calls the separate push operation.
          }, currentPushRemote());
      };
      return ((0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.dialogBackdrop, onMouseDown: event => {
              if (event.target === event.currentTarget && !pending)
                  onCancel();
          }, children: (0, jsx_runtime_1.jsx)("div", { ref: root, className: styles_ts_1.css.dialog, role: "dialog", "aria-modal": "true", "aria-label": t('addTag.aria'), "data-add-tag": true, "data-create-tag": true, "data-add-tag-hash": dialog.commit.hash, "data-add-tag-repository": dialog.repositoryPath, "data-add-tag-pending": pending, onKeyDown: onKeyDown, children: (0, jsx_runtime_1.jsxs)("form", { className: styles_ts_1.css.dialogForm, onSubmit: submit, "data-add-tag-form": true, onCompositionStart: () => { composing.current = true; }, onCompositionEnd: () => {
                      composing.current = false;
                      compositionGuardUntil.current = Date.now() + 50;
                  }, children: [(0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.dialogTitle, id: "dsh-git-graph-add-tag-title", children: t('addTag.title') }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogBody, children: [(0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogField, children: [(0, jsx_runtime_1.jsx)("span", { children: t('addTag.repository') }), (0, jsx_runtime_1.jsx)("code", { className: styles_ts_1.css.trackingRef, "data-add-tag-repository-label": true, title: dialog.repositoryPath, children: dialog.repositoryLabel })] }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogField, children: [(0, jsx_runtime_1.jsx)("span", { children: t('addTag.commit') }), (0, jsx_runtime_1.jsx)("code", { className: styles_ts_1.css.trackingRef, "data-add-tag-commit": true, title: dialog.commit.hash, children: shortHash(dialog.commit.hash) })] }), collision === undefined ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogField, htmlFor: nameId, children: [(0, jsx_runtime_1.jsx)("span", { children: t('addTag.name') }), (0, jsx_runtime_1.jsx)("input", { ref: nameRef, id: nameId, type: "text", value: tagName, disabled: pending, "aria-label": t('addTag.name'), "data-add-tag-name": true, "data-create-tag-name": true, onChange: event => setTagName(event.target.value) })] }), dialog.recentTags.length > 0 && (0, jsx_runtime_1.jsx)("p", { className: styles_ts_1.css.sheetNote, "data-add-tag-recent": true, children: t('addTag.recentTags', { tags: dialog.recentTags.map(name => `"${name}"`).join(', ') }) }), (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogField, htmlFor: typeId, children: [(0, jsx_runtime_1.jsx)("span", { children: t('addTag.type') }), (0, jsx_runtime_1.jsxs)("select", { id: typeId, className: styles_ts_1.css.select, value: tagType, disabled: pending, "aria-label": t('addTag.type'), "data-add-tag-type": true, "data-create-tag-type": true, "data-add-tag-sign": dialog.config.signTags, onChange: event => {
                                                      typeEdited.current = true;
                                                      setTagType(event.target.value === 'lightweight' ? 'lightweight' : 'annotated');
                                                  }, children: [(0, jsx_runtime_1.jsx)("option", { value: "annotated", children: t('addTag.annotated') }), (0, jsx_runtime_1.jsx)("option", { value: "lightweight", children: t('addTag.lightweight') })] })] }), tagType === 'annotated' && (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogField, htmlFor: messageId, children: [(0, jsx_runtime_1.jsx)("span", { children: t('addTag.message') }), (0, jsx_runtime_1.jsx)("textarea", { id: messageId, value: message, disabled: pending, rows: 4, "aria-label": t('addTag.message'), "data-add-tag-message": true, "data-create-tag-message": true, onChange: event => setMessage(event.target.value) })] }), (0, jsx_runtime_1.jsx)("p", { className: styles_ts_1.css.sheetNote, children: tagType === 'annotated'
                                              ? t(dialog.config.signTags ? 'addTag.annotatedSignedHint' : 'addTag.annotatedHint')
                                              : t('addTag.lightweightHint') }), dialog.remotes.length === 1 && (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogCheck, htmlFor: pushId, children: [(0, jsx_runtime_1.jsx)("input", { id: pushId, type: "checkbox", checked: selectedPush !== null, disabled: pending, "aria-label": t('addTag.pushToRemote'), "data-add-tag-push": true, onChange: event => {
                                                      pushEdited.current = true;
                                                      const value = event.target.checked ? dialog.remotes[0] : '';
                                                      pushRemoteRef.current = value;
                                                      setPushRemote(value);
                                                  } }), (0, jsx_runtime_1.jsx)("span", { children: t('addTag.pushToRemote') })] }), multipleRemotes && (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogField, htmlFor: pushId, children: [(0, jsx_runtime_1.jsx)("span", { children: t('addTag.pushToRemote') }), (0, jsx_runtime_1.jsxs)("select", { id: pushId, className: styles_ts_1.css.select, value: selectedPush ?? '', disabled: pending, "aria-label": t('addTag.pushToRemote'), "data-add-tag-push": true, onChange: event => {
                                                      pushEdited.current = true;
                                                      pushRemoteRef.current = event.target.value;
                                                      setPushRemote(event.target.value);
                                                  }, children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: t('addTag.noPush') }), dialog.remotes.map(remote => (0, jsx_runtime_1.jsx)("option", { value: remote, children: remote }, remote))] })] }), dialog.remotes.length > 0 && (0, jsx_runtime_1.jsx)("p", { className: styles_ts_1.css.sheetNote, "data-add-tag-push-hint": true, children: selectedPush === null
                                              ? t('addTag.pushLocalHint')
                                              : t('addTag.pushHint', { remote: selectedPush }) }), pending && (0, jsx_runtime_1.jsx)("p", { className: styles_ts_1.css.sheetNote, role: "status", "data-add-tag-pending-label": true, children: t('addTag.pending') })] }) : ((0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogError, role: "alert", "data-add-tag-conflict": true, "data-add-tag-existing-object": collision.tag.objectHash, "data-add-tag-conflict-push": collision.pushRemote ?? '', children: [(0, jsx_runtime_1.jsx)("p", { children: t('addTag.conflict', { name: collision.request.tagName }) }), (0, jsx_runtime_1.jsx)("p", { className: styles_ts_1.css.mono, children: t('addTag.conflictObject', {
                                              object: shortHash(collision.tag.objectHash),
                                              target: shortHash(collision.tag.targetHash ?? collision.tag.objectHash),
                                          }) }), error !== undefined && (0, jsx_runtime_1.jsx)("p", { "data-add-tag-conflict-error": true, children: error }), pending && (0, jsx_runtime_1.jsx)("p", { role: "status", "data-add-tag-overwrite-pending": true, children: t('addTag.overwritePending') }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogActions, children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, disabled: pending, "data-add-tag-rename": true, onClick: onRename, children: t('addTag.chooseAnother') }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.primaryButton, disabled: pending, "data-add-tag-overwrite": true, onClick: () => onOverwrite(currentPushRemote()), children: t('addTag.overwrite') })] })] })), collision === undefined && error !== undefined && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.dialogError, role: "alert", "data-add-tag-error": true, children: t('addTag.failed', { message: error }) })] }), collision === undefined && (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogActions, children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, disabled: pending, "data-add-tag-cancel": true, onClick: onCancel, children: t('addTag.cancel') }), (0, jsx_runtime_1.jsx)("button", { type: "submit", className: styles_ts_1.css.primaryButton, disabled: pending || tagName.length === 0, "data-add-tag-submit": true, "data-create-tag-submit": true, children: t('addTag.create') })] })] }) }) }));
  }
  /**
   * Confirm and run the explicit Tag push. One remote is a simple confirmation;
   * multiple remotes use native checkboxes with the repository's default target
   * preselected. Results stay visible per remote when any push fails.
   */
  function TagActionDialog({ dialog, pending, error, results, onCancel, onSubmit, onDelete, onArchive }) {
      const t = useText();
      const root = (0, react_1.useRef)(null);
      const submitRef = (0, react_1.useRef)(null);
      const [deleteRemote, setDeleteRemote] = (0, react_1.useState)('');
      const [format, setFormat] = (0, react_1.useState)('zip');
      const { action } = dialog;
      const title = t(action === 'push' ? 'tag.pushTitle' : action === 'delete' ? 'tag.deleteMenu' : 'tag.archiveMenu');
      const multiple = dialog.remotes.length > 1;
      const initial = multiple
          ? new Set(dialog.defaultRemote !== null && dialog.remotes.includes(dialog.defaultRemote)
              ? [dialog.defaultRemote] : dialog.remotes.slice(0, 1))
          : new Set(dialog.remotes.slice(0, 1));
      const [selected, setSelected] = (0, react_1.useState)(initial);
      (0, react_1.useEffect)(() => { submitRef.current?.focus(); }, []);
      const onKeyDown = (event) => {
          if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              if (!pending)
                  onCancel();
              return;
          }
          if (event.key !== 'Tab')
              return;
          const focusable = Array.from(root.current?.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled)') ?? []);
          if (focusable.length === 0)
              return;
          const index = focusable.findIndex(item => item === document.activeElement);
          const next = event.shiftKey ? (index <= 0 ? focusable.length - 1 : index - 1) : (index + 1) % focusable.length;
          event.preventDefault();
          focusable[next]?.focus();
      };
      const toggle = (remote, checked) => {
          setSelected(current => {
              const next = new Set(current);
              if (checked)
                  next.add(remote);
              else
                  next.delete(remote);
              return next;
          });
      };
      const submit = (event) => {
          event.preventDefault();
          if (pending)
              return;
          if (action === 'delete') {
              onDelete(deleteRemote || null);
              return;
          }
          if (action === 'archive') {
              onArchive(format);
              return;
          }
          const remotes = dialog.remotes.filter(remote => selected.has(remote));
          if (remotes.length === 0)
              return;
          onSubmit({ ref: `refs/tags/${dialog.tag.name}`, objectHash: dialog.tag.objectHash, remotes });
      };
      return ((0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.dialogBackdrop, onMouseDown: event => {
              if (event.target === event.currentTarget && !pending)
                  onCancel();
          }, children: (0, jsx_runtime_1.jsx)("div", { ref: root, className: styles_ts_1.css.dialog, role: "dialog", "aria-modal": "true", "aria-label": title, "data-tag-dialog": action, "data-tag-push-dialog": action === 'push' || undefined, "data-tag-push-ref": `refs/tags/${dialog.tag.name}`, "data-tag-push-object": dialog.tag.objectHash, "data-tag-push-pending": pending, onKeyDown: onKeyDown, children: (0, jsx_runtime_1.jsxs)("form", { className: styles_ts_1.css.dialogForm, onSubmit: submit, "data-tag-push-form": true, children: [(0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.dialogTitle, children: title }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogBody, children: [(0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogField, children: [(0, jsx_runtime_1.jsx)("span", { children: t('tag.pushTag') }), (0, jsx_runtime_1.jsx)("code", { className: styles_ts_1.css.trackingRef, "data-tag-push-name": true, children: dialog.tag.name })] }), action === 'push' && !multiple && (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogField, children: [(0, jsx_runtime_1.jsx)("span", { children: t('tag.pushRemote') }), (0, jsx_runtime_1.jsx)("code", { className: styles_ts_1.css.trackingRef, "data-tag-push-remote": dialog.remotes[0], children: dialog.remotes[0] })] }), action === 'push' && multiple && (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogField, role: "group", "aria-label": t('tag.pushRemotes'), "data-tag-push-remotes": true, children: [(0, jsx_runtime_1.jsx)("span", { children: t('tag.pushRemotes') }), dialog.remotes.map(remote => (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogCheck, children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: selected.has(remote), disabled: pending, "aria-label": remote, "data-tag-push-remote": remote, onChange: event => toggle(remote, event.target.checked) }), (0, jsx_runtime_1.jsx)("span", { children: remote })] }, remote))] }), action === 'delete' && dialog.remotes.length === 1 && (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogCheck, children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: deleteRemote !== '', disabled: pending, onChange: event => setDeleteRemote(event.target.checked ? dialog.remotes[0] : '') }), t('tag.deleteFrom', { remote: dialog.remotes[0] })] }), action === 'delete' && multiple && (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogField, children: [t('tag.deleteRemote'), (0, jsx_runtime_1.jsxs)("select", { value: deleteRemote, disabled: pending, onChange: event => setDeleteRemote(event.target.value), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: t('tag.localOnly') }), dialog.remotes.map(remote => (0, jsx_runtime_1.jsx)("option", { children: remote }, remote))] })] }), action === 'archive' && (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogField, children: [t('tag.archiveFormat'), (0, jsx_runtime_1.jsxs)("select", { value: format, disabled: pending, onChange: event => setFormat(event.target.value === 'zip' ? 'zip' : 'tar'), children: [(0, jsx_runtime_1.jsx)("option", { value: "zip", children: "ZIP" }), (0, jsx_runtime_1.jsx)("option", { value: "tar", children: "TAR" })] })] }), results !== undefined && (0, jsx_runtime_1.jsx)("div", { role: "status", "data-tag-push-results": true, children: results.map(result => (0, jsx_runtime_1.jsx)("p", { "data-tag-push-result-remote": result.remote, "data-tag-push-result-ok": result.ok, children: result.ok ? t('tag.pushRemoteSuccess', { remote: result.remote })
                                          : t('tag.pushRemoteFailed', { remote: result.remote, message: result.reason ?? t('common.unknown') }) }, result.remote)) }), error !== undefined && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.dialogError, role: "alert", "data-tag-push-error": true, children: action === 'push' ? t('tag.pushFailed', { message: error }) : error }), pending && action === 'push' && (0, jsx_runtime_1.jsx)("p", { className: styles_ts_1.css.sheetNote, role: "status", "data-tag-push-pending-label": true, children: t('tag.pushPending') })] }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogActions, children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, disabled: pending, "data-tag-push-cancel": true, onClick: onCancel, children: t('tag.pushCancel') }), (0, jsx_runtime_1.jsx)("button", { ref: submitRef, type: "submit", className: styles_ts_1.css.primaryButton, disabled: pending || (action === 'push' && selected.size === 0), "data-tag-push-submit": true, children: t(action === 'push' ? 'tag.pushSubmit' : action === 'delete' ? 'tag.deleteSubmit' : 'tag.archiveSubmit') })] })] }) }) }));
  }
  /**
   * Rename one exact local branch. The old ref and tip are bound when the menu
   * opens; the Host rechecks them and Git performs the rename without force.
   */
  function RenameBranchDialog({ dialog, pending, error, onCancel, onSubmit }) {
      const t = useText();
      const root = (0, react_1.useRef)(null);
      const nameRef = (0, react_1.useRef)(null);
      const composing = (0, react_1.useRef)(false);
      const compositionGuardUntil = (0, react_1.useRef)(0);
      const [newName, setNewName] = (0, react_1.useState)('');
      const nameId = 'dsh-git-graph-rename-branch-name';
      (0, react_1.useEffect)(() => { nameRef.current?.focus(); }, []);
      const onKeyDown = (event) => {
          if (event.key === 'Enter' && (event.nativeEvent.isComposing || composing.current
              || event.nativeEvent.keyCode === 229 || Date.now() < compositionGuardUntil.current)) {
              event.preventDefault();
              event.stopPropagation();
              return;
          }
          if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              if (!pending)
                  onCancel();
              return;
          }
          if (event.key !== 'Tab')
              return;
          const focusable = Array.from(root.current?.querySelectorAll('button:not(:disabled), input:not(:disabled)') ?? []);
          if (focusable.length === 0)
              return;
          const index = focusable.findIndex(item => item === document.activeElement);
          const next = event.shiftKey ? (index <= 0 ? focusable.length - 1 : index - 1) : (index + 1) % focusable.length;
          event.preventDefault();
          focusable[next]?.focus();
      };
      const submit = (event) => {
          event.preventDefault();
          if (pending || composing.current || Date.now() < compositionGuardUntil.current || newName.length === 0)
              return;
          onSubmit({ ref: dialog.ref, expectedHash: dialog.tip, newBranchName: newName });
      };
      return ((0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.dialogBackdrop, onMouseDown: event => {
              if (event.target === event.currentTarget && !pending)
                  onCancel();
          }, children: (0, jsx_runtime_1.jsx)("div", { ref: root, className: styles_ts_1.css.dialog, role: "dialog", "aria-modal": "true", "aria-label": t('renameBranch.aria'), "data-rename-branch": true, "data-rename-local-branch": true, "data-rename-branch-ref": dialog.ref, "data-rename-branch-hash": dialog.tip, "data-rename-branch-repository": dialog.repositoryPath, "data-rename-branch-pending": pending, onKeyDown: onKeyDown, children: (0, jsx_runtime_1.jsxs)("form", { className: styles_ts_1.css.dialogForm, onSubmit: submit, "data-rename-branch-form": true, onCompositionStart: () => { composing.current = true; }, onCompositionEnd: () => {
                      composing.current = false;
                      compositionGuardUntil.current = Date.now() + 50;
                  }, children: [(0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.dialogTitle, id: "dsh-git-graph-rename-branch-title", children: t('renameBranch.title') }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogBody, children: [(0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogField, children: [(0, jsx_runtime_1.jsx)("span", { children: t('renameBranch.repository') }), (0, jsx_runtime_1.jsx)("code", { className: styles_ts_1.css.trackingRef, "data-rename-branch-repository-label": true, title: dialog.repositoryPath, children: dialog.repositoryLabel })] }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogField, children: [(0, jsx_runtime_1.jsx)("span", { children: t('renameBranch.oldBranch') }), (0, jsx_runtime_1.jsx)("code", { className: styles_ts_1.css.trackingRef, "data-rename-branch-old-name": true, children: dialog.branch.name })] }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogField, children: [(0, jsx_runtime_1.jsx)("span", { children: t('renameBranch.oldRef') }), (0, jsx_runtime_1.jsx)("code", { className: styles_ts_1.css.trackingRef, "data-rename-branch-old-ref": true, title: dialog.ref, children: dialog.ref })] }), (0, jsx_runtime_1.jsxs)("label", { className: styles_ts_1.css.dialogField, htmlFor: nameId, children: [(0, jsx_runtime_1.jsx)("span", { children: t('renameBranch.name') }), (0, jsx_runtime_1.jsx)("input", { ref: nameRef, id: nameId, type: "text", value: newName, disabled: pending, "aria-label": t('renameBranch.name'), "data-rename-branch-name": true, onChange: event => setNewName(event.target.value) })] }), (0, jsx_runtime_1.jsx)("p", { className: styles_ts_1.css.sheetNote, children: t('renameBranch.hint') }), pending && (0, jsx_runtime_1.jsx)("p", { className: styles_ts_1.css.sheetNote, role: "status", "data-rename-branch-pending-label": true, children: t('renameBranch.pending') }), error !== undefined && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.dialogError, role: "alert", "data-rename-branch-error": true, children: t('renameBranch.failed', { message: error }) })] }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dialogActions, children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, disabled: pending, "data-rename-branch-cancel": true, onClick: onCancel, children: t('renameBranch.cancel') }), (0, jsx_runtime_1.jsx)("button", { type: "submit", className: styles_ts_1.css.primaryButton, disabled: pending || newName.length === 0, "data-rename-branch-submit": true, children: t('renameBranch.rename') })] })] }) }) }));
  }
  /**
   * Draws every reference on the commit, never a "+N" summary: the row trades
   * subject width for reference width, and each chip ellipsizes its own name when
   * the row is too narrow, so no reference is silently hidden.
   */
  function RefBadges({ refs, commitHash, currentBranch, remotes, combine, checkoutOnDoubleClick = false }) {
      const t = useText();
      const openBranchMenu = (0, react_1.useContext)(BranchMenuContext);
      const checkoutActions = (0, react_1.useContext)(BranchCheckoutContext);
      const trackingActions = (0, react_1.useContext)(TrackingCheckoutContext);
      const openTag = (0, react_1.useContext)(TagOpenContext);
      const openTagMenu = (0, react_1.useContext)(TagMenuContext);
      const openStash = (0, react_1.useContext)(StashOpenContext);
      const ordered = (0, presentation_ts_1.referenceLabels)(refs, remotes, combine, currentBranch ?? null);
      return refs.length === 0 ? null : ((0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.refs, "aria-label": t('refs.aria'), children: ordered.map(({ ref, remotes: joined }) => {
              const tagTarget = ref.kind === 'tag' && openTag !== undefined;
              const stashTarget = ref.kind === 'stash' && openStash !== undefined;
              const branch = ref.kind === 'stash' ? undefined : branchForRef(ref, commitHash, currentBranch ?? null);
              const branchHandlers = branchMenuHandlers(openBranchMenu, branch);
              const checkoutTarget = checkoutOnDoubleClick && branch !== undefined && checkoutActions?.canCheckout(branch) === true
                  ? branch : undefined;
              const trackingTarget = checkoutOnDoubleClick && branch !== undefined && branch.kind === 'remote'
                  && trackingActions?.canTrack(branch) === true ? branch : undefined;
              const tagHandlers = ref.kind === 'tag' ? tagMenuHandlers(openTagMenu, ref.name, commitHash) : undefined;
              return ((0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.ref, "data-kind": ref.kind, "data-current": ref.kind === 'head' && ref.name === currentBranch, "data-combined": joined.length > 0, title: [ref.name, ...joined.map(remote => remote.name)].join('\n'), children: [(0, jsx_runtime_1.jsxs)(CopyButton, { value: ref.name, label: stashTarget ? t('stash.open', { selector: ref.name.replace(/^refs\//u, '') })
                              : tagTarget ? t('tag.detailsAria', { name: ref.name })
                                  : checkoutTarget !== undefined ? t('branch.checkoutLabel', { name: ref.name }) : t('refs.copy', { name: ref.name }), className: styles_ts_1.css.refCopy, copy: checkoutTarget === undefined && !stashTarget && !tagTarget, branch: branch, tagRef: ref.kind === 'tag' ? ref.name : undefined, stashRef: stashTarget ? commitHash : undefined, ...(tagTarget ? { onClick: () => { openTag(ref.name); } } : {}), ...(stashTarget ? { onClick: () => { openStash?.(commitHash); } } : {}), ...(checkoutTarget === undefined ? {} : { onDoubleClick: (event) => {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  checkoutActions?.checkout(checkoutTarget);
                              } }), ...(trackingTarget === undefined ? {} : { onDoubleClick: (event) => {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  trackingActions?.open(trackingTarget, event.currentTarget);
                              } }), ...(branchHandlers ?? {}), ...(tagHandlers ?? {}), hint: `${ref.kind === 'remote' ? t('refs.remoteHint') : ref.kind === 'head' ? t('toolbar.localBranches') : t('metadata.tags')} · ${ref.name}${ref.kind === 'head' && ref.name === currentBranch ? ` · ${t('refs.current')}` : ''}${checkoutTarget !== undefined ? ` · ${t('branch.doubleClickCheckout')}` : ''}${trackingTarget !== undefined ? ` · ${t('branch.trackCheckout')}` : ''}`, children: [(0, jsx_runtime_1.jsx)("svg", { className: styles_ts_1.css.refIcon, viewBox: "0 0 16 16", "aria-hidden": "true", children: ref.kind === 'tag' ? ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("path", { d: "M3 3h4.1L13 8.9 8.9 13 3 7.1V3Z", fill: "none", stroke: "currentColor", strokeWidth: "1.4", strokeLinejoin: "round" }), (0, jsx_runtime_1.jsx)("circle", { cx: "5.2", cy: "5.2", r: "1", fill: "currentColor" })] })) : ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("path", { d: "M5 4.4v7.2M5 8h3a2.5 2.5 0 0 1 2.5 2.5V12", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round" }), (0, jsx_runtime_1.jsx)("circle", { cx: "5", cy: "3", r: "1.7", fill: "currentColor" }), (0, jsx_runtime_1.jsx)("circle", { cx: "5", cy: "13", r: "1.7", fill: "currentColor" }), (0, jsx_runtime_1.jsx)("circle", { cx: "10.5", cy: "13", r: "1.7", fill: "currentColor" })] })) }), (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.refName, children: ref.kind === 'stash' ? ref.name.replace(/^refs\//u, '') : ref.name }), ref.kind === 'head' && ref.name === currentBranch && (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.currentBranch, children: t('refs.current') })] }), joined.map(remote => {
                          const remoteBranch = branchForRef(remote, commitHash, currentBranch ?? null);
                          const remoteHandlers = branchMenuHandlers(openBranchMenu, remoteBranch);
                          const remoteTracking = checkoutOnDoubleClick && remoteBranch !== undefined
                              && trackingActions?.canTrack(remoteBranch) === true ? remoteBranch : undefined;
                          return (0, jsx_runtime_1.jsx)(CopyButton, { value: remote.name, label: t('refs.copy', { name: remote.name }), className: styles_ts_1.css.remoteJoined, ...(remoteHandlers ?? {}), ...(remoteTracking === undefined ? {} : { onDoubleClick: (event) => {
                                      event.preventDefault();
                                      event.stopPropagation();
                                      trackingActions?.open(remoteTracking, event.currentTarget);
                                  } }), hint: `${t('refs.remoteHint')} · ${remote.name}${remoteTracking === undefined ? '' : ` · ${t('branch.trackCheckout')}`}`, children: remote.name.slice(0, -ref.name.length - 1) }, remote.name);
                      })] }, `${ref.kind}:${ref.name}`));
          }) }));
  }
  function rowBox(metrics, row, rowHeight) {
      const box = row < 0 ? metrics.workingTree : metrics.rows[row];
      if (box !== undefined)
          return box;
      const shift = metrics.workingTree === undefined ? 0 : rowHeight;
      return row < 0 ? { top: 0, height: rowHeight } : { top: shift + row * rowHeight, height: rowHeight };
  }
  /** Geometry to draw with before the first measurement lands. */
  function uniformRowMetrics(rowCount, workingTreeChanged, rowHeight) {
      const shift = workingTreeChanged ? rowHeight : 0;
      return {
          workingTree: workingTreeChanged ? { top: 0, height: rowHeight } : undefined,
          rows: Array.from({ length: rowCount }, (_, index) => ({ top: shift + index * rowHeight, height: rowHeight })),
          total: shift + rowCount * rowHeight,
      };
  }
  /** Same geometry within half a pixel, so the measuring effect settles. */
  function sameRowBox(left, right) {
      if (left === undefined || right === undefined)
          return left === right;
      return Math.abs(left.top - right.top) < 0.5 && Math.abs(left.height - right.height) < 0.5;
  }
  function sameRowMetrics(left, right) {
      if (!sameRowBox(left.workingTree, right.workingTree) || Math.abs(left.total - right.total) >= 0.5)
          return false;
      if (left.rows.length !== right.rows.length)
          return false;
      return left.rows.every((box, index) => sameRowBox(box, right.rows[index]));
  }
  function GraphSvg({ layout, workingTreeChanged, selectedHash, metrics, onSelect, rowHeight, palette, onCommitMenu, onCompare }) {
      const t = useText();
      const laneWidth = 16;
      const graphPadding = 20;
      const graphWidth = (0, presentation_ts_1.graphDisplayWidth)(layout.laneCount);
      const graphHeight = Math.max(rowHeight, metrics.total);
      const colours = palette === 'accessible' ? ['#0072b2', '#d55e00', '#009e73', '#cc79a7', '#e69f00', '#56b4e9'] : ['#0085d9', '#d9008f', '#00a86b', '#d98500', '#7b4bc4', '#e138e8', '#00a7a0', '#dc5b23', '#6f24d6', '#b38b00'];
      const headNode = layout.nodes.find(node => node.commit.isHead);
      const pointX = (lane) => graphPadding + lane * laneWidth;
      const pointY = (row) => {
          const box = rowBox(metrics, row, rowHeight);
          return box.top + box.height / 2;
      };
      const pathForEdge = (edge) => {
          const x1 = pointX(edge.fromLane);
          const x2 = pointX(edge.toLane);
          const y1 = pointY(edge.row);
          const y2 = edge.toRow === layout.nodes.length ? metrics.total : pointY(edge.toRow);
          if (x1 === x2)
              return `M ${x1} ${y1} L ${x2} ${y2}`;
          const from = rowBox(metrics, edge.row, rowHeight);
          const to = rowBox(metrics, edge.toRow, rowHeight);
          const span = y2 - y1;
          // A tall row (wrapped labels) or an open inline panel gets a longer, gentler
          // curve instead of a fixed radius measured in rows.
          const curve = Math.abs(span) > Math.min(from.height, to.height) * 1.5
              ? span * 0.4 : Math.sign(span) * Math.min(from.height, to.height) * 0.8;
          return `M ${x1} ${y1} C ${x1} ${y1 + curve}, ${x2} ${y2 - curve}, ${x2} ${y2}`;
      };
      return ((0, jsx_runtime_1.jsxs)("svg", { className: styles_ts_1.css.graph, width: graphWidth, height: graphHeight, viewBox: `0 0 ${graphWidth} ${graphHeight}`, role: "img", "aria-label": t('graph.aria'), children: [workingTreeChanged && headNode !== undefined && ((0, jsx_runtime_1.jsx)("path", { className: styles_ts_1.css.workingTreeEdge, d: `M ${pointX(0)} ${pointY(-1)} C ${pointX(0)} ${pointY(-1) + rowBox(metrics, -1, rowHeight).height * 0.8}, ${pointX(headNode.lane)} ${pointY(headNode.row) - rowBox(metrics, headNode.row, rowHeight).height * 0.8}, ${pointX(headNode.lane)} ${pointY(headNode.row)}` })), layout.edges.map((edge, index) => {
                  const colour = colours[edge.colour % colours.length] ?? colours[0];
                  const path = pathForEdge(edge);
                  return ((0, jsx_runtime_1.jsxs)("g", { children: [(0, jsx_runtime_1.jsx)("path", { className: styles_ts_1.css.graphShadow, d: path }), (0, jsx_runtime_1.jsx)("path", { className: styles_ts_1.css.graphLine, d: path, stroke: colour, strokeDasharray: edge.missingParent ? '3 3' : undefined, "data-missing-parent": edge.missingParent })] }, `${edge.row}-${edge.fromLane}-${edge.toLane}-${edge.colour}-${index}`));
              }), layout.nodes.map(node => {
                  const x = pointX(node.lane);
                  const y = pointY(node.row);
                  const colour = colours[node.colour % colours.length] ?? colours[0];
                  const selected = node.commit.hash === selectedHash;
                  return ((0, jsx_runtime_1.jsxs)("g", { className: selected ? styles_ts_1.css.graphNodeSelected : styles_ts_1.css.graphNode, "aria-current": node.commit.isHead, "aria-description": node.commit.isHead ? t('graph.head') : undefined, role: "button", tabIndex: selected ? 0 : -1, "data-commit-node": node.commit.hash, "aria-pressed": selected, "aria-label": t('graph.selectCommit', { hash: shortHash(node.commit.hash), subject: node.commit.subject }), onClick: event => {
                          if ((event.ctrlKey || event.metaKey) && onCompare(node.commit.hash)) {
                              event.preventDefault();
                              event.stopPropagation();
                              return;
                          }
                          onSelect(node.commit.hash);
                      }, onContextMenu: event => {
                          event.preventDefault();
                          event.stopPropagation();
                          const box = event.currentTarget.getBoundingClientRect();
                          onCommitMenu(node.commit, event.currentTarget, event.clientX === 0 && event.clientY === 0
                              ? { x: box.left, y: box.bottom } : { x: event.clientX, y: event.clientY });
                      }, onKeyDown: event => {
                          if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
                              const box = event.currentTarget.getBoundingClientRect();
                              event.preventDefault();
                              event.stopPropagation();
                              onCommitMenu(node.commit, event.currentTarget, { x: box.left, y: box.bottom });
                          }
                          else if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              onSelect(node.commit.hash);
                          }
                      }, children: [(0, jsx_runtime_1.jsx)("circle", { className: styles_ts_1.css.graphHitArea, cx: x, cy: y, r: 9 }), selected && (0, jsx_runtime_1.jsx)("circle", { cx: x, cy: y, r: 8, fill: colour, opacity: 0.16 }), (0, jsx_runtime_1.jsx)("circle", { cx: x, cy: y, r: node.commit.isHead ? 6 : 5, fill: colour, stroke: "var(--git-graph-bg)" })] }, node.commit.hash));
              }), workingTreeChanged && (0, jsx_runtime_1.jsx)("circle", { className: styles_ts_1.css.workingTreeNode, cx: pointX(0), cy: pointY(-1), r: 5 })] }));
  }
  function commitMatchesFind(commit, text, caseSensitive, pattern) {
      const haystack = [commit.subject, commit.body ?? '', commit.author, commit.email, commit.hash, commit.date, commit.committerDate, ...commit.refs.map(ref => ref.name)].join(' ');
      return pattern?.test(haystack) ?? (caseSensitive ? haystack.includes(text) : haystack.toLocaleLowerCase().includes(text.toLocaleLowerCase()));
  }
  function CommitRow({ commit, selected, tabbable, display, findActive, findCurrent, dimmed = false, onSelect, onCompare, onCommitMenu, currentBranch, remotes, avatar }) {
      const t = useText();
      const visibleRefs = commit.refs.filter(ref => (ref.kind !== 'tag' || display.showTags)
          && ((ref.kind !== 'head' && ref.kind !== 'remote') || display.showBranches)
          && (ref.kind !== 'stash' || display.showStashes));
      return ((0, jsx_runtime_1.jsxs)("div", { role: "button", tabIndex: tabbable ? 0 : -1, "data-commit-hash": commit.hash, "data-head": commit.isHead || undefined, "data-find-current": findCurrent || undefined, "data-dimmed": dimmed || undefined, className: `${selected ? `${styles_ts_1.css.commit} ${styles_ts_1.css.commitSelected}` : styles_ts_1.css.commit}${dimmed ? ` ${styles_ts_1.css.dimmed}` : ''}`, "aria-pressed": selected, onClick: event => {
              if ((event.ctrlKey || event.metaKey) && onCompare()) {
                  event.preventDefault();
                  event.stopPropagation();
                  return;
              }
              onSelect();
          }, onContextMenu: event => {
              // Inline reference/copy buttons own their right-click behavior.
              if (event.target instanceof Element && event.target.closest('button, a, input, select, textarea') !== null)
                  return;
              const box = event.currentTarget.getBoundingClientRect();
              const point = event.clientX === 0 && event.clientY === 0 ? { x: box.left, y: box.bottom } : { x: event.clientX, y: event.clientY };
              if (!onCommitMenu(event.currentTarget, point))
                  return;
              event.preventDefault();
              event.stopPropagation();
          }, onKeyDown: event => {
              if (event.target === event.currentTarget && (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10'))) {
                  const box = event.currentTarget.getBoundingClientRect();
                  if (!onCommitMenu(event.currentTarget, { x: box.left, y: box.bottom }))
                      return;
                  event.preventDefault();
                  event.stopPropagation();
              }
              else if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
                  event.preventDefault();
                  onSelect();
              }
          }, children: [(0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.commitDescription, children: (0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.commitBody, children: [(0, jsx_runtime_1.jsx)(RefBadges, { refs: visibleRefs, commitHash: commit.hash, currentBranch: currentBranch, remotes: remotes, combine: display.combineReferences, checkoutOnDoubleClick: true }), (0, jsx_runtime_1.jsx)("span", { className: findActive ? `${styles_ts_1.css.subject} ${styles_ts_1.css.findHighlight}` : styles_ts_1.css.subject, title: commit.subject, children: commit.subject ? (0, jsx_runtime_1.jsx)(RichMessage_tsx_1.MessageText, { text: commit.subject, subject: true, markdown: display.richText }) : t('common.noSubject') })] }) }), display.showDate && (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.commitDate, title: `${t(display.dateSource === 'author' ? 'details.authorDate' : 'details.committerDate')} · ${formatDate((0, presentation_ts_1.commitDate)(commit, display.dateSource))}`, children: formatDateValue((0, presentation_ts_1.commitDate)(commit, display.dateSource), display.dateFormat) }), display.showAuthor && (0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.commitAuthor, title: `${commit.author} <${commit.email}>`, children: [(0, jsx_runtime_1.jsx)(Avatar, { email: commit.email, name: commit.author, avatar: avatar }), (0, jsx_runtime_1.jsx)("span", { children: commit.author })] }), display.showHash && (0, jsx_runtime_1.jsx)("span", { className: `${styles_ts_1.css.hash} ${styles_ts_1.css.commitHash}`, title: commit.hash, children: shortHash(commit.hash) })] }));
  }
  function FileGlyph() {
      return ((0, jsx_runtime_1.jsxs)("svg", { className: styles_ts_1.css.fileGlyph, viewBox: "0 0 16 16", "aria-hidden": "true", children: [(0, jsx_runtime_1.jsx)("path", { d: "M4 1.8h4.8l3.2 3.2v9.2H4V1.8Z", fill: "none", stroke: "currentColor", strokeWidth: "1.2", strokeLinejoin: "round" }), (0, jsx_runtime_1.jsx)("path", { d: "M8.8 1.8v3.2H12", fill: "none", stroke: "currentColor", strokeWidth: "1.2", strokeLinejoin: "round" })] }));
  }
  function FolderGlyph({ open }) {
      return ((0, jsx_runtime_1.jsx)("svg", { className: styles_ts_1.css.fileGlyph, viewBox: "0 0 16 16", "aria-hidden": "true", children: open ? ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("path", { d: "M1.8 3.2h4.2l1.6 1.8h6.6v2.2H1.8V3.2Z", fill: "none", stroke: "currentColor", strokeWidth: "1.2", strokeLinejoin: "round" }), (0, jsx_runtime_1.jsx)("path", { d: "M1.8 7.2h12.4l-1.7 5.6H3.5L1.8 7.2Z", fill: "none", stroke: "currentColor", strokeWidth: "1.2", strokeLinejoin: "round" })] })) : ((0, jsx_runtime_1.jsx)("path", { d: "M1.8 3.2h4.2l1.6 1.8h6.6v7.8H1.8V3.2Z", fill: "none", stroke: "currentColor", strokeWidth: "1.2", strokeLinejoin: "round" })) }));
  }
  function FileChangeStatus({ type }) {
      const t = useText();
      const label = t(`file.status.${type}`);
      return (0, jsx_runtime_1.jsx)("code", { className: `${styles_ts_1.css.hash} ${styles_ts_1.css.fileStatus}`, "data-status": type, title: label, children: type });
  }
  function pathSegments(path) {
      return path.split(/[/\\]+/u).filter(segment => segment.length > 0);
  }
  /**
   * Group changed file paths into a directory tree (like vscode-git-graph).
   * Directory nodes collect nested folders; leaves carry the file change.
   */
  function buildFileTree(changes, filesFirst = false) {
      const rootGroup = { children: new Map(), files: new Map() };
      for (const change of changes) {
          const segments = pathSegments(change.newPath);
          let group = rootGroup;
          for (const segment of segments.slice(0, -1)) {
              let next = group.children.get(segment);
              if (next === undefined) {
                  next = { children: new Map(), files: new Map() };
                  group.children.set(segment, next);
              }
              group = next;
          }
          const name = segments[segments.length - 1] ?? change.newPath;
          group.files.set(name, change);
      }
      const build = (group, prefix) => {
          const nodes = [];
          for (const [name, child] of [...group.children].sort(([a], [b]) => a.localeCompare(b))) {
              // Compact chains of folders that contain nothing but a single subfolder
              // into one row ("a / b"), like vscode-git-graph's compact folders.
              let displayName = name;
              let fullPath = prefix.length === 0 ? name : `${prefix}/${name}`;
              let current = child;
              while (current.files.size === 0 && current.children.size === 1) {
                  const entry = [...current.children][0];
                  if (entry === undefined)
                      break;
                  displayName += ` / ${entry[0]}`;
                  fullPath += `/${entry[0]}`;
                  current = entry[1];
              }
              nodes.push({ kind: 'folder', name: displayName, fullPath, children: build(current, fullPath) });
          }
          for (const [name, change] of [...group.files].sort(([a], [b]) => a.localeCompare(b))) {
              nodes.push({ kind: 'file', name, change });
          }
          return filesFirst ? nodes.sort((a, b) => Number(a.kind === 'folder') - Number(b.kind === 'folder')) : nodes;
      };
      return build(rootGroup, '');
  }
  const FilePreview = (0, react_1.createContext)({ pendingOnly: false });
  /** A single changed-file row, shared by the tree leaves and the flat list. */
  function FileLeaf({ change, name, onOpenFile, scope, review }) {
      const t = useText();
      const openFileMenu = (0, react_1.useContext)(FileMenuContext);
      const { path, pendingOnly } = (0, react_1.useContext)(FilePreview);
      const textFile = change.additions !== null && change.additions !== undefined && change.deletions !== null && change.deletions !== undefined;
      const showStats = textFile;
      const reviewAction = review?.active === true ? {
          reviewed: review.checked.has((0, settings_ts_1.fileChangeReviewKey)(change)),
          mark: (reviewed) => review.onToggle(change, reviewed),
      } : undefined;
      const openDiff = () => {
          if (!pendingOnly)
              reviewAction?.mark(true);
          onOpenFile(change);
      };
      const menuScope = { ...(scope ?? { origin: 'commit' }), openDiff, review: reviewAction };
      return ((0, jsx_runtime_1.jsxs)("li", { className: styles_ts_1.css.fileLeaf, children: [(0, jsx_runtime_1.jsxs)("button", { type: "button", className: styles_ts_1.css.fileRecord, title: t('file.openDiff', { path: change.newPath }), "data-graph-file": change.newPath, "aria-current": path === change.newPath || undefined, "data-file-review": reviewAction === undefined ? undefined : reviewAction.reviewed ? 'reviewed' : 'pending', "aria-description": reviewAction === undefined ? undefined : t(reviewAction.reviewed ? 'review.reviewed' : 'review.pending'), onClick: openDiff, onContextMenu: event => {
                      if (openFileMenu === undefined)
                          return;
                      const box = event.currentTarget.getBoundingClientRect();
                      if (!openFileMenu(change, event.currentTarget, event.clientX === 0 && event.clientY === 0 ? { x: box.left, y: box.bottom } : { x: event.clientX, y: event.clientY }, menuScope))
                          return;
                      event.preventDefault();
                      event.stopPropagation();
                  }, onKeyDown: event => {
                      if (openFileMenu === undefined || (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')))
                          return;
                      const box = event.currentTarget.getBoundingClientRect();
                      if (!openFileMenu(change, event.currentTarget, { x: box.left, y: box.bottom }, menuScope))
                          return;
                      event.preventDefault();
                      event.stopPropagation();
                  }, children: [(0, jsx_runtime_1.jsx)(FileGlyph, {}), (0, jsx_runtime_1.jsx)(FileChangeStatus, { type: change.type }), (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.fileName, "data-status": change.type, children: name }), change.type === 'R' && (0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.renamePath, title: `${change.oldPath} → ${change.newPath}`, children: ["\u2190 ", change.oldPath] }), !textFile && (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.fileChangeStat, children: t('file.noStats') }), showStats && ((0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.fileAddDel, children: ["(", (0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.fileAdd, children: ["+", change.additions] }), "|", (0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.fileDel, children: ["\u2212", change.deletions] }), ")"] }))] }), (0, jsx_runtime_1.jsx)(CopyButton, { value: change.newPath, label: t('common.copyPath'), className: styles_ts_1.css.fileCopy, iconOnly: true })] }));
  }
  function FileTree({ nodes, onOpenFile, scope, review }) {
      const [collapsed, setCollapsed] = (0, react_1.useState)(() => new Set());
      const pendingFolders = (0, react_1.useMemo)(() => {
          const folders = new Set();
          if (review?.active !== true)
              return folders;
          const visit = (node) => {
              if (node.kind === 'file')
                  return !review.checked.has((0, settings_ts_1.fileChangeReviewKey)(node.change));
              // Visit every child so nested folders retain their own pending state.
              const pending = node.children.map(visit).some(Boolean);
              if (pending)
                  folders.add(node.fullPath);
              return pending;
          };
          nodes.forEach(visit);
          return folders;
      }, [nodes, review?.active, review?.checked]);
      const toggle = (fullPath) => {
          setCollapsed(prev => {
              const next = new Set(prev);
              if (next.has(fullPath))
                  next.delete(fullPath);
              else
                  next.add(fullPath);
              return next;
          });
      };
      const renderNode = (node) => {
          if (node.kind === 'folder') {
              const isCollapsed = collapsed.has(node.fullPath);
              return ((0, jsx_runtime_1.jsxs)("li", { className: styles_ts_1.css.treeFolder, children: [(0, jsx_runtime_1.jsxs)("button", { type: "button", className: styles_ts_1.css.treeFolderToggle, onClick: () => toggle(node.fullPath), "aria-expanded": !isCollapsed, title: node.fullPath, "data-file-review": pendingFolders.has(node.fullPath) ? 'pending' : undefined, children: [(0, jsx_runtime_1.jsx)(FolderGlyph, { open: !isCollapsed }), (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.treeFolderName, children: node.name })] }), !isCollapsed && (0, jsx_runtime_1.jsx)("ul", { className: styles_ts_1.css.treeChildren, children: node.children.map(renderNode) })] }, node.fullPath));
          }
          return (0, jsx_runtime_1.jsx)(FileLeaf, { change: node.change, name: node.name, onOpenFile: onOpenFile, scope: scope, review: review }, node.change.newPath);
      };
      return (0, jsx_runtime_1.jsx)("ul", { className: styles_ts_1.css.tree, role: "tree", children: nodes.map(renderNode) });
  }
  /** Flat path list rendering, kept as an alternative to the tree view. */
  function FlatFileList({ changes, onOpenFile, scope, review, expanded }) {
      return ((0, jsx_runtime_1.jsx)("ul", { className: styles_ts_1.css.fileList, children: changes.map((change, index) => ((0, jsx_runtime_1.jsxs)(react_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(FileLeaf, { change: change, name: change.newPath, onOpenFile: onOpenFile, scope: scope, review: review }), expanded?.change === change && (0, jsx_runtime_1.jsx)("li", { children: expanded.content })] }, `${change.type}-${change.oldPath}-${change.newPath}-${index}`))) }));
  }
  function ViewToggle({ view, onChange }) {
      const t = useText();
      return ((0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.viewToggle, role: "group", "aria-label": t('file.viewMode'), children: [(0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": view === 'list', className: view === 'list' ? `${styles_ts_1.css.viewToggleBtn} ${styles_ts_1.css.viewToggleActive}` : styles_ts_1.css.viewToggleBtn, onClick: () => onChange('list'), children: t('file.list') }), (0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": view === 'tree', className: view === 'tree' ? `${styles_ts_1.css.viewToggleBtn} ${styles_ts_1.css.viewToggleActive}` : styles_ts_1.css.viewToggleBtn, onClick: () => onChange('tree'), children: t('file.tree') })] }));
  }
  /** Renders the changed-file area in either the flat list or the folder tree. */
  function FileChangesView({ changes, view, onOpenFile, scope, review }) {
      const nodes = (0, react_1.useMemo)(() => view === 'tree' ? buildFileTree(changes) : [], [changes, view]);
      return view === 'tree'
          ? (0, jsx_runtime_1.jsx)(FileTree, { nodes: nodes, onOpenFile: onOpenFile, scope: scope, review: review })
          : (0, jsx_runtime_1.jsx)(FlatFileList, { changes: changes, onOpenFile: onOpenFile, scope: scope, review: review });
  }
  function FileReviewControls({ review, showStart = false }) {
      const t = useText();
      const label = t(review.active ? 'review.end' : 'review.start');
      return ((0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.fileReviewControls, "data-file-review-controls": true, children: [review.active && (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.fileReviewCount, role: "status", "data-file-review-count": true, children: t('review.count', { count: review.count, total: review.total }) }), (0, jsx_runtime_1.jsxs)("button", { type: "button", className: styles_ts_1.css.iconButton, "data-file-review-toggle": true, "data-file-review-action": review.active ? 'end' : 'start', "aria-label": label, title: label, onClick: review.active ? review.end : review.start, children: [(0, jsx_runtime_1.jsx)("svg", { width: "14", height: "14", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.3", "aria-hidden": "true", children: (0, jsx_runtime_1.jsx)("path", { d: "M7 4h7M7 8h7M7 12h7M2 4l1 1 2-2M2 8l1 1 2-2M2 12l1 1 2-2" }) }), showStart && !review.active && label] }), review.storageUnavailable && (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.fileReviewHint, role: "status", children: t('review.storageUnavailable') })] }));
  }
  /** Mount the Git query only while the relations tab is open. */
  function CommitRelations({ hash, readCommit }) {
      const t = useText();
      const [inspection, setInspection] = (0, react_1.useState)();
      const [failed, setFailed] = (0, react_1.useState)(false);
      (0, react_1.useEffect)(() => {
          const controller = new AbortController();
          setFailed(false);
          setInspection(undefined);
          void readCommit({ hash, relationsOnly: true }, controller.signal).then(result => {
              if (controller.signal.aborted)
                  return;
              if (result.ok && result.value.inspection?.hash === hash)
                  setInspection(result.value.inspection);
              else
                  setFailed(true);
          }).catch(() => { if (!controller.signal.aborted)
              setFailed(true); });
          return () => controller.abort();
      }, [hash, readCommit]);
      const empty = inspection?.complete ? '—' : t('common.unknown');
      return inspection === undefined
          ? (0, jsx_runtime_1.jsx)("div", { role: "status", children: t(failed ? 'reachability.unknown' : 'reachability.loading') })
          : (0, jsx_runtime_1.jsxs)("dl", { className: styles_ts_1.css.detailsList, children: [(0, jsx_runtime_1.jsx)("dt", { children: t('reachability.head') }), (0, jsx_runtime_1.jsx)("dd", { children: inspection.head ? 'HEAD' : empty }), (0, jsx_runtime_1.jsx)("dt", { children: t('reachability.branch') }), (0, jsx_runtime_1.jsx)("dd", { children: inspection.branches.join(', ') || empty }), (0, jsx_runtime_1.jsx)("dt", { children: t('reachability.tag') }), (0, jsx_runtime_1.jsx)("dd", { children: inspection.tags.join(', ') || empty }), (0, jsx_runtime_1.jsx)("dt", { children: t('reachability.stash') }), (0, jsx_runtime_1.jsx)("dd", { children: inspection.stashes.join(', ') || empty })] });
  }
  function CommitDetails({ commit, repository, readCommit, compareActive, onCompare, onCollapse, readFile, readFileDiff, onParentJump, onChildJump, children, parentState, childState, currentBranch, remotes, display, avatar, readRevision }) {
      const t = useText();
      const [revision, setRevision] = (0, react_1.useState)(0);
      const [details, setDetails] = (0, react_1.useState)();
      const [detailsError, setDetailsError] = (0, react_1.useState)();
      const [tab, setTab] = (0, react_1.useState)('files');
      const changes = details?.fileChanges;
      const totals = (0, react_1.useMemo)(() => changes?.reduce((sum, change) => ({
          added: sum.added + (change.additions ?? 0),
          removed: sum.removed + (change.deletions ?? 0),
      }), { added: 0, removed: 0 }), [changes]);
      (0, react_1.useEffect)(() => {
          setDetails(undefined);
          setDetailsError(undefined);
          if (commit === undefined)
              return;
          let cancelled = false;
          const controller = new AbortController();
          void readCommit({ hash: commit.hash }, controller.signal).then(result => {
              if (cancelled)
                  return;
              if (result.ok)
                  setDetails(result.value);
              else
                  setDetailsError(result.error.message);
          }).catch((cause) => {
              if (!cancelled)
                  setDetailsError(cause instanceof Error ? cause.message : String(cause));
          });
          return () => { cancelled = true; controller.abort(); };
      }, [commit?.hash, readCommit, revision, readRevision]);
      if (commit === undefined)
          return (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.emptyDetails, children: t('details.select') });
      const signatureText = details?.signature
          ? `${t(`signature.${details.signature.status}`)}${details.signature.signer ? ` · ${details.signature.signer}` : ''}`
          : t('details.unsigned');
      const body = (details?.body ?? commit.body ?? '').trim();
      const message = body.startsWith(commit.subject + '\n') ? body.slice(commit.subject.length).trim() : body;
      return ((0, jsx_runtime_1.jsxs)("aside", { className: styles_ts_1.css.detailsPanel, "aria-label": t('details.aria'), "data-commit-card": true, children: [(0, jsx_runtime_1.jsxs)("div", { className: "gg-summary", children: [(0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.detailsHeading, children: [commit.refs.length > 0 && (0, jsx_runtime_1.jsx)(RefBadges, { refs: commit.refs, commitHash: commit.hash, currentBranch: currentBranch, remotes: remotes, combine: display.combineReferences }), (0, jsx_runtime_1.jsxs)("span", { className: "gg-short", children: [(0, jsx_runtime_1.jsx)("code", { children: shortHash(commit.hash) }), (0, jsx_runtime_1.jsx)(CopyButton, { value: commit.hash, label: t('common.copyHash'), iconOnly: true })] }), (0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.detailsActions, children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: onCompare, children: compareActive ? t('compare.close') : t('compare.open') }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.iconButton, "aria-label": t('details.collapse'), title: t('details.collapse'), onClick: onCollapse, children: (0, jsx_runtime_1.jsx)("svg", { width: "14", height: "14", viewBox: "0 0 16 16", "aria-hidden": "true", children: (0, jsx_runtime_1.jsx)("path", { d: "m3 10 5-5 5 5", fill: "none", stroke: "currentColor", strokeWidth: "1.5" }) }) })] })] }), (0, jsx_runtime_1.jsx)("strong", { children: commit.subject ? (0, jsx_runtime_1.jsx)(RichMessage_tsx_1.MessageText, { text: commit.subject, subject: true, markdown: display.richText }) : t('common.noSubject') }), (0, jsx_runtime_1.jsxs)("div", { className: "gg-byline", children: [(0, jsx_runtime_1.jsx)(Avatar, { email: commit.email, name: commit.author, avatar: avatar }), (0, jsx_runtime_1.jsx)("span", { title: commit.email, children: commit.author }), " \u00B7 ", formatDate(commit.date)] }), message && message !== commit.subject && (0, jsx_runtime_1.jsxs)("details", { className: styles_ts_1.css.message, "data-provisional-body": details === undefined || undefined, children: [(0, jsx_runtime_1.jsx)("summary", { children: t('details.message') }), (0, jsx_runtime_1.jsx)(RichMessage_tsx_1.RichMessage, { text: message, formatted: display.richText })] })] }), (0, jsx_runtime_1.jsxs)("div", { hidden: compareActive, children: [(0, jsx_runtime_1.jsxs)("div", { className: "gg-tabs", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", "data-detail-tab": "files", "aria-pressed": tab === 'files', onClick: () => setTab('files'), children: t('file.changedCount', { count: changes?.length ?? 0 }) }), (0, jsx_runtime_1.jsx)("button", { type: "button", "data-detail-tab": "info", "aria-pressed": tab === 'info', onClick: () => setTab('info'), children: t('details.info') }), (0, jsx_runtime_1.jsx)("button", { type: "button", "data-detail-tab": "relations", "aria-pressed": tab === 'relations', onClick: () => setTab('relations'), children: t('reachability.aria') }), totals && (totals.added > 0 || totals.removed > 0) && (0, jsx_runtime_1.jsxs)("span", { className: "gg-stats", children: [(0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.fileAdd, children: ["+", totals.added] }), " ", (0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.fileDel, children: ["\u2212", totals.removed] }), (0, jsx_runtime_1.jsx)("i", { children: (0, jsx_runtime_1.jsx)("i", { style: { width: (100 * totals.added / (totals.added + totals.removed)) + '%' } }) })] })] }), tab === 'info' && (0, jsx_runtime_1.jsxs)("dl", { className: styles_ts_1.css.detailsList, children: [(0, jsx_runtime_1.jsx)("dt", { children: "Hash" }), (0, jsx_runtime_1.jsx)("dd", { className: styles_ts_1.css.mono, children: commit.hash }), (0, jsx_runtime_1.jsx)("dt", { children: t('details.author') }), (0, jsx_runtime_1.jsxs)("dd", { children: [(0, jsx_runtime_1.jsx)(Avatar, { email: commit.email, name: commit.author, avatar: avatar }), " ", commit.author, " <", commit.email, ">"] }), (0, jsx_runtime_1.jsx)("dt", { children: t('details.authorDate') }), (0, jsx_runtime_1.jsx)("dd", { children: formatDate(commit.date) }), (0, jsx_runtime_1.jsx)("dt", { children: t('details.committerDate') }), (0, jsx_runtime_1.jsx)("dd", { children: formatDate(commit.committerDate) }), details !== undefined && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("dt", { children: t('details.committer') }), (0, jsx_runtime_1.jsxs)("dd", { children: [details.committer, " <", details.committerEmail, ">"] }), (0, jsx_runtime_1.jsx)("dt", { children: t('details.signature') }), (0, jsx_runtime_1.jsx)("dd", { title: signatureText, "data-signature-status": details.signature?.status, children: signatureText }), details.signature !== null && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("dt", { children: t('details.key') }), (0, jsx_runtime_1.jsx)("dd", { className: styles_ts_1.css.mono, children: details.signature.key === null ? t('common.unknown')
                                                      : (0, jsx_runtime_1.jsx)(CopyButton, { value: details.signature.key, label: t('details.copyKey'), className: styles_ts_1.css.linkButton, children: details.signature.key }) })] })] }))] }), tab === 'relations' && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("dl", { className: styles_ts_1.css.detailsList, children: [(0, jsx_runtime_1.jsx)("dt", { children: t('details.parents') }), (0, jsx_runtime_1.jsx)("dd", { className: styles_ts_1.css.parentList, children: commit.parents.length === 0 ? t('details.root') : commit.parents.map(parent => {
                                              const state = parentState(parent);
                                              return ((0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.parentRow, "data-parent-row": parent, "data-parent-state": state, children: [state === 'visible'
                                                          ? (0, jsx_runtime_1.jsx)("button", { type: "button", className: `${styles_ts_1.css.relatedHash} ${styles_ts_1.css.mono}`, "data-parent-jump": parent, "aria-label": t('details.parentJump', { hash: parent }), title: t('details.parentJump', { hash: parent }), onClick: () => onParentJump(parent), children: parent })
                                                          : (0, jsx_runtime_1.jsx)("code", { className: `${styles_ts_1.css.mono} ${styles_ts_1.css.relatedHash}`, title: parent, children: parent }), (0, jsx_runtime_1.jsx)(CopyButton, { value: parent, label: t('details.parentCopy'), iconOnly: true }), state !== 'visible' && (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.parentState, role: "status", children: t(state === 'hidden' ? 'details.parentHidden' : 'details.parentUnloaded') })] }, parent));
                                          }) }), children.length > 0 && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("dt", { children: t('details.children') }), (0, jsx_runtime_1.jsx)("dd", { className: styles_ts_1.css.parentList, "data-child-list": true, children: children.map(child => {
                                                      const state = childState(child);
                                                      return (0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.parentRow, "data-child-row": child, "data-child-state": state, children: [state === 'visible'
                                                                  ? (0, jsx_runtime_1.jsx)("button", { type: "button", className: `${styles_ts_1.css.relatedHash} ${styles_ts_1.css.mono}`, "data-child-jump": child, "aria-label": t('details.childJump', { hash: child }), title: t('details.childJump', { hash: child }), onClick: () => onChildJump(child), children: child })
                                                                  : (0, jsx_runtime_1.jsx)("code", { className: `${styles_ts_1.css.mono} ${styles_ts_1.css.relatedHash}`, title: child, children: child }), (0, jsx_runtime_1.jsx)(CopyButton, { value: child, label: t('common.copyHash'), iconOnly: true }), state !== 'visible' && (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.parentState, role: "status", children: t(state === 'hidden' ? 'details.childHidden' : 'details.childUnloaded') })] }, child);
                                                  }) })] })] }), (0, jsx_runtime_1.jsx)("div", { "data-commit-relations": true, children: (0, jsx_runtime_1.jsx)(CommitRelations, { hash: commit.hash, readCommit: readCommit }, readRevision) })] }), !details && !detailsError && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('details.loading') }), detailsError !== undefined && (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.error, role: "alert", children: [t('details.error', { message: detailsError }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: () => setRevision(current => current + 1), children: t('common.retry') })] }), changes && (0, jsx_runtime_1.jsx)("div", { hidden: tab !== 'files', children: changes.length === 0 ? (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('details.empty') }) :
                              (0, jsx_runtime_1.jsx)(CommitFiles, { commit: commit, repository: repository, changes: changes, readFile: readFile, readFileDiff: readFileDiff }) })] })] }));
  }
  function treeFiles(nodes) {
      return nodes.flatMap(node => node.kind === 'file' ? [node.change] : treeFiles(node.children));
  }
  function ReviewHandle({ panel, repository, horizontal = false }) {
      const label = useText()(horizontal ? 'details.resize' : 'details.width');
      const key = 'dsh-git-graph:review:' + (horizontal ? 'height:' : 'width:') + repository;
      const drag = (0, react_1.useRef)();
      const [size, setSize] = (0, react_1.useState)(0);
      const min = horizontal ? 240 : 20;
      const max = horizontal ? 1600 : 80;
      const apply = (0, react_1.useCallback)((value) => {
          const el = panel.current;
          if (!el)
              return;
          const actual = value === undefined || !Number.isFinite(value) ? undefined : Math.max(min, Math.min(max, Math.round(value)));
          if (horizontal) {
              el.toggleAttribute('data-resized', actual !== undefined);
              el.style.height = actual === undefined ? '' : actual + 'px';
          }
          else {
              el.style.setProperty('--gg-file-width', actual === undefined ? '' : actual + '%');
          }
          return actual;
      }, [horizontal, panel, min, max]);
      const persist = (value) => {
          const actual = apply(value);
          try {
              if (actual === undefined)
                  localStorage.removeItem(key);
              else
                  localStorage.setItem(key, String(actual));
          }
          catch { /* Storage is optional. */ }
      };
      (0, react_1.useLayoutEffect)(() => {
          const el = panel.current;
          if (!el)
              return;
          try {
              const saved = localStorage.getItem(key);
              if (saved !== null)
                  apply(Number(saved));
          }
          catch { /* Use default dimensions. */ }
          if (typeof ResizeObserver === 'undefined')
              return;
          const files = el.querySelector('.gg-files');
          const observer = new ResizeObserver(() => {
              if (el.clientWidth)
                  setSize(horizontal ? el.offsetHeight : Math.round(100 * (files?.offsetWidth ?? 0) / el.clientWidth));
          });
          observer.observe(el);
          if (files && !horizontal)
              observer.observe(files);
          return () => observer.disconnect();
      }, [panel, key, apply, horizontal]);
      return (0, jsx_runtime_1.jsx)("div", { className: horizontal ? 'gg-height-handle' : 'gg-width-handle', role: "separator", tabIndex: 0, "aria-orientation": horizontal ? 'horizontal' : 'vertical', title: label, "aria-label": label, "aria-valuemin": Math.min(size, min), "aria-valuemax": max, "aria-valuenow": size, onPointerDown: event => {
              if (event.button !== 0 || !panel.current)
                  return;
              event.preventDefault();
              drag.current = { start: horizontal ? event.clientY : event.clientX, size };
              event.currentTarget.setPointerCapture(event.pointerId);
          }, onPointerMove: event => {
              const d = drag.current;
              if (d && panel.current)
                  apply(d.size + (horizontal ? event.clientY - d.start : (event.clientX - d.start) * 100 / panel.current.clientWidth));
          }, onLostPointerCapture: () => {
              const el = panel.current;
              if (drag.current && el) {
                  const value = parseFloat(horizontal ? el.style.height : el.style.getPropertyValue('--gg-file-width'));
                  if (Number.isFinite(value))
                      persist(value);
              }
              drag.current = undefined;
          }, onDoubleClick: () => persist(), onKeyDown: event => {
              const keys = horizontal ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
              const index = keys.indexOf(event.key);
              if (index < 0 && event.key !== 'Enter')
                  return;
              event.preventDefault();
              event.stopPropagation();
              persist(event.key === 'Enter' ? undefined : size + (index ? 1 : -1) * (horizontal ? 24 : 2));
          } });
  }
  function CommitFiles({ commit, changes, repository, readFile, readFileDiff }) {
      const t = useText();
      const [view, setView] = (0, react_1.useState)('tree');
      const [query, setQuery] = (0, react_1.useState)('');
      const [onlyPending, setOnlyPending] = (0, react_1.useState)(false);
      // Undefined previews the first match in wide panels. Null explicitly closes the preview.
      const [selected, setSelected] = (0, react_1.useState)();
      const [wide, setWide] = (0, react_1.useState)(false);
      const container = (0, react_1.useRef)(null);
      const review = (0, file_review_ts_1.useFileReview)(repository, 'commit', commit.parents[0] ?? '', commit.hash, changes);
      const pending = review.active && onlyPending;
      const matches = (0, react_1.useMemo)(() => {
          const needle = query.trim().toLowerCase();
          return changes.filter(change => (!pending || !review.checked.has((0, settings_ts_1.fileChangeReviewKey)(change))) &&
              (change.newPath.toLowerCase().includes(needle) || change.oldPath.toLowerCase().includes(needle)));
      }, [changes, pending, query, review.checked]);
      const nodes = (0, react_1.useMemo)(() => view === 'tree' ? buildFileTree(matches, true) : [], [matches, view]);
      const ordered = (0, react_1.useMemo)(() => view === 'tree' ? treeFiles(nodes) : matches, [nodes, matches, view]);
      const index = ordered.findIndex(change => change.newPath === selected);
      const current = index >= 0 ? ordered[index] : wide && selected !== null ? ordered[0] : undefined;
      (0, react_1.useLayoutEffect)(() => {
          const el = container.current;
          if (!el || typeof ResizeObserver === 'undefined')
              return;
          const observer = new ResizeObserver(() => {
              if (el.clientWidth)
                  setWide(el.clientWidth >= 620);
          });
          observer.observe(el);
          return () => observer.disconnect();
      }, []);
      (0, react_1.useEffect)(() => {
          if (!review.active)
              setOnlyPending(false);
      }, [review.active]);
      (0, react_1.useEffect)(() => {
          const list = container.current?.querySelector('.gg-paths');
          const active = list?.querySelector('[aria-current=true]');
          if (!list || !active || !wide)
              return;
          const rect = active.getBoundingClientRect();
          const box = list.getBoundingClientRect();
          if (rect.top < box.top)
              list.scrollTop += rect.top - box.top;
          if (rect.bottom > box.bottom)
              list.scrollTop += rect.bottom - box.bottom;
      }, [current, view, wide]);
      const props = {
          review,
          scope: { origin: 'commit', hash: commit.hash, baseHash: commit.parents[0], historyHash: commit.hash, historySide: 'new', compareBaseHash: commit.hash },
          onOpenFile: (change) => setSelected(change.newPath),
      };
      const position = Math.max(0, index);
      return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("div", { ref: container, className: "gg-browser", "data-wide": wide, "data-previewing": !!current, children: [(0, jsx_runtime_1.jsxs)("div", { className: "gg-files", children: [(0, jsx_runtime_1.jsxs)("div", { className: "gg-tools", children: [(0, jsx_runtime_1.jsx)("input", { type: "search", "aria-label": t('details.search'), placeholder: t('details.search'), value: query, onChange: event => { setQuery(event.target.value); setSelected(undefined); } }), (0, jsx_runtime_1.jsx)(ViewToggle, { view: view, onChange: setView })] }), (0, jsx_runtime_1.jsx)("div", { className: "gg-paths", children: (0, jsx_runtime_1.jsx)(FilePreview.Provider, { value: { path: current?.newPath, pendingOnly: pending }, children: matches.length === 0 ? (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('details.noMatch') }) :
                                          view === 'tree' ? (0, jsx_runtime_1.jsx)(FileTree, { nodes: nodes, ...props }, query.trim() ? "search" : "browse") : (0, jsx_runtime_1.jsx)(FlatFileList, { changes: matches, ...props }) }) }), (0, jsx_runtime_1.jsxs)("div", { className: "gg-progress", children: [(0, jsx_runtime_1.jsx)(FileReviewControls, { review: review, showStart: true }), review.active && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("progress", { value: review.count, max: review.total, "aria-label": t('review.reviewed') }), (0, jsx_runtime_1.jsx)("button", { className: styles_ts_1.css.linkButton, type: "button", "aria-pressed": pending, onClick: () => { setOnlyPending(!pending); setSelected(undefined); }, children: t(pending ? 'details.all' : 'details.unread') })] })] })] }), wide && current && (0, jsx_runtime_1.jsx)(ReviewHandle, { panel: container, repository: repository }), current && (0, jsx_runtime_1.jsx)(FileViewer, { change: current, hash: commit.hash, baseHash: commit.parents[0], readFile: readFile, readFileDiff: readFileDiff, onClose: () => setSelected(null), back: !wide, navigation: (0, jsx_runtime_1.jsxs)("span", { className: "gg-nav", children: [review.active && (0, jsx_runtime_1.jsxs)("label", { children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: review.checked.has((0, settings_ts_1.fileChangeReviewKey)(current)), onChange: event => review.onToggle(current, event.target.checked) }), t('review.reviewed')] }), [-1, 1].map(step => {
                                      const next = ordered[position + step];
                                      const title = t(step < 0 ? 'details.prev' : 'details.next');
                                      return (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.iconButton, "aria-label": title, title: title, disabled: !next, onClick: () => next && setSelected(next.newPath), children: (0, jsx_runtime_1.jsx)("svg", { width: "14", height: "14", viewBox: "0 0 16 16", "aria-hidden": "true", children: (0, jsx_runtime_1.jsx)("path", { d: step < 0 ? 'm3 10 5-5 5 5' : 'm3 6 5 5 5-5', fill: "none", stroke: "currentColor", strokeWidth: "1.5" }) }) }, step);
                                  })] }) }, current.newPath)] }), (0, jsx_runtime_1.jsx)(ReviewHandle, { panel: container, repository: repository, horizontal: true })] });
  }
  function DiffStatusBadge({ status }) {
      return (0, jsx_runtime_1.jsx)(FileChangeStatus, { type: status });
  }
  function useDiffLayout() {
      const [layout, setLayout] = (0, react_1.useState)('unified');
      (0, react_1.useEffect)(() => {
          const narrow = () => {
              if (typeof window !== 'undefined' && window.innerWidth <= 900)
                  setLayout('unified');
          };
          narrow();
          window.addEventListener('resize', narrow);
          return () => window.removeEventListener('resize', narrow);
      }, []);
      return { layout, toggle: () => setLayout(current => current === 'unified' ? 'split' : 'unified') };
  }
  /** Read the whole Git blob on demand; switching versions discards late replies. */
  function FileSource({ hash, path, readFile }) {
      const t = useText();
      const [content, setContent] = (0, react_1.useState)();
      const [error, setError] = (0, react_1.useState)();
      const [revision, setRevision] = (0, react_1.useState)(0);
      (0, react_1.useEffect)(() => {
          let cancelled = false;
          const controller = new AbortController();
          setContent(undefined);
          setError(undefined);
          void readFile({ hash, path }, controller.signal).then(result => {
              if (cancelled)
                  return;
              if (result.ok)
                  setContent(result.value);
              else
                  setError(result.error.message);
          }).catch((cause) => {
              if (!cancelled)
                  setError(cause instanceof Error ? cause.message : String(cause));
          });
          return () => { cancelled = true; controller.abort(); };
      }, [hash, path, readFile, revision]);
      // Two text nodes keep even a many-line, bounded blob from creating a DOM
      // element per line. Copy uses the untouched text, including its final newline.
      const lineNumbers = (0, react_1.useMemo)(() => {
          const text = content?.text;
          if (text === undefined || text === null || text.length === 0)
              return '';
          const count = text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
          return Array.from({ length: count }, (_, index) => index + 1).join('\n');
      }, [content?.text]);
      return (0, jsx_runtime_1.jsxs)("div", { "data-source-file": true, "data-source-hash": hash, "data-source-path": path, children: [(0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.fileViewerToolbar, children: [(0, jsx_runtime_1.jsx)("span", { className: `${styles_ts_1.css.fileViewerMeta} ${styles_ts_1.css.mono}`, children: t('source.version', { hash: shortHash(hash), path }) }), content !== undefined && (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.fileViewerMeta, children: t('source.size', { size: content.size.toLocaleString() }) }), content?.kind === 'text' && !!content.text && (0, jsx_runtime_1.jsx)(Workspace_tsx_1.BlameButton, { hash: hash, path: path }), content?.kind === 'text' && content.text !== null && (0, jsx_runtime_1.jsx)(CopyButton, { value: content.text, label: t('source.copy'), hint: t('source.copy') })] }), error !== undefined && (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.error, role: "alert", children: [t('source.error', { message: error }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: () => setRevision(current => current + 1), children: t('common.retry') })] }), content === undefined && error === undefined && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('source.loading') }), content?.truncated === true && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('source.tooLarge', { size: content.size.toLocaleString() }) }), content !== undefined && !content.truncated && (content.kind === 'binary' || content.text === null) && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('source.binary') }), content?.kind === 'text' && !content.truncated && content.text !== null && (content.text.length === 0 ? (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('source.empty') }) :
                  (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.sourceViewer, "data-source-viewer": true, role: "region", "aria-label": t('source.aria'), children: [(0, jsx_runtime_1.jsx)("pre", { className: styles_ts_1.css.sourceLineNumbers, "aria-hidden": "true", children: lineNumbers }), (0, jsx_runtime_1.jsx)("pre", { className: styles_ts_1.css.sourceText, "data-source-text": true, tabIndex: 0, children: content.text })] }))] });
  }
  /** Read actual working-tree bytes; this is the no-host-opener fallback. */
  function WorktreeSource({ path, readFile, onClose }) {
      const t = useText();
      const [content, setContent] = (0, react_1.useState)();
      const [error, setError] = (0, react_1.useState)();
      const [revision, setRevision] = (0, react_1.useState)(0);
      (0, react_1.useEffect)(() => {
          let cancelled = false;
          const controller = new AbortController();
          setContent(undefined);
          setError(undefined);
          void readFile({ hash: domain_ts_1.WORKTREE_HASH, path }, controller.signal).then(result => {
              if (cancelled)
                  return;
              if (result.ok)
                  setContent(result.value);
              else
                  setError(result.error.message);
          }).catch((cause) => {
              if (!cancelled)
                  setError(cause instanceof Error ? cause.message : String(cause));
          });
          return () => { cancelled = true; controller.abort(); };
      }, [path, readFile, revision]);
      const lineNumbers = (0, react_1.useMemo)(() => {
          const text = content?.text;
          if (text === undefined || text === null || text.length === 0)
              return '';
          const count = text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
          return Array.from({ length: count }, (_, index) => index + 1).join('\n');
      }, [content?.text]);
      const lineEnding = content?.text?.includes('\r\n') === true ? 'CRLF' : content?.text?.includes('\n') === true ? 'LF' : '';
      return (0, jsx_runtime_1.jsxs)("div", { "data-current-file": true, "data-source-path": path, children: [(0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.fileViewerToolbar, children: [(0, jsx_runtime_1.jsxs)("span", { className: `${styles_ts_1.css.fileViewerMeta} ${styles_ts_1.css.mono}`, children: [t('worktree.current'), " \u00B7 ", path] }), lineEnding.length > 0 && (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.fileViewerMeta, "data-line-ending": lineEnding, children: lineEnding }), content !== undefined && (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.fileViewerMeta, children: t('source.size', { size: content.size.toLocaleString() }) }), content?.kind === 'text' && content.text !== null && (0, jsx_runtime_1.jsx)(CopyButton, { value: content.text, label: t('source.copy'), hint: t('source.copy') }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: onClose, children: t('common.close') })] }), error !== undefined && (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.error, role: "alert", children: [t('worktree.currentError', { message: error }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: () => setRevision(current => current + 1), children: t('common.retry') })] }), content === undefined && error === undefined && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('worktree.currentLoading') }), content?.truncated === true && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('source.tooLarge', { size: content.size.toLocaleString() }) }), content !== undefined && !content.truncated && (content.kind === 'binary' || content.text === null) && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('source.binary') }), content?.kind === 'text' && !content.truncated && content.text !== null && (content.text.length === 0
                  ? (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('source.empty') })
                  : (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.sourceViewer, "data-source-viewer": true, role: "region", "aria-label": t('worktree.current'), "data-line-ending": lineEnding, children: [(0, jsx_runtime_1.jsx)("pre", { className: styles_ts_1.css.sourceLineNumbers, "aria-hidden": "true", children: lineNumbers }), (0, jsx_runtime_1.jsx)("pre", { className: styles_ts_1.css.sourceText, "data-source-text": true, tabIndex: 0, children: content.text })] }))] });
  }
  /** One historical viewer shared by a commit's changes and any selected pair. */
  function FileViewer({ hash, baseHash, change, readFileDiff, readFile, onClose, navigation, back }) {
      const t = useText();
      const [diff, setDiff] = (0, react_1.useState)();
      const [error, setError] = (0, react_1.useState)();
      const [revision, setRevision] = (0, react_1.useState)(0);
      const [mode, setMode] = (0, react_1.useState)('diff');
      const [side, setSide] = (0, react_1.useState)('target');
      const diffLayout = useDiffLayout();
      const [whitespace, setWhitespace] = (0, react_1.useState)();
      const [contextLines, setContextLines] = (0, react_1.useState)(3);
      const path = change.newPath;
      (0, react_1.useEffect)(() => {
          let cancelled = false;
          const controller = new AbortController();
          setError(undefined);
          void readFileDiff({ ...(whitespace ? { whitespace } : {}), ...(contextLines === 3 ? {} : { contextLines }), hash, path, ...(baseHash === undefined ? {} : { baseHash }) }, controller.signal).then(result => {
              if (cancelled)
                  return;
              if (result.ok)
                  setDiff(result.value);
              else
                  setError(result.error.message);
          }).catch((cause) => {
              if (!cancelled)
                  setError(cause instanceof Error ? cause.message : String(cause));
          });
          return () => { cancelled = true; controller.abort(); };
      }, [hash, baseHash, path, readFileDiff, revision, contextLines, whitespace]);
      const hasChange = diff !== undefined && (diff.additions > 0 || diff.deletions > 0);
      const binaryLike = diff?.binary === true;
      const baseExists = baseHash !== undefined && change.type !== 'A';
      const targetExists = change.type !== 'D';
      // A deletion has no target blob. Its complete source belongs to the base;
      // renamed files read the matching old/new path for each selected version.
      const sourceSide = targetExists ? side : 'base';
      const sourceHash = sourceSide === 'base' ? baseHash : hash;
      const sourcePath = sourceSide === 'base' ? change.oldPath : change.newPath;
      return ((0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.fileViewer, "data-file-viewer": true, children: [(0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.fileViewerHeader, children: [(0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.fileViewerTitle, children: [(0, jsx_runtime_1.jsx)(DiffStatusBadge, { status: change.type }), (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.mono, title: change.type === 'R' ? `${change.oldPath} → ${path}` : path, children: change.type === 'R' ? `${change.oldPath} → ${path}` : path })] }), (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.fileViewerMeta, children: mode === 'diff' && diff !== undefined && !diff.binary && `+${diff.additions} −${diff.deletions}` }), (0, jsx_runtime_1.jsx)(CopyButton, { value: mode === 'source' ? sourcePath : path, label: t('common.copyPath'), iconOnly: !!navigation }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: onClose, children: t(back ? 'details.back' : 'common.close') })] }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.fileViewerToolbar, children: [navigation, (0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.viewToggle, role: "group", "aria-label": t('file.contentMode'), children: [(0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": mode === 'diff', className: mode === 'diff' ? `${styles_ts_1.css.viewToggleBtn} ${styles_ts_1.css.viewToggleActive}` : styles_ts_1.css.viewToggleBtn, onClick: () => setMode('diff'), children: t('file.diffMode') }), (0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": mode === 'source', className: mode === 'source' ? `${styles_ts_1.css.viewToggleBtn} ${styles_ts_1.css.viewToggleActive}` : styles_ts_1.css.viewToggleBtn, onClick: () => setMode('source'), children: t('source.mode') })] }), mode === 'source' && (0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.viewToggle, role: "group", "aria-label": t('source.side'), children: [(0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": sourceSide === 'base', disabled: !baseExists, title: !baseExists ? t('source.absent') : baseHash, className: sourceSide === 'base' ? `${styles_ts_1.css.viewToggleBtn} ${styles_ts_1.css.viewToggleActive}` : styles_ts_1.css.viewToggleBtn, onClick: () => setSide('base'), children: t('source.old') }), (0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": sourceSide === 'target', disabled: !targetExists, title: !targetExists ? t('source.absent') : hash, className: sourceSide === 'target' ? `${styles_ts_1.css.viewToggleBtn} ${styles_ts_1.css.viewToggleActive}` : styles_ts_1.css.viewToggleBtn, onClick: () => setSide('target'), children: t('source.new') })] }), mode === 'diff' && (0, jsx_runtime_1.jsx)(Workspace_tsx_1.SpaceSelect, { value: whitespace, set: setWhitespace }), mode === 'diff' && (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, "data-diff-layout-toggle": true, "aria-pressed": diffLayout.layout === 'split', "aria-label": t('diff.layout'), title: t('diff.layout'), onClick: diffLayout.toggle, children: diffLayout.layout === 'split' ? t('diff.unified') : t('diff.split') })] }), mode === 'source' && (sourceHash === undefined ? (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('source.absent') }) :
                  (0, jsx_runtime_1.jsx)(FileSource, { hash: sourceHash, path: sourcePath, readFile: readFile }, `${sourceHash}:${sourcePath}`)), mode === 'diff' && error !== undefined && (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.error, role: "alert", children: [t('diff.error', { message: error }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: () => setRevision(current => current + 1), children: t('common.retry') })] }), mode === 'diff' && diff === undefined && error === undefined && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('diff.loading') }), mode === 'diff' && diff !== undefined && !hasChange && binaryLike && ((0, jsx_runtime_1.jsx)(Workspace_tsx_1.Pictures, { path: path, oldPath: diff.oldPath, base: diff.status === "A" ? undefined : baseHash, hash: diff.status === "D" ? undefined : hash, fallback: (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('diff.binary') }) })), mode === 'diff' && diff !== undefined && !hasChange && !binaryLike && ((0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('diff.noChanges') })), mode === 'diff' && diff !== undefined && hasChange && (0, jsx_runtime_1.jsx)(DiffBody_tsx_1.DiffBody, { t: t, context: contextLines, expand: setContextLines, diff: diff, path: path, layout: diffLayout.layout })] }));
  }
  function WorkingTreeChangesPanel({ changes, error, commits, headHash, onCompareBase, onClose, onOpenFile, onRetry }) {
      const t = useText();
      const [view, setView] = (0, react_1.useState)('tree');
      const [baseline, setBaseline] = (0, react_1.useState)('');
      return ((0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.workingTreePanel, "data-working-tree-panel": true, children: [(0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.workingTreeHeader, children: [(0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.fileViewerTitle, children: [t('worktree.title'), changes !== undefined ? ` (${changes.changes.length})` : ''] }), (0, jsx_runtime_1.jsx)(ViewToggle, { view: view, onChange: setView }), (0, jsx_runtime_1.jsx)(Workspace_tsx_1.Manage, {}), (0, jsx_runtime_1.jsxs)("select", { className: styles_ts_1.css.select, value: baseline, "aria-label": t('worktree.baseline'), "data-worktree-baseline-select": true, onChange: event => setBaseline(event.target.value), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: t('worktree.chooseBaseline') }), commits.map(commit => (0, jsx_runtime_1.jsxs)("option", { value: commit.hash, children: [shortHash(commit.hash), " \u00B7 ", commit.subject] }, commit.hash))] }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, disabled: baseline.length === 0, "data-worktree-baseline-compare": true, onClick: () => { if (baseline.length > 0)
                              onCompareBase(baseline); }, children: t('worktree.compareBaseline') }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: onClose, children: t('common.close') })] }), error !== undefined && (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.error, role: "alert", children: [t('worktree.error', { message: error }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: onRetry, children: t('common.retry') })] }), changes === undefined && error === undefined && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('worktree.loading') }), changes !== undefined && changes.changes.length === 0 && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('worktree.empty') }), changes !== undefined && changes.changes.length > 0 && ((0, jsx_runtime_1.jsx)(FileChangesView, { changes: changes.changes, view: view, onOpenFile: change => onOpenFile(change.newPath), scope: { origin: 'worktree', ...(headHash == null ? {} : { hash: headHash, historyHash: headHash, historySide: 'old', compareBaseHash: headHash }) } }))] }));
  }
  function WorkingTreeFileViewer({ path, baseHash, readWorkingTreeFile, onClose }) {
      const t = useText();
      const [diff, setDiff] = (0, react_1.useState)();
      const [error, setError] = (0, react_1.useState)();
      const [revision, setRevision] = (0, react_1.useState)(0);
      const diffLayout = useDiffLayout();
      const [whitespace, setWhitespace] = (0, react_1.useState)();
      const [contextLines, setContextLines] = (0, react_1.useState)(3);
      (0, react_1.useEffect)(() => {
          let cancelled = false;
          const controller = new AbortController();
          setError(undefined);
          void readWorkingTreeFile({ ...(whitespace ? { whitespace } : {}), ...(contextLines === 3 ? {} : { contextLines }), path }, controller.signal).then(result => {
              if (cancelled)
                  return;
              if (result.ok)
                  setDiff(result.value);
              else
                  setError(result.error.message);
          }).catch((cause) => {
              if (!cancelled)
                  setError(cause instanceof Error ? cause.message : String(cause));
          });
          return () => { cancelled = true; controller.abort(); };
      }, [path, readWorkingTreeFile, revision, contextLines, whitespace]);
      const hasChange = diff !== undefined && (diff.additions > 0 || diff.deletions > 0);
      const binaryLike = diff?.binary === true;
      return ((0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.fileViewer, "data-working-tree-file-viewer": true, children: [(0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.fileViewerHeader, children: [(0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.fileViewerTitle, children: [diff !== undefined && (0, jsx_runtime_1.jsx)(DiffStatusBadge, { status: diff.status }), (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.mono, title: path, children: diff?.status === 'R' ? `${diff.oldPath} → ${path}` : path })] }), (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.fileViewerMeta, children: diff !== undefined && !diff.binary && `${t('worktree.label')} · +${diff.additions} −${diff.deletions}` }), (0, jsx_runtime_1.jsx)(CopyButton, { value: path, label: t('common.copyPath') }), (0, jsx_runtime_1.jsx)(Workspace_tsx_1.SpaceSelect, { value: whitespace, set: setWhitespace }), diff !== undefined && !diff.binary && hasChange && (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, "data-diff-layout-toggle": true, "aria-pressed": diffLayout.layout === 'split', "aria-label": t('diff.layout'), title: t('diff.layout'), onClick: diffLayout.toggle, children: diffLayout.layout === 'split' ? t('diff.unified') : t('diff.split') }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: onClose, children: t('common.close') })] }), error !== undefined && (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.error, role: "alert", children: [t('worktree.diffError', { message: error }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: () => setRevision(current => current + 1), children: t('common.retry') })] }), diff === undefined && error === undefined && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('worktree.diffLoading') }), diff !== undefined && !hasChange && binaryLike && ((0, jsx_runtime_1.jsx)(Workspace_tsx_1.Pictures, { path: path, oldPath: diff.oldPath, base: diff.status === "A" ? undefined : baseHash, hash: diff.status === "D" ? undefined : 'WORKTREE', fallback: (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('diff.binary') }) })), diff !== undefined && !hasChange && !binaryLike && ((0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('worktree.noChanges') })), diff !== undefined && hasChange && (0, jsx_runtime_1.jsx)(DiffBody_tsx_1.DiffBody, { t: t, context: contextLines, expand: setContextLines, diff: diff, path: path, layout: diffLayout.layout })] }));
  }
  /** Diffs one file between an explicitly selected historical commit and disk. */
  function WorktreeCompareFileViewer({ baseHash, change, readWorkingTreeFile, onClose }) {
      const t = useText();
      const [diff, setDiff] = (0, react_1.useState)();
      const [error, setError] = (0, react_1.useState)();
      const [revision, setRevision] = (0, react_1.useState)(0);
      const diffLayout = useDiffLayout();
      const [whitespace, setWhitespace] = (0, react_1.useState)();
      const [contextLines, setContextLines] = (0, react_1.useState)(3);
      const path = change.newPath;
      (0, react_1.useEffect)(() => {
          let cancelled = false;
          const controller = new AbortController();
          setError(undefined);
          void readWorkingTreeFile({ ...(whitespace ? { whitespace } : {}), ...(contextLines === 3 ? {} : { contextLines }), path, baseHash, oldPath: change.oldPath }, controller.signal).then(result => {
              if (cancelled)
                  return;
              if (result.ok)
                  setDiff(result.value);
              else
                  setError(result.error.message);
          }).catch((cause) => {
              if (!cancelled)
                  setError(cause instanceof Error ? cause.message : String(cause));
          });
          return () => { cancelled = true; controller.abort(); };
      }, [baseHash, change.oldPath, path, readWorkingTreeFile, revision, contextLines, whitespace]);
      const hasChange = diff !== undefined && (diff.additions > 0 || diff.deletions > 0);
      return ((0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.fileViewer, "data-worktree-file-viewer": true, children: [(0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.fileViewerHeader, children: [(0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.fileViewerTitle, children: [diff !== undefined && (0, jsx_runtime_1.jsx)(DiffStatusBadge, { status: diff.status }), (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.mono, title: path, children: diff?.status === 'R' ? `${diff.oldPath} → ${path}` : path })] }), (0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.fileViewerMeta, children: [t('worktree.compareBase'), " \u00B7 ", shortHash(baseHash)] }), (0, jsx_runtime_1.jsx)(CopyButton, { value: path, label: t('common.copyPath') }), (0, jsx_runtime_1.jsx)(Workspace_tsx_1.SpaceSelect, { value: whitespace, set: setWhitespace }), diff !== undefined && !diff.binary && hasChange && (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, "data-diff-layout-toggle": true, "aria-pressed": diffLayout.layout === 'split', "aria-label": t('diff.layout'), title: t('diff.layout'), onClick: diffLayout.toggle, children: diffLayout.layout === 'split' ? t('diff.unified') : t('diff.split') }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: onClose, children: t('common.close') })] }), error !== undefined && (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.error, role: "alert", children: [t('worktree.diffError', { message: error }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: () => setRevision(current => current + 1), children: t('common.retry') })] }), diff === undefined && error === undefined && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('worktree.diffLoading') }), diff !== undefined && !hasChange && diff.binary && (0, jsx_runtime_1.jsx)(Workspace_tsx_1.Pictures, { path: path, oldPath: diff.oldPath, base: diff.status === "A" ? undefined : baseHash, hash: diff.status === "D" ? undefined : 'WORKTREE', fallback: (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('diff.binary') }) }), diff !== undefined && !hasChange && !diff.binary && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('worktree.noChanges') }), diff !== undefined && hasChange && (0, jsx_runtime_1.jsx)(DiffBody_tsx_1.DiffBody, { t: t, context: contextLines, expand: setContextLines, diff: diff, path: path, layout: diffLayout.layout })] }));
  }
  /** Compare one historical commit against the actual on-disk working tree. */
  function WorktreeComparisonPanel({ baseHash, compare, readWorkingTreeFile, onClose, readRevision }) {
      const t = useText();
      const [result, setResult] = (0, react_1.useState)();
      const [error, setError] = (0, react_1.useState)();
      const [file, setFile] = (0, react_1.useState)();
      const [view, setView] = (0, react_1.useState)('list');
      const [revision, setRevision] = (0, react_1.useState)(0);
      const root = (0, react_1.useRef)(null);
      // Reader identities may be re-created by the slot owner; keep the effect tied
      // to the exact repository/base generation so a stable response cannot be
      // aborted by an unrelated parent render.
      const readCompare = (0, react_1.useRef)(compare);
      readCompare.current = compare;
      (0, react_1.useEffect)(() => {
          root.current?.scrollIntoView({ block: 'nearest' });
      }, [baseHash]);
      (0, react_1.useEffect)(() => {
          let cancelled = false;
          const controller = new AbortController();
          setResult(undefined);
          setError(undefined);
          void readCompare.current({ baseHash, targetHash: domain_ts_1.WORKTREE_HASH }, controller.signal).then(response => {
              if (cancelled)
                  return;
              if (response.ok)
                  setResult(response.value);
              else
                  setError(response.error.message);
          }).catch((cause) => {
              if (!cancelled)
                  setError(cause instanceof Error ? cause.message : String(cause));
          });
          return () => { cancelled = true; controller.abort(); };
      }, [baseHash, readRevision, revision]);
      return ((0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.comparePanel, "data-worktree-compare": true, ref: root, children: [(0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.compareRow, children: [(0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.fileViewerTitle, children: t('worktree.compareTitle') }), (0, jsx_runtime_1.jsxs)("span", { className: `${styles_ts_1.css.compareHint} ${styles_ts_1.css.mono}`, "data-worktree-baseline": true, children: [t('worktree.compareBase'), " ", baseHash] }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: onClose, children: t('common.close') })] }), error !== undefined && (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.error, role: "alert", children: [t('worktree.compareError', { message: error }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: () => setRevision(current => current + 1), children: t('common.retry') })] }), result === undefined && error === undefined && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('worktree.compareLoading') }), result !== undefined && ((0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.fileChanges, children: [(0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.fileChangesHeaderRow, children: [(0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.fileChangesTitle, children: t('worktree.compareFiles', { count: result.changes.length }) }), (0, jsx_runtime_1.jsx)(ViewToggle, { view: view, onChange: setView })] }), (0, jsx_runtime_1.jsx)(FileChangesView, { changes: result.changes, view: view, onOpenFile: setFile, scope: { origin: 'worktree-compare', baseHash, historyHash: baseHash, historySide: 'old', compareBaseHash: baseHash } }), file !== undefined && (0, jsx_runtime_1.jsx)(WorktreeCompareFileViewer, { baseHash: baseHash, change: file, readWorkingTreeFile: readWorkingTreeFile, onClose: () => setFile(undefined) }, `${baseHash}:${file.newPath}:${readRevision}`)] }))] }));
  }
  function ComparePanel({ targetHash, repository, initialBaseHash, commits, compare, readFileDiff, readFile, onClose, readRevision }) {
      const t = useText();
      const candidates = commits.filter(commit => commit.hash !== targetHash);
      const [preferredBase, setPreferredBase] = (0, react_1.useState)(() => initialBaseHash ?? candidates[0]?.hash);
      const baseHash = (candidates.some(commit => commit.hash === preferredBase) ? preferredBase : candidates[0]?.hash) ?? '';
      const [read, setRead] = (0, react_1.useState)();
      const [file, setFile] = (0, react_1.useState)();
      const [view, setView] = (0, react_1.useState)('list');
      const [revision, setRevision] = (0, react_1.useState)(0);
      const readSequence = (0, react_1.useRef)(0);
      // A resolved old request may land after the selector changed. Reading the
      // state through the current base/target pair keeps that reply and its review
      // controls out of the new range; the sequence stops it replacing a newer one.
      const currentRead = read?.baseHash === baseHash && read.targetHash === targetHash ? read : undefined;
      const result = currentRead?.kind === 'ok' ? currentRead.result : undefined;
      const error = currentRead?.kind === 'error' ? currentRead.message : undefined;
      const review = (0, file_review_ts_1.useFileReview)(repository, 'comparison', baseHash, targetHash, result?.changes ?? []);
      (0, react_1.useEffect)(() => {
          const requestBase = baseHash;
          const requestTarget = targetHash;
          const sequence = ++readSequence.current;
          setRead(undefined);
          setFile(undefined);
          if (requestBase.length === 0 || requestBase === requestTarget)
              return;
          let cancelled = false;
          const controller = new AbortController();
          const current = () => !cancelled && sequence === readSequence.current;
          void compare({ baseHash: requestBase, targetHash: requestTarget }, controller.signal).then(res => {
              if (!current())
                  return;
              if (res.ok)
                  setRead({ baseHash: requestBase, targetHash: requestTarget, kind: 'ok', result: res.value });
              else
                  setRead({ baseHash: requestBase, targetHash: requestTarget, kind: 'error', message: res.error.message });
          }).catch((cause) => {
              if (current()) {
                  setRead({ baseHash: requestBase, targetHash: requestTarget, kind: 'error',
                      message: cause instanceof Error ? cause.message : String(cause) });
              }
          });
          return () => { cancelled = true; controller.abort(); };
      }, [baseHash, targetHash, compare, revision, readRevision]);
      return ((0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.comparePanel, "data-compare-panel": true, children: [(0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.compareRow, children: [(0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.fileViewerTitle, children: t('compare.title') }), (0, jsx_runtime_1.jsxs)("select", { className: `${styles_ts_1.css.select} ${styles_ts_1.css.selectWide}`, value: baseHash, onChange: event => {
                              // Remove old-range files and controls immediately, before the next request effect.
                              setFile(undefined);
                              setRead(undefined);
                              setPreferredBase(event.target.value);
                          }, "aria-label": t('compare.base'), children: [baseHash.length === 0 && (0, jsx_runtime_1.jsx)("option", { value: "", children: t('compare.selectDifferent') }), candidates.map(commit => ((0, jsx_runtime_1.jsxs)("option", { value: commit.hash, children: [shortHash(commit.hash), " \u00B7 ", commit.subject || t('common.noSubject')] }, commit.hash)))] }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: onClose, children: t('common.close') })] }), baseHash.length > 0 && baseHash !== targetHash && (0, jsx_runtime_1.jsx)("div", { className: `${styles_ts_1.css.compareHint} ${styles_ts_1.css.mono}`, "data-compare-range": true, children: t('compare.range', { base: shortHash(baseHash), target: shortHash(targetHash) }) }), baseHash.length > 0 && baseHash !== targetHash && result === undefined && error === undefined && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('compare.loading') }), error !== undefined && (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.error, role: "alert", children: [t('compare.error', { message: error }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: () => setRevision(current => current + 1), children: t('common.retry') })] }), result !== undefined && ((0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.fileChanges, children: [(0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.fileChangesHeaderRow, children: [(0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.fileChangesTitle, children: t('file.changedCount', { count: result.changes.length }) }), result.changes.length > 0 && (0, jsx_runtime_1.jsx)(FileReviewControls, { review: review }), (0, jsx_runtime_1.jsx)(ViewToggle, { view: view, onChange: setView })] }), result.changes.length === 0 && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.compareHint, children: t('compare.empty') }), (0, jsx_runtime_1.jsx)(FileChangesView, { changes: result.changes, view: view, onOpenFile: change => setFile(change), review: review, scope: { origin: 'compare', hash: targetHash, baseHash, historyHash: targetHash, historySide: 'new', compareBaseHash: baseHash } }), file !== undefined && (0, jsx_runtime_1.jsx)(FileViewer, { hash: targetHash, baseHash: baseHash, change: file, readFileDiff: readFileDiff, readFile: readFile, onClose: () => setFile(undefined) }, `${baseHash}:${targetHash}:${file.newPath}`)] }))] }));
  }
  function Avatar({ email, name, avatar }) {
      const t = useText();
      const [failed, setFailed] = (0, react_1.useState)(false);
      (0, react_1.useEffect)(() => setFailed(false), [avatar?.image]);
      // The deterministic initials remain visible while loading and after failure.
      const palette = ['#2563c7', '#8a4fbb', '#087967', '#995b24', '#5b55c5', '#4559b4', '#13738a'];
      let seed = 0;
      for (const char of email)
          seed = (seed * 31 + char.charCodeAt(0)) >>> 0;
      const colour = palette[seed % palette.length];
      const initial = (name.trim().charAt(0) || '?').toLocaleUpperCase();
      const image = !failed && avatar?.image ? avatar.image : undefined;
      // "Not loaded yet" and "this email has no public avatar" look the same on
      // screen, so only the second one explains itself on hover.
      const missing = image === undefined && avatar !== undefined && avatar.image === null && !avatar.unavailable;
      const provider = avatar?.provider === 'github' ? 'GitHub' : avatar?.provider === 'host' ? t('avatar.providerHost') : 'Gravatar';
      const title = image !== undefined
          ? t('avatar.source', { provider })
          : missing ? t('avatar.missing', { email, name }) : name;
      return (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.avatar, style: { color: `color-mix(in srgb, ${colour} 72%, var(--git-graph-text))` }, "aria-hidden": "true", title: title, "data-avatar-provider": image === undefined ? 'initials' : avatar?.provider, children: image === undefined ? initial : (0, jsx_runtime_1.jsx)("img", { src: image, alt: "", loading: "lazy", onError: () => setFailed(true) }) });
  }
  function MetadataStrip({ readMetadata, readRevision, onOpenTag, onOpenStash, showTags = true, showStashes = true }) {
      const t = useText();
      const [open, setOpen] = (0, react_1.useState)(false);
      const [metadata, setMetadata] = (0, react_1.useState)();
      const [error, setError] = (0, react_1.useState)();
      const [revision, setRevision] = (0, react_1.useState)(0);
      (0, react_1.useEffect)(() => {
          if (!open)
              return;
          const controller = new AbortController();
          setMetadata(undefined);
          setError(undefined);
          void readMetadata(controller.signal).then(result => {
              if (controller.signal.aborted)
                  return;
              if (result.ok)
                  setMetadata(result.value);
              else
                  setError(result.error.message);
          }).catch((cause) => {
              if (!controller.signal.aborted)
                  setError(cause instanceof Error ? cause.message : String(cause));
          });
          return () => controller.abort();
      }, [open, readMetadata, readRevision, revision]);
      return ((0, jsx_runtime_1.jsxs)("details", { className: styles_ts_1.css.metadataStrip, onToggle: event => setOpen(event.currentTarget.open), children: [(0, jsx_runtime_1.jsxs)("summary", { children: [t('metadata.tags'), metadata === undefined ? '' : ` (${metadata.tags.length})`, " \u00B7 ", t('metadata.stashes'), metadata === undefined ? '' : ` (${metadata.stashes.length})`] }), error !== undefined && (0, jsx_runtime_1.jsxs)("div", { role: "status", children: [t('metadata.error', { message: error }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.linkButton, onClick: () => setRevision(current => current + 1), children: t('common.retry') })] }), metadata === undefined && error === undefined && (0, jsx_runtime_1.jsx)("div", { children: t('metadata.loading') }), metadata !== undefined && metadata.tags.length === 0 && metadata.stashes.length === 0 && (0, jsx_runtime_1.jsx)("div", { children: t('metadata.empty') }), metadata !== undefined && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [showTags && metadata.tags.length > 0 && ((0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.metadataGroup, children: [(0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.metadataLabel, children: t('metadata.tags') }), metadata.tags.map(tag => ((0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.metaTag, title: tag.annotated ? `${tag.detail?.objectHash ?? ''} · ${tag.detail?.tagger ?? ''}` : t('metadata.lightweight'), children: (0, jsx_runtime_1.jsxs)(CopyButton, { value: tag.name, label: t(onOpenTag ? 'tag.detailsAria' : 'refs.copy', { name: tag.name }), className: styles_ts_1.css.metaCopy, tagRef: tag.name, copy: onOpenTag === undefined, ...(onOpenTag === undefined ? {} : { onClick: () => { onOpenTag(tag.name); } }), children: [tag.name, tag.annotated ? ' ⚑' : ''] }) }, tag.name)))] })), showStashes && metadata.stashes.length > 0 && ((0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.metadataGroup, children: [(0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.metadataLabel, children: t('metadata.stashes') }), metadata.stashes.map(stash => ((0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.metaStash, title: `${stash.message} · ${stash.author}`, children: (0, jsx_runtime_1.jsx)(CopyButton, { value: stash.selector, label: onOpenStash === undefined ? t('refs.copy', { name: stash.selector })
                                          : t('stash.open', { selector: stash.selector.replace(/^refs\//u, '') }), className: styles_ts_1.css.metaCopy, stashRef: stash.hash, copy: onOpenStash === undefined, ...(onOpenStash === undefined ? {} : { onClick: () => { onOpenStash(stash); } }), children: stash.selector.replace(/^refs\//u, '') }) }, stash.selector)))] }))] })] }));
  }
  /** Shared precise tag detail for graph labels and the bottom metadata list. */
  function TagDetailsPanel({ tag, markdown, onClose, onLocate }) {
      const t = useText();
      const detail = tag.detail;
      const targetHash = detail?.targetHash ?? tag.targetHash;
      const signature = detail?.signature;
      const signatureText = signature === null || signature === undefined
          ? t('details.unsigned')
          : signature.status === 'E'
              ? t('tag.signaturePending')
              : `${t(`signature.${signature.status}`)}${signature.signer === null || signature.signer === undefined ? '' : ` · ${signature.signer}`}`;
      return ((0, jsx_runtime_1.jsxs)("section", { className: styles_ts_1.css.tagDetails, "data-tag-details": true, "aria-label": t('tag.detailsAria', { name: tag.name }), children: [(0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.detailsHeading, children: [(0, jsx_runtime_1.jsx)("strong", { children: tag.name }), (0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.detailsActions, children: [(0, jsx_runtime_1.jsx)(CopyButton, { value: tag.name, label: t('refs.copy', { name: tag.name }) }), targetHash !== undefined && (0, jsx_runtime_1.jsx)(CopyButton, { value: targetHash, label: t('tag.copyTarget') }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: onClose, children: t('common.close') })] })] }), (0, jsx_runtime_1.jsxs)("dl", { className: styles_ts_1.css.detailsList, children: [(0, jsx_runtime_1.jsx)("dt", { children: t('metadata.tags') }), (0, jsx_runtime_1.jsx)("dd", { children: tag.annotated ? t('tag.annotated') : t('tag.lightweight') }), tag.annotated && detail !== null && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("dt", { children: t('tag.object') }), (0, jsx_runtime_1.jsx)("dd", { className: styles_ts_1.css.mono, "data-tag-object": true, children: detail.objectHash }), (0, jsx_runtime_1.jsx)("dt", { children: t('tag.tagger') }), (0, jsx_runtime_1.jsxs)("dd", { children: [detail.tagger, " <", detail.taggerEmail, ">"] }), (0, jsx_runtime_1.jsx)("dt", { children: t('tag.date') }), (0, jsx_runtime_1.jsx)("dd", { children: formatDate(detail.taggerDate) })] }), (0, jsx_runtime_1.jsx)("dt", { children: t('tag.target') }), (0, jsx_runtime_1.jsxs)("dd", { className: styles_ts_1.css.mono, "data-tag-target": true, children: [targetHash ?? (0, jsx_runtime_1.jsx)("span", { role: "status", children: t('tag.unreachable') }), targetHash !== undefined && (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.linkButton, onClick: () => onLocate(targetHash), children: t('tag.locate') })] }), (0, jsx_runtime_1.jsx)("dt", { children: t('tag.signature') }), (0, jsx_runtime_1.jsx)("dd", { "data-tag-signature": signature?.status ?? 'none', children: signatureText })] }), tag.annotated && detail !== null && detail.message.length > 0 && ((0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.stashSection, children: [(0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.fileChangesTitle, children: t('tag.message') }), (0, jsx_runtime_1.jsx)(RichMessage_tsx_1.RichMessage, { text: detail.message, formatted: false, markdown: markdown })] }))] }));
  }
  function StashDetailsPanel({ hash, metadata, readCommit, compare, readFileDiff, readFile, readRevision, onClose }) {
      const t = useText();
      const [details, setDetails] = (0, react_1.useState)();
      const [error, setError] = (0, react_1.useState)();
      const [file, setFile] = (0, react_1.useState)();
      const [revision, setRevision] = (0, react_1.useState)(0);
      (0, react_1.useEffect)(() => {
          let cancelled = false;
          const controller = new AbortController();
          setDetails(undefined);
          setError(undefined);
          setFile(undefined);
          void (async () => {
              // Reflog selectors can be renumbered. Verify the selected full hash on every open.
              const entries = await metadata(controller.signal);
              if (cancelled)
                  return;
              if (!entries.ok)
                  throw new Error(entries.error.message);
              const stash = entries.value.stashes.find(entry => entry.hash === hash);
              if (stash === undefined)
                  throw new Error(t('stash.missing'));
              const stashCommit = await readCommit({ hash: stash.hash }, controller.signal);
              if (cancelled)
                  return;
              if (!stashCommit.ok)
                  throw new Error(stashCommit.error.message);
              const baseHash = stashCommit.value.parents[0] ?? stash.baseHash;
              const indexHash = stashCommit.value.parents[1] ?? null;
              const untrackedHash = stashCommit.value.parents[2] ?? stash.untrackedFilesHash;
              const [worktree, index, untracked] = await Promise.all([
                  // A staged-only edit belongs under the index, so compare the saved worktree to that index.
                  indexHash === null ? Promise.resolve(undefined) : compare({ baseHash: indexHash, targetHash: stash.hash }, controller.signal),
                  indexHash === null ? Promise.resolve(undefined) : compare({ baseHash, targetHash: indexHash }, controller.signal),
                  untrackedHash === null ? Promise.resolve(undefined) : readCommit({ hash: untrackedHash }, controller.signal),
              ]);
              if (cancelled)
                  return;
              if (worktree !== undefined && !worktree.ok)
                  throw new Error(worktree.error.message);
              if (index !== undefined && !index.ok)
                  throw new Error(index.error.message);
              if (untracked !== undefined && !untracked.ok)
                  throw new Error(untracked.error.message);
              setDetails({
                  stash,
                  baseHash,
                  indexHash,
                  untrackedHash,
                  worktreeChanges: worktree !== undefined && worktree.ok ? worktree.value.changes : stashCommit.value.fileChanges,
                  indexChanges: index !== undefined && index.ok ? index.value.changes : [],
                  untrackedChanges: untracked !== undefined && untracked.ok ? untracked.value.fileChanges : [],
              });
          })().catch((cause) => {
              if (!cancelled)
                  setError(cause instanceof Error ? cause.message : String(cause));
          });
          return () => { cancelled = true; controller.abort(); };
      }, [compare, hash, metadata, readCommit, readRevision, revision, t]);
      if (error !== undefined)
          return (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.error, role: "alert", "data-stash-error": true, children: [t('details.error', { message: error }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: () => setRevision(current => current + 1), children: t('common.retry') })] });
      if (details === undefined)
          return (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, role: "status", "data-stash-loading": true, children: t('details.loading') });
      const { stash, baseHash, indexHash, untrackedHash, worktreeChanges, indexChanges, untrackedChanges } = details;
      const selector = stash.selector.replace(/^refs\//u, '');
      const section = (title, changes, base, target) => changes.length > 0 && ((0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.stashSection, children: [(0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.fileChangesTitle, children: title }), (0, jsx_runtime_1.jsx)(FlatFileList, { changes: changes, scope: { origin: 'stash', stashHash: hash,
                      ...(base === undefined ? {} : { baseHash: base, compareBaseHash: base }), historyHash: target, historySide: 'new' }, onOpenFile: change => setFile({ change, hash: target, ...(base === undefined ? {} : { baseHash: base }) }), expanded: file?.hash === target ? { change: file.change, content: (0, jsx_runtime_1.jsx)(FileViewer, { hash: target, baseHash: file.baseHash, change: file.change, readFileDiff: readFileDiff, readFile: readFile, onClose: () => setFile(undefined) }, `${target}:${file.change.newPath}`) } : undefined })] }));
      const hashFields = [
          [t('stash.hash'), hash, t('stash.copyHash')],
          [t('stash.base'), baseHash, t('common.copyHash')],
          [t('stash.index'), indexHash, t('common.copyHash')],
          [t('stash.untracked'), untrackedHash, t('common.copyHash')],
      ];
      return ((0, jsx_runtime_1.jsxs)("section", { className: styles_ts_1.css.detailsPanel, "data-stash-details": true, "aria-label": t('stash.detailsAria', { selector }), children: [(0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.detailsHeading, children: [(0, jsx_runtime_1.jsx)("strong", { children: selector }), (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.detailsActions, children: (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: onClose, children: t('common.close') }) })] }), section(indexChanges.length + untrackedChanges.length === 0 ? t('file.changedCount', { count: worktreeChanges.length })
                  : t('stash.worktreeChanges'), worktreeChanges, indexHash ?? baseHash, hash), indexHash !== null && section(t('stash.indexChanges'), indexChanges, baseHash, indexHash), untrackedHash !== null && section(t('stash.untrackedChanges'), untrackedChanges, undefined, untrackedHash), worktreeChanges.length + indexChanges.length + untrackedChanges.length === 0 && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('stash.noFiles') }), (0, jsx_runtime_1.jsxs)("details", { className: styles_ts_1.css.message, children: [(0, jsx_runtime_1.jsx)("summary", { children: t('stash.more') }), (0, jsx_runtime_1.jsxs)("dl", { className: styles_ts_1.css.detailsList, children: [(0, jsx_runtime_1.jsx)("dt", { children: t('details.author') }), (0, jsx_runtime_1.jsxs)("dd", { children: [stash.author, " <", stash.email, "> \u00B7 ", formatDate(stash.date)] }), (0, jsx_runtime_1.jsx)("dt", { children: t('details.message') }), (0, jsx_runtime_1.jsx)("dd", { children: stash.message }), (0, jsx_runtime_1.jsx)("dt", { children: t('stash.selector') }), (0, jsx_runtime_1.jsx)("dd", { children: (0, jsx_runtime_1.jsx)(CopyButton, { value: stash.selector, label: t('stash.copySelector'), children: selector }) }), hashFields.map(([label, value, copyLabel]) => value === null ? null : (0, jsx_runtime_1.jsxs)(react_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("dt", { children: label }), (0, jsx_runtime_1.jsxs)("dd", { className: styles_ts_1.css.parentRow, children: [(0, jsx_runtime_1.jsx)("code", { className: `${styles_ts_1.css.mono} ${styles_ts_1.css.relatedHash}`, title: value, children: value }), (0, jsx_runtime_1.jsx)(CopyButton, { value: value, label: copyLabel, iconOnly: true })] })] }, label))] })] }), (0, jsx_runtime_1.jsx)(CommitRelations, { hash: hash, readCommit: readCommit }, readRevision)] }));
  }
  /** Pointer capture keeps a drag local and cleans up when this header unmounts. */
  function ColumnResizer({ column, width, onChange }) {
      const t = useText();
      const drag = (0, react_1.useRef)();
      const handleRef = (0, react_1.useRef)(null);
      const [actualWidth, setActualWidth] = (0, react_1.useState)(width);
      (0, react_1.useLayoutEffect)(() => {
          const cell = handleRef.current?.parentElement;
          if (cell === undefined || cell === null)
              return;
          const measure = () => setActualWidth(Math.round(cell.getBoundingClientRect().width));
          measure();
          const observer = new ResizeObserver(measure);
          observer.observe(cell);
          return () => observer.disconnect();
      }, [width]);
      const label = t(column === 'hash' ? 'column.commit' : `column.${column}`);
      return (0, jsx_runtime_1.jsx)("span", { ref: handleRef, className: styles_ts_1.css.columnResize, role: "separator", tabIndex: 0, "aria-orientation": "vertical", "aria-label": t('column.resize', { column: label }), title: t('column.resize', { column: label }), "aria-valuemin": settings_ts_1.COLUMN_LIMITS[column][0], "aria-valuemax": settings_ts_1.COLUMN_LIMITS[column][1], "aria-valuenow": actualWidth, onPointerDown: event => { event.preventDefault(); drag.current = { x: event.clientX, width: actualWidth }; event.currentTarget.setPointerCapture(event.pointerId); }, onPointerMove: event => { if (drag.current !== undefined)
              onChange(column, drag.current.width + event.clientX - drag.current.x); }, onPointerUp: event => { drag.current = undefined; event.currentTarget.releasePointerCapture(event.pointerId); }, onPointerCancel: () => { drag.current = undefined; }, onLostPointerCapture: () => { drag.current = undefined; }, onDoubleClick: () => onChange(column, settings_ts_1.DEFAULT_DISPLAY_SETTINGS.columnWidths[column]), onKeyDown: event => { if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
              event.preventDefault();
              event.stopPropagation();
              onChange(column, actualWidth + (event.key === 'ArrowRight' ? 10 : -10));
          } } });
  }
  /* ------------------------------------------------------------------ *
   * Chrome: icons, one sheet shell, and the panels that replace the old
   * inline control wall. Sheets cover the graph instead of pushing it down.
   * ------------------------------------------------------------------ */
  function BranchGlyph() {
      return ((0, jsx_runtime_1.jsxs)("svg", { width: "13", height: "13", viewBox: "0 0 16 16", "aria-hidden": "true", children: [(0, jsx_runtime_1.jsxs)("g", { fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", children: [(0, jsx_runtime_1.jsx)("path", { d: "M4.5 4.4v7.2" }), (0, jsx_runtime_1.jsx)("path", { d: "M4.5 8.2h3a2.4 2.4 0 0 1 2.4 2.4v.6" })] }), (0, jsx_runtime_1.jsx)("circle", { cx: "4.5", cy: "3", r: "1.6", fill: "currentColor" }), (0, jsx_runtime_1.jsx)("circle", { cx: "4.5", cy: "13", r: "1.6", fill: "currentColor" }), (0, jsx_runtime_1.jsx)("circle", { cx: "9.9", cy: "13", r: "1.6", fill: "currentColor" })] }));
  }
  function ChevronGlyph({ direction = 'down' }) {
      return ((0, jsx_runtime_1.jsx)("svg", { width: "10", height: "10", viewBox: "0 0 10 10", "aria-hidden": "true", children: (0, jsx_runtime_1.jsx)("path", { d: direction === 'up' ? 'M2 6.5 5 3.5 8 6.5' : 'M2 3.5 5 6.5 8 3.5', fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round" }) }));
  }
  function CloseGlyph() {
      return ((0, jsx_runtime_1.jsx)("svg", { width: "11", height: "11", viewBox: "0 0 12 12", "aria-hidden": "true", children: (0, jsx_runtime_1.jsx)("path", { d: "M2.6 2.6 9.4 9.4M9.4 2.6 2.6 9.4", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round" }) }));
  }
  function FunnelGlyph() {
      return ((0, jsx_runtime_1.jsx)("svg", { width: "13", height: "13", viewBox: "0 0 16 16", "aria-hidden": "true", children: (0, jsx_runtime_1.jsx)("path", { d: "M2 3.2h12L9.4 8.4v4.2l-2.8 1.2V8.4L2 3.2Z", fill: "none", stroke: "currentColor", strokeWidth: "1.3", strokeLinejoin: "round" }) }));
  }
  function SearchGlyph() {
      return ((0, jsx_runtime_1.jsxs)("svg", { width: "13", height: "13", viewBox: "0 0 16 16", "aria-hidden": "true", children: [(0, jsx_runtime_1.jsx)("circle", { cx: "7", cy: "7", r: "4.2", fill: "none", stroke: "currentColor", strokeWidth: "1.5" }), (0, jsx_runtime_1.jsx)("path", { d: "M10.2 10.2 13.4 13.4", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round" })] }));
  }
  function RefreshGlyph() {
      return ((0, jsx_runtime_1.jsxs)("svg", { width: "14", height: "14", viewBox: "0 0 16 16", "aria-hidden": "true", children: [(0, jsx_runtime_1.jsx)("path", { d: "M13 8a5 5 0 1 1-1.7-3.8", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round" }), (0, jsx_runtime_1.jsx)("path", { d: "M13.2 2.6v3.2H10", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round" })] }));
  }
  function SlidersGlyph() {
      return ((0, jsx_runtime_1.jsxs)("svg", { width: "14", height: "14", viewBox: "0 0 16 16", "aria-hidden": "true", children: [(0, jsx_runtime_1.jsx)("g", { fill: "none", stroke: "currentColor", strokeWidth: "1.4", strokeLinecap: "round", children: (0, jsx_runtime_1.jsx)("path", { d: "M2.6 4.6h10.8M2.6 11.4h10.8" }) }), (0, jsx_runtime_1.jsx)("circle", { cx: "6", cy: "4.6", r: "1.9", fill: "var(--git-graph-bg)", stroke: "currentColor", strokeWidth: "1.4" }), (0, jsx_runtime_1.jsx)("circle", { cx: "10.4", cy: "11.4", r: "1.9", fill: "var(--git-graph-bg)", stroke: "currentColor", strokeWidth: "1.4" })] }));
  }
  function Dropdown({ label, repository = false, filter = false, children }) {
      return ((0, jsx_runtime_1.jsx)("div", { className: `${styles_ts_1.css.dropdown}${repository ? ` ${styles_ts_1.css.repositoryDropdown}` : ''}`, role: "dialog", "aria-label": label, "data-git-graph-dropdown": true, "data-filter-menu": filter || undefined, children: children }));
  }
  function RepositoryGlyph({ kind }) {
      return (0, jsx_runtime_1.jsx)("svg", { width: "14", height: "14", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.35", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: (0, jsx_runtime_1.jsx)("path", { d: kind === 'submodule' ? 'M2 5h4l1.2 1.3H14v6.1H2zM8 8v3m-1.5-1.5h3' : 'M3 3.3h10v9.5H3a1 1 0 0 1-1-1V4.3a1 1 0 0 1 1-1ZM2 10.5h11M5 5.9h4' }) });
  }
  function repositoryName(path) {
      return path.split(/[/\\]/u).filter(Boolean).at(-1) ?? path;
  }
  function repositoryTitle(repository) {
      return repository.path;
  }
  /** The top bar keeps the old basename for direct submodules, while workspace rows stay full paths. */
  function repositoryTriggerLabel(repository) {
      if (repository.id?.startsWith('sub:') === true)
          return repositoryName(repository.path);
      return repository.label;
  }
  function repositoryAddErrorText(t, code, message) {
      if (code === 'gitGraph/invalid-repository-path')
          return t('repository.addErrorInvalid');
      if (code === 'gitGraph/repository-outside-workspace')
          return t('repository.addErrorOutside');
      if (code === 'gitGraph/repository-not-root')
          return t('repository.addErrorNotRoot');
      if (code === 'gitGraph/repository-permission')
          return t('repository.addErrorPermission');
      if (code === 'gitGraph/repository-unavailable')
          return t('repository.addErrorUnavailable');
      if (code === 'gitGraph/not-repository')
          return t('repository.addErrorNotGit');
      return t('repository.addErrorGeneric', { message });
  }
  /**
   * The repository surface reuses the existing dropdown and native form/buttons.
   * The list is a menu; depth and path inputs keep their own arrow-key behavior,
   * so keyboard navigation never moves between repository rows from a field.
   */
  function RepositoryMenu({ repositories, current, ignored, scanDepth, scanning, addError, addPending, onDepth, onScan, onSelect, onRemove, onRestoreMain, onAdd, onClearAddError }) {
      const t = useText();
      const list = (0, react_1.useRef)(null);
      const depthInput = (0, react_1.useRef)(null);
      const [path, setPath] = (0, react_1.useState)('');
      const [localError, setLocalError] = (0, react_1.useState)();
      const visible = repositories.repositories.filter(repository => !(0, repository_preferences_ts_1.isRepositoryHidden)(repository, ignored));
      const main = visible.filter(repository => repository.kind === 'main');
      const submodules = visible.filter(repository => repository.kind === 'submodule');
      const workspace = visible.filter(repository => repository.kind === 'workspace');
      const mainRecord = repositories.repositories.find(repository => repository.kind === 'main');
      const restoreMain = ignored.includes('main') && mainRecord?.available === true;
      (0, react_1.useLayoutEffect)(() => {
          const target = list.current?.querySelector('[aria-current="true"]')
              ?? list.current?.querySelector('[data-repository-select]:not(:disabled)')
              ?? depthInput.current;
          target?.focus();
      }, []);
      const row = (repository) => {
          const selected = repository.id === current;
          return (0, jsx_runtime_1.jsxs)("li", { className: styles_ts_1.css.repositoryRowItem, children: [(0, jsx_runtime_1.jsxs)("button", { type: "button", "data-repository-select": true, className: `${styles_ts_1.css.branchRow} ${styles_ts_1.css.repositoryRow}${selected ? ` ${styles_ts_1.css.branchRowActive}` : ''}`, "aria-current": selected ? 'true' : undefined, disabled: !repository.available, title: repositoryTitle(repository), onClick: () => onSelect(repository.id), children: [(0, jsx_runtime_1.jsx)(RepositoryGlyph, { kind: repository.kind }), (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.branchRowName, children: repository.label }), selected && (0, jsx_runtime_1.jsx)("svg", { width: "14", height: "14", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", className: styles_ts_1.css.repositoryCheck, "aria-hidden": "true", children: (0, jsx_runtime_1.jsx)("path", { d: "m3.5 8 2.8 2.8 6.2-6.2" }) }), !repository.available && (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.repositoryUnavailable, children: t('repository.uninitialized') })] }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.repositoryRemove, "aria-label": t('repository.remove', { path: repository.label }), title: t('repository.remove', { path: repository.label }), onClick: () => {
                          onRemove(repository);
                          requestAnimationFrame(() => list.current?.querySelector('[data-repository-select]:not(:disabled)')?.focus());
                      }, children: (0, jsx_runtime_1.jsx)(CloseGlyph, {}) })] }, (0, domain_ts_1.repositoryIgnoreKey)(repository.id));
      };
      const group = (title, entries) => entries.length === 0 ? null : (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("li", { className: styles_ts_1.css.sheetGroupTitle, children: title }), entries.map(row)] });
      return (0, jsx_runtime_1.jsxs)(Dropdown, { label: t('repository.switch'), repository: true, children: [(0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.repositoryScan, children: [(0, jsx_runtime_1.jsx)("label", { htmlFor: "dsh-git-graph-scan-depth", children: t('repository.scanDepth') }), (0, jsx_runtime_1.jsx)("input", { ref: depthInput, id: "dsh-git-graph-scan-depth", type: "number", min: 0, max: domain_ts_1.MAX_REPOSITORY_SCAN_DEPTH, step: 1, value: scanDepth, disabled: scanning, onChange: event => onDepth(Number(event.target.value)) }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: onScan, disabled: scanning, children: scanning ? t('repository.scanning') : t('repository.scan') })] }), (0, jsx_runtime_1.jsxs)("ul", { className: styles_ts_1.css.branchList, ref: list, onKeyDown: event => {
                      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')
                          return;
                      if (!(event.target instanceof HTMLElement) || event.target.dataset.repositorySelect === undefined)
                          return;
                      const options = Array.from(event.currentTarget.querySelectorAll('[data-repository-select]:not(:disabled)'));
                      if (options.length === 0)
                          return;
                      event.preventDefault();
                      event.stopPropagation();
                      const index = options.findIndex(option => option === document.activeElement);
                      const step = event.key === 'ArrowDown' ? 1 : -1;
                      options[(index + step + options.length) % options.length]?.focus();
                  }, children: [visible.length === 0 && !restoreMain && (0, jsx_runtime_1.jsx)("li", { className: styles_ts_1.css.repositoryEmpty, children: t('repository.empty') }), restoreMain && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("li", { className: styles_ts_1.css.sheetGroupTitle, children: t('repository.main') }), (0, jsx_runtime_1.jsx)("li", { className: styles_ts_1.css.repositoryRowItem, children: (0, jsx_runtime_1.jsxs)("button", { type: "button", "data-repository-select": true, className: `${styles_ts_1.css.branchRow} ${styles_ts_1.css.repositoryRow}`, onClick: onRestoreMain, children: [(0, jsx_runtime_1.jsx)(RepositoryGlyph, { kind: "main" }), (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.branchRowName, children: t('repository.restoreMain') })] }) })] }), group(t('repository.main'), main), group(t('repository.submodules'), submodules), group(t('repository.workspace'), workspace)] }), (0, jsx_runtime_1.jsxs)("form", { className: styles_ts_1.css.repositoryAdd, onSubmit: event => {
                      event.preventDefault();
                      const normalized = (0, domain_ts_1.normalizeRepositoryPath)(path);
                      if (normalized === null) {
                          setLocalError(t('repository.addErrorInvalid'));
                          return;
                      }
                      setLocalError(undefined);
                      void onAdd(normalized);
                  }, children: [(0, jsx_runtime_1.jsx)("label", { htmlFor: "dsh-git-graph-add-path", children: t('repository.addPath') }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.repositoryAddRow, children: [(0, jsx_runtime_1.jsx)("input", { id: "dsh-git-graph-add-path", type: "text", value: path, disabled: addPending, placeholder: "frontend/shared", autoComplete: "off", spellCheck: false, onChange: event => {
                                      setPath(event.target.value);
                                      setLocalError(undefined);
                                      onClearAddError();
                                  } }), (0, jsx_runtime_1.jsx)("button", { type: "submit", className: styles_ts_1.css.secondaryButton, disabled: addPending, children: addPending ? t('repository.adding') : t('repository.add') })] }), (localError ?? addError) !== undefined && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.repositoryError, role: "alert", children: localError ?? addError })] })] });
  }
  /**
   * Branch navigation stays read-only. Selecting a branch focuses exactly that
   * branch and jumps to its tip; checkout is a separate explicit menu/double-click
   * action and never runs from a normal row click.
   */
  function BranchMenu({ branches, focused, selectedRefs, presets, fallback, onSelect, onToggle, onShowAll, onApplyPreset }) {
      const t = useText();
      const openBranchMenu = (0, react_1.useContext)(BranchMenuContext);
      const [query, setQuery] = (0, react_1.useState)('');
      const needle = query.trim().toLocaleLowerCase();
      const matches = (branch) => needle.length === 0 || branch.name.toLocaleLowerCase().includes(needle);
      const local = branches.filter(branch => branch.kind === 'local' && matches(branch));
      const remote = branches.filter(branch => branch.kind === 'remote' && matches(branch));
      const row = (branch) => {
          const ref = (0, domain_ts_1.branchRef)(branch);
          const selected = selectedRefs.includes(ref);
          return ((0, jsx_runtime_1.jsxs)("li", { className: styles_ts_1.css.branchPickerRow, "data-branch-selected": selected, children: [(0, jsx_runtime_1.jsx)("label", { className: styles_ts_1.css.branchFilterCheck, title: t('branch.filterAria', { name: ref }), children: (0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: selected, "data-filter-ref": ref, "aria-label": t('branch.filterAria', { name: ref }), onChange: () => onToggle(branch) }) }), (0, jsx_runtime_1.jsxs)("button", { type: "button", "data-current": branch.isCurrent, "data-branch-ref": ref, title: t('branch.jump', { name: branch.name }), className: ref === focused || selected ? `${styles_ts_1.css.branchRow} ${styles_ts_1.css.branchRowActive}` : styles_ts_1.css.branchRow, ...(branchMenuHandlers(openBranchMenu, branch, fallback) ?? {}), onClick: () => onSelect(branch), children: [(0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.branchRowName, children: branch.name }), branch.isCurrent && (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.branchRowBadge, children: t('branch.current') }), (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.branchRowMeta, children: shortHash(branch.hash) })] })] }, `${branch.kind}:${branch.name}`));
      };
      return ((0, jsx_runtime_1.jsxs)(Dropdown, { label: t('branch.title'), children: [branches.length > 0 && ((0, jsx_runtime_1.jsx)("input", { className: styles_ts_1.css.branchSearch, type: "search", value: query, onChange: event => setQuery(event.target.value), placeholder: t('branch.search'), "aria-label": t('branch.search'), autoFocus: true })), (0, jsx_runtime_1.jsxs)("ul", { className: styles_ts_1.css.branchList, children: [(0, jsx_runtime_1.jsx)("li", { children: (0, jsx_runtime_1.jsxs)("button", { type: "button", className: styles_ts_1.css.branchRow, onClick: onShowAll, title: t('branch.showAll'), children: [(0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.branchRowName, children: t('branch.showAll') }), (0, jsx_runtime_1.jsx)(CloseGlyph, {})] }) }), local.length > 0 && (0, jsx_runtime_1.jsx)("li", { className: styles_ts_1.css.sheetGroupTitle, children: t('branch.local') }), local.map(row), remote.length > 0 && (0, jsx_runtime_1.jsx)("li", { className: styles_ts_1.css.sheetGroupTitle, children: t('branch.remote') }), remote.map(row), local.length === 0 && remote.length === 0 && ((0, jsx_runtime_1.jsx)("li", { className: styles_ts_1.css.sheetNote, children: branches.length === 0 ? t('branch.empty') : t('find.noMatches') }))] }), presets.length > 0 && ((0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.branchPresetList, "data-branch-presets": true, children: [(0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.sheetGroupTitle, children: t('branch.presets') }), presets.map(preset => ((0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, "data-branch-preset": preset.name, title: t('branch.applyPreset', { name: preset.name }), onClick: () => onApplyPreset(preset), children: preset.name }, preset.name)))] }))] }));
  }
  function FilterMenu({ selectedRefs, presets, onApplyPreset, refFilter, startup, includeAll, firstParent, branchGlob, onRefFilter, onStartup, onIncludeAll, onFirstParent, onBranchGlob, onSavePreset, onReset, onClose }) {
      const t = useText();
      const restricted = selectedRefs.length > 0 || !!branchGlob.trim();
      const [presetName, setPresetName] = (0, react_1.useState)('');
      const [presetFeedback, setPresetFeedback] = (0, react_1.useState)();
      const savePreset = () => {
          const error = onSavePreset(presetName);
          if (error !== undefined) {
              setPresetFeedback(error);
              return;
          }
          setPresetFeedback(t('filter.presetSaved', { name: presetName.trim() }));
          setPresetName('');
      };
      return ((0, jsx_runtime_1.jsxs)(Dropdown, { label: t('filter.title'), filter: true, children: [(0, jsx_runtime_1.jsxs)("div", { className: "gg-filter-head", children: [(0, jsx_runtime_1.jsx)("strong", { children: t('filter.title') }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => { onReset(); setPresetName(''); setPresetFeedback(undefined); }, children: t('filter.reset') }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: onClose, "aria-label": t('common.close'), title: t('common.close'), children: "\u00D7" })] }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.dropdownBody, children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("div", { className: "gg-filter-label", children: t('toolbar.refFilter') }), (0, jsx_runtime_1.jsx)("div", { className: "gg-filter-kinds", role: "group", "aria-label": t('toolbar.refFilter'), children: [['all', 'toolbar.allRefs'], ['head', 'toolbar.localBranches'], ['remote', 'toolbar.remoteBranches'], ['tag', 'metadata.tags']].map(([value, key]) => (0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": refFilter === value, onClick: () => { if (refFilter !== value)
                                          onRefFilter(value); }, children: t(key) }, value)) })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsxs)("div", { className: "gg-filter-label", children: [t('toolbar.branch'), presets.length > 0 && (0, jsx_runtime_1.jsxs)("select", { "aria-label": t('branch.presets'), value: "", onChange: event => {
                                              const preset = presets.find(item => item.name === event.target.value);
                                              if (preset)
                                                  onApplyPreset(preset);
                                          }, children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: t('branch.presets') }), presets.map(item => (0, jsx_runtime_1.jsx)("option", { value: item.name, children: item.name }, item.name))] })] }), (0, jsx_runtime_1.jsx)("input", { type: "text", value: branchGlob, className: styles_ts_1.css.search, onChange: event => { onBranchGlob(event.target.value); setPresetFeedback(undefined); }, placeholder: t('toolbar.branchPlaceholder'), "aria-label": t('toolbar.branch') }), !!branchGlob.trim() && (0, jsx_runtime_1.jsxs)("div", { className: "gg-preset", children: [(0, jsx_runtime_1.jsx)("input", { className: styles_ts_1.css.search, type: "text", value: presetName, "data-branch-preset-name": true, onChange: event => { setPresetName(event.target.value); setPresetFeedback(undefined); }, onKeyDown: event => { if (event.key === 'Enter' && !event.nativeEvent.isComposing && presetName.trim()) {
                                              event.preventDefault();
                                              savePreset();
                                          } }, placeholder: t('filter.presetName'), "aria-label": t('filter.presetName') }), (0, jsx_runtime_1.jsx)("button", { type: "button", disabled: !presetName.trim(), "data-save-branch-preset": true, onClick: savePreset, children: t('filter.savePreset') })] }), presetFeedback && (0, jsx_runtime_1.jsx)("div", { role: "status", children: presetFeedback })] }), (0, jsx_runtime_1.jsxs)("div", { className: "gg-history", children: [(0, jsx_runtime_1.jsxs)("label", { children: [t('filter.scope'), restricted ? (0, jsx_runtime_1.jsx)("span", { title: branchGlob || selectedRefs.join(', '), children: branchGlob.trim() ? t('filter.matching') : t('filter.selected', { count: selectedRefs.length }) }) :
                                          (0, jsx_runtime_1.jsxs)("select", { value: includeAll ? 'all' : 'head', onChange: event => onIncludeAll(event.target.value === 'all'), children: [(0, jsx_runtime_1.jsx)("option", { value: "all", children: t('toolbar.includeAll') }), (0, jsx_runtime_1.jsx)("option", { value: "head", children: t('filter.head') })] })] }), (0, jsx_runtime_1.jsxs)("label", { children: [t('toolbar.firstParent'), (0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: firstParent, onChange: event => onFirstParent(event.target.checked) })] }), (0, jsx_runtime_1.jsxs)("label", { children: [t('filter.startup'), (0, jsx_runtime_1.jsxs)("select", { value: startup, "data-branch-startup": true, onChange: event => onStartup(event.target.value), children: [(0, jsx_runtime_1.jsx)("option", { value: "all", children: t('filter.startupAll') }), (0, jsx_runtime_1.jsx)("option", { value: "current", children: t('filter.startupCurrent') }), (0, jsx_runtime_1.jsx)("option", { value: "selected", children: t('filter.startupSelected') })] })] })] })] })] }));
  }
  /** Compact find controls: the count and three actions share one row. */
  function FindBar({ count, index, onPrev, onNext, onClear }) {
      const t = useText();
      return ((0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.findBar, "data-find-bar": true, children: [(0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.findCount, children: count === 0 ? t('find.noMatches') : `${index + 1}/${count}` }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.iconButton, onClick: onPrev, disabled: count === 0, title: t('find.previous'), "aria-label": t('find.previous'), children: (0, jsx_runtime_1.jsx)(ChevronGlyph, { direction: "up" }) }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.iconButton, onClick: onNext, disabled: count === 0, title: t('find.next'), "aria-label": t('find.next'), children: (0, jsx_runtime_1.jsx)(ChevronGlyph, { direction: "down" }) }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.iconButton, onClick: onClear, title: t('find.clear'), "aria-label": t('find.clear'), children: (0, jsx_runtime_1.jsx)(CloseGlyph, {}) })] }));
  }
  const COLUMN_CHOICES = [['showDate', 'column.date'], ['showAuthor', 'column.author'], ['showHash', 'column.commit']];
  const ORDER_CHOICES = [['date', 'toolbar.sortDate'], ['author-date', 'toolbar.sortAuthorDate'], ['topological', 'toolbar.sortTopological']];
  function ColumnContextMenu({ point, display, sort, onDisplay, onSort, onClose }) {
      const t = useText();
      return (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.contextMenu, role: "menu", "aria-label": t('column.settings'), "data-git-graph-context-menu": true, "data-column-menu": true, style: floatingPoint(point.x + 2, point.y + 2, MENU_WIDTH, 6 * MENU_ITEM_HEIGHT + 12), onKeyDown: event => {
              event.stopPropagation();
              if (event.key === 'Escape') {
                  event.preventDefault();
                  onClose();
                  return;
              }
              if (event.key === 'Tab') {
                  onClose();
                  return;
              }
              if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')
                  return;
              event.preventDefault();
              const items = Array.from(event.currentTarget.querySelectorAll('button'));
              const index = items.findIndex(item => item === event.target);
              items[(index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
          }, children: [COLUMN_CHOICES.map(([key, label], index) => (0, jsx_runtime_1.jsxs)("button", { type: "button", autoFocus: index === 0, tabIndex: -1, role: "menuitemcheckbox", "aria-checked": display[key], className: styles_ts_1.css.contextMenuItem, onClick: () => { onDisplay(key); onClose(); }, children: [(0, jsx_runtime_1.jsx)("span", { "aria-hidden": "true", children: display[key] ? '✓' : ' ' }), t(label)] }, key)), (0, jsx_runtime_1.jsx)("hr", {}), ORDER_CHOICES.map(([value, label]) => (0, jsx_runtime_1.jsxs)("button", { type: "button", tabIndex: -1, role: "menuitemradio", "aria-checked": sort === value, className: styles_ts_1.css.contextMenuItem, onClick: () => { onSort(value); onClose(); }, children: [(0, jsx_runtime_1.jsx)("span", { "aria-hidden": "true", children: sort === value ? '✓' : ' ' }), t(label)] }, value))] });
  }
  function GitGraphView(props) {
      return (0, jsx_runtime_1.jsx)(exports.TextContext.Provider, { value: props.t, children: (0, jsx_runtime_1.jsx)(GitGraphRepositoriesView, { repositories: props.repositories, addRepository: props.addRepository, forRepository: props.forRepository, canOpenWorkspacePath: props.canOpenWorkspacePath, openWorkspacePath: props.openWorkspacePath }, props.sessionId) });
  }
  /** A missing/foreign listing must never make the page itself unrenderable. */
  function listedRepositories(listing) {
      return Array.isArray(listing?.repositories) ? listing.repositories : [];
  }
  function mergeRepository(entries, entry) {
      const index = entries.findIndex(repository => repository.id === entry.id);
      if (index < 0)
          return [...entries, entry];
      return entries.map((repository, current) => current === index ? entry : repository);
  }
  function GitGraphRepositoriesView({ repositories, addRepository, forRepository, canOpenWorkspacePath, openWorkspacePath }) {
      const t = useText();
      const [listing, setListing] = (0, react_1.useState)();
      const [workspace, setWorkspace] = (0, react_1.useState)();
      const [preferences, setPreferences] = (0, react_1.useState)();
      const preferencesRef = (0, react_1.useRef)();
      preferencesRef.current = preferences;
      const preferencesTouched = (0, react_1.useRef)(false);
      const [appliedDepth, setAppliedDepth] = (0, react_1.useState)(0);
      const [repository, setRepository] = (0, react_1.useState)(undefined);
      const [revision, setRevision] = (0, react_1.useState)(0);
      const [listingError, setListingError] = (0, react_1.useState)();
      const [listingPending, setListingPending] = (0, react_1.useState)(false);
      const [addError, setAddError] = (0, react_1.useState)();
      const [addPending, setAddPending] = (0, react_1.useState)(false);
      const [focusRepository, setFocusRepository] = (0, react_1.useState)(0);
      const addController = (0, react_1.useRef)();
      const listingGeneration = (0, react_1.useRef)(0);
      const readers = (0, react_1.useMemo)(() => forRepository(repository ?? null), [forRepository, repository]);
      // Bootstrap depth 0 once to learn the canonical workspace, then apply that
      // workspace's saved depth and explicit additions. Every later request is
      // bounded by the same request DTO the Host validates.
      (0, react_1.useEffect)(() => {
          const controller = new AbortController();
          const generation = ++listingGeneration.current;
          let alive = true;
          setListingError(undefined);
          setListingPending(true);
          const request = workspace === undefined
              ? { scanDepth: 0, added: preferencesTouched.current ? preferencesRef.current?.added ?? [] : [] }
              : { scanDepth: appliedDepth, added: preferencesRef.current?.added ?? [] };
          void (async () => {
              try {
                  const result = await repositories(request, controller.signal);
                  if (!alive || controller.signal.aborted || generation !== listingGeneration.current)
                      return;
                  if (!result.ok)
                      throw new Error(result.error.message);
                  setListing(result.value);
                  let ignored = preferencesRef.current?.ignored ?? [];
                  if (workspace === undefined) {
                      const stored = preferencesTouched.current && preferencesRef.current !== undefined
                          ? preferencesRef.current : (0, repository_preferences_ts_1.loadRepositoryPreferences)(result.value.workspace);
                      preferencesRef.current = stored;
                      setWorkspace(result.value.workspace);
                      setPreferences(stored);
                      setAppliedDepth(stored.scanDepth);
                      // Select with the newly read ignore set, not the empty initial state.
                      ignored = stored.ignored;
                  }
                  setRepository(current => (0, repository_preferences_ts_1.nextRepository)(listedRepositories(result.value), current, ignored));
              }
              catch (cause) {
                  if (alive && !controller.signal.aborted && generation === listingGeneration.current) {
                      setListingError(cause instanceof Error ? cause.message : String(cause));
                  }
              }
              finally {
                  if (alive && !controller.signal.aborted && generation === listingGeneration.current)
                      setListingPending(false);
              }
          })();
          return () => {
              alive = false;
              controller.abort();
          };
      }, [repositories, revision, workspace, appliedDepth]);
      // An explicit add outlives ordinary list refreshes. It is cancelled only when
      // this page/session unmounts, or when a newer add supersedes it.
      (0, react_1.useEffect)(() => () => {
          addController.current?.abort();
          addController.current = undefined;
      }, []);
      (0, react_1.useEffect)(() => {
          if (workspace === undefined || preferences === undefined)
              return;
          (0, repository_preferences_ts_1.saveRepositoryPreferences)(workspace, preferences);
      }, [workspace, preferences]);
      // Ignored or unavailable selections fall to a valid repository, or to the
      // deliberate no-selection state. The Host still revalidates every read.
      (0, react_1.useEffect)(() => {
          if (listing === undefined || preferences === undefined)
              return;
          setRepository(current => (0, repository_preferences_ts_1.nextRepository)(listedRepositories(listing), current, preferences.ignored));
      }, [listing, preferences]);
      const refreshRepositories = (0, react_1.useCallback)(() => {
          setAppliedDepth(preferencesRef.current?.scanDepth ?? 0);
          setRevision(value => value + 1);
      }, []);
      const changeDepth = (0, react_1.useCallback)((depth) => {
          const bounded = Number.isFinite(depth)
              ? Math.max(0, Math.min(domain_ts_1.MAX_REPOSITORY_SCAN_DEPTH, Math.trunc(depth)))
              : 0;
          preferencesTouched.current = true;
          const base = preferencesRef.current ?? repository_preferences_ts_1.DEFAULT_REPOSITORY_PREFERENCES;
          const next = { ...base, scanDepth: bounded };
          preferencesRef.current = next;
          setPreferences(next);
      }, []);
      const add = (0, react_1.useCallback)(async (path) => {
          addController.current?.abort();
          const controller = new AbortController();
          addController.current = controller;
          setAddError(undefined);
          setAddPending(true);
          try {
              const result = await addRepository({ path }, controller.signal);
              if (controller.signal.aborted)
                  return false;
              if (!result.ok) {
                  setAddError(repositoryAddErrorText(t, result.error.code, result.error.message));
                  return false;
              }
              const entry = result.value.repository;
              const base = preferencesRef.current ?? repository_preferences_ts_1.DEFAULT_REPOSITORY_PREFERENCES;
              if (entry.kind === 'workspace' && !base.added.includes(entry.path) && base.added.length >= domain_ts_1.MAX_ADDED_REPOSITORIES) {
                  setAddError(t('repository.addErrorLimit', { limit: domain_ts_1.MAX_ADDED_REPOSITORIES }));
                  return false;
              }
              preferencesTouched.current = true;
              const ignored = base.ignored.filter(key => key !== (0, domain_ts_1.repositoryIgnoreKey)(entry.id));
              const added = entry.kind === 'workspace'
                  ? [...base.added.filter(item => item !== entry.path), entry.path]
                  : [...base.added];
              const next = { ...base, ignored, added };
              preferencesRef.current = next;
              setPreferences(next);
              // Invalidate any list response already in flight before showing the
              // validated entry; the replacement list then includes it as well.
              listingGeneration.current += 1;
              setListing(current => current === undefined ? current : { ...current, repositories: mergeRepository(listedRepositories(current), entry) });
              setRepository(entry.id);
              setFocusRepository(value => value + 1);
              setRevision(value => value + 1);
              return true;
          }
          catch (cause) {
              if (!controller.signal.aborted && addController.current === controller) {
                  setAddError(t('repository.addErrorGeneric', { message: cause instanceof Error ? cause.message : String(cause) }));
              }
              return false;
          }
          finally {
              if (addController.current === controller) {
                  addController.current = undefined;
                  setAddPending(false);
              }
          }
      }, [addRepository, t]);
      const remove = (0, react_1.useCallback)((entry) => {
          preferencesTouched.current = true;
          const base = preferencesRef.current ?? repository_preferences_ts_1.DEFAULT_REPOSITORY_PREFERENCES;
          const key = (0, domain_ts_1.repositoryIgnoreKey)(entry.id);
          const ignored = base.ignored.includes(key) ? [...base.ignored] : [...base.ignored, key];
          const added = entry.kind === 'workspace' ? base.added.filter(path => path !== entry.path) : [...base.added];
          const next = { ...base, ignored, added };
          preferencesRef.current = next;
          setPreferences(next);
          if (listing !== undefined) {
              const fallback = (0, repository_preferences_ts_1.nextRepository)(listedRepositories(listing), repository, ignored, true);
              if (fallback !== repository) {
                  setRepository(fallback);
                  setFocusRepository(value => value + 1);
              }
          }
      }, [listing, repository]);
      const select = (0, react_1.useCallback)((next) => {
          setRepository(next);
          setFocusRepository(value => value + 1);
      }, []);
      /** Restore the already discovered main repository without touching its worktree. */
      const restoreMain = (0, react_1.useCallback)(() => {
          const main = listedRepositories(listing).find(repository => repository.kind === 'main' && repository.available);
          const base = preferencesRef.current ?? repository_preferences_ts_1.DEFAULT_REPOSITORY_PREFERENCES;
          if (main === undefined || !base.ignored.includes('main'))
              return;
          preferencesTouched.current = true;
          const next = { ...base, ignored: base.ignored.filter(key => key !== 'main') };
          preferencesRef.current = next;
          setPreferences(next);
          setRepository(null);
          setFocusRepository(value => value + 1);
      }, [listing]);
      // Remount on repository change so every child cleans up in-flight reads and
      // local selections before any results from the new repository can render.
      return (0, jsx_runtime_1.jsx)(GitGraphContent, { ...readers, canOpenWorkspacePath: canOpenWorkspacePath, openWorkspacePath: openWorkspacePath, repository: repository ?? null, unselected: repository === undefined, autoSelectFirst: repository === null || repository?.startsWith('sub:') === true, repositories: listing, ignored: preferences?.ignored ?? [], scanDepth: preferences?.scanDepth ?? 0, scanning: listingPending, addError: addError, addPending: addPending, listingError: listingError, refreshRepositories: refreshRepositories, repositoryFocus: focusRepository, onDepth: changeDepth, onScan: refreshRepositories, onClearAddError: () => setAddError(undefined), onAddRepository: add, onRemoveRepository: remove, onRestoreMain: restoreMain, onRepository: select }, repository === undefined ? 'none' : repository ?? 'main');
  }
  function GitGraphContent({ workspace: workspaceRpc, watchRepository, read, readCommit, readFile, readFileDiff, readWorkingTree, readWorkingTreeFile, compare, metadata, avatars: readAvatars, checkout, checkoutCommit, remoteOperation, trackingCheckout, createBranch, addTag, deleteTag, archiveTag, pushTag, renameBranch, canOpenWorkspacePath, openWorkspacePath, repository, unselected = false, autoSelectFirst = true, repositories, ignored = [], scanDepth = 0, scanning = false, addError, addPending = false, listingError, refreshRepositories, repositoryFocus = 0, onDepth, onScan, onClearAddError, onAddRepository, onRemoveRepository, onRestoreMain, onRepository }) {
      const t = useText();
      const [snapshot, setSnapshot] = (0, react_1.useState)();
      const [selectedHash, setSelectedHash] = (0, react_1.useState)();
      // Exact-hash inspection rows are an overlay; normal pages stay at the user's
      // chosen limit instead of being widened to the safety maximum.
      const [locatedRows, setLocatedRows] = (0, react_1.useState)([]);
      const locatedHash = (0, react_1.useRef)();
      const locationSequence = (0, react_1.useRef)(0);
      const inspectionCache = (0, react_1.useRef)(new Map());
      const locateController = (0, react_1.useRef)();
      const detailController = (0, react_1.useRef)();
      const detailSequence = (0, react_1.useRef)(0);
      const inspectReader = (0, react_1.useRef)(readCommit);
      inspectReader.current = readCommit;
      const [externalOpen, setExternalOpen] = (0, react_1.useState)('unknown');
      const [externalOpenError, setExternalOpenError] = (0, react_1.useState)();
      const canOpenReader = (0, react_1.useRef)(canOpenWorkspacePath);
      const openAppReader = (0, react_1.useRef)(openWorkspacePath);
      canOpenReader.current = canOpenWorkspacePath;
      openAppReader.current = openWorkspacePath;
      const externalController = (0, react_1.useRef)();
      const [refFilter, setRefFilter] = (0, react_1.useState)('all');
      const [maxCommits, setMaxCommits] = (0, react_1.useState)(settings_ts_1.DEFAULT_DISPLAY_SETTINGS.historyInitial);
      const [includeAll, setIncludeAll] = (0, react_1.useState)(true);
      const [firstParent, setFirstParent] = (0, react_1.useState)(false);
      const [branchGlob, setBranchGlob] = (0, react_1.useState)('');
      const [sort, setSort] = (0, react_1.useState)('date');
      const [loading, setLoading] = (0, react_1.useState)(!unselected);
      const [error, setError] = (0, react_1.useState)();
      const [comparison, setComparison] = (0, react_1.useState)();
      const [showWorkingTree, setShowWorkingTree] = (0, react_1.useState)(false);
      const [workingTreeChanges, setWorkingTreeChanges] = (0, react_1.useState)();
      const [workingTreeError, setWorkingTreeError] = (0, react_1.useState)();
      const [workingTreeFile, setWorkingTreeFile] = (0, react_1.useState)();
      const [externalRevision, setExternalRevision] = (0, react_1.useState)(0);
      const [readRevision, setReadRevision] = (0, react_1.useState)(0);
      const [checkoutPending, setCheckoutPending] = (0, react_1.useState)();
      const [commitConfirmation, setCommitConfirmation] = (0, react_1.useState)();
      const [detaching, setDetaching] = (0, react_1.useState)(false);
      const [checkoutError, setCheckoutError] = (0, react_1.useState)();
      const [checkoutReadFailed, setCheckoutReadFailed] = (0, react_1.useState)(false);
      const [checkoutNotice, setCheckoutNotice] = (0, react_1.useState)();
      const [display, setDisplay] = (0, react_1.useState)(settings_ts_1.DEFAULT_DISPLAY_SETTINGS);
      const [sheet, setSheet] = (0, react_1.useState)();
      const [graphMetadata, setGraphMetadata] = (0, react_1.useState)();
      const [tagDetail, setTagDetail] = (0, react_1.useState)();
      const [fileMenu, setFileMenu] = (0, react_1.useState)();
      const [worktreeCompareBase, setWorktreeCompareBase] = (0, react_1.useState)();
      const [worktreeCompareFile, setWorktreeCompareFile] = (0, react_1.useState)();
      const [timeline, setTimeline] = (0, react_1.useState)();
      const [fileSourceView, setFileSourceView] = (0, react_1.useState)();
      const [worktreeCurrent, setWorktreeCurrent] = (0, react_1.useState)();
      const [hiddenHashes, setHiddenHashes] = (0, react_1.useState)([]);
      const fileMenuFocus = (0, react_1.useRef)();
      // Exact branch focus: the graph shows one branch without any write command.
      const [focusedBranch, setFocusedBranch] = (0, react_1.useState)();
      // Multi-selection is independent full refs; same-named local/remote stay distinct.
      const [selectedRefs, setSelectedRefs] = (0, react_1.useState)([]);
      const [startup, setStartup] = (0, react_1.useState)('all');
      const [presets, setPresets] = (0, react_1.useState)([]);
      const [stashMenu, setStashMenu] = (0, react_1.useState)();
      const [mergeDialog, setMergeDialog] = (0, react_1.useState)();
      const [pullTarget, setPullTarget] = (0, react_1.useState)();
      const [pushTarget, setPushTarget] = (0, react_1.useState)();
      const [fetchTarget, setFetchTarget] = (0, react_1.useState)();
      (0, react_1.useLayoutEffect)(() => {
          const source = fetchTarget?.source ?? pushTarget?.source ?? pullTarget?.source;
          if (!source)
              return;
          source.setAttribute('data-fetch-dialog-active', '');
          return () => source.removeAttribute('data-fetch-dialog-active');
      }, [fetchTarget, pushTarget, pullTarget]);
      const [branchMenu, setBranchMenu] = (0, react_1.useState)();
      const [commitMenu, setCommitMenu] = (0, react_1.useState)();
      const [trackingDialog, setTrackingDialog] = (0, react_1.useState)();
      const [trackingPending, setTrackingPending] = (0, react_1.useState)(false);
      const [trackingError, setTrackingError] = (0, react_1.useState)();
      const [createDialog, setCreateDialog] = (0, react_1.useState)();
      const [createPending, setCreatePending] = (0, react_1.useState)(false);
      const [createError, setCreateError] = (0, react_1.useState)();
      const [createNotice, setCreateNotice] = (0, react_1.useState)();
      const [createReadFailed, setCreateReadFailed] = (0, react_1.useState)(false);
      const [tagDialog, setTagDialog] = (0, react_1.useState)();
      const [tagCollision, setTagCollision] = (0, react_1.useState)();
      const [tagPending, setTagPending] = (0, react_1.useState)(false);
      const [tagError, setTagError] = (0, react_1.useState)();
      const [tagNotice, setTagNotice] = (0, react_1.useState)();
      const [tagReadFailed, setTagReadFailed] = (0, react_1.useState)(false);
      const [tagMenu, setTagMenu] = (0, react_1.useState)();
      const [tagPushDialog, setTagPushDialog] = (0, react_1.useState)();
      const [tagPushPending, setTagPushPending] = (0, react_1.useState)(false);
      const [tagPushError, setTagPushError] = (0, react_1.useState)();
      const [tagPushResults, setTagPushResults] = (0, react_1.useState)();
      const [tagPushNotice, setTagPushNotice] = (0, react_1.useState)();
      const [renameDialog, setRenameDialog] = (0, react_1.useState)();
      const [renamePending, setRenamePending] = (0, react_1.useState)(false);
      const [renameError, setRenameError] = (0, react_1.useState)();
      const [renameNotice, setRenameNotice] = (0, react_1.useState)();
      const [renameReadFailed, setRenameReadFailed] = (0, react_1.useState)(false);
      const [copyNotice, setCopyNotice] = (0, react_1.useState)();
      const [findOpen, setFindOpen] = (0, react_1.useState)(false);
      const [findText, setFindText] = (0, react_1.useState)('');
      const [findCase, setFindCase] = (0, react_1.useState)(false);
      const [findRegex, setFindRegex] = (0, react_1.useState)(false);
      const [findIndex, setFindIndex] = (0, react_1.useState)(0);
      const [findNavigation, setFindNavigation] = (0, react_1.useState)(0);
      const [navigationHint, setNavigationHint] = (0, react_1.useState)();
      const sectionRef = (0, react_1.useRef)(null);
      const repositoryTrigger = (0, react_1.useRef)(null);
      const branchTrigger = (0, react_1.useRef)(null);
      const sheetTrigger = (0, react_1.useRef)();
      const findTrigger = (0, react_1.useRef)(null);
      const findInput = (0, react_1.useRef)(null);
      const [columnMenuPoint, setColumnMenuPoint] = (0, react_1.useState)();
      const menuFocus = (0, react_1.useRef)();
      const commitMenuFocus = (0, react_1.useRef)();
      const trackingFocus = (0, react_1.useRef)();
      const trackingController = (0, react_1.useRef)();
      const createFocus = (0, react_1.useRef)();
      const createController = (0, react_1.useRef)();
      const tagFocus = (0, react_1.useRef)();
      const tagController = (0, react_1.useRef)();
      const tagPushFocus = (0, react_1.useRef)();
      const tagMenuFocus = (0, react_1.useRef)();
      const tagPushController = (0, react_1.useRef)();
      const renameFocus = (0, react_1.useRef)();
      const renameController = (0, react_1.useRef)();
      const pendingScroll = (0, react_1.useRef)();
      const pendingRowFocus = (0, react_1.useRef)();
      const autoSelected = (0, react_1.useRef)(false);
      const copySequence = (0, react_1.useRef)(0);
      const locateSequence = (0, react_1.useRef)(0);
      const queryLocate = (0, react_1.useRef)();
      const protectLocateSelection = (0, react_1.useRef)(false);
      const skipQuery = (0, react_1.useRef)();
      const mounted = (0, react_1.useRef)(true);
      const panelRef = (0, react_1.useRef)(null);
      const issueRules = (0, issue_linking_ts_1.useIssueRules)(snapshot?.path);
      const effectiveRule = issueRules.local ?? issueRules.global;
      const issueContext = (0, react_1.useMemo)(() => ({ rule: (0, issue_linking_ts_1.compileIssueRule)(effectiveRule), t }), [effectiveRule, t]);
      const [settingsRepo, setSettingsRepo] = (0, react_1.useState)();
      const [preferencesRepo, setPreferencesRepo] = (0, react_1.useState)();
      // Rows are measured, not assumed to be one line tall: a commit with many
      // references wraps its labels, so the graph column follows the real boxes.
      const listRef = (0, react_1.useRef)(null);
      /** Last measurement outcome, surfaced in the settings sheet for diagnosis. */
      const measureLog = (0, react_1.useRef)('未测量');
      const [measured, setMeasured] = (0, react_1.useState)();
      // Only the newest query may replace the graph, including after unmount.
      const querySequence = (0, react_1.useRef)(0);
      const queryController = (0, react_1.useRef)();
      const loadedPath = (0, react_1.useRef)();
      // The same ref is the synchronous submit lock and the cancellation owner.
      const checkoutController = (0, react_1.useRef)();
      const pendingCheckout = (0, react_1.useRef)();
      const refreshWaiter = (0, react_1.useRef)();
      const refFilterRef = (0, react_1.useRef)('all');
      refFilterRef.current = refFilter;
      const authorAvatars = (0, avatars_ts_1.useAvatars)(snapshot?.commits ?? NO_COMMITS, snapshot?.path, display.avatarSource, display.onlineAvatarsEnabled && settingsRepo === snapshot?.path, readAvatars, readRevision);
      const findPattern = (0, react_1.useMemo)(() => {
          if (!findOpen || !findRegex || findText.length === 0)
              return undefined;
          try {
              return new RegExp(findText, findCase ? '' : 'i');
          }
          catch {
              return null;
          }
      }, [findOpen, findRegex, findText, findCase]);
      const findError = findPattern === null ? t('find.invalidRegex') : undefined;
      const finishRefresh = (0, react_1.useCallback)((applied) => {
          const finish = refreshWaiter.current;
          refreshWaiter.current = undefined;
          finish?.(applied);
      }, []);
      const [pullRefreshFailed, setPullRefreshFailed] = (0, react_1.useState)(false);
      const applySnapshot = (0, react_1.useCallback)((result, preferredHash) => {
          // A newly applied graph satisfies the readback for completed writes.
          setCreateReadFailed(false);
          setRenameReadFailed(false);
          setTagReadFailed(false);
          setPullRefreshFailed(false);
          const firstRead = loadedPath.current !== result.path;
          // The first response identifies the repository. Apply its saved page size
          // before painting, while the request using its saved filters is pending.
          const limit = firstRead ? (0, settings_ts_1.loadDisplaySettings)(result.path).historyInitial : result.commits.length;
          const value = result.commits.length > limit
              ? { ...result, commits: result.commits.slice(0, limit), hasMore: true }
              : result;
          loadedPath.current = value.path;
          setSnapshot(value);
          const preferred = preferredHash;
          if (preferred !== undefined && value.commits.some(commit => commit.hash === preferred)) {
              pendingScroll.current = preferred;
          }
          // Remember that the first visible commit was chosen for the user. One click
          // on that row opens (rather than closes) details when the worktree is dirty,
          // while a second explicit click still toggles it closed.
          autoSelected.current = firstRead && autoSelectFirst && preferred === undefined && value.commits.length > 0;
          // Undefined can mean the user is reading the working tree or has closed
          // details. Refresh must preserve that choice, rather than open row one.
          setSelectedHash(current => locatedHash.current !== undefined && current === locatedHash.current && preferred === undefined
              ? current
              : preferred !== undefined && value.commits.some(commit => commit.hash === preferred)
                  ? preferred
                  : value.commits.some(commit => commit.hash === current)
                      ? current : firstRead && autoSelectFirst ? value.commits[0]?.hash : undefined);
      }, [autoSelectFirst]);
      const applyRead = (0, react_1.useCallback)((outcome) => {
          if (outcome.kind === 'superseded')
              return;
          // Applying or resolving a waiter happens in a later microtask than the
          // read's own sequence check. Recheck here so a stale reply cannot replace a
          // newer view or finish the wrong checkout refresh.
          if (outcome.sequence !== querySequence.current)
              return;
          if (outcome.kind === 'error') {
              // Keep a verified checkout target so a later successful refresh can still
              // locate its HEAD. The old graph stays visibly stale instead of becoming
              // a false success.
              if (pendingCheckout.current !== undefined)
                  setCheckoutReadFailed(true);
              finishRefresh(false);
              return;
          }
          const pending = pendingCheckout.current;
          if (pending === undefined) {
              applySnapshot(outcome.value);
              finishRefresh(true);
              return;
          }
          // A checkout result is verified by the Host, but locating that HEAD still
          // has to respect the user's current view. Retry only when a filter really
          // hides it; sort, first-parent, include-all and display choices stay
          // untouched.
          const value = outcome.value;
          const locateHead = value.head ?? pending.head;
          const raw = value.commits.find(commit => commit.hash === locateHead);
          const filtered = raw === undefined ? false : !refMatches(raw, refFilterRef.current);
          if (raw !== undefined && !filtered) {
              pendingCheckout.current = undefined;
              setCheckoutReadFailed(false);
              applySnapshot(value, locateHead);
              finishRefresh(true);
              return;
          }
          if (raw !== undefined) {
              // The commit is already in the response; only the local ref-type filter
              // hides it. Clear that display filter without issuing another query.
              pendingCheckout.current = undefined;
              setRefFilter('all');
              setCheckoutReadFailed(false);
              applySnapshot(value, locateHead);
              finishRefresh(true);
              return;
          }
          if (pending.attempts === 0) {
              let queryChanged = false;
              const filteredRefs = selectedRefs.length > 0 && (pending.ref === null || !selectedRefs.includes(pending.ref));
              if (filteredRefs) {
                  setSelectedRefs([]);
                  setFocusedBranch(undefined);
                  queryChanged = true;
              }
              if (branchGlob.length > 0) {
                  setBranchGlob('');
                  queryChanged = true;
              }
              if (queryChanged) {
                  pending.attempts = 1;
                  return;
              }
          }
          if (pending.attempts <= 1) {
              // The cleared view may still omit HEAD on a broad page. One bounded retry
              // targets exactly the checked-out branch; this must not flip the user's
              // include-all preference.
              if (pending.ref !== null && !selectedRefs.includes(pending.ref)) {
                  setSelectedRefs([pending.ref]);
                  setStartup('selected');
                  pending.attempts = 2;
                  return;
              }
              if (maxCommits !== display.historyInitial) {
                  setMaxCommits(display.historyInitial);
                  pending.attempts = 2;
                  return;
              }
          }
          // Keep the verified target after an unlocatable read. Refreshing retries the
          // bounded locate instead of discarding the only durable checkout result.
          setCheckoutReadFailed(true);
          setNavigationHint(t('graph.headUnavailable'));
          applySnapshot(value);
          finishRefresh(false);
      }, [applySnapshot, branchGlob, display.historyInitial, finishRefresh, maxCommits, selectedRefs, t]);
      const createRequest = (0, react_1.useCallback)((max, refs, globText, locate = false) => {
          const globs = globText.split(',').map(item => item.trim()).filter(item => item.length > 0);
          return {
              maxCommits: max,
              ...(includeAll === true ? {} : { all: false }),
              ...(firstParent === true ? { firstParent: true } : {}),
              ...(globs.length > 0 ? { glob: globs } : {}),
              ...(refs.length === 0 ? {} : { branches: [...refs] }),
              ...(locate ? { locate: true } : {}),
              ...(display.hiddenRemotes.length ? { hiddenRemotes: [...display.hiddenRemotes] } : {}),
              ...(display.dimNonHeadAncestors ? { headAncestry: true } : {}),
              ...(display.historyReflog ? { reflog: true } : {}),
              sort,
          };
      }, [display.dimNonHeadAncestors, display.hiddenRemotes, display.historyReflog, firstParent, includeAll, sort]);
      const load = (0, react_1.useCallback)(async (request, options = {}) => {
          if (options.locate === undefined)
              protectLocateSelection.current = false;
          const sequence = ++querySequence.current;
          queryController.current?.abort();
          const controller = new AbortController();
          queryController.current = controller;
          queryLocate.current = options.locate;
          setLoading(true);
          setError(undefined);
          try {
              const result = await read(request, controller.signal);
              if (sequence !== querySequence.current)
                  return;
              if (options.locate !== undefined && options.locate !== locateSequence.current)
                  return;
              if (!result.ok)
                  throw new Error(result.error.message);
              const next = result.value;
              if (options.locate === undefined && loadedPath.current !== next.path && next.hasMore) {
                  const initial = (0, settings_ts_1.loadDisplaySettings)(next.path).historyInitial;
                  if (next.commits.length < initial && (request.maxCommits ?? maxCommits) < initial) {
                      // The discovery page is incomplete. Keep the loading state until the
                      // normal read effect delivers the saved page (or its retryable error).
                      querySequence.current += 1;
                      setMaxCommits(initial);
                      return;
                  }
              }
              if (options.locate !== undefined) {
                  const focus = next.focus;
                  // The branch may have disappeared while the menu was open. Keep the
                  // previous graph and selection instead of presenting an empty filter as
                  // a successful locate.
                  if (focus === undefined || focus.tip === null || focus.ref !== request.branches?.[0]) {
                      setNavigationHint(t('branch.missing'));
                      if (document.activeElement === document.body)
                          (branchTrigger.current ?? sectionRef.current)?.focus();
                      return;
                  }
                  // Keep the exact text the user typed when Git confirms a pattern still
                  // selects the branch. Only a pattern that cannot show this tip is
                  // removed, so spacing and comma formatting survive.
                  const globText = focus.glob.length > 0 ? branchGlob : '';
                  const effective = createRequest(display.historyInitial, [focus.ref], globText);
                  const sameSelection = selectedRefs.length === 1 && selectedRefs[0] === focus.ref;
                  const stateChanges = !sameSelection || focusedBranch !== focus.ref
                      || branchGlob !== globText || maxCommits !== display.historyInitial;
                  // The Host already returned the filtered history for this effective
                  // query. Applying the cleared filters must not start a second read.
                  if (stateChanges)
                      skipQuery.current = queryKey(effective);
                  loadedPath.current = next.path;
                  protectLocateSelection.current = true;
                  setSnapshot(next);
                  setFocusedBranch(focus.ref);
                  setBranchGlob(globText);
                  setMaxCommits(display.historyInitial);
                  setRefFilter(current => {
                      const tip = next.commits.find(commit => commit.hash === focus.tip);
                      return tip !== undefined && refMatches(tip, current) ? current : 'all';
                  });
                  setComparison(undefined);
                  if (!sameSelection)
                      setSelectedRefs([focus.ref]);
                  setStartup('selected');
                  setShowWorkingTree(false);
                  setWorkingTreeFile(undefined);
                  setSelectedHash(focus.tip);
                  pendingScroll.current = focus.tip;
                  pendingRowFocus.current = focus.tip;
                  setNavigationHint(undefined);
                  return;
              }
              applyRead({ kind: 'ok', sequence, value: next });
          }
          catch (cause) {
              if (sequence === querySequence.current
                  && (options.locate === undefined || options.locate === locateSequence.current)) {
                  setError(cause instanceof Error ? cause.message : String(cause));
                  if (options.locate === undefined)
                      applyRead({ kind: 'error', sequence });
              }
          }
          finally {
              if (sequence === querySequence.current) {
                  queryLocate.current = undefined;
                  setLoading(false);
              }
          }
      }, [read, applyRead, createRequest, display.historyInitial, focusedBranch, branchGlob, maxCommits, selectedRefs, t]);
      const refresh = (0, react_1.useCallback)(() => setReadRevision(current => current + 1), []);
      const waitForRefresh = (0, react_1.useCallback)(() => new Promise(resolve => {
          // A pre-checkout read may still be in flight. Invalidate and abort it
          // before recording the waiter, so it cannot consume the new locate target.
          querySequence.current += 1;
          queryController.current?.abort();
          refreshWaiter.current?.(false);
          refreshWaiter.current = resolve;
          refresh();
      }), [refresh]);
      const remoteControls = (0, RemoteSettings_tsx_1.useRemoteSettings)(remoteOperation, snapshot !== undefined && snapshot.state !== 'not-git', readRevision, waitForRefresh, sheet === 'settings', setPullRefreshFailed);
      const refreshAll = () => { refreshRepositories(); refresh(); };
      (0, react_1.useLayoutEffect)(() => {
          if ((repositoryFocus ?? 0) > 0)
              repositoryTrigger.current?.focus();
      }, [repositoryFocus]);
      (0, react_1.useEffect)(() => {
          if (unselected) {
              setLoading(false);
              return;
          }
          const request = createRequest(maxCommits, selectedRefs, branchGlob);
          const key = queryKey(request);
          if (skipQuery.current !== undefined) {
              if (skipQuery.current === key) {
                  skipQuery.current = undefined;
                  return;
              }
              skipQuery.current = undefined;
          }
          void load(request);
      }, [load, createRequest, maxCommits, selectedRefs, branchGlob, readRevision, externalRevision, unselected]);
      (0, react_1.useEffect)(() => {
          mounted.current = true;
          return () => { mounted.current = false; };
      }, []);
      (0, react_1.useEffect)(() => () => {
          querySequence.current += 1;
          queryController.current?.abort();
      }, [read]);
      // The page is keyed by session/repository, so this cleanup is the worktree
      // teardown. A read-callback identity change must cancel only the old query and
      // leave an in-flight checkout (and its visible pending state) intact.
      (0, react_1.useEffect)(() => () => {
          checkoutController.current?.abort();
          checkoutController.current = undefined;
          trackingController.current?.abort();
          trackingController.current = undefined;
          createController.current?.abort();
          createController.current = undefined;
          tagController.current?.abort();
          tagController.current = undefined;
          tagPushController.current?.abort();
          tagPushController.current = undefined;
          renameController.current?.abort();
          renameController.current = undefined;
          pendingCheckout.current = undefined;
          finishRefresh(false);
      }, [finishRefresh]);
      // Load the uncommitted-changes list when the working-tree panel is opened.
      (0, react_1.useEffect)(() => {
          if (!showWorkingTree)
              return;
          let cancelled = false;
          const controller = new AbortController();
          setWorkingTreeChanges(undefined);
          setWorkingTreeError(undefined);
          void readWorkingTree(controller.signal).then(result => {
              if (cancelled)
                  return;
              if (result.ok)
                  setWorkingTreeChanges(result.value);
              else
                  setWorkingTreeError(result.error.message);
          }).catch((cause) => {
              if (!cancelled)
                  setWorkingTreeError(cause instanceof Error ? cause.message : String(cause));
          });
          return () => { cancelled = true; controller.abort(); };
      }, [showWorkingTree, readWorkingTree, readRevision, externalRevision]);
      // Desktop availability is a real Session Remote answer. A failed/refused
      // answer keeps the always-available internal viewer and hides the external
      // action; it is never inferred from the presence of a browser API.
      (0, react_1.useEffect)(() => {
          const reader = canOpenReader.current;
          if (reader === undefined || snapshot === undefined || snapshot.state === 'not-git') {
              setExternalOpen('unavailable');
              return;
          }
          const controller = new AbortController();
          void reader(controller.signal).then(result => {
              if (controller.signal.aborted)
                  return;
              setExternalOpen(result.ok && result.value ? 'available' : 'unavailable');
          }).catch(() => {
              if (!controller.signal.aborted)
                  setExternalOpen('unavailable');
          });
          return () => controller.abort();
      }, [snapshot?.path, snapshot?.state, readRevision]);
      // Repository metadata is one read per snapshot: it feeds graph tag labels,
      // stash nodes, reachability and both detail panels without per-node Git work.
      (0, react_1.useEffect)(() => {
          if (unselected)
              return;
          let cancelled = false;
          const controller = new AbortController();
          void metadata(controller.signal).then(result => {
              if (cancelled)
                  return;
              if (result.ok)
                  setGraphMetadata(result.value);
          }).catch(() => { });
          return () => { cancelled = true; controller.abort(); };
      }, [metadata, readRevision, externalRevision, unselected]);
      const allCommits = (0, react_1.useMemo)(() => {
          if (snapshot === undefined)
              return [];
          const loaded = new Set(snapshot.commits.map(commit => commit.hash));
          return [...snapshot.commits, ...locatedRows.filter(commit => !loaded.has(commit.hash))];
      }, [locatedRows, snapshot]);
      const visibleCommits = (0, react_1.useMemo)(() => {
          if (snapshot === undefined)
              return [];
          const located = new Set(locatedRows.map(commit => commit.hash));
          return allCommits.filter(commit => (located.has(commit.hash) || refMatches(commit, refFilter)) && !hiddenHashes.includes(commit.hash));
      }, [allCommits, hiddenHashes, locatedRows, refFilter, snapshot]);
      const layout = (0, react_1.useMemo)(() => (0, graph_layout_ts_1.layoutGraph)(visibleCommits), [visibleCommits]);
      const canLoadMore = snapshot !== undefined && snapshot.state === 'ready' && snapshot.hasMore && maxCommits < domain_ts_1.MAX_COMMITS;
      const hasGraphRows = snapshot !== undefined && (visibleCommits.length > 0 || snapshot.workingTree.changed);
      /** A pending locate belongs to one menu action and one repo snapshot only. */
      const invalidateLocate = (0, react_1.useCallback)(() => {
          locateSequence.current += 1;
          pendingRowFocus.current = undefined;
          locateController.current?.abort();
          // Only a pending locate is owned by the context-menu generation. Opening a
          // menu must not abort an independent ordinary refresh.
          if (queryLocate.current !== undefined) {
              queryLocate.current = undefined;
              queryController.current?.abort();
          }
      }, []);
      /**
       * A user edit to the visible query invalidates the in-flight graph read now,
       * not when the debounce later starts the replacement. The rendered snapshot
       * therefore stays put through the debounce window.
       */
      const cancelGraphRead = (0, react_1.useCallback)(() => {
          invalidateLocate();
          querySequence.current += 1;
          queryController.current?.abort();
          queryController.current = undefined;
          queryLocate.current = undefined;
          setLoading(false);
      }, [invalidateLocate]);
      /** A gesture/menu comparison uses the still-selected commit as its base. */
      const compareWithSelected = (targetHash) => {
          if (selectedHash === undefined || selectedHash === targetHash
              || !visibleCommits.some(commit => commit.hash === selectedHash)
              || !visibleCommits.some(commit => commit.hash === targetHash))
              return false;
          const baseHash = selectedHash;
          autoSelected.current = false;
          invalidateLocate();
          setShowWorkingTree(false);
          setWorkingTreeFile(undefined);
          setWorktreeCompareBase(undefined);
          setComparison({ baseHash, targetHash, returnHash: baseHash });
          setSelectedHash(targetHash);
          pendingRowFocus.current = targetHash;
          return true;
      };
      const compareWithWorkingTree = (baseHash) => {
          autoSelected.current = false;
          invalidateLocate();
          setComparison(undefined);
          setShowWorkingTree(false);
          setWorkingTreeFile(undefined);
          setFileSourceView(undefined);
          setWorktreeCurrent(undefined);
          setWorktreeCompareFile(undefined);
          setWorktreeCompareBase(baseHash);
          setSelectedHash(baseHash);
          pendingScroll.current = baseHash;
          pendingRowFocus.current = baseHash;
      };
      const beginDetailRead = (0, react_1.useCallback)(() => {
          detailController.current?.abort();
          const controller = new AbortController();
          detailController.current = controller;
          return { controller, sequence: ++detailSequence.current };
      }, []);
      const openTagDetail = (0, react_1.useCallback)((name) => {
          const { controller, sequence } = beginDetailRead();
          setTagDetail(undefined);
          setNavigationHint(t('metadata.loading'));
          void metadata(controller.signal).then(result => {
              if (controller.signal.aborted || sequence !== detailSequence.current)
                  return;
              if (!result.ok) {
                  setNavigationHint(t('metadata.error', { message: result.error.message }));
                  return;
              }
              setGraphMetadata(result.value);
              const tag = result.value.tags.find(candidate => candidate.name === name);
              if (tag === undefined) {
                  setNavigationHint(t('tag.missing', { name }));
                  return;
              }
              setTagDetail({ tag });
              setSheet(undefined);
              setFileMenu(undefined);
              setNavigationHint(undefined);
          }).catch(cause => {
              if (!controller.signal.aborted && sequence === detailSequence.current) {
                  setNavigationHint(t('metadata.error', { message: cause instanceof Error ? cause.message : String(cause) }));
              }
          });
          return true;
      }, [beginDetailRead, metadata, t]);
      const closeDetail = (0, react_1.useCallback)(() => {
          detailController.current?.abort();
          detailSequence.current += 1;
          setTagDetail(undefined);
      }, []);
      const absoluteRepositoryPath = (root, path) => {
          const separator = root.includes('\\') ? '\\' : '/';
          const normalized = path.replace(/[\\/]+/gu, separator);
          return `${root.replace(/[\\/]+$/u, '')}${separator}${normalized}`;
      };
      const openFileMenu = (0, react_1.useCallback)((change, source, point, scope, fallback) => {
          if (snapshot === undefined)
              return false;
          invalidateLocate();
          fileMenuFocus.current = undefined;
          setBranchMenu(undefined);
          setCommitMenu(undefined);
          setSheet(undefined);
          setFileMenu({ change, source, point, fallback: fallback?.() ?? sectionRef.current, ...scope });
          return true;
      }, [invalidateLocate, snapshot]);
      const closeFileMenu = (0, react_1.useCallback)((restoreFocus) => {
          if (fileMenu === undefined)
              return;
          if (restoreFocus)
              fileMenuFocus.current = { source: fileMenu.source, fallback: fileMenu.fallback };
          setFileMenu(undefined);
      }, [fileMenu]);
      const copyFilePath = async (text, name, point) => {
          const sequence = ++copySequence.current;
          let state;
          try {
              await navigator.clipboard.writeText(text);
              state = 'copied';
          }
          catch {
              state = 'failed';
          }
          if (sequence !== copySequence.current || !mounted.current)
              return;
          setCopyNotice({ state, name, point });
      };
      const [panel, setPanel] = (0, react_1.useState)();
      (0, react_1.useEffect)(() => setPanel(undefined), [snapshot?.path]);
      const runFileMenuAction = (action) => {
          const target = fileMenu;
          if (target === undefined || snapshot === undefined)
              return;
          const change = target.change;
          const path = change.newPath;
          if (action === 'copy-relative') {
              void copyFilePath(path, path, target.point);
              return;
          }
          if (action === 'copy-absolute') {
              const absolute = absoluteRepositoryPath(snapshot.path, path);
              void copyFilePath(absolute, absolute, target.point);
              return;
          }
          if (action === 'diff') {
              target.openDiff?.();
              return;
          }
          if (action === 'open-working') {
              target.review?.mark(true);
              setWorktreeCurrent(path);
              setFileSourceView(undefined);
              setWorktreeCompareFile(undefined);
              return;
          }
          if (action === 'timeline') {
              const working = target.origin === 'worktree' || target.origin === 'worktree-compare';
              const hash = working ? snapshot.head : target.hash ?? target.historyHash;
              if (hash)
                  setTimeline({ hash, path: working || change.type === 'D' ? change.oldPath : path });
              else
                  setNavigationHint(t('details.historyEmpty'));
              return;
          }
          if (action === 'history' || action === 'preview' || action === 'blame') {
              const deleted = change.type === 'D' && target.baseHash !== undefined;
              const hash = deleted ? target.baseHash : target.historyHash ?? target.hash ?? target.baseHash;
              const historyPath = deleted
                  ? change.oldPath
                  : target.historyPath
                      ?? (target.historySide === 'old'
                          ? change.oldPath
                          : target.historySide === 'new'
                              ? change.newPath
                              : target.baseHash !== undefined && change.type !== 'D' ? change.oldPath : change.newPath);
              if (hash !== undefined) {
                  if (action !== 'history') {
                      setPanel({ action, hash, path: historyPath });
                      return;
                  }
                  target.review?.mark(true);
                  setFileSourceView({ hash, path: historyPath });
                  setWorktreeCurrent(undefined);
              }
              return;
          }
          if (action === 'compare-working') {
              const base = target.compareBaseHash ?? target.baseHash ?? target.hash;
              if (base !== undefined) {
                  compareWithWorkingTree(base);
                  setWorktreeCompareFile(change);
              }
              return;
          }
          if (action === 'open-external') {
              if (externalOpen !== 'available' || openAppReader.current === undefined) {
                  setExternalOpenError(t('file.externalUnavailable'));
                  return;
              }
              target.review?.mark(true);
              const absolute = absoluteRepositoryPath(snapshot.path, path);
              externalController.current?.abort();
              const controller = new AbortController();
              externalController.current = controller;
              setExternalOpenError(undefined);
              void openAppReader.current(absolute, controller.signal).then(result => {
                  if (controller.signal.aborted)
                      return;
                  if (!result.ok)
                      setExternalOpenError(t('file.openExternalError', { message: result.error.message }));
              }).catch((cause) => {
                  if (!controller.signal.aborted)
                      setExternalOpenError(t('file.openExternalError', { message: cause instanceof Error ? cause.message : String(cause) }));
              });
          }
      };
      const locateExactHash = (0, react_1.useCallback)((raw, stashSelector) => {
          const hash = raw.trim().toLocaleLowerCase();
          autoSelected.current = false;
          if (!/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/u.test(hash)) {
              setNavigationHint(t('find.locateInvalid'));
              return;
          }
          cancelGraphRead();
          const controller = new AbortController();
          locateController.current = controller;
          const sequence = ++locationSequence.current;
          const cached = inspectionCache.current.get(hash);
          const apply = (inspection) => {
              if (controller.signal.aborted || sequence !== locationSequence.current)
                  return;
              setComparison(undefined);
              setShowWorkingTree(false);
              setWorktreeCompareBase(undefined);
              setSheet(undefined);
              setHiddenHashes(current => current.filter(item => item !== hash));
              // A reflog entry outside the loaded page may have no Git decoration.
              // Preserve its kind until the inline card verifies the hash against the reflog.
              setLocatedRows(stashSelector === undefined ? inspection.rows : inspection.rows.map(row => row.hash === hash
                  ? { ...row, refs: [...row.refs.filter(ref => ref.kind !== 'stash'), { kind: 'stash', name: stashSelector }] }
                  : row));
              locatedHash.current = hash;
              setSelectedHash(hash);
              pendingScroll.current = hash;
              pendingRowFocus.current = hash;
              const displaced = selectedRefs.length > 0 || branchGlob.trim().length > 0 || refFilter !== 'all';
              setNavigationHint(inspection.shallow
                  ? t('find.locateShallow')
                  : inspection.unreachable
                      ? t('find.locateUnreachable')
                      : displaced ? t('find.locateFiltered') : undefined);
          };
          if (cached !== undefined) {
              apply(cached);
              return;
          }
          void inspectReader.current({ hash, relationsOnly: true }, controller.signal).then(result => {
              if (controller.signal.aborted || sequence !== locationSequence.current)
                  return;
              if (!result.ok) {
                  setNavigationHint(String(result.error.code) === 'gitGraph/missing-object'
                      ? t('find.locateMissing')
                      : t('find.locateError', { message: result.error.message }));
                  return;
              }
              const inspection = result.value.inspection;
              if (inspection === undefined) {
                  setNavigationHint(t('find.locateError', { message: t('reachability.unknown') }));
                  return;
              }
              inspectionCache.current.set(hash, inspection);
              apply(inspection);
          }).catch((cause) => {
              if (controller.signal.aborted || sequence !== locationSequence.current)
                  return;
              setNavigationHint(t('find.locateError', { message: cause instanceof Error ? cause.message : String(cause) }));
          });
      }, [branchGlob, cancelGraphRead, refFilter, selectedRefs, t]);
      // Only one inline expansion is open at a time (like vscode-git-graph):
      // either the working-tree panel or a commit's details view.
      const selectCommit = (hash) => {
          invalidateLocate();
          if (hash === selectedHash) {
              if (autoSelected.current && snapshot?.workingTree.changed === true) {
                  // The initial auto-selection is not a user collapse gesture when the
                  // worktree row shares the page. Keep details on the first click.
                  autoSelected.current = false;
                  return;
              }
              autoSelected.current = false;
              setComparison(undefined);
              setSelectedHash(undefined);
              return;
          }
          autoSelected.current = false;
          setComparison(undefined);
          setShowWorkingTree(false);
          setWorkingTreeFile(undefined);
          setSelectedHash(hash);
      };
      const toggleWorkingTree = () => {
          invalidateLocate();
          setComparison(undefined);
          setSelectedHash(undefined);
          setShowWorkingTree(current => !current);
      };
      const jumpToParent = (hash) => {
          autoSelected.current = false;
          invalidateLocate();
          setComparison(undefined);
          setShowWorkingTree(false);
          setWorkingTreeFile(undefined);
          setSelectedHash(hash);
          pendingScroll.current = hash;
          pendingRowFocus.current = hash;
      };
      const openStashByHash = hash => {
          closeDetail();
          selectCommit(hash);
      };
      const openStashDetail = (stash) => {
          closeDetail();
          if (!visibleCommits.some(commit => commit.hash === stash.hash)) {
              locateExactHash(stash.hash, stash.selector);
          }
          else if (selectedHash === stash.hash) {
              invalidateLocate();
              revealGraphRow(panelRef.current, stash.hash)?.focus({ preventScroll: true });
          }
          else {
              jumpToParent(stash.hash);
          }
      };
      const closeComparison = () => {
          const restore = comparison?.returnHash;
          setComparison(undefined);
          if (restore !== undefined && restore !== selectedHash) {
              setSelectedHash(restore);
              pendingScroll.current = restore;
              pendingRowFocus.current = restore;
          }
      };
      /** A pending locate belongs to one menu action and one repo snapshot only. */
      const locateBranch = (0, react_1.useCallback)((branch) => {
          cancelGraphRead();
          const generation = locateSequence.current;
          setBranchMenu(undefined);
          setCommitMenu(undefined);
          setSheet(undefined);
          const request = createRequest(display.historyInitial, [(0, domain_ts_1.branchRef)(branch)], branchGlob, true);
          void load(request, { locate: generation });
      }, [branchGlob, cancelGraphRead, createRequest, display.historyInitial, load]);
      // Focusing a branch is a read-only navigation: it narrows the query to that
      // exact branch and selects its tip. Nothing is checked out or written.
      const selectBranch = (branch) => {
          autoSelected.current = false;
          // Choosing the branch that is already focused changes no state, so nothing
          // would reload; treat the click as an explicit refresh instead of a no-op.
          cancelGraphRead();
          const ref = (0, domain_ts_1.branchRef)(branch);
          const alreadyFocused = selectedRefs.length === 1 && selectedRefs[0] === ref && branchGlob === '';
          setSelectedRefs([ref]);
          setStartup('selected');
          setFocusedBranch(ref);
          setBranchGlob('');
          setRefFilter('all');
          setMaxCommits(display.historyInitial);
          setComparison(undefined);
          setShowWorkingTree(false);
          setBranchMenu(undefined);
          setCommitMenu(undefined);
          pendingScroll.current = branch.hash;
          setSelectedHash(branch.hash);
          setSheet(undefined);
          if (alreadyFocused && maxCommits === display.historyInitial)
              refresh();
      };
      const clearBranchFocus = () => {
          cancelGraphRead();
          setFocusedBranch(undefined);
          setSelectedRefs([]);
          setStartup('all');
          setBranchGlob('');
          setMaxCommits(display.historyInitial);
      };
      const toggleBranchFilter = (branch) => {
          const ref = (0, domain_ts_1.branchRef)(branch);
          if (!selectedRefs.includes(ref) && selectedRefs.length >= domain_ts_1.MAX_BRANCH_FILTER) {
              setNavigationHint(t('branch.filterLimit', { limit: domain_ts_1.MAX_BRANCH_FILTER }));
              return;
          }
          cancelGraphRead();
          const next = selectedRefs.includes(ref) ? selectedRefs.filter(item => item !== ref) : [...selectedRefs, ref];
          setSelectedRefs(next);
          setStartup(next.length ? 'selected' : 'all');
          setFocusedBranch(undefined);
          setBranchGlob('');
          setMaxCommits(display.historyInitial);
          setComparison(undefined);
      };
      const applyPreset = (preset) => {
          if (preset.glob.trim().length === 0)
              return;
          cancelGraphRead();
          setSelectedRefs([]);
          setFocusedBranch(undefined);
          setStartup('selected');
          setBranchGlob(preset.glob);
          setMaxCommits(display.historyInitial);
          setComparison(undefined);
          setSheet(undefined);
      };
      const savePreset = (name) => {
          const trimmed = name.trim();
          if (!(0, settings_ts_1.validBranchPreset)(trimmed, branchGlob.trim())) {
              return t('filter.presetInvalid');
          }
          setPresets(current => [...current.filter(preset => preset.name !== trimmed), { name: trimmed, glob: branchGlob.trim() }]);
          return undefined;
      };
      const resolveBranch = (0, react_1.useCallback)((candidate) => snapshot?.branches.find(item => (0, domain_ts_1.branchRef)(item) === (0, domain_ts_1.branchRef)(candidate) && item.hash === candidate.hash), [snapshot]);
      const canCheckout = (0, react_1.useCallback)((candidate) => {
          const branch = resolveBranch(candidate);
          return branch !== undefined && branch.kind === 'local' && !branch.isCurrent
              && (0, domain_ts_1.localBranchNameFromRef)((0, domain_ts_1.branchRef)(branch)) !== null;
      }, [resolveBranch]);
      const canTrack = (0, react_1.useCallback)((candidate) => {
          const branch = resolveBranch(candidate);
          const name = branch === undefined ? null : (0, domain_ts_1.remoteTrackingNameFromRef)((0, domain_ts_1.branchRef)(branch));
          return branch !== undefined && branch.kind === 'remote' && name !== null
              && snapshot?.remotes.some(remote => name.startsWith(remote + '/')) === true;
      }, [resolveBranch, snapshot?.remotes]);
      const canRenameBranch = (0, react_1.useCallback)((candidate) => {
          const branch = resolveBranch(candidate);
          return branch !== undefined && branch.kind === 'local'
              && (0, domain_ts_1.localBranchNameFromRef)((0, domain_ts_1.branchRef)(branch)) !== null;
      }, [resolveBranch]);
      // The dialog shows a readable repository name while retaining the exact
      // repository id and canonical snapshot path for the confirmation request.
      const createTargetLabel = (0, react_1.useMemo)(() => {
          const selected = listedRepositories(repositories).find(entry => entry.id === repository);
          if (selected !== undefined)
              return repositoryTriggerLabel(selected);
          if (repository === null)
              return repositoryName(repositories?.main ?? snapshot?.path ?? '') || t('repository.none');
          return repository.startsWith('sub:') || repository.startsWith('ws:') ? repository.slice(3) : repository;
      }, [repositories, repository, snapshot?.path, t]);
      const openBranchMenu = (0, react_1.useCallback)((candidate, source, point, fallback) => {
          // Keep the clicked label for copying, but bind operations to Git's verified target.
          const direct = resolveBranch(candidate);
          const branch = direct ?? (candidate.kind === 'remote' ? snapshot?.branches.find(item => item.kind === 'remote' && item.hash === candidate.hash && item.aliases?.includes(candidate.name)) : undefined);
          if (branch === undefined)
              return false;
          invalidateLocate();
          menuFocus.current = undefined;
          setCommitMenu(undefined);
          setFileMenu(undefined);
          setTagMenu(undefined);
          setTrackingDialog(undefined);
          setBranchMenu({ branch, ...(!direct ? { aliasName: candidate.name } : {}), source, point, fallback: fallback?.() ?? branchTrigger.current ?? sectionRef.current });
          return true;
      }, [invalidateLocate, resolveBranch, snapshot]);
      const closeBranchMenu = (0, react_1.useCallback)((restoreFocus) => {
          if (branchMenu === undefined)
              return;
          if (restoreFocus)
              menuFocus.current = { source: branchMenu.source, fallback: branchMenu.fallback };
          setBranchMenu(undefined);
      }, [branchMenu]);
      const focusBranchFromMenu = () => {
          const target = branchMenu?.branch;
          if (target !== undefined)
              locateBranch(target);
      };
      const copyBranchName = async () => {
          const target = branchMenu;
          if (target === undefined)
              return;
          const sequence = ++copySequence.current;
          let state;
          const name = target.aliasName ?? target.branch.name;
          try {
              await navigator.clipboard.writeText(name);
              state = 'copied';
          }
          catch {
              state = 'failed';
          }
          if (sequence !== copySequence.current || !mounted.current)
              return;
          setCopyNotice({ state, name, point: target.point });
      };
      const openCommitMenu = (0, react_1.useCallback)((commit, source, point, fallback) => {
          const exact = snapshot?.commits.find(item => item.hash === commit.hash);
          if (exact === undefined)
              return false;
          invalidateLocate();
          commitMenuFocus.current = undefined;
          setBranchMenu(undefined);
          setFileMenu(undefined);
          setTagMenu(undefined);
          setSheet(undefined);
          setCommitMenu({ commit: exact, source, point, fallback: fallback?.() ?? sectionRef.current });
          return true;
      }, [invalidateLocate, snapshot]);
      const closeCommitMenu = (0, react_1.useCallback)((restoreFocus) => {
          if (commitMenu === undefined)
              return;
          if (restoreFocus)
              commitMenuFocus.current = { source: commitMenu.source, fallback: commitMenu.fallback };
          setCommitMenu(undefined);
      }, [commitMenu]);
      const openTagMenu = (0, react_1.useCallback)((name, commitHash, source, point, fallback) => {
          if (snapshot === undefined || snapshot.state !== 'ready'
              || tagDialog !== undefined || tagPushDialog !== undefined || tagController.current !== undefined
              || tagPushController.current !== undefined)
              return false;
          const tag = graphMetadata?.tags.find(candidate => candidate.name === name && candidate.targetHash === commitHash);
          if (tag === undefined)
              return false;
          invalidateLocate();
          tagMenuFocus.current = undefined;
          setBranchMenu(undefined);
          setCommitMenu(undefined);
          setFileMenu(undefined);
          setSheet(undefined);
          setTagMenu({
              tag,
              source,
              point,
              fallback: fallback?.() ?? sectionRef.current,
          });
          return true;
      }, [graphMetadata?.tags, invalidateLocate, snapshot, tagDialog, tagPushDialog]);
      const closeTagMenu = (0, react_1.useCallback)((restoreFocus) => {
          if (tagMenu === undefined)
              return;
          if (restoreFocus)
              tagMenuFocus.current = { source: tagMenu.source, fallback: tagMenu.fallback };
          setTagMenu(undefined);
      }, [tagMenu]);
      const openTagAction = (0, react_1.useCallback)((menu, action) => {
          if (snapshot === undefined || snapshot.state !== 'ready'
              || tagDialog !== undefined || tagPushDialog !== undefined || tagController.current !== undefined
              || tagPushController.current !== undefined)
              return;
          const config = graphMetadata?.config;
          setTagPushResults(undefined);
          setTagPushError(undefined);
          setTagPushDialog({
              action,
              tag: menu.tag,
              repository,
              repositoryPath: snapshot.path,
              repositoryLabel: createTargetLabel,
              remotes: snapshot.remotes,
              defaultRemote: defaultPushRemote(snapshot.remotes, config?.pushDefault ?? null),
              source: menu.source,
              fallback: menu.fallback,
          });
      }, [createTargetLabel, graphMetadata?.config, repository, snapshot, tagDialog, tagPushDialog]);
      const closeTagPush = (0, react_1.useCallback)((restoreFocus) => {
          if (tagPushDialog === undefined)
              return;
          if (restoreFocus)
              tagPushFocus.current = { source: tagPushDialog.source, fallback: tagPushDialog.fallback };
          setTagPushDialog(undefined);
          setTagPushError(undefined);
          setTagPushResults(undefined);
      }, [tagPushDialog]);
      const runTagPush = (0, react_1.useCallback)((request) => {
          if (tagPushController.current !== undefined || tagController.current !== undefined
              || checkoutController.current !== undefined || trackingController.current !== undefined
              || createController.current !== undefined || renameController.current !== undefined)
              return;
          const dialog = tagPushDialog;
          if (dialog === undefined)
              return;
          if (dialog.repository !== repository || dialog.repositoryPath !== snapshot?.path
              || request.ref !== `refs/tags/${dialog.tag.name}` || request.objectHash !== dialog.tag.objectHash
              || request.remotes.some(remote => !dialog.remotes.includes(remote)))
              return;
          const controller = new AbortController();
          tagPushController.current = controller;
          setTagPushPending(true);
          setTagPushError(undefined);
          setTagPushResults(undefined);
          invalidateLocate();
          setSheet(undefined);
          void (async () => {
              try {
                  if (pushTag === undefined)
                      throw new Error('当前视图不支持推送 Tag');
                  const result = await pushTag(request, controller.signal);
                  if (controller.signal.aborted || tagPushController.current !== controller)
                      return;
                  if (!result.ok)
                      throw result.error;
                  setTagPushResults(result.value.remotes);
                  if (result.value.remotes.every(remote => remote.ok)) {
                      closeTagPush(true);
                      setTagPushNotice({ name: result.value.name, remotes: result.value.remotes });
                      // No local ref changed. Refresh asynchronously so the next confirmed
                      // action is not blocked behind a graph read.
                      refresh();
                  }
                  else {
                      await waitForRefresh();
                  }
              }
              catch (cause) {
                  if (controller.signal.aborted || tagPushController.current !== controller)
                      return;
                  setTagPushError(cause instanceof Error ? cause.message : String(cause));
              }
              finally {
                  if (tagPushController.current === controller) {
                      tagPushController.current = undefined;
                      setTagPushPending(false);
                  }
              }
          })();
      }, [closeTagPush, invalidateLocate, pushTag, refresh, repository, snapshot?.path, tagPushDialog, waitForRefresh]);
      const runTagAction = async (selection) => {
          const dialog = tagPushDialog;
          if (!dialog || dialog.action !== selection.action || dialog.repository !== repository
              || dialog.repositoryPath !== snapshot?.path || tagPushController.current)
              return;
          const target = { ref: 'refs/tags/' + dialog.tag.name, objectHash: dialog.tag.objectHash };
          const controller = new AbortController();
          tagPushController.current = controller;
          setTagPushPending(true);
          setTagPushError(undefined);
          try {
              if (selection.action === 'delete') {
                  if (!deleteTag)
                      throw new Error(t('tag.deleteMenu'));
                  const result = await deleteTag({ ...target, remote: selection.remote }, controller.signal);
                  if (!result.ok)
                      throw result.error;
                  controller.signal.throwIfAborted();
                  setTagDetail(undefined);
                  refresh();
              }
              else {
                  if (!archiveTag)
                      throw new Error(t('tag.archiveMenu'));
                  const result = await archiveTag({ ...target, format: selection.format }, controller.signal);
                  if (!result.ok)
                      throw result.error;
                  controller.signal.throwIfAborted();
                  const bytes = Uint8Array.from(atob(result.value.base64), char => char.charCodeAt(0));
                  const url = URL.createObjectURL(new Blob([bytes], { type: selection.format === 'zip' ? 'application/zip' : 'application/x-tar' }));
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = dialog.tag.name.replace(/[/\\:*?"<>|]/gu, '-') + '.' + selection.format;
                  link.click();
                  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
              }
              closeTagPush(true);
          }
          catch (error) {
              if (!controller.signal.aborted)
                  setTagPushError(error instanceof Error ? error.message : String(error));
          }
          finally {
              if (tagPushController.current === controller) {
                  tagPushController.current = undefined;
                  setTagPushPending(false);
              }
          }
      };
      const copyCommitText = async (text) => {
          const sequence = ++copySequence.current;
          try {
              await navigator.clipboard.writeText(text);
          }
          catch { /* Copy failure leaves the graph unchanged. */ }
          // A stale clipboard completion must not close or move a newer menu.
          if (sequence !== copySequence.current || !mounted.current)
              return;
      };
      const runCommitMenuCompare = () => {
          const target = commitMenu?.commit.hash;
          if (target !== undefined)
              compareWithSelected(target);
      };
      const runCheckout = (0, react_1.useCallback)((candidate) => {
          // This ref is set before the first await, so a double-click's two click
          // events and its dblclick cannot submit more than one write request.
          if (checkoutController.current !== undefined || trackingController.current !== undefined
              || createController.current !== undefined || tagController.current !== undefined
              || tagPushController.current !== undefined || renameController.current !== undefined)
              return;
          const branch = typeof candidate === 'string' ? undefined : resolveBranch(candidate);
          const hash = typeof candidate === 'string' ? candidate : undefined;
          if (!hash && (!branch || branch.kind !== 'local' || branch.isCurrent || !(0, domain_ts_1.localBranchNameFromRef)((0, domain_ts_1.branchRef)(branch))))
              return;
          if (hash && !checkoutCommit)
              return;
          setDetaching(hash !== undefined);
          const controller = new AbortController();
          checkoutController.current = controller;
          pendingCheckout.current = undefined;
          setCheckoutPending(branch?.name ?? hash);
          setCheckoutError(undefined);
          setCheckoutReadFailed(false);
          setCheckoutNotice(undefined);
          setCreateNotice(undefined);
          setCreateReadFailed(false);
          invalidateLocate();
          setSheet(undefined);
          void (async () => {
              try {
                  let notice;
                  if (branch) {
                      const result = await checkout({ ref: (0, domain_ts_1.branchRef)(branch) }, controller.signal);
                      if (controller.signal.aborted || checkoutController.current !== controller)
                          return;
                      if (!result.ok)
                          throw result.error;
                      pendingCheckout.current = { head: result.value.head, ref: result.value.ref, attempts: 0 };
                      notice = result.value;
                  }
                  else if (checkoutCommit && hash) {
                      const result = await checkoutCommit({ hash }, controller.signal);
                      if (controller.signal.aborted || checkoutController.current !== controller)
                          return;
                      if (!result.ok)
                          throw result.error;
                      pendingCheckout.current = { head: result.value.hash, ref: null, attempts: 0 };
                  }
                  const refreshed = await waitForRefresh();
                  if (controller.signal.aborted || checkoutController.current !== controller)
                      return;
                  if (refreshed)
                      setCheckoutNotice(notice);
                  else
                      setCheckoutReadFailed(true);
              }
              catch (cause) {
                  if (controller.signal.aborted || checkoutController.current !== controller)
                      return;
                  // A failed write still has an uncertain or rejected final state; always
                  // re-read it. The success notice is only set from a verified result.
                  pendingCheckout.current = undefined;
                  setCheckoutError(cause instanceof Error ? cause.message : String(cause));
                  await waitForRefresh(); // final-state reread; failure notice remains authoritative
              }
              finally {
                  if (checkoutController.current === controller) {
                      checkoutController.current = undefined;
                      setCheckoutPending(undefined);
                  }
              }
          })();
      }, [checkout, checkoutCommit, invalidateLocate, resolveBranch, waitForRefresh]);
      const checkoutFromMenu = () => {
          const target = branchMenu?.branch;
          if (target === undefined || checkoutPending !== undefined)
              return;
          closeBranchMenu(true);
          runCheckout(target);
      };
      const openTrackingCheckout = (0, react_1.useCallback)((candidate, source, fallback) => {
          if (checkoutPending !== undefined || trackingController.current !== undefined
              || createController.current !== undefined || tagController.current !== undefined
              || tagPushController.current !== undefined || renameController.current !== undefined)
              return;
          if (!canTrack(candidate))
              return;
          const branch = resolveBranch(candidate);
          if (branch === undefined)
              return;
          invalidateLocate();
          trackingFocus.current = undefined;
          setTrackingError(undefined);
          setBranchMenu(undefined);
          setCommitMenu(undefined);
          setSheet(undefined);
          setTrackingDialog({ branch, source, fallback: fallback?.() ?? branchTrigger.current ?? sectionRef.current });
      }, [canTrack, checkoutPending, invalidateLocate, resolveBranch]);
      const closeTrackingDialog = (0, react_1.useCallback)((restoreFocus) => {
          if (trackingDialog === undefined)
              return;
          if (restoreFocus)
              trackingFocus.current = { source: trackingDialog.source, fallback: trackingDialog.fallback };
          setTrackingDialog(undefined);
          setTrackingError(undefined);
      }, [trackingDialog]);
      const runTrackingCheckout = (0, react_1.useCallback)((request) => {
          if (trackingController.current !== undefined || checkoutController.current !== undefined
              || createController.current !== undefined || tagController.current !== undefined
              || tagPushController.current !== undefined || renameController.current !== undefined)
              return;
          const controller = new AbortController();
          trackingController.current = controller;
          setTrackingPending(true);
          setTrackingError(undefined);
          setCheckoutReadFailed(false);
          setCheckoutNotice(undefined);
          setCheckoutError(undefined);
          setCreateNotice(undefined);
          setCreateReadFailed(false);
          invalidateLocate();
          void (async () => {
              try {
                  if (trackingCheckout === undefined)
                      throw new Error('当前视图不支持远端跟踪检出');
                  const result = await trackingCheckout(request, controller.signal);
                  if (controller.signal.aborted || trackingController.current !== controller)
                      return;
                  if (!result.ok)
                      throw result.error;
                  pendingCheckout.current = { head: result.value.head, ref: `refs/heads/${result.value.branch}`, attempts: 0 };
                  const refreshed = await waitForRefresh();
                  if (controller.signal.aborted || trackingController.current !== controller)
                      return;
                  closeTrackingDialog(true);
                  if (refreshed) {
                      setCheckoutNotice({
                          branch: result.value.branch,
                          head: result.value.head,
                          alreadyCurrent: result.value.alreadyCurrent,
                          upstream: result.value.upstream,
                          created: result.value.created,
                      });
                  }
                  else {
                      setCheckoutReadFailed(true);
                  }
              }
              catch (cause) {
                  if (controller.signal.aborted || trackingController.current !== controller)
                      return;
                  // The dialog stays open with the real reason so the user can choose an
                  // existing branch or a different name; the graph still re-reads Git.
                  pendingCheckout.current = undefined;
                  setTrackingError(cause instanceof Error ? cause.message : String(cause));
                  await waitForRefresh();
              }
              finally {
                  if (trackingController.current === controller) {
                      trackingController.current = undefined;
                      setTrackingPending(false);
                  }
              }
          })();
      }, [closeTrackingDialog, invalidateLocate, trackingCheckout, waitForRefresh]);
      const openCreateBranch = (0, react_1.useCallback)((commit, source, fallback) => {
          if (checkoutController.current !== undefined || trackingController.current !== undefined
              || createController.current !== undefined || tagController.current !== undefined
              || tagPushController.current !== undefined || renameController.current !== undefined || createPending)
              return;
          const exact = snapshot?.commits.find(item => item.hash === commit.hash);
          if (exact === undefined || snapshot === undefined || snapshot.state !== 'ready')
              return;
          invalidateLocate();
          createFocus.current = undefined;
          setCreateError(undefined);
          setCreateNotice(undefined);
          setCreateReadFailed(false);
          setBranchMenu(undefined);
          setCommitMenu(undefined);
          setTagMenu(undefined);
          setTrackingDialog(undefined);
          setSheet(undefined);
          setCreateDialog({
              commit: exact,
              repository,
              repositoryPath: snapshot.path,
              repositoryLabel: createTargetLabel,
              source,
              fallback: fallback?.() ?? sectionRef.current,
          });
      }, [createPending, createTargetLabel, invalidateLocate, repository, snapshot]);
      const closeCreateDialog = (0, react_1.useCallback)((restoreFocus) => {
          if (createDialog === undefined)
              return;
          if (restoreFocus)
              createFocus.current = { source: createDialog.source, fallback: createDialog.fallback };
          setCreateDialog(undefined);
          setCreateError(undefined);
      }, [createDialog]);
      const runCreateBranch = (0, react_1.useCallback)((request) => {
          if (createController.current !== undefined || checkoutController.current !== undefined
              || trackingController.current !== undefined || tagController.current !== undefined
              || tagPushController.current !== undefined || renameController.current !== undefined)
              return;
          const dialog = createDialog;
          if (dialog === undefined)
              return;
          // The confirmation is bound to the snapshot that produced its commit. A
          // changed session repository must never receive this stale callback.
          if (dialog.repository !== repository || dialog.repositoryPath !== snapshot?.path
              || request.commitHash !== dialog.commit.hash)
              return;
          const controller = new AbortController();
          createController.current = controller;
          setCreatePending(true);
          setCreateError(undefined);
          setCreateNotice(undefined);
          setCreateReadFailed(false);
          setCheckoutError(undefined);
          setCheckoutReadFailed(false);
          setCheckoutNotice(undefined);
          invalidateLocate();
          setSheet(undefined);
          void (async () => {
              try {
                  if (createBranch === undefined)
                      throw new Error('当前视图不支持创建分支');
                  const result = await createBranch(request, controller.signal);
                  if (controller.signal.aborted || createController.current !== controller)
                      return;
                  if (!result.ok)
                      throw result.error;
                  if (request.checkout) {
                      pendingCheckout.current = {
                          head: result.value.head ?? result.value.commitHash,
                          ref: result.value.ref,
                          attempts: 0,
                      };
                  }
                  else {
                      pendingCheckout.current = undefined;
                  }
                  const refreshed = await waitForRefresh();
                  if (controller.signal.aborted || createController.current !== controller)
                      return;
                  closeCreateDialog(true);
                  if (refreshed) {
                      setCreateNotice({
                          branch: result.value.branch,
                          tip: result.value.commitHash,
                          head: result.value.head,
                          checkedOut: result.value.checkedOut,
                      });
                  }
                  else {
                      setCreateReadFailed(true);
                  }
              }
              catch (cause) {
                  if (controller.signal.aborted || createController.current !== controller)
                      return;
                  // Keep the same confirmation open with the typed name and checkout
                  // choice; a collision asks for a new name rather than replacing a ref.
                  pendingCheckout.current = undefined;
                  setCreateError(cause instanceof Error ? cause.message : String(cause));
                  await waitForRefresh();
              }
              finally {
                  if (createController.current === controller) {
                      createController.current = undefined;
                      setCreatePending(false);
                  }
              }
          })();
      }, [closeCreateDialog, createBranch, createDialog, invalidateLocate, repository, snapshot?.path, waitForRefresh]);
      const openAddTag = (0, react_1.useCallback)((commit, source, fallback) => {
          if (checkoutController.current !== undefined || trackingController.current !== undefined
              || createController.current !== undefined || tagController.current !== undefined
              || tagPushController.current !== undefined || renameController.current !== undefined || tagPending)
              return;
          const exact = snapshot?.commits.find(item => item.hash === commit.hash);
          if (exact === undefined || snapshot === undefined || snapshot.state !== 'ready')
              return;
          invalidateLocate();
          tagFocus.current = undefined;
          setTagError(undefined);
          setTagNotice(undefined);
          setTagReadFailed(false);
          setTagCollision(undefined);
          setBranchMenu(undefined);
          setCommitMenu(undefined);
          setTagMenu(undefined);
          setTrackingDialog(undefined);
          setCreateDialog(undefined);
          setRenameDialog(undefined);
          setSheet(undefined);
          const latestTagged = [...snapshot.commits]
              .filter(item => item.refs.some(ref => ref.kind === 'tag'))
              .sort((left, right) => Date.parse(right.committerDate) - Date.parse(left.committerDate))[0];
          setTagDialog({
              commit: exact,
              repository,
              repositoryPath: snapshot.path,
              repositoryLabel: createTargetLabel,
              remotes: snapshot.remotes,
              config: graphMetadata?.config ?? {
                  dialogAddTagPushToRemote: false,
                  dialogAddTagType: 'annotated',
                  signTags: false,
                  pushDefault: null,
              },
              recentTags: latestTagged?.refs.filter(ref => ref.kind === 'tag').map(ref => ref.name) ?? [],
              source,
              fallback: fallback?.() ?? sectionRef.current,
          });
      }, [createTargetLabel, graphMetadata?.config, invalidateLocate, repository, snapshot, tagPending]);
      const closeAddTag = (0, react_1.useCallback)((restoreFocus) => {
          if (tagDialog === undefined)
              return;
          if (restoreFocus)
              tagFocus.current = { source: tagDialog.source, fallback: tagDialog.fallback };
          setTagDialog(undefined);
          setTagError(undefined);
          setTagCollision(undefined);
      }, [tagDialog]);
      const runAddTag = (0, react_1.useCallback)((request, pushRemote) => {
          if (tagController.current !== undefined || tagPushController.current !== undefined
              || checkoutController.current !== undefined || trackingController.current !== undefined
              || createController.current !== undefined || renameController.current !== undefined)
              return;
          const dialog = tagDialog;
          if (dialog === undefined)
              return;
          if (dialog.repository !== repository || dialog.repositoryPath !== snapshot?.path
              || request.commitHash !== dialog.commit.hash)
              return;
          const controller = new AbortController();
          tagController.current = controller;
          setTagPending(true);
          setTagError(undefined);
          setTagNotice(undefined);
          setTagReadFailed(false);
          setCheckoutError(undefined);
          setCheckoutReadFailed(false);
          setCheckoutNotice(undefined);
          setCreateNotice(undefined);
          setCreateReadFailed(false);
          invalidateLocate();
          setSheet(undefined);
          void (async () => {
              try {
                  if (addTag === undefined)
                      throw new Error('当前视图不支持新建 Tag');
                  const result = await addTag(request, controller.signal);
                  if (controller.signal.aborted || tagController.current !== controller)
                      return;
                  if (!result.ok) {
                      const code = remoteErrorCode(result.error);
                      if (code === 'gitGraph/tag-exists' && request.force !== true) {
                          const fresh = await metadata(controller.signal);
                          if (controller.signal.aborted || tagController.current !== controller)
                              return;
                          const tag = fresh.ok ? fresh.value.tags.find(candidate => candidate.name === request.tagName) : undefined;
                          if (tag !== undefined) {
                              setTagCollision({ request, pushRemote, tag });
                              setTagError(undefined);
                              return;
                          }
                      }
                      if (code === 'gitGraph/tag-moved' && request.force === true) {
                          const fresh = await metadata(controller.signal).catch(() => undefined);
                          if (controller.signal.aborted || tagController.current !== controller)
                              return;
                          const tag = fresh?.ok === true
                              ? fresh.value.tags.find(candidate => candidate.name === request.tagName) : undefined;
                          if (tag !== undefined) {
                              setTagCollision(current => current === undefined ? current : { ...current, tag });
                          }
                          setTagError(result.error.message);
                          await waitForRefresh();
                          return;
                      }
                      throw result.error;
                  }
                  setTagCollision(undefined);
                  // The add result above is already a Git read-back. A configured push
                  // starts from that exact object; the graph refresh happens after the
                  // dialog closes so a slow metadata read cannot hold the confirmation.
                  let refreshed = true;
                  if (pushRemote === null) {
                      refreshed = await waitForRefresh();
                      if (controller.signal.aborted || tagController.current !== controller)
                          return;
                  }
                  let push;
                  if (pushRemote !== null) {
                      try {
                          if (pushTag === undefined)
                              throw new Error('当前视图不支持推送 Tag');
                          const pushed = await pushTag({
                              ref: result.value.ref,
                              objectHash: result.value.objectHash,
                              remotes: [pushRemote],
                          }, controller.signal);
                          if (!pushed.ok)
                              throw pushed.error;
                          push = { localCreated: true, remotes: pushed.value.remotes };
                      }
                      catch (cause) {
                          const reason = cause instanceof Error ? cause.message : String(cause);
                          push = { localCreated: true, remotes: [{ remote: pushRemote, ok: false, reason }] };
                      }
                      if (controller.signal.aborted || tagController.current !== controller)
                          return;
                  }
                  closeAddTag(true);
                  setTagNotice({
                      name: result.value.name,
                      targetHash: result.value.targetHash,
                      annotated: result.value.annotated,
                      ...(push === undefined ? {} : { push }),
                  });
                  if (pushRemote !== null) {
                      // Local creation already succeeded. Surface the result immediately,
                      // then refresh the actual graph and metadata in the background.
                      refresh();
                  }
                  else if (!refreshed) {
                      setTagReadFailed(true);
                  }
              }
              catch (cause) {
                  if (controller.signal.aborted || tagController.current !== controller)
                      return;
                  // Keep the same dialog and its exact name/message so a collision can be
                  // corrected without losing input.
                  setTagError(cause instanceof Error ? cause.message : String(cause));
                  await waitForRefresh();
              }
              finally {
                  if (tagController.current === controller) {
                      tagController.current = undefined;
                      setTagPending(false);
                  }
              }
          })();
      }, [addTag, closeAddTag, invalidateLocate, metadata, pushTag, refresh, repository, snapshot?.path, tagDialog, waitForRefresh]);
      const overwriteTag = (0, react_1.useCallback)((pushRemote) => {
          const collision = tagCollision;
          if (collision === undefined || tagController.current !== undefined || tagPushController.current !== undefined)
              return;
          // Bind the replacement to the object Git reported when the confirmation
          // opened. The Host rechecks it and rejects a stale or non-tag target.
          runAddTag({
              ...collision.request,
              force: true,
              expectedObjectHash: collision.tag.objectHash,
          }, pushRemote);
      }, [runAddTag, tagCollision]);
      const renameCollidingTag = (0, react_1.useCallback)(() => {
          setTagCollision(undefined);
          setTagError(undefined);
      }, []);
      const openRenameBranch = (0, react_1.useCallback)((candidate, source, fallback) => {
          if (checkoutController.current !== undefined || trackingController.current !== undefined
              || createController.current !== undefined || tagController.current !== undefined
              || tagPushController.current !== undefined || renameController.current !== undefined || renamePending)
              return;
          const branch = resolveBranch(candidate);
          if (branch === undefined || branch.kind !== 'local' || snapshot === undefined || snapshot.state !== 'ready'
              || (0, domain_ts_1.localBranchNameFromRef)((0, domain_ts_1.branchRef)(branch)) === null)
              return;
          invalidateLocate();
          renameFocus.current = undefined;
          setRenameError(undefined);
          setRenameNotice(undefined);
          setRenameReadFailed(false);
          setBranchMenu(undefined);
          setCommitMenu(undefined);
          setTagMenu(undefined);
          setTrackingDialog(undefined);
          setCreateDialog(undefined);
          setTagDialog(undefined);
          setSheet(undefined);
          setRenameDialog({
              branch,
              ref: (0, domain_ts_1.branchRef)(branch),
              tip: branch.hash,
              repository,
              repositoryPath: snapshot.path,
              repositoryLabel: createTargetLabel,
              source,
              fallback: fallback?.() ?? sectionRef.current,
          });
      }, [createTargetLabel, invalidateLocate, renamePending, repository, resolveBranch, snapshot]);
      const closeRenameBranch = (0, react_1.useCallback)((restoreFocus) => {
          if (renameDialog === undefined)
              return;
          if (restoreFocus)
              renameFocus.current = { source: renameDialog.source, fallback: renameDialog.fallback };
          setRenameDialog(undefined);
          setRenameError(undefined);
      }, [renameDialog]);
      const runRenameBranch = (0, react_1.useCallback)((request) => {
          if (renameController.current !== undefined || checkoutController.current !== undefined
              || trackingController.current !== undefined || createController.current !== undefined
              || tagController.current !== undefined || tagPushController.current !== undefined)
              return;
          const dialog = renameDialog;
          if (dialog === undefined)
              return;
          if (dialog.repository !== repository || dialog.repositoryPath !== snapshot?.path
              || request.ref !== dialog.ref || request.expectedHash !== dialog.tip)
              return;
          const controller = new AbortController();
          renameController.current = controller;
          setRenamePending(true);
          setRenameError(undefined);
          setRenameNotice(undefined);
          setRenameReadFailed(false);
          setCheckoutError(undefined);
          setCheckoutReadFailed(false);
          setCheckoutNotice(undefined);
          setCreateNotice(undefined);
          setCreateReadFailed(false);
          invalidateLocate();
          setSheet(undefined);
          void (async () => {
              try {
                  if (renameBranch === undefined)
                      throw new Error('当前视图不支持重命名分支');
                  const result = await renameBranch(request, controller.signal);
                  if (controller.signal.aborted || renameController.current !== controller)
                      return;
                  if (!result.ok)
                      throw result.error;
                  // Move the current filter/focus to the identity Git created before the
                  // refresh, otherwise the old ref is pruned and its history disappears.
                  setSelectedRefs(current => current.map(ref => ref === dialog.ref ? result.value.ref : ref));
                  setFocusedBranch(current => current === dialog.ref ? result.value.ref : current);
                  const refreshed = await waitForRefresh();
                  if (controller.signal.aborted || renameController.current !== controller)
                      return;
                  closeRenameBranch(true);
                  if (refreshed) {
                      setRenameNotice({
                          oldRef: result.value.oldRef,
                          ref: result.value.ref,
                          branch: result.value.branch,
                          tip: result.value.commitHash,
                          head: result.value.head,
                      });
                  }
                  else {
                      setRenameReadFailed(true);
                  }
              }
              catch (cause) {
                  if (controller.signal.aborted || renameController.current !== controller)
                      return;
                  setRenameError(cause instanceof Error ? cause.message : String(cause));
                  await waitForRefresh();
              }
              finally {
                  if (renameController.current === controller) {
                      renameController.current = undefined;
                      setRenamePending(false);
                  }
              }
          })();
      }, [closeRenameBranch, invalidateLocate, renameBranch, renameDialog, repository, snapshot?.path, waitForRefresh]);
      const trackingActions = (0, react_1.useMemo)(() => ({ canTrack, open: openTrackingCheckout }), [canTrack, openTrackingCheckout]);
      const checkoutActions = (0, react_1.useMemo)(() => ({ canCheckout, checkout: runCheckout }), [canCheckout, runCheckout]);
      (0, react_1.useEffect)(() => {
          if (copyNotice === undefined)
              return undefined;
          const timer = setTimeout(() => setCopyNotice(undefined), 2500);
          return () => clearTimeout(timer);
      }, [copyNotice]);
      (0, react_1.useLayoutEffect)(() => {
          if (branchMenu !== undefined)
              return;
          const pending = menuFocus.current;
          if (pending === undefined)
              return;
          menuFocus.current = undefined;
          const target = pending.source.isConnected ? pending.source
              : pending.fallback?.isConnected === true ? pending.fallback
                  : sectionRef.current;
          target?.focus();
      }, [branchMenu]);
      (0, react_1.useLayoutEffect)(() => {
          if (commitMenu !== undefined)
              return;
          const pending = commitMenuFocus.current;
          if (pending === undefined)
              return;
          commitMenuFocus.current = undefined;
          const target = pending.source.isConnected ? pending.source
              : pending.fallback?.isConnected === true ? pending.fallback
                  : sectionRef.current;
          target?.focus?.();
      }, [commitMenu]);
      (0, react_1.useLayoutEffect)(() => {
          if (fileMenu !== undefined)
              return;
          const pending = fileMenuFocus.current;
          if (pending === undefined)
              return;
          fileMenuFocus.current = undefined;
          const target = pending.source.isConnected ? pending.source
              : pending.fallback?.isConnected === true ? pending.fallback : sectionRef.current;
          target?.focus();
      }, [fileMenu]);
      (0, react_1.useEffect)(() => {
          if (fileMenu === undefined)
              return;
          if (!fileMenu.source.isConnected)
              closeFileMenu(true);
      }, [closeFileMenu, fileMenu, snapshot]);
      (0, react_1.useLayoutEffect)(() => {
          if (trackingDialog !== undefined)
              return;
          const pending = trackingFocus.current;
          if (pending === undefined)
              return;
          trackingFocus.current = undefined;
          const target = pending.source.isConnected ? pending.source
              : pending.fallback?.isConnected === true ? pending.fallback
                  : sectionRef.current;
          target?.focus?.();
      }, [trackingDialog]);
      (0, react_1.useLayoutEffect)(() => {
          if (createDialog !== undefined)
              return;
          const pending = createFocus.current;
          if (pending === undefined)
              return;
          createFocus.current = undefined;
          const target = pending.source.isConnected ? pending.source
              : pending.fallback?.isConnected === true ? pending.fallback
                  : sectionRef.current;
          target?.focus?.();
      }, [createDialog]);
      (0, react_1.useLayoutEffect)(() => {
          if (tagDialog !== undefined)
              return;
          const pending = tagFocus.current;
          if (pending === undefined)
              return;
          tagFocus.current = undefined;
          const target = pending.source.isConnected ? pending.source
              : pending.fallback?.isConnected === true ? pending.fallback
                  : sectionRef.current;
          target?.focus?.();
      }, [tagDialog]);
      (0, react_1.useLayoutEffect)(() => {
          if (tagMenu !== undefined)
              return;
          const pending = tagMenuFocus.current;
          if (pending === undefined)
              return;
          tagMenuFocus.current = undefined;
          const target = pending.source.isConnected ? pending.source
              : pending.fallback?.isConnected === true ? pending.fallback
                  : sectionRef.current;
          target?.focus?.();
      }, [tagMenu]);
      (0, react_1.useLayoutEffect)(() => {
          if (tagPushDialog !== undefined)
              return;
          const pending = tagPushFocus.current;
          if (pending === undefined)
              return;
          tagPushFocus.current = undefined;
          const target = pending.source.isConnected ? pending.source
              : pending.fallback?.isConnected === true ? pending.fallback
                  : sectionRef.current;
          target?.focus?.();
      }, [tagPushDialog]);
      (0, react_1.useLayoutEffect)(() => {
          if (renameDialog !== undefined)
              return;
          const pending = renameFocus.current;
          if (pending === undefined)
              return;
          renameFocus.current = undefined;
          const target = pending.source.isConnected ? pending.source
              : pending.fallback?.isConnected === true ? pending.fallback
                  : sectionRef.current;
          target?.focus?.();
      }, [renameDialog]);
      // A confirmation belongs to the snapshot/repository that opened it. This is
      // a defensive barrier in addition to the page remount and abort-on-unmount.
      (0, react_1.useEffect)(() => {
          if (createDialog === undefined || snapshot === undefined || snapshot.path === createDialog.repositoryPath)
              return;
          createController.current?.abort();
          createController.current = undefined;
          setCreatePending(false);
          setCreateDialog(undefined);
          setCreateError(undefined);
      }, [createDialog, snapshot?.path]);
      (0, react_1.useEffect)(() => {
          if (tagDialog === undefined)
              return;
          if (snapshot !== undefined && snapshot.path === tagDialog.repositoryPath && repository === tagDialog.repository)
              return;
          tagController.current?.abort();
          tagController.current = undefined;
          setTagPending(false);
          setTagDialog(undefined);
          setTagCollision(undefined);
          setTagError(undefined);
      }, [repository, snapshot?.path, tagDialog]);
      (0, react_1.useEffect)(() => {
          if (tagPushDialog === undefined)
              return;
          if (snapshot !== undefined && snapshot.path === tagPushDialog.repositoryPath && repository === tagPushDialog.repository)
              return;
          tagPushController.current?.abort();
          tagPushController.current = undefined;
          setTagPushPending(false);
          setTagPushDialog(undefined);
          setTagPushError(undefined);
          setTagPushResults(undefined);
      }, [repository, snapshot?.path, tagPushDialog]);
      // A tag menu belongs to one exact label and object. Close it if a refresh has
      // moved, removed or retyped that object instead of acting on stale metadata.
      (0, react_1.useEffect)(() => {
          if (tagMenu === undefined)
              return;
          if (!tagMenu.source.isConnected) {
              closeTagMenu(true);
              return;
          }
          const current = graphMetadata?.tags.find(tag => tag.name === tagMenu.tag.name);
          if (current === undefined || current.objectHash !== tagMenu.tag.objectHash)
              closeTagMenu(true);
      }, [closeTagMenu, graphMetadata?.tags, tagMenu]);
      (0, react_1.useEffect)(() => {
          if (renameDialog === undefined)
              return;
          if (snapshot !== undefined && snapshot.path === renameDialog.repositoryPath && repository === renameDialog.repository)
              return;
          renameController.current?.abort();
          renameController.current = undefined;
          setRenamePending(false);
          setRenameDialog(undefined);
          setRenameError(undefined);
      }, [renameDialog, repository, snapshot?.path]);
      // A refresh or filter result can remove or move the branch while the menu is
      // open. Close on that snapshot change rather than acting on the stale target.
      (0, react_1.useEffect)(() => {
          if (branchMenu === undefined)
              return;
          if (!branchMenu.source.isConnected) {
              closeBranchMenu(true);
              return;
          }
          const current = snapshot?.branches.find(branch => (0, domain_ts_1.branchRef)(branch) === (0, domain_ts_1.branchRef)(branchMenu.branch));
          if (current === undefined || current.hash !== branchMenu.branch.hash || current.isCurrent !== branchMenu.branch.isCurrent
              || (branchMenu.aliasName !== undefined && !current.aliases?.includes(branchMenu.aliasName))) {
              closeBranchMenu(true);
          }
      }, [branchMenu, closeBranchMenu, snapshot]);
      (0, react_1.useEffect)(() => {
          if (commitMenu === undefined)
              return;
          if (!commitMenu.source.isConnected
              || snapshot?.commits.every(commit => commit.hash !== commitMenu.commit.hash)) {
              closeCommitMenu(true);
          }
      }, [commitMenu, closeCommitMenu, snapshot]);
      // The badge counts only the filters that live in the filter sheet; branch
      // focus has its own visible line, so counting it twice would mislead.
      const activeFilterCount = (refFilter === 'all' ? 0 : 1)
          + (includeAll || selectedRefs.length || branchGlob.trim() ? 0 : 1)
          + (firstParent ? 1 : 0)
          + (branchGlob.trim() || selectedRefs.length ? 1 : 0);
      const rowHeight = (0, presentation_ts_1.graphRowHeight)(display);
      const workingTreeChanged = snapshot?.workingTree.changed === true;
      const metricKey = `${layout.nodes.length}:${workingTreeChanged ? 1 : 0}`;
      // Until the current rows have been measured, draw with uniform rows. The
      // layout effect measures before paint, so this is never visible for long.
      const measuredOk = measured !== undefined && measured.key === metricKey && measured.metrics.rows.length === layout.nodes.length;
      const rowMetrics = measured !== undefined && measuredOk
          ? measured.metrics
          : uniformRowMetrics(layout.nodes.length, workingTreeChanged, rowHeight);
      // Measure every row (including the working-tree row and any open inline
      // panel) so the SVG and the graph-aligned labels track the real list.
      (0, react_1.useLayoutEffect)(() => {
          const list = listRef.current;
          if (list === null) {
              measureLog.current = '列表未挂载';
              return undefined;
          }
          /**
           * Re-read every rendered row box. The returned signature lets the settle
           * loop below stop as soon as two consecutive passes agree; an empty
           * signature means the rows were not all in the DOM yet, so the pass is
           * skipped instead of publishing a mix of real and guessed boxes.
           *
           * Rows are read from the DOM in document order rather than from a ref
           * array: an inline ref callback is detached and re-attached on every
           * render, so a pass that runs mid-churn would see nulls for rows that are
           * on screen, publish nothing, and leave the graph on stale geometry.
           */
          const measure = () => {
              const listRect = list.getBoundingClientRect();
              const elements = list.querySelectorAll('[data-commit-hash]');
              if (elements.length !== layout.nodes.length) {
                  measureLog.current = `行数不符 ${elements.length}/${layout.nodes.length}`;
                  return '';
              }
              const rows = [];
              for (const element of elements) {
                  const rect = element.getBoundingClientRect();
                  rows.push({ top: Math.round(rect.top - listRect.top), height: Math.round(rect.height) });
              }
              const workingTreeElement = list.querySelector('[data-worktree-row]');
              const workingTreeRect = workingTreeElement?.getBoundingClientRect();
              const workingTree = workingTreeRect === undefined
                  ? undefined
                  : { top: Math.round(workingTreeRect.top - listRect.top), height: Math.round(workingTreeRect.height) };
              const last = rows[rows.length - 1];
              // Derive the height from the rows only: reading the list's own scroll
              // height would feed the SVG height back into the row layout and keep the
              // graph stretched after a tall inline panel closes.
              const total = Math.max(last === undefined ? 0 : last.top + last.height, workingTree === undefined ? 0 : workingTree.top + workingTree.height);
              const metrics = { workingTree, rows, total };
              const key = `${layout.nodes.length}:${workingTreeChanged ? 1 : 0}`;
              measureLog.current = `已测量 ${rows.length} 行 · 首行 ${rows[0]?.top ?? 0} · 总高 ${total}`;
              setMeasured(current => current !== undefined && current.key === key && sameRowMetrics(current.metrics, metrics)
                  ? current : { key, metrics });
              return rows.map(box => `${box.top}/${box.height}`).join(',');
          };
          measure();
          if (typeof ResizeObserver === 'undefined')
              return undefined;
          const observer = new ResizeObserver(() => { measure(); });
          observer.observe(list);
          // Inline details are siblings of commit rows. Their async content can move
          // later rows without resizing either those rows or the constrained list box,
          // so observe the panels themselves as well as wrapped reference rows.
          for (const element of list.querySelectorAll('[data-commit-hash], [data-inline-details]'))
              observer.observe(element);
          // A diff or source viewer settles several frames after it opens, and fonts
          // or images can reflow a row in frames that carry no observer callback.
          // Re-measure until two consecutive passes agree, with a bounded sweep so a
          // permanently unstable layout still stops.
          let previous = '';
          let frames = 0;
          let frameId = requestAnimationFrame(function settle() {
              frames += 1;
              const signature = measure();
              if (signature.length > 0 && signature === previous)
                  return;
              previous = signature;
              if (frames < 120)
                  frameId = requestAnimationFrame(settle);
          });
          return () => { cancelAnimationFrame(frameId); observer.disconnect(); };
          // The inline panels are dependencies on purpose: opening a file diff or a
          // comparison changes row heights without changing the row count.
      }, [layout, workingTreeChanged, rowHeight, selectedHash, showWorkingTree, display, comparison?.targetHash, workingTreeFile]);
      const loadMore = (0, react_1.useCallback)(() => {
          cancelGraphRead();
          const increment = Math.max(1, Math.min(500, display.historyIncrement));
          const nextMax = Math.min(domain_ts_1.MAX_COMMITS, maxCommits + increment);
          if (nextMax === maxCommits)
              return;
          setMaxCommits(nextMax);
      }, [cancelGraphRead, display.historyIncrement, maxCommits]);
      const onPanelScroll = (event) => {
          if (sheet === 'columns')
              setSheet(undefined);
          if (!display.historyAuto || loading || snapshot?.hasMore !== true || maxCommits >= domain_ts_1.MAX_COMMITS)
              return;
          const target = event.currentTarget;
          if (target.scrollTop + target.clientHeight >= target.scrollHeight - 80)
              loadMore();
      };
      // Load per-repository display settings once the graph path is known.
      (0, react_1.useEffect)(() => {
          if (snapshot === undefined || snapshot.path.length === 0)
              return;
          const saved = (0, settings_ts_1.loadDisplaySettings)(snapshot.path);
          setDisplay(saved);
          setMaxCommits(saved.historyInitial);
          setSettingsRepo(snapshot.path);
      }, [snapshot?.path]);
      // Persist display settings scoped to the stable repository id; never touches
      // the Host query or any Git data.
      (0, react_1.useEffect)(() => {
          if (snapshot === undefined || settingsRepo !== snapshot.path)
              return;
          (0, settings_ts_1.saveDisplaySettings)(snapshot.path, display);
      }, [display, snapshot?.path, settingsRepo]);
      // Restore branch selection once per repository. Only refs present in this
      // snapshot survive; deleted/invisible branches never leave an empty ghost
      // filter behind.
      (0, react_1.useEffect)(() => {
          if (snapshot === undefined || snapshot.path.length === 0)
              return;
          const saved = (0, settings_ts_1.loadBranchPreferences)(snapshot.path);
          const available = new Set(snapshot.branches.map(branch => (0, domain_ts_1.branchRef)(branch)));
          const currentRef = snapshot.branch === null ? [] : [`refs/heads/${snapshot.branch}`];
          const refs = saved.startup === 'all' ? []
              : saved.startup === 'current' ? currentRef.filter(ref => available.has(ref))
                  : saved.selectedRefs.filter(ref => available.has(ref));
          setSelectedRefs(current => current.length === 0 && refs.length === 0 ? current : refs);
          setFocusedBranch(refs.length === 1 && saved.startup !== 'selected' ? refs[0] : undefined);
          setStartup(saved.startup === 'selected' && !refs.length && !saved.branchGlob ? 'all' : saved.startup);
          setBranchGlob(saved.startup === 'selected' ? saved.branchGlob : '');
          setRefFilter(saved.refFilter);
          setSort(saved.sort);
          setIncludeAll(saved.includeAll);
          setFirstParent(saved.firstParent);
          setPresets(saved.presets);
          setPreferencesRepo(snapshot.path);
      }, [snapshot?.path]);
      (0, react_1.useEffect)(() => {
          if (snapshot === undefined || preferencesRepo !== snapshot.path)
              return;
          const available = new Set(snapshot.branches.map(branch => (0, domain_ts_1.branchRef)(branch)));
          setSelectedRefs(current => {
              const pruned = current.filter(ref => available.has(ref));
              return pruned.length === current.length ? current : pruned;
          });
      }, [snapshot?.branches, snapshot?.path, preferencesRepo]);
      (0, react_1.useEffect)(() => {
          if (snapshot === undefined || preferencesRepo !== snapshot.path)
              return;
          if (startup === 'selected' && !selectedRefs.length && !branchGlob.trim()) {
              setStartup('all');
              return;
          }
          (0, settings_ts_1.saveBranchPreferences)(snapshot.path, {
              selectedRefs, startup, refFilter, sort, includeAll, firstParent,
              branchGlob, presets,
          });
      }, [selectedRefs, startup, refFilter, sort, includeAll, firstParent, branchGlob, presets, snapshot?.path, preferencesRepo]);
      // Keep a pending jump until the selected row is present in the returned page.
      (0, react_1.useLayoutEffect)(() => {
          if (selectedHash === undefined)
              return;
          setShowWorkingTree(false);
          setComparison(current => current?.targetHash === selectedHash ? current : undefined);
          setWorkingTreeFile(undefined);
          setNavigationHint(undefined);
          pendingScroll.current = selectedHash;
      }, [selectedHash]);
      (0, react_1.useLayoutEffect)(() => {
          if (selectedHash === undefined || pendingScroll.current !== selectedHash)
              return;
          const row = revealGraphRow(panelRef.current, selectedHash);
          if (row === null)
              return;
          pendingScroll.current = undefined;
          if (pendingRowFocus.current === selectedHash) {
              pendingRowFocus.current = undefined;
              row.focus({ preventScroll: true });
          }
      }, [selectedHash, visibleCommits]);
      const [findBodyMatches, setFindBodyMatches] = (0, react_1.useState)();
      (0, react_1.useEffect)(() => {
          // Reuse the bounded Git search for commit bodies, without replacing the view.
          // The loaded rows still determine what the widget can highlight.
          const text = findText.trim();
          if (!findOpen || findRegex || text === '' || /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/iu.test(text))
              return;
          const controller = new AbortController();
          const timer = setTimeout(() => {
              void read({ ...createRequest(maxCommits, selectedRefs, branchGlob), search: text }, controller.signal).then(result => {
                  if (!controller.signal.aborted && result.ok)
                      setFindBodyMatches({ text, commits: result.value.commits });
              }).catch(() => { });
          }, 150);
          return () => { clearTimeout(timer); controller.abort(); };
      }, [branchGlob, createRequest, findOpen, findRegex, findText, maxCommits, read, readRevision, selectedRefs]);
      const findMatches = (0, react_1.useMemo)(() => {
          if (!findOpen || findText.length === 0 || findPattern === null)
              return [];
          const bodies = new Map(!findRegex && findBodyMatches?.text === findText.trim()
              ? findBodyMatches.commits.map(commit => [commit.hash, commit.body ?? '']) : []);
          return visibleCommits.filter(commit => commitMatchesFind(bodies.has(commit.hash) ? { ...commit, body: bodies.get(commit.hash) ?? '' } : commit, findText, findCase, findPattern));
      }, [findBodyMatches, findOpen, findRegex, findText, findCase, findPattern, visibleCommits]);
      const highlighted = (0, react_1.useMemo)(() => new Set(findMatches.map(commit => commit.hash)), [findMatches]);
      // The Find cursor is independent of the commit whose details are open.
      (0, react_1.useEffect)(() => {
          const count = findMatches.length;
          setFindIndex(current => {
              if (count === 0)
                  return 0;
              if (current >= count)
                  return 0;
              return current;
          });
      }, [findMatches.length]);
      (0, react_1.useEffect)(() => {
          const target = findMatches[findIndex];
          if (protectLocateSelection.current) {
              // The exact locate owns the scroll position. A shrinking result may first
              // leave findIndex out of range; keep the protection through that render
              // so the subsequent clamp does not scroll away to the remaining match.
              if (target === undefined)
                  return;
              protectLocateSelection.current = false;
              return;
          }
          if (target !== undefined)
              revealGraphRow(panelRef.current, target.hash);
      }, [findMatches, findIndex, findNavigation]);
      const findStep = (delta) => {
          const count = findMatches.length;
          if (count === 0)
              return;
          // An explicit step is a new user action and always wins, even when there is
          // only one match and findIndex itself does not change.
          protectLocateSelection.current = false;
          invalidateLocate();
          setFindNavigation(current => current + 1);
          setFindIndex(current => (current + delta + count) % count);
      };
      const updateFindText = (value) => {
          protectLocateSelection.current = false;
          invalidateLocate();
          locationSequence.current += 1;
          setFindText(value);
          setFindIndex(0);
          setFindNavigation(current => current + 1);
      };
      const closeFind = (0, react_1.useCallback)(() => {
          setFindOpen(false);
          findTrigger.current?.focus({ preventScroll: true });
      }, []);
      // Shortcuts belong to this page; never intercept typing in another DSH pane.
      (0, react_1.useEffect)(() => {
          const section = sectionRef.current;
          if (section === null)
              return;
          const onKeyDown = (event) => {
              // Native listeners on the pane run before React's delegated dialog handlers.
              if (event.target instanceof Element && event.target.closest('dialog[open], [data-issue-menu], [data-git-graph-context-menu]'))
                  return;
              // The context menus and tracking dialog own navigation until they close;
              // this guard is the final barrier even when a synthetic key event escapes
              // its own handler.
              if (branchMenu !== undefined || commitMenu !== undefined || tagMenu !== undefined
                  || trackingDialog !== undefined || createDialog !== undefined || tagDialog !== undefined
                  || tagPushDialog !== undefined || renameDialog !== undefined)
                  return;
              if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'f') {
                  event.preventDefault();
                  const diff = event.target instanceof Element ? event.target.closest('.dsh-git-graph-file-viewer')?.querySelector('[data-diff-search]') : null;
                  if (!event.shiftKey && diff) {
                      diff.focus();
                      diff.select();
                  }
                  else if (event.shiftKey) {
                      section.querySelector('[data-settings-trigger]')?.click();
                  }
                  else {
                      setFindOpen(true);
                      findInput.current?.focus();
                  }
                  return;
              }
              const target = event.target;
              const inField = target instanceof HTMLElement
                  && target.closest('input, select, textarea, [contenteditable="true"], [role="separator"], [data-file-viewer], [data-working-tree-file-viewer]') !== null;
              // Escape unwinds one layer at a time: sheet first, then find.
              if (event.key === 'Escape') {
                  if (sheet !== undefined) {
                      event.preventDefault();
                      setSheet(undefined);
                      sheetTrigger.current?.focus();
                      return;
                  }
                  if (findOpen) {
                      event.preventDefault();
                      closeFind();
                      return;
                  }
              }
              // Direction keys inside a historical viewer scroll its content, rather
              // than replacing the selected commit and discarding the open file.
              if (inField)
                  return;
              // An open sheet owns the panel, so graph navigation stays inert under it.
              if (sheet !== undefined)
                  return;
              if (findOpen)
                  return;
              if (event.key.toLowerCase() === 'h') {
                  const head = visibleCommits.find(commit => commit.isHead);
                  if (head !== undefined)
                      setSelectedHash(head.hash);
                  else
                      setNavigationHint(t('graph.headUnavailable'));
                  return;
              }
              if (visibleCommits.length === 0)
                  return;
              const index = visibleCommits.findIndex(commit => commit.hash === selectedHash);
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                  event.preventDefault();
                  const nextIndex = event.key === 'ArrowDown' ? (index + 1) % visibleCommits.length : Math.max(0, index - 1);
                  const next = visibleCommits[nextIndex]?.hash;
                  setSelectedHash(next);
                  if (next !== undefined)
                      panelRef.current?.querySelector(`[data-commit-hash="${next}"]`)?.focus({ preventScroll: true });
              }
          };
          section.addEventListener('keydown', onKeyDown);
          return () => section.removeEventListener('keydown', onKeyDown);
      }, [branchMenu, closeFind, commitMenu, createDialog, findOpen, renameDialog, selectedHash, sheet, t, tagDialog,
          tagMenu, tagPushDialog, trackingDialog, visibleCommits]);
      // A dropdown closes on a click anywhere else. Its own menu and any trigger are
      // exempt, as is a branch context menu: right-clicking a row and then choosing
      // one of its commands must not close the row's list on mousedown first.
      (0, react_1.useEffect)(() => {
          if (sheet === undefined || sheet === 'settings')
              return undefined;
          const onPointerDown = (event) => {
              const target = event.target;
              if (target instanceof Element && target.closest('[data-git-graph-dropdown], [data-git-graph-dropdown-trigger], [data-git-graph-context-menu], [aria-haspopup="dialog"]') !== null)
                  return;
              setSheet(undefined);
          };
          document.addEventListener('mousedown', onPointerDown, true);
          return () => document.removeEventListener('mousedown', onPointerDown, true);
      }, [sheet]);
      // Share the exact column definition with the header, commits and worktree row.
      const columns = (0, presentation_ts_1.visibleColumns)(display);
      const rowMin = columns.reduce((sum, column) => sum + display.columnWidths[column], 12 + (columns.length - 1) * 8);
      const resizeColumn = (column, width) => setDisplay(current => ({ ...current,
          fitDescription: column === 'description' ? false : current.fitDescription,
          columnWidths: { ...current.columnWidths, [column]: (0, settings_ts_1.clampColumnWidth)(column, width) } }));
      const columnStyle = {
          '--gg-date': display.columnWidths.date + 'px',
          '--gg-author': display.columnWidths.author + 'px',
          '--gg-hash': display.columnWidths.hash + 'px',
          '--git-graph-columns': columns.map(column => column === 'description' && display.fitDescription ? `minmax(${display.columnWidths[column]}px, 1fr)` : `${display.columnWidths[column]}px`).join(' '),
          '--git-graph-row-min': `${rowMin}px`,
          '--git-graph-row-height': `${rowHeight}px`,
          '--git-graph-svg-width': `${(0, presentation_ts_1.graphDisplayWidth)(layout.laneCount) + 8}px`,
      };
      const selectedCommit = visibleCommits.find(commit => commit.hash === selectedHash);
      const selectedStash = selectedCommit !== undefined && (selectedCommit.refs.some(ref => ref.kind === 'stash')
          || graphMetadata?.stashes.some(stash => stash.hash === selectedCommit.hash) === true
          || locatedRows.some(row => row.hash === selectedCommit.hash && row.refs.some(ref => ref.kind === 'stash')));
      const tabbableHash = selectedCommit?.hash ?? visibleCommits[0]?.hash;
      const visibleHashes = new Set(visibleCommits.map(commit => commit.hash));
      const loadedHashes = new Set(allCommits.map(commit => commit.hash));
      const parentState = (hash) => visibleHashes.has(hash) ? 'visible' : loadedHashes.has(hash) ? 'hidden' : 'unloaded';
      const childrenByParent = (0, react_1.useMemo)(() => {
          const map = new Map();
          for (const commit of allCommits) {
              for (const parent of commit.parents) {
                  const children = map.get(parent);
                  if (children === undefined)
                      map.set(parent, [commit.hash]);
                  else
                      children.push(commit.hash);
              }
          }
          return map;
      }, [allCommits]);
      const selectedChildren = selectedHash === undefined ? [] : childrenByParent.get(selectedHash) ?? [];
      (0, react_1.useEffect)(() => () => {
          locateController.current?.abort();
          detailController.current?.abort();
      }, []);
      (0, react_1.useEffect)(() => { inspectionCache.current.clear(); }, [snapshot?.path, snapshot?.head, readRevision]);
      (0, react_1.useEffect)(() => {
          // A located row carries ancestry relative to the HEAD at inspection time.
          locationSequence.current += 1;
          locateController.current?.abort();
          locatedHash.current = undefined;
          setLocatedRows([]);
      }, [snapshot?.path, snapshot?.head]);
      (0, react_1.useEffect)(() => {
          detailController.current?.abort();
          detailSequence.current += 1;
      }, [snapshot?.path, readRevision]);
      const expansion = showWorkingTree ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(WorkingTreeChangesPanel, { changes: workingTreeChanges, error: workingTreeError, onRetry: refresh, commits: visibleCommits, headHash: snapshot?.head, onCompareBase: hash => { setShowWorkingTree(false); compareWithWorkingTree(hash); }, onClose: () => setShowWorkingTree(false), onOpenFile: path => setWorkingTreeFile(path) }), workingTreeFile !== undefined && (0, jsx_runtime_1.jsx)(WorkingTreeFileViewer, { baseHash: snapshot?.head ?? undefined, path: workingTreeFile, readWorkingTreeFile: readWorkingTreeFile, onClose: () => setWorkingTreeFile(undefined) }, `${workingTreeFile}:${readRevision}:${externalRevision}`)] }) : selectedCommit === undefined || snapshot === undefined ? null : (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [selectedStash ? (0, jsx_runtime_1.jsx)(StashDetailsPanel, { hash: selectedCommit.hash, metadata: metadata, readCommit: readCommit, compare: compare, readFileDiff: readFileDiff, readFile: readFile, readRevision: readRevision, onClose: () => {
                      autoSelected.current = false;
                      selectCommit(selectedCommit.hash);
                      revealGraphRow(panelRef.current, selectedCommit.hash)?.focus({ preventScroll: true });
                  } }, selectedCommit.hash) : (0, jsx_runtime_1.jsx)(CommitDetails, { repository: snapshot.path, currentBranch: snapshot.branch, remotes: snapshot.remotes, display: display, readRevision: readRevision, avatar: display.onlineAvatarsEnabled ? authorAvatars.images.get((0, avatars_ts_1.avatarEmail)(selectedCommit.email)) : undefined, commit: selectedCommit, readCommit: readCommit, compareActive: comparison?.targetHash === selectedCommit.hash, onCompare: () => comparison?.targetHash === selectedCommit.hash ? closeComparison() : setComparison({ targetHash: selectedCommit.hash, returnHash: selectedCommit.hash }), onParentJump: jumpToParent, parentState: parentState, onChildJump: jumpToParent, children: selectedChildren, childState: parentState, readFile: readFile, readFileDiff: readFileDiff, onCollapse: () => {
                      autoSelected.current = false;
                      selectCommit(selectedCommit.hash);
                      revealGraphRow(panelRef.current, selectedCommit.hash)?.focus({ preventScroll: true });
                  } }, selectedCommit.hash), comparison?.targetHash === selectedCommit.hash && (0, jsx_runtime_1.jsx)(ComparePanel, { readRevision: readRevision, repository: snapshot.path, targetHash: selectedCommit.hash, initialBaseHash: comparison.baseHash, commits: snapshot.commits, compare: compare, readFileDiff: readFileDiff, readFile: readFile, onClose: closeComparison }, `${comparison.baseHash ?? 'auto'}:${selectedCommit.hash}:${readRevision}`), worktreeCompareBase === selectedCommit.hash && (0, jsx_runtime_1.jsx)(WorktreeComparisonPanel, { baseHash: selectedCommit.hash, compare: compare, readWorkingTreeFile: readWorkingTreeFile, readRevision: readRevision, onClose: () => { setWorktreeCompareBase(undefined); setWorktreeCompareFile(undefined); } }, `${selectedCommit.hash}:${readRevision}`)] });
      const standaloneFileViews = (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [fileSourceView !== undefined && (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.inlineDetails, children: [(0, jsx_runtime_1.jsx)(FileSource, { hash: fileSourceView.hash, path: fileSourceView.path, readFile: readFile }, `${fileSourceView.hash}:${fileSourceView.path}`), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: () => setFileSourceView(undefined), children: t('common.close') })] }), worktreeCurrent !== undefined && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.inlineDetails, children: (0, jsx_runtime_1.jsx)(WorktreeSource, { path: worktreeCurrent, readFile: readFile, onClose: () => setWorktreeCurrent(undefined) }, worktreeCurrent) }), worktreeCompareFile !== undefined && worktreeCompareBase !== undefined && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.inlineDetails, children: (0, jsx_runtime_1.jsx)(WorktreeCompareFileViewer, { baseHash: worktreeCompareBase, change: worktreeCompareFile, readWorkingTreeFile: readWorkingTreeFile, onClose: () => setWorktreeCompareFile(undefined) }, `${worktreeCompareBase}:${worktreeCompareFile.newPath}`) })] });
      const branches = snapshot?.branches;
      const selectedRepository = listedRepositories(repositories).find(entry => entry.id === repository && !(0, repository_preferences_ts_1.isRepositoryHidden)(entry, ignored));
      const repositoryLabel = unselected ? t('repository.none')
          : (selectedRepository !== undefined ? repositoryTriggerLabel(selectedRepository)
              : repository === null ? repositoryName(repositories?.main ?? '')
                  : repository.startsWith('sub:') ? repositoryName(repository.slice(4)) : repository.slice(3))
              || t('repository.none');
      const repositoryTooltip = selectedRepository !== undefined
          ? repositoryTitle(selectedRepository) : snapshot?.path ?? repositoryLabel;
      const menuRepositories = repositories !== undefined && Array.isArray(repositories.repositories)
          ? repositories : { workspace: '', main: null, repositories: [] };
      const writePending = remoteControls.pending || checkoutPending !== undefined || trackingPending || createPending || tagPending || tagPushPending || renamePending;
      const autoBusy = (0, react_1.useRef)(false);
      autoBusy.current = !!panel || writePending || loading || sheet === 'settings';
      const watchPath = snapshot && snapshot.state !== 'not-git' && !unselected ? snapshot.path : undefined;
      (0, react_1.useEffect)(() => {
          if (!watchPath || !watchRepository)
              return;
          const controller = new AbortController();
          const { signal } = controller;
          let timer;
          let revision;
          async function poll() {
              if (signal.aborted || !watchRepository)
                  return;
              if (document.hidden || autoBusy.current) {
                  timer = setTimeout(poll, 1500);
                  return;
              }
              try {
                  const result = await watchRepository(signal);
                  if (signal.aborted)
                      return;
                  if (!result.ok)
                      throw new Error(result.error.message);
                  if (revision !== undefined && revision !== result.value && !autoBusy.current)
                      setExternalRevision(n => n + 1);
                  if (!autoBusy.current)
                      revision = result.value;
                  timer = setTimeout(poll, 1500);
              }
              catch {
                  if (signal.aborted)
                      return;
                  timer = setTimeout(() => {
                      if (!autoBusy.current && !document.hidden)
                          setExternalRevision(n => n + 1);
                      void poll();
                  }, 30000);
              }
          }
          void poll();
          return () => { controller.abort(); clearTimeout(timer); };
      }, [watchPath, watchRepository]);
      // A later Git operation supersedes the previous result, including its recorded HEAD.
      (0, react_1.useEffect)(() => {
          if (!writePending)
              return;
          setCheckoutError(undefined);
          setCheckoutNotice(undefined);
          setCreateNotice(undefined);
          setRenameNotice(undefined);
          setTagNotice(undefined);
          setTagPushNotice(undefined);
      }, [writePending]);
      const remoteBranchTarget = () => {
          if (!snapshot || !branchMenu || branchMenu.branch.kind !== 'remote')
              return;
          const full = resolveBranch(branchMenu.branch)?.name;
          if (!full)
              return;
          const name = [...snapshot.remotes].sort((a, b) => b.length - a.length).find(remote => full.startsWith(remote + '/'));
          if (!name)
              return;
          const branch = full.slice(name.length + 1);
          if (branch !== 'HEAD' && (0, domain_ts_1.localBranchRefFromName)(branch))
              return { name, branch };
      };
      const sourceBranch = remoteBranchTarget();
      const matchingLocal = sourceBranch && snapshot?.branches.find(item => item.kind === 'local' && item.name === sourceBranch.branch);
      const fetchCandidate = sourceBranch && matchingLocal && !matchingLocal.isCurrent && matchingLocal.name !== snapshot?.branch
          && remoteControls.settings?.showFetchIntoLocalBranch ? { ...sourceBranch, expectedLocalHash: matchingLocal.hash } : undefined;
      const selectedBranch = branchMenu && resolveBranch(branchMenu.branch);
      const mergeBranch = selectedBranch && remoteControls.settings?.merge[selectedBranch.kind]
          && !(selectedBranch.kind === 'local' && selectedBranch.name === snapshot?.branch) ? selectedBranch : undefined;
      const activeMerge = remoteControls.settings?.activeMerge;
      const replay = remoteControls.settings?.activeReplay;
      const stashActions = ['applyStash', 'branchFromStash', 'popStash', 'dropStash', 'copyName', 'copyHash'];
      const visibleStashActions = stashActions.filter(action => remoteControls.settings?.stash[action]);
      const openStashMenu = (event) => {
          if (!('clientX' in event) && event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10'))
              return;
          if (!(event.target instanceof Element))
              return;
          // Other ref badges and inline controls keep their own menus.
          const source = event.target.closest('button, a, input, select, textarea, [data-commit-node], [data-commit-hash]');
          if (!source)
              return;
          const save = source.hasAttribute('data-worktree-row');
          const hash = source.dataset.stashRef ?? source.dataset.commitHash ?? source.dataset.commitNode;
          const ref = source.dataset.stashSelector ?? (hash && snapshot?.commits.find(commit => commit.hash === hash)
              ?.refs.find(ref => ref.kind === 'stash' && ref.name.startsWith('refs/'))?.name);
          const selector = ref?.startsWith('refs/stash@{') ? ref : graphMetadata?.stashes.find(item => item.hash === hash)?.selector;
          if (!save && !(selector && hash))
              return;
          const flags = remoteControls.settings?.stash;
          if (!flags)
              return;
          event.preventDefault();
          event.stopPropagation();
          if (writePending || (save ? !flags.save : visibleStashActions.length === 0))
              return;
          const box = source.getBoundingClientRect();
          const point = 'clientX' in event && (event.clientX || event.clientY)
              ? { x: event.clientX, y: event.clientY } : { x: box.left, y: box.bottom };
          setSheet(undefined);
          setCommitMenu(undefined);
          setTagMenu(undefined);
          setBranchMenu(undefined);
          setFileMenu(undefined);
          setStashMenu({ source, point, fallback: sectionRef.current, ...(hash && selector ? { stash: { selector, hash } } : {}) });
      };
      const openReplay = (action) => {
          if (!snapshot?.head || !commitMenu)
              return;
          const commit = commitMenu.commit;
          const parents = commit.parents.map(hash => {
              const parent = snapshot.commits.find(item => item.hash === hash);
              return shortHash(hash) + (parent ? ': ' + parent.subject : '');
          });
          setMergeDialog({ action, parents, target: { currentBranch: snapshot.branch, expectedHead: snapshot.head, commitHash: commit.hash } });
      };
      const openMerge = (source, sourceHash) => {
          if (!snapshot?.head)
              return;
          setSheet(undefined);
          setMergeDialog({ action: 'merge', target: { source, sourceHash, expectedHead: snapshot.head, currentBranch: snapshot.branch } });
      };
      const pullCandidate = sourceBranch && snapshot?.head && remoteControls.settings?.showPullBranch
          ? { ...sourceBranch, currentBranch: snapshot.branch, expectedHead: snapshot.head } : undefined;
      const branchLabel = snapshot?.branch ?? (snapshot?.head ? t('commit.detachedAt', { hash: shortHash(snapshot.head) }) : t('branch.detached'));
      const statusLabel = unselected ? t('repository.none')
          : snapshot === undefined ? t('status.loadingWorkspace')
              : snapshot.state === 'not-git' ? t('status.notGit')
                  : snapshot.workingTree.changed ? t('status.dirty') : t('status.clean');
      const changeDisplaySettings = (next) => {
          const initialChanged = next.historyInitial !== display.historyInitial;
          const reflogChanged = next.historyReflog !== display.historyReflog;
          setDisplay(next);
          if (initialChanged || reflogChanged) {
              cancelGraphRead();
              setMaxCommits(initialChanged ? next.historyInitial : Math.max(1, Math.min(domain_ts_1.MAX_COMMITS, maxCommits)));
          }
      };
      const tagNoticeFailedPushes = tagNotice?.push?.remotes.filter(remote => !remote.ok) ?? [];
      // Metadata can arrive after the dialog opened; keep its repository-bound
      // defaults and remotes current without remounting and losing typed values.
      const tagDialogView = tagDialog === undefined ? undefined : {
          ...tagDialog,
          ...(graphMetadata === undefined ? {} : { config: graphMetadata.config }),
          ...(snapshot === undefined ? {} : { remotes: snapshot.remotes }),
      };
      return ((0, jsx_runtime_1.jsxs)(Workspace_tsx_1.Actions.Provider, { value: workspaceRpc && snapshot && snapshot.state !== 'not-git' ? {
              t, snapshot, settings: remoteControls.settings, open: setPanel, refresh, busy: writePending,
              jump: hash => { setPanel(undefined); locateExactHash(hash); },
              run: async (q, signal = new AbortController().signal) => {
                  const result = await workspaceRpc(q, signal);
                  if (!result.ok)
                      throw Error(result.error.message);
                  return result.value;
              }
          } : undefined, children: [panel && workspaceRpc && snapshot && snapshot.state !== 'not-git' && (0, jsx_runtime_1.jsx)(Workspace_tsx_1.WorkspaceDialog, { panel: panel, close: () => setPanel(undefined) }, panel.action), (0, jsx_runtime_1.jsx)(IssueLink_tsx_1.IssueContext.Provider, { value: issueContext, children: (0, jsx_runtime_1.jsx)(BranchMenuContext.Provider, { value: openBranchMenu, children: (0, jsx_runtime_1.jsx)(BranchCheckoutContext.Provider, { value: checkoutActions, children: (0, jsx_runtime_1.jsx)(TrackingCheckoutContext.Provider, { value: trackingActions, children: (0, jsx_runtime_1.jsxs)(FileMenuContext.Provider, { value: openFileMenu, children: [(0, jsx_runtime_1.jsx)(TagOpenContext.Provider, { value: openTagDetail, children: (0, jsx_runtime_1.jsx)(TagMenuContext.Provider, { value: openTagMenu, children: (0, jsx_runtime_1.jsx)(StashOpenContext.Provider, { value: openStashByHash, children: (0, jsx_runtime_1.jsxs)("section", { ref: sectionRef, tabIndex: 0, "aria-label": t('view.title'), "aria-busy": loading || writePending, style: columnStyle, className: styles_ts_1.css.card, "data-git-graph": true, "data-graph-style": display.graphStyle, "data-avatar-loading": authorAvatars.loading, "data-checkout-pending": checkoutPending ?? (trackingPending ? 'tracking' : createPending ? 'create-branch' : tagPending ? 'add-tag' : tagPushPending ? 'push-tag' : renamePending ? 'rename-branch' : undefined), "data-add-tag-pending": tagPending, "data-tag-push-pending": tagPushPending, "data-rename-branch-pending": renamePending, "data-open-app-capability": externalOpen, onContextMenuCapture: openStashMenu, onKeyDownCapture: openStashMenu, onContextMenu: event => {
                                                          if (!(event.target instanceof Element) || event.target.closest('[data-git-graph-context-menu]') === null)
                                                              return;
                                                          event.preventDefault();
                                                          event.stopPropagation();
                                                      }, children: [(0, jsx_runtime_1.jsxs)("header", { className: styles_ts_1.css.header, "data-preview": sheet === 'settings' || undefined, children: [(0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.headerMain, children: [(0, jsx_runtime_1.jsxs)("button", { type: "button", ref: repositoryTrigger, className: `${styles_ts_1.css.branchButton} ${styles_ts_1.css.repositoryButton}`, "data-git-graph-dropdown-trigger": true, "data-repository-trigger": true, onClick: event => { sheetTrigger.current = event.currentTarget; setSheet(current => current === 'repository' ? undefined : 'repository'); }, "aria-expanded": sheet === 'repository', "aria-haspopup": "dialog", "aria-label": unselected ? t('repository.switch') : t('repository.current', { name: repositoryLabel }), title: repositoryTooltip, children: [(0, jsx_runtime_1.jsx)(BranchGlyph, {}), (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.branchName, children: repositoryLabel }), (0, jsx_runtime_1.jsx)(ChevronGlyph, {})] }), snapshot !== undefined && snapshot.state !== 'not-git' && ((0, jsx_runtime_1.jsxs)("button", { type: "button", ref: branchTrigger, className: styles_ts_1.css.branchButton, "data-detached": snapshot.branch === null, "data-git-graph-dropdown-trigger": true, "data-git-graph-branch-trigger": true, onClick: event => { sheetTrigger.current = event.currentTarget; setSheet(sheet === 'branch' ? undefined : 'branch'); }, "aria-expanded": sheet === 'branch', "aria-haspopup": "dialog", title: t('branch.title'), "aria-label": `${t('branch.aria')}: ${branchLabel}`, children: [(0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.branchName, children: branchLabel }), (0, jsx_runtime_1.jsx)(ChevronGlyph, {})] })), snapshot !== undefined && ((0, jsx_runtime_1.jsx)("span", { className: snapshot.workingTree.changed ? styles_ts_1.css.dirty : styles_ts_1.css.clean, title: statusLabel, role: "img", "aria-label": statusLabel }))] }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.toolbarActions, role: "toolbar", "aria-label": t('toolbar.aria'), children: [(0, jsx_runtime_1.jsx)(Workspace_tsx_1.Sync, { revision: readRevision + externalRevision }), (0, jsx_runtime_1.jsx)(Workspace_tsx_1.Manage, {}), remoteOperation && snapshot !== undefined && snapshot.state !== 'not-git' && (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.iconButton, "data-fetch-all": true, title: t(remoteControls.settings?.fetchAndPrune ? 'remote.fetchAllPrune' : 'remote.fetchAll'), disabled: writePending, onClick: () => void remoteControls.run('fetchAll'), children: (0, jsx_runtime_1.jsx)(RemoteSettings_tsx_1.FetchIcon, {}) }), (0, jsx_runtime_1.jsx)("button", { ref: findTrigger, type: "button", className: styles_ts_1.css.iconButton, onClick: () => { if (findOpen)
                                                                                  closeFind();
                                                                              else
                                                                                  setFindOpen(true); }, "aria-expanded": findOpen, title: t('toolbar.find'), "aria-label": t('toolbar.find'), children: (0, jsx_runtime_1.jsx)(SearchGlyph, {}) }), (0, jsx_runtime_1.jsxs)("button", { type: "button", className: styles_ts_1.css.filterButton, "data-git-graph-dropdown-trigger": true, onClick: event => { sheetTrigger.current = event.currentTarget; setSheet(current => current === 'filter' ? undefined : 'filter'); }, "aria-expanded": sheet === 'filter', "aria-haspopup": "dialog", title: t('filter.title'), children: [(0, jsx_runtime_1.jsx)(FunnelGlyph, {}), (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.filterLabel, children: t('toolbar.filter') }), activeFilterCount > 0 && (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.filterBadge, children: activeFilterCount })] }), (0, jsx_runtime_1.jsxs)("button", { type: "button", className: styles_ts_1.css.iconButton, "data-git-graph-dropdown-trigger": true, "data-settings-trigger": true, onClick: event => { sheetTrigger.current = event.currentTarget; setSheet(current => current === 'settings' ? undefined : 'settings'); }, "aria-pressed": sheet === 'settings', "aria-expanded": sheet === 'settings', "aria-haspopup": "dialog", title: t('toolbar.settings'), "aria-label": t('toolbar.settings'), children: [(0, jsx_runtime_1.jsx)(SlidersGlyph, {}), sheet === 'settings' && (0, jsx_runtime_1.jsx)("span", { children: t('toolbar.settings') })] }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.iconButton, "data-loading": loading, onClick: refreshAll, disabled: loading, title: t('toolbar.refresh'), "aria-label": t('toolbar.refresh'), children: (0, jsx_runtime_1.jsx)(RefreshGlyph, {}) })] }), sheet === 'repository' && ((0, jsx_runtime_1.jsx)(RepositoryMenu, { repositories: menuRepositories, current: unselected ? undefined : repository, ignored: ignored, scanDepth: scanDepth, scanning: scanning, addError: addError, addPending: addPending, onDepth: onDepth, onScan: onScan, onClearAddError: onClearAddError, onSelect: next => { setSheet(undefined); onRepository(next); }, onRemove: onRemoveRepository, onRestoreMain: () => { setSheet(undefined); onRestoreMain(); }, onAdd: async (path) => {
                                                                          const added = await onAddRepository(path);
                                                                          if (added)
                                                                              setSheet(undefined);
                                                                          return added;
                                                                      } })), sheet === 'branch' && branches !== undefined && ((0, jsx_runtime_1.jsx)(BranchMenu, { branches: branches, focused: focusedBranch, selectedRefs: selectedRefs, presets: presets, fallback: () => branchTrigger.current, onSelect: selectBranch, onToggle: toggleBranchFilter, onShowAll: clearBranchFocus, onApplyPreset: applyPreset })), sheet === 'filter' && ((0, jsx_runtime_1.jsx)(FilterMenu, { selectedRefs: selectedRefs, presets: presets, onApplyPreset: applyPreset, refFilter: refFilter, startup: startup, includeAll: includeAll, firstParent: firstParent, branchGlob: branchGlob, onRefFilter: value => { invalidateLocate(); setRefFilter(value); }, onStartup: value => {
                                                                          if (value === 'selected') {
                                                                              // A named selection needs actual refs. Reuse the branch picker.
                                                                              sheetTrigger.current = branchTrigger.current ?? undefined;
                                                                              setSheet('branch');
                                                                              return;
                                                                          }
                                                                          cancelGraphRead();
                                                                          setStartup(value);
                                                                          if (value === 'all') {
                                                                              setSelectedRefs([]);
                                                                              setFocusedBranch(undefined);
                                                                              setBranchGlob('');
                                                                          }
                                                                          else if (value === 'current') {
                                                                              const ref = snapshot?.branch === null || snapshot === undefined ? [] : [`refs/heads/${snapshot.branch}`];
                                                                              setSelectedRefs(ref.filter(item => branches?.some(branch => (0, domain_ts_1.branchRef)(branch) === item) === true));
                                                                              setFocusedBranch(undefined);
                                                                              setBranchGlob('');
                                                                          }
                                                                          setMaxCommits(display.historyInitial);
                                                                      }, onIncludeAll: value => { cancelGraphRead(); setIncludeAll(value); setMaxCommits(display.historyInitial); }, onFirstParent: value => { cancelGraphRead(); setFirstParent(value); setMaxCommits(display.historyInitial); }, onBranchGlob: value => { cancelGraphRead(); setBranchGlob(value); setStartup(value.trim().length === 0 ? 'all' : 'selected'); setSelectedRefs([]); setFocusedBranch(undefined); setMaxCommits(display.historyInitial); }, onSavePreset: savePreset, onReset: () => { cancelGraphRead(); setRefFilter('all'); setStartup('all'); setSelectedRefs([]); setFocusedBranch(undefined); setIncludeAll(true); setFirstParent(false); setBranchGlob(''); setMaxCommits(display.historyInitial); }, onClose: () => setSheet(undefined) }))] }), focusedBranch !== undefined && ((0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.hint, role: "status", children: [(0, jsx_runtime_1.jsx)("span", { children: t('branch.focusActive', { name: focusedBranch.replace(/^refs\/(heads|remotes)\//u, '') }) }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.linkButton, onClick: clearBranchFocus, children: t('branch.showAll') })] })), focusedBranch === undefined && selectedRefs.length > 0 && ((0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.hint, role: "status", "data-branch-filter-active": selectedRefs.length, children: [(0, jsx_runtime_1.jsx)("span", { children: t('branch.filterActive', { count: selectedRefs.length }) }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.linkButton, onClick: clearBranchFocus, children: t('branch.showAll') })] })), branchGlob.trim().length > 0 && snapshot?.state === 'ready' && snapshot.commits.length === 0 && ((0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.hint, role: "status", children: t('filter.presetNoMatch', { name: branchGlob }) })), findOpen && ((0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.findStrip, children: [(0, jsx_runtime_1.jsx)("input", { ref: findInput, className: styles_ts_1.css.findStripInput, type: "search", value: findText, onChange: event => updateFindText(event.target.value), onKeyDown: event => {
                                                                          if (event.key !== 'Enter' || event.nativeEvent.isComposing)
                                                                              return;
                                                                          event.preventDefault();
                                                                          if (!findRegex && /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/iu.test(findText.trim()))
                                                                              locateExactHash(findText);
                                                                          else
                                                                              findStep(event.shiftKey ? -1 : 1);
                                                                      }, placeholder: t('find.placeholder'), autoFocus: true, "aria-label": t('find.aria') }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.iconButton, "aria-pressed": findCase, title: t('find.case'), "aria-label": t('find.case'), onClick: () => { protectLocateSelection.current = false; invalidateLocate(); setFindCase(current => !current); setFindIndex(0); setFindNavigation(current => current + 1); }, children: "Aa" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.iconButton, "aria-pressed": findRegex, title: t('find.regex'), "aria-label": t('find.regex'), onClick: () => { protectLocateSelection.current = false; invalidateLocate(); setFindRegex(current => !current); setFindIndex(0); setFindNavigation(current => current + 1); }, children: ".*" }), (0, jsx_runtime_1.jsx)(FindBar, { count: findMatches.length, index: findMatches.length === 0 ? 0 : findIndex, onPrev: () => findStep(-1), onNext: () => findStep(1), onClear: () => { updateFindText(''); findInput.current?.focus(); } })] })), findOpen && findError !== undefined && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.error, role: "alert", children: findError }), findOpen && findError === undefined && snapshot?.hasMore === true && ((0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.hint, role: "status", "data-find-loaded-only": true, children: t('find.loadedOnly', { count: snapshot.commits.length }) })), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.body, "data-fit-description": display.fitDescription || undefined, "data-settings-preview": sheet === 'settings' || undefined, children: [listingError !== undefined && (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.error, role: "status", children: [t('repository.error', { message: listingError }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: refreshRepositories, children: t('common.retry') })] }), error !== undefined && !(remoteControls.pullResult && pullRefreshFailed) && (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.error, role: "alert", children: [t('error.graph', { message: error }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: () => void refresh(), disabled: loading, children: t('common.retry') })] }), externalOpenError !== undefined && (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.error, role: "alert", "data-external-open-error": true, children: [externalOpenError, (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.secondaryButton, onClick: () => setExternalOpenError(undefined), children: t('common.close') })] }), mergeDialog && remoteControls.settings && (0, jsx_runtime_1.jsx)(RemoteSettings_tsx_1.RemoteDialog, { form: mergeDialog, settings: remoteControls.settings, t: t, close: () => setMergeDialog(undefined), submit: async (action) => {
                                                                          if (await remoteControls.run(action) && action.action === 'cherryPick' && action.noCommit) {
                                                                              invalidateLocate();
                                                                              setSelectedHash(undefined);
                                                                              setWorkingTreeFile(undefined);
                                                                              setComparison(undefined);
                                                                              setShowWorkingTree(true);
                                                                          }
                                                                      } }), pullTarget && remoteControls.settings && (0, jsx_runtime_1.jsx)(RemoteSettings_tsx_1.RemoteDialog, { form: { action: 'pullBranch', target: pullTarget.target }, settings: remoteControls.settings, t: t, close: () => setPullTarget(undefined), submit: remoteControls.run }), pushTarget && remoteControls.settings && (0, jsx_runtime_1.jsx)(RemoteSettings_tsx_1.RemoteDialog, { form: { action: 'pushBranch', branch: pushTarget.branch.name, hash: pushTarget.branch.hash }, settings: remoteControls.settings, t: t, close: () => setPushTarget(undefined), submit: remoteControls.run }), fetchTarget && remoteControls.settings && (0, jsx_runtime_1.jsx)(RemoteSettings_tsx_1.RemoteDialog, { form: { action: 'fetchBranch', target: fetchTarget.target }, settings: remoteControls.settings, t: t, close: () => setFetchTarget(undefined), submit: remoteControls.run }), !remoteControls.dismissed && (remoteControls.pending || remoteControls.error) && (0, jsx_runtime_1.jsx)(RemoteSettings_tsx_1.RemoteFeedback, { controls: remoteControls, t: t }), checkoutError !== undefined && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.error, role: "alert", "data-checkout-feedback": "failed", children: t(detaching ? 'commit.checkoutFailed' : 'branch.checkoutFailed', { message: checkoutError }) }), checkoutReadFailed && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.error, role: "alert", "data-checkout-feedback": "read-failed", children: t('branch.checkoutReadFailed') }), createReadFailed && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.error, role: "alert", "data-create-branch-feedback": "read-failed", children: t('createBranch.readFailed') }), tagReadFailed && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.error, role: "alert", "data-add-tag-feedback": "read-failed", children: t('addTag.readFailed') }), tagNotice !== undefined && tagNoticeFailedPushes.length > 0 && (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.error, role: "alert", "data-add-tag-feedback": "push-failed", "data-add-tag-push-failed": true, "data-add-tag-local-created": "true", "data-add-tag-result": tagNotice.name, "data-tag-feedback": "push-failed", "data-tag-name": tagNotice.name, children: [t('addTag.pushFailedLocal', { name: tagNotice.name }), tagNoticeFailedPushes.map(remote => (0, jsx_runtime_1.jsx)("span", { "data-add-tag-push-failure": remote.remote, children: t('tag.pushRemoteFailed', { remote: remote.remote, message: remote.reason ?? t('common.unknown') }) }, remote.remote))] }), tagNotice !== undefined && tagNoticeFailedPushes.length === 0 && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.hint, role: "status", "data-add-tag-feedback": "success", "data-add-tag-result": tagNotice.name, "data-add-tag-target": tagNotice.targetHash, "data-add-tag-annotated": tagNotice.annotated, "data-tag-feedback": "success", "data-tag-name": tagNotice.name, ...(tagNotice.push === undefined ? {} : { 'data-tag-push-feedback': 'success' }), children: tagNotice.push === undefined ? t('addTag.success', {
                                                                          name: tagNotice.name,
                                                                          target: shortHash(tagNotice.targetHash),
                                                                          type: tagNotice.annotated ? t('addTag.annotated') : t('addTag.lightweight'),
                                                                      }) : t('addTag.successPushed', {
                                                                          name: tagNotice.name,
                                                                          target: shortHash(tagNotice.targetHash),
                                                                          remotes: tagNotice.push.remotes.map(remote => remote.remote).join(', '),
                                                                      }) }), tagPushNotice !== undefined && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.hint, role: "status", "data-tag-push-feedback": "success", "data-tag-push-feedback-name": tagPushNotice.name, children: t('tag.pushSuccess', {
                                                                          name: tagPushNotice.name,
                                                                          remotes: tagPushNotice.remotes.map(remote => remote.remote).join(', '),
                                                                      }) }), renameReadFailed && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.error, role: "alert", "data-rename-branch-feedback": "read-failed", children: t('renameBranch.readFailed') }), renameNotice !== undefined && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.hint, role: "status", "data-rename-branch-feedback": "success", "data-rename-branch-result": renameNotice.branch, "data-rename-branch-ref": renameNotice.ref, "data-rename-branch-tip": renameNotice.tip, "data-rename-branch-head": renameNotice.head ?? undefined, children: t('renameBranch.success', {
                                                                          branch: renameNotice.branch,
                                                                          tip: shortHash(renameNotice.tip),
                                                                          head: renameNotice.head === null ? t('common.unknown') : shortHash(renameNotice.head),
                                                                      }) }), createNotice !== undefined && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.hint, role: "status", "data-create-branch-feedback": "success", "data-create-branch-result": createNotice.branch, "data-create-branch-tip": createNotice.tip, "data-create-branch-head": createNotice.head ?? undefined, "data-create-branch-checked-out": createNotice.checkedOut, children: createNotice.checkedOut
                                                                          ? t('createBranch.successCheckedOut', {
                                                                              branch: createNotice.branch,
                                                                              head: createNotice.head === null ? t('common.unknown') : shortHash(createNotice.head),
                                                                          })
                                                                          : t('createBranch.success', {
                                                                              branch: createNotice.branch,
                                                                              tip: shortHash(createNotice.tip),
                                                                              head: createNotice.head === null ? t('common.unknown') : shortHash(createNotice.head),
                                                                          }) }), checkoutPending !== undefined && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.hint, role: "status", "data-checkout-feedback": "pending", children: t('branch.checkoutPending', { name: checkoutPending }) }), checkoutNotice !== undefined && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.hint, role: "status", "data-checkout-feedback": "success", "data-checkout-ref": checkoutNotice.branch, ...(checkoutNotice.upstream === undefined ? {} : { 'data-tracking-feedback': 'success' }), children: checkoutNotice.upstream !== undefined
                                                                          ? t(checkoutNotice.created ? 'tracking.success' : 'tracking.successExisting', {
                                                                              branch: checkoutNotice.branch,
                                                                              head: shortHash(checkoutNotice.head),
                                                                              upstream: checkoutNotice.upstream ?? t('tracking.noUpstream'),
                                                                          })
                                                                          : checkoutNotice.alreadyCurrent ? t('branch.checkoutAlready', { branch: checkoutNotice.branch })
                                                                              : t('branch.checkoutSuccess', { branch: checkoutNotice.branch, head: shortHash(checkoutNotice.head) }) }), replay && (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.hint, role: "status", "data-active-replay": replay.kind, children: [t(`remote.active.${replay.kind}`), " \u00B7 ", shortHash(replay.commitHash), ['continue', 'skip', 'abort'].filter(step => step !== 'continue' || !replay.conflicts).map(step => (0, jsx_runtime_1.jsx)("button", { type: "button", disabled: writePending, onClick: () => setMergeDialog({ action: 'recoverReplay', active: replay, step }), children: t(`remote.step.${step}`) }, step))] }), activeMerge && (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.hint, role: "status", "data-active-merge": true, children: [t(activeMerge.conflicts ? 'remote.mergeConflicts' : 'remote.mergeReady'), !activeMerge.conflicts && (0, jsx_runtime_1.jsx)("button", { type: "button", disabled: writePending, onClick: () => setMergeDialog({ action: 'continueMerge', active: activeMerge }), children: t('remote.submit.continueMerge') }), (0, jsx_runtime_1.jsx)("button", { type: "button", disabled: writePending, onClick: () => setMergeDialog({ action: 'abortMerge', active: activeMerge }), children: t('remote.submit.abortMerge') })] }), remoteControls.mergeResult && !activeMerge && (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.hint, role: "status", "data-merge-result": true, children: [t(`remote.mergeResult.${remoteControls.mergeResult}`), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.linkButton, onClick: remoteControls.clearMergeResult, children: t('common.close') })] }), remoteControls.pullResult && (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.hint, "data-pull-result": true, role: "status", children: [pullRefreshFailed ? t('remote.pullRefreshFailed') : remoteControls.pullResult.before === remoteControls.pullResult.after ? t('remote.pullCurrent')
                                                                              : t('remote.pullAdvanced', { before: shortHash(remoteControls.pullResult.before), after: shortHash(remoteControls.pullResult.after) }), pullRefreshFailed && (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.linkButton, disabled: loading, onClick: refresh, children: t('remote.retryRefresh') }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.linkButton, onClick: remoteControls.clearPullResult, children: t('common.close') })] }), navigationHint !== undefined && (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.hint, role: "status", children: [navigationHint, (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.linkButton, onClick: () => setNavigationHint(undefined), children: t('common.close') })] }), refFilter !== 'all' && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.hint, role: "status", children: t('refs.filterHint') }), refFilter === 'remote' && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.hint, children: t('refs.remoteHint') }), loading && snapshot === undefined && (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, children: t('status.loadingGraph') }), !loading && error === undefined && unselected && ((0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.pending, "data-repository-empty": true, children: t('repository.noneHint') })), !loading && error === undefined && snapshot !== undefined && visibleCommits.length === 0 && ((0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.pending, children: [snapshot.state === 'not-git' && t('status.notGit'), snapshot.state === 'empty' && t('status.empty'), snapshot.state === 'ready' && t('status.noMatches')] })), hasGraphRows && snapshot !== undefined && ((0, jsx_runtime_1.jsx)(jsx_runtime_1.Fragment, { children: (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.graphPanel, ref: panelRef, onScroll: onPanelScroll, children: [(0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.graphHeader, children: t('column.graph') }), (0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.commitHeader, tabIndex: 0, "aria-label": t('column.settings'), onContextMenu: event => {
                                                                                      event.preventDefault();
                                                                                      event.stopPropagation();
                                                                                      sheetTrigger.current = event.currentTarget;
                                                                                      setColumnMenuPoint({ x: event.clientX, y: event.clientY });
                                                                                      setSheet('columns');
                                                                                  }, onKeyDown: event => {
                                                                                      if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10'))
                                                                                          return;
                                                                                      event.preventDefault();
                                                                                      event.stopPropagation();
                                                                                      const box = event.currentTarget.getBoundingClientRect();
                                                                                      sheetTrigger.current = event.currentTarget;
                                                                                      setColumnMenuPoint({ x: box.left, y: box.bottom });
                                                                                      setSheet('columns');
                                                                                  }, children: columns.map(column => ((0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.headerCell, children: [t(column === 'date' ? display.dateSource === 'author' ? 'details.authorDate' : 'details.committerDate' : column === 'hash' ? 'column.commit' : `column.${column}`), (0, jsx_runtime_1.jsx)(ColumnResizer, { column: column, width: display.columnWidths[column], onChange: resizeColumn })] }, column))) }), (0, jsx_runtime_1.jsx)(GraphSvg, { layout: layout, workingTreeChanged: snapshot.workingTree.changed, selectedHash: selectedHash, metrics: rowMetrics, onSelect: selectCommit, rowHeight: rowHeight, palette: display.palette, onCompare: compareWithSelected, onCommitMenu: (commit, source, point) => { openCommitMenu(commit, source, point); } }), (0, jsx_runtime_1.jsxs)("div", { className: styles_ts_1.css.commitList, ref: listRef, children: [snapshot.workingTree.changed && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("button", { type: "button", className: styles_ts_1.css.workingTreeRow, "data-worktree-row": true, title: t('worktree.open'), onClick: toggleWorkingTree, "aria-expanded": showWorkingTree, children: [(0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.commitDescription, children: [(0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.headDot }), t('worktree.title')] }), display.showDate && (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.commitDate, children: "\u2014" }), display.showAuthor && (0, jsx_runtime_1.jsx)("span", { className: styles_ts_1.css.commitAuthor, children: "\u2014" }), display.showHash && (0, jsx_runtime_1.jsx)("span", { className: `${styles_ts_1.css.hash} ${styles_ts_1.css.commitHash}`, children: "WORKTREE" })] }), showWorkingTree && ((0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.inlineDetails, "data-inline-details": true, children: expansion }))] })), visibleCommits.map(commit => ((0, jsx_runtime_1.jsxs)(react_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(CommitRow, { commit: commit, tabbable: commit.hash === tabbableHash, selected: commit.hash === selectedHash, display: display, findActive: highlighted.has(commit.hash), findCurrent: findMatches[findIndex]?.hash === commit.hash, onSelect: () => selectCommit(commit.hash), dimmed: display.dimNonHeadAncestors && commit.headAncestor === false, onCompare: () => compareWithSelected(commit.hash), onCommitMenu: (source, point) => openCommitMenu(commit, source, point), currentBranch: snapshot.branch, remotes: snapshot.remotes, avatar: display.onlineAvatarsEnabled ? authorAvatars.images.get((0, avatars_ts_1.avatarEmail)(commit.email)) : undefined }), commit.hash === selectedHash && ((0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.inlineDetails, "data-inline-details": true, children: expansion }))] }, commit.hash)))] })] }) })), standaloneFileViews, canLoadMore && (0, jsx_runtime_1.jsx)("button", { type: "button", className: styles_ts_1.css.loadMore, onClick: loadMore, disabled: loading, children: loading ? t('toolbar.loading') : t('toolbar.loadMore') }), snapshot !== undefined && snapshot.state === 'ready' && !canLoadMore && visibleCommits.length > 0 && ((0, jsx_runtime_1.jsx)("div", { className: styles_ts_1.css.historyStatus, "data-history-status": snapshot.hasMore ? 'limit' : 'end', children: snapshot.hasMore ? t('history.limit', { limit: domain_ts_1.MAX_COMMITS }) : t('history.end', { count: visibleCommits.length }) })), tagDetail !== undefined && (0, jsx_runtime_1.jsx)(TagDetailsPanel, { tag: tagDetail.tag, markdown: display.richText, onClose: closeDetail, onLocate: hash => locateExactHash(hash) }), snapshot !== undefined && snapshot.state !== 'not-git' && (0, jsx_runtime_1.jsx)(MetadataStrip, { readMetadata: metadata, readRevision: readRevision, showTags: display.showTags, showStashes: display.showStashes, onOpenTag: openTagDetail, onOpenStash: openStashDetail })] }), sheet === 'settings' && ((0, jsx_runtime_1.jsx)(SettingsPanel_tsx_1.SettingsPanel, { t: t, settings: display, repository: repositoryLabel, onChange: changeDisplaySettings, onClose: () => { setSheet(undefined); sheetTrigger.current?.focus({ preventScroll: true }); }, remote: remoteOperation && (0, jsx_runtime_1.jsx)(RemoteSettings_tsx_1.RemoteSettings, { controls: remoteControls, t: t, hidden: display.hiddenRemotes, onToggle: name => setDisplay(current => ({ ...current, hiddenRemotes: current.hiddenRemotes.includes(name)
                                                                          ? current.hiddenRemotes.filter(item => item !== name) : [...current.hiddenRemotes, name] })) }), issue: snapshot && snapshot.state !== 'not-git' && (0, jsx_runtime_1.jsx)(IssueSettings_tsx_1.IssueSettings, { rules: issueRules, commits: snapshot.commits, t: t }, snapshot.path), hiddenHashes: hiddenHashes, onUnhide: hash => setHiddenHashes(current => hash === undefined ? [] : current.filter(item => item !== hash)), diagnostics: `build ${build_info_ts_1.BUILD_ID} · ${measuredOk ? '已测量' : '等距回退'} · ${measureLog.current} · 节点 ${layout.nodes.length}` })), sheet === 'columns' && columnMenuPoint !== undefined && (0, jsx_runtime_1.jsx)(ColumnContextMenu, { point: columnMenuPoint, display: display, sort: sort, onDisplay: key => setDisplay(current => ({ ...current, [key]: !current[key] })), onSort: value => { cancelGraphRead(); setSort(value); setMaxCommits(display.historyInitial); }, onClose: () => { setSheet(undefined); sheetTrigger.current?.focus({ preventScroll: true }); } }), timeline && (0, jsx_runtime_1.jsx)(FileTimeline, { file: timeline, read: read, close: () => setTimeline(undefined), locate: hash => locateExactHash(hash) }), fileMenu !== undefined && ((0, jsx_runtime_1.jsx)(FileContextMenu, { menu: fileMenu, onClose: closeFileMenu, canOpenExternal: externalOpen === 'available' && fileMenu.change.type !== 'D', onDiff: () => runFileMenuAction('diff'), onVersion: runFileMenuAction, onHistory: () => runFileMenuAction('history'), onTimeline: () => runFileMenuAction('timeline'), onCompareWorking: () => runFileMenuAction('compare-working'), onOpenWorking: () => runFileMenuAction('open-working'), onOpenExternal: () => runFileMenuAction('open-external'), onCopyRelative: () => runFileMenuAction('copy-relative'), onCopyAbsolute: () => runFileMenuAction('copy-absolute') })), branchMenu !== undefined && ((0, jsx_runtime_1.jsx)(BranchContextMenu, { menu: branchMenu, canCheckout: canCheckout(branchMenu.branch), canTrack: canTrack(branchMenu.branch), canRename: canRenameBranch(branchMenu.branch), onMerge: mergeBranch && snapshot?.head ? () => {
                                                                  closeBranchMenu(true);
                                                                  openMerge((0, domain_ts_1.branchRef)(mergeBranch), mergeBranch.hash);
                                                              } : undefined, onPullBranch: pullCandidate ? () => {
                                                                  closeBranchMenu(true);
                                                                  setSheet(undefined);
                                                                  setPullTarget({ target: pullCandidate, source: branchMenu.source });
                                                              } : undefined, onPushBranch: branchMenu.branch.kind === 'local' && remoteControls.settings?.showPushBranch && remoteControls.settings.remotes.length > 0
                                                                  ? () => { closeBranchMenu(true); setSheet(undefined); setPushTarget(branchMenu); } : undefined, onFetchBranch: fetchCandidate ? () => {
                                                                  closeBranchMenu(true);
                                                                  setSheet(undefined);
                                                                  setFetchTarget({ target: fetchCandidate, source: branchMenu.source });
                                                              } : undefined, filterActive: selectedRefs.includes((0, domain_ts_1.branchRef)(branchMenu.branch)), checkoutPending: writePending, onFocus: focusBranchFromMenu, onCheckout: checkoutFromMenu, onTrack: () => {
                                                                  const target = branchMenu.branch;
                                                                  const source = branchMenu.source;
                                                                  const fallback = () => branchMenu.fallback;
                                                                  setBranchMenu(undefined);
                                                                  openTrackingCheckout(target, source, fallback);
                                                              }, onRename: () => {
                                                                  const target = branchMenu.branch;
                                                                  const source = branchMenu.source;
                                                                  const fallback = () => branchMenu.fallback;
                                                                  setBranchMenu(undefined);
                                                                  openRenameBranch(target, source, fallback);
                                                              }, onFilter: () => {
                                                                  const target = branchMenu.branch;
                                                                  closeBranchMenu(true);
                                                                  toggleBranchFilter(target);
                                                              }, onCopy: copyBranchName, onClose: closeBranchMenu })), commitMenu !== undefined && ((0, jsx_runtime_1.jsx)(CommitContextMenu, { menu: commitMenu, compareAvailable: selectedHash !== undefined && selectedHash !== commitMenu.commit.hash, compareWorkingAvailable: snapshot !== undefined, showCopyHash: display.menuCopyHash, showCopySubject: display.menuCopySubject, showCompare: display.menuCompare, showCompareWorking: display.menuCompareWorktree, showHide: display.menuHide, onCopyHash: () => copyCommitText(commitMenu.commit.hash), onCopySubject: () => copyCommitText(commitMenu.commit.subject), onCompare: runCommitMenuCompare, onCompareWorking: () => compareWithWorkingTree(commitMenu.commit.hash), onHide: () => setHiddenHashes(current => current.includes(commitMenu.commit.hash) ? current : [...current, commitMenu.commit.hash]), onAddTag: () => {
                                                                  const target = commitMenu;
                                                                  openAddTag(target.commit, target.source, () => target.fallback);
                                                              }, alwaysAccept: acceptsCommitCheckout(), writePending: writePending, onCherryPick: snapshot?.head && remoteControls.settings?.replay.cherryPick ? () => openReplay('cherryPick') : undefined, onRevert: snapshot?.head && remoteControls.settings?.replay.revert ? () => openReplay('revert') : undefined, onMerge: snapshot?.head && remoteControls.settings?.merge.commit ? () => openMerge(commitMenu.commit.hash, commitMenu.commit.hash) : undefined, onCheckoutCommit: checkoutCommit && snapshot?.state === 'ready' ? () => {
                                                                  if (acceptsCommitCheckout())
                                                                      runCheckout(commitMenu.commit.hash);
                                                                  else
                                                                      setCommitConfirmation({ menu: commitMenu, path: snapshot.path });
                                                              } : undefined, onCreateBranch: () => {
                                                                  const target = commitMenu;
                                                                  openCreateBranch(target.commit, target.source, () => target.fallback);
                                                              }, onClose: closeCommitMenu })), commitConfirmation && commitConfirmation.path === snapshot?.path && (0, jsx_runtime_1.jsx)(CheckoutCommitDialog, { hash: commitConfirmation.menu.commit.hash, onCancel: () => {
                                                                  const { source, fallback } = commitConfirmation.menu;
                                                                  setCommitConfirmation(undefined);
                                                                  if (source.isConnected)
                                                                      source.focus();
                                                                  else
                                                                      fallback?.focus();
                                                              }, onConfirm: alwaysAccept => {
                                                                  if (alwaysAccept) {
                                                                      try {
                                                                          window.localStorage.setItem(CHECKOUT_CONFIRMATION_KEY, 'true');
                                                                      }
                                                                      catch { /* Keep confirmation on when storage is unavailable. */ }
                                                                  }
                                                                  setCommitConfirmation(undefined);
                                                                  runCheckout(commitConfirmation.menu.commit.hash);
                                                              } }), createDialog !== undefined && ((0, jsx_runtime_1.jsx)(CreateBranchDialog, { dialog: createDialog, pending: createPending, error: createError, onCancel: () => closeCreateDialog(true), onSubmit: runCreateBranch }, `${createDialog.repositoryPath}:${createDialog.commit.hash}`)), stashMenu && (0, jsx_runtime_1.jsx)(ReferenceMenu, { kind: "stash", menu: stashMenu, label: stashMenu.stash?.selector ?? t('worktree.title'), onClose: () => setStashMenu(undefined), items: stashMenu.stash ? visibleStashActions.map((action, index) => ({
                                                                  action, label: t(`remote.${action}`), separator: index > 0 && (action === 'copyName' || action === 'copyHash') && visibleStashActions[index - 1] !== 'copyName',
                                                                  run: () => {
                                                                      const stash = stashMenu.stash;
                                                                      stashMenu.source.focus();
                                                                      setStashMenu(undefined);
                                                                      if (action === 'copyName' || action === 'copyHash') {
                                                                          const value = action === 'copyName' ? stash.selector : stash.hash;
                                                                          void copyFilePath(value, value, stashMenu.point);
                                                                      }
                                                                      else
                                                                          setMergeDialog({ action, stash });
                                                                  },
                                                              })) : [{ action: 'pushStash', label: t('remote.pushStash'), run: () => {
                                                                          stashMenu.source.focus();
                                                                          setStashMenu(undefined);
                                                                          setMergeDialog({ action: 'pushStash' });
                                                                      } }] }), tagMenu !== undefined && ((0, jsx_runtime_1.jsx)(TagContextMenu, { menu: tagMenu, hasRemotes: (snapshot?.remotes.length ?? 0) > 0, onAction: action => {
                                                                  if (action === 'details')
                                                                      openTagDetail(tagMenu.tag.name);
                                                                  else if (action === 'copy')
                                                                      void copyCommitText(tagMenu.tag.name);
                                                                  else
                                                                      openTagAction(tagMenu, action);
                                                              }, onClose: closeTagMenu })), tagDialog !== undefined && tagDialogView !== undefined && ((0, jsx_runtime_1.jsx)(AddTagDialog, { dialog: tagDialogView, collision: tagCollision, pending: tagPending, error: tagError, onCancel: () => closeAddTag(true), onSubmit: runAddTag, onOverwrite: overwriteTag, onRename: renameCollidingTag }, `${tagDialog.repositoryPath}:${tagDialog.commit.hash}`)), tagPushDialog !== undefined && ((0, jsx_runtime_1.jsx)(TagActionDialog, { dialog: tagPushDialog, pending: tagPushPending, error: tagPushError, results: tagPushResults, onCancel: () => closeTagPush(true), onSubmit: runTagPush, onDelete: remote => void runTagAction({ action: 'delete', remote }), onArchive: format => void runTagAction({ action: 'archive', format }) }, `${tagPushDialog.repositoryPath}:${tagPushDialog.tag.name}:${tagPushDialog.tag.objectHash}`)), renameDialog !== undefined && ((0, jsx_runtime_1.jsx)(RenameBranchDialog, { dialog: renameDialog, pending: renamePending, error: renameError, onCancel: () => closeRenameBranch(true), onSubmit: runRenameBranch }, `${renameDialog.repositoryPath}:${renameDialog.ref}:${renameDialog.tip}`)), trackingDialog !== undefined && snapshot !== undefined && ((0, jsx_runtime_1.jsx)(TrackingCheckoutDialog, { branch: trackingDialog.branch, branches: snapshot.branches, remotes: snapshot.remotes, pending: trackingPending, error: trackingError, onCancel: () => closeTrackingDialog(true), onSubmit: runTrackingCheckout }, `${(0, domain_ts_1.branchRef)(trackingDialog.branch)}:${trackingDialog.branch.hash}`)), copyNotice !== undefined && ((0, jsx_runtime_1.jsxs)("span", { className: styles_ts_1.css.copyNotice, role: "status", "aria-live": "polite", "data-branch-copy-feedback": true, "data-copy-state": copyNotice.state, style: floatingPoint(copyNotice.point.x + 2, copyNotice.point.y + 2, 220, 34), children: [copyNotice.state === 'copied' ? t('common.copied') : t('common.copyFailed'), " \u00B7 ", copyNotice.name] }))] }) }) }) }), "    "] }) }) }) }) })] }));
  }

  }),
  (function (module, exports, require) {
  "use strict";
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.inject = void 0;
  exports.apply = apply;
  const typert_remote_client_ts_1 = require(3);
  const GitGraphView_tsx_1 = require(24);
  const styles_ts_1 = require(5);
  const locales_ts_1 = require(4);
  exports.inject = ['remote', 'remote.session', 'slots', 'locale', 'sidebarRightTabs'];
  function apply(ctx) {
      ctx.effect(styles_ts_1.installGitGraphStyles);
      ctx.effect(() => ctx.locale.register(locales_ts_1.NS, { zh: locales_ts_1.zh, en: locales_ts_1.en }), 'git-graph dictionaries');
      const t = ctx.locale.bind(locales_ts_1.NS);
      const remoteReady = ctx.remote.$mount(typert_remote_client_ts_1.TYPERT_REMOTE);
      ctx.effect(() => remoteReady, 'git-graph remote');
      ctx.effect(() => ctx.sidebarRightTabs.register({
          id: 'dsh-git-graph',
          kind: 'git-graph',
          title: () => t('view.title'),
          guide: [{ id: 'git-graph', order: 20, title: () => t('view.title'), description: () => t('guide.description') }],
      }), 'git-graph tab type');
      ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab',
          key: 'dsh-git-graph',
          locale: locales_ts_1.NS,
          inject: (sessionId) => {
              const remote = async (signal) => {
                  signal.throwIfAborted();
                  await remoteReady;
                  signal.throwIfAborted();
                  return ctx.get('remote.gitGraph');
              };
              const sessionRemote = () => ctx.get('remote.session');
              return {
                  repositories: async (request, signal) => (await remote(signal)).repositories(sessionId, request, signal),
                  addRepository: async (request, signal) => (await remote(signal)).addRepository(sessionId, request, signal),
                  canOpenWorkspacePath: async (signal) => {
                      signal.throwIfAborted();
                      const result = await sessionRemote().canOpenWorkspacePath();
                      signal.throwIfAborted();
                      return result;
                  },
                  openWorkspacePath: async (path, signal) => {
                      signal.throwIfAborted();
                      return sessionRemote().openWorkspacePath({ path }, signal);
                  },
                  forRepository: repository => ({
                      avatars: async (input, signal) => (await remote(signal)).avatars(sessionId, { repository, input }, signal),
                      read: async (input, signal) => (await remote(signal)).read(sessionId, { repository, input }, signal),
                      readCommit: async (input, signal) => (await remote(signal)).readCommit(sessionId, { repository, input }, signal),
                      readFile: async (input, signal) => (await remote(signal)).readFile(sessionId, { repository, input }, signal),
                      readFileDiff: async (input, signal) => (await remote(signal)).readFileDiff(sessionId, { repository, input }, signal),
                      watchRepository: async (signal) => (await remote(signal)).watchRepository(sessionId, { repository }, signal),
                      readWorkingTree: async (signal) => (await remote(signal)).readWorkingTree(sessionId, { repository }, signal),
                      readWorkingTreeFile: async (input, signal) => (await remote(signal)).readWorkingTreeFile(sessionId, { repository, input }, signal),
                      compare: async (input, signal) => (await remote(signal)).compare(sessionId, { repository, input }, signal),
                      metadata: async (signal) => (await remote(signal)).metadata(sessionId, { repository }, signal),
                      checkout: async (input, signal) => (await remote(signal)).checkout(sessionId, { repository, input }, signal),
                      checkoutCommit: async (input, signal) => (await remote(signal)).checkoutCommit(sessionId, { repository, input }, signal),
                      remoteOperation: async (input, signal) => (await remote(signal)).remoteOperation(sessionId, { repository, input }, signal),
                      workspace: async (input, signal) => (await remote(signal)).workspace(sessionId, { repository, input }, signal),
                      trackingCheckout: async (input, signal) => (await remote(signal)).trackingCheckout(sessionId, { repository, input }, signal),
                      createBranch: async (input, signal) => (await remote(signal)).createBranch(sessionId, { repository, input }, signal),
                      addTag: async (input, signal) => (await remote(signal)).addTag(sessionId, { repository, input }, signal),
                      deleteTag: async (input, signal) => (await remote(signal)).deleteTag(sessionId, { repository, input }, signal),
                      archiveTag: async (input, signal) => (await remote(signal)).archiveTag(sessionId, { repository, input }, signal),
                      pushTag: async (input, signal) => (await remote(signal)).pushTag(sessionId, { repository, input }, signal),
                      renameBranch: async (input, signal) => (await remote(signal)).renameBranch(sessionId, { repository, input }, signal),
                  }),
              };
          },
      }, GitGraphView_tsx_1.GitGraphView)), 'git-graph tab body');
      console.info('[git-graph] Native sidebar registered');
  }

  })
    ];
    function __r(id) {
      if (typeof id !== 'number') return require(id);
      if (cache[id]) return cache[id].exports;
      var module = { exports: {} };
      cache[id] = module;
      factories[id](module, module.exports, __r);
      return module.exports;
    }
    return __r(25);
  }
});
