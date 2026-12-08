/*
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

const TOKEN_THEME_ROOT = ".bp6-theme-root[data-bp-color-scheme]";
// Legacy dark selectors apply outside opted-in roots; :where keeps their original specificity.
const OUTSIDE_TOKEN_THEME = `:not(:where(${TOKEN_THEME_ROOT}, ${TOKEN_THEME_ROOT} *))`;

export const DARK_TOKEN_SELECTOR = [
    '.bp6-theme-root[data-bp-color-scheme="dark"]',
    `[data-bp-color-scheme="dark"]${OUTSIDE_TOKEN_THEME}`,
    `.bp6-dark${OUTSIDE_TOKEN_THEME}`,
].join(",\n");
