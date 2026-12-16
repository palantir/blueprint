/* !
 * (c) Copyright 2026 Palantir Technologies Inc. All rights reserved.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";

import { Classes, Menu, MenuItem } from "@blueprintjs/core";

import { Cell } from "./cell/cell";
import { Column } from "./column";
import { ColumnHeaderCell } from "./headers/columnHeaderCell";
import { type Region, Regions } from "./regions";
import { Table } from "./table";

const ROWS = [
    { name: "Atlas", status: "Ready", owner: "Ada", updated: "Jan 12" },
    { name: "Beacon", status: "In progress", owner: "Ben", updated: "Jan 13" },
    { name: "Cedar", status: "Ready", owner: "Cora", updated: "Jan 14" },
    { name: "Delta", status: "Draft", owner: "Dan", updated: "Jan 15" },
    { name: "Elm", status: "Ready", owner: "Eva", updated: "Jan 16" },
] as const;

interface ExampleTableProps {
    activeHeader?: boolean;
    className?: string;
    selectedRegions?: Region[];
}

function renderNameCell(row: number) {
    return <Cell>{ROWS[row].name}</Cell>;
}

function renderStatusCell(row: number) {
    return <Cell>{ROWS[row].status}</Cell>;
}

function renderOwnerCell(row: number) {
    return <Cell>{ROWS[row].owner}</Cell>;
}

function renderUpdatedCell(row: number) {
    return <Cell>{ROWS[row].updated}</Cell>;
}

function renderHeaderMenu() {
    return (
        <Menu>
            <MenuItem text="Sort ascending" />
            <MenuItem text="Sort descending" />
        </Menu>
    );
}

function renderActiveHeader() {
    return <ColumnHeaderCell isActive={true} menuRenderer={renderHeaderMenu} name="Name" />;
}

function ExampleTable({ activeHeader = false, className, selectedRegions }: ExampleTableProps) {
    return (
        <div style={{ height: 210, width: 650 }}>
            <Table
                className={className}
                defaultColumnWidth={150}
                defaultRowHeight={30}
                numRows={ROWS.length}
                selectedRegions={selectedRegions}
            >
                <Column
                    name="Name"
                    cellRenderer={renderNameCell}
                    columnHeaderCellRenderer={activeHeader ? renderActiveHeader : undefined}
                />
                <Column name="Status" cellRenderer={renderStatusCell} />
                <Column name="Owner" cellRenderer={renderOwnerCell} />
                <Column name="Updated" cellRenderer={renderUpdatedCell} />
            </Table>
        </div>
    );
}

const meta = {
    title: "Table/Table",
    parameters: {
        chromatic: { delay: 250 },
    },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
    render: () => <ExampleTable />,
};

export const Striped: Story = {
    render: () => <ExampleTable className={`${Classes.getClassNamespace()}-table-striped`} />,
};

export const SelectedCells: Story = {
    render: () => <ExampleTable selectedRegions={[Regions.cell(1, 1, 2, 2)]} />,
};

export const SelectedRow: Story = {
    render: () => <ExampleTable selectedRegions={[Regions.row(2)]} />,
};

export const SelectedColumnWithMenu: Story = {
    render: () => <ExampleTable activeHeader={true} selectedRegions={[Regions.column(0)]} />,
};
