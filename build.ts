import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { minify } from 'html-minifier-terser';
import { bundle } from 'lightningcss';
import { build as buildJs, transform as transformJs } from 'esbuild';
import type { BuildOptions, TransformOptions } from 'esbuild';
import type { BlogPost, LangDict, TermsVersion } from './src/types.ts';

/* Import page renderers */
import { render as renderIndex } from './src/pages/index.ts';
import { render as renderStore } from './src/pages/store.ts';
import { fetchPosts as fetchBlogPosts, render as renderBlog } from './src/pages/blog/blog.ts';
import { renderFullPagePost as renderBlogPost } from './src/pages/blog/full.ts';
import { render as renderLegal } from './src/pages/legal.ts';
import { render as renderPanel } from './src/pages/panel.ts';
import { render as renderPanelDownloads } from './src/pages/panel/downloads.ts';
import { render as renderPanelLicenses } from './src/pages/panel/licenses.ts';
import { render as renderPanelAdmin } from './src/pages/panel/admin.ts';
import { render as renderPanelProfile } from './src/pages/panel/user_profile.ts';
import { render as render404 } from './src/pages/errors/404.ts';
import { render as renderDigitalId } from './src/pages/digital_id.ts';

const MINIFY_OPTIONS = {
    collapseWhitespace: true,
    removeComments: true,
    removeRedundantAttributes: true,
    minifyCSS: true,
    minifyJS: true
};

const TERM_DOCUMENTS = {
    terms_of_service: 'terms_of_service.md',
    terms_of_sale: 'terms_of_sale.md',
    privacy_policy: 'privacy_policy.md'
} as const;

const LOCAL_URL = 'http://localhost:17070';
const PROD_URL = 'https://panel.niwer.dev';

let resolvedUrlPromise: Promise<string> | null = null;

function getApiBaseUrl() {
    if (process.env.API_BASE_URL) return Promise.resolve(process.env.API_BASE_URL);
    if (!resolvedUrlPromise) {
        resolvedUrlPromise = (async () => {
            try {
                // Probe localhost with a short 500ms timeout
                const response = await fetch(LOCAL_URL, { // TODO: Use a lightweight endpoint like `${LOCAL_URL}/health`
                    method: 'HEAD',
                    signal: AbortSignal.timeout(500),
                });

                if (response) return LOCAL_URL; // Any HTTP response proves the local server is running
            } catch {
                // Network error (ECONNREFUSED) or timeout means localhost isn't running
            }

            return PROD_URL;
        })();
    }

    return resolvedUrlPromise;
}

const API_BASE_URL = await getApiBaseUrl();

const BUILD_CONTEXT = Object.freeze({
    apiBaseUrl: API_BASE_URL
});

const PAGES: PageDefinition[] = [
    { file: 'index.html', render: renderIndex },
    { file: 'store.html', render: renderStore },
    {
        file: 'blog/index.html',
        render: renderBlog,
        data: fetchBlogPosts,
        children: (posts: BlogPost[] = [], lang: string, dict: LangDict) => posts.map((post: BlogPost) => ({
            file: `blog/${encodeURIComponent(post.slug)}.html`,
            render: () => renderBlogPost(post, lang, dict)
        }))
    },
    { file: 'legal.html', render: renderLegal },
    { file: 'panel.html', render: renderPanel },
    { file: 'panel/downloads.html', render: renderPanelDownloads },
    { file: 'panel/licenses.html', render: renderPanelLicenses },
    { file: 'panel/admin.html', render: renderPanelAdmin },
    { file: 'panel/profile.html', render: renderPanelProfile },
    { file: '404.html', render: render404, locale: ['en'] },
    { file: 'digital-id.html', render: renderDigitalId, locale: ['en'] }
];

const JS_BUILD_OPTIONS: BuildOptions = {
    bundle: true,
    minify: true,
    format: 'esm',
    target: 'esnext',
    write: false
};

const MINIFIED_JS_OPTIONS: TransformOptions = {
    minify: true,
    format: 'esm',
    target: 'esnext',
    define: { 'process.env.API_BASE_URL': JSON.stringify(API_BASE_URL) }
};

const logGeneratedPage = (lang: string, file: string) => {
    console.log(`✓ [${lang.toUpperCase()}] Generated ${path.join(lang === 'en' ? '' : lang, file)}`);
};

async function getScriptEntries(rootDir: string): Promise<[string, string][]> {
    const entriesDir = path.join(rootDir, 'src/scripts/entries');
    const entries = await fs.readdir(entriesDir, { withFileTypes: true });

    return entries
        .filter(entry => entry.isFile() && path.extname(entry.name) === '.js')
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(entry => [
            path.basename(entry.name, '.js'),
            path.join('src/scripts/entries', entry.name)
        ]);
}

async function updateTermsHashes(rootDir: string) {
    const termsVersionPath = path.join(rootDir, 'terms_version.json');
    const termsVersion = JSON.parse(await fs.readFile(termsVersionPath, 'utf8')) as TermsVersion;
    let updated = false;

    for (const termKey of Object.keys(TERM_DOCUMENTS) as (keyof typeof TERM_DOCUMENTS)[]) {
        const fileName = TERM_DOCUMENTS[termKey];
        const term = termsVersion[termKey];

        for (const [lang, hashKey] of [['en', 'sha256_english'], ['fr', 'sha256_french']] as const) {
            const content = await fs.readFile(
                path.join(rootDir, 'src/data/langs', lang, fileName)
            );
            const hash = createHash('sha256').update(content).digest('hex');
            if (term[hashKey] === hash) continue;

            term[hashKey] = hash;
            updated = true;
        }
    }

    if (updated) {
        await fs.writeFile(termsVersionPath, `${JSON.stringify(termsVersion, null, 4)}\n`, 'utf8');
        console.log('✓ Updated terms_version.json SHA-256 hashes');
    }
}

