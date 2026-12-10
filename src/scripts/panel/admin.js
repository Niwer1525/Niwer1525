import { escapeHtml, formatVal, handleFormSubmit } from '../main.js';
import { api } from '../panel.js';
import { closeModals, showPopup } from '../utils/modals.js';
import { createNotification } from '../utils/toast.js';

let adminTopics = [];

async function loadTablesList() {
    const sel = document.getElementById('tableSelector');
    if (!sel) return;

    try {
        const tables = await api('/admin/tables');
        if (!tables || !tables.length) {
            sel.innerHTML = '<option value="">No tables available</option>';
            document.getElementById('dataTableBody').innerHTML = '<tr><td class="text-secondary">No tables found on server.</td></tr>';
            return;
        }

        sel.innerHTML = tables.map((t) => `<option value="${escapeHtml(t.table)}">${escapeHtml(t.label)}</option>`).join('');
        loadTableData();
    } catch (e) {
        console.error('Error loading tables list:', e);
        sel.innerHTML = '<option value="">Error loading tables</option>';
        createNotification('Failed to load tables list (API Error)', 'error');
    }
}
window.loadTablesList = loadTablesList;

async function executeAdminSql() {
    const input = document.getElementById('adminSql');
    const output = document.getElementById('adminSqlResult');
    if (!input || !output || !input.value.trim()) return;
    if (!window.confirm('Run this restricted SQL? UPDATE statements are backed up first.')) return;
    try {
        const result = await api('/admin/sql', { method: 'POST', body: JSON.stringify({ sql: input.value }) });
        output.textContent = JSON.stringify(result, null, 2);
    } catch (error) {
        output.textContent = error.message;
        createNotification(error.message, 'error');
    }
}
window.executeAdminSql = executeAdminSql;

async function loadTableData() {
    const table = document.getElementById('tableSelector')?.value;
    const limit = document.getElementById('tableLimit')?.value || 100;
    const head = document.getElementById('dataTableHead');
    const body = document.getElementById('dataTableBody');
    if (!table || !head || !body) return;

    try {
        const data = await api(`/admin/tables/${encodeURIComponent(table)}?limit=${limit}`);

        if (!data.columns || !data.rows.length) {
            head.innerHTML = '<tr><th>Notice</th></tr>';
            body.innerHTML = '<tr><td class="text-secondary">No rows found in this table.</td></tr>';
            return;
        }

        head.innerHTML = `<tr>${data.columns.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr>`;
        body.innerHTML = data.rows.map((row) =>
            `<tr>${data.columns.map((c) => `<td class="no-wrap" title="${escapeHtml(formatVal(row[c]))}">${escapeHtml(formatVal(row[c]))}</td>`).join('')}</tr>`
        ).join('');
    } catch (e) {
        console.error('Error loading table data:', e);
        createNotification('Failed to load table data', 'error');
        body.innerHTML = '<tr><td class="text-danger">Failed to fetch data.</td></tr>';
    }
}
window.loadTableData = loadTableData;

