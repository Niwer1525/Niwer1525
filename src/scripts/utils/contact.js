import { handleFormSubmit } from '../main.js';
import { hidePopup } from './modals.js';
import { createNotification } from './toast.js';
import { API_BASE } from './api.js';

document.addEventListener('submit', event => {
    if (event.target?.id !== 'contact-popup-form') return;

    handleFormSubmit(event, async (form, formData) => {
        const response = await fetch(`${API_BASE}/email/contact`, {
            method: 'POST',
            body: formData
        });
        if (!response.ok) throw new Error('An error occurred while sending the message.');

        createNotification('Message sent successfully!');
        hidePopup('contact-popup');
        form.reset();
    });
});
