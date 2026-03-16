import { CirclePlus, MoreVertical, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from '@/components/ui/skeleton'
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
import { getOrganisationNumbers, deletePhoneNumber } from "@/api/availablePhoneNo";
import chattingIcon from "@/assets/phoneNumber/chatting.svg";
import mmsIcon from "@/assets/phoneNumber/mms.svg";
import callIcon from "@/assets/phoneNumber/phone-call.svg";
import { useNavigate, useParams } from "@tanstack/react-router";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import { EmptyCardState } from '@/features/contacts/components/EmptyCard/EmptyState'
import showEmptyIconUserRole from "@/assets/UserRole/tableListUserRole.svg"
import { useTranslation } from "react-i18next"


interface NumberItem {
  id: number;
  flagUrl: string;
  country_name: string;
  friendly_name: string;
  phoneNumber: string;
  approvalStatus: string;
  sms: boolean,
  mms: boolean,
  voice: boolean,
  status: "Active" | "Inactive",
  enabledApps: "",
  code: BigInteger;
}

export function NumbersTable() {
  const { t } = useTranslation();
  const [data, setData] = useState<NumberItem[]>([]);
  const [openDelete, setOpenDelete] = useState(false);
  const [selectedNumber, setSelectedNumber] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { identifier } = useParams({ strict: false })
  const navigate = useNavigate()
  // ✅ Make fetchNumbers reusable
  const fetchNumbers = async () => {
    try {
      setLoading(true);
      const res: any = await getOrganisationNumbers();
      setData(res || []);
    } catch (error) {
      setLoading(false);
      console.error(t('phone.faile_to_load_numbers'), error);
    } finally {
      setLoading(false);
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
  if (loading) {
    return (
      <div className="rounded-lg border bg-white shadow-sm">
        <div className="flex items-center justify-between px-4 py-3">
          <Skeleton className="h-10 w-36" /> {/* Fake "Add number" button */}
        </div>

        <Table>
          <TableHeader>
            <TableRow className="bg-[#F3F4F8]">
              <TableHead>{t('phone.number')}</TableHead>
              <TableHead>{t('phone.friendly_name')}</TableHead>
              <TableHead>{t('phone.capabilities')}</TableHead>
              <TableHead>{t('phone.action')}</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {[...Array(5)].map((_, i) => (
              <TableRow key={i}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Skeleton className="w-5 h-5 rounded-full" />
                    <div>
                      <Skeleton className="h-4 w-24 mb-2" />
                      <Skeleton className="h-3 w-16" />
                    </div>
                  </div>
                </TableCell>

                <TableCell>
                  <Skeleton className="h-4 w-32" />
                </TableCell>

                <TableCell>
                  <div className="flex gap-2">
                    <Skeleton className="h-4 w-4 rounded-full" />
                    <Skeleton className="h-4 w-4 rounded-full" />
                    <Skeleton className="h-4 w-4 rounded-full" />
                  </div>
                </TableCell>

                <TableCell>
                  <Skeleton className="h-4 w-8 ml-4" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }
  return (
    <div className="rounded-lg border bg-white shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 ml-auto">
        {Number(data[0]?.code) !== 400 ? (
          <BuyNumberDialog onSuccess={handleReload}>
            <Button className="bg-[#4a4ff6] hover:bg-[#3d43e3] text-white flex items-center gap-2 rounded-md px-4 py-2 ml-auto">
              <span className="text-xl"><CirclePlus /></span> {t('phone.buy_phone_number')}
            </Button>
          </BuyNumberDialog>
        ) : ''
        }
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow className="bg-[#F3F4F8]">
            <TableHead className="text-black font-semibold">{t('phone.number')}</TableHead>
            <TableHead className="text-black font-semibold">{t('phone.friendly_name')}</TableHead>
            <TableHead className="text-black font-semibold">{t('phone.capabilities')}</TableHead>
            <TableHead className="text-black font-semibold">{t('phone.action')}</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>

          {data.length === 0 && (
            <TableRow>
              <TableCell colSpan={4}>
                <EmptyCardState
                  imageSrc={showEmptyIconUserRole}
                  title={t('phone.no_data_found')}
                />
                {/* <p className="text-center text-gray-500 py-6 font-bold">No data found</p> */}
              </TableCell>
            </TableRow>
          )}
          {Number(data[0]?.code) !== 400 ? (
            data.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <img
                      src={item.flagUrl}
                      alt={item.country_name}
                      className="w-5 h-5 rounded-full"
                    />
                    <div>
                      <div className="font-medium">{item.friendly_name}</div>
                      <div className="text-sm text-muted-foreground">
                        {item.country_name}
                      </div>
                    </div>
                  </div>
                </TableCell>

                <TableCell>
                  <span className="font-medium">{item.friendly_name}</span>
                </TableCell>

                <TableCell>
                  <div className="flex gap-2">
                    {item.sms && <img src={chattingIcon} alt="SMS" className="w-4 h-4" />}
                    {item.mms && <img src={mmsIcon} alt="MMS" className="w-4 h-4" />}
                    {item.voice && <img src={callIcon} alt="Voice" className="w-4 h-4" />}
                  </div>
                </TableCell>

                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-40">
                      <DropdownMenuItem
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelectedNumber(item.phoneNumber);
                          setOpenDelete(true);
                        }}
                        className="text-muted-foreground"
                      >
                        <Trash2 className="w-5 h-5 text-muted-foreground" />
                        <span className="text-md font-bold">{t('phone.delete')}</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={4}>
                <div className="sticky bottom-0 bg-white border-t p-3 flex flex-wrap sm:flex-nowrap items-center gap-2 justify-center">
                  <Button variant='default' className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white rounded-md "
                    onClick={() => navigate({ to: `/${identifier}/integrations` })}
                  >
                    {t('phone.connect_twillio')}
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {/* ✅ Delete Confirmation Dialog */}
      <DeleteConfirmDialog open={openDelete} number={selectedNumber}
        onDeleted={fetchNumbers} setOpen={setOpenDelete} />
    </div>
  );
}

const DeleteConfirmDialog = ({ open, setOpen, number, onDeleted }: any) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false)
  const handleDelete = async () => {
    setLoading(true)

    try {
      await deletePhoneNumber(number);
      onDeleted?.(); // refresh the table
      setOpen(false);

    } catch (error) {
      console.error(t('phone.fail_delete_phone_no'), error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{t('phone.delete_phone_no')}</DialogTitle>
          <DialogDescription>
            {t('phone.sure_to_delete')}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="text-center py-6">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-2 text-gray-600 text-sm">{t('phone.deleting')}</p>
          </div>
        ) : (
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" onClick={() => setOpen(false)}>
                {t('phone.cancel')}
              </Button>
            </DialogClose>
            <Button onClick={handleDelete} variant="destructive">
              {t('phone.delete')}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
