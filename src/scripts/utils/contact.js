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

// Attachments: click to choose, or drop files anywhere on the contact popup
const selectedFiles = new WeakMap();
const fileKey = file => `${file.name}|${file.size}|${file.lastModified}`;

// Dropped files bypass the `accept` attribute, so check it here
function isAccepted(file, accept) {
    return accept.split(',').map(rule => rule.trim().toLowerCase()).some(rule => rule.endsWith('/*') ? file.type.startsWith(rule.slice(0, -1)) : file.name.toLowerCase().endsWith(rule));
}

function formatSize(bytes) {
    const [value, unit] = bytes >= 1e6 ? [bytes / 1e6, 'megabyte'] : bytes >= 1e3 ? [bytes / 1e3, 'kilobyte'] : [bytes, 'byte'];
    return new Intl.NumberFormat(document.documentElement.lang || undefined, { style: 'unit', unit, maximumFractionDigits: 1 }).format(value);
}

function setFiles(input, files) {
    // input.files is what FormData sends, so keep it in sync with the list
    const transfer = new DataTransfer();
    files.forEach(file => transfer.items.add(file));
    input.files = transfer.files;
    selectedFiles.set(input, files);
    renderFiles(input, files);
}

function addFiles(input, incoming) {
    const files = new Map((selectedFiles.get(input) ?? []).map(file => [fileKey(file), file]));
    for (const file of incoming) {
        if (isAccepted(file, input.accept)) files.set(fileKey(file), file);
    }
    setFiles(input, [...files.values()]);
}

function renderFiles(input, files) {
    const list = input.form.querySelector('.file-list');
    list.replaceChildren(...files.map(file => {
        const item = document.createElement('li');

        const name = document.createElement('span');
        name.className = 'file-name';
        name.textContent = name.title = file.name;

        const size = document.createElement('span');
        size.className = 'file-size';
        size.textContent = formatSize(file.size);

        const remove = document.createElement('button');
        remove.type = 'button';
        remove.ariaLabel = `${input.dataset.removeLabel} ${file.name}`;
        remove.innerHTML = '<i class="fa fa-times"></i>';
        remove.addEventListener('click', () => {
            setFiles(input, selectedFiles.get(input).filter(other => other !== file));
            input.focus();
        });

        item.append(name, size, remove);
        return item;
    }));
}

document.addEventListener('change', event => {
    if (event.target.matches('#contact-popup-form input[type="file"]')) addFiles(event.target, [...event.target.files]);
});

document.addEventListener('reset', event => {
    if (event.target.id !== 'contact-popup-form') return;
    const input = event.target.querySelector('input[type="file"]');
    selectedFiles.delete(input);
    renderFiles(input, []);
});

for (const type of ['dragenter', 'dragover', 'dragleave', 'drop']) {
    document.addEventListener(type, event => {
        // the target can be a text node while dragging
        const element = event.target instanceof Element ? event.target : event.target.parentElement;
        const popup = element?.closest('#contact-popup');
        if (!popup || !event.dataTransfer.types.includes('Files')) return;

        event.preventDefault(); // stops the browser from opening the file
        const zone = popup.querySelector('.file-drop');
        const leaving = type === 'drop'
            || (type === 'dragleave' && !popup.contains(event.relatedTarget));
        zone.classList.toggle('dragging', !leaving);

        if (type === 'drop') addFiles(zone.querySelector('input'), event.dataTransfer.files);
    });
}