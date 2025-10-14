<?php

namespace App\Exports;

use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;

class CommunityExport implements FromCollection, WithHeadings
{
    protected $communities;

    public function __construct($communities)
    {
        $this->communities = $communities;
    }

    /**
    * @return \Illuminate\Support\Collection
    */
    public function collection()
    {
        $data = [];

        foreach ($this->communities as $community) {

            $data[] = [
                "name" => $community->name ?? '-',
                "contact_number" => $community->phone,
                "city" => $community?->city?->name,
                "price" => $community->starting_price ? '$' . number_format($community->starting_price, 2) : '-',
                "sales_agent" => $community?->salesAgent?->first_name ?? '-',
                "status" => ($community->status_c)? "Active" : "Inactive",
                // "model_home" => $community?->modelHomes?->pluck('name')->implode(', ') ?? '-',
                // "home_designs" => $community?->homeDesigns?->pluck('name')->implode(', ') ?? '-',
                // "address" => $community->address,
                // "state" => $community?->state?->name,
                // "country" => $community?->country?->name,
                // "zip_code" => $community->zip_code,
                // "nearby_landmarks" => $community->nearby_landmarks,
                // "latitude" => $community->latitude ?? '-',
                // "longitude" => $community->longitude ?? '-',
                // "page_url" => $community->page_url,
                // "description" => $community->description,

            ];
        }

        return collect($data);
    }

    public function headings(): array
    {
        return [
            "Community Name",
            "Contact Number",
            "City",
            "Price",
            "Sales Agent",
            "Status",
            // "Model Homes",
            // "Home Designs",
            // "Address",
            // "State",
            // "Country",
            // "Zip Code",
            // "Nearby Landmarks",
            // "Latitude",
            // "Longitude",
            // "Website Url",
            // "Description",
        ];
    }
}
