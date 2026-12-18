# Design Tokens Usage

Design tokens are a single source of truth for Blueprint's visual language. They are defined as JSON in `tokens/base/` and compiled to CSS custom properties (prefixed `--bp-`), enabling consistent theming across different color schemes without duplicating style logic in each component.

## Intent tokens

Intent tokens map semantic meaning to colors. Rather than referencing a raw palette value like `--bp-palette-blue-3`, components use `--bp-intent-primary-rest`, which can be remapped per theme or brand.

Five intent types are defined in `tokens/base/intent.tokens.json`, each with interaction states:

| Token pattern           | States                                | Example resolution          |
| ----------------------- | ------------------------------------- | --------------------------- |
| `--bp-intent-default-*` | `rest`, `hover`, `active`, `disabled` | `rest` → `palette.gray.1`   |
| `--bp-intent-primary-*` | same                                  | `rest` → `palette.blue.3`   |
| `--bp-intent-success-*` | same                                  | `rest` → `palette.green.3`  |
| `--bp-intent-warning-*` | same                                  | `rest` → `palette.orange.3` |
| `--bp-intent-danger-*`  | same                                  | `rest` → `palette.red.3`    |

Intent tokens do not change between light and dark themes — the same blue is used for `primary` in both modes. Theme-specific adjustments happen at the surface layer (e.g. `--bp-surface-background-color-primary-rest`) which derives from intent tokens but applies lightness/chroma scaling per theme.

## Surface tokens

Surface tokens control the structural and spatial properties shared across components: borders, border-radius, shadows, spacing, and background colors. They are defined in `tokens/base/surface.tokens.json` with dark-mode overrides in `tokens/themes/dark/surface.tokens.json`.

Key surface tokens used throughout components:

| Token                                                   | Value                                                       | Purpose                                                                                                   |
| ------------------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `--bp-surface-spacing`                                  | `4px`                                                       | Base spacing unit. Components multiply this (e.g. `calc(var(--bp-surface-spacing) * 2)` for 8px padding). |
| `--bp-surface-border-width`                             | `1px`                                                       | Consistent border width for all bordered elements.                                                        |
| `--bp-surface-border-radius`                            | `4px`                                                       | Shared corner radius.                                                                                     |
| `--bp-surface-border-color-default`                     | `intent.default.rest` at 12% alpha                          | Subtle border for default states.                                                                         |
| `--bp-surface-border-color-strong`                      | `intent.default.rest` at 25% alpha                          | More prominent border for outlined elements.                                                              |
| `--bp-surface-border-color-primary`                     | `--bp-palette-blue-3` (light), `--bp-palette-blue-4` (dark) | Primary selection borders and matching tint source.                                                       |
| `--bp-surface-shadow-0` through `--bp-surface-shadow-4` | Multi-layer box shadows                                     | Five elevation levels, from flat (0) to maximum depth (4).                                                |
| `--bp-surface-shadow-{2xs,xs,sm,md,lg,xl}`              | Drop shadows without a ring, lightest to heaviest           | `.bp-next` levels: elevations 0-4 drops (`xs` is buttons). Tooltips and arrows don't use them.            |
| `--bp-button-*`                                         | Set by `components.button`                                  | Button rings and drop shadows inside `.bp-next`; unset, buttons render as by default.                     |

Surface tokens adapt automatically by theme. Default and strong borders derive from the default intent color with low opacity in light mode and switch to white-based borders in dark mode. The primary selection border uses the palette blue shades shown above; override `--bp-surface-border-color-primary` to customize it.

### Surface role backgrounds

`--bp-surface-{role}-background-color`

These name the background of a surface by its role, so every component that shares a role can be themed together:

| Token                                     | Role                                                                          | Light mode                  | Dark mode                  |
| ----------------------------------------- | ----------------------------------------------------------------------------- | --------------------------- | -------------------------- |
| `--bp-surface-app-background-color`       | The base canvas content sits on                                               | `--bp-palette-light-gray-5` | `--bp-palette-dark-gray-1` |
| `--bp-surface-container-background-color` | An in-flow surface that groups content on the canvas, such as Card and Navbar | `--bp-palette-white`        | `--bp-palette-dark-gray-2` |
| `--bp-surface-panel-background-color`     | A surface that floats or overlays above the canvas, such as Popover and Menu  | `--bp-palette-white`        | `--bp-palette-dark-gray-3` |

### Surface background colors, layers, and layer overrides

Beyond structural properties, surface tokens provide a three-tier system for background color and compositing. Each tier builds on the one below it.

#### Background colors

`--bp-surface-background-color-{intent}-{state}`

These are fully resolved, ready-to-use background colors for each intent and interaction state. For the **default** intent, they are derived from intent colors with lightness/chroma scaling — `default-rest` compiles to white in light mode despite deriving from gray, because the token applies `lightnessScale: 1.909`:

| Token                                            | Light mode | Dark mode                            |
| ------------------------------------------------ | ---------- | ------------------------------------ |
| `--bp-surface-background-color-default-rest`     | `#ffffff`  | Derived with `lightnessScale: 0.248` |
| `--bp-surface-background-color-default-hover`    | `#f6f7f9`  | Darker gray                          |
| `--bp-surface-background-color-default-active`   | `#edeff2`  | Darker gray                          |
| `--bp-surface-background-color-default-disabled` | `#ffffff`  | Derived with `lightnessScale: 0.319` |

For **non-default** intents (primary, success, warning, danger), background colors pass through directly from the intent tokens with no derivation — the same blue works in both themes.

