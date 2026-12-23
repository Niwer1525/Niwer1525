import type { LangDict } from '../../types.ts';
import { translate } from '../../utils.ts';
import { basicModal } from './modal.ts';

export function contactModal(langDict: LangDict) {
  return basicModal(langDict, 'contact-popup', false, `
    <h2>${translate(langDict, 'form.contact.title')}</h2>
    <label>
        <i class="fa fa-user"></i>
        <input type="text" name="name" placeholder="John Doe" required autocomplete="name">
    </label>
    <label>
        <i class="fa fa-envelope"></i>
        <input type="email" name="email" placeholder="john.doe@example.com" required autocomplete="email">
    </label>
    <label>
        <i class="fa fa-comment"></i>
        <textarea name="message" placeholder="Message" required></textarea>
    </label>
    <label class="file-drop">
        <i class="fa fa-paperclip"></i>
        <div>
            <small>${translate(langDict, 'form.contact.drop')}</small>
            <small>PDF, DOC, DOCX, TXT, images</small>
        </div>
        <input type="file" name="attachment" multiple accept=".pdf,.doc,.docx,.txt,image/*" data-remove-label="${translate(langDict, 'btn.remove_file')}">
    </label>
    <ul class="file-list" aria-live="polite"></ul>
    <button type="submit"><i class="fa fa-paper-plane"></i>${translate(langDict, 'btn.send')}</button>
    <hr>
    <a href="mailto:contact@niwer.dev" class="button">
        <i class="fa fa-envelope"></i>
        ${translate(langDict, 'btn.open_email')}
    </a>
    <span onclick="copyEmail()" class="email-link">
        contact@niwer.dev
    </span>
  `);
}