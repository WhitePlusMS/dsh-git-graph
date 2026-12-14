import type { Context } from '@deepseek-ai/cordis';
import type { WorkspaceRequest, WorkspaceResult } from './workspace-contract.js';
export declare function parseStatus(raw: string): {
    path: string;
    oldPath: string;
    index: string;
    work: string;
    conflict: boolean;
}[];
export declare function runWorkspace(ctx: Context, root: string, q: WorkspaceRequest, signal: AbortSignal): Promise<WorkspaceResult>;