async function writeMinifiedHtml(file: string, html: string) {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, await minify(html, MINIFY_OPTIONS), 'utf8');
}

async function processStaticFile(srcPath: string, destPath: string) {
    const ext = path.extname(srcPath).toLowerCase();

    if (!['.html', '.css', '.js'].includes(ext)) return fs.copyFile(srcPath, destPath);
    if (ext === '.html') return writeMinifiedHtml(destPath, await fs.readFile(srcPath, 'utf8'));
    if (ext === '.css') {
        const { code } = bundle({ filename: srcPath, minify: true });
        return fs.writeFile(destPath, code, 'utf8');
    }

    if (srcPath.endsWith(path.join('static', 'js', 'stats.js'))) {
        const { outputFiles } = await buildJs({
            ...JS_BUILD_OPTIONS,
            entryPoints: [srcPath],
            define: MINIFIED_JS_OPTIONS.define
        });
        if (!outputFiles?.[0]) throw new Error(`No output generated for ${srcPath}`);
        return fs.writeFile(destPath, outputFiles[0].text, 'utf8');
    }

    const source = await fs.readFile(srcPath, 'utf8');
    const { code } = await transformJs(source, MINIFIED_JS_OPTIONS);
    return fs.writeFile(destPath, code, 'utf8');
}

async function processStaticFiles(srcDir: string, destDir: string) {
    const entries = await fs.readdir(srcDir, { withFileTypes: true });
    await fs.mkdir(destDir, { recursive: true });

    await Promise.all(entries.map(async entry => {
        const srcPath = path.join(srcDir, entry.name);
        const destPath = path.join(destDir, entry.name);

        if (entry.isDirectory()) return processStaticFiles(srcPath, destPath);
        if (entry.isFile()) return processStaticFile(srcPath, destPath);
        return undefined;
    }));
}

async function bundleScripts(rootDir: string, distDir: string) {
    const outputDir = path.join(distDir, 'js');
    await fs.mkdir(outputDir, { recursive: true });
    const scriptEntries = await getScriptEntries(rootDir);

    await Promise.all(scriptEntries.map(async ([name, entry]) => {
        const { outputFiles } = await buildJs({
            ...JS_BUILD_OPTIONS,
            entryPoints: [path.join(rootDir, entry)],
            define: MINIFIED_JS_OPTIONS.define
        });
        if (!outputFiles?.[0]) throw new Error(`No output generated for ${entry}`);
        await fs.writeFile(path.join(outputDir, `${name}.js`), outputFiles[0].text, 'utf8');
        console.log(`✓ Bundled ${name}.js`);
    }));
}

interface PageDefinition {
    file: string;
    render: (lang: string, dict: LangDict, context?: typeof BUILD_CONTEXT, data?: BlogPost[]) => Promise<string> | string;
    locale?: string[];
    data?: (apiBaseUrl: string, lang: string) => Promise<BlogPost[]>;
    children?: (posts: BlogPost[] | undefined, lang: string, dict: LangDict) => { file: string; render: () => Promise<string> | string }[];
}

async function renderPage(page: PageDefinition, lang: string, dict: LangDict, outFolder: string): Promise<void> {
    const { file, render, locale, data, children } = page;
    if (locale && !locale.includes(lang)) return;

    const pageData = data ? await data(BUILD_CONTEXT.apiBaseUrl, lang) : undefined;
    await writeMinifiedHtml(
        path.join(outFolder, file),
        await render(lang, dict, BUILD_CONTEXT, pageData)
    );
    logGeneratedPage(lang, file);

    if (!children) return;
    await Promise.all(children(pageData, lang, dict).map(async (child) => {
        await writeMinifiedHtml(
            path.join(outFolder, child.file),
            await child.render()
        );
        logGeneratedPage(lang, child.file);
    }));
}

async function build() {
    const rootDir = process.cwd();
    const distDir = path.join(rootDir, 'dist');

    console.log('Building website...');
    await updateTermsHashes(rootDir);

    /* Reset dist directory & copy static assets & process/minify static assets */
    await fs.rm(distDir, { recursive: true, force: true });
    await processStaticFiles(path.join(rootDir, 'src/static'), distDir);
    await bundleScripts(rootDir, distDir);

    /* Render and write HTML pages for each language */
    await Promise.all(['en', 'fr'].map(async lang => {
        const jsonPath = path.join(rootDir, `src/data/langs/${lang}/global.json`);
        const dict = JSON.parse(await fs.readFile(jsonPath, 'utf8'));
        const outFolder = lang === 'en' ? distDir : path.join(distDir, lang);

        await Promise.all(PAGES.map(page => renderPage(page, lang, dict, outFolder)));
    }));
    
    /* Bundle CSS */
    console.log('Bundling modular CSS...');
    const { code: cssBuffer } = bundle({
        filename: path.join(rootDir, 'src/styles/main.css'),
        minify: true
    });

    const outCssDir = path.join(distDir, 'assets');
    await fs.mkdir(outCssDir, { recursive: true });
    await fs.writeFile(path.join(outCssDir, 'main.css'), Buffer.from(cssBuffer).toString('utf8'), 'utf8');

    console.log('✓ Build complete! Static assets and pages ready in ./dist');
}

build().catch((err: unknown) => {
    console.error('Build process failed:', err);
    process.exit(1);
});