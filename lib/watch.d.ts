export declare function relevantChange(path: string): boolean;
/** Keep event collection alive across RPC requests and slow graph reloads. */
export declare class RepositoryWatches {
    private readonly entries;
    private sequence;
    revision(key: string, resolve: () => Promise<{
        root: string;
        common: string;
    }>): Promise<number>;
    dispose(): void;
}
