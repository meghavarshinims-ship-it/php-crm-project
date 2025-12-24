import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";

interface Variation {
    id: string;
    label: "A" | "B";
    name: string;
    sent: number;
    replied: string;
    positiveReplies: string;
    opened: string;
    enabled: boolean;
}

interface Step {
    step: string;
    variations: Variation[];
}

const DATA: Step[] = [
    {
        step: "Step 1",
        variations: [
            {
                id: "1A",
                label: "A",
                name: "Variation A",
                sent: 1500,
                replied: "0.0% | 3",
                positiveReplies: "0.0% | 0",
                opened: "Disabled",
                enabled: true,
            },
            {
                id: "1B",
                label: "B",
                name: "Variation B",
                sent: 2349,
                replied: "0.0% | 2",
                positiveReplies: "0.0% | 0",
                opened: "Disabled",
                enabled: true,
            },
        ],
    },
    {
        step: "Step 2",
        variations: [
            {
                id: "2A",
                label: "A",
                name: "Variation A",
                sent: 4321,
                replied: "11.0% | 5",
                positiveReplies: "0.0% | 0",
                opened: "Disabled",
                enabled: true,
            },
            {
                id: "2B",
                label: "B",
                name: "Variation B",
                sent: 7234,
                replied: "05.0% | 1",
                positiveReplies: "0.0% | 0",
                opened: "Disabled",
                enabled: true,
            },
        ],
    },
    {
        step: "Step 3",
        variations: [
            {
                id: "3A",
                label: "A",
                name: "Variation A",
                sent: 8901,
                replied: "0.0% | 0",
                positiveReplies: "0.0% | 0",
                opened: "Disabled",
                enabled: false,
            },
            {
                id: "3B",
                label: "B",
                name: "Variation B",
                sent: 3456,
                replied: "0.0% | 3",
                positiveReplies: "0.0% | 0",
                opened: "Disabled",
                enabled: true,
            },
        ],
    },
];

export default function StepsVariationsTable() {
    return (
        <div className="bg-white border rounded-xl overflow-hidden">
            <Table>
                <TableHeader className="bg-gray-50">
                    <TableRow>
                        <TableHead className="w-[160px]">Step</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Sent</TableHead>
                        <TableHead>Replied</TableHead>
                        <TableHead>Positive Replies</TableHead>
                        <TableHead>Opened</TableHead>
                    </TableRow>
                </TableHeader>

                <TableBody>
                    {DATA.map((step) => (
                        <>
                            {/* STEP HEADER */}
                            <TableRow key={step.step}>
                                <TableCell
                                    colSpan={6}
                                    className="font-medium text-blue-600 bg-white"
                                >
                                    {step.step}
                                </TableCell>
                            </TableRow>

                            {/* VARIATIONS */}
                            {step.variations.map((v) => (
                                <TableRow key={v.id}>
                                    {/* STEP COLUMN */}
                                    <TableCell>
                                        <div className="flex items-center gap-3">
                                            <span className="text-sm font-medium">{v.label}</span>

                                            {/* TOGGLE SWITCH */}
                                            <Switch
                                                checked={v.enabled}
                                                onCheckedChange={(checked) =>
                                                    console.log("Toggle variation", v.id, checked)
                                                }
                                            />
                                        </div>
                                    </TableCell>

                                    <TableCell className="font-medium">
                                        {v.name}
                                    </TableCell>

                                    <TableCell>{v.sent.toLocaleString()}</TableCell>
                                    <TableCell>{v.replied}</TableCell>
                                    <TableCell>{v.positiveReplies}</TableCell>
                                    <TableCell className="text-gray-500">
                                        {v.opened}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