async function loadBlogPosts() {
    const body = document.getElementById('blogTableBody');
    if (!body) return;
    
    try {
        const posts = await api('/admin/blog/posts');
        if (!posts || !posts.length) {
            body.innerHTML = '<tr><td class="text-secondary">No blog posts found.</td></tr>';
            return;
        }

        body.innerHTML = posts.filter(post => post.status !== 'DELETED').map(post => `
            <tr>
                <td class="no-wrap">${escapeHtml(post.slug)}</td>
                <td class="no-wrap">${escapeHtml(post.lang)}</td>
                <td class="no-wrap blog-sources-cell">${renderBlogSources(post.sources)}</td>
                <td class="no-wrap">${escapeHtml(post.status)}</td>
                <td class="no-wrap">${renderDate(post.published_at || 'N/A')}</td>
                <td class="no-wrap">${renderDate(post.updated_at || 'N/A')}</td>
                <td class="no-wrap">${escapeHtml(post.view_count || '0')}</td>
                <td class="no-wrap">
                    ${post.status.toUpperCase() !== 'DELETED' ? `
                        <button onclick="prepareEditBlogPost('${escapeHtml(post.id)}', '${escapeHtml(post.slug)}')">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button onclick="openDeleteBlogPostModal('${escapeHtml(post.id)}', '${escapeHtml(post.slug)}')" class="danger-button">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    ` : ``}
                </td>
            </tr>
        `).join('');
    } catch (e) {
        console.error('Error loading blog posts:', e);
        createNotification('Failed to load blog posts', 'error');
        body.innerHTML = '<tr><td class="text-danger">Failed to fetch blog posts.</td></tr>';
    }

    function renderBlogSources(sources) {
        if (!Array.isArray(sources) || !sources.length) return '<span class="text-secondary">N/A</span>'; // If no sources, display "N/A" in a muted style.

        return `<ul class="blog-sources-list">
            ${sources.map((source) => {
                const date = escapeHtml(source?.date || '');
                const url = String(source?.url || '');
                const authors = Array.isArray(source?.authors) ? source.authors.filter(Boolean).join(', ') : '';

                /* Format the URL as a link, if it's a valid URL. */
                let link = escapeHtml(formatUrlLabel(url, { onlyDomain: true }));
                try {
                    const parsedURL = new URL(url);
                    if (!['http:', 'https:'].includes(parsedURL.protocol)) return; // Skip non-http(s) URLs.

                    /* Create the link with the parsed URL. */
                    link = `
                        <a href="${escapeHtml(parsedURL.href)}" title="${escapeHtml(parsedURL.href)}" target="_blank" rel="noopener noreferrer">
                            ${link}
                        </a>
                    `;
                } catch {
                    // Display malformed source URLs as text.
                }

                return `
                <li>
                    ${link}
                    at <span title="${date}">${date}</span>
                    ${authors ? `by ${escapeHtml(authors)}` : ''}
                </li>`;
            }).join('')}
        </ul>`;
    }
}

async function loadBlogTopics() {
    const body = document.getElementById('blogTopicsTableBody');
    const lang = document.documentElement.lang || 'en';
    try {
        const topics = await api(`/admin/blog/topics?lang=${encodeURIComponent(lang)}`);
        adminTopics = Array.isArray(topics) ? topics : topics.topics || topics.items || [];

        if (body) {
            body.innerHTML = adminTopics.length ? adminTopics.map((topic) => `
                <tr>
                    <td class="no-wrap">${escapeHtml(topic.slug)}</td>
                    <td class="no-wrap">${escapeHtml(topic.label_en)}</td>
                    <td class="no-wrap">${escapeHtml(topic.label_fr)}</td>
                    <td class="no-wrap">${escapeHtml(topic.post_count ?? 0)}</td>
                    <td class="no-wrap">
                        <button type="button" onclick="editBlogTopic('${escapeHtml(topic.slug)}')">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button type="button" class="danger-button" onclick="openDeleteBlogTopicModal('${escapeHtml(topic.slug)}')">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `).join('') : '<tr><td colspan="5" class="text-secondary">No blog topics found.</td></tr>';
        }

        updatePostTopicOptions();
    } catch (error) {
        console.error('Error loading blog topics:', error);
        createNotification('Failed to load blog topics', 'error');
        if (body) body.innerHTML = '<tr><td colspan="5" class="text-danger">Failed to fetch blog topics.</td></tr>';
    }
}

function updatePostTopicOptions(selectedSlugs) {
    ['createPostTopics', 'editPostTopics'].forEach((id) => {
        const select = document.getElementById(id);
        if (!select) return;
        const selected = selectedSlugs ?? [...select.selectedOptions].map(option => option.value);
        select.innerHTML = adminTopics.map((topic) => `
            <option value="${escapeHtml(topic.slug)}">${escapeHtml(topic.label_en)} / ${escapeHtml(topic.label_fr)}</option>
        `).join('');
        [...select.options].forEach(option => { option.selected = selected.includes(option.value); });
    });
}

function openCreateBlogTopicModal() {
    const form = document.getElementById('blog-topic-popup-form');
    form?.reset();
    const slug = document.getElementById('blogTopicSlug');
    if (slug) slug.disabled = false;
    showPopup('blog-topic-popup');
}
window.openCreateBlogTopicModal = openCreateBlogTopicModal;

