/* !
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 */

import classNames from "classnames";

import { Classes } from "../../common";

import type { BoxStyleProps } from "./boxProps";
import { buildStyles } from "./buildStyles";

/**
 * Returns Box utility classes for layout props without rendering a Box.
 *
 * @see https://blueprintjs.com/docs/#labs/components/box
 */
export function getBoxClassName(props: BoxStyleProps): string {
    return classNames(Classes.BOX, buildStyles(props).generatedClassNames);
}
