/**
 * @fileoverview Utility functions and type helpers for UI component styling and composition.
 */

import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merges Tailwind CSS classes efficiently, handling conflicts and conditional classes.
 *
 * @param inputs - CSS class names or conditional class objects.
 * @returns The merged class string.
 */
export function cn(...inputs: ClassValue[]): string {
    return twMerge(clsx(inputs));
}

/**
 * Utility type to remove the `child` property from a type.
 */
export type WithoutChild<T> = T extends { child?: unknown } ? Omit<T, 'child'> : T;

/**
 * Utility type to remove the `children` property from a type.
 */
export type WithoutChildren<T> = T extends { children?: unknown } ? Omit<T, 'children'> : T;

/**
 * Utility type to remove both `child` and `children` properties from a type.
 */
export type WithoutChildrenOrChild<T> = WithoutChildren<WithoutChild<T>>;

/**
 * Utility type to add a `ref` property to a type, typically used for associating an element reference.
 */
export type WithElementRef<T, U extends HTMLElement = HTMLElement> = T & { ref?: U | null };
