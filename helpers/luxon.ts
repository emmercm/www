import type {HelperOptions} from 'handlebars';
import {DateTime} from 'luxon';

const isHelperOptions = (value: unknown): value is HelperOptions =>
    typeof value === 'object' && value !== null && typeof (value as Partial<HelperOptions>).hash === 'object';

const parseDate = (text: unknown): DateTime => {
    if (text instanceof Date) {
        const date = DateTime.fromJSDate(text);
        if (date.isValid) {
            return date;
        }
    }

    let date = DateTime.fromISO(String(text));
    if (date.isValid) {
        return date;
    }

    date = DateTime.fromRFC2822(String(text));
    if (date.isValid) {
        return date;
    }

    return DateTime.local();
};

export default (str?: unknown, pattern?: unknown): string | null => {
    // Param massaging
    if (isHelperOptions(pattern)) {
        pattern = null;
    }
    if (isHelperOptions(str)) {
        pattern = null;
        str = null;
    }

    const date = parseDate(str).setLocale('en');
    const now = DateTime.local().setLocale('en');

    // Zero params passed, give a default "now" response
    if (!str && !pattern) {
        return now.toLocaleString(DateTime.DATE_FULL);
    }

    // First param is an object (date), give formatted response
    if (typeof str === 'object') {
        if (pattern) {
            return date.toFormat(pattern as string);
        }
        return date.toISO();
    }

    // One param passed (string), use it as format string
    if (typeof str === 'string' && !pattern) {
        return now.toLocaleString(DateTime.DATE_FULL);
    }

    // Two params passed, give formatted response
    return date.toFormat(String(pattern));
};