Dark mode overrides in `tokens/themes/dark/surface.tokens.json` only redefine the `default` background colors with different scaling factors. Non-default intents need no dark override.

#### Layer colors

`--bp-surface-layer-color-{intent}`

These are semi-transparent tints of each intent color, controlled by a shared opacity token:

| Token                              | Value                             |
| ---------------------------------- | --------------------------------- |
| `--bp-surface-layer-opacity`       | `0.05` (5%)                       |
| `--bp-surface-layer-color-default` | `intent.default.rest` at 5% alpha |
| `--bp-surface-layer-color-primary` | `intent.primary.rest` at 5% alpha |
| `--bp-surface-layer-color-success` | `intent.success.rest` at 5% alpha |
| `--bp-surface-layer-color-warning` | `intent.warning.rest` at 5% alpha |
| `--bp-surface-layer-color-danger`  | `intent.danger.rest` at 5% alpha  |

In browsers supporting modern color syntax, each layer-color reactively references the opacity token:

```css
--bp-surface-layer-color-primary: color-mix(
    in srgb,
    var(--bp-intent-primary-rest) calc(var(--bp-surface-layer-opacity) * 100%),
    transparent
);
```

`--bp-surface-layer-opacity` acts as a shared control knob — changing it from `0.05` to `0.1` makes every layer-color denser at once.

#### Stackable layers

`--bp-surface-layer-{intent}`

These wrap each layer-color in `linear-gradient()` so they can be composited as background images:

```css
--bp-surface-layer-primary: linear-gradient(#2d72d20d 0 0);
```

This exists because CSS `background-color` only accepts one value, but `background-image` supports stacking multiple layers. The `linear-gradient(color 0 0)` trick creates a solid-color gradient that can be layered on top of a background:

```scss
// Stack a primary tint on top of the default surface
background-color: var(--bp-surface-background-color-default-rest);
background-image: var(--bp-surface-layer-primary);
```

The wrapping is triggered by the `com.blueprint.role: "stackable-layer"` annotation in the token JSON. The build system in `sd.config.ts` detects this role and applies the `linear-gradient()` wrapper during compilation.

## Surface divider colors

Use divider colors for separators between content, including CardList items. Both tokens switch from black in light mode to white in dark mode.

| Token                              | Light mode   | Dark mode    |
| ---------------------------------- | ------------ | ------------ |
| `--bp-surface-divider-color`       | Black at 15% | White at 20% |
| `--bp-surface-divider-color-muted` | Black at 10% | White at 10% |

## Link color

`--bp-typography-color-link` colors text links at rest and on hover: `--bp-palette-blue-2` in light mode and `--bp-palette-blue-5` in dark mode. The Theme API sets it from `colors.text.link`. Tooltips invert their colors and keep the default link colors. A `<code>` element styled with `Classes.CODE` inside a link reads `--bp-typography-color-link-code`, which defaults to its own color (`--bp-palette-blue-3` in light mode, `--bp-palette-gray-4` in dark mode) and follows `colors.text.link` when a theme sets it.

## Example: Button component

The Button component (`src/components/button/`) demonstrates how surface and intent tokens work together. The key files are `_common.scss` (shared mixins) and `_button.scss` (component styles).

> [!NOTE]
> The Button component in dark mode currently derives the `active` and `hover` states for minimal and outline buttons from the `rest` token. This is expected to be updated with an updated palette.

### Surface tokens in Button

Surface tokens control the button's dimensions and structural properties:

```scss
// Layout — spacing token used as a multiplier base
height: calc(var(--bp-surface-spacing) * 7.5); // 30px default height
padding: var(--bp-surface-spacing) calc(var(--bp-surface-spacing) * 2); // 4px 8px
border-radius: var(--bp-surface-border-radius); // 4px

// Box shadow — two layers: inset border + depth shadow
box-shadow:
    inset 0 0 0 var(--bp-surface-border-width)
        color-mix(in oklch, var(--bp-surface-border-color-strong) 90%, var(--bp-palette-black)),
    0 1px 2px color-mix(in srgb, var(--bp-palette-black) 10%, transparent);
```

The button's box-shadow has two layers that use tokens differently:

- **Inset border layer**: Simulates a 1px border using `--bp-surface-border-width`. In light mode, `--bp-surface-border-color-strong` is mixed 90% with `--bp-palette-black` to darken the gray token toward black for sufficient contrast. In dark mode, `--bp-surface-border-color-default` is scaled to 50% with `transparent` to halve the token's built-in 20% alpha down to 10%.
- **Depth shadow layer**: Uses `--bp-palette-black` at varying opacity (`10%` at rest, `20%` on hover/active) for a consistent drop shadow across themes.

The large button variant simply scales the multiplier: `calc(var(--bp-surface-spacing) * 10)` for height and `calc(var(--bp-surface-spacing) * 4)` for horizontal padding.

### Intent tokens in Button

Intent tokens drive the button's color across every interaction state. For non-default intents (primary, success, warning, danger), a Sass map wires each intent to its tokens:

```scss
$button-intent-states: (
    "primary": (
        var(--bp-intent-primary-rest),
        // background
        var(--bp-intent-primary-hover),
        // background on hover
        var(--bp-intent-primary-active),
        // background on active
        var(--bp-intent-primary-foreground),
        // text color
    ), // success, warning, danger follow the same pattern
);
```

Disabled states reference `--bp-intent-default-disabled` at reduced opacity, and minimal/outlined variants use `--bp-surface-border-color-strong` for their borders.
