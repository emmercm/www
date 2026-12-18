/**
 * Minimal type definitions for Metalsmith plugins that don't provide their own.
 */

declare module '@metalsmith/excerpts' {
    import type Metalsmith from 'metalsmith';
    export default function excerpts(options?: { multipleFormats?: boolean }): Metalsmith.Plugin;
}

declare module 'metalsmith-branch' {
    import type Metalsmith from 'metalsmith';
    interface Branch extends Metalsmith.Plugin {
        use: (plugin: Metalsmith.Plugin) => Branch;
    }
    export default function branch(pattern?: string | string[]): Branch;
}

declare module 'metalsmith-collection-metadata' {
    import type Metalsmith from 'metalsmith';
    export default function collectionMetadata(
        options: Record<string, Record<string, unknown>>,
    ): Metalsmith.Plugin;
}

declare module 'metalsmith-concat' {
    import type Metalsmith from 'metalsmith';
    export default function concat(options: {
        files?: string | string[];
        output: string;
        [key: string]: unknown;
    }): Metalsmith.Plugin;
}

declare module 'metalsmith-copy' {
    import type Metalsmith from 'metalsmith';
    export default function copy(options: {
        pattern: string;
        directory?: string;
        extension?: string;
        move?: boolean;
        transform?: (filename: string) => string;
    }): Metalsmith.Plugin;
}

declare module 'metalsmith-data-loader' {
    import type Metalsmith from 'metalsmith';
    export default function dataLoader(options?: Record<string, unknown>): Metalsmith.Plugin;
}

declare module 'metalsmith-discover-partials' {
    import type Metalsmith from 'metalsmith';
    export default function discoverPartials(options?: {
        directory?: string;
        pattern?: RegExp;
    }): Metalsmith.Plugin;
}

declare module 'metalsmith-except' {
    import type Metalsmith from 'metalsmith';
    export default function except(keys: string | string[]): Metalsmith.Plugin;
}

declare module 'metalsmith-feed' {
    import type Metalsmith from 'metalsmith';
    export default function feed(options: {
        collection: string;
        limit?: number | false;
        destination?: string;
        preprocess?: (file: Record<string, unknown>) => Record<string, unknown>;
        [key: string]: unknown;
    }): Metalsmith.Plugin;
}

declare module 'metalsmith-gravatar' {
    import type Metalsmith from 'metalsmith';
    export default function gravatar(options: {
        options?: Record<string, unknown>;
        avatars: Record<string, string>;
    }): Metalsmith.Plugin;
}

declare module 'metalsmith-hbt-md' {
    import type Handlebars from 'handlebars';
    import type Metalsmith from 'metalsmith';
    export default function hbtmd(
        handlebars: typeof Handlebars,
        options?: { pattern?: string },
    ): Metalsmith.Plugin;
}

declare module 'metalsmith-html-minifier' {
    import type Metalsmith from 'metalsmith';
    export default function htmlMinifier(options?: Record<string, unknown>): Metalsmith.Plugin;
}

declare module 'metalsmith-if' {
    import type Metalsmith from 'metalsmith';
    export default function msIf(condition: unknown, plugin: Metalsmith.Plugin): Metalsmith.Plugin;
}

declare module 'metalsmith-jquery' {
    import type { CheerioAPI } from 'cheerio';
    import type Metalsmith from 'metalsmith';
    export default function jquery(
        pattern: string | string[],
        callback: ($: CheerioAPI, filename: string, files: Metalsmith.Files) => void,
        options?: Record<string, unknown>,
    ): Metalsmith.Plugin;
}

declare module 'metalsmith-jsonld' {
    import type Metalsmith from 'metalsmith';
    export default function jsonld(options: {
        defaults?: Record<string, unknown>[];
        collections?: Record<string, Record<string, unknown>[]>;
    }): Metalsmith.Plugin;
}

declare module 'metalsmith-metadata-directory' {
    import type Metalsmith from 'metalsmith';
    export default function metadataDirectory(options: { directory: string }): Metalsmith.Plugin;
}

declare module 'metalsmith-open-graph' {
    import type Metalsmith from 'metalsmith';
    export default function openGraph(options?: Record<string, unknown>): Metalsmith.Plugin;
}

declare module 'metalsmith-pagination' {
    import type Metalsmith from 'metalsmith';
    export default function pagination(
        options: Record<
            string,
            {
                perPage?: number;
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                groupBy?: ((file: any, index: number) => unknown) | string;
                [key: string]: unknown;
            }
        >,
    ): Metalsmith.Plugin;
}

declare module 'metalsmith-paths' {
    import type Metalsmith from 'metalsmith';
    export default function paths(options?: {
        property?: string;
        directoryIndex?: string;
    }): Metalsmith.Plugin;
}

declare module 'metalsmith-renamer' {
    import type Metalsmith from 'metalsmith';
    export default function renamer(
        options: Record<
            string,
            {
                pattern: string;
                rename: string | ((filename: string) => string);
            }
        >,
    ): Metalsmith.Plugin;
}

declare module 'metalsmith-robots' {
    import type Metalsmith from 'metalsmith';
    export default function robots(options?: Record<string, unknown>): Metalsmith.Plugin;
}

declare module 'metalsmith-sitemap' {
    import type Metalsmith from 'metalsmith';
    export default function sitemap(options: {
        hostname: string;
        [key: string]: unknown;
    }): Metalsmith.Plugin;
}

declare module 'metalsmith-twitter-card' {
    import type Metalsmith from 'metalsmith';
    export default function twitterCard(options?: Record<string, unknown>): Metalsmith.Plugin;
}

declare module 'metalsmith-uglify' {
    import type Metalsmith from 'metalsmith';
    export default function uglify(options?: Record<string, unknown>): Metalsmith.Plugin;
}

declare module 'metalsmith-validate' {
    import type Metalsmith from 'metalsmith';
    export default function validate(
        options: {
            pattern: string;
            metadata: Record<
                string,
                | boolean
                | {
                      exists?: boolean;
                      type?: string;
                      pattern?: string | RegExp | ((value: unknown) => unknown);
                  }
            >;
        }[],
    ): Metalsmith.Plugin;
}
