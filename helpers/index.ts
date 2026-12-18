import type {HelperDelegate, HelperOptions} from 'handlebars';

import luxon from './luxon.js';

/**
 * Create an array out of all function parameters (except the Handlebars "options").
 */
const array = <T>(...values: (T | HelperOptions)[]): T[] => values.slice(0, -1) as T[];

/**
 * PHP array_values()
 */
const arrayValues = <T>(object: Record<string, T>): T[] => Object.values(object);

/**
 * Return the first truthy parameter.
 */
const coalesce = <T>(...values: (T | HelperOptions)[]): T | null => {
    // Note: last parameter is Handlebars "options", we don't want that
    return (values.slice(0, -1).find(Boolean) as T | undefined) ?? null;
};

/**
 * Concat all function parameters together (except the Handlebars "options").
 */
const concat = (...values: unknown[]): string => values.slice(0, -1).map(String).join('');

/**
 * Flatten an array.
 */
const flat = <T>(array: T[][]): T[] => array.flat<T[][]>();

/**
 * Perform a global regex replacement on a string.
 */
const replace = (str: unknown, pattern: unknown, replacement: unknown): string => {
    if (typeof str !== 'string') {
        return '';
    }

    if (typeof pattern !== 'string') {
        return str;
    }

    if (typeof replacement !== 'string') {
        replacement = '';
    }

    return str.replace(new RegExp(pattern, 'g'), replacement as string);
};

/**
 * Reverse an array or a string.
 *
 * Note: necessary because handlebars-helpers defines this function twice.
 */
const reverse = <T>(val: T[] | string | undefined): T[] | string | undefined => {
    if (Array.isArray(val)) {
        val.reverse();
        return val;
    }
    if (val && typeof val === 'string') {
        return val.split('').toReversed().join('');
    }
    return undefined;
};

/**
 * Remove objects from an array that have a duplicate value at a key.
 */
const uniqueBy = <K extends PropertyKey, T extends Record<K, unknown>>(array: T[], key: K): T[] => {
    const seenKeys: T[K][] = [];
    return array.reduce<T[]>((acc, val) => {
        if (!seenKeys.includes(val[key])) {
            acc.push(val);
            seenKeys.push(val[key]);
        }
        return acc;
    }, []);
};

/**
 * Custom Handlebars helpers, keyed by the name they're used by in templates.
 */
export default {
    array,
    array_values: arrayValues,
    coalesce,
    concat,
    flat,
    luxon,
    replace,
    reverse,
    unique_by: uniqueBy,
} satisfies Record<string, HelperDelegate>;
