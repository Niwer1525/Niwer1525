import { escapeHtml } from '../../utils.ts';

export const blogPrefix = (lang: string): string => (lang === 'en' ? '/blog/' : `/${lang}/blog/`);

/**
 * Renders a date string in a human-readable format based on the provided language.
 * 
 * @param val The date string to be formatted. 
 * @param lang The language code used for formatting the date (e.g., 'en' for English, 'fr' for French).
 * @returns A string containing the formatted date wrapped in a span element with a calendar icon.
 */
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

/**
 * Renders the reading time in minutes for a blog post.
 * 
 * @param minutes The estimated reading time in minutes. If the value is negative or not a number, an empty string is returned. 
 * @returns A string containing the reading time wrapped in a span element with a stopwatch icon.
 */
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