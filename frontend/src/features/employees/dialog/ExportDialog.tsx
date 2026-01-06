import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { FileText, FileDown } from "lucide-react"
import { toast } from "sonner"
import { exportEmployees } from "@/api/Employee"
import { useTranslation } from "react-i18next"

type Employee = {
    id: number;
    employeeId: string;
    first_name: string;
    last_name: string;
    work_email: string;
    job_title: string;
    city: string;
    status: string;
}

type Props = {
    open: boolean
    setOpen: React.Dispatch<React.SetStateAction<boolean>>
    exportData: Employee[]
}

export const handleExport = async (type: "PDF" | "CSV",search:string,status:string, t?: any) => {

    // setLoading(true);
    try {
        const response = await exportEmployees({ type,search,is_active: status === "Active" ? 1 :status === "Inactive" ? 0 : undefined, });

        // Get filename from header if possible
        const disposition = response.headers["content-disposition"];
        let filename =
            (disposition &&
                disposition
                    .split("filename=")[1]
                    ?.replace(/["']/g, "")) ||
            (type === "PDF"
                ? "employees-export.pdf"
                : "employees-export.csv");

        const blob = new Blob([response.data], {
            type: type === "PDF" ? "application/pdf" : "text/csv;charset=utf-8;",
        });
        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        toast.success(`${t('import_export.employee_exported_as')} ${type}`, { duration: 3000 });
        // setOpen(false);
    } catch (err) {
        toast.error(`${t('import_export.failed_to_export')} ${type}`, { duration: 3000 });
    } finally {
        // setLoading(false);
    }
}

const ExportEmployeeDialog = ({ open, setOpen }: Props) => {
    const [loading, setLoading] = useState(false);
    const { t } = useTranslation()
    const handleExport = async (type: "PDF" | "CSV") => {
        setLoading(true);
        try {
            const response = await exportEmployees({ type });

            // Get filename from header if possible
            const disposition = response.headers["content-disposition"];
            let filename =
                (disposition &&
                    disposition
                        .split("filename=")[1]
                        ?.replace(/["']/g, "")) ||
                (type === "PDF"
                    ? "employees-export.pdf"
                    : "employees-export.csv");

            const blob = new Blob([response.data], {
                type: type === "PDF" ? "application/pdf" : "text/csv;charset=utf-8;",
            });
            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", filename);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            toast.success(`${t('import_export.employee_exported_as')} ${type}`, { duration: 3000 });
            setOpen(false);
        } catch (err) {
            toast.error(`Failed to export ${type}`, { duration: 3000 });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="max-w-md sm:max-w-[425px] [&>button.absolute.top-4.right-4]:hidden">
                <DialogClose asChild>
                    <Button
                        onClick={() => setOpen(false)}
                        className="absolute right-4 top-2 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none"
                        aria-label="Close"
                        variant="ghost"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-x-lg" viewBox="0 0 16 16">
                            <path d="M2.146 2.854a.5.5 0 1 1 .708-.708L8 7.293l5.146-5.147a.5.5 0 0 1 .708.708L8.707 8l5.147 5.146a.5.5 0 0 1-.708.708L8 8.707l-5.146 5.147a.5.5 0 0 1-.708-.708L7.293 8z" />
                        </svg>
                    </Button>
                </DialogClose>

                <DialogHeader>
                    <DialogTitle>Export</DialogTitle>
                </DialogHeader>
                <DialogDescription>
                    Export Employees to CSV or PDF
                </DialogDescription>
                <div className="text-center py-2">
                    {loading ? (
                        <>
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900 mx-auto"></div>
                            <p className="mt-2 text-gray-600 text-sm">Preparing export...</p>
                        </>
                    ) : (
                        <div className="flex justify-center items-center gap-3">
                            <Button
                                variant="outline"
                                className="flex flex-col items-center h-[150px]"
                                onClick={() => handleExport("CSV")}
                            >
                                <FileText className="w-5 h-5 text-gray-500 scale-[3.5] mb-4" />
                                <p>Export as CSV</p>
                            </Button>
                            <Button
                                variant="outline"
                                className="flex flex-col items-center h-[150px]"
                                onClick={() => handleExport("PDF")}
                            >
                                <FileDown className="w-5 h-5 text-gray-500 scale-[3.5] mb-4" />
                                <p>Export as PDF</p>
                            </Button>
                        </div>
                    )}
                </div>

                <DialogFooter className="">
                    <DialogClose asChild>
                        <Button variant="outline" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default ExportEmployeeDialog;
