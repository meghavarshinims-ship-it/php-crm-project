<?php
 
namespace App\Services;
 
use App\Http\Resources\EmployeeResource;
use App\Jobs\SendEmployeeRegistrationJob;
use App\Models\Tenant\Employee;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use App\Constants\Pagination;
use App\Constants\Role;
use App\Models\Tenant\Language;
use App\Models\Tenant\Calendar;
use App\Models\Tenant\Pipline;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
 
class EmployeeService
{
    /**
     * Get a paginated list of employees with relations.
     */
    public function listEmployees(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        $lang = $request->get('lang', 'en');

        $request->merge([
                'translation' => true,
                'lang' => $lang,
            ]);
        $user = auth()->user();

        $query = Employee::with(["calendar","language",'role','country','city','state','appointments']);

        /*if (!in_array($user->role->slug, ['administrator', 'super_admin'])) {
            $employee = Employee::find($user->id);
            if($employee){
                $query->where('id', $employee->id);
            }
        }*/
    
        // Search by name or email
        if ($search = $request->get('q')) {
            $query->where(function ($q) use ($search) {
                $q->where('first_name', 'LIKE', "%{$search}%")
                ->orWhere('last_name', 'LIKE', "%{$search}%")
                ->orWhere('personal_email', 'LIKE', "%{$search}%")
                ->orWhere('work_email', 'LIKE', "%{$search}%")
                ->orWhereRaw("CONCAT(first_name, ' ', last_name) LIKE ?", ["%{$search}%"]);
            });
        }

        // ✅ Filter by role_name
        if ($roleName = $request->get('role_name')) {
            $query->whereHas('role', function ($roleQuery) use ($roleName) {
                $roleQuery->where('name', 'LIKE', "%{$roleName}%");
            });
        }

        // Filter by is_active
        if (!is_null($request->get('is_active'))) {
            $query->where('is_active', $request->get('is_active'));
        }

        // ✅ Add sort_by parameter for first_name
        if ($sortBy = $request->get('sort_by')) {
            if ($sortBy === 'asc' || $sortBy === 'desc') {
                $query->orderBy('first_name', $sortBy);
            }
        } else {
            // Default sorting if no sort_by parameter
            $query->orderBy('id', 'desc');
        }

        if($limit == 'all'){
            $employees = $query->get();
            return EmployeeResource::collection($employees);
        }
        
        $employees = $query->paginate($limit);
        return EmployeeResource::collection($employees);
    }


