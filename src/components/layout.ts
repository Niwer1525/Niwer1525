import type { LangDict } from '../types.ts';
import { footer } from './footer.ts';
import { authModal } from './modals/auth_modal.ts';
import { contactModal } from './modals/contact_modal.ts';
import { logoutModal } from './modals/logout_modal.ts';
import { defaultNavigation, panelNavigation } from './nav.ts';
import { seasonal } from './seasonal.ts';

interface LayoutOptions {
    title?: string;
    description?: string;
    canonical?: string;
    lang?: string;
    body?: string;
    headCss?: string[];
    scripts?: string[];
    headScripts?: string[];
}

interface PageLayoutOptions extends LayoutOptions { page?: string; langDict?: LangDict; content?: string; }

function layout({ title = 'Default Title', description = '', canonical = '', lang = 'en', body = '', headCss = [], scripts = ['/js/common.js'], headScripts = [] }: LayoutOptions): string {
    const { glow } = seasonal();
    return `
        <!DOCTYPE html>
        <html lang="${lang}"${glow ? ` style="--seasonal-glow:${glow}"` : ''}>
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>${title}</title>
                <meta name="description" content="${description}">
                <link rel="canonical" href="${canonical}">
                <link rel="shortcut icon" href="/assets/profile.webp">
                ${headScripts.map(attrs => `<script ${attrs}></script>`).join('\n')}

                <!-- Open Graph -->
                <meta property="og:title" content="${title}">
                <meta property="og:description" content="${description}">
                <meta property="og:url" content="${canonical}">
                <meta property="og:image" content="https://niwer.dev/assets/profile.webp">

                <link rel="stylesheet" href="/assets/main.css">
                <link rel="stylesheet" href="/vendor/fontawesome/css/all.min.css">
                ${headCss.map(href => `<link rel="stylesheet" href="${href}">`).join('\n')}
            </head>
            <body>
                ${body}

                <!-- Scripts -->
                ${scripts.map(src => `<script src="${src}" defer="true" type="module"></script>`).join('\n')}
            </body>
        </html>
    `;
}

const main = (...parts: string[]) => `<main>${parts.join('\n')}</main>`;
const meta = ({ title, description, canonical, lang, headCss }: PageLayoutOptions) => ({ title, description, canonical, lang, headCss }); // Only the options every layout forwards

/**
 * Generates a basic HTML layout with the provided options.
 * 
 * @param options - An object containing layout options such as title, description, canonical URL, language, content, scripts, and head scripts. 
 * @returns A string representing the complete HTML layout.
 */
export function emptyLayout(options: PageLayoutOptions): string {
    const { content = '', scripts = [] } = options;
    return layout({ ...meta(options), scripts, body: main(content) });
}

/**
 * Generates the default HTML layout for the application, including navigation, main content, and footer.
 * 
 * @param options - An object containing layout options such as title, description, canonical URL, language, content, scripts, and head scripts.
 * @returns A string representing the complete HTML layout with navigation, main content, and footer.
 */
export function defaultLayout(options: PageLayoutOptions): string {
    const { page = 'index', lang = 'en', langDict = {}, content = '', scripts, headScripts } = options;
    return layout({
        ...meta(options),
        scripts,
        headScripts,
        body: defaultNavigation(page, lang, langDict) + main(content, contactModal(langDict)) + footer(lang, langDict, seasonal()),
    });
}

/**
 * Generates the panel layout for the application, including navigation, main content, and footer.
 * 
 * @param options - An object containing layout options such as title, description, canonical URL, language, content, scripts, and head scripts. 
 * @returns A string representing the complete HTML layout for the panel section of the application.
 */
export function dashboardLayout(options: PageLayoutOptions): string {
    const { page = 'panel', lang = 'en', langDict = {}, content = '' } = options;
    return layout({
        ...meta(options),
        scripts: ['/js/panel.js'],
        body: panelNavigation(page, lang, langDict)
            + main(content, contactModal(langDict), authModal(lang, langDict), logoutModal(langDict))
            + footer(lang, langDict, seasonal()),
    });
}

/**
 * Generates an error layout for the application, including main content and footer.
 * 
 * @param options - An object containing layout options such as title, description, canonical URL, language, content, scripts, and head scripts. 
 * @returns A string representing the complete HTML layout for error pages in the application.
 */
export function errorLayout(options: PageLayoutOptions): string {
    const { lang = 'en', langDict = {}, content = '' } = options;
    return layout({
        ...meta(options),
        body: main(content, contactModal(langDict)) + footer(lang, langDict, seasonal()),
    });
}