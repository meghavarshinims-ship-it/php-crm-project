<?php
 
namespace App\Exports;
 
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithCustomStartCell;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Events\AfterSheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
 
class GenericReportExport implements FromCollection, WithHeadings, WithCustomStartCell, WithEvents
{
    protected $data;
    protected $headings;
 
    public function __construct($data, $headings = [])
    {
        $this->data = $data;
        $this->headings = $headings;
    }
 
    public function collection()
    {
        return collect($this->data);
    }
 
    public function headings(): array
    {
        return $this->headings ?: array_keys((array)($this->data[0] ?? []));
    }
 
    // Start writing from A1 since filters removed
    public function startCell(): string
    {
        return 'A1';
    }
 
    public function registerEvents(): array
    {
        return [
            AfterSheet::class => function (AfterSheet $event) {
                $sheet = $event->sheet->getDelegate();
 
                // Bold header row
                $highestColumn = $sheet->getHighestColumn();
                $sheet->getStyle('A1:' . $highestColumn . '1')
                      ->getFont()
                      ->setBold(true);
 
                // ⭐ LEFT align entire sheet (header + data)
                $highestRow = $sheet->getHighestRow();
                $sheet->getStyle('A1:' . $highestColumn . $highestRow)
                      ->getAlignment()
                      ->setHorizontal(Alignment::HORIZONTAL_LEFT);
 
                // Optional: Vertically center (you can remove if not needed)
                $sheet->getStyle('A1:' . $highestColumn . $highestRow)
                      ->getAlignment()
                      ->setVertical(Alignment::VERTICAL_CENTER);
            },
        ];
    }
}