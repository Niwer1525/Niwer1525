import { marked } from 'marked';
import type { BlogPost, BlogSource, LangDict } from '../../types.ts';
import { escapeHtml, formatUrlLabel, translate } from '../../utils.ts';
import { defaultLayout } from '../../components/layout.ts';
import { blogPrefix, readingTime, renderDate } from '../../components/blog/utils.ts';

function sources(sources: BlogSource[] | undefined, lang: string): string {
    if (!sources?.length) return '';

    const list = sources.map(({ date, url = '', authors = [] }: BlogSource) => {
        const isHttp = /^https?:\/\//i.test(url);
        const displayLabel = isHttp ? formatUrlLabel(url, { onlyDomain: true }) : url;
        const escapeUrl = escapeHtml(url);

        const link = isHttp ? `
            <a class="text-bold" href="${escapeUrl}" title="${escapeUrl}" target="_blank" rel="noopener noreferrer">
                ${escapeHtml(displayLabel)}
            </a>`
        : escapeUrl;

        const authorStr = authors.filter(Boolean).join(', ');

        return `
            <div>
                ${renderDate(date, lang)}
                -
                <span class="text-secondary">
                    ${link}
                    ${authorStr ? `<span>(${escapeHtml(authorStr)})</span>` : ''}
                </span>
            </div>`;
    }).join('');

    return `<div class="article-info">${list}</div>`;
}

/**
 * Renders a full page for a single blog post.
 * 
 * @param post The BlogPost object to render. 
 * @param lang The language code for the blog post. Defaults to 'en'.
 * @param langDict An optional language dictionary for translations. Defaults to an empty object.
 * @returns A string containing the HTML of the rendered blog post page.
 */
export function renderFullPagePost(post: BlogPost, lang = 'en', langDict: LangDict = {}): string {
    const slugUrl = `${blogPrefix(lang)}${encodeURIComponent(post.slug)}.html`;

    const sharedNotificationMessage = escapeHtml(translate(langDict, 'blog.link_copied'));
    const content = `
        <section>
            <h2>${escapeHtml(post.title)}</h2>
            <h3>
                ${renderDate(post.published_at, lang)} - ${readingTime(post.reading_time_minutes)}
            </h3>
            <div class="section-actions">
                <a href="${blogPrefix(lang)}" class="button">
                    <i class="fa-solid fa-arrow-left"></i>
                </a>
                <button type="button" title="${translate(langDict, 'blog.share')}" onclick="handleShare(document.title, window.location.href, '${sharedNotificationMessage}')">
                    <i class="fa-solid fa-share-nodes"></i>
                </button>
                <button id="react-love-${escapeHtml(post.slug)}" type="button" title="${translate(langDict, 'blog.love')}" onclick="reactToPost('${escapeHtml(post.slug)}', '${escapeHtml(lang)}', 'love')">
                    <i class="fa-solid fa-heart"></i>
                </button>
            </div>
            <div class="text-content">
                ${marked.parse(post.content_markdown || '')}
            </div>
        </section>
        ${post.sources?.length ? `
            <section class="text-content">
                <h2>Sources</h2>
                ${sources(post.sources, lang)}
            </section>
        ` : ''}
        ${post.topics?.length ? `
            <section>
                <h2>${translate(langDict, 'title.blog.topics')}</h2>
                <div class="article-info">
                    ${post.topics.map(topic => `<a class="article-tags" href="${blogPrefix(lang)}#topic-${encodeURIComponent(topic.slug)}">${escapeHtml(topic.label)}</a>`).join('')}
                </div>
            </section>
        ` : ''}
    `;

    return defaultLayout({
        page: 'blog', lang, langDict,
        title: `${escapeHtml(post.title)} | ${translate(langDict, 'title.blog')}`,
        description: translate(langDict, 'blog.description'),
        canonical: `https://niwer.dev${slugUrl}`,
        content,
        scripts: ['/js/blog.js']
    });
}