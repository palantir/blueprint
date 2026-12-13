/*
 * Copyright 2016 Palantir Technologies, Inc. All rights reserved.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { describe, expect, it, vi } from "@blueprintjs/test-commons/vitest";

import { Classes } from "../../common";

import { Breadcrumb } from "./breadcrumb";

describe("<Breadcrumb>", () => {
    it("should render its contents", () => {
        render(<Breadcrumb className="foo" text="Test" />);
        const breadcrumb = screen.getByText("Test");

        expect(breadcrumb).toHaveClass(Classes.BREADCRUMB);
        expect(breadcrumb).toHaveClass("foo");
    });

    describe.each([
        { href: undefined, role: "button" },
        { href: "#", role: "link" },
    ] as const)("when rendered as a $role", ({ href, role }) => {
        it("should trigger onClick when clicked", async () => {
            const user = userEvent.setup();
            const onClick = vi.fn();
            render(<Breadcrumb href={href} onClick={onClick} text="Test" />);

            await user.click(screen.getByRole(role, { name: "Test" }));

            expect(onClick).toHaveBeenCalledOnce();
        });

        it("should not trigger onClick when disabled and clicked", async () => {
            const user = userEvent.setup();
            const onClick = vi.fn();
            render(<Breadcrumb disabled={true} href={href} onClick={onClick} text="Test" />);

            await user.click(screen.getByRole(role, { name: "Test" }));

            expect(onClick).not.toHaveBeenCalled();
        });

        it("should trigger onFocus when focused", async () => {
            const user = userEvent.setup();
            const onFocus = vi.fn();
            render(<Breadcrumb href={href} onClick={() => undefined} onFocus={onFocus} text="Test" />);

            await user.tab();

            expect(screen.getByRole(role, { name: "Test" })).toHaveFocus();
            expect(onFocus).toHaveBeenCalledOnce();
        });

        it("should not trigger onFocus when disabled", async () => {
            const user = userEvent.setup();
            const onFocus = vi.fn();
            render(<Breadcrumb disabled={true} href={href} onClick={() => undefined} onFocus={onFocus} text="Test" />);

            await user.tab();

            expect(onFocus).not.toHaveBeenCalled();
        });
    });

    it("should render a link when href is provided, even with onClick", () => {
        const { container } = render(<Breadcrumb href="test" onClick={() => undefined} text="Test" />);
        expect(screen.getByRole("link", { name: "Test" })).toBeInTheDocument();
        expect(screen.queryByRole("button")).not.toBeInTheDocument();
        expect(container.querySelector("span")).not.toBeInTheDocument();
    });

    it("should render a button when only onClick is provided", () => {
        render(<Breadcrumb onClick={() => undefined} text="Test" />);
        const button = screen.getByRole("button", { name: "Test" });
        expect(button).toHaveClass(Classes.BREADCRUMB);
        expect(button).toHaveAttribute("type", "button");
    });

    it.each([
        { key: "{Enter}", name: "Enter" },
        { key: " ", name: "Space" },
    ])("should trigger onClick when $name is pressed", async ({ key }) => {
        const user = userEvent.setup();
        const onClick = vi.fn();
        render(<Breadcrumb onClick={onClick} text="Test" />);

        await user.tab();
        expect(screen.getByRole("button", { name: "Test" })).toHaveFocus();
        await user.keyboard(key);

        expect(onClick).toHaveBeenCalledOnce();
    });

    it("should render a span tag when not clickable", () => {
        const { container } = render(<Breadcrumb />);
        expect(container.querySelector("a")).not.toBeInTheDocument();
        expect(container.querySelector("button")).not.toBeInTheDocument();
        expect(container.querySelector("span")).to.exist;
    });

    it("should render an icon when one is provided", () => {
        const { container: container1 } = render(<Breadcrumb />);
        expect(container1.querySelector(`.${Classes.ICON}`)).not.toBeInTheDocument();

        const { container: container2 } = render(<Breadcrumb icon="folder-close" />);
        expect(container2.querySelector(`.${Classes.ICON}`)).to.exist;
    });
});
