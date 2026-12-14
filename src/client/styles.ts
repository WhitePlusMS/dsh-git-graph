/**
 * Git Graph styles are injected at runtime so the package remains usable as a
 * direct `file:` dependency. The variables deliberately follow DSH surface
 * tokens of the active Harness theme.
 */
export const css = {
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
} as const

const STYLE_ID = 'dsh-git-graph-styles'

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
`

/** Install the graph-only stylesheet and return its unload disposer. */
export function installGitGraphStyles(): () => void {
  if (typeof document === 'undefined') return () => undefined
  if (document.getElementById(STYLE_ID) !== null) return () => undefined
  const target = document.head ?? document.documentElement
  if (target === null) return () => undefined
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = CSS
  target.append(style)
  return () => style.remove()
}
