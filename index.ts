import path from 'node:path';
import util from 'node:util';

import collections      from '@metalsmith/collections';
import defaultValuesUntyped from '@metalsmith/default-values';
import drafts           from '@metalsmith/drafts';
import excerpts         from '@metalsmith/excerpts';
import layouts          from '@metalsmith/layouts';
import markdown         from '@metalsmith/markdown';
import permalinks       from '@metalsmith/permalinks';
import postcss          from '@metalsmith/postcss';
import remove           from '@metalsmith/remove';
import sass             from '@metalsmith/sass';
import async           from 'async';
import * as cheerio from 'cheerio';
import Handlebars from 'handlebars';
import helpers from 'handlebars-helpers';
import {DateTime}      from 'luxon';
import {Marked, marked} from 'marked';
import type MetalsmithTypes from 'metalsmith';
import Metalsmith from 'metalsmith';
import branch           from 'metalsmith-branch';
import cache      from 'metalsmith-build-cache';
import collectionMeta   from 'metalsmith-collection-metadata';
import related          from 'metalsmith-collections-related';
import concat           from 'metalsmith-concat';
import copy             from 'metalsmith-copy';
import cssUnused        from 'metalsmith-css-unused';
import dataLoader       from 'metalsmith-data-loader';
import discoverPartials from 'metalsmith-discover-partials';
import except           from 'metalsmith-except';
import feed             from 'metalsmith-feed';
import githubProfile    from 'metalsmith-github-profile';
import gravatar         from 'metalsmith-gravatar';
import highlightjs      from 'metalsmith-highlightjs';
import favicons         from 'metalsmith-html-favicons';
import glob             from 'metalsmith-html-glob';
import linter           from 'metalsmith-html-linter';
import htmlMinifier     from 'metalsmith-html-minifier';
import relative         from 'metalsmith-html-relative';
import sri              from 'metalsmith-html-sri';
import htmlUnused       from 'metalsmith-html-unused';
import msIf       from 'metalsmith-if';
import include          from 'metalsmith-include-files';
import jquery           from 'metalsmith-jquery';
import linkChecker      from 'metalsmith-link-checker';
import mermaid          from 'metalsmith-mermaid';
import metaDirectory    from 'metalsmith-metadata-directory';
import multiCollections from 'metalsmith-multi-collections';
import openGraph        from 'metalsmith-open-graph';
import pagination       from 'metalsmith-pagination';
import paths            from 'metalsmith-paths';
import readingTime      from 'metalsmith-reading-time';
import renamer          from 'metalsmith-renamer';
import robots           from 'metalsmith-robots';
import shellcheck       from 'metalsmith-shellcheck';
import sitemap          from 'metalsmith-sitemap';
import tracer     from 'metalsmith-tracer';
import twitterCard      from 'metalsmith-twitter-card';
import uglify           from 'metalsmith-uglify';
import validate         from 'metalsmith-validate';
import vega             from 'metalsmith-vega';
import { minimatch } from 'minimatch';
import transliteration from 'transliteration';
import { createApi } from 'unsplash-js';

import customHelpers from './helpers/index.js';
import markedAlerts    from './lib/markedAlerts.js';
import hbtmd            from './lib/metalsmithHbtMd.js';
import jsonld           from './lib/metalsmithJsonld.js';
import { blogImage } from './lib/sharp.js';

// Register Handlebars helper libraries
helpers({
    handlebars: Handlebars
});
// Custom helpers last, so they override any of the above
Handlebars.registerHelper(customHelpers);

// Set up Unsplash SDK
const unsplash = createApi({
    accessKey: process.env.UNSPLASH_ACCESS_KEY ?? ''
});

/**
 * The file metadata that this build sets and reads.
 */
type SiteFile = MetalsmithTypes.File<{
    // Front matter
    title?: string;
    date: Date;
    description?: string;
    tags?: string[];
    image?: string;
    // Set by plugins
    originalPath?: string;
    permalink: string;
    paths: {dir: string; ext: string; href: string};
    excerpt?: {html: string; text: string};
    pageTitle?: unknown;
    pageDescription: string;
    imageAlt?: string | null;
    imageCredit?: string;
    imageSources?: string;
    thumb?: string;
    thumbSources?: string;
}>;

/**
 * The global metadata that this build reads.
 */
interface SiteMetadata {
    collections: Record<string, SiteFile[]>;
    blog_tags: Record<string, {title?: string} | undefined>;
    gravatar: {main: string};
    github?: {profile: {user: {html_url: string}}};
}

// @metalsmith/default-values' own types are broken, and don't allow default value functions
const defaultValues = defaultValuesUntyped as unknown as (options: {
    pattern?: string;
    defaults: Record<string, ((file: SiteFile) => unknown) | string | boolean>;
}[]) => MetalsmithTypes.Plugin;

// `--production` enables the slow optimizations and validations, such as minification and link checking
const prodBuild = util.parseArgs({
    options: {
        production: {type: 'boolean', default: false},
    },
}).values.production;
const prodDeploy = Boolean(process.env.NETLIFY) && process.env.CONTEXT === 'production';

