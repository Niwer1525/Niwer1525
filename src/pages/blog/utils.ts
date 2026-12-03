import { escapeHtml } from '../../utils.ts';

export function renderDate(val: string, lang: string): string {
    const d = new Date(val);
    if(isNaN(d.getTime())) return escapeHtml(val || '')
        
    return `
        <span class="text-secondary">
            <i class="fa-solid fa-calendar-days"></i>
            ${d.toLocaleDateString(lang, { year: 'numeric', month: 'long', day: 'numeric' })}
        </span>
    `;
}

export function readingTime(minutes: number | undefined): string {
    const n = Number(minutes);
    if(n < 0 || isNaN(n)) return '';

    return `
        <span class="text-secondary">
            <i class="fa-solid fa-stopwatch"></i>
            ${n} min
        </span>
    `;
}