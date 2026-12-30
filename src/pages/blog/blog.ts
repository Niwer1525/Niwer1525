import { blogPrefix, readingTime, renderDate } from '../../components/blog/utils.ts';
import { defaultLayout } from '../../components/layout.ts';
import { jumpBar } from '../../components/nav.ts';
import type { BlogPost, BlogTopic, LangDict } from '../../types.ts';
import { escapeHtml, translate } from '../../utils.ts';

function card(post: BlogPost, lang: string, langDict: LangDict): string {
    const topics = post.topics || [];
    const topicSlugs = topics.map(topic => escapeHtml(topic.slug)).join(' ');
    return `
        <article data-topics="${topicSlugs}">
            <header><h2>${escapeHtml(post.title)}</h2></header>
            <main class="text-content"><p>${escapeHtml(post.summary || '')}</p></main>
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

function renderSection(lang: string, langDict: LangDict, id: string, title: string, sectionPosts: BlogPost[]) {
    return `
        <section id="${id}">
            <h2>${escapeHtml(title)}</h2>
            <div class="articles-grid large-card articles-horizontal-scroll" aria-label="${escapeHtml(title)}" tabindex="0">
                ${sectionPosts.map(post => card(post, lang, langDict)).join('')}
            </div>
        </section>`
    ;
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

    const content = `
        ${jumpBar(langDict, translate(langDict, 'blog.topic.filters'), translate(langDict, 'blog.topic.filter_title'), [
            { id: 'latest-posts', label: translate(langDict, 'blog.topic.latest'), count: latestPosts.length },
            { id: 'all-filterable-posts', label: translate(langDict, 'blog.topic.all'), count: sortedPosts.length, data: { 'filter-topic': 'all' } },
            ...topics.map(({ topic, posts: topicPosts }) => ({
                id: `all-filterable-posts`,
                label: escapeHtml(topic.label),
                count: topicPosts.length,
                data: { 'filter-topic': topic.slug }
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
                ${renderSection(lang, langDict, 'latest-posts', translate(langDict, 'blog.topic.latest'), latestPosts)}
                <section id="all-filterable-posts">
                    <h2>${translate(langDict, 'blog.topic.all')}</h2>
                    <div class="articles-grid large-card" aria-label="${escapeHtml(translate(langDict, 'blog.topic.all'))}">
                        ${sortedPosts.map(post => card(post, lang, langDict)).join('')}
                    </div>
                </section>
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