/* !
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 */

import { render, screen } from "@testing-library/react";
import { createRef } from "react";

import { Card, Classes as CoreClasses } from "@blueprintjs/core";
import { describe, expect, test } from "@blueprintjs/test-commons/vitest";

import { Box, type BoxStyleProps, Classes, getBoxClassName } from "../../index";

const NS = Classes.getClassNamespace();

describe("getBoxClassName", () => {
    test("includes the base class when no layout props are supplied", () => {
        expect(getBoxClassName({})).toBe(Classes.BOX);
    });

    test("generates utility classes from layout props", () => {
        expect(getBoxClassName({ alignItems: "center", display: "flex", gap: 2 })).toBe(
            `${Classes.BOX} ${NS}-items-center ${NS}-flex ${NS}-gap-2`,
        );
    });

    test("preserves zero, fractional and string tokens", () => {
        expect(getBoxClassName({ flexShrink: 0, gap: "2", margin: 0, padding: 0.5 })).toBe(
            `${Classes.BOX} ${NS}-flex-shrink-0 ${NS}-gap-2 ${NS}-margin-0 ${NS}-padding-0.5`,
        );
    });

    test("ignores unset optional layout props", () => {
        expect(getBoxClassName({ display: undefined, gap: undefined })).toBe(Classes.BOX);
    });

    test("uses the same classes as Box across layout prop families", () => {
        const props: BoxStyleProps = {
            alignContent: "space-between",
            flexBasis: "50",
            height: "auto",
            insetXStart: 1,
            justifySelf: "end",
            marginYEnd: "auto",
            overflowX: "hidden",
            paddingX: 2,
            position: "relative",
            width: 100,
        };
        const expectedClasses = [
            Classes.BOX,
            `${NS}-content-between`,
            `${NS}-flex-basis-50`,
            `${NS}-height-auto`,
            `${NS}-inset-inline-start-1`,
            `${NS}-justify-self-end`,
            `${NS}-margin-block-end-auto`,
            `${NS}-overflow-x-hidden`,
            `${NS}-padding-inline-2`,
            `${NS}-relative`,
            `${NS}-width-100`,
        ].join(" ");
        render(<Box {...props}>Box</Box>);

        expect(getBoxClassName(props)).toBe(expectedClasses);
        expect(screen.getByText("Box").className).toBe(expectedClasses);
    });

    test("applies layout to an existing component without a wrapper or ref replacement", () => {
        const ref = createRef<HTMLDivElement>();
        const className = getBoxClassName({ display: "flex", gap: 2 });
        const { container } = render(
            <Card className={className} ref={ref}>
                Card
            </Card>,
        );
        const card = screen.getByText("Card");

        expect(container.firstElementChild).toBe(card);
        expect(ref.current).toBe(card);
        expect(card).toHaveClass(CoreClasses.CARD, Classes.BOX, `${NS}-flex`, `${NS}-gap-2`);
    });

    test("accepts only layout props with supported token values in types", () => {
        // @ts-expect-error Unsupported spacing token.
        getBoxClassName({ gap: 11 });
        // @ts-expect-error Unsupported display value.
        getBoxClassName({ display: "contents" });
        // @ts-expect-error HTML attributes do not generate utility classes.
        getBoxClassName({ id: "box" });
        // @ts-expect-error Component composition props do not generate utility classes.
        getBoxClassName({ asChild: true });
    });
});
