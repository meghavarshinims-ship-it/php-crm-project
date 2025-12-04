<?php

namespace App\Exports;

use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use App\Http\Resources\CityResource;

class EmployeeExport implements FromCollection, WithHeadings
{
    protected $employees;

    public function __construct($employees)
    {
        $this->employees = $employees;
    }

    /**
    * @return \Illuminate\Support\Collection
    */
    public function collection()
    {
        $data = [];

        foreach ($this->employees as $employee) {
            $data[] = [
                // "employee_id" => $employee->employee_id ?? '',
                "name" => $employee->first_name . ' ' . $employee->last_name ?? '',
                "email" => $employee->work_email ?? '',
                "job_title" => $employee->job_title ?? '',
                "city" => $employee->city->name ?? '',
                "status"      => $employee->is_active ? 'Active' : 'Inactive',
                
            ];
        }

        return collect($data);
    }

    public function headings(): array
    {
        return [
            // "Employee ID",
            "Name",
            "Email",
            "Job Title",
            "City",
            "Status",
        ];
    }
}
