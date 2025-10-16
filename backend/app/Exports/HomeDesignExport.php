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
            'Home Designs',
            'Sq feet',
            'Beds',
            'Baths',
            'Garages',
            
           // 'Series',
            'Stories',
            'Status'
        ];
    }

    public function map($homeDesign): array
    {
        return [
            $homeDesign->name,
            $homeDesign->square_footage,
            $homeDesign->number_of_bedrooms,
            $homeDesign->number_of_bathrooms,
            $homeDesign->garage_capacity,
         //   $homeDesign->homeDesignSeries->title ?? 'N/A',
            $homeDesign->homeDesignStory->title ?? 'N/A',
            $homeDesign->status->name
        ];
    }
}
