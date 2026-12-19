# [https://emmer.dev](https://emmer.dev)

## Dependencies

This website is built with [Node.js](https://nodejs.org), with the specific version pinned in `.node-version`, managed by [`mise`](https://mise.jdx.dev/). `mise` ignores `.node-version` by default, so enable it once:

```shell
mise settings add idiomatic_version_file_enable_tools node
mise install
```

Dependencies are managed by [`npm`](https://www.npmjs.com/):

```shell
npm install
```

## Building

This website is built with [Node.js](https://nodejs.org):

```shell
npm start -- --production
```

Omit the `--production` flag to skip slow steps such as minification and link checking:

```shell
npm start
```

The resulting `build` directory contains the output, similar to:

```text
build
├── index.html
└── static
    ├── css
    │   └── styles.css
    ├── img
    └── js
        └── scripts.js
```

## Deploying

This website is set up to be hosted with [Netlify](https://www.netlify.com/). They have a very detailed [blog article](https://www.netlify.com/blog/2015/12/08/a-step-by-step-guide-metalsmith-on-netlify/) on how to get started with Metalsmith.
