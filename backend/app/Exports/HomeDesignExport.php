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
            'Square Footage',
            'Bedrooms',
            'Bathrooms',
            'Garage Capacity',
          //  'No of Exteriors',            
            'Design Story',
            'Design Stories',
            'Status',
            //'Plan Description'
        ];
    }

    public function map($homeDesign): array
    {
        return [
            // $homeDesign->id,
            $homeDesign->name,

            $homeDesign->square_footage,
            $homeDesign->number_of_bedrooms,
            $homeDesign->number_of_bathrooms,
            $homeDesign->garage_capacity,
           //  $homeDesign->no_of_exteriors,            
            $homeDesign->homeDesignStory->title ?? 'N/A',
            $homeDesign->homeDesignSeries->title ?? 'N/A',
            $homeDesign->status->name ?? 'N/A',
            //$homeDesign->plan_description ?? 'N/A'
        ];
    }
}
