import type { LangDict } from '../../types.ts';
import { translate } from '../../utils.ts';
import { basicModal } from './modal.ts';

export function exportDataModal(langDict: LangDict) {
    return basicModal(langDict, 'export-data-popup', false, `
        <h2>${translate(langDict, 'form.export_data.title')}</h2>
        <p class="text-secondary">${translate(langDict, 'form.export_data.description')}</p>
        <label>
            <i class="fa-solid fa-lock"></i>
            <input type="password" name="password" required autocomplete="current-password" aria-label="${translate(langDict, 'form.export_data.password')}">
            <span class="text-secondary">${translate(langDict, 'form.export_data.password')}</span>
        </label>
        <label id="export-data-2fa-code" class="hidden">
            <i class="fa-solid fa-key"></i>
            <input type="text" name="code" autocomplete="one-time-code" disabled aria-label="${translate(langDict, 'form.export_data.code')}">
            <span class="text-secondary">${translate(langDict, 'form.export_data.code')}</span>
        </label>
        <button type="submit">
            <i class="fa-solid fa-download"></i>
            ${translate(langDict, 'form.export_data.action')}
        </button>
    `);
}
