import { gitGraphAddRepositoryInvocation, gitGraphAddTagInvocation, gitGraphCheckoutInvocation, gitGraphCheckoutCommitInvocation, gitGraphRemoteOperationInvocation, gitGraphWorkspaceInvocation, gitGraphCompareInvocation, gitGraphCreateBranchInvocation, gitGraphDescriptors, gitGraphFileDiffInvocation, gitGraphFileInvocation, gitGraphMetadataInvocation, gitGraphDeleteTagInvocation, gitGraphArchiveTagInvocation, gitGraphPushTagInvocation, gitGraphReadCommitInvocation, gitGraphRenameBranchInvocation, gitGraphTrackingCheckoutInvocation, gitGraphWorkingTreeFileInvocation, gitGraphWatchInvocation, gitGraphWorkingTreeInvocation, TYPERT_PACKAGE, } from "./typert.shared.js";
/** Client contract selected by the graph view's Cordis fiber. */
export const TYPERT_REMOTE = {
    package: TYPERT_PACKAGE,
    descriptors: gitGraphDescriptors,
};
export { gitGraphAddRepositoryInvocation, gitGraphReadCommitInvocation, gitGraphFileInvocation, gitGraphFileDiffInvocation, gitGraphWatchInvocation, gitGraphWorkingTreeInvocation, gitGraphWorkingTreeFileInvocation, gitGraphCompareInvocation, gitGraphMetadataInvocation, gitGraphCheckoutInvocation, gitGraphCheckoutCommitInvocation, gitGraphRemoteOperationInvocation, gitGraphWorkspaceInvocation, gitGraphTrackingCheckoutInvocation, gitGraphCreateBranchInvocation, gitGraphAddTagInvocation, gitGraphDeleteTagInvocation, gitGraphArchiveTagInvocation, gitGraphPushTagInvocation, gitGraphRenameBranchInvocation, };
export default TYPERT_REMOTE;
