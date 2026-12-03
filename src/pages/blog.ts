import { marked } from 'marked';
import { defaultLayout } from '../components/layout.ts';
import { jumpBar } from '../components/nav.ts';
import type { BlogPost, BlogSource, BlogTopic, LangDict } from '../types.ts';
import { escapeHtml, formatUrlLabel, translate } from '../utils.ts';
import { readingTime, renderDate } from './blog/utils.ts';

const blogPrefix = (lang: string): string => (lang === 'en' ? '/blog/' : `/${lang}/blog/`);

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

function card(post: BlogPost, lang: string, langDict: LangDict): string {
    const topics = post.topics || [];
    return `
        <article>
            <header><h2>${escapeHtml(post.title)}</h2></header>
            <main><p>${escapeHtml(post.summary || '')}</p></main>
            ${topics.length ? `<div class="article-info">${topics.map(topic => `<span class="article-tags">${escapeHtml(topic.label)}</span>`).join('')}</div>` : ''}
            <footer>
                ${readingTime(post.reading_time_minutes)}
                <span class="text-secondary">${renderDate(post.published_at, lang)}</span>
                <a class="link-button" href="${blogPrefix(lang)}${encodeURIComponent(post.slug)}.html">
                    ${translate(langDict, 'btn.read')}
                    <i class="fa-solid fa-arrow-right"></i>
                </a>
            </footer>
        </article>`;
}

/**
 * Fetches the list of blog posts from the API.
 * 
 * @param apiBaseUrl The base URL of the API.
 * @param lang The language code for the blog posts.
 * @returns A promise that resolves to an array of BlogPost objects.
 */
export async function fetchPosts(apiBaseUrl: string, lang: string): Promise<BlogPost[]> {
    const res = await fetch(`${apiBaseUrl}/blog/posts?lang=${encodeURIComponent(lang)}`);
    if (!res.ok) throw new Error(`Could not fetch blog posts: ${res.statusText}`);
    const data = await res.json();
    return (Array.isArray(data) ? data : (data as { posts?: BlogPost[] }).posts ?? []) as BlogPost[];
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
                <h2>${translate(langDict, 'blog.topics')}</h2>
                ${post.topics.map(topic => `<a class="article-tags" href="${blogPrefix(lang)}#topic-${encodeURIComponent(topic.slug)}">${escapeHtml(topic.label)}</a>`).join('')}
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

/**
 * Renders the blog page with a list of posts.
 */
export function render(lang = 'en', langDict: LangDict = {}, { apiBaseUrl = '' }: { apiBaseUrl?: string } = {}, posts: BlogPost[] = []): string {
    const sortedPosts = [...posts].sort((a, b) => {
        const dateA = Date.parse(a.published_at);
        const dateB = Date.parse(b.published_at);
        return (Number.isNaN(dateB) ? 0 : dateB) - (Number.isNaN(dateA) ? 0 : dateA);
    });
    const latestPosts = sortedPosts.slice(0, 5);
    const topicGroups = new Map<string, { topic: BlogTopic; posts: BlogPost[] }>();
    sortedPosts.forEach(post => {
        const uniqueTopics = new Map((post.topics || []).map(topic => [topic.slug, topic]));
        uniqueTopics.forEach(topic => {
            const group = topicGroups.get(topic.slug) || { topic, posts: [] };
            group.posts.push(post);
            topicGroups.set(topic.slug, group);
        });
    });
    const topics = [...topicGroups.values()].sort((a, b) => a.topic.label.localeCompare(b.topic.label, lang));
    const rssUrl = `${apiBaseUrl}/blog/rss?lang=${encodeURIComponent(lang)}`;

    const renderSection = (id: string, title: string, sectionPosts: BlogPost[]) => `
        <section id="${id}">
            <h2>${escapeHtml(title)}</h2>
            <div class="articles-grid large-card articles-horizontal-scroll" aria-label="${escapeHtml(title)}" tabindex="0">
                ${sectionPosts.map(post => card(post, lang, langDict)).join('')}
            </div>
        </section>`;

    const content = `
        ${jumpBar(langDict, translate(langDict, 'blog.topic.filters'), translate(langDict, 'blog.topic.filter_title'), [
            { id: 'all-posts', label: translate(langDict, 'blog.topic.all'), count: sortedPosts.length },
            { id: 'latest-posts', label: translate(langDict, 'blog.topic.latest'), count: latestPosts.length },
            ...topics.map(({ topic, posts: topicPosts }) => ({
                id: `topic-${topic.slug}`,
                label: escapeHtml(topic.label),
                count: topicPosts.length
            }))
        ])}
        <section>
            <h2>${translate(langDict, 'title.blog')}</h2>
            <h3>${translate(langDict, 'blog.description')}</h3>
            <div class="section-actions">
                <button type="button" onclick="copyToClipboardWithNotification(${escapeHtml(JSON.stringify(rssUrl))}, ${escapeHtml(JSON.stringify(translate(langDict, 'blog.rss_copied')))})">
                    <i class="fa-solid fa-rss"></i>
                    ${translate(langDict, 'blog.rss')}
                </button>
            </div>
            ${sortedPosts.length ? `
                ${renderSection('all-posts', translate(langDict, 'blog.topic.all'), sortedPosts)}
                ${renderSection('latest-posts', translate(langDict, 'blog.topic.latest'), latestPosts)}
                ${topics.map(({ topic, posts: topicPosts }) => renderSection(
                    `topic-${topic.slug}`,
                    topic.label,
                    topicPosts
                )).join('')}
            ` : `<h4>${translate(langDict, 'blog.no_posts')}</h4>`}
        </section>`;

    return defaultLayout({
        page: 'blog', lang, langDict,
        title: `${translate(langDict, 'title.blog')} | Erwin Redoté`,
        description: translate(langDict, 'blog.description'),
        canonical: `https://niwer.dev${blogPrefix(lang)}`,
        content,
        scripts: ['/js/blog.js']
    });
}