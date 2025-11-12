<?php

namespace App\Imports;

use App\Models\Tenant\Employee;
use App\Models\Tenant\Role;
use App\Notifications\SendEmployeeSetPasswordNotification;
use App\Services\MasterEmployeeSyncService;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use App\Models\Tenant\Calendar;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithValidation;
use Maatwebsite\Excel\Concerns\SkipsOnFailure;
use Maatwebsite\Excel\Concerns\SkipsFailures;
use Maatwebsite\Excel\Concerns\Importable;
use Illuminate\Support\Facades\DB;
use App\Models\Tenant\Company;
use Carbon\Carbon;
class EmployeeImport implements ToCollection, WithHeadingRow, WithValidation, SkipsOnFailure
{
    use Importable, SkipsFailures;

    protected $company;

    public function __construct($company)
    {
        $this->company = $company;
    }

    public function collection(Collection $rows)
    {
        foreach ($rows as $row) {
            // Assign General User role by default
            $role = Role::on("tenant")->where('slug', 'general_user')->first();

            $token = Str::random(64);
            $hashedToken = Hash::make($token);
            
            
            // Split name into first and last name
            // $names = explode(' ', $row['name'], 3);
            $first_name = !empty($row['first_name'])?$row['first_name']:null;
            $last_name  = !empty($row['last_name'])?$row['last_name']:null;

            // Generate unique employee_id (e.g., EMP0001)
            $lastEmployee = Employee::orderBy('id', 'desc')->first();
            $nextId = $lastEmployee ? $lastEmployee->id + 1 : 1;
            $role_id = empty($role->id)?null:$role->id;
            if(empty($role->id)){
               $tenantRole = DB::connection('tenant')->table('roles')->where('name', 'General User')->first(); 
               $role_id = empty($tenantRole->id)?null:$tenantRole->id;
            }
            $emp_arr = [
                "employee_id" => 'EMP' . str_pad($nextId, 4, '0', STR_PAD_LEFT),
                'username' => !empty($row['username'])?$row['username']:$row['email'],
                'first_name' => $first_name,
                'last_name' => $last_name,
                'work_email' => $row['email'],
                'mobile_no' => $row['mobile_no'],
                'role_id' => $role_id,
                'password_setup_token' => $token,
                'job_title' => !empty($row['job_title'])?$row['job_title']:null
            ];
            
            $employee = Employee::create($emp_arr);

            $frontendUrl = config('app.frontend_url');
            DB::table('password_reset_tokens')->updateOrInsert(
                ['email' => $row['email']],
                [
                    'token' => $hashedToken,
                    'created_at' => Carbon::now(),
                ]
            );
             $resetUrl = $frontendUrl . '/reset-password?token=' . $token . '&email=' . urlencode($employee->work_email);

            Notification::route(
                'mail', 
                $employee->work_email
            )->notify(new SendEmployeeSetPasswordNotification($resetUrl, $employee->first_name));
            
            

            // Sync with master DB
            app(MasterEmployeeSyncService::class)
                ->syncEmployeeToMaster($employee, 'create');

            // Create Default Calendar for this Employee
            $this->createDefaultCalendar($employee, $this->company->identifier,$this->company->timezone_id);

        }
    }

    public function createDefaultCalendar($employee, $identifier, $timezone_id)
    {
        $timezone = $employee->timezone_id;
        if(!$timezone){
            
            $companyTimezone = getUserOrCompanyTimezone();
            $timezone = $timezone_id;
        }
        $firstName = strtolower(trim($employee->first_name ?? ''));
        $lastName  = strtolower(trim($employee->last_name ?? ''));

        $fullNameSlug = $lastName 
            ? "{$firstName}-{$lastName}" 
            : $firstName;
        
        $calendarData = [
            'name' => trim(ucfirst(strtolower($employee->first_name ?? '')) . ' ' . ucfirst(strtolower($employee->last_name ?? ''))) . ' Default Calendar',
            'description' => "This is {$employee->first_name}" . 
                            (!empty($employee->last_name) ? " {$employee->last_name}" : '') . 
                            " default calendar",
            'team_member_id' => $employee->id,
            'custom_url' => '/' . $identifier . '/widget/booking/' . $fullNameSlug . '-calendar-' . $employee->id,
            'timezone_id' => $timezone,
            'meeting_duration' => '00:30:00',
            'slot_interval' => '00:30:00',
            'is_employee_default_calendar' => true,
            'weekly_availability' => [
                'Mon' => [['start_time' => '10:00', 'end_time' => '20:00']],
                'Tue' => [['start_time' => '10:00', 'end_time' => '20:00']],
                'Wed' => [['start_time' => '10:00', 'end_time' => '20:00']],
                'Thu' => [['start_time' => '10:00', 'end_time' => '20:00']],
                'Fri' => [['start_time' => '10:00', 'end_time' => '20:00']],
            ],
            'type' => 'personal'
        ];
        
        try {
            Calendar::create($calendarData);
        } catch (\Exception $e) {
            \Log::error('Failed to create default calendar in employee bulk import', [
                'employee_id' => $employee->id,
                'error' => $e->getMessage()
            ]);
        }
    }

    public function rules(): array
    {
        return [
            // '*.username' => [
            //     'required',
            //     'string',
            //     Rule::unique('tenant.employees', 'username')->whereNull('deleted_at'),
            // ],
            '*.first_name' => ['required', 'string', 'max:255'],
            '*.email' => [
                'required',
                'email',
                Rule::unique('tenant.employees', 'work_email')->whereNull('deleted_at'),
                function ($attribute, $value, $fail) {
                    $existsInMaster = DB::connection('mysql')
                        ->table('employees')
                        ->where('work_email', $value)
                        ->first();

                    if ($existsInMaster) {
                        // Get the company name from master companies table
                        $company = DB::connection('mysql')
                            ->table('companies')
                            ->where('id', $existsInMaster->company_id)
                            ->first();

                        $companyName = $company->name ?? $company->name ?? 'another company';

                        $fail("This work email is already registered under Company: {$companyName}.");
                    }
                },
            ],
            '*.mobile_no' => [
                'required',
                Rule::unique('tenant.employees', 'mobile_no')->whereNull('deleted_at'),
            ],
        ];
    }
}
