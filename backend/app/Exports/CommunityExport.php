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
                "price_range" => $community?->priceRange?->range ?? '-',
                "model_home" => $modelHomes ?: '-',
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
            "price Range",
            "Model Home",
            "Region",
            "Status"
        ];
    }
}
