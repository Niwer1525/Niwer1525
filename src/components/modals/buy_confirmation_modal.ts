import type { LangDict } from '../../types.ts';
import { translate } from '../../utils.ts';
import { basicModal } from './modal.ts';

export function buyConfirmationModal(langDict: LangDict) {
    return basicModal(langDict, 'buy-confirmation-popup', false, `
        <h2>${translate(langDict, 'form.buy_confirmation.title')}</h2>
        <label class="text-content">
            <input type="checkbox" name="confirmation" required>
            <span class="text-secondary">${translate(langDict, 'form.buy_confirmation.tos', ['/legal#terms_of_sale'])}</span>
        </label>
        <label class="text-content hidden" id="subscription-retractation-right">
            <input type="checkbox" name="confirmation" required>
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