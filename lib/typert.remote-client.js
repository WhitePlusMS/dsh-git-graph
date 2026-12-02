import { gitGraphAddRepositoryInvocation, gitGraphAddTagInvocation, gitGraphCheckoutInvocation, gitGraphCheckoutCommitInvocation, gitGraphRemoteOperationInvocation, gitGraphCompareInvocation, gitGraphCreateBranchInvocation, gitGraphDescriptors, gitGraphFileDiffInvocation, gitGraphFileInvocation, gitGraphMetadataInvocation, gitGraphDeleteTagInvocation, gitGraphArchiveTagInvocation, gitGraphPushTagInvocation, gitGraphReadCommitInvocation, gitGraphRenameBranchInvocation, gitGraphTrackingCheckoutInvocation, gitGraphWorkingTreeFileInvocation, gitGraphWorkingTreeInvocation, TYPERT_PACKAGE, } from "./typert.shared.js";
/** Client contract selected by the graph view's Cordis fiber. */
export const TYPERT_REMOTE = {
    package: TYPERT_PACKAGE,
    descriptors: gitGraphDescriptors,
};
export { gitGraphAddRepositoryInvocation, gitGraphReadCommitInvocation, gitGraphFileInvocation, gitGraphFileDiffInvocation, gitGraphWorkingTreeInvocation, gitGraphWorkingTreeFileInvocation, gitGraphCompareInvocation, gitGraphMetadataInvocation, gitGraphCheckoutInvocation, gitGraphCheckoutCommitInvocation, gitGraphRemoteOperationInvocation, gitGraphTrackingCheckoutInvocation, gitGraphCreateBranchInvocation, gitGraphAddTagInvocation, gitGraphDeleteTagInvocation, gitGraphArchiveTagInvocation, gitGraphPushTagInvocation, gitGraphRenameBranchInvocation, };
export default TYPERT_REMOTE;
