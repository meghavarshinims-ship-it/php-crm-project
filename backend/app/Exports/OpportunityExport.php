<?php

namespace App\Exports;

use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;

class OpportunityExport implements FromCollection, WithHeadings
{
    protected $opportunities;

    public function __construct($opportunities)
    {
        $this->opportunities = $opportunities;
    }

    /**
    * @return \Illuminate\Support\Collection
    */
    public function collection()
    {
        $data = [];

        foreach ($this->opportunities as $opportunity) {
            // dd($opportunity);
            $tags = $opportunity->tags->pluck('name')->implode(', ');

            $data[] = [
                "contact_name" => $opportunity->contact->first_name,
                "email" => $opportunity->email ?? '-',
                "phone_no" => $opportunity->phone_no ?? '-',
                "opportunity_name" => $opportunity->opportunity_name,
                "stage" => optional($opportunity->opportunityStage)->name ?? '-',
                "status" => optional($opportunity->opportunityStatus)->status ?? '-',
                "owner" => optional($opportunity->owner)->work_email ?? '-',
                "follower" => optional($opportunity->follower)->work_email ?? '-',
                "tags" => $tags ?: '-',
                // "created_at" => $opportunity->created_at ? $opportunity->created_at->format('F d, Y') : '-',
            ];
        }

        return collect($data);
    }

    public function headings(): array
    {
        return [
            "Contact Name",
            "Email",
            "Phone No",
            "Opportunity Name",
            "Stage",
            "Status",
            "Owner",
            "Follower",
            "Tags",
        ];
    }
}