function editBlogTopic(slug) {
    const topic = adminTopics.find(item => item.slug === slug);
    if (!topic) {
        createNotification('Blog topic not found', 'error');
        return;
    }
    document.getElementById('blogTopicSlug').value = topic.slug;
    document.getElementById('blogTopicLabelEn').value = topic.label_en || '';
    document.getElementById('blogTopicLabelFr').value = topic.label_fr || '';
    document.getElementById('blogTopicSlug').disabled = true;
    showPopup('blog-topic-popup');
}
window.editBlogTopic = editBlogTopic;

/**
 * Handle the form submission for creating or editing a blog topic
 *
 * @param {*} e The form submission event
 * @returns The result of the form submission, or an error notification if it fails
 */
export async function saveBlogTopic(e) {
    return handleFormSubmit(e, async (_form, formData) => {
        const payload = {
            slug: formData.get('slug') || document.getElementById('blogTopicSlug').value,
            label_en: formData.get('label_en'),
            label_fr: formData.get('label_fr')
        };
        await api('/admin/blog/topics/save', { method: 'POST', body: JSON.stringify(payload) });
        closeModals();
        await loadBlogTopics();
    });
}

function openDeleteBlogTopicModal(slug) {
    const topic = adminTopics.find(item => item.slug === slug);
    if (!topic) {
        createNotification('Blog topic not found', 'error');
        return;
    }

    const modal = document.getElementById('delete-post-topic-popup');
    if (!(modal instanceof HTMLElement)) {
        createNotification('Unable to delete blog topic: modal is unavailable', 'error');
        return;
    }
    modal.dataset.topicSlug = topic.slug;
    showPopup('delete-post-topic-popup');
}
window.openDeleteBlogTopicModal = openDeleteBlogTopicModal;

async function deleteBlogTopic() {
    const modal = document.getElementById('delete-post-topic-popup');
    const slug = modal?.dataset.topicSlug;
    if (!slug) {
        createNotification('Unable to delete blog topic: missing topic details', 'error');
        return;
    }

    delete modal.dataset.topicSlug;
    closeModals();
    try {
        await api(`/admin/blog/topics/${encodeURIComponent(slug)}`, { method: 'DELETE' });
        await loadBlogTopics();
        await loadBlogPosts();
    } catch (error) {
        console.error('Error deleting blog topic:', error);
        createNotification(`Failed to delete topic "${slug}"`, 'error');
    }
}
window.deleteBlogTopic = deleteBlogTopic;

/**
 * Formats a URL string into a more readable label, optionally limiting its length and/or returning only the domain.
 * 
 * @param {*} urlString The URL string to format. 
 * @param {*} param1 An object containing optional parameters:
 *   - maxLength: The maximum length of the returned label. Defaults to 45 characters.
 *   - onlyDomain: A boolean indicating whether to return only the domain part of the URL. Defaults to false.
 * @returns A formatted label for the URL, which may be truncated or limited to the domain based on the provided options.
 */
