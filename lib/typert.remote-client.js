import { gitGraphAddRepositoryInvocation, gitGraphCheckoutInvocation, gitGraphCompareInvocation, gitGraphCreateBranchInvocation, gitGraphDescriptors, gitGraphFileDiffInvocation, gitGraphFileInvocation, gitGraphMetadataInvocation, gitGraphReadCommitInvocation, gitGraphTrackingCheckoutInvocation, gitGraphWorkingTreeFileInvocation, gitGraphWorkingTreeInvocation, TYPERT_PACKAGE, } from "./typert.shared.js";
/** Client contract selected by the graph view's Cordis fiber. */
export const TYPERT_REMOTE = {
    package: TYPERT_PACKAGE,
    descriptors: gitGraphDescriptors,
};
export { gitGraphAddRepositoryInvocation, gitGraphReadCommitInvocation, gitGraphFileInvocation, gitGraphFileDiffInvocation, gitGraphWorkingTreeInvocation, gitGraphWorkingTreeFileInvocation, gitGraphCompareInvocation, gitGraphMetadataInvocation, gitGraphCheckoutInvocation, gitGraphTrackingCheckoutInvocation, gitGraphCreateBranchInvocation, };
export default TYPERT_REMOTE;
