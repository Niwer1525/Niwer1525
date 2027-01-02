import type { LangDict } from '../../types.ts';
import { dashboardLayout } from '../../components/layout.ts';
import { translate } from '../../utils.ts';

function repositoryTemplate(langDict: LangDict) {
    return `
        <template id="tmpl-download-repo">
            <section class="download-repository">
                <h2 class="repo-name"></h2>
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>${translate(langDict, "downloads.release_date")}</th>
                                <th>${translate(langDict, "downloads.release")}</th>
                                <th>${translate(langDict, "downloads.prerelease")}</th>
                                <th>${translate(langDict, "downloads.asset")}</th>
                                <th>${translate(langDict, "downloads.description")}</th>
                                <th>${translate(langDict, "downloads.download")}</th>
                            </tr>
                        </thead>
                        <tbody class="repo-rows"></tbody>
                    </table>
                </div>
            </section>
        </template>
    `
}

function assetRowTemplate(langDict: LangDict) {
    return `
        <template id="tmpl-download-row">
            <tr>
                <td class="row-release-date"></td>
                <td class="row-release"></td>
                <td class="row-prerelease"></td>
                <td class="row-asset">
                    <select class="asset-selector form-select"></select>
                </td>
                <td class="row-desc"></td>
                <td class="download-action">
                    <a class="button download-link" title="Download" target="_blank">
                        <i class="fa-solid fa-cloud-arrow-down"></i>
                    </a>
                </td>
            </tr>
        </template>
    `
}

export async function render(lang: string, langDict: LangDict) {
    const content = `
        <div class="jump-bar-container">
            <nav class="jump-bar" aria-label="">
                <span class="jump-title">${translate(langDict, "jumpbar.panel.downloads.title")}: </span>
                <div class="jump-links">
                    <!-- Jump links will be dynamically populated here -->
                </div>
            </nav>
        </div>

        <section>
            <div id="downloads-grid">
                <p class="text-secondary">${translate(langDict, "downloads.loading")}</p>
            </div>
        </section>
        ${repositoryTemplate(langDict)}
        ${assetRowTemplate(langDict)}
    `;

    return dashboardLayout({
        page: 'downloads',
        lang,
        langDict,
        title: 'Dashboard - Downloads | Erwin Redoté',
        description: 'Download the latest releases and assets for our projects. Stay up-to-date with the newest features and improvements.',
        canonical: 'https://niwer.dev/panel/downloads.html',
        content
    });
}
