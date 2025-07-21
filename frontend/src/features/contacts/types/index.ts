import { data } from "../components/constants/contactDetails";

type RowType = typeof data[number]
type TableToolbarProps = {
    selectedRowsData: Record<number, boolean>;
};

export type { RowType, TableToolbarProps }