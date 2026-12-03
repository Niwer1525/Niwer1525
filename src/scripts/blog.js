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

/* On document loaded */
onDomReady(async () => {
    /* Handle specific loading action depending on the current path */
    const currentPath = getPagePath();
    console.debug(`Current path: ${currentPath}`);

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