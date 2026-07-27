<<<<<<< HEAD:src/platform/frontend/gui/src/lib/utils.ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
=======
/**
 * @fileoverview Utility functions and type helpers for UI component styling and composition.
 */

import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
>>>>>>> 99d4abf (Refactor tests and configurations for improved clarity and organization):packages/ui/src/lib/utils.ts

/**
 * Merges Tailwind CSS classes efficiently, handling conflicts and conditional classes.
 * 
 * @param inputs - CSS class names or conditional class objects.
 * @returns The merged class string.
 */
<<<<<<< HEAD:src/platform/frontend/gui/src/lib/utils.ts
export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
=======
export function cn(...inputs: ClassValue[]): string {
    return twMerge(clsx(inputs));
>>>>>>> 99d4abf (Refactor tests and configurations for improved clarity and organization):packages/ui/src/lib/utils.ts
}

/**
 * Utility type to remove the `child` property from a type.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChild<T> = T extends { child?: any } ? Omit<T, 'child'> : T;

/**
 * Utility type to remove the `children` property from a type.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChildren<T> = T extends { children?: any } ? Omit<T, 'children'> : T;

/**
 * Utility type to remove both `child` and `children` properties from a type.
 */
export type WithoutChildrenOrChild<T> = WithoutChildren<WithoutChild<T>>;

/**
 * Utility type to add a `ref` property to a type, typically used for associating an element reference.
 */
export type WithElementRef<T, U extends HTMLElement = HTMLElement> = T & { ref?: U | null };
