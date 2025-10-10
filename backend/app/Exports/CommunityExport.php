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
            $modelHomes = $community->modelHomes->pluck('name')->implode(', ');

            $data[] = [
                "name" => $community->name ?? '-',
                "property_type" =>  $community?->productTypeCategory->name ?? '-',
                "starting_price" => $community->starting_price ? '$' . number_format($community->starting_price, 2) : '-',
                "model_home" => $community?->modelHomes->pluck('name')->implode(', ') ?? '-',
                "region" => $community?->region?->name ?? '-',
                "status" => $community?->status?->status ?? '-',
            ];
        }

        return collect($data);
    }

    public function headings(): array
    {
        return [
            "Community Name",
            "Property Type",
            "Starting Price",
            "Model Home",
            "Region",
            "Status"
        ];
    }
}
