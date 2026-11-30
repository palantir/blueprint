/* !
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import { render, screen, within } from "@testing-library/react";

import { describe, expect, it } from "@blueprintjs/test-commons/vitest";

import { Classes } from "../../common";

import { Menu } from "./menu";
import { MenuItem } from "./menuItem";
import { MenuSection } from "./menuSection";

describe("<MenuSection>", () => {
    it("renders a group named by its title inside role=menu", () => {
        render(
            <Menu>
                <MenuSection title="Edit">
                    <MenuItem text="Cut" />
                    <MenuItem text="Copy" />
                </MenuSection>
            </Menu>,
        );
        const group = screen.getByRole("group", { name: "Edit" });
        expect(within(group).getAllByRole("menuitem")).toHaveLength(2);
        expect(screen.getByRole("menu")).toContainElement(group);
    });

    it("renders a group named by its title inside role=listbox", () => {
        render(
            <Menu role="listbox" aria-label="Locations">
                <MenuSection title="Recent Locations" roleStructure="listoption">
                    <MenuItem text="London" roleStructure="listoption" />
                    <MenuItem text="New York" roleStructure="listoption" />
                </MenuSection>
            </Menu>,
        );
        const group = screen.getByRole("group", { name: "Recent Locations" });
        expect(within(group).getAllByRole("option")).toHaveLength(2);
        expect(screen.getByRole("listbox")).toContainElement(group);
    });

    it("does not render a heading", () => {
        render(
            <Menu>
                <MenuSection title="Edit">
                    <MenuItem text="Cut" />
                </MenuSection>
            </Menu>,
        );
        expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    });

    it("uses the provided titleId", () => {
        render(
            <Menu>
                <MenuSection title="Edit" titleId="edit-title">
                    <MenuItem text="Cut" />
                </MenuSection>
            </Menu>,
        );
        expect(screen.getByRole("group", { name: "Edit" })).toHaveAttribute("aria-labelledby", "edit-title");
        expect(screen.getByText("Edit")).toHaveAttribute("id", "edit-title");
    });

    it("generates unique title ids", () => {
        render(
            <Menu>
                <MenuSection title="Edit">
                    <MenuItem text="Cut" />
                </MenuSection>
                <MenuSection title="View">
                    <MenuItem text="Zoom in" />
                </MenuSection>
            </Menu>,
        );
        const editId = screen.getByRole("group", { name: "Edit" }).getAttribute("aria-labelledby");
        const viewId = screen.getByRole("group", { name: "View" }).getAttribute("aria-labelledby");
        expect(editId).toBeTruthy();
        expect(viewId).toBeTruthy();
        expect(editId).not.toEqual(viewId);
    });

    it("labels the nested list by its title for roleStructure=listitem", () => {
        render(
            <ul>
                <MenuSection title="Links" roleStructure="listitem">
                    <MenuItem text="Home" roleStructure="listitem" />
                    <MenuItem text="About" roleStructure="listitem" />
                </MenuSection>
            </ul>,
        );
        expect(screen.queryByRole("group")).not.toBeInTheDocument();
        const list = screen.getByRole("list", { name: "Links" });
        expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    });
});
