import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { FileText, FileDown } from "lucide-react"
import { toast } from "sonner"

type Employee = {
    id: number;
    employeeId: string;
    first_name: string;
    last_name: string;
    personal_email: string;
    job_title: string;
    city: string;
    status: string;
}

type Props = {
    open: boolean
    setOpen: React.Dispatch<React.SetStateAction<boolean>>
    exportData: Employee[]
}

const ExportEmployeeDialog = ({ open, setOpen, exportData }: Props) => {
    const [loading, setLoading] = useState(false)

    const exportCSV = () => {
        if (!exportData || exportData.length === 0) {
            toast.error("No employee data available to export", { duration: 3000 })
            return
        }
        setLoading(true)
        try {
            const headers = ["Employee ID", "First Name", "Last Name", "Email", "Job Title", "City", "Status"]
            const csvRows = [
                headers.join(','),
                ...exportData.map(emp =>
                    [
                        emp.employeeId,
                        emp.first_name,
                        emp.last_name,
                        emp.personal_email,
                        emp.job_title,
                        emp.city,
                        emp.status,
                    ].map(field => `"${String(field).replace(/"/g, '""')}"`).join(',')
                )
            ].join('\n')

            const blob = new Blob([csvRows], { type: 'text/csv;charset=utf-8;' })
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.setAttribute('download', 'employees-export.csv')
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            URL.revokeObjectURL(url)
            toast.success("Employees exported as CSV", { duration: 3000 })
            setOpen(false)
        } catch (err) {
            toast.error("Failed to export CSV", { duration: 3000 })
        } finally {
            setLoading(false)
        }
    }

    // Dummy PDF export - currently also exports CSV for placeholder
    const exportPDF = () => {
        toast("Dummy PDF export is same as CSV for now", { duration: 2000 })
        exportCSV()
    }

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
                    <DialogTitle>Export Employees</DialogTitle>
                </DialogHeader>

                <div className="text-center py-8">
                    {loading ? (
                        <>
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900 mx-auto"></div>
                            <p className="mt-2 text-gray-600 text-sm">Preparing export...</p>
                        </>
                    ) : (
                        <div className="flex justify-center items-center gap-3 mt-4">
                            <Button
                                variant="outline"
                                className="flex justify-between items-center h-[150px]"
                                onClick={exportCSV}
                            >
                                <div className="flex flex-col items-center gap-2">
                                    <FileText className="w-5 h-5 text-gray-500 scale-[3.5] mb-4" />
                                    <p>Export as CSV</p>
                                </div>
                            </Button>
                            <Button
                                variant="outline"
                                className="flex justify-between items-center h-[150px]"
                                onClick={exportPDF}
                            >
                                <div className="flex flex-col items-center gap-2">
                                    <FileDown className="w-5 h-5 text-gray-500 scale-[3.5] mb-4" />
                                    <p>Export as PDF</p>
                                </div>
                            </Button>
                        </div>
                    )}
                </div>

                <DialogFooter className="mt-6">
                    <DialogClose asChild>
                        <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default ExportEmployeeDialog