const siteCharset     = 'utf-8';
const siteLanguage    = 'en-US';
const siteName        = 'Christian Emmer';
const siteURL         = process.env.NETLIFY && process.env.CONTEXT !== 'production' ? (process.env.DEPLOY_PRIME_URL ?? '') : (process.env.URL || 'https://emmer.dev');
const siteEmail       = 'emmercm@gmail.com';
const siteDescription = `Software engineer with ${Math.floor(DateTime.local().diff(DateTime.fromISO('2012-01-16'), 'years').years)}+ years of experience developing full-stack solutions in JavaScript, PHP, Go, Java, and Python.`;
const siteLogo        = '**/prologo1/logo3_Gray_Lighter.svg';
const blueskyHandle   = 'igir.io';
const twitterHandle   = 'emmercm';
const githubHandle    = 'emmercm';

const blogImageWidth = 720;
type ImageSize = [width: number, height: number];

const blogImageSizes: [ImageSize, ...ImageSize[]] = [
    blogImageWidth, // default
    blogImageWidth * 2,
    blogImageWidth * 1.5,
    blogImageWidth * 0.75,
    blogImageWidth * 0.5,
]
    .map((width): ImageSize => ([width, width/2])) as [ImageSize, ...ImageSize[]];
const blogImageThumbWidth = 290;
const blogImageThumbSizes: [ImageSize, ...ImageSize[]] = [
    blogImageThumbWidth, // default
    blogImageThumbWidth * 2,
    blogImageThumbWidth * 1.5,
    blogImageThumbWidth * 0.75,
    blogImageThumbWidth * 0.5,
]
    .toSorted((a, b) => a - b)
    .toReversed()
    .map((width): ImageSize => ([width*2, width])) as [ImageSize, ...ImageSize[]];

const vegaOptions = {
    vega: {
        background: 'transparent',
        width: 500,
        height: 500/2
    }
};

