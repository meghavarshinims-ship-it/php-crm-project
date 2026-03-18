<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\EmployeeRequest;
use App\Services\EmployeeService;
use App\Services\MasterEmployeeSyncService;
use Illuminate\Http\Request;
use App\Models\Tenant\Calendar;
use App\Models\Tenant\Employee;
use App\Helpers\ApiResponse;
use App\Constants\ApiResponseMessage;
use Illuminate\Support\Facades\Log;
use Laravel\Sanctum\PersonalAccessToken;
use App\Models\Tenant\Filesentry;
use App\Helpers\DynamicTranslator;
use DB;

class EmployeeController extends Controller
{
    protected EmployeeService $employeeService;
    protected MasterEmployeeSyncService $masterSyncService;

    public function __construct(
        EmployeeService $employeeService,
        MasterEmployeeSyncService $masterSyncService
    ) {
        $this->employeeService = $employeeService;
        $this->masterSyncService = $masterSyncService;
    }

    public function index(Request $request)
    {
        
        return ApiResponse::send(function () use ($request) {
            return $this->employeeService->listEmployees($request);
        });
    }

    public function employeeList(Request $request)
    {
        try {
            $limit = $request->has('limit') ? $request->limit : config('crm.limit');
            $lang  = $request->get('lang', 'en');
            $translate = true;
            if($lang == 'en'){
                $translate = false;
            }

            $user = auth()->user();

            // Base query (ONLY required columns)
            $query = Employee::query()
                ->select([
                    'id',
                    'first_name',
                    'profile_picture',
                    'last_name',
                    'work_email',
                    'job_title',
                    'city_id',
                    'is_active',
                ])
                ->with([
                    'city:id,name',
                ]);

            /**
             * Role-based access (same behavior)
             */
            if (!in_array($user->role->slug, ['administrator', 'super_admin'])) {
                $query->where('id', $user->id);
            }

            /**
             * Search filter
             */
            if ($search = $request->get('q')) {
                $query->where(function ($q) use ($search) {
                    $q->where('first_name', 'LIKE', "%{$search}%")
                    ->orWhere('last_name', 'LIKE', "%{$search}%")
                    ->orWhere('work_email', 'LIKE', "%{$search}%")
                    ->orWhereRaw("CONCAT(first_name, ' ', last_name) LIKE ?", ["%{$search}%"]);
                });
            }

            /**
             * Filter by role name
             */
            if ($roleName = $request->get('role_name')) {
                $query->whereHas('role', function ($q) use ($roleName) {
                    $q->where('name', 'LIKE', "%{$roleName}%");
                });
            }

            /**
             * Filter by active status
             */
            if (!is_null($request->get('is_active'))) {
                $query->where('is_active', $request->get('is_active'));
            }

            /**
             * Fetch data
             */
            $employees = $limit === 'all'
                ? $query->orderByDesc('id')->get()
                : $query->orderByDesc('id')->paginate($limit);

            /**
             * Transform response (INLINE, FAST)
             */
            $transform = function ($item) use ($translate, $lang) {
                return [
                    'id' => $item->id,
                    'first_name' => $translate
                        ? DynamicTranslator::auto_translate($item->first_name, $lang)
                        : $item->first_name,
                    'last_name' => $translate
                        ? DynamicTranslator::auto_translate($item->last_name, $lang)
                        : $item->last_name,
                    'job_title' => $item->job_title
                        ? ($translate
                            ? DynamicTranslator::auto_translate($item->job_title, $lang)
                            : $item->job_title)
                        : null,
                    "work_email" => $item->work_email ?? null,
                    "city_id" => $item->city_id ?? null,
                    'city' => $item->city ? [
                        'name' => $translate
                            ? DynamicTranslator::auto_translate($item->city->name, $lang)
                            : $item->city->name,
                    ] : null,
                    'is_active' => (bool) $item->is_active,
                    "profile_picture" => $item->profile_picture ?? null,
                ];
            };

            if ($employees instanceof \Illuminate\Pagination\AbstractPaginator) {
                $employees->setCollection(
                    $employees->getCollection()->map($transform)
                );
            } else {
                $employees = $employees->map($transform);
            }

            return apiResponse(
                200,
                'Employees retrieved successfully',
                $employees
            );

        } catch (\Throwable $e) {
            \Log::error('Failed fetching employee lite list', [
                'error' => $e->getMessage(),
                'user_id' => auth()->id(),
            ]);

            return apiResponse(500, 'Failed to fetch employees');
        }
    }

