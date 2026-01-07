import { data } from "../components/constants/contactDetails";

type RowType = typeof data[number]
type TableToolbarProps = {
    selectedRowsData: Record<number, boolean>;
    setSelectedRows: (rows: Record<number, boolean>) => void
    searchValue: string;
    setSearchValue: (value: string) => void;
};

export type { RowType, TableToolbarProps }