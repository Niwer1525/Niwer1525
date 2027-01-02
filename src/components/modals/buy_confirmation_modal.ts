import type { LangDict } from '../../types.ts';
import { escapeHtml, translate } from '../../utils.ts';
import { basicModal } from './modal.ts';

export function buyConfirmationModal(langDict: LangDict, termsVersion: string) {
    return basicModal(langDict, 'buy-confirmation-popup', false, `
        <h2>${translate(langDict, 'form.buy_confirmation.title')}</h2>
        <input type="hidden" name="price_id">
        <input type="hidden" name="terms_version" value="${escapeHtml(termsVersion)}">
        <label class="text-content">
            <input type="checkbox" name="accept_terms" value="true" required>
            <span class="text-secondary">${translate(langDict, 'form.buy_confirmation.tos', ['/legal#terms_of_sale'])}</span>
        </label>
        <label class="text-content hidden" id="subscription-retractation-right">
            <input type="checkbox" name="immediate_access" value="true">
            <span class="text-secondary">${translate(langDict, 'form.buy_confirmation.subscription_retractation_right')}</span>
        </label>
        <div class="text-content">
            <p>
                ${translate(langDict, 'form.buy_confirmation.other_policies', ['/legal#terms_of_use', '/legal#privacy_policy'])}
            </p>
        </div>
        <button type="submit">
            <i class="fa-solid fa-check"></i>
            ${translate(langDict, 'form.buy_confirmation.action')}
        </button>
    `);
}