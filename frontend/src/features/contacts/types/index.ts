import { data } from "../components/constants/contactDetails";

type RowType = typeof data[number]
type TableToolbarProps = {
    selectedRowsData: Record<number, boolean>;
    setSelectedRows: (rows: Record<number, boolean>) => void
};

export type { RowType, TableToolbarProps }