function formatUrlLabel(urlString, { maxLength = 45, onlyDomain = false } = {}) {
    try {
        // Ensure scheme exists so new URL() parses bare domains like "statbel.fgov.be"
        const normalized = /^https?:\/\//i.test(urlString) ? urlString : `https://${urlString}`;
        const parsed = new URL(normalized);
        const domain = parsed.hostname.replace(/^www\./i, '');

        if (onlyDomain) return domain;

        const path = (parsed.pathname === '/' ? '' : parsed.pathname) + parsed.search;
        if (!path) return domain;

        const fullDisplay = `${domain}${path}`;
        if (fullDisplay.length <= maxLength) return fullDisplay;

        const remainingSpace = maxLength - domain.length - 3; // 3 chars for "…"
        if (remainingSpace > 6) return `${domain}${path.slice(0, remainingSpace)}…`;

        return domain;
    } catch {
        if (onlyDomain) {
            // Best-effort extraction without protocol
            const clean = urlString.replace(/^https?:\/\//i, '').replace(/^www\./i, '');
            return clean.split(/[\/?#]/)[0];
        }

        return urlString.length > maxLength ? `${urlString.slice(0, maxLength - 1)}…` : urlString;
    }
}

/**
 * Renders a date string in a human-readable format based on the provided language.
 * 
 * @param val The date string to be formatted. 
 * @param lang The language code used for formatting the date (e.g., 'en' for English, 'fr' for French).
 * @returns A string containing the formatted date wrapped in a span element with a calendar icon.
 */
function renderDate(val, lang) {
    const d = new Date(val);
    if(isNaN(d.getTime())) return escapeHtml(val || '')
        
    return `
        <span class="text-secondary">
            ${d.toLocaleDateString(lang, { year: 'numeric', month: 'short', day: 'numeric' })}
        </span>
    `;
}


async function prepareEditBlogPost(id, slug) {
    if (!id) return;
    showPopup('edit-post-popup');

    const postIdInput = document.getElementById('editPostId');
    const postSlugInput = document.getElementById('editPostSlug');
    const postCreatedAtInput = document.getElementById('editPostCreatedAt');
    const postScheduledAtInput = document.getElementById('editPostScheduledAt');
    const postTitleEnInput = document.getElementById('editPostTitle');
    const postSummaryEnInput = document.getElementById('editPostSummary');
    const postContentEnInput = document.getElementById('editPostContent');
    const postSources = document.getElementById('editPostSources');

    try {
        const post = await api(`/admin/blog/posts/${encodeURIComponent(id)}`);
        if (!post) throw new Error('Blog post not found');

        /* Show the scheduled at field if the post has a scheduled date */
        const postScheduledAtLabel = document.getElementById('editPostScheduledAtLabel');
        if (postScheduledAtLabel /* && post.status.toUpperCase() === 'SCHEDULED' && post.published_at */) postScheduledAtLabel.classList.remove('hidden');
        
        /* Populate the form fields with the existing blog post data */
        if (postIdInput) postIdInput.value = post.id || '';
        if (postSlugInput) postSlugInput.value = post.slug || '';
        if (postCreatedAtInput) postCreatedAtInput.value = post.created_at || '';
        if (postScheduledAtInput) postScheduledAtInput.value = post.published_at || '';
        if (postTitleEnInput) postTitleEnInput.value = post.title || '';
        if (postSummaryEnInput) postSummaryEnInput.value = post.summary || '';
        if (postContentEnInput) postContentEnInput.value = post.content_markdown || '';

        /* Topics */
        const postTopicSlugs = (post.topics || []).map(topic => typeof topic === 'string' ? topic : topic.slug).filter(Boolean);
        document.getElementById('edit-post-popup-form').dataset.topicsLoaded = String(Object.hasOwn(post, 'topics'));
        updatePostTopicOptions(postTopicSlugs);

        /* Sources */
        if (postSources) {
            postSources.replaceChildren();
            (post.sources || []).forEach((source) => postSources.append(createPostSourceRow(source)));
        }
    } catch (e) {
        console.error('Error fetching blog post for editing:', e);
        createNotification(`Failed to load blog post "${slug}" for editing.`, 'error');
        closeModals();
    }
}
window.prepareEditBlogPost = prepareEditBlogPost;

/**
 * Handle the form submission for editing an existing blog post
 * 
 * @param {*} e The form submission event
 */
export async function editBlogPost(e) {
    return handleFormSubmit(e, async (form, formData) => {
        const postId = formData.get('post_id');
        if (!postId) throw new Error('Blog post ID is missing');
        
        const jsonBody = Object.fromEntries(formData.entries());
        delete jsonBody.source_date;
        delete jsonBody.source_url;
        delete jsonBody.source_authors;
        jsonBody.sources = getPostSources(form);
        const topics = formData.getAll('topics');
        if (form.dataset.topicsLoaded === 'true' || topics.length) jsonBody.topics = topics;
        const result = await api(`/admin/blog/posts/update`, { method: 'POST', body: JSON.stringify(jsonBody), headers: { 'Content-Type': 'application/json' } });
        if (result.success) loadBlogPosts();
        closeModals();
    });
}

function openDeleteBlogPostModal(id, slug) {
    const modal = document.getElementById('delete-post-popup');
    if (!(modal instanceof HTMLElement)) {
        createNotification('Unable to delete blog post: modal is unavailable', 'error');
        return;
    }

    modal.dataset.postId = id;
    modal.dataset.postSlug = slug;
    showPopup('delete-post-popup');
}
window.openDeleteBlogPostModal = openDeleteBlogPostModal;

async function deleteBlogPost() {
    const modal = document.getElementById('delete-post-popup');
    const id = modal?.dataset.postId;
    const slug = modal?.dataset.postSlug;
    if (!id || !slug) {
        createNotification('Unable to delete blog post: missing post details', 'error');
        return;
    }

    delete modal.dataset.postId;
    delete modal.dataset.postSlug;
    closeModals();
    
    try {
        const result = await api(`/admin/blog/posts/delete/${encodeURIComponent(id)}`, { method: 'POST' });
        if (result.success) loadBlogPosts();
    } catch (e) {
        console.error('Error deleting blog post:', e);
        createNotification(`Error deleting blog post "${slug}".`, 'error');
    }
}
window.deleteBlogPost = deleteBlogPost;

/**
 * Handle the form submission for creating a new blog post
 * 
 * @param {*} e The form submission event 
 * @returns The result of the form submission, or an error notification if it fails
 */
export async function createBlogPost(e) {
    return handleFormSubmit(e, async (form, formData) => {
        const jsonBody = Object.fromEntries(formData.entries());
        jsonBody.draft = e.submitter?.dataset.draft === 'true';
        delete jsonBody.source_date;
        delete jsonBody.source_url;
        delete jsonBody.source_authors;
        jsonBody.topics = formData.getAll('topics');
        const sources = getPostSources(form);
        if (sources.length) jsonBody.sources = sources;

        const result = await api('/admin/blog/posts/create', { method: 'POST', body: JSON.stringify(jsonBody), headers: { 'Content-Type': 'application/json' } });
        if (result.success) loadBlogPosts();
        closeModals();
    });
}

function createPostSourceRow(source = {}) {
    const row = document.createElement('div');
    row.className = 'create-post-source';
    row.innerHTML = `
        <label>
            <i class="fa-solid fa-calendar"></i>
            <input type="date" name="source_date" aria-label="Source date">
        </label>
        <label>
            <i class="fa-solid fa-link"></i>
            <input type="url" name="source_url" placeholder="https://example.com/article" aria-label="Source URL">
        </label>
        <label>
            <i class="fa-solid fa-users"></i>
            <input type="text" name="source_authors" placeholder="Author 1, Author 2" aria-label="Source authors">
        </label>
        <button type="button" class="danger-button remove-post-source" aria-label="Remove source">
            <i class="fa-solid fa-trash"></i>
        </button>
    `;
    row.querySelector('[name="source_date"]').value = source.date || '';
    row.querySelector('[name="source_url"]').value = source.url || '';
    row.querySelector('[name="source_authors"]').value = Array.isArray(source.authors) ? source.authors.join(', ') : '';
    return row;
}

function getPostSources(form) {
    return [...form.querySelectorAll('.create-post-source')].map((sourceRow, index) => {
        const date = sourceRow.querySelector('[name="source_date"]')?.value.trim();
        const url = sourceRow.querySelector('[name="source_url"]')?.value.trim();
        const authors = sourceRow.querySelector('[name="source_authors"]')?.value.trim();

        if (!date && !url && !authors) return null;
        if (!date || !url) throw new Error(`Source ${index + 1} requires both a date and a URL.`);
        const parsedDate = new Date(`${date}T00:00:00Z`);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
            throw new Error(`Source ${index + 1} must use a valid ISO date.`);
        }

        try {
            const parsedUrl = new URL(url);
            if (!['http:', 'https:'].includes(parsedUrl.protocol)) throw new Error('Unsupported URL protocol');
        } catch {
            throw new Error(`Source ${index + 1} must use a valid HTTP(S) URL.`);
        }

        return {
            date,
            url,
            ...(authors ? { authors: authors.split(',').map((author) => author.trim()).filter(Boolean) } : {})
        };
    }).filter(Boolean);
}

export function addPostSource(containerId = 'createPostSources') {
    document.getElementById(containerId)?.append(createPostSourceRow());
}

export function removePostSource(button) {
    button.closest('.create-post-source')?.remove();
}

window.addPostSource = addPostSource;
window.removePostSource = removePostSource;

/**
 * Load the admin panel sections when the admin page is accessed
 */
export function loadAdminPanel() {
    loadTablesList();
    loadBlogPosts();
    loadBlogTopics();
}