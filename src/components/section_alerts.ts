import { translate } from '../utils.ts';

export function sectionAlert(iconClass: string, title: string, message: string, actionButton = '') {
    return `
        <div class="alert-section">
            <div class="alert-content">
                <div class="alert-icon">
                    <i class="${iconClass}"></i>
                </div>
                <div class="alert-text">
                    <h3>${title}</h3>
                    <span class="text-secondary">${message}</span>
                </div>
            </div>
            ${actionButton}
        </div>
    `;
}

export function purchaseAlert(langDict: Record<string, string> = {}) {
    return `
        <section id="purchase-alert" class="hidden">
            ${sectionAlert(
                'fa-solid fa-basket-shopping',
                translate(langDict, 'purchase_alert.title'),
                translate(langDict, 'purchase_alert.description'),
                `
                <button type="button" class="button" onclick="showPopupAndSwitchTab('auth-popup', 'login')">
                    ${translate(langDict, 'purchase_alert.action')} <i class="fa-solid fa-arrow-right"></i>
                </button>
                `
            )}
        </section>
    `;
}