type Parser<T> = (x: unknown) => T;
declare const inputs: {
    sync: Parser<{
        action: "sync";
    }>;
    blame: Parser<{
        action: "blame";
        start: number;
        hash: string;
        path: string;
    }>;
    image: Parser<{
        action: "image";
        hash: string;
        path: string;
    }>;
    inspect: Parser<{
        action: "inspect";
        branch: string;
        hash: string;
    }>;
    delete: Parser<{
        action: "delete";
        branch: string;
        hash: string;
        token: string;
        force: boolean;
    }>;
    preview: Parser<{
        action: "preview";
        hash: string;
        path: string;
    }>;
    restore: Parser<{
        action: "restore";
        token: string;
        hash: string;
        path: string;
    }>;
    undo: Parser<{
        action: "undo";
        path: string;
        token: string;
    }>;
    status: Parser<{
        action: "status";
    }>;
    patch: Parser<{
        action: "patch";
        path: string;
        staged: boolean;
    }>;
    stage: Parser<{
        action: "stage";
        paths: string[];
        staged: boolean;
        token: string;
    }>;
    commit: Parser<{
        action: "commit";
        message: string;
        amend: boolean;
        token: string;
    }>;
};
declare const outputs: {
    sync: Parser<{
        action: "sync";
        upstream: string;
        ahead: number;
        behind: number;
        known: boolean;
    }>;
    blame: Parser<{
        action: "blame";
        lines: {
            hash: string;
            author: string;
            date: number;
            summary: string;
            text: string;
            line: number;
        }[];
    }>;
    image: Parser<{
        action: "image";
        url: string;
        bytes: number;
    }>;
    inspect: Parser<{
        action: "inspect";
        count: number;
        token: string;
    }>;
    preview: Parser<{
        action: "preview";
        patch: string;
        token: string;
        exists: boolean;
    }>;
    restored: Parser<{
        action: "restored";
        token: string;
    }>;
    status: Parser<{
        action: "status";
        branch: string;
        head: string;
        message: string;
        token: string;
        changes: {
            path: string;
            oldPath: string;
            index: string;
            work: string;
            conflict: boolean;
        }[];
        undos: {
            path: string;
            token: string;
        }[];
    }>;
    patch: Parser<{
        action: "patch";
        patch: string;
    }>;
    done: Parser<{
        action: "done";
    }>;
};
export type WorkspaceRequest = ReturnType<(typeof inputs)[keyof typeof inputs]>;
export type WorkspaceResult = ReturnType<(typeof outputs)[keyof typeof outputs]>;
export declare const workspaceInput: {
    parse: (x: unknown) => {
        action: "sync";
    } | {
        action: "blame";
        start: number;
        hash: string;
        path: string;
    } | {
        action: "image";
        hash: string;
        path: string;
    } | {
        action: "inspect";
        branch: string;
        hash: string;
    } | {
        action: "delete";
        branch: string;
        hash: string;
        token: string;
        force: boolean;
    } | {
        action: "preview";
        hash: string;
        path: string;
    } | {
        action: "restore";
        token: string;
        hash: string;
        path: string;
    } | {
        action: "undo";
        path: string;
        token: string;
    } | {
        action: "status";
    } | {
        action: "patch";
        path: string;
        staged: boolean;
    } | {
        action: "stage";
        paths: string[];
        staged: boolean;
        token: string;
    } | {
        action: "commit";
        message: string;
        amend: boolean;
        token: string;
    };
};
export declare const workspaceResult: {
    parse: (x: unknown) => {
        action: "sync";
        upstream: string;
        ahead: number;
        behind: number;
        known: boolean;
    } | {
        action: "blame";
        lines: {
            hash: string;
            author: string;
            date: number;
            summary: string;
            text: string;
            line: number;
        }[];
    } | {
        action: "image";
        url: string;
        bytes: number;
    } | {
        action: "inspect";
        count: number;
        token: string;
    } | {
        action: "preview";
        patch: string;
        token: string;
        exists: boolean;
    } | {
        action: "restored";
        token: string;
    } | {
        action: "status";
        branch: string;
        head: string;
        message: string;
        token: string;
        changes: {
            path: string;
            oldPath: string;
            index: string;
            work: string;
            conflict: boolean;
        }[];
        undos: {
            path: string;
            token: string;
        }[];
    } | {
        action: "patch";
        patch: string;
    } | {
        action: "done";
    };
};
export declare const spaces: readonly ["amount", "all", "eol", "cr"];
export type SpaceMode = (typeof spaces)[number];
export declare function parseSpace(value: unknown): "amount" | "all" | "eol" | "cr";
export {};