    public function listDropDownData(Request $request)
    {
        $user = auth()->user();

        $limit     = min((int) $request->input('limit', 20), 100);
        $search    = $request->get('q');
        $roleName  = $request->get('role_name');
        $isActive  = $request->get('is_active');
        $lang      = $request->get('lang', 'en');
        $translate = (bool) $request->get('translation', false);

        $query = \DB::table('employees')
            ->selectRaw("
                employees.id,
                TRIM(CONCAT(employees.first_name,' ',employees.last_name)) AS name
            ");

        // 🔐 Role-based access
        if (!in_array($user->role->slug, ['administrator', 'super_admin'])) {
            $query->where('employees.id', $user->id);
        }

        // 🔍 Search (prefix search = index friendly)
        if ($search) {
            $query->whereRaw(
                "CONCAT(employees.first_name,' ',employees.last_name) LIKE ?",
                ["{$search}%"]
            );
        }

        // 👤 Role filter (ONLY when provided)
        if ($roleName) {
            $query->whereExists(function ($q) use ($roleName) {
                $q->select(\DB::raw(1))
                ->from('roles')
                ->whereColumn('roles.id', 'employees.role_id')
                ->where('roles.name', 'LIKE', "{$roleName}%");
            });
        }

        // ✅ Active filter
        if (!is_null($isActive)) {
            $query->where('employees.is_active', (bool) $isActive);
        }

        // 🔤 Order + Limit
        $employees = $query
            ->orderBy('employees.first_name')
            ->orderBy('employees.last_name')
            ->limit($limit)
            ->get();

        // 🌍 Translate ONLY if required
        if ($translate && $lang !== 'en') {
            foreach ($employees as $emp) {
                $emp->name = \App\Helpers\DynamicTranslator::auto_translate(
                    $emp->name,
                    $lang
                );
            }
        }

        return apiResponse(200, "Employees retrived successfully", $employees);

        
    }
 
    public function listEmployeesWithPipeline(Request $request)
    {
        try {
            $limit = $request->has('limit') ? $request->limit : config('crm.limit');
            $user = auth()->user();
            $pipeline_id = $request->pipeline_id;
            $pipeline_user = Pipline::where('id',$pipeline_id)->select('created_by')->first();
            $pipeline_user_id = !empty($pipeline_user) ? $pipeline_user->created_by : 0;
           
            $query = Employee::with(['pipelineShare' => function ($q) use ($pipeline_id) {
                $q->where('pipeline_id', $pipeline_id)
                  ->where('record_status',1)
                  ->select('id','pipeline_id','user_id','permission','added_by');
            }]);
           
            // Search by name or email
            if ($search = $request->get('q')) {
                $query->where(function ($q) use ($search) {
                    $q->where('first_name', 'LIKE', "%{$search}%")
                    ->orWhere('last_name', 'LIKE', "%{$search}%")
                    ->orWhere('personal_email', 'LIKE', "%{$search}%")
                    ->orWhere('work_email', 'LIKE', "%{$search}%")
                    ->orWhereRaw("CONCAT(first_name, ' ', last_name) LIKE ?", ["%{$search}%"]);
                });
            }
 
            // ✅ Filter by role_name
            if ($roleName = $request->get('role_name')) {
                $query->whereHas('role', function ($roleQuery) use ($roleName) {
                    $roleQuery->where('name', 'LIKE', "%{$roleName}%");
                });
            }
           
            // Filter by is_active
            if (!is_null($request->get('is_active'))) {
                $query->where('is_active', $request->get('is_active'));
            }

            if($limit == 'all'){
                $employees = $query->orderBy('id', 'desc')->get();
                return EmployeeResource::collection($employees);
            }
           
            $user_list = array_filter([$pipeline_user_id, $user->id]);
            $employees = $query->whereNotIn('id', $user_list)->orderBy('id', 'desc')->paginate($limit);
            return EmployeeResource::collection($employees);
           
        } catch(\Exception $e) {
            // Consider logging instead of dd() in production
            throw $e;
        }
    }
 
    public function listSalesAgents(Request $request)
    {
        $query = Employee::with(["calendar","language","role","country","city","state"])
            ->where('is_sales_agent', 1);
 
        // 🔍 Search by employee name
        if ($search = $request->get('q')) {
            $query->where(function ($q) use ($search) {
                $q->where('first_name', 'LIKE', "%{$search}%")
                    ->orWhere('last_name', 'LIKE', "%{$search}%")
                    ->orWhereRaw("CONCAT(first_name, ' ', last_name) LIKE ?", ["%{$search}%"]);
            });
 
            // ✅ Limit results to 10 when searching
            $employees = $query->orderBy('id', 'desc')->take(10)->get();
            return EmployeeResource::collection($employees);
        }
 
        // Default paginated response
        $employees = $query->orderBy('id', 'desc')
            ->paginate($request->get('per_page', Pagination::PER_PAGE));
       
        return EmployeeResource::collection($employees);
    }
 
    public function listSupervisors(Request $request)
    {
        $query = Employee::with(["calendar","language","role","country","city","state"])
           ->where('is_supervisor', 1);
 
        // 🔍 Search by employee name
        if ($search = $request->get('q')) {
            $query->where(function ($q) use ($search) {
                $q->where('first_name', 'LIKE', "%{$search}%")
                    ->orWhere('last_name', 'LIKE', "%{$search}%")
                    ->orWhereRaw("CONCAT(first_name, ' ', last_name) LIKE ?", ["%{$search}%"]);
            });
 
            // ✅ Limit results to 10 when searching
            $employees = $query->orderBy('id', 'desc')->take(10)->get();
            return EmployeeResource::collection($employees);
        }
 
        // Default paginated response
        $employees = $query->orderBy('id', 'desc')
            ->paginate($request->get('per_page', Pagination::PER_PAGE));
       
        return EmployeeResource::collection($employees);
    }

    public function show($id)
    {
        $employee = Employee::select([
                'id',
                'username',
                'profile_picture',
                'first_name',
                'last_name',
                'work_email',
                'personal_email',
                'mobile_no',
                'work_phone_no',
                'address',
                'job_title',
                'role_id',
                'country_id',
                'state_id',
                'city_id',
                'is_sales_agent',
                'timezone_id',
                'phone_no',
                'opportunity_listing_settings',
            ])
            ->with([
                'role:id,name',
                'country:id,name',
                'state:id,name',
                'city:id,name',
                'media:id,model_id,collection_name,file_name'
            ])
            ->findOrFail($id);

        // IMPORTANT: return model directly (do not wrap)
        return $employee;
    }

    /**
     * Create a new employee with related data and business logic.
     */
public function createEmployee(Request $request)
{
    return DB::transaction(function () use ($request) {
        $tenantIdentifier = getCurrentTenant();
        $data = $request->all();
        $data["first_name"] = ucfirst(strtolower($request->first_name));

        // Handle profile picture upload
        if (isset($data['profile_picture']) && $data['profile_picture'] instanceof UploadedFile) {
            $data['profile_picture'] = $data['profile_picture']->store("{$tenantIdentifier}/employee_profiles", 'public');
        }

        // Hash password
        $originalPassword = $data['password'];
        $data['password'] = Hash::make($data['password']);

        // Generate unique employee_id
        $lastEmployee = Employee::orderBy('id', 'desc')->first();
        $nextId = $lastEmployee ? $lastEmployee->id + 1 : 1;
        $data['employee_id'] = 'EMP' . str_pad($nextId, 4, '0', STR_PAD_LEFT);

        $data['role_id'] = !empty($data['role_id']) ? $data['role_id'] : null;
        $data['timezone_id'] = !empty($data['timezone_id']) ? $data['timezone_id'] : null;
        $data['job_title'] = !empty($data['job_title']) ? $data['job_title'] : '';
        
        $language = Language::first();
        $data["language_id"] = $language ? $language->id : null;
        
        $employee = Employee::create($data);

        $authUser = $request->user();
        
        // Get company information
        $company = null;
        
        // First, try to get the company from the master employee record
        $masterEmployee = \App\Models\MasterEmployee::where('work_email', $employee->work_email)
            ->orWhere('username', $employee->username)
            ->first();
            
        if ($masterEmployee && $masterEmployee->company_id) {
            // Get company from master database
            $company = \App\Models\Company::on('mysql')->find($masterEmployee->company_id);
        }
        
        // If not found in master, fallback to existing logic
        if (!$company) {
            if (method_exists($authUser, 'company') && $authUser->company) {
                $company = $authUser->company;
            } elseif (class_exists('\App\Models\Company')) {
                $company = \App\Models\Company::first();
            }
        }
        
        // Create fallback company object
        if (!$company) {
            $company = new \stdClass();
            $company->id = 1;
            $company->name = config('app.name', 'Our Company');
            $company->identifierUrl = url('/');
        }

        // Generate password reset token and URL
        $resetUrl = null;
        if (!empty($employee->work_email)) {
            // Generate plain token
            $token = Str::random(64);
            
            // Store hashed token in password_resets table using Laravel's Password facade
            DB::table('password_reset_tokens')->updateOrInsert(
                ['email' => $employee->work_email],
                [
                    'email' => $employee->work_email,
                    'token' => Hash::make($token),
                    'created_at' => now()
                ]
            );
            
            // Use plain token in URL (NOT hashed)
            $frontendUrl = env('FRONTEND_URL');
            $resetUrl = $frontendUrl . '/reset-password?token=' . $token . '&email=' . urlencode($employee->work_email);
        }

        // Prepare objects for email
        $employeeObj = new \stdClass();
        $employeeObj->id = $employee->id;
        $employeeObj->name = $employee->first_name . ' ' . ($employee->last_name ?? '');
        $employeeObj->username = $employee->username;
        $employeeObj->email = $employee->work_email;
        
        $companyObj = new \stdClass();
        $companyObj->id = $company->id ?? 1;
        $companyObj->name = $company->name ?? config('app.name', 'Our Company');
        $companyObj->companyUrl = $company->identifierUrl ?? url('/');

        if (!empty($employeeObj->email)) {
            // Send email directly
            Mail::to($employeeObj->email)->send(
                new \App\Mail\EmployeeRegistrationMail($companyObj, $employeeObj, $originalPassword, $resetUrl)
            );

            // Dispatch job asynchronously
            SendEmployeeRegistrationJob::dispatch($companyObj, $employee, $originalPassword);
        }

        return $employee->load(["calendar","language",'role','country','city','state']);
    });
}

    /**
     * Update an existing employee and its relations.
     */
    public function updateEmployee(Request $request, $id)
    {
        return DB::transaction(function () use ($request, $id) {
            $employee = Employee::findOrFail($id);
            $data = $request->all();
            $data["first_name"] = ucfirst(strtolower($request->first_name));
            $data["phone_no"] = !empty($request->phone_no)?$request->phone_no:null;
            // Handle profile picture upload
            if (isset($data['profile_picture']) && $data['profile_picture'] instanceof UploadedFile) {
                $data['profile_picture'] = $data['profile_picture']->store('employee_profiles', 'public');
            }

            // Hash password if provided
            if (!empty($data['password'])) {
                $data['password'] = Hash::make($data['password']);
            } else {
                unset($data['password']);
            }


            // $data['role_id'] = !empty($data['role_id']) ? $data['role_id'] : null;
            // $data['timezone_id'] = !empty($data['timezone_id']) ? $data['timezone_id'] : null;
            // $data['job_title'] = !empty($data['job_title']) ? $data['job_title'] : '';
            $employee->update($data);



            return $employee->load(["calendar","language",'role','country','city','state']);
        });
    }

    /**
     * Delete an employee.
     */
    public function deleteEmployee($id)
    {
        $employee = Employee::findOrFail($id);
        $employee->delete();
    }
    public function terminateEmployee($id)
    {
        $employee = Employee::findOrFail($id);
        $employee->is_active = !$employee->is_active;
        $employee->save();
        if($employee->is_active){
            Calendar::where('team_member_id', $id)->update(['status' => 'active']);
        } else {
            Calendar::where('team_member_id', $id)->update(['status' => 'inactive']);
        }   
        return $employee;
    }

    /**
     * Search employees by name or email.
    */
    // public function searchEmployees(Request $request)
    // {
    //     $query = $request->get('q', '');

    //     return Employee::with(['role', 'city', 'state', 'country'])
    //         ->where(function ($q) use ($query) {
    //             $q->where('first_name', 'LIKE', "%{$query}%")
    //             ->orWhere('last_name', 'LIKE', "%{$query}%")
    //             ->orWhere('personal_email', 'LIKE', "%{$query}%")
    //             ->orWhereRaw("CONCAT(first_name, ' ', last_name) LIKE ?", ["%{$query}%"]);
    //         })
    //         ->orderBy('first_name', 'asc')->paginate($request->get('per_page', Pagination::PER_PAGE));
    // }

}
