/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import type { ThemeAPI } from "../../theme/themeApi";

import { isRecord, isThemeColor } from "./customThemeToBlueprintTokens";

/**
 * Merges a nested provider's theme over its parent's. Fields the child sets replace the parent's; groups such as
 * `colors` merge field by field. A string or `{ light, dark }` color replaces its counterpart whole.
 */
export function mergeThemes(parent: ThemeAPI, child: ThemeAPI): ThemeAPI {
    return mergeFields(parent, child) as ThemeAPI;
}

function mergeFields(parent: object, child: object): object {
    const parentFields = new Map(Object.entries(parent));
    const childFields = Object.entries(child)
        .filter(([, childValue]) => childValue !== undefined)
        .map(([field, childValue]): [string, unknown] => {
            const parentValue = parentFields.get(field);
            return [
                field,
                isGroup(parentValue) && isGroup(childValue) ? mergeFields(parentValue, childValue) : childValue,
            ];
        });
    return Object.fromEntries([...parentFields, ...childFields]);
}

function isGroup(value: unknown): value is Readonly<Record<string, unknown>> {
    return isRecord(value) && !isThemeColor(value);
}
