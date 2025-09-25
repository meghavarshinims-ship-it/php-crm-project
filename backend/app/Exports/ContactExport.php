<?php

namespace App\Exports;

use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;

class ContactExport implements FromCollection, WithHeadings
{
    protected $contacts;

    public function __construct($contacts)
    {
        $this->contacts = $contacts;
    }

    /**
    * @return \Illuminate\Support\Collection
    */
    public function collection()
    {
        $data = [];

        foreach ($this->contacts as $contact) {
            $tags = $contact->tags->pluck('name')->implode(', ');

            $data[] = [
                "name" => $contact->first_name,
                "email" => $contact->email,
                "phone_no" => $contact->phone_no ?? '-',
                "tags" => $tags ?: '-',
                "agent" => $contact->agent ? $contact->agent->work_email : '-',
                "assigned_agent_date" => $contact->agent_assign_date ? $contact->agent_assign_date->format('F d, Y') : '-',
                "Priority" => $contact->priority ?? '-'
            ];
        }

        return collect($data);
    }

    public function headings(): array
    {
        return [
            "Name",
            "Email",
            "Phone No",
            "Tags",
            "Agent",
            "Date",
            "Priority"
        ];
    }
}
