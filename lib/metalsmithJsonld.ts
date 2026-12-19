import type Metalsmith from 'metalsmith';
import jsonld from 'metalsmith-jsonld';

export default (siteURL: string, options: Parameters<typeof jsonld>[0]): Metalsmith.Plugin => {
    type JsonldFile = Metalsmith.File<{
        paths?: {href: string};
        url?: string;
        tags?: string | string[] | {name: string}[];
        jsonld?: Record<string, unknown>[] | string;
    }>;

    return (files: Record<string, JsonldFile>, metalsmith, done): void => {
        /* **** BEFORE ACTIONS ***** */

        Object.keys(files)
            .forEach((filename) => {
                const file = files[filename] as JsonldFile;

                // Set URL in frontmatter
                if (file.paths) {
                    file.url = `${siteURL}${file.paths.href}`;
                }

                // Fix https://github.com/thinktandem/metalsmith-jsonld/issues/3
                file.tags ??= [];

                // Fix https://github.com/thinktandem/metalsmith-jsonld/issues/2
                file.tags = (file.tags as string[]).map(tag => ({
                    name: tag
                }));
            });

        void jsonld(options)(files, metalsmith, (...args) => {
            /* **** AFTER ACTIONS ***** */

            Object.keys(files)
                .forEach((filename) => {
                    const file = files[filename] as JsonldFile;

                    // Fix https://github.com/thinktandem/metalsmith-jsonld/issues/2
                    if (typeof file.tags === 'string') {
                        file.tags = file.tags.split(',')
                    }

                    // Make the output of metalsmith-jsonld actually usable...
                    if (Array.isArray(file.jsonld)) {
                        file.jsonld = `<script type="application/ld+json">${
                            JSON.stringify({
                                '@context': 'http://schema.org',
                                '@graph': file.jsonld
                                    .map((item) => {
                                        if (item['@context']) {
                                            delete item['@context'];
                                        }
                                        return item;
                                    })
                            })
                        }</script>`;
                    }
                });

            done(...args);
        });
    };
};
