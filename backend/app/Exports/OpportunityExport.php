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
               "opportunity_name" => $opportunity->opportunity_name,
                "stage" => optional($opportunity->opportunityStage)->name ?? '-',
                "opportunity_value" =>  optional($opportunity)->opportunity_value ?? '-',
                 "owner" => optional($opportunity->owner)->first_name ?? '-',
                "follower" => optional($opportunity->follower)->work_email ?? '-',
                "tags" => $opportunity->tags->pluck('name')->implode(', ') ?: '-',
                // "email" => $opportunity->email ?? '-',
                // "phone_no" => $opportunity->phone_no ?? '-',
                // "opportunity_name" => $opportunity->opportunity_name,
                "created_at" => $opportunity->created_at ? $opportunity->created_at->format('F d, Y') : '-',
                "updated_on" =>  $opportunity->updated_at ? $opportunity->updated_at->format('F d, Y') : '-',
                "status" => optional($opportunity->opportunityStatus)->status ?? '-',
                 "contact_name" => $opportunity->contact->first_name,
                // "created_at" => $opportunity->created_at ? $opportunity->created_at->format('F d, Y') : '-',
            ];
        }

        return collect($data);
    }

    public function headings(): array
    {
        return [
            // "Email",
            // "Phone No",
            "Opportunity Name",
            "Stage",
            "Opportunity Value",
           " Opportunity Owner",
            "Tags",
            "Created On",
            "Updated On",
             "Status",
          // "Follower",
           "Contact Name",
        ];
    }
}
