/* !
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
// eslint-disable-next-line import/no-extraneous-dependencies
import { type CSSProperties, type KeyboardEvent, useCallback, useRef, useState } from "react";

import {
    Button,
    ButtonVariant,
    Card,
    Classes,
    Colors,
    Dialog,
    DialogBody,
    DialogFooter,
    Elevation,
    H3,
    H4,
    Intent,
    Menu,
    MenuItem,
    PopoverNext,
    Switch,
} from "@blueprintjs/core";

import lightTokens from "../../packages/core/src/design-tokens/tokens/base/surface.tokens.json";
import darkTokens from "../../packages/core/src/design-tokens/tokens/themes/dark/surface.tokens.json";

const Shadows = ({ isDark }: { isDark: boolean }) => {
    const [useBlackCanvas, setUseBlackCanvas] = useState(false);
    const [useSharedOverlayShadows, setUseSharedOverlayShadows] = useState(false);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isSelected, setIsSelected] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const handleCanvasChange = useCallback(() => setUseBlackCanvas(value => !value), []);
    const handleOverlayShadowChange = useCallback(() => setUseSharedOverlayShadows(value => !value), []);
    const handleSelect = useCallback(() => setIsSelected(value => !value), []);
    const handleCardKeyDown = useCallback((event: KeyboardEvent<HTMLDivElement>) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setIsSelected(value => !value);
        }
    }, []);
    const handleOpenDataset = useCallback(() => setIsSelected(true), []);
    const handleOpenDialog = useCallback(() => setIsDialogOpen(true), []);
    const handleCloseDialog = useCallback(() => setIsDialogOpen(false), []);
    const shadowTokens = isDark ? darkTokens.surface.shadow : lightTokens.surface.shadow;
    const shadowStyles = Object.fromEntries(
        Object.values(Elevation).map(level => [`--bp-surface-shadow-${level}`, shadowTokens[level].$value]),
    );

    return (
        <div
            ref={containerRef}
            className={isDark ? Classes.DARK : undefined}
            style={
                {
                    backgroundColor: isDark ? (useBlackCanvas ? Colors.BLACK : Colors.DARK_GRAY1) : Colors.LIGHT_GRAY5,
                    color: "var(--bp-typography-color-default-rest)",
                    maxWidth: 1100,
                    padding: 24,
                    ...shadowStyles,
                    "--bp-surface-shadow-dialog": useSharedOverlayShadows ? "var(--bp-surface-shadow-3)" : undefined,
                    "--bp-surface-shadow-popover": useSharedOverlayShadows ? "var(--bp-surface-shadow-3)" : undefined,
                } as CSSProperties
            }
        >
            <H3>Shadow review</H3>
            <p>
                Compare all five card elevations. Menus and dialogs keep their current shadows until you switch below.
            </p>
            <Switch
                checked={useSharedOverlayShadows}
                label="Try shared shadows on menu and dialog"
                onChange={handleOverlayShadowChange}
            />
            {isDark && (
                <Switch
                    checked={useBlackCanvas}
                    label="Use Blueprint Black canvas (#111418)"
                    onChange={handleCanvasChange}
                />
            )}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 32, margin: "32px 0 48px" }}>
                {Object.values(Elevation).map(elevation => (
                    <Card key={elevation} elevation={elevation} style={{ width: 168 }}>
                        <H4>Elevation {elevation}</H4>
                        <p style={{ margin: 0 }}>Surface depth</p>
                    </Card>
                ))}
            </div>
            <H3>In components</H3>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "start", gap: 32 }}>
                <Card
                    aria-label="Select dataset"
                    aria-pressed={isSelected}
                    elevation={Elevation.ONE}
                    interactive={true}
                    onClick={handleSelect}
                    onKeyDown={handleCardKeyDown}
                    role="button"
                    selected={isSelected}
                    style={{ width: 240 }}
                    tabIndex={0}
                >
                    <H4>Dataset</H4>
                    <p style={{ margin: 0 }}>Hover, focus, or click to select.</p>
                </Card>
                <PopoverNext
                    content={
                        <Menu aria-label="Dataset actions">
                            <MenuItem text="Open dataset" onClick={handleOpenDataset} />
                            <MenuItem text="View details" onClick={handleOpenDialog} />
                        </Menu>
                    }
                    placement="bottom-start"
                    usePortal={false}
                >
                    <Button text="Open menu" />
                </PopoverNext>
                <Button onClick={handleOpenDialog} text="Open dialog" />
            </div>
            <p style={{ marginTop: 40 }}>
                The 1px outline keeps surface edges visible. Dark cards also use white highlights; on a #111418 canvas,
                the matching drop-shadow color blends into the background.
            </p>
            <Dialog
                isOpen={isDialogOpen}
                onClose={handleCloseDialog}
                portalContainer={containerRef.current ?? undefined}
                style={{ maxWidth: "calc(100vw - 48px)" }}
                title="Dataset details"
            >
                <DialogBody>Review the edge and shadow against the backdrop.</DialogBody>
                <DialogFooter actions={<Button onClick={handleCloseDialog} text="Done" />} />
            </Dialog>
        </div>
    );
};

// Resolved from Ryan's Light/Dark effect variables on 2026-12-09; preserve their 8-bit alpha values.
// https://www.figma.com/design/VH84cWbBmLrFKZr29F4RQX?node-id=745-310
const RYAN_SHADOW_VALUES = {
    light: [
        "0px 0px 5px 0px color-mix(in srgb, var(--shadow-match-ink) 2.352941%, transparent)",
        "0px 1px 3px 0px color-mix(in srgb, var(--shadow-match-ink) 9.019608%, transparent), 0px 1px 2px -1px color-mix(in srgb, var(--shadow-match-ink) 9.019608%, transparent)",
        "0px 4px 6px -4px color-mix(in srgb, var(--shadow-match-ink) 9.019608%, transparent), 0px 10px 15px -3px color-mix(in srgb, var(--shadow-match-ink) 9.019608%, transparent)",
        "0px 20px 25px -5px color-mix(in srgb, var(--shadow-match-ink) 9.019608%, transparent), 0px 10px 15px -3px color-mix(in srgb, var(--shadow-match-ink) 9.019608%, transparent)",
        "0px 25px 50px -12px color-mix(in srgb, var(--shadow-match-ink) 30.19608%, transparent)",
    ],
    dark: [
        "0px 0px 10px 0px color-mix(in srgb, var(--shadow-match-ink) 12.156863%, transparent)",
        "0px 1px 10px 0px color-mix(in srgb, var(--shadow-match-ink) 12.156863%, transparent), inset 0px 0px 0.5px 0px color-mix(in srgb, var(--bp-palette-white) 30.19608%, transparent), inset 0px 0.5px 0px 0px color-mix(in srgb, var(--bp-palette-white) 12.156863%, transparent), 0px 1px 10px -1px color-mix(in srgb, var(--shadow-match-ink) 12.156863%, transparent)",
        "0px 4px 6px -4px color-mix(in srgb, var(--shadow-match-ink) 50.196081%, transparent), inset 0px 0px 0.5px 0px color-mix(in srgb, var(--bp-palette-white) 30.19608%, transparent), inset 0px 0.5px 0px 0px color-mix(in srgb, var(--bp-palette-white) 12.156863%, transparent), 0px 10px 30px -5px color-mix(in srgb, var(--shadow-match-ink) 50.196081%, transparent)",
        "0px 20px 25px -5px color-mix(in srgb, var(--shadow-match-ink) 30.19608%, transparent), inset 0px 0px 0.5px 0px color-mix(in srgb, var(--bp-palette-white) 30.19608%, transparent), inset 0px 0.5px 0px 0px color-mix(in srgb, var(--bp-palette-white) 12.156863%, transparent), 0px 10px 30px -5px color-mix(in srgb, var(--shadow-match-ink) 30.19608%, transparent)",
        "0px 25px 60px -12px color-mix(in srgb, var(--shadow-match-ink) 85.09804%, transparent), inset 0px 0px 0.5px 0px color-mix(in srgb, var(--bp-palette-white) 30.19608%, transparent), inset 0px 0.5px 0px 0px color-mix(in srgb, var(--bp-palette-white) 12.156863%, transparent)",
    ],
};

const RyanShadowMatch = ({ isDark }: { isDark: boolean }) => {
    const [useBlackCanvas, setUseBlackCanvas] = useState(false);
    const handleCanvasChange = useCallback(() => setUseBlackCanvas(value => !value), []);
    const canvas = isDark ? (useBlackCanvas ? Colors.BLACK : Colors.DARK_GRAY1) : Colors.LIGHT_GRAY5;
    const shadows = isDark ? RYAN_SHADOW_VALUES.dark : RYAN_SHADOW_VALUES.light;
    const proposedTokens = isDark ? darkTokens.surface.shadow : lightTokens.surface.shadow;
    const opacities = isDark ? ["12", "12", "50", "30", "85"] : ["2.4", "9", "9", "9", "30"];

    return (
        <div
            className={isDark ? Classes.DARK : undefined}
            style={{
                backgroundColor: canvas,
                color: "var(--bp-typography-color-default-rest)",
                maxWidth: 1100,
                padding: 24,
            }}
        >
            <H3>Ryan's shadows, your palette</H3>
            <p>Ryan's offsets and blur, with your palette, rounded opacity values, and the 1px surface outline kept.</p>
            {isDark && (
                <Switch
                    checked={useBlackCanvas}
                    label="Use Blueprint Black canvas (#111418)"
                    onChange={handleCanvasChange}
                />
            )}
            <p>
                Canvas: {canvas}. Cards: {isDark ? Colors.DARK_GRAY2 : Colors.WHITE}.
                {isDark && " Both use white for the 30% inner edge and 12% top highlight."}
            </p>
            {[
                { label: "Ryan's original", ink: "#000105" },
                { label: "Your palette: Blueprint Black", ink: "var(--bp-palette-black)" },
            ].map(({ label, ink }) => (
                <section key={label} aria-label={label} style={{ marginTop: 32 }}>
                    <H4>
                        {label} · {ink === "#000105" ? "#000105" : Colors.BLACK}
                    </H4>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 32, padding: "24px 0 48px" }}>
                        {shadows.map((shadow, elevation) => (
                            <Card
                                key={shadow}
                                style={
                                    {
                                        "--shadow-match-ink": ink,
                                        backgroundColor: isDark ? Colors.DARK_GRAY2 : Colors.WHITE,
                                        boxShadow:
                                            ink === "#000105" ? shadow : proposedTokens[elevation as Elevation].$value,
                                        width: 168,
                                    } as CSSProperties
                                }
                            >
                                <H4>Elevation {elevation}</H4>
                                <p style={{ margin: 0 }}>Shadow opacity: {opacities[elevation]}%</p>
                            </Card>
                        ))}
                    </div>
                </section>
            ))}
            <p>
                {isDark
                    ? "Blueprint Black is the closest existing ink. Its drop shadow disappears on a #111418 canvas; the white highlights stay visible."
                    : "Blueprint Black is slightly lighter than Ryan's ink, so the shadows are a little softer."}
            </p>
        </div>
    );
};

const ButtonOutlineReview = ({ isDark }: { isDark: boolean }) => {
    const [isSelected, setIsSelected] = useState(false);
    const [isDisabled, setIsDisabled] = useState(false);
    const [useCurrentBorders, setUseCurrentBorders] = useState(false);
    const handleSelectedChange = useCallback(() => setIsSelected(value => !value), []);
    const handleDisabledChange = useCallback(() => setIsDisabled(value => !value), []);
    const handleBorderChange = useCallback(() => setUseCurrentBorders(value => !value), []);
    const shadow = (isDark ? darkTokens : lightTokens).surface.shadow[1].$value;
    const outline = `${isDark ? "inset " : ""}0 0 0 1px var(--bp-surface-border-color-default), `;
    const borderStyles = useCurrentBorders
        ? {
              "--bp-surface-border-color-default": isDark
                  ? "color-mix(in srgb, var(--bp-palette-white) 20%, transparent)"
                  : "color-mix(in srgb, var(--bp-intent-default-rest) 12%, transparent)",
              "--bp-surface-border-color-strong": isDark
                  ? "color-mix(in srgb, var(--bp-palette-white) 30%, transparent)"
                  : "color-mix(in srgb, var(--bp-intent-default-rest) 25%, transparent)",
          }
        : {};

    return (
        <div
            className={isDark ? Classes.DARK : undefined}
            style={
                {
                    backgroundColor: isDark ? Colors.DARK_GRAY1 : Colors.LIGHT_GRAY5,
                    color: "var(--bp-typography-color-default-rest)",
                    maxWidth: 1100,
                    padding: 24,
                    ...borderStyles,
                } as CSSProperties
            }
        >
            <H3>Buttons and surface outlines</H3>
            <p>Buttons keep their own outlines in both panels. Only the surrounding surface outline changes.</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>
                <Switch checked={isSelected} label="Selected buttons" onChange={handleSelectedChange} />
                <Switch checked={isDisabled} label="Disabled buttons" onChange={handleDisabledChange} />
                <Switch checked={useCurrentBorders} label="Use current BP6 borders" onChange={handleBorderChange} />
            </div>
            <p>Hover or hold a button to see its hover and pressed states.</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 32, marginTop: 24 }}>
                {[true, false].map(hasOutline => (
                    <Card
                        key={String(hasOutline)}
                        aria-label={hasOutline ? "With surface outline" : "Without surface outline"}
                        role="region"
                        style={{
                            boxShadow: hasOutline ? shadow : shadow.replace(outline, ""),
                            flex: "1 1 360px",
                            minWidth: 0,
                        }}
                    >
                        <H4>{hasOutline ? "With surface outline" : "Without surface outline"}</H4>
                        {[
                            [ButtonVariant.SOLID, "Filled"],
                            [ButtonVariant.OUTLINED, "Outlined"],
                            [ButtonVariant.MINIMAL, "Minimal"],
                        ].map(([variant, label]) => (
                            <section key={variant} aria-label={label} style={{ marginTop: 24 }}>
                                <p>{label}</p>
                                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                                    {[
                                        [Intent.NONE, "Default"],
                                        [Intent.PRIMARY, "Primary"],
                                        [Intent.SUCCESS, "Success"],
                                        [Intent.WARNING, "Warning"],
                                        [Intent.DANGER, "Danger"],
                                    ].map(([intent, text]) => (
                                        <Button
                                            key={intent}
                                            active={isSelected}
                                            disabled={isDisabled}
                                            intent={intent as Intent}
                                            text={text}
                                            variant={variant as ButtonVariant}
                                        />
                                    ))}
                                </div>
                            </section>
                        ))}
                    </Card>
                ))}
            </div>
        </div>
    );
};

const meta = {
    title: "Theming/Shadows",
    parameters: { layout: "padded" },
    render: (_args, context) => <Shadows isDark={context.globals.theme === "dark"} />,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Light: Story = { globals: { theme: "light" } };
export const Dark: Story = { globals: { theme: "dark" } };

export const RyanMatchLight: Story = {
    globals: { theme: "light" },
    render: (_args, context) => <RyanShadowMatch isDark={context.globals.theme === "dark"} />,
};

export const RyanMatchDark: Story = {
    globals: { theme: "dark" },
    render: (_args, context) => <RyanShadowMatch isDark={context.globals.theme === "dark"} />,
};

export const ButtonsLight: Story = {
    globals: { theme: "light" },
    render: (_args, context) => <ButtonOutlineReview isDark={context.globals.theme === "dark"} />,
};

export const ButtonsDark: Story = {
    globals: { theme: "dark" },
    render: (_args, context) => <ButtonOutlineReview isDark={context.globals.theme === "dark"} />,
};
