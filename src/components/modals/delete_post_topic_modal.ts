import type { LangDict } from '../../types.ts';
import { translate } from '../../utils.ts';
import { basicModal } from './modal.ts';

export function deletePostTopicModal(langDict: LangDict) {
    return basicModal(langDict, 'delete-post-topic-popup', false, `
        <h2>${translate(langDict, 'form.delete_post_topic.title')}</h2>
        <div class="form-buttons">
            <button type="button" onclick="hidePopup('delete-post-topic-popup')">
                <i class="fa-solid fa-xmark"></i>
                ${translate(langDict, 'form.delete_post_topic.cancel')}
            </button>
            <button class="danger-button" type="button" onclick="deleteBlogTopic()">
                <i class="fa-solid fa-trash"></i>
                ${translate(langDict, 'form.delete_post_topic.action')}
            </button>
        </div>
    `);
}