const slugify = (source: string): string => {
    let slug = transliteration.slugify(source.replaceAll(/['"]/g, ''));

    // linthtml id-class-no-ad (E010)
    const bannedWords = ['ad', 'banner', 'social'];
    bannedWords.forEach(bannedWord => {
        slug = slug.replace(new RegExp(`^${bannedWord}-|-${bannedWord}-|-${bannedWord}$`, 'g'), '');
    });

    return slug.trim();
};

const markdownRenderer = new marked.Renderer();
markdownRenderer.heading = (text, level, raw): string => {
    const title = raw
        .replaceAll(/<\/?[^>]+>/g, '')
        .replaceAll('"', '')
        // linthtml attr-no-unsafe-char (E004)
        .replaceAll(/[^\u{0}-\u{7F}]/gu, '')
        .trim();
    const slug = slugify(title);
    return `<h${level} id="${slug}">
        <a href="#${slug}" title="${title}" class="link" aria-hidden="true">
            <i class="fa-regular fa-hashtag"></i>
        </a>
        ${text}
        </h${level}>`;
};
markdownRenderer.table = (header, body): string => {
    if (body) {
        body = `<tbody>${body}</tbody>`;
    }
    return `<table class="table table-bordered table-striped">
        <thead class="table-dark">${header}</thead>
        ${body}
        </table>`;
};
// @metalsmith/markdown bundles its own copy of marked, so render with our own instance that has extensions
const markedInstance = new Marked(markedAlerts());
const markdownOptions = {
    render: (source: string, engineOptions: Parameters<typeof markedInstance.parse>[1]): string =>
        markedInstance.parse(source, engineOptions) as string,
    engineOptions: {
        renderer: markdownRenderer
    }
};

// Terminal-like languages, which get a window-like header and no line numbers
const unixShellLanguages = new Set(['shell', 'console']);
const windowsShellLanguages = new Set(['dos', 'bat', 'cmd', 'powershell', 'ps', 'ps1']);

// Syntax highlight code blocks - needs to happen after any plugins that render code blocks themselves, and before markdown
const highlightjsOptions = {
    aliases: {
        json: ['json5']
    },
    lineNumbers: {
        excludeLanguages: [...unixShellLanguages, ...windowsShellLanguages]
    },
};

/**
 * Wrap every metalsmith-highlightjs code block in a Bootstrap card, with a header that shows its language.
 * Needs to happen after markdown.
 */
const codeCards = (): MetalsmithTypes.Plugin => (files, metalsmith, done) => {
    metalsmith.match('**/*.html', Object.keys(files)).forEach(filename => {
        const file = files[filename] as SiteFile;
        const contents = file.contents.toString();
        if (!contents.includes('<pre class="hljs"')) {
            return;
        }
        file.contents = Buffer.from(contents.replaceAll(
            /<pre class="hljs"([^>]*)>([\s\S]*?)<\/pre>/g,
            (_match, attributes: string, code: string) => {
                // Already HTML-escaped by metalsmith-highlightjs
                const lang = / data-lang="([^"]*)"/.exec(attributes)?.[1] ?? '';

                let header: string;
                if (unixShellLanguages.has(lang)) {
                    header = `<div class="col">
<span class="text-mac-red">●</span>
<span class="text-mac-yellow">●</span>
<span class="text-mac-green">●</span>
</div>
<div class="col text-center">${lang}</div>
<div class="col"></div>`;
                } else if (windowsShellLanguages.has(lang)) {
                    header = `<div class="col">
<i class="fa-regular fa-rectangle-terminal"></i>
${lang}
</div>
<div class="col text-end">
<i class="fa-regular fa-hyphen"></i>
<i class="fa-regular fa-square"></i>
<i class="fa-regular fa-x"></i>
</div>`;
                } else {
                    header = `<div class="col">${lang}</div>`;
                }

                return '<div class="card pre-card">'
                    + `<div class="card-header row g-0 d-print-none justify-content-between py-2 px-3 fs-6 font-monospace">${header}</div>`
                    + `<pre class="hljs card-body"${attributes}>${code}</pre>`
                    + '</div>';
            }
        ));
    });
    done();
};

/**************************
 *                        *
 *     PROCESS IMAGES     *
 *                        *
 **************************/

await cache.metalsmith(tracer(Metalsmith(path.resolve())))
    .source(path.join('src', 'static', 'img', 'blog'))
    .destination('build-img-blog')
    .clean(true)

    // Create static/img/blog/default.*
    .use(include({
        directories: {
            '': [path.join('src', siteLogo)]
        }
    }))
    .use(renamer({
        siteLogo: {
            pattern: siteLogo.split('/').pop() ?? '',
            rename: file => `default.${file.split('.').pop()}`
        }
    }))

    // Ignore files that can't be processed
    .use(remove(['*.@(psd|xcf)']))

    // Process blog images
    .use(copy({
        pattern: '*',
        transform: filename => filename.replace(/\.([^.]+)$/, '-thumb.$1')
    }))
    // TODO(cemmer): responsive image sizes
    .use(blogImage('**/!(*-thumb).*', blogImageSizes[0][0]*2, blogImageSizes[0][1]*2, prodBuild))
    .use(blogImage('**/*-thumb.*', blogImageThumbSizes[0][0]*2, blogImageThumbSizes[0][1]*2, prodBuild))
    .build();

/*********************
 *                   *
 *     BUILD CSS     *
 *                   *
 *********************/

await cache.metalsmith(tracer(Metalsmith(path.resolve())))
    .source(path.join('src', 'static', 'css'))
    .destination('build-css')
    .clean(true)

    // Compile Sass files
    // Note: @metalsmith/sass' types incorrectly require `entries`
    .use(sass({
        style: 'expanded'
    } as Parameters<typeof sass>[0]))

    // Run autoprefixer on CSS files
    .use(postcss({
        plugins: {
            'autoprefixer': {}
        }
    }))
    .build();

/**********************
 *                    *
 *     MAIN BUILD     *
 *                    *
 **********************/

tracer(Metalsmith(path.resolve()))
    // Files from cached builds above
    .use(remove([
        'static/css/**',
        'static/img/blog/**',
    ]))
    .use(include({
        directories: {
            'static/css': ['build-css/**'],
            'static/img/blog': ['build-img-blog/**']
        }
    }))

    /***********************
     *                     *
     *     SETUP INPUT     *
     *                     *
     ***********************/

    // Global variables available in layouts
    .metadata({
        sitecharset: siteCharset,
        sitelanguage: siteLanguage,
        sitename: siteName,
        siteurl: siteURL,
        sitedescription: siteDescription,
        sitelogo: siteLogo,
        blueskyhandle: `@${blueskyHandle}`
    })

    // Add all env vars to global metadata
    .env(process.env as Record<string, string>)

    // Load metadata files
    .use(metaDirectory({
        directory: "./src/data/*.yml"
    }))

    // Load GitHub information
    .use(msIf(prodBuild, githubProfile({
        username: githubHandle,
        authorization: {
            username: githubHandle,
            token: process.env.GITHUB_PERSONAL_ACCESS_TOKEN
        }
    })))

    // Load Gravatar URL
    .use(gravatar({
        options: {
            protocol: 'https'
        },
        avatars: {
            main: siteEmail
        }
    }))

    // Set source directory
    .source('./src')

    // Ignore junk files
    .ignore([
        '**/.*',
        '**/*.json',
        '**/*.rsls*'
    ])

    // Ignore draft files
    .use(drafts())

    .use((files, _metalsmith, done) => {
        Object.keys(files).forEach((filename) => (files[filename] as SiteFile).originalPath = filename);
        done();
    })

    // Lowercase extensions
    .use(renamer({
        lowercase: {
            pattern: '**/*.*',
            rename: file => {
                const split = file.split('.');
                return `${split.slice(0, -1).join('.')}.${(split.at(-1) ?? '').toLowerCase()}`;
            }
        }
    }))

    // Validate required metadata
    .use(validate([
        {
            pattern: 'blog/*.md',
            metadata: {
                title: true,
                date: {
                    exists: true,
                    pattern: (value): boolean => value instanceof Date
                        && !Number.isNaN(value.getTime())
                        && (value.getTime() - Date.now()) < 24 * 60 * 60 * 1000 // not more than 1 day in the future
                }
            }
        }
    ]))

    // Lint bash code blocks
    .use(shellcheck())

    // Load external YAML files into page metadata
    .use(dataLoader({
        removeSource: true
    }))

    /**************************
     *                        *
     *     PROCESS IMAGES     *
     *                        *
     **************************/

    // Transform Unsplash image pages into CDN URLs
    .use((files, _metalsmith, done) => {
        const htmlFiles = Object.keys(files)
            .filter(filename => (files[filename] as SiteFile).image?.includes('unsplash.com'));
        async.eachLimit(htmlFiles, 5, async (filename: string) => {
            const file = files[filename] as SiteFile;
            const original = file.image ?? '';
            const photoId = original
                .replace(/.*unsplash\.com\/photos\/([^/?]+).*/, '$1')
                .replace(/.*source\.unsplash\.com\/([^/?]+).*/, '$1');
            // if (prodBuild) {
                const result = await unsplash.GET('/photos/{assetSlug}', {
                    params: { path: { assetSlug: photoId } }
                });
                if (result.error) {
                    throw new Error(`Failed to fetch ${original}: ${result.error.errors.join(', ')}`);
                }
                const photo = result.data;
                const imgixParameters = '&auto=format&q=80&cs=srgb&fit=crop&crop=entropy';
                const imageUrlGenerator = (width: number, height: number): string => `${photo.urls.raw}${imgixParameters}&w=${width}&h=${height}`;
                const utmParameters = '?utm_source=emmer-dev&utm_medium=referral';
                // unsplash-js v8's OpenAPI types omit `alt_description`, but the API still returns it
                file.imageAlt = (photo as typeof photo & { alt_description?: string | null }).alt_description;
                file.imageCredit = `Photo by <a href="${photo.user.links.html}${utmParameters}">${photo.user.name}</a> on <a href="${photo.links.html}${utmParameters}">Unsplash</a>`;
            // } else {
            //     imageUrlGenerator = (width, height) => `https://source.unsplash.com/${photoId}/${width}x${height}`;
            //     files[filename].imageCredit = `Photo on <a href="${original}">Unsplash</a>`
            // }
            const imageSourceGenerator = (imageSizes: ImageSize[], maxWidth: number): string => {
                const srcset = imageSizes
                    .toSorted((res1, res2) => res1[0] - res2[0]) // ascending
                    .map(resolution => `${imageUrlGenerator(resolution[0], resolution[1])} ${resolution[0]}w`)
                    .join(', ');
                // TODO(cemmer): use <img sizes="auto" loading="lazy"> when it has better support
                // This pixel density strategy is borrowed from Medium's primary article image
                const sizes = [4, 3, 2.5, 2]
                    .flatMap((dppx) => ([
                        `(min-resolution: ${dppx}dppx) and (max-width: ${maxWidth}px) ${100/dppx*2}vw`,
                        `(-webkit-min-device-pixel-ratio: ${dppx}) and (max-width: ${maxWidth}px) ${100/dppx*2}vw`,
                    ]))
                    .join(', ')
                return `<source srcset="${srcset}" sizes="${sizes}, ${maxWidth}px">`;
            };
            file.image = imageUrlGenerator(blogImageSizes[0][0], blogImageSizes[0][1]);
            file.imageSources = imageSourceGenerator(blogImageSizes, blogImageWidth);
            file.thumb = imageUrlGenerator(blogImageThumbSizes[0][0], blogImageThumbSizes[0][1]);
            // TODO(cemmer): this doesn't work quite right for thumbnails
            file.thumbSources = imageSourceGenerator(blogImageThumbSizes, blogImageThumbWidth);
        }, (err) => {
            done(err ?? undefined);
        });
    })

    /***********************
     *                     *
     *     BUILD PAGES     *
     *                     *
     ***********************/

    // Find Handlebars partials
    .use(discoverPartials({
        directory: 'layouts/partials'
    }))

    // Generate collections of pages from folders - before any markdown conversion, and before permalinks() moves them
    .use(collections({
        blog: {
            pattern: 'blog/*.md',
            sort: (a: SiteFile, b: SiteFile) => Math.sign(DateTime.fromJSDate(b.date).toMillis() - DateTime.fromJSDate(a.date).toMillis()) as -1 | 0 | 1,
        }
    }))
    .use(collectionMeta({
        blog: {
            pageHeader: true,
            pageFooter: true
        }
    }))

    // Move pages to separate index.html inside folders
    .use(permalinks({
        match: '**/*.md',
        directoryIndex: 'index.md',
        slug: slugify,
        linksets: [
            {
                match: { collection: 'blog' },
                pattern: 'blog/:title'
            }
        ]
    }))
    .use((files, _metalsmith, done) => {
        // TODO(cemmer): remove when https://github.com/metalsmith/permalinks/pull/145 releases
        Object.keys(files).forEach(filename => {
            const file = files[filename] as SiteFile;
            if (filename.includes('\0')) {
                file.permalink = file.permalink.replaceAll('\u{0}', '.');
                files[filename.replaceAll('\u{0}', '.')] = file;
                // eslint-disable-next-line @typescript-eslint/no-dynamic-delete -- Metalsmith files are a dictionary
                delete files[filename];
            }
        });
        done();
    })

    // Add a "paths" object to each file's metadata - after permalinks() moves them
    .use(paths({
        property: 'paths',
        directoryIndex: 'index.md'
    }))

    .use((files, metalsmith, done) => {
        const markdownFilenames = metalsmith.match('**/*.md', Object.keys(files));

        // Validate markdown file naming
        const pathMismatches = markdownFilenames
            .map((filename) => {
                const file = files[filename] as SiteFile;
                const permanentPath = `${file.paths.dir || 'index'}${file.paths.ext}`
                if (file.originalPath !== permanentPath) {
                    return `'${file.originalPath}' != '${permanentPath}'`;
                }
                return undefined;
            })
            .filter(Boolean);
        if (pathMismatches.length > 0) {
            done(new Error(`Some blog articles are named incorrectly:\n${pathMismatches.map((err) => `  ${err}`).join('\n')}`));
            return;
        }

        // Validate markdown content
        const illegalContents = markdownFilenames
            .map((filename) => {
                const file = files[filename] as SiteFile;
                const illegalMatches = /([ʹʺʻʼʽˈ˝ˮ‘’‛“”„‟′″‵‶])/.exec(file.contents.toString());
                if (illegalMatches !== null) {
                    return `${filename}: ${illegalMatches.slice(1).join(', ')}`;
                }
                return undefined;
            })
            .filter(Boolean);
        if (illegalContents.length > 0) {
            done(new Error(`Some blog articles have illegal content:\n${illegalContents.map((err) => `  ${err} `).join('\n')}`));
            return;
        }

        done();
    })

    // Find images for pages
    // eslint-disable-next-line @typescript-eslint/promise-function-async
    .use((files, metalsmith, done) => defaultValues([
        {
            pattern: '**/*.@(html|md)',
            defaults: {
                image: (file): string | undefined => {
                    const basenameWithoutExt = file.paths.dir
                        .replace(/\/index\.[a-z]+$/, '')
                        .split('/').pop()
                        ?.replace(/\.[a-z]+$/, '');
                    return metalsmith.match(`static/img/{**/,}${basenameWithoutExt}.*`, Object.keys(files)).at(0)
                        ?.replace(/^/, '/');
                },
                thumb: (file): string | undefined => {
                    const basenameWithoutExt = file.paths.dir
                        .replace(/\/index\.[a-z]+$/, '')
                        .split('/').pop()
                        ?.replace(/\.[a-z]+$/, '');
                    return metalsmith.match(`static/img/{**/,}${basenameWithoutExt}-thumb.*`, Object.keys(files)).at(0)
                        ?.replace(/^/, '/');
                }
            }
        }
    ])(files, metalsmith, done))

    // Render blog article partials (same as below) first so excerpts can be parsed before being referenced on other pages
    .use(branch('blog/*/*.md')
        // Default some sparse metadata
        .use(defaultValues([{
            pattern: '**/*',
            defaults: {
                updated: (file): Date => file.date
            }
        }]))
        // Render the files
        .use(hbtmd(Handlebars))
        .use(mermaid())
        .use(vega(vegaOptions))
        .use(highlightjs(highlightjsOptions))
        .use(markdown(markdownOptions))
        .use(codeCards())
        // Extract first paragraph as an excerpt and then change the page description (needs to happen after metalsmith-markdown)
        .use(excerpts({multipleFormats: true}))
        .use(except('pageDescription'))
        .use(defaultValues([{
            pattern: '**/*',
            defaults: {
                pageDescription: (file): string | undefined => file.excerpt?.text.replaceAll(/\s+/g, ' ')
            }
        }]))
        // Use excerpt for RSS feed
        .use(feed({
            // metalsmith-feed
            collection: 'blog',
            limit: 20,
            destination: 'blog/rss.xml',
            // https://www.npmjs.com/package/rss#itemoptions
            preprocess: (file) => {
                const siteFile = file as SiteFile;
                //if (file.related_ignore) {
                //    return undefined;
                //}
                return {
                    ...siteFile,
                    url: new URL(siteFile.permalink, siteURL).toString(),
                    description: siteFile.pageDescription,
                    categories: siteFile.tags,
                    author: undefined, // undocumented & unneeded, will default to `author` below
                };
            },
            // https://www.npmjs.com/package/rss#feedoptions
            title: siteName,
            description: siteDescription,
            author: siteName,
            site_url: siteURL,
        }))
        // Estimate pages' reading times
        .use(readingTime())
    )
    .use(branch('blog/*/*.html')
        // Automatically add {{>blog_crosspost}} partials
        .use((files, _metalsmith, done) => {
            Object.keys(files)
                .forEach(filename => {
                    const file = files[filename] as SiteFile;
                    const $ = cheerio.load(file.contents.toString(), {}, false);
                    let modified = false as boolean;
                    $('a')
                        .each((_, elem) => {
                            const $elem = $(elem);
                            const href = $elem.attr('href') ?? '';
                            if (!/^\/?blog\/(?!tag\/).+?$/.test(href)) {
                                return;
                            }
                            modified = true;
                            const textToAdd = `\n{{>blog_crosspost path="${href.replaceAll(/^\/+|\/+$/g, '')}"}}`;
                            // If the link is within an <li>, append the content at the end
                            const $li = $elem
                                .parents('li')
                                .first()
                                .append(textToAdd);
                            if ($li.length > 0) {
                                return;
                            }
                            // Otherwise, find the block-level element that we're inside of and append the content after
                            const $firstParent = $elem
                                .parents('h1, h2, h3, h4, h5, h6, p, div, table')
                                .first();
                            const $nextSibling = $firstParent
                                .nextAll(':not(blockquote, ol, pre, ul, .pre-card)')
                                .first();
                            if ($nextSibling.length > 0) {
                                $nextSibling.before(textToAdd)
                            } else {
                                $firstParent.after(textToAdd);
                            }
                        });
                    if (modified) {
                        file.contents = Buffer.from($.html().replaceAll('{{&gt;', '{{>'));
                    }
                });
            done();
        })
        .use(hbtmd(Handlebars, { pattern: '**/*' }))
    )

    // Generate and render paginated blog index partials
    .use(multiCollections({
        pattern: 'blog/**',
        key: 'tags',
        collection: 'blog/tag/{val}',
        settings: {
            sort: (a: SiteFile, b: SiteFile) => Math.sign(DateTime.fromJSDate(b.date).toMillis() - DateTime.fromJSDate(a.date).toMillis()) as -1 | 0 | 1,
        }
    }))
    .use((files, metalsmith, done) => {
        const collections = (metalsmith.metadata() as SiteMetadata).collections;
        const options = Object.keys(collections).reduce<Parameters<typeof pagination>[0]>((acc, val) => {
            const tag = val.split('/').length > 1 ? val.split('/').pop() : null;
            const blogTags = (metalsmith.metadata() as SiteMetadata).blog_tags;
            const tagTitle = tag ? blogTags[tag]?.title : null;
            acc[`collections['${val}']`] = {
                groupBy: val === 'blog' ? (file: SiteFile): number => file.date.getFullYear() : undefined,
                perPage: 100,
                first: path.join(val, 'index.html'),
                noPageOne: true,
                path: path.join(
                    val,
                    val === 'blog' ? 'year': 'page',
                    ':name',
                    'index.html'
                ),
                pageMetadata: {
                    collection: [],
                    priority: 0.9,
                    pageSize: 'lg',
                    pageTitle: `Blog${tagTitle ? ` - ${tagTitle}` : ''} | ${siteName}`,
                    title: tagTitle,
                    description: `A collection of personal blog articles${tagTitle ? ` on ${tagTitle}` : ''}.`
                },
                layout: 'blog_index.hbs'
            };
            return acc;
        }, {});
        void pagination(options)(files, metalsmith, done);
    })
    .use(branch('blog/{tag/**/,year/*/,}index.html')
        // Re-run some above plugins
        .use(paths({
            property: 'paths',
            directoryIndex: 'index.html'
        }))
        // Render the partial
        .use(layouts({
            transform: 'handlebars',
            pattern: '**'
        }))
        .use(except('layout'))
    )

    // Add schema.org structured data
    // eslint-disable-next-line @typescript-eslint/promise-function-async
    .use((files, metalsmith, done) => jsonld(siteURL, {
        defaults: [
            {
                '@context': 'http://schema.org',
                '@type': 'WebSite',
                '@id': `${siteURL}/#website`,
                url: siteURL,
                name: siteName,
                description: siteDescription,
                publisher: {
                    '@id': `${siteURL}/#organization`
                },
                inLanguage: siteLanguage
            },
            {
                '@context': 'http://schema.org',
                '@type': 'ImageObject',
                '@id': `${siteURL}/#logo`,
                url: `${siteURL}/android-chrome-512x512.png` // metalsmith-html-favicons
            },
            // {
            //     '@context': 'http://schema.org',
            //     '@type': 'WebPage',
            //     // TODO: @id
            //     isPartOf: {
            //         '@id': `${siteURL}/#website`
            //     },
            //     // TODO
            //     url: 'url',
            //     name: 'title',
            //     description: 'excerpt',
            //     inLanguage: siteLanguage
            // },
            {
                '@context': 'http://schema.org',
                '@type': 'Organization',
                '@id': `${siteURL}/#organization`,
                name: siteName,
                description: siteDescription,
                logo: {
                    '@id': `${siteURL}/#logo`
                }
            },
            {
                '@context': 'http://schema.org',
                '@type': 'Person',
                '@id': `${siteURL}/#person`,
                name: siteName,
                description: siteDescription,
                image: `${(metalsmith.metadata() as SiteMetadata).gravatar.main}?s=512`,
                url: siteURL,
                sameAs: [
                    (metalsmith.metadata() as SiteMetadata).github?.profile.user.html_url ?? null,
                    `https://bsky.app/profile/${blueskyHandle}`,
                    'https://www.linkedin.com/in/emmercm/'
                ].filter(Boolean)
            }
        ],
        collections: {
            blog: [
                {
                    '@context': 'http://schema.org',
                    '@type': 'BlogPosting',
                    publisher: {
                        '@id': `${siteURL}/#organization`
                    },
                    author: {
                        '@id': `${siteURL}/#person`
                    },
                    inLanguage: siteLanguage,
                    // Things to get from frontmatter
                    url: 'url',
                    mainEntityOfPage: 'url', // TODO: @id /#webpage
                    name: 'title',
                    headline: 'title',
                    description: 'pageDescription', // metalsmith-excerpts
                    image: 'image',
                    thumbnail: 'thumb',
                    keywords: 'tags',
                    dateCreated: 'date',
                    datePublished: 'date',
                    dateModified: 'updated'
                }
            ]
        }
    })(files, metalsmith, done))

    // Add default page metadata
    .use(defaultValues([{
        pattern: '**/*.@(html|md)',
        defaults: {
            // Metadata
            description: (file): string => file.description || siteDescription,
            pageTitle: (file): unknown => {
                // Leave non-strings alone
                if (file.pageTitle && typeof file.pageTitle !== 'string') {
                    return file.pageTitle
                }
                // Assemble string
                let pageTitle = '';
                if (file.title) {
                    if (pageTitle) {
                        pageTitle += ' - ';
                    }
                    pageTitle += `${file.title} | `;
                }
                pageTitle += siteName;
                return pageTitle;
            },
            pageDescription: (file): string => file.description || siteDescription,
            // Style
            pageContainer: true
        }
    }]))

    // Process handlebars templating inside markdown
    .use(hbtmd(Handlebars))

    // Convert markdown to HTML
    .use(mermaid())
    .use(vega(vegaOptions))
    .use(highlightjs(highlightjsOptions))
    .use(markdown(markdownOptions))
    .use(codeCards())

    // Find related files
    .use(related({
        maxRelated: 6
    }))

    // Use Handlebars templating
    .use(layouts({
        transform: 'handlebars',
        pattern: '**/*.html',
        default: 'page.hbs'
    }))

    // Add favicons and web manifests
    .use(favicons({
        icon: siteLogo,
        favicons: {
            appName: siteName,
            appDescription: siteDescription,
            developerName: siteName,
            developerURL: siteURL,
            theme_color: '#343a40', // $dark
            start_url: siteURL,
        },
    }))

    // Change all links with a protocol (external) to be target="_blank"
    .use(jquery('**/*.html', $ => {
        $('a[href*="://"]').attr('target', '_blank');
        $('a[target="_blank"]').each((_i, elem) => {
            $(elem).attr('rel', 'noopener');
            if($(elem).children().length === 0 ||
                ($(elem).children().length === 1 && $(elem).children().first().prop('tagName') === 'CODE')) {
                    const immediateText = $(elem).contents().not($(elem).children()).text();
                    $(elem).html(`${$(elem).html()}${immediateText ? ' ' : ''}<i class="fa-regular fa-external-link fa-xs"></i>`);
                }
        });
    }))

    /**********************************
     *                                *
     *     INCLUDE EXTERNAL FILES     *
     *                                *
     **********************************/

    .use(include({
        directories: {
            'static/css': [
                // ***** Un-minified files that can be concatenated *****
            ],
            'static/js/vendor': [
                // ***** Un-minified files that can be concatenated *****
                // TODO(cemmer): rewrite local JS to eliminate jQuery
                './node_modules/jquery/dist/jquery.slim.js',
                // TODO(cemmer): only grab the needed module files (requires a bundler?)
                './node_modules/bootstrap/dist/js/bootstrap.js',
                // TODO(cemmer): this JS replaces tags with SVGs inline, maybe run it through Puppeteer as a build step?
                './node_modules/@fortawesome/fontawesome-pro/js/fontawesome.js',
                './node_modules/@fortawesome/fontawesome-pro/js/brands.js',
                './node_modules/@fortawesome/fontawesome-pro/js/light.js',
                './node_modules/@fortawesome/fontawesome-pro/js/regular.js',
            ],
            'static/webfonts': []
        }
    }))

    /*****************************************
     *                                       *
     *     EXPAND AND CONCATENATE OUTPUT     *
     *                                       *
     *****************************************/

    // Concatenate all JS (non-vendor first so they appear last)
    .use(concat({
        files: '**/!(vendor)*/*.js',
        output: 'static/js/non-vendor.js'
    }))
    .use(concat({
        files: '**/*.js',
        output: 'static/js/scripts.js'
    }))

    // Concatenate all CSS
    .use(concat({
        files: '**/*.css',
        output: 'static/css/styles.css'
    }))

    /******************************
     *                            *
     *     COMPRESS RESOURCES     *
     *                            *
     ******************************/

    // Prod: minify JavaScript
    .use(msIf(prodBuild, uglify({
        removeOriginal: true,
        uglify: {
            sourceMap: false
        }
    })))

    // Remove unused CSS
    // Note: metalsmith-css-unused's types incorrectly require options that it sets itself
    .use(msIf(prodBuild, cssUnused({
        purgecss: {
            safelist: [
                // Bootstrap 5 JavaScript
                // /\.carousel-.+/,
                'collapse', 'collapsing', 'collapsed',
                // /\.modal-.+/,
                /.*\.show/, /.*\.fade/
            ]
        }
    } as Parameters<typeof cssUnused>[0])))

    // Prod: minify CSS
    .use(msIf(prodBuild, postcss({
        plugins: {
            'cssnano': {}
        }
    })))
    .use(msIf(prodBuild, renamer({
        css: {
            pattern: '**/*.css',
            rename: file => file.replace(/\.css$/, '.min.css')
        }
    })))

    // Add subresource integrity attributes (after minification) (can require internet connection)
    .use(msIf(prodBuild, sri({
        ignoreResources: [
            'fonts.googleapis.com/css',
            'googletagmanager.com/gtag/js',
            'platform.twitter.com/widgets.js'
        ]
    })))

    /************************************
     *                                  *
     *     PROCESS LINKED RESOURCES     *
     *                                  *
     ************************************/

    // Process glob wildcards in href= and src=
    .use(glob())

    // Resolve all local links to relative links
    .use(relative())

    // Remove unused files
    // TODO: Remove unused images before metalsmith-sharp?
    .use(msIf(prodBuild, htmlUnused({
        pattern: `**/*.@(${[
                'css', 'js',
                'ai', 'bmp', 'gif', 'jpg', 'jpeg', 'png', 'svg', 'tif', 'tiff', 'webp',
                'csv', 'json', 'tsv', 'xml', 'yml',
                'doc', 'docx', 'pdf', 'ppt', 'pptx', 'xls', 'xlsx'
            ].join('|')})`,
    })))

    /***************************
     *                         *
     *     ADD SOCIAL TAGS     *
     *                         *
     ***************************/

    // Add Facebook OpenGraph meta tags
    .use(msIf(prodBuild, openGraph({
        pattern: '{*,blog/*,blog/[0-9]*/index}.html',
        sitename: siteName,
        siteurl: siteURL,
        image: '.og-image'
    })))
    .use(msIf(prodBuild, openGraph({
        pattern: 'blog/!([0-9]*)/index.html',
        sitetype: 'article',
        sitename: siteName,
        siteurl: siteURL,
        image: '.og-image'
    })))

    // Add Twitter meta
    // eslint-disable-next-line @typescript-eslint/promise-function-async
    .use((files, metalsmith, done) => defaultValues([{
        pattern: '**/*.html',
        defaults: {
            twitter: (file): {title: string; description: string; image?: string} => {
                const meta: {title: string; description: string; image?: string} = {
                    // TODO: get rid of .replace()s
                    //  https://github.com/vitaliy-bobrov/metalsmith-twitter-card/issues/2
                    title: String(file.pageTitle)
                        .replace(/^\./, '&#46;')
                        .replace(/^#/, '&#35;'),
                    description: file.pageDescription
                        .replace(/^\./, '&#46;')
                        .replace(/^#/, '&#35;')
                };
                // TODO: change this to '.og-image'
                //  https://github.com/vitaliy-bobrov/metalsmith-twitter-card/issues/3
                if(file.image && !file.image.includes('://')) {
                    meta.image = Object.keys(files)
                        .find(minimatch.filter(file.image.replace(/^\/+/, '')));
                }
                return meta;
            }
        }
    }])(files, metalsmith, done))
    .use(twitterCard({
        // TODO: Homepage entity decoding is screwed up
        siteurl: siteURL,
        card: 'summary_large_image',
        site: `@${twitterHandle}`,
        creator: `@${twitterHandle}`
    }))

    /*********************************
     *                               *
     *     ALTER & COMPRESS HTML     *
     *                               *
     *********************************/

    // Fix Cheerio-mangled attribute values
    // .use(jquery('**/*.html', $ => {
    //     $('*').each((i, elem) => {
    //         Object.keys(elem.attribs)
    //             .forEach(attribute => $(elem).attr(attribute, he.decode(elem.attribs[attribute])));
    //     });
    // }, {decodeEntities: false}))

    // Fix Windows path separator URLs
    // TODO: Figure out what plugins are doing this
    .use(jquery('**/*.html', $ => {
        $('a[href*="://"]').each((_i, elem) => {
            $(elem).attr('href', ($(elem).attr('href') ?? '').replaceAll('\\', '/'));
            $(elem).attr('href', ($(elem).attr('href') ?? '').replaceAll('%5C', '%2F'));
        });
    }))

    // Prod: minify HTML
    .use(msIf(prodBuild, htmlMinifier({
        minifierOptions: {
            // Fix metalsmith-html-minifier defaults
            removeAttributeQuotes: false,
            // Fix html-minifier defaults
            decodeEntities: true, // needed for double quotes inside attribute values
            // Additional minification rules
            minifyCSS: true,
            minifyJS: true,
            quoteCharacter: '"',
            removeScriptTypeAttributes: true,
            removeStyleLinkTypeAttributes: true
        }
    })))

    /****************************
     *                          *
     *     GENERATE SITEMAP     *
     *                          *
     ****************************/

    // Ignore non-HTML pages that will get included again later
    .use(remove([
        '**/google{*/,}*.html'
    ]))

    // Generate a sitemap
    .use(sitemap({
        hostname: siteURL,
        omitIndex: true,
        modifiedProperty: 'updated'
    }))

    /*********************
     *                   *
     *     RUN TESTS     *
     *                   *
     *********************/

    // Lint HTML
    .use(msIf(prodBuild, linter()))

    // Ensure no broken links
    .use(msIf(prodBuild, linkChecker({
        attempts: 3,
        ignore: [
            // Anti-bot 403
            'discogs.com',
            'hackernoon.com',
            'linux.die.net',
            'pixabay.com',
            'mysql.com',
            'qbittorrent.org',
            'mitpress.mit.edu',
            'npmjs.com',
            'fvue.nl',
            'patreon.com',
            'news.ycombinator.com',
            'boardgamegeek.com',
            'cygwin.com',
            'pmi.org',
            'zsh.sourceforge.io',
            'validator.w3.org',
            'defaults-write.com',
            'oreilly.com',
            'postalmuseum.si.edu',
            'insider-gaming.com',
            // Anti-bot 404
            'fonts.gstatic.com$',
            'support.google.com',
            'twitter.com',
            // Anti-bot 406
            'last.fm',
            // Anti-bot 429 rate limiting
            'bsky.app',
            'github.com',
            'instagram.com',
            'linkedin.com',
            'web.archive.org',
            'unsplash.com',
            // Anti-bot ECONNREFUSED
            'tldp.org',
            // Anti-bot timeouts
            'usnews.com',
            // Temporary?
            'console.cloud.google.com',
            'gitpkg.vercel.app',
            'mywiki.wooledge.org',
            'groovy-lang.org',
            'hodgkins.io',
            'team358.org',
            'gnu.org',
            'quay.io',
            'cloud.google.com'
        ]
    })))

    /***********************
     *                     *
     *     FINAL BUILD     *
     *                     *
     ***********************/

    // Include raw Google ownership verification file
    .use(include({
        directories: {
            '': ['./src/google*.html']
        }
    }))

    // Generate robots.txt
    .use(robots({
        disallow: prodDeploy ? [] : ['/'],
        sitemap: `${siteURL}/sitemap.xml`
    }))
    .use((files, _metalsmith, done) => {
        // https://github.com/woodyrew/metalsmith-robots/issues/3
        const robotsFile = files['robots.txt'] as MetalsmithTypes.File;
        robotsFile.contents = Buffer.from(robotsFile.contents.toString().replace(/^Disallow: ([^*/])/m, 'Disallow: /$1'));
        done();
    })

    // Set destination directory
    .destination('./build')

    // Clean destination
    .clean(true)

    // Build
    .build((err) => {
        if (err) {
            throw err;
        }
    });
