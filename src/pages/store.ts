import { defaultLayout } from '../components/layout.ts';
import { buyConfirmationModal } from '../components/modals/buy_confirmation_modal.ts';
import { jumpBar } from '../components/nav.ts';
import { sectionAlert } from '../components/section_alerts.ts';
import { renderPackageCard } from '../components/store/packageCard.ts';
import type { CategoryData, JumpLink, LangDict, StoreContext, TermsVersion } from '../types.ts';
import { loadJson, translate } from '../utils.ts';

function slugify(value: string | number): string {
    return String(value)
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'category';
}

/**
 * Renders the HTML for category sections, including nested subcategories and package cards.
 * 
 * @param node The category data to render
 * @param parentPath The path of the parent category, used to create unique section IDs
 * @param context The store context containing language, payment links, and Stripe prices
 * @param outLinks An array to collect jump links for the rendered sections
 * @returns A promise that resolves to the HTML string for the category sections
 */
async function renderCategorySections(node: CategoryData, parentPath: string, context: StoreContext, outLinks: JumpLink[]): Promise<string> {
    const id = slugify(node.id ?? node.slug ?? node.name ?? 'category');
    const currentPath = parentPath ? `${parentPath}-${id}` : id;
    const sectionId = `section-${currentPath}`;
    const displayName = node.name || node.id || node.slug || id;

    let html = '';
    const validPackages = (node.packages || []).filter(p => Boolean(!p.isHidden)); // Filter out hidden packages

    // Render cards directly on this category or subcategory
    if (validPackages.length > 0) {
        /* Add a jumpbar pill */
        outLinks.push({ id: sectionId, label: displayName, count: validPackages.length });

        /* The section HTML */
        html += `
            <section id="${sectionId}">
                <h2>${displayName}</h2>
                <div class="articles-grid large-card">
                    ${(await Promise.all(
                        validPackages.map(pkg => renderPackageCard({ ...pkg, categoryId: id }, context))
                    )).join('')}
                </div>
            </section>
        `;
    }

    /* Add nested categories */
    if (Array.isArray(node.subcategories) && node.subcategories.length > 0) {
        for (const sub of node.subcategories) html += await renderCategorySections(sub, currentPath, context, outLinks);
    }

    return html;
}

async function fetchStripePrices(apiBaseUrl: string): Promise<StoreContext['stripePrices']> {
    try {
        const response = await fetch(`${apiBaseUrl}/stripe_prices`);
        if (!response.ok) throw new Error(`Could not fetch Stripe prices: ${response.statusText}`);

        const payload = await response.json();
        const prices = Array.isArray(payload) ? payload : payload.data;
        if (!Array.isArray(prices)) throw new Error('Stripe prices response does not contain a data array');

        const byId: StoreContext['stripePrices']['byId'] = {};
        const byProduct: StoreContext['stripePrices']['byProduct'] = {};
        for (const price of prices) {
            if (!price?.id || price.unit_amount == null) continue;

            const value = {
                amount: Number(price.unit_amount) / 100,
                currency: price.currency || 'EUR'
            };
            byId[price.id] = value;

            const productId = price.product?.metadata?.product_id;
            if (productId) {
                const productKey = String(productId).replace(/-/g, '_');
                (byProduct[productKey] ||= []).push({
                    ...value,
                    id: price.id,
                    isDefault: price.product.default_price === price.id
                });
            }
        }

        return { byId, byProduct };
    } catch (error) {
        console.error('Error loading Stripe prices:', error);
        return { byId: {}, byProduct: {} };
    }
}

export async function render(lang = 'en', langDict: LangDict = {}, { apiBaseUrl = '' }: { apiBaseUrl?: string } = {}): Promise<string> {
    const catalog = await loadJson('src/data/', 'store_catalog.json');
    const termsVersion = await loadJson('', 'terms_version.json') as unknown as TermsVersion;
    const categories = Array.isArray(catalog.categories) ? catalog.categories as CategoryData[] : [];
    const stripePrices = await fetchStripePrices(apiBaseUrl);
    const context = {
        lang,
        langDict,
        defaultCurrency: typeof catalog.currency === 'string' ? catalog.currency : 'EUR',
        stripePrices
    };

    /* Categories and jumpbar */
    const jumpLinks: JumpLink[] = [];
    let sectionsHtml = '';
    for (const cat of categories) sectionsHtml += await renderCategorySections(cat, '', context, jumpLinks);

    /* Create an alert for when there are no packages */
    const noPackageHtml = `
        <section>
            ${sectionAlert('fa-solid fa-triangle-exclamation', translate(langDict, 'store.alert.no_package.title'), ``, ``)}
        </section>
    `;

    /* The main content */
    const content = `
        ${jumpLinks.length > 0 ? jumpBar(langDict, 'Store Sections', translate(langDict, 'store.categories'), jumpLinks) : ''}
        <section>
            ${sectionAlert(
                'fa-solid fa-basket-shopping', 
                translate(langDict, 'store.alert.title'),
                translate(langDict, 'store.alert.description'),
                `
                <a href="/panel" class="button" onclick="showPopupAndSwitchTab('auth-popup', 'login')">
                    ${translate(langDict, 'store.alert.action')} <i class="fa-solid fa-arrow-right"></i>
                </a>
                `
        )}
        </section>
        ${sectionsHtml || noPackageHtml}
        ${buyConfirmationModal(langDict, termsVersion.terms_of_sale.version)}
    `;

    return defaultLayout({
        page: 'store',
        lang,
        langDict,
        title: `${translate(langDict, 'btn.store')} | Erwin Redoté (Niwer)`,
        description: 'Explore software products, Minecraft mods, and development services by Erwin Redoté.',
        canonical: 'https://niwer.dev/store.html',
        content
    });
}