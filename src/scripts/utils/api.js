export const API_BASE = process.env.API_BASE_URL || 'https://panel.niwer.dev';

/**
 * Makes an API request to the specified path with the given options.
 * 
 * @param {*} path - The API endpoint path to request. 
 * @param {*} options - The options for the fetch request, including method, headers, body, and responseType.
 * @returns {Promise<*>} A promise that resolves with the response payload or rejects with an error.
 */
export async function apiRequest(path, options = {}) {
    const { responseType, ...fetchOptions } = options;
    const headers = new Headers(options.headers || {});
    const isFormData = options.body instanceof FormData;
    const isURLSearch = options.body instanceof URLSearchParams;

    if (options.body && !isFormData && !isURLSearch && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(API_BASE + path, {
        credentials: 'include',
        ...fetchOptions,
        headers
    });
    const contentType = response.headers.get('content-type') || '';
    const payload = response.ok && responseType === 'blob'
        ? await response.blob()
        : contentType.includes('json') ? await response.json() : await response.text();

    if (response.ok) return payload;

    const error = new Error(typeof payload === 'string' ? payload : payload?.message || response.statusText);
    error.status = response.status;
    throw error;
}
