import { api } from '../panel.js';
import { API_BASE } from '../utils/api.js';
import { createNotification } from '../utils/toast.js';

/**
 * Sets up a download row with the provided data.
 * 
 * @param {*} root - The root element of the row to be populated. 
 * @param {*} param1 - An object containing download properties such as releaseName, isPreRelease, assetName, description, repo, and assetId.
 * @returns {HTMLElement} The populated row element.
 */
function setupDownloadRow(root, { releaseDate, releaseName, isPreRelease, description, repo, assets }) {
    root.querySelector('.row-release').textContent = releaseName;
    root.querySelector('.row-release-date').textContent = releaseDate;
    root.querySelector('.row-prerelease').textContent = isPreRelease ? 'Yes' : 'No';
    root.querySelector('.row-desc').textContent = description;

    const select = root.querySelector('.asset-selector');
    const link = root.querySelector('.download-link');

    const updateLink = (asset) => {
        if (!asset || !link) return;
        link.href = `${API_BASE}/download?product=${encodeURIComponent(repo)}&assetName=${encodeURIComponent(asset.name)}&assetId=${asset.id}`;
    };

    // Populate dropdown with all assets in this release
    assets.forEach(asset => {
        const option = document.createElement('option');
        option.value = asset.id;
        option.textContent = asset.name;
        select.appendChild(option);
    });

    if (assets.length > 0) updateLink(assets[0]); // Default to first asset

    // Update link whenever the user picks another asset
    select.addEventListener('change', () => {
        const selected = assets.find(a => String(a.id) === select.value);
        updateLink(selected);
    });

    return root;
}

/**
 * Sets up the download jump bar with links to each repository.
 * 
 * @param {*} repositoriesEntries - An array of repository entries, where each entry is a tuple of [repoName, repoData].
 */
async function setupDownloadJumpBar(repositoriesEntries) {
    const jumpBar = document.querySelector('.jump-bar .jump-links');
    if (!jumpBar) return;

    const fragment = document.createDocumentFragment();
    repositoriesEntries.forEach(([repo]) => {
        /* Create the <a> element */
        const pill = document.createElement('a');
        pill.href = `#repo-${repo}`;
        pill.className = 'jump-pill';

        /* Create the span */
        const span = document.createElement('span');
        span.textContent = repo;
        pill.appendChild(span);

        /* Append the pill to the fragment */
        fragment.appendChild(pill);
    });

    jumpBar.replaceChildren(fragment);
}

export async function loadDownloads() {
    const grid = document.getElementById('downloads-grid');
    const repoTmpl = document.getElementById('tmpl-download-repo');
    const rowTmpl = document.getElementById('tmpl-download-row');
    if (!grid || !repoTmpl || !rowTmpl) return;

    try {
        const repositories = await api('/download/list');
        const entries = Object.entries(repositories || {});
        if (!entries.length) {
            grid.innerHTML = '<p class="text-secondary">No downloadable assets found.</p>';
            return;
        }

        /* Setup download jumpbar */
        await setupDownloadJumpBar(entries);

        /* Setup download tables */
        const fragment = document.createDocumentFragment();
        for (const [repo, data = {}] of entries) {
            const repoNode = repoTmpl.content.cloneNode(true);

            /* Set the name and id */
            repoNode.querySelector('.download-repository').id = `repo-${repo}`;
            repoNode.querySelector('.repo-name').textContent = repo;
            
            const tbody = repoNode.querySelector('.repo-rows');
            const tagMap = new Map((data.tags || []).map(t => [t.tag || t.name, t.message || '']));
            const rowsFragment = document.createDocumentFragment();

            (data.releases || []).forEach(rel => {
                const releaseDate = rel.publishedAt ? new Date(rel.publishedAt).toLocaleDateString(document.documentElement.lang, { year: 'numeric', month: 'short', day: 'numeric' }) : '-';
                const tag = rel.tagName || rel.tag_name;
                const desc = tagMap.get(tag) || rel.body || '-';
                const assets = (rel.assets || []).filter(a => a?.name);

                if (assets.length === 0) return;

                const rowNode = setupDownloadRow(rowTmpl.content.cloneNode(true), {
                    releaseDate,
                    releaseName: rel.name || tag || 'Unreleased',
                    isPreRelease: Boolean(rel.prerelease),
                    description: desc,
                    repo,
                    assets
                });
                rowsFragment.append(rowNode);
            });

            if (rowsFragment.children.length > 0) tbody.append(rowsFragment);
            else tbody.innerHTML = '<tr><td colspan="5" class="text-secondary">No downloadable assets found.</td></tr>';

            fragment.append(repoNode);
        }

        grid.replaceChildren(fragment);
    } catch (e) {
        console.error('Failed to load downloads.', e);
        createNotification('Failed to load downloads', 'error');
    }
}