import { MoreHorizontal, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import BuyNumberDialog from "./BuyNumberDialog";
import { useEffect, useState } from "react";
import { getOrganisationNumbers } from "@/api/availablePhoneNo";
import chattingIcon from "@/assets/phoneNumber/chatting.svg";
import mmsIcon from "@/assets/phoneNumber/mms.svg";
import callIcon from "@/assets/phoneNumber/phone-call.svg";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";

interface NumberItem {
  id: number;
  flagUrl: string;
  phoneNumber: string;
  country: string;
  name: string;
  approvalStatus: string;
  sms: boolean,
  mms: boolean,
  voice: boolean,
  status: "Active" | "Inactive",
  enabledApps: "";
}


// const data: NumberItem[] = [
//   {
//     id: 1,
//     flagUrl: "https://flagcdn.com/w40/ae.png",
//     number: "+971 52 534 2803",
//     country: "United Arab Emirates",
//     name: "SKAD IT SOLUTIONS LLC",
//     approvalStatus: "Approved",
//     status: "Active",
//     enabledApps: ""
//   },
//   {
//     id: 2,
//     flagUrl: "https://flagcdn.com/w40/us.png",
//     number: "+1 555 894 1145",
//     country: "United States",
//     name: "SKAD IT SOLUTIONS LLC",
//     approvalStatus: "Approved",
//     status: "Inactive",
//     enabledApps: ""
//   },
// ];

export function NumbersTable() {
  const [data, setData] = useState<NumberItem[]>([]);
  const [openDelete, setOpenDelete] = useState(false);

  // ✅ Make fetchNumbers reusable
  const fetchNumbers = async () => {
    try {
      const res:any = await getOrganisationNumbers();
      setData(res || []);
    } catch (error) {
      console.error("Failed to load numbers:", error);
    }
  };

  // ✅ Load initially
  useEffect(() => {
    fetchNumbers();
  }, []);

  // ✅ Called from BuyNumberDialog
  const handleReload = async () => {
    await fetchNumbers();
  };
  return (
    <div className="rounded-lg border bg-white shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 ml-auto">
        <BuyNumberDialog onSuccess={handleReload}>
          <Button className="bg-[#4a4ff6] hover:bg-[#3d43e3] text-white flex items-center gap-2 rounded-lg px-4 py-2 ml-auto">
            <span className="text-xl">＋</span> Add number
          </Button>
        </BuyNumberDialog>
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow className="bg-[#F3F4F8]">
            <TableHead>Numbers</TableHead>
            <TableHead>Friendly Name</TableHead>
            <TableHead>Capabilities</TableHead>
            <TableHead>Action</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {data.map((item) => (
            <TableRow key={item.id}>
              <TableCell>
                <div className="flex items-center gap-3">
                  <img
                    src={item.flagUrl}
                    alt={item.country}
                    className="w-5 h-5 rounded-full"
                  />
                  <div>
                    <div className="font-medium">{item.phoneNumber}</div>
                    <div className="text-sm text-muted-foreground">
                      {item.country}
                    </div>
                  </div>
                </div>
              </TableCell>

              <TableCell>
                <span className="font-medium">{item.name}</span>
              </TableCell>

              <TableCell>
                <div className="flex gap-2">
                  {item.sms && (
                    <img src={chattingIcon} alt="SMS" className="w-4 h-4" />
                  )}
                  {item.mms && (
                    <img src={mmsIcon} alt="MMS" className="w-4 h-4" />
                  )}
                  {item.voice && (
                    <img src={callIcon} alt="Voice" className="w-4 h-4" />
                  )}
                </div>
              </TableCell>

              <TableCell>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-40">
                    <DropdownMenuItem
                      onClick={(event) => {
                        event.stopPropagation();
                        setOpenDelete(true);
                      }}
                      className="text-destructive"
                    >
                      <Trash2 className="w-5 h-5" />
                      <span className="text-md font-bold ml-2">Delete</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {/* ✅ Delete Confirmation Dialog */}
      <DeleteConfirmDialog open={openDelete} setOpen={setOpenDelete} />
    </div>
  );
}

const DeleteConfirmDialog = ({ open, setOpen }: any) => {
    const [loading, setLoading] = useState(false)
    // const selectedContacts = useContactStore((state) => state.selectedRows)
    // const deleteSingleRow = useContactStore((state) => state.deleteSingleRow)
    // const setIsAnyThingChangedInContactDetails = useContactStore((state) => state.setIsAnyThingChangedInContactDetails)
    // const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)
    
    const handleDelete = async () => {
         setLoading(true)
        try {
            //let ids = [];
            // if (deleteSingleRow) {
            //     ids = [deleteSingleRow]
            // } else {
            //     ids = selectedContacts.map(contact => contact.id)
            // }
            // await deleteContacts({ ids })
            // // console.log("Deleted successfully")

            // ids.forEach(id => useContactStore.getState().removeContact(id))
            // useContactStore.getState().setSelectedRows([])

            // toast.success('Contacts deleted successfully!', { duration: 3000 })
            // setOpen(false)
            // setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails)
        } catch (error) {
            console.error("Failed to delete Phone number", error)
            //toast.error("Failed to delete contacts. Please try again.", { duration: 3000 })
        } finally {
            setLoading(false)
           // useContactStore.getState().setDeleteSingleRow(null)
        }
    }

    return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Delete Phone Number</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete this number? This action cannot be
            undone.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="text-center py-6">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-2 text-gray-600 text-sm">Deleting...</p>
          </div>
        ) : (
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
            </DialogClose>
            <Button onClick={handleDelete} variant="destructive">
              Delete
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
