import { MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import BuyNumberDialog from "./BuyNumberDialog";

interface NumberItem {
  id: number;
  flagUrl: string;
  number: string;
  country: string;
  name: string;
  approvalStatus: string;
 
  status: "Active" | "Inactive";
}

const data: NumberItem[] = [
  {
    id: 1,
    flagUrl: "https://flagcdn.com/w40/ae.png",
    number: "+971 52 534 2803",
    country: "United Arab Emirates",
    name: "SKAD IT SOLUTIONS LLC",
    approvalStatus: "Approved",
    status: "Active",
  },
  {
    id: 2,
    flagUrl: "https://flagcdn.com/w40/us.png",
    number: "+1 555 894 1145",
    country: "United States",
    name: "SKAD IT SOLUTIONS LLC",
    approvalStatus: "Approved",
    status: "Inactive",
  },
];

export function NumbersTable() {
  return (
    <div className="rounded-lg border bg-white shadow-sm">

      {/* Header with Add button */}
      <div className="flex items-center justify-between px-4 py-3 ml-auto">
        <BuyNumberDialog>
        <Button className="bg-[#4a4ff6] hover:bg-[#3d43e3] text-white flex items-center gap-2 rounded-lg px-4 py-2  ml-auto">
          <span className="text-xl">＋</span> Add number
        </Button>
        </BuyNumberDialog>
      </div>
      <Table>
        <TableHeader>
          <TableRow className="bg-[#F3F4F8]">
            <TableHead>Numbers</TableHead>
            <TableHead>Name</TableHead>
          
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Action</TableHead>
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
                    <div className="font-medium">{item.number}</div>
                    <div className="text-sm text-muted-foreground">
                      {item.country}
                    </div>
                  </div>
                </div>
              </TableCell>

              <TableCell>
                <div className="flex flex-col">
                  <span className="font-medium">{item.name}</span>
                  <Badge
                    variant="outline"
                    className="bg-green-100 text-green-700 border-green-200 w-fit mt-1"
                  >
                    {item.approvalStatus}
                  </Badge>
                </div>
              </TableCell>

             

              <TableCell>
                <Badge
                  className={cn(
                    "px-2 py-1",
                    item.status === "Active"
                      ? "bg-green-100 text-green-700"
                      : "bg-red-100 text-red-700"
                  )}
                >
                  {item.status}
                </Badge>
              </TableCell>

              <TableCell className="text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-40">
                    {item.status === "Active" ? (
                      <DropdownMenuItem
                        onClick={() =>
                          console.log(`Deactivate ${item.number}`)
                        }
                      >
                        Deactivate
                      </DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem
                        onClick={() =>
                          console.log(`Activate ${item.number}`)
                        }
                      >
                        Activate
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                      onClick={() => console.log(`Delete ${item.number}`)}
                      className="text-destructive"
                    >
                      Delete number
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <div className="flex items-center justify-between border-t px-4 py-3 text-sm text-muted-foreground">
        <div>Showing 1 - 2 of 2 results</div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" disabled>
            Go Back
          </Button>
          <Button size="sm" className="bg-indigo-600 text-white hover:bg-indigo-700">
            1
          </Button>
          <Button variant="ghost" size="sm" disabled>
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
