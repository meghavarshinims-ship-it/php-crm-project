<?php

namespace App\Exports;

use App\Models\Tenant\HomeDesign;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class HomeDesignExport implements FromCollection, WithHeadings, WithMapping
{
    protected $homeDesigns;

    public function __construct($homeDesigns)
    {
        $this->homeDesigns = $homeDesigns;
    }

    public function collection()
    {
        return $this->homeDesigns;
    }

    public function headings(): array
    {
        return [
            //  'ID',
            'Name',
            'Design Code',
            'Product Type',
            'Square Footage',
            'Bedrooms',
            'Bathrooms',
            'Garage Capacity',
            'Starting Price',
            'End Price',
            'Status',
            'Design Story',
            'Plan Description'
        ];
    }

    public function map($homeDesign): array
    {
        return [
            // $homeDesign->id,
            $homeDesign->name,
            $homeDesign->design_code,
            $homeDesign->product_type,
            $homeDesign->square_footage,
            $homeDesign->number_of_bedrooms,
            $homeDesign->number_of_bathrooms,
            $homeDesign->garage_capacity,
            $homeDesign->starting_price ? '$' . number_format($homeDesign->starting_price, 2) : 'N/A',
            $homeDesign->end_price ? '$' . number_format($homeDesign->end_price, 2) : 'N/A',
            $homeDesign->status->name ?? 'N/A',
            $homeDesign->homeDesignStory->title ?? 'N/A',
            $homeDesign->plan_description ?? 'N/A'
        ];
    }
}
