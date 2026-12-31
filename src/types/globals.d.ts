declare module "*.woff2" {
    const url: string;
    export default url;
}

/** Injected by esbuild (`scripts/build.mjs`). */
declare const IS_DEV: boolean;
