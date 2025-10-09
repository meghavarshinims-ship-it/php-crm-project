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
                "created_at" => $contact->created_at 
                    ? refactorDateTimezone($contact->created_at, 'M d, Y h:i a') 
                    : '-',
                "last_contacted_at" => $contact->last_contacted_at 
                    ? refactorDateTimezone($contact->last_contacted_at, 'M d, Y h:i a') 
                    : '-',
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
            "Date",
            "Last Contacted Date"
        ];
    }
}
