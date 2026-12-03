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
  commitLead: 'dsh-git-graph-commit-lead',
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
  tagsRight: 'dsh-git-graph-tags-right',
  graphRefs: 'dsh-git-graph-graph-refs',
  graphRefRow: 'dsh-git-graph-graph-ref-row',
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
  settingsPanel: 'dsh-git-graph-settings-panel',
  settingsSection: 'dsh-git-graph-settings-section',
  settingsSectionTitle: 'dsh-git-graph-settings-section-title',
  settingsField: 'dsh-git-graph-settings-field',
  settingsLabel: 'dsh-git-graph-settings-label',
  settingsControl: 'dsh-git-graph-settings-control',
  settingsCheck: 'dsh-git-graph-settings-check',
  settingsNote: 'dsh-git-graph-settings-note',
  settingsWide: 'dsh-git-graph-settings-wide',
  settingsInline: 'dsh-git-graph-settings-inline',
  settingsToggles: 'dsh-git-graph-settings-toggles',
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
  dropdownTall: 'dsh-git-graph-dropdown-tall',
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
  reachability: 'dsh-git-graph-reachability',
  diffLayoutToggle: 'dsh-git-graph-diff-layout-toggle',
  diffSplit: 'dsh-git-graph-diff-split',
  diffPane: 'dsh-git-graph-diff-pane',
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
  padding: 6px 8px 6px 10px;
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
/* The settings form is taller than a menu but still hangs off the bar, so the
   graph stays on screen while a display option is being changed. */
.dsh-git-graph-dropdown-tall { max-height: min(72vh, 540px); }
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
   Every secondary surface (branches, filters, settings) is an absolutely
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
.dsh-git-graph-remote-settings { padding: 4px 11px 8px; }
.dsh-git-graph-remote-settings h3 { margin: 5px 0; text-align: center; font-size: 15px; line-height: 20px; }
.dsh-git-graph-remote-settings table { width: 100%; border-collapse: collapse; text-align: center; white-space: nowrap; }
.dsh-git-graph-remote-settings :is(th,td) { padding: 3px 5px; }
.dsh-git-graph-remote-settings td[title] { width: 100%; max-width: 0; overflow: hidden; text-overflow: ellipsis; text-align: left; }
.dsh-git-graph-remote-settings td[rowspan]:first-child { text-align: left; white-space: nowrap; }
.dsh-git-graph-remote-settings tr[data-remote-name] { border-top: 1px solid var(--git-graph-border); }
.dsh-git-graph-remote-settings .remote-name { display: inline-block; max-width: 16ch; vertical-align: middle; overflow: hidden; text-overflow: ellipsis; }
.dsh-git-graph-remote-actions { display: grid; grid-template-columns: repeat(2, 17px); justify-content: center; gap: 2px 4px; }
.dsh-git-graph-remote-settings button { color: inherit; cursor: pointer; font: inherit; }
.dsh-git-graph-remote-settings .dsh-git-graph-icon-button { width: 17px; height: 17px; min-width: 0; padding: 0; border: 0; background: transparent; opacity: .75; }
.dsh-git-graph-remote-settings .dsh-git-graph-icon-button:hover { opacity: 1; }
.dsh-git-graph-remote-settings button[aria-pressed] { margin-right: 5px; vertical-align: middle; background: transparent; color: inherit; }
.dsh-git-graph-remote-settings button[aria-pressed], .dsh-git-graph-remote-settings button[aria-pressed] svg { width: 13px; height: 13px; }
.dsh-git-graph-remote-settings button[data-remote-action=edit] svg { width: 14px; height: 14px; }
.dsh-git-graph-remote-settings button[data-remote-add] { display: flex; align-items: center; justify-content: center; width: 100%; padding: 2px 0; line-height: 24px; border: 0; border-top: 1px solid var(--git-graph-border); border-radius: 0; background: transparent; }
.dsh-git-graph-remote-settings button[data-remote-add] svg { width: 14px; margin-right: 5px; }
button[data-fetch-all] svg { width: 18px; height: 18px; }
dialog.dsh-git-graph-dialog { margin: auto; padding: 0; }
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
[data-issue-settings] { text-align: center; }
[data-issue-settings] td { text-align: left; }
[data-issue-dialog] code { overflow-wrap: anywhere; }
[data-issue-settings] td:first-child { width: 30%; }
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
  position: sticky;
  top: 0;
  z-index: 2;
  box-sizing: border-box;
  min-height: 32px;
  border-bottom: 1px solid var(--git-graph-border);
  background: var(--git-graph-layer);
  color: var(--git-graph-secondary);
  font-weight: 600;
}
.dsh-git-graph-header-cell { position: relative; min-width: 0; padding-right: 10px; overflow: visible; white-space: nowrap; }
.dsh-git-graph-column-resize { position: absolute; right: -5px; top: -8px; bottom: -8px; width: 10px; cursor: col-resize; touch-action: none; border-right: 1px solid var(--git-graph-border); }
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
.dsh-git-graph-node-selected circle:not(.dsh-git-graph-hit-area) { stroke: var(--git-graph-text); stroke-width: 2.5; }
.dsh-git-graph-node[data-hovered='true'] circle:not(.dsh-git-graph-hit-area) { stroke: var(--git-graph-text); stroke-width: 2.5; }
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
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}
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
.dsh-git-graph-commit:hover,
.dsh-git-graph-commit[data-hovered='true'],
.dsh-git-graph-commit-selected { background: var(--git-graph-hover); }
.dsh-git-graph-commit-selected { box-shadow: inset 2px 0 var(--dsw-alias-button-primary-fill); }
.dsh-git-graph-commit-description {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 5px;
  min-width: 0;
  overflow: hidden;
}
.dsh-git-graph-commit-lead { display: flex; align-items: center; gap: 4px; min-width: 0; }
.dsh-git-graph-commit-body { display: flex; flex-wrap: wrap; align-items: center; align-content: center; gap: 4px 5px; min-width: 0; }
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
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  user-select: none;
}
.dsh-git-graph-avatar img { width: 100%; height: 100%; object-fit: cover; border-radius: inherit; }
.dsh-git-graph-graph-refs { grid-column: 1; grid-row: 2; position: relative; pointer-events: none; }
.dsh-git-graph-graph-ref-row { position: absolute; width: var(--git-graph-ref-width, 160px); display: flex; align-items: center; pointer-events: auto; overflow-x: auto; overflow-y: hidden; scrollbar-width: thin; }
.dsh-git-graph-graph-ref-row .dsh-git-graph-refs { flex: 0 0 auto; max-width: none; }
.dsh-git-graph-graph-ref-row .dsh-git-graph-ref { flex: 0 0 auto; }
.dsh-git-graph-graph-ref-row .dsh-git-graph-current-branch { display: none; }
.dsh-git-graph-tags-right { margin-left: auto; flex: 0 1 auto; min-width: 0; max-width: 40%; }
.dsh-git-graph-tags-right .dsh-git-graph-refs { max-width: 100%; flex-wrap: wrap; row-gap: 2px; }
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
.dsh-git-graph-current-branch { padding: 0 4px; font-size: 12px; color: var(--git-graph-ref-color); }
.dsh-git-graph-commit-description .dsh-git-graph-current-branch { display: none; }
.dsh-git-graph-ref {
  --git-graph-ref-color: var(--dsw-alias-state-business-primary);
  display: inline-flex;
  max-width: 200px;
  min-width: 0;
  min-height: 20px;
  align-items: center;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--git-graph-ref-color) 70%, transparent);
  border-radius: 5px;
  background: var(--git-graph-layer);
  color: var(--git-graph-text);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  white-space: nowrap;
}
.dsh-git-graph-ref[data-kind='head'] { --git-graph-ref-color: var(--dsw-alias-state-success-primary); }
.dsh-git-graph-ref[data-kind='remote'] { --git-graph-ref-color: var(--dsw-alias-state-business-primary); }
.dsh-git-graph-ref[data-kind='tag'] { --git-graph-ref-color: var(--dsw-alias-state-warn-label); }
.dsh-git-graph-ref-icon {
  display: block;
  width: 20px;
  height: 20px;
  flex: 0 0 20px;
  box-sizing: border-box;
  padding: 3px;
  background: color-mix(in srgb, var(--git-graph-ref-color) 14%, transparent);
  color: var(--git-graph-ref-color);
}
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
  width: min(calc(100% + var(--git-graph-ref-width)), calc(100cqw - var(--git-graph-svg-width)));
  margin-left: calc(0px - var(--git-graph-ref-width));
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
.dsh-git-graph-hunk-header { padding: 4px 12px; color: var(--git-graph-secondary); background: var(--git-graph-layer); border-bottom: 1px solid var(--git-graph-border); white-space: nowrap; }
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
/* Settings read as named decisions, not one long run of controls: every
   section owns a single question and its captions share one column width.
   The sheet body already scrolls, so the panel itself is only a grid. */
