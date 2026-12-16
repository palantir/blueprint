/* !
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import classNames from "classnames";
import { useId } from "react";

import { Classes, DISPLAYNAME_PREFIX, type Props } from "../../common";

export interface MenuSectionProps extends Props {
    /** Menu items that belong to this section. */
    children?: React.ReactNode;

    /**
     * Section title, rendered above the items and used as the accessible name of the section.
     */
    title: React.ReactNode;

    /**
     * `id` of the title element, referenced by `aria-labelledby`.
     *
     * @default a unique generated id
     */
    titleId?: string;

    /**
     * Changes the ARIA `role` structure of this section to match the `role` of the parent Menu `ul` element.
     * Set it to the same value as the `roleStructure` of the `MenuItem` children.
     *
     * If `menuitem` or `listoption`, role structure becomes:
     *
     * `<li role="none"><ul role="group" aria-labelledby={titleId}><li id={titleId} role="presentation" />...</ul></li>`
     *
     * which is proper role structure for a `<ul role="menu">` parent (this is the default `role` of a `Menu`)
     * or a `<ul role="listbox">` parent.
     *
     * If `listitem`, role structure becomes:
     *
     * `<li><div id={titleId} /><ul aria-labelledby={titleId}>...</ul></li>`
     *
     * which can be used if this section is within a basic `<ul/>` (or `role="list"`) parent.
     *
     * @default "menuitem"
     */
    roleStructure?: "menuitem" | "listoption" | "listitem";
}

/**
 * Menu section component.
 *
 * @see https://blueprintjs.com/docs/#core/components/menu.menu-section
 */
export const MenuSection: React.FC<MenuSectionProps> = ({
    children,
    className,
    roleStructure = "menuitem",
    title,
    titleId,
}) => {
    const generatedTitleId = useId();
    const labelId = titleId ?? generatedTitleId;
    const sectionClasses = classNames(Classes.MENU_SECTION, className);

    switch (roleStructure) {
        case "listitem":
            // a list may only contain list items, so the title sits outside the labelled list
            return (
                <li className={sectionClasses}>
                    <div className={Classes.MENU_SECTION_TITLE} id={labelId}>
                        {title}
                    </div>
                    <ul aria-labelledby={labelId}>{children}</ul>
                </li>
            );
        case "menuitem":
        case "listoption":
            // `<li>` may not have role="group", so the group is a nested `<ul>` and its wrapping `<li>` is presentational
            return (
                <li className={sectionClasses} role="none">
                    <ul aria-labelledby={labelId} role="group">
                        <li className={Classes.MENU_SECTION_TITLE} id={labelId} role="presentation">
                            {title}
                        </li>
                        {children}
                    </ul>
                </li>
            );
    }
};

MenuSection.displayName = `${DISPLAYNAME_PREFIX}.MenuSection`;