    public function employeeDropdown(Request $request)
    {
        try {
            $lang = $request->get('lang', 'en');
            $translate = $lang !== 'en';
            $limit = $request->get('limit', config('crm.limit', 15));

            $user = auth()->user();

            $query = Employee::query()
                ->select([
                    'id',
                    'first_name',
                    'last_name',
                ])
                ->withCount('appointments');

            /**
             * Role-based access (same logic)
             */
            if (!in_array($user->role->slug, ['administrator', 'super_admin'])) {
                $query->where('id', $user->id);
            }

            /**
             * Search filter
             */
            if ($search = $request->get('q')) {
                $query->where(function ($q) use ($search) {
                    $q->where('first_name', 'LIKE', "%{$search}%")
                    ->orWhere('last_name', 'LIKE', "%{$search}%")
                    ->orWhereRaw(
                        "CONCAT(first_name, ' ', last_name) LIKE ?",
                        ["%{$search}%"]
                    );
                });
            }
            /**
             * Filter by active status
             */
            if (!is_null($request->get('is_active'))) {
                $query->where('is_active', $request->get('is_active'));
            }


            /**
             * Fetch with pagination
             */
            $employees = $limit === 'all' 
                ? $query->orderBy('first_name')->get()
                : $query->orderBy('first_name')->paginate($limit);

            /**
             * Transform (FAST)
             */
            $transform = function ($e) use ($translate, $lang) {
                $fullName = trim($e->first_name . ' ' . $e->last_name);

                return [
                    'id' => $e->id,
                    'name' => $translate
                        ? DynamicTranslator::auto_translate($fullName, $lang)
                        : $fullName,
                    'calendar_appointments_count' => $e->appointments_count ?? 0,
                ];
            };

            // Apply transformation
            if ($employees instanceof \Illuminate\Pagination\AbstractPaginator) {
                $employees->setCollection(
                    $employees->getCollection()->map($transform)
                );
            } else {
                $employees = $employees->map($transform);
            }

            return apiResponse(
                200,
                'Employees retrieved successfully',
                $employees
            );

        } catch (\Throwable $e) {
            \Log::error('Employee dropdown failed', [
                'error' => $e->getMessage(),
                'user_id' => auth()->id(),
            ]);

            return apiResponse(500, 'Failed to fetch employees');
        }
    }

    public function listSalesAgents(Request $request)
    {
        return ApiResponse::send(function () use ($request) {
            return $this->employeeService->listSalesAgents($request);
        });
    }

    public function listSupervisors(Request $request)
    {
        return ApiResponse::send(function () use ($request) {
            return $this->employeeService->listSupervisors($request);
        });
    }

    public function store(EmployeeRequest $request)
    {
        $identifier = $request->attributes->get('requestIdentifier');

        return ApiResponse::send(function () use ($request, $identifier) {
        
            // Create employee in tenant database
            $employee = $this->employeeService->createEmployee($request);
             
            // Create Default Calendar for this Employee
            $this->createDefaultCalendar($employee,$identifier);
            // Sync to master database
            try {
                $this->masterSyncService->syncEmployeeToMaster($employee, 'create');
            } catch (\Exception $e) {
                Log::error('Failed to sync employee to master database on create', [
                    'employee_id' => $employee->id,
                    'error' => $e->getMessage()
                ]);
                // Don't fail the request, just log the error
            }
            

           $envValue = config('app.env', 'production');
        
        // Log employee created data
        Log::info('Employee created (before Filesentry register)', [
            'employee_id' => $employee->id,
            'username'    => $request->username,
            'email'       => $request->work_email,
            'env'         => $envValue,
        ]);
        
        if ($envValue === 'production') {
        
            Log::info('Calling Filesentry::register()', [
                'username'     => $request->username,
                'work_email'   => $request->work_email,
                'tenant'       => $identifier,
                'employee_id'  => $employee->id,
            ]);
        
            try {
                $result = Filesentry::register(
                    $request->username,
                    $request->work_email,
                    $request->password,
                    $identifier.'_'. $employee->id,
                    $employee->id
                );
        
                Log::info('Filesentry register success', [
                    'response' => $result
                ]);
        
            } catch (\Exception $e) {
                Log::error('Filesentry register failed', [
                    'employee_id' => $employee->id,
                    'error'       => $e->getMessage(),
                    'trace'       => $e->getTraceAsString(),
                ]);
            }
        }
                
    
            return $employee;
        }, ApiResponseMessage::EMPLOYEE_CREATED, 201);
    }

