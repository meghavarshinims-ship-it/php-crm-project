<?php

namespace App\Http\Controllers\Api;

use App\Exports\EmployeeExport;
use App\Http\Controllers\Controller;
use App\Http\Requests\ExportEmployeesRequest;
use Maatwebsite\Excel\Facades\Excel;
use App\Models\Tenant\Employee;
use PDF;
use Illuminate\Http\Request;

class EmployeesExportController extends Controller
{
    /**
     * Handle the incoming request.
     */
    public function __invoke(ExportEmployeesRequest $request)
    {
        $fileName = 'employees-' . now()->format('d-m-y-h_i_s');
        $employees = Employee::where('is_active', 1)
                        ->orderBy('first_name', 'asc')
                        ->get();
        $employees->load(['city','state']);
        if ($request->type == "CSV") {
            return Excel::download(new EmployeeExport(
                $employees
            ), "$fileName.csv");
        }

        $employees = $employees->map(function($employee) {

            return [
                "employee_id" => $employee->employee_id ?? '',
                "name" => $employee->first_name . ' ' . $employee->last_name ?? '',
                "email" => $employee->personal_email ?? '',
                "job_title" => $employee->job_title ?? '',
                "city" => $employee->city->name ?? '',
                "status"      => $employee->is_active ? 'Active' : 'Inactive',
            ];
        });

        $pdf = PDF::loadView('export-employees', ['employees' => $employees])
            ->setOptions([
                'isHtml5ParserEnabled' => true,
                'isRemoteEnabled' => true,
                'defaultFont' => 'DejaVu Sans',
            ]);

        return $pdf->download($fileName);
    }
}
