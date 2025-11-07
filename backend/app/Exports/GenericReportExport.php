<?php

namespace App\Exports;

use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithCustomStartCell;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Events\AfterSheet;
use Illuminate\Support\Collection;

class GenericReportExport implements FromCollection, WithHeadings, WithCustomStartCell, WithEvents
{
    protected $data;
    protected $headings;
    protected $filters;

    public function __construct($data, $headings = [], $filters = [])
    {
        $this->data = $data;
        $this->headings = $headings;
        $this->filters = $filters;
    }

    public function collection()
    {
        return collect($this->data);
    }

    public function headings(): array
    {
        return $this->headings ?: array_keys((array)($this->data[0] ?? []));
    }

    // 🏁 Start after filter rows (we’ll use A6 for table headings)
    public function startCell(): string
    {
        return 'A6';
    }

    public function registerEvents(): array
    {
        return [
            AfterSheet::class => function (AfterSheet $event) {
                $sheet = $event->sheet->getDelegate();

                // Add filters info above data
                $row = 1;
                foreach ($this->filters as $key => $value) {
                    $displayValue = is_array($value) ? implode(', ', $value) : $value;
                    $sheet->setCellValue('A' . $row, ucfirst($key) . ': ' . $displayValue);
                    $row++;
                }

                // Bold filter section
                $sheet->getStyle('A1:A' . ($row - 1))->getFont()->setBold(true);
            },
        ];
    }
}
