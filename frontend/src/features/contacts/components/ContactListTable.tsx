import { useState } from "react"
import {
    Card,
    CardContent,
} from "@/components/ui/card"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Edit, MoreVertical, Trash } from "lucide-react"
import TableToolbar from "./contactListTable/TableToolbar"
import nextArrow from "@/assets/nextArrow.svg"
import previousArrow from "@/assets/previousArrow.svg"
import lockIcon from "@/assets/privateLockIcon.svg"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
<<<<<<< Updated upstream

export default function ContactListTable() {
    const [selectedRows, setSelectedRows] = useState<{ [key: number]: boolean }>({})
    const data = [
        {
            id: 1,
            name: "Brent Johnson",
            email: "richardvaughn@morris.info",
            phone: "108 064 8115",
            tags: [
                "Accounting",
                "Fashion",
                "Bio Tech"
            ],
            agent: {
                name: "Jose Ballard",
                avatar: "https://i.pravatar.cc/40?u=101"
            },
            date: "Jun 02, 2025",
            privateProfile: false
        },
        {
            id: 2,
            name: "George Blackburn",
            email: "gregmccall@frazier.com",
            phone: "7603345235",
            tags: [
                "Accounting",
                "Education",
                "Engineering",
                "Marketing",
                "Fashion"
            ],
            agent: {
                name: "Shawn Ford",
                avatar: "https://i.pravatar.cc/40?u=102"
            },
            date: "Jun 28, 2025",
            privateProfile: false
        },
        {
            id: 3,
            name: "Karl Smith",
            email: "lhiggins@smith.net",
            phone: "0019922606",
            tags: [
                "Accounting",
                "Engineering",
                "Finance",
                "Accounting"
            ],
            agent: {
                name: "Thomas Cook",
                avatar: "https://i.pravatar.cc/40?u=103"
            },
            date: "Jun 13, 2025",
            privateProfile: true
        },
        {
            id: 4,
            name: "Helen Robinson",
            email: "andersonashlee@yahoo.com",
            phone: "663-763-6376",
            tags: [
                "Accounting",
                "Finance",
                "Bio Tech",
                "Fashion",
                "Education"
            ],
            agent: {
                name: "Andrea King",
                avatar: "https://i.pravatar.cc/40?u=104"
            },
            date: "Jun 14, 2025",
            privateProfile: true
        },
        {
            id: 5,
            name: "Jacqueline Johnson",
            email: "joshuacarr@yahoo.com",
            phone: "+1-180-260-6661",
            tags: [
                "Engineering",
                "Healthcare",
                "Finance",
                "Education",
                "Marketing"
            ],
            agent: {
                name: "John Moore",
                avatar: "https://i.pravatar.cc/40?u=105"
            },
            date: "Jun 14, 2025",
            privateProfile: true
        },
        {
            id: 6,
            name: "Ashley Richardson",
            email: "katie80@wiley.com",
            phone: "001-954-604-8606",
            tags: [
                "Marketing",
                "Engineering",
                "Finance",
                "Accounting"
            ],
            agent: {
                name: "Brian Kelly",
                avatar: "https://i.pravatar.cc/40?u=106"
            },
            date: "Jun 02, 2025",
            privateProfile: true
        },
        {
            id: 7,
            name: "James Jones",
            email: "jgardner@jackson.com",
            phone: "082.759.4516",
            tags: [
                "Fashion",
                "Bio Tech",
                "Finance",
                "Engineering"
            ],
            agent: {
                name: "Deborah Moore",
                avatar: "https://i.pravatar.cc/40?u=107"
            },
            date: "Jun 25, 2025",
            privateProfile: false
        },
        {
            id: 8,
            name: "Kim Thomas",
            email: "jimmy65@yahoo.com",
            phone: "846.612.2099",
            tags: [
                "Engineering",
                "Education",
                "Marketing",
                "Accounting",
                "Finance"
            ],
            agent: {
                name: "Vicki Rodriguez",
                avatar: "https://i.pravatar.cc/40?u=108"
            },
            date: "Jun 09, 2025",
            privateProfile: false
        },
        {
            id: 9,
            name: "Ricky Smith",
            email: "rflores@yahoo.com",
            phone: "(947)328-8182x028",
            tags: [
                "Education",
                "Marketing",
                "Healthcare",
                "Accounting"
            ],
            agent: {
                name: "Matthew Kim",
                avatar: "https://i.pravatar.cc/40?u=109"
            },
            date: "Jun 20, 2025",
            privateProfile: false
        },
        {
            id: 10,
            name: "Kevin Gillespie",
            email: "ycunningham@schneider.com",
            phone: "870.791.4878",
            tags: [
                "Fashion",
                "Marketing",
                "Finance"
            ],
            agent: {
                name: "Kaitlyn White",
                avatar: "https://i.pravatar.cc/40?u=110"
            },
            date: "Jun 27, 2025",
            privateProfile: true
        },
        {
            id: 11,
            name: "Eric Lynch",
            email: "ejones@long-benton.net",
            phone: "473-142-5120",
            tags: [
                "Marketing",
                "Finance",
                "Healthcare"
            ],
            agent: {
                name: "Breanna Hansen",
                avatar: "https://i.pravatar.cc/40?u=111"
            },
            date: "Jun 01, 2025",
            privateProfile: false
        },
        {
            id: 12,
            name: "Jared Lyons",
            email: "velazquezanita@yahoo.com",
            phone: "033-744-3075",
            tags: [
                "Healthcare",
                "Accounting",
                "Finance"
            ],
            agent: {
                name: "Katrina Peterson",
                avatar: "https://i.pravatar.cc/40?u=112"
            },
            date: "Jun 04, 2025",
            privateProfile: true
        },
        {
            id: 13,
            name: "Jay Stevenson",
            email: "jesseboyle@hotmail.com",
            phone: "001-754-692-1658",
            tags: [
                "Fashion",
                "Engineering",
                "Accounting",
                "Education",
                "Marketing"
            ],
            agent: {
                name: "William Saunders",
                avatar: "https://i.pravatar.cc/40?u=113"
            },
            date: "Jun 14, 2025",
            privateProfile: false
        },
        {
            id: 14,
            name: "Karen Carter",
            email: "mauricesanchez@gmail.com",
            phone: "731-667-8799",
            tags: [
                "Bio Tech",
                "Accounting",
                "Healthcare",
                "Finance"
            ],
            agent: {
                name: "Joseph Smith",
                avatar: "https://i.pravatar.cc/40?u=114"
            },
            date: "Jun 23, 2025",
            privateProfile: true
        },
        {
            id: 15,
            name: "Steven Perez",
            email: "johnstonbilly@gmail.com",
            phone: "352-125-0300",
            tags: [
                "Education",
                "Healthcare",
                "Accounting"
            ],
            agent: {
                name: "Roberto Obrien",
                avatar: "https://i.pravatar.cc/40?u=115"
            },
            date: "Jun 10, 2025",
            privateProfile: false
        },
        {
            id: 16,
            name: "John Abbott",
            email: "herrerasara@gmail.com",
            phone: "(670)636-0940",
            tags: [
                "Finance",
                "Accounting",
                "Fashion"
            ],
            agent: {
                name: "Linda Davis",
                avatar: "https://i.pravatar.cc/40?u=116"
            },
            date: "Jun 06, 2025",
            privateProfile: false
        },
        {
            id: 17,
            name: "Denise Schwartz",
            email: "qclark@harris-romero.com",
            phone: "+1-171-877-2785",
            tags: [
                "Accounting",
                "Engineering",
                "Fashion"
            ],
            agent: {
                name: "David Miller",
                avatar: "https://i.pravatar.cc/40?u=117"
            },
            date: "Jun 25, 2025",
            privateProfile: false
        },
        {
            id: 18,
            name: "Rodney Hall",
            email: "timothy60@cummings-smith.biz",
            phone: "001-736-347-7237x45792",
            tags: [
                "Finance",
                "Bio Tech",
                "Education",
                "Accounting",
                "Healthcare"
            ],
            agent: {
                name: "Kelly Miller",
                avatar: "https://i.pravatar.cc/40?u=118"
            },
            date: "Jun 15, 2025",
            privateProfile: false
        },
        {
            id: 19,
            name: "Lynn Martinez",
            email: "matthewcook@trujillo.com",
            phone: "(732)605-8352",
            tags: [
                "Marketing",
                "Bio Tech",
                "Education",
                "Fashion",
                "Finance"
            ],
            agent: {
                name: "Michael Snyder",
                avatar: "https://i.pravatar.cc/40?u=119"
            },
            date: "Jun 28, 2025",
            privateProfile: false
        },
        {
            id: 20,
            name: "Linda Johnson",
            email: "angela30@gmail.com",
            phone: "2379318645",
            tags: [
                "Education",
                "Accounting",
                "Fashion",
                "Finance",
                "Bio Tech"
            ],
            agent: {
                name: "Corey Watson PhD",
                avatar: "https://i.pravatar.cc/40?u=120"
            },
            date: "Jun 22, 2025",
            privateProfile: false
        },
        {
            id: 21,
            name: "William Stewart",
            email: "thomaskaren@gmail.com",
            phone: "(783)500-6316",
            tags: [
                "Finance",
                "Engineering",
                "Accounting",
                "Bio Tech"
            ],
            agent: {
                name: "Aaron Ferrell",
                avatar: "https://i.pravatar.cc/40?u=121"
            },
            date: "Jun 07, 2025",
            privateProfile: true
        },
        {
            id: 22,
            name: "Susan Parker",
            email: "jacobsjessica@harris.com",
            phone: "103-909-8527",
            tags: [
                "Education",
                "Fashion",
                "Marketing"
            ],
            agent: {
                name: "Ryan Robinson",
                avatar: "https://i.pravatar.cc/40?u=122"
            },
            date: "Jun 19, 2025",
            privateProfile: false
        },
        {
            id: 23,
            name: "Tammy Perez",
            email: "williamsleslie@hotmail.com",
            phone: "001-718-765-6016",
            tags: [
                "Marketing",
                "Education",
                "Fashion",
                "Bio Tech"
            ],
            agent: {
                name: "Taylor Anderson",
                avatar: "https://i.pravatar.cc/40?u=123"
            },
            date: "Jun 07, 2025",
            privateProfile: true
        },
        {
            id: 24,
            name: "Barbara Jordan",
            email: "joseph15@brooks-pratt.com",
            phone: "001-880-588-0270",
            tags: [
                "Healthcare",
                "Accounting",
                "Bio Tech",
                "Fashion"
            ],
            agent: {
                name: "Ariana Hoffman DVM",
                avatar: "https://i.pravatar.cc/40?u=124"
            },
            date: "Jun 04, 2025",
            privateProfile: true
        },
        {
            id: 25,
            name: "Brian Jones",
            email: "yjohnson@reed.com",
            phone: "(363)975-2458",
            tags: [
                "Marketing",
                "Engineering",
                "Bio Tech",
                "Finance"
            ],
            agent: {
                name: "Cindy Clayton",
                avatar: "https://i.pravatar.cc/40?u=125"
            },
            date: "Jun 07, 2025",
            privateProfile: false
        },
        {
            id: 26,
            name: "Matthew Hammond",
            email: "kyle50@carr.com",
            phone: "(438)857-1688",
            tags: [
                "Fashion",
                "Education",
                "Healthcare"
            ],
            agent: {
                name: "Barbara Watkins",
                avatar: "https://i.pravatar.cc/40?u=126"
            },
            date: "Jun 23, 2025",
            privateProfile: false
        },
        {
            id: 27,
            name: "Carrie Allen MD",
            email: "johnsonalan@yahoo.com",
            phone: "558-403-8249",
            tags: [
                "Finance",
                "Accounting",
                "Healthcare",
                "Marketing"
            ],
            agent: {
                name: "James Campbell",
                avatar: "https://i.pravatar.cc/40?u=127"
            },
            date: "Jun 11, 2025",
            privateProfile: false
        },
        {
            id: 28,
            name: "Erik Stokes",
            email: "berickson@yahoo.com",
            phone: "(803)760-3141",
            tags: [
                "Accounting",
                "Bio Tech",
                "Marketing",
                "Fashion"
            ],
            agent: {
                name: "Sue Horne",
                avatar: "https://i.pravatar.cc/40?u=128"
            },
            date: "Jun 01, 2025",
            privateProfile: true
        },
        {
            id: 29,
            name: "Heidi Gutierrez",
            email: "zcampbell@ruiz-zuniga.com",
            phone: "(853)323-4228",
            tags: [
                "Marketing",
                "Engineering",
                "Finance",
                "Accounting",
                "Education"
            ],
            agent: {
                name: "Ms. Catherine Lin",
                avatar: "https://i.pravatar.cc/40?u=129"
            },
            date: "Jun 21, 2025",
            privateProfile: true
        },
        {
            id: 30,
            name: "Michele Moore",
            email: "juliewarren@lindsey-foley.com",
            phone: "001-730-626-8636",
            tags: [
                "Healthcare",
                "Accounting",
                "Engineering"
            ],
            agent: {
                name: "Brady Smith",
                avatar: "https://i.pravatar.cc/40?u=130"
            },
            date: "Jun 04, 2025",
            privateProfile: true
        },
        {
            id: 31,
            name: "Paul Sanchez",
            email: "acraig@yahoo.com",
            phone: "+1-641-293-3008",
            tags: [
                "Marketing",
                "Education",
                "Engineering"
            ],
            agent: {
                name: "Sheryl Roberts",
                avatar: "https://i.pravatar.cc/40?u=131"
            },
            date: "Jun 08, 2025",
            privateProfile: false
        },
        {
            id: 32,
            name: "Hunter Gallegos",
            email: "dennis73@hotmail.com",
            phone: "(574)727-4559",
            tags: [
                "Engineering",
                "Marketing",
                "Education",
                "Fashion"
            ],
            agent: {
                name: "Kathryn Craig",
                avatar: "https://i.pravatar.cc/40?u=132"
            },
            date: "Jun 28, 2025",
            privateProfile: false
        },
        {
            id: 33,
            name: "Chelsea Robinson",
            email: "lindseyholmes@strickland.info",
            phone: "464-780-3471",
            tags: [
                "Finance",
                "Fashion",
                "Bio Tech"
            ],
            agent: {
                name: "Terri Petersen",
                avatar: "https://i.pravatar.cc/40?u=133"
            },
            date: "Jun 11, 2025",
            privateProfile: true
        },
        {
            id: 34,
            name: "Cathy Thompson",
            email: "albert00@hotmail.com",
            phone: "(436)755-1961",
            tags: [
                "Healthcare",
                "Bio Tech",
                "Accounting",
                "Finance"
            ],
            agent: {
                name: "Patricia Smith",
                avatar: "https://i.pravatar.cc/40?u=134"
            },
            date: "Jun 26, 2025",
            privateProfile: true
        },
        {
            id: 35,
            name: "Oscar Harrell",
            email: "luisflynn@yahoo.com",
            phone: "+1-299-869-3006",
            tags: [
                "Engineering",
                "Marketing",
                "Finance",
                "Fashion",
                "Accounting"
            ],
            agent: {
                name: "Gary Hendricks",
                avatar: "https://i.pravatar.cc/40?u=135"
            },
            date: "Jun 10, 2025",
            privateProfile: false
        },
        {
            id: 36,
            name: "Gina Taylor",
            email: "mrowland@yahoo.com",
            phone: "172-184-8697",
            tags: [
                "Education",
                "Fashion",
                "Finance",
                "Accounting"
            ],
            agent: {
                name: "Pamela Parks",
                avatar: "https://i.pravatar.cc/40?u=136"
            },
            date: "Jun 06, 2025",
            privateProfile: true
        },
        {
            id: 37,
            name: "Ashley Lopez",
            email: "glenda16@yahoo.com",
            phone: "158-810-0902",
            tags: [
                "Bio Tech",
                "Accounting",
                "Fashion",
                "Healthcare",
                "Education"
            ],
            agent: {
                name: "Karen Johnson",
                avatar: "https://i.pravatar.cc/40?u=137"
            },
            date: "Jun 07, 2025",
            privateProfile: false
        },
        {
            id: 38,
            name: "James Riley",
            email: "clarkrobyn@williams.com",
            phone: "+1-466-807-8282",
            tags: [
                "Bio Tech",
                "Accounting",
                "Education",
                "Healthcare",
                "Fashion"
            ],
            agent: {
                name: "Leah Jackson",
                avatar: "https://i.pravatar.cc/40?u=138"
            },
            date: "Jun 05, 2025",
            privateProfile: false
        },
        {
            id: 39,
            name: "Donna King",
            email: "hancockmichelle@hotmail.com",
            phone: "001-104-228-2150",
            tags: [
                "Marketing",
                "Education",
                "Healthcare",
                "Bio Tech",
                "Finance"
            ],
            agent: {
                name: "Daniel Hayes",
                avatar: "https://i.pravatar.cc/40?u=139"
            },
            date: "Jun 24, 2025",
            privateProfile: false
        },
        {
            id: 40,
            name: "Joseph Miller",
            email: "ifrank@yahoo.com",
            phone: "+1-681-326-8521",
            tags: [
                "Healthcare",
                "Education",
                "Marketing",
                "Fashion",
                "Accounting"
            ],
            agent: {
                name: "Andrew Newman",
                avatar: "https://i.pravatar.cc/40?u=140"
            },
            date: "Jun 06, 2025",
            privateProfile: false
        },
        {
            id: 41,
            name: "Kelly Cunningham",
            email: "umorales@hotmail.com",
            phone: "+1-978-538-0655",
            tags: [
                "Finance",
                "Marketing",
                "Bio Tech",
                "Accounting",
                "Fashion"
            ],
            agent: {
                name: "Jacob Wang",
                avatar: "https://i.pravatar.cc/40?u=141"
            },
            date: "Jun 12, 2025",
            privateProfile: false
        },
        {
            id: 42,
            name: "Kelly Rodriguez",
            email: "bernard52@adams-webb.biz",
            phone: "3752078264",
            tags: [
                "Bio Tech",
                "Marketing",
                "Healthcare",
                "Education",
                "Engineering"
            ],
            agent: {
                name: "Lauren Lewis",
                avatar: "https://i.pravatar.cc/40?u=142"
            },
            date: "Jun 02, 2025",
            privateProfile: false
        },
        {
            id: 43,
            name: "Yvonne Greene",
            email: "ustewart@bradley-grimes.com",
            phone: "663.564.3343",
            tags: [
                "Fashion",
                "Education",
                "Accounting"
            ],
            agent: {
                name: "Lori Thomas",
                avatar: "https://i.pravatar.cc/40?u=143"
            },
            date: "Jun 12, 2025",
            privateProfile: true
        },
        {
            id: 44,
            name: "Peter Pierce",
            email: "scastillo@burke.com",
            phone: "001-187-346-4835",
            tags: [
                "Bio Tech",
                "Accounting",
                "Engineering"
            ],
            agent: {
                name: "Tyler Munoz",
                avatar: "https://i.pravatar.cc/40?u=144"
            },
            date: "Jun 08, 2025",
            privateProfile: true
        },
        {
            id: 45,
            name: "Judy King",
            email: "ubarnes@hotmail.com",
            phone: "001-601-052-4987",
            tags: [
                "Finance",
                "Marketing",
                "Fashion",
                "Engineering"
            ],
            agent: {
                name: "Tracy Davis",
                avatar: "https://i.pravatar.cc/40?u=145"
            },
            date: "Jun 04, 2025",
            privateProfile: false
        },
        {
            id: 46,
            name: "Rachel Davis DVM",
            email: "santanajimmy@gmail.com",
            phone: "419-629-9834",
            tags: [
                "Marketing",
                "Education",
                "Engineering",
                "Accounting"
            ],
            agent: {
                name: "Terry Garza",
                avatar: "https://i.pravatar.cc/40?u=146"
            },
            date: "Jun 11, 2025",
            privateProfile: true
        },
        {
            id: 47,
            name: "Shawn Scott",
            email: "jessicanelson@gmail.com",
            phone: "(623)905-8724",
            tags: [
                "Fashion",
                "Finance",
                "Healthcare",
                "Engineering",
                "Bio Tech"
            ],
            agent: {
                name: "Nathan Williamson",
                avatar: "https://i.pravatar.cc/40?u=147"
            },
            date: "Jun 14, 2025",
            privateProfile: false
        },
        {
            id: 48,
            name: "Nancy Smith",
            email: "joylowe@martinez-washington.com",
            phone: "532 757 3431",
            tags: [
                "Marketing",
                "Education",
                "Engineering",
                "Fashion"
            ],
            agent: {
                name: "Diane Mitchell",
                avatar: "https://i.pravatar.cc/40?u=148"
            },
            date: "Jun 20, 2025",
            privateProfile: true
        },
        {
            id: 49,
            name: "James Finley",
            email: "jenniferhardin@thomas-green.net",
            phone: "214 756 8056",
            tags: [
                "Accounting",
                "Finance",
                "Fashion",
                "Bio Tech",
                "Education"
            ],
            agent: {
                name: "Janet Martinez",
                avatar: "https://i.pravatar.cc/40?u=149"
            },
            date: "Jun 27, 2025",
            privateProfile: false
        },
        {
            id: 50,
            name: "Mary Torres",
            email: "nclark@yahoo.com",
            phone: "186-187-2033",
            tags: [
                "Engineering",
                "Marketing",
                "Bio Tech"
            ],
            agent: {
                name: "Kyle Russell",
                avatar: "https://i.pravatar.cc/40?u=150"
            },
            date: "Jun 27, 2025",
            privateProfile: false
        }
    ]
=======
import { data } from "./constants/contactDetails" 

export default function ContactListTable() {
    const [selectedRows, setSelectedRows] = useState<{ [key: number]: boolean }>({})
>>>>>>> Stashed changes
    const [currentPage, setCurrentPage] = useState(1)
    const rowsPerPage = 9 // You can change this

    const totalPages = Math.ceil(data.length / rowsPerPage)

    const paginatedData = data.slice(
        (currentPage - 1) * rowsPerPage,
        currentPage * rowsPerPage
    )

    const pagesToShow = () => {
        const total = totalPages
        const current = currentPage

        if (total <= 5) {
            return Array.from({ length: total }, (_, i) => i + 1)
        }

        const pages: (number | "...")[] = []

        pages.push(1)

        if (current > 3) {
            pages.push("...")
        }

        const middlePages = []

        if (current <= 3) {
            middlePages.push(2, 3, 4)
        } else if (current >= total - 2) {
            middlePages.push(total - 3, total - 2, total - 1)
        } else {
            middlePages.push(current - 1, current, current + 1)
        }

        middlePages.forEach((p) => {
            if (p > 1 && p < total) pages.push(p)
        })

        if (current < total - 2) {
            pages.push("...")
        }

        pages.push(total)

        return pages
    }


    const allSelected = data.length > 0 && data.every(d => selectedRows[d.id])
    // const someSelected = data.some(d => selectedRows[d.id])

    const toggleSelectAll = () => {
        const newState = allSelected
            ? {}
            : Object.fromEntries(data.map(d => [d.id, true]))
        setSelectedRows(newState)
    }

    const toggleRow = (id: number) => {
        setSelectedRows(prev => ({
            ...prev,
            [id]: !prev[id],
        }))
    }

    return (
        <Card className="w-full rounded-xl shadow-sm py-[-1px]">
            <CardContent className="p-0">
                <TableToolbar />
                <Table>
                    <TableHeader>
                        <TableRow className="bg-[#F3F4F8] h-[50px]">
                            <TableHead className="sticky left-0 z-10 bg-[#F3F4F8]">
                                <div className="flex items-center mt-1 ml-2 w-[250px]">
                                    <Checkbox
                                        checked={allSelected}
                                        // indeterminate={!allSelected && someSelected}
                                        onCheckedChange={toggleSelectAll}
                                        className="scale-125 border-[1.5px] border-[#E2E4E9]"
                                    />
                                    <p className="pl-4 text-center text-[#64676E] font-bold">Name</p>
                                </div>
                            </TableHead>
                            <TableHead className="font-bold text-[#64676E]">Phone No</TableHead>
                            <TableHead className="font-bold text-[#64676E]">Tag</TableHead>
                            <TableHead className="font-bold text-[#64676E]">Assigned Agent</TableHead>
                            <TableHead className="font-bold text-[#64676E]">Date</TableHead>
                            <TableHead className="font-bold text-[#64676E]">Action</TableHead>
                        </TableRow>
                    </TableHeader>

                    <TableBody>
                        {paginatedData.map((row) => (
                            <TableRow key={row.id}>
                                <TableCell className="sticky left-0 bg-white z-10">
                                    <div className="flex items-center gap-3 ml-2 w-[250px]">
                                        <Checkbox
                                            checked={!!selectedRows[row.id]}
                                            onCheckedChange={() => toggleRow(row.id)}
                                            className="scale-125 border-[1.5px] border-[#E2E4E9]"
                                        />
                                        <div className="relative">
                                            <Avatar>
                                                <div>
                                                    <AvatarImage src={`https://i.pravatar.cc/40?u=${row.id}`} />
                                                </div>
                                                <AvatarFallback className="font-bold">{row.name[0]}</AvatarFallback>
                                            </Avatar>
                                            {row.privateProfile && <img src={lockIcon} alt="" className="absolute z-10 right-0 bottom-0" />}
                                        </div>
                                        <div className="w-full text-wrap">
                                            <div className="font-bold">{row.name}</div>
                                            <div className="text-muted-foreground text-sm break-all">{row.email}</div>
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell className="font-semibold text-[#64676E]">{row.phone}</TableCell>
                                <TableCell className="space-x-1">
                                    {row.tags.slice(0, 3).map((tag, i) => {
                                        const colorClasses = [
                                            "bg-blue-100 text-[#30587B]",
                                            "bg-green-100 text-[#378C5F]",
                                            "bg-red-100 text-[#8C1F0F]",
                                        ];

                                        const color = colorClasses[i % 3];
                                        return (
                                            <>
                                                <span
                                                    key={i}
                                                    className={`inline-flex items-center text-md rounded-md ${color} px-[15px]`}
                                                >
                                                    <span className="pr-1 text-lg scale-[1.2]">•</span>
                                                    <span className="font-semibold text-xs">{tag}</span>
                                                </span>
                                            </>
                                        )
                                    })}
                                    {row.tags.length > 3 && <span className="font-semibold text-xs p-[5px] px-[12px] border-2 border-[#E2E4E9] text-md rounded-md cursor-pointer hover:bg-[#F3F4F8]">+{row.tags.length - 3}</span>}
                                </TableCell>
                                <TableCell>
                                    <div className="flex items-center gap-2">
                                        <Avatar className="w-6 h-6">
                                            <AvatarImage src={row.agent.avatar} />
                                            <AvatarFallback>{row.agent.name[0]}</AvatarFallback>
                                        </Avatar>
                                        <span className="text-sm">{row.agent.name}</span>
                                    </div>
                                </TableCell>
                                <TableCell>{row.date}</TableCell>
                                <TableCell>
                                    <div className="relative flex items-center">
                                        <Popover>
                                            <PopoverTrigger>
                                                <Button size="icon" variant="ghost">
                                                    <MoreVertical className="w-4 h-4" />
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-auto p-0 right-0 absolute">
                                                <div className="flex flex-col gap-2">
                                                    <div className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4">
                                                        <Edit className="w-4 h-4" />
                                                        <span className="text-sm font-bold">Edit</span>
                                                    </div>
                                                    <div className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4">
                                                        <Trash className="w-4 h-4" />
                                                        <span className="text-sm font-bold">Delete</span>
                                                    </div>
                                                </div>
                                            </PopoverContent>
                                        </Popover>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>

                <div className="flex items-center justify-between px-4 py-3 border-t text-sm">
                    <Button
                        variant="outline"
                        size="lg"
                        className="border-[1.5px] border-[#E2E4E9] w-[100px] md:w-auto"
                        disabled={currentPage === 1}
                        onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                    >
                        <img src={previousArrow} alt="prev" className="mr-2" />
                        Previous
                    </Button>

                    <div className="space-x-1 hidden lg:flex items-center">
                        {pagesToShow().map((page, idx) => (
                            <Button
                                key={idx}
                                size="sm"
                                variant="ghost"
                                onClick={() => typeof page === "number" && setCurrentPage(page)}
                                className={
                                    page === currentPage
                                        ? "rounded-md w-8 h-8 bg-[#F8F8F8] text-black"
                                        : "rounded-md w-8 h-8 text-muted-foreground"
                                }
                                disabled={page === "..."}
                            >
                                {page}
                            </Button>
                        ))}
                    </div>
                    <div className="flex lg:hidden items-center">
                        <Button
                            size="sm"
                            variant="ghost"
                            className="rounded-md h-8 bg-[#F8F8F8] text-black"
                            disabled={true}
                        >
                            {currentPage}
                        </Button>
                        <span className="text-muted-foreground">of</span>
                        <Button
                            size="sm"
                            variant="ghost"
                            className="rounded-md h-8 bg-[#F8F8F8] text-black"
                            disabled={true}
                        >
                            {totalPages}
                        </Button>
                    </div>

                    <Button
                        variant="outline"
                        size="lg"
                        className="border-[1.5px] border-[#E2E4E9] w-[100px] md:w-auto"
                        disabled={currentPage === totalPages}
                        onClick={() =>
                            setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                        }
                    >
                        Next
                        <img src={nextArrow} alt="next" className="ml-2" />
                    </Button>
                </div>


            </CardContent>
        </Card>
    )
}