.dsh-git-graph-settings-panel {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 14px 16px;
  min-width: 0;
}
.dsh-git-graph-settings-section {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding-left: 9px;
  border-left: 2px solid color-mix(in srgb, var(--dsw-alias-link) 30%, transparent);
  gap: 4px;
}
.dsh-git-graph-settings-section-title { color: var(--git-graph-secondary); font-size: 12px; font-weight: 600; letter-spacing: .04em; }
.dsh-git-graph-settings-field { display: flex; align-items: center; min-width: 0; gap: 8px; }
.dsh-git-graph-settings-label { flex: 0 0 auto; min-width: 5.6em; color: var(--git-graph-tertiary); }
.dsh-git-graph-settings-control { flex: 1 1 0; min-width: 0; min-height: 28px; }
.dsh-git-graph-settings-check { display: flex; align-items: center; min-width: 0; color: var(--git-graph-secondary); cursor: pointer; white-space: nowrap; gap: 6px; }
.dsh-git-graph-settings-check input { margin: 0; flex: none; }
/* Short control pairs and toggles wrap inside their section instead of
   stacking into a column taller than the section beside them. */
.dsh-git-graph-settings-inline { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(150px, 100%), 1fr)); min-width: 0; gap: 4px 14px; }
.dsh-git-graph-settings-toggles { display: flex; flex-wrap: wrap; min-width: 0; gap: 4px 12px; }
.dsh-git-graph-settings-wide { min-width: 0; }
.dsh-git-graph-settings-note { grid-column: 1 / -1; margin: 0; color: var(--git-graph-tertiary); line-height: 1.55; }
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
/* Two panel columns are guaranteed from this width on, so one section may span
   both and still leave its neighbour a real column. */
@container git-graph (min-width: 500px) {
  .dsh-git-graph-settings-wide { grid-column: span 2; }
}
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
.dsh-git-graph-reachability {
  position: fixed; z-index: 40; width: max-content; box-sizing: border-box; padding: 7px 9px;
  overflow: clip; overflow-wrap: anywhere;
  border: 1px solid var(--git-graph-border); border-radius: 6px;
  background: var(--git-graph-layer); box-shadow: 0 5px 18px color-mix(in srgb, #000 28%, transparent);
  color: var(--git-graph-secondary); pointer-events: none;
}
.dsh-git-graph-diff-split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 1px; background: var(--git-graph-border); }
.dsh-git-graph-diff-pane { min-width: 0; overflow: auto; background: var(--git-graph-bg); }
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
