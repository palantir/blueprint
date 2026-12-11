/* !
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
// eslint-disable-next-line import/no-extraneous-dependencies
import { useState } from "react";

import {
    Button,
    ButtonVariant,
    Classes,
    Colors,
    FileInput,
    H3,
    HTMLSelect,
    HTMLTable,
    InputGroup,
    Intent,
    Slider,
} from "@blueprintjs/core";

const INTENTS = [
    { intent: Intent.NONE, label: "Default" },
    { intent: Intent.PRIMARY, label: "Primary" },
    { intent: Intent.SUCCESS, label: "Success" },
    { intent: Intent.WARNING, label: "Warning" },
    { intent: Intent.DANGER, label: "Danger" },
] as const;

const Borders = ({ isDark }: { isDark: boolean }) => {
    const [value, setValue] = useState(50);
    return (
        <div
            className={isDark ? Classes.DARK : undefined}
            style={{
                backgroundColor: isDark ? Colors.BLACK : Colors.WHITE,
                color: "var(--bp-typography-color-default-rest)",
                maxWidth: 960,
            }}
        >
            <H3>Border review</H3>
            <p>Border token values only. Hover the buttons and use Tab to check the existing component behavior.</p>
            <div style={{ overflowX: "auto" }}>
                <HTMLTable aria-label="Button border states">
                    <thead>
                        <tr>
                            <th scope="col">Intent</th>
                            <th scope="col">Filled</th>
                            <th scope="col">Selected</th>
                            <th scope="col">Outlined</th>
                            <th scope="col">Selected outline</th>
                            <th scope="col">Disabled</th>
                            <th scope="col">Disabled outline</th>
                        </tr>
                    </thead>
                    <tbody>
                        {INTENTS.map(({ intent, label }) => (
                            <tr key={intent}>
                                <th scope="row">{label}</th>
                                <td>
                                    <Button aria-label={`${label} filled`} intent={intent} text="Button" />
                                </td>
                                <td>
                                    <Button
                                        active={true}
                                        aria-label={`${label} selected`}
                                        intent={intent}
                                        text="Button"
                                    />
                                </td>
                                <td>
                                    <Button
                                        aria-label={`${label} outlined`}
                                        intent={intent}
                                        text="Button"
                                        variant={ButtonVariant.OUTLINED}
                                    />
                                </td>
                                <td>
                                    <Button
                                        active={true}
                                        aria-label={`${label} selected outlined`}
                                        intent={intent}
                                        text="Button"
                                        variant={ButtonVariant.OUTLINED}
                                    />
                                </td>
                                <td>
                                    <Button
                                        aria-label={`${label} disabled`}
                                        disabled={true}
                                        intent={intent}
                                        text="Button"
                                    />
                                </td>
                                <td>
                                    <Button
                                        aria-label={`${label} disabled outlined`}
                                        disabled={true}
                                        intent={intent}
                                        text="Button"
                                        variant={ButtonVariant.OUTLINED}
                                    />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </HTMLTable>
            </div>
            <H3 style={{ marginTop: 24 }}>Shared button styling</H3>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 24, alignItems: "center" }}>
                <HTMLSelect
                    aria-label="Delivery frequency"
                    defaultValue="Daily"
                    options={["Daily", "Weekly", "Monthly"]}
                />
                <FileInput inputProps={{ "aria-label": "Choose a file" }} text="Choose a file…" />
                <div style={{ width: 200 }}>
                    <Slider
                        handleHtmlProps={{ "aria-label": "Amount" }}
                        labelStepSize={50}
                        max={100}
                        onChange={setValue}
                        value={value}
                    />
                </div>
            </div>
            <H3 style={{ marginTop: 24 }}>Input comparison</H3>
            <p>
                Read-only inputs use the default border in light mode. Other input borders still use their existing
                rules.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
                <InputGroup aria-label="Editable input" defaultValue="Editable" />
                <InputGroup aria-label="Read-only input" readOnly={true} value="Read-only" />
                <InputGroup aria-label="Disabled input" disabled={true} value="Disabled" />
            </div>
        </div>
    );
};

const meta = {
    title: "Theming/Borders",
    parameters: { layout: "padded" },
    render: (_args, context) => <Borders isDark={context.globals.theme === "dark"} />,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Light: Story = { globals: { theme: "light" } };
export const Dark: Story = { globals: { theme: "dark" } };
