import excerpts from '@metalsmith/excerpts';
import he        from 'he';
import type Metalsmith from 'metalsmith';
import minimatch from 'minimatch';

export default (...excerptsArgs: Parameters<typeof excerpts>): Metalsmith.Plugin => {
    return (files, metalsmith, done): void => {
        void excerpts(...excerptsArgs)(files, metalsmith, (...doneArgs) => {
            // Sanitize terrible Cheerio/HTML output
            Object.keys(files)
                .filter(minimatch.filter('**/*.html'))
                .forEach(filename => {
                    const file = files[filename] as Metalsmith.File<{excerpt: string}>;
                    file.excerpt = he.decode(
                        file.excerpt
                            .replaceAll(/<[^/][^>]*>/g, ' ') // HTML start tags
                            .replaceAll(/<\/[^>]*>/g, '') // HTML end tags
                            .replaceAll(/[ ][ ]+/g, ' ') // multiple spaces in a row
                            .trim() // leading/trailing whitespace
                    )
                });

            done(...doneArgs);
        });
    };
};
