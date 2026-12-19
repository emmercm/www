import type Metalsmith from 'metalsmith';
import hbtmd from 'metalsmith-hbt-md';
import { minimatch } from 'minimatch';

export default (...hbtmdArgs: Parameters<typeof hbtmd>): Metalsmith.Plugin => {
    return (files, metalsmith, done): void => {
        // Note: every filename is a key of `files`
        const file = (filename: string): Metalsmith.File => files[filename] as Metalsmith.File;

        // Stop handlebars markup inside markdown code blocks from getting rendered by adding some zero-width spaces
        Object.keys(files)
            .filter(minimatch.filter('**/*.md'))
            .forEach(filename => {
                file(filename).contents = Buffer.from(
                    file(filename).contents.toString()
                        .replaceAll(/```(.+?)```/gs, val => val.replaceAll(/([{}])/g, '$1\u{200B}'))
                        .replaceAll(/`([^`]*?)`/g, val => val.replaceAll(/([{}])/g, '$1\u{200B}'))
                );
            });
        Object.keys(files)
            .filter(minimatch.filter('**/*.html'))
            .forEach(filename => {
                file(filename).contents = Buffer.from(
                    file(filename).contents.toString()
                        .replaceAll(/<code[^>]*?>(.+?)<\/code>/gs, val => val.replaceAll(/([{}])/g, '$1\u{200B}'))
                );
            });

        void hbtmd(...hbtmdArgs)(files, metalsmith, (...doneArgs) => {
            // Remove zero-width spaces from above
            Object.keys(files)
                .filter(minimatch.filter('**/*.@(md|html)'))
                .forEach(filename => {
                    file(filename).contents = Buffer.from(file(filename).contents.toString()
                        .replaceAll(/([{}])\u{200B}+/gu, '$1'));
                });

            done(...doneArgs);
        })
    };
};
