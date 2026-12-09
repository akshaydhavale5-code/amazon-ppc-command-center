import fs from 'node:fs';
import path from 'node:path';
import * as esbuild from 'esbuild';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import tailwindConfig from '../tailwind.config.js';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const assetsDir = path.join(distDir, 'assets');

export async function buildApp({ minify = true } = {}) {
  fs.mkdirSync(assetsDir, { recursive: true });

  // 1. Compile Tailwind CSS v3 via pure-JS PostCSS (zero .node native binaries)
  const cssInput = fs.readFileSync(path.join(rootDir, 'src', 'index.css'), 'utf8');
  const cssResult = await postcss([tailwindcss(tailwindConfig)]).process(cssInput, {
    from: path.join(rootDir, 'src', 'index.css'),
    to: path.join(assetsDir, 'app.css'),
  });
  fs.writeFileSync(path.join(assetsDir, 'app.css'), cssResult.css, 'utf8');

  // 2. Bundle React + TypeScript via esbuild.exe (skip CSS since PostCSS compiles it above)
  await esbuild.build({
    entryPoints: [path.join(rootDir, 'src', 'main.tsx')],
    bundle: true,
    minify,
    sourcemap: !minify,
    format: 'esm',
    target: ['es2020'],
    outfile: path.join(assetsDir, 'app.js'),
    define: {
      'process.env.NODE_ENV': JSON.stringify(minify ? 'production' : 'development'),
    },
    jsx: 'automatic',
    plugins: [
      {
        name: 'ignore-css-imports',
        setup(build) {
          build.onResolve({ filter: /\.css$/ }, (args) => ({
            path: args.path,
            namespace: 'ignore-css',
          }));
          build.onLoad({ filter: /.*/, namespace: 'ignore-css' }, () => ({
            contents: '',
            loader: 'js',
          }));
        },
      },
    ],
  });

  // 3. Emit dist/index.html using relative paths so GitHub Pages subpath & localhost both work
  const rawHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  const builtHtml = rawHtml
    .replace(
      '</head>',
      '  <link rel="stylesheet" href="./assets/app.css" />\n  </head>'
    )
    .replace(
      '<script type="module" src="/src/main.tsx"></script>',
      '<script type="module" src="./assets/app.js"></script>'
    );

  fs.writeFileSync(path.join(distDir, 'index.html'), builtHtml, 'utf8');
  console.log('Built dist/index.html, dist/assets/app.js, dist/assets/app.css');
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('build.mjs')) {
  buildApp({ minify: true }).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