    public function createDefaultCalendar($employee,$identifier)
    {
        $firstName = strtolower(trim($employee->first_name ?? ''));
        $lastName  = strtolower(trim($employee->last_name ?? ''));

        $fullNameSlug = $lastName 
            ? "{$firstName}-{$lastName}" 
            : $firstName;
        $customUrl = generateUniqueCalendarUrl($identifier, $fullNameSlug);
        $calendarData = [
            'name' => trim(ucfirst(strtolower($employee->first_name ?? '')) . ' ' . ucfirst(strtolower($employee->last_name ?? ''))),
            'description' => "This is {$employee->first_name} {$employee->last_name} default calendar",
            'team_member_id' => $employee->id,
            'custom_url' => $customUrl,
            'timezone_id' => $employee->timezone_id ?? 5,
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

        \Log::info('Calendar Data', $calendarData);

        try {
            Calendar::create($calendarData);
        } catch (\Exception $e) {
            \Log::error('Failed to create default calendar', [
                'employee_id' => $employee->id,
                'error' => $e->getMessage()
            ]);
        }
    }

    public function getEmployeeDefaultCalendar($employeeId)
    {
        try {
            // Fetch the employee
            $employee = Employee::findOrFail($employeeId);

            // Get the default calendar for this employee
            $calendar = Calendar::select('id', 'name')
                ->where('team_member_id', $employee->id)
                ->where('is_employee_default_calendar', true)
                ->first();

            if (!$calendar) {
                return apiResponse(404, "Default calendar not found for this employee");
            }

            return apiResponse(200, "Employee default calendar fetched successfully", $calendar);

        } catch (\Exception $e) {
            \Log::error('Failed to fetch employee default calendar', [
                'employee_id' => $employeeId,
                'error' => $e->getMessage()
            ]);

            return apiResponse(500, "Something went wrong while fetching default calendar");
        }
    }

    public function show(Request $request, $id)
    {
        return ApiResponse::send(function () use ($id) {
            return $this->employeeService->show($id);
        });
    }

    public function update(EmployeeRequest $request, $id)
    {
        return ApiResponse::send(function () use ($request, $id) {
            // Update employee in tenant database
            $employee = $this->employeeService->updateEmployee($request, $id);
            
            // Sync to master database
            try {
                $this->masterSyncService->syncEmployeeToMaster($employee, 'update');
            } catch (\Exception $e) {
                Log::error('Failed to sync employee to master database on update', [
                    'employee_id' => $employee->id,
                    'error' => $e->getMessage()
                ]);
                // Don't fail the request, just log the error
            }
            
            return $employee;
        }, ApiResponseMessage::EMPLOYEE_UPDATED);
    }

    public function destroy($id)
    {
        return ApiResponse::send(function () use ($id) {
            // Get employee before deletion for master sync
            $employee = $this->employeeService->show($id);
            
            // Delete from tenant database
            $this->employeeService->deleteEmployee($id);
            
            // Sync deletion to master database
            try {
                $this->masterSyncService->syncEmployeeToMaster($employee, 'delete');
                
            } catch (\Exception $e) {
                Log::error('Failed to sync employee deletion to master database', [
                    'employee_id' => $employee->id,
                    'error' => $e->getMessage()
                ]);
                // Don't fail the request, just log the error
            }
            
            return null;
        }, ApiResponseMessage::EMPLOYEE_DELETED);
    }

    public function terminate($id)
    {
        return ApiResponse::send(function () use ($id) {
            // Terminate/reactivate employee in tenant database
            $employee = $this->employeeService->terminateEmployee($id);
            
            // Sync to master database
            try {
                $this->masterSyncService->syncEmployeeToMaster($employee, 'update');
                
            } catch (\Exception $e) {
                Log::error('Failed to sync employee termination/reactivation to master database', [
                    'employee_id' => $employee->id,
                    'error' => $e->getMessage()
                ]);
                // Don't fail the request, just log the error
            }

            // If employee was terminated (deactivated), revoke their tokens so they are logged out
            if (isset($employee->is_active) && !$employee->is_active) {
                try {
                    // Delete tokens from tenant DB (preferred — tokens were created on tenant)
                    if (method_exists($employee, 'tokens')) {
                        $employee->tokens()->delete();
                    }

                    // Also attempt to remove any tokens stored by PersonalAccessToken model (guard fallback)
                    PersonalAccessToken::where('tokenable_type', get_class($employee))
                        ->where('tokenable_id', $employee->id)
                        ->delete();

                    Log::info('Revoked tokens for terminated employee', ['employee_id' => $employee->id]);
                } catch (\Exception $e) {
                    Log::error('Failed to revoke tokens for terminated employee', [
                        'employee_id' => $employee->id,
                        'error' => $e->getMessage()
                    ]);
                }
            }
            
            $message = $employee->is_active
                ? ApiResponseMessage::EMPLOYEE_REACTIVATED
                : ApiResponseMessage::EMPLOYEE_TERMINATED;
                
            return [
                'message' => $message,
                'employee' => $employee
            ];
        });
    }

    public function listEmployeesWithPipeline(Request $request){
        return ApiResponse::send(function () use ($request) {
            return $this->employeeService->listEmployeesWithPipeline($request);
        });
    }

    public function saveLanguage(Request $request){
        $language = isset($request->params)?json_decode($request->params)->language:'en';
        $user_id = auth()->user()->id;
        Employee::where('id',$user_id)->update(['preferred_language'=>$language]);
    }
}