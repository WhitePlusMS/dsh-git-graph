import { gitGraphAddRepositoryInvocation, gitGraphCheckoutInvocation, gitGraphCompareInvocation, gitGraphDescriptors, gitGraphFileDiffInvocation, gitGraphFileInvocation, gitGraphMetadataInvocation, gitGraphReadCommitInvocation, gitGraphTrackingCheckoutInvocation, gitGraphWorkingTreeFileInvocation, gitGraphWorkingTreeInvocation, TYPERT_PACKAGE, } from "./typert.shared.js";
/** Client contract selected by the graph view's Cordis fiber. */
export const TYPERT_REMOTE = {
    package: TYPERT_PACKAGE,
    descriptors: gitGraphDescriptors,
};
export { gitGraphAddRepositoryInvocation, gitGraphReadCommitInvocation, gitGraphFileInvocation, gitGraphFileDiffInvocation, gitGraphWorkingTreeInvocation, gitGraphWorkingTreeFileInvocation, gitGraphCompareInvocation, gitGraphMetadataInvocation, gitGraphCheckoutInvocation, gitGraphTrackingCheckoutInvocation, };
export default TYPERT_REMOTE;
