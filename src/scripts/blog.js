import { API_BASE } from './utils/api.js';
import { onDomReady, getPagePath } from './main.js';

const pendingPosts = new Set();

async function reactToPost(postSlug, lang, reaction) {
    const button = document.getElementById(`react-${reaction}-${postSlug}`);
    const postKey = `${lang}:${postSlug}`;

    /* If the reaction is already saved */
    if (!button || button.classList.contains('reacted') || pendingPosts.has(postKey)) return;

    pendingPosts.add(postKey);
    button.disabled = true;

    try {
        /* Update the reaction on the server and update the UI */
        const reactions = await submitReaction(postSlug, lang, reaction);
        applyReactionState(postSlug, reactions);
    } catch (error) {
        console.error('Error submitting reaction:', error);
    } finally {
        pendingPosts.delete(postKey);
        button.disabled = false;
    }
}
window.reactToPost = reactToPost;

/**
 * Applies the reaction state to the buttons for a given post.
 * 
 * @param {*} postSlug - The slug of the post for which to apply the reaction state.
 * @param {*} reactions - An array of reaction objects containing type, selected state, and count.
 */
function applyReactionState(postSlug, reactions) {
    for (const reaction of reactions) {
        const button = document.getElementById(`react-${reaction.type}-${postSlug}`);
        if (!button) continue;

        button.classList.toggle('reacted', reaction.selected);
        button.setAttribute('aria-pressed', String(reaction.selected));

        const count = button.querySelector('.reaction-count');
        if (count) count.textContent = String(reaction.count);
    }
}

async function submitReaction(slug, lang, type) {
    const url = new URL(`/blog/posts/${encodeURIComponent(slug)}/reactions`, API_BASE);
    url.searchParams.set('lang', lang);

    const response = await fetch(url, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type }),
    });

    if (!response.ok) throw new Error(`Reaction failed (${response.status})`);
    return (await response.json()).reactions;
}

function getTopicFromQuery() {
    const params = new URLSearchParams(window.location.search);
    return params.get('topic') || 'all';
}

function setTopicInQuery(selectedTopic) {
    const url = new URL(window.location.href);
    url.hash = ''; // Strip anchor fragment so URLs stay consistent

    /* Update the query parameters */
    if (!selectedTopic || selectedTopic === 'all') url.searchParams.delete('topic');
    else url.searchParams.set('topic', selectedTopic);

    /* Update the URL in the browser's address bar */
    const nextHref = `${url.pathname}${url.search}`;
    const currentHref = `${window.location.pathname}${window.location.search}`;
    if (nextHref !== currentHref) history.replaceState(null, '', nextHref);
}

function applyTopicFilter(selectedTopic) {
    const normalized = selectedTopic || 'all';
    const articles = document.querySelectorAll('#all-filterable-posts article[data-topics]'); // Select articles within the filtered-posts section

    /* Apply the topic filter to each article */
    articles.forEach((article) => {
        const topics = (article.dataset.topics || '').split(/\s+/).filter(Boolean);
        const matches = normalized === 'all' || topics.includes(normalized);
        article.classList.toggle('hidden', !matches);
    });

    /* Update the active state of the filter buttons (Not yet implemented in the CSS) */
    // document.querySelectorAll('[data-filter-topic]').forEach((el) => {
    //     const isActive = el.dataset.filterTopic === normalized;
    //     el.classList.toggle('is-active', isActive);
    //     el.setAttribute('aria-pressed', String(isActive));
    // });
}

function initTopicFilters() {
    const filterItems = document.querySelectorAll('[data-filter-topic]');
    if (!filterItems.length) return;

    /* Add event listeners to the filter buttons */
    filterItems.forEach((item) => {
        item.addEventListener('click', (event) => {
            const selectedTopic = item.dataset.filterTopic || 'all';
            applyTopicFilter(selectedTopic); // Apply the filter immediately
            setTopicInQuery(selectedTopic); // Update the URL query parameter
        });
    });

    /* Restore filter from query on initial load */
    applyTopicFilter(getTopicFromQuery());

    /* Handle back/forward navigation */
    window.addEventListener('popstate', () => {
        applyTopicFilter(getTopicFromQuery());
    });
}

/* On document loaded */
onDomReady(async () => {
    /* Initialize topic filters */
    initTopicFilters();

    /* Handle specific loading action depending on the current path */
    const currentPath = getPagePath();

    /* If we're on the panel page or a sub page of it */
    if(currentPath.startsWith('/blog/')) {
        const slug = currentPath.split('/').pop();
        const lang = document.documentElement.lang || 'en'; // Get the current language from the document's lang attribute, defaulting to 'en' if not set
        if (slug) {
            try {
                const url = new URL(`/blog/posts/${encodeURIComponent(slug)}`, API_BASE);
                url.searchParams.set('lang', lang);

                /* Ask the backend */
                const response = await fetch(url, {
                    method: 'GET',
                    credentials: 'include',
                    headers: { 'Content-Type': 'application/json' }
                });
                if (!response.ok) throw new Error(`Failed to fetch reactions (${response.status})`);

                /* Get the reactions and set the button state */
                const data = await response.json();
                applyReactionState(slug, data.reactions || []);
            } catch (error) {
                console.error('Error fetching reactions:', error);
            }
        }
    }
});