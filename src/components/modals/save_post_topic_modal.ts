import type { LangDict } from '../../types.ts';
import { translate } from '../../utils.ts';
import { basicModal } from './modal.ts';

export function savePostTopicModal(langDict: LangDict) {
    return basicModal(langDict, 'blog-topic-popup', false, `
        <h2>${translate(langDict, 'form.blog_topic.title')}</h2>
        <label>
            <i class="fa-solid fa-link"></i>
            <input type="text" name="slug" id="blogTopicSlug" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxlength="64" placeholder="web-development">
        </label>
        <label>
            <i class="fa-solid fa-language"></i>
            <input type="text" name="label_en" id="blogTopicLabelEn" required maxlength="100" placeholder="Web development">
        </label>
        <label>
            <i class="fa-solid fa-language"></i>
            <input type="text" name="label_fr" id="blogTopicLabelFr" required maxlength="100" placeholder="Développement web">
        </label>
        <button type="submit">${translate(langDict, 'form.blog_topic.action')}</button>
    `);
}