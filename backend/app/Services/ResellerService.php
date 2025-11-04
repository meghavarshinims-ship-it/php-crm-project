<?php

namespace App\Services;

use App\Models\Reseller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Hash;
use Exception;

class ResellerService
{
    /** ✅ Register reseller with complete setup */
    public function registerReseller(Request $request): array
    {
        return DB::transaction(function () use ($request) {
            try {
                // Prepare reseller data
                $data = [
                    'name' => $request->name,
                    'contact_person' => $request->contact_person ?? $request->name,
                    'phone_number' => $request->phone,
                    'email' => $request->email,
                    'password' => Hash::make($request->password),
                ];

                // Handle logo upload
                if ($request->hasFile('reseller_logo')) {
                    $data['reseller_logo'] = $request->file('reseller_logo')->store('resellers/logos', 'public');
                }

                // Generate sequential employee_id like RE001, RE002, etc.
                $lastReseller = Reseller::orderByDesc('id')->first();
                if ($lastReseller && $lastReseller->employee_id) {
                    $number = (int) substr($lastReseller->employee_id, 2);
                    $nextNumber = $number + 1;
                } else {
                    $nextNumber = 1;
                }
                $data['employee_id'] = 'RE' . str_pad($nextNumber, 3, '0', STR_PAD_LEFT);

                // Create reseller
                $reseller = Reseller::create($data);

                // Create user account with company_id and proper role
                $user = User::create([
                    'name' => $data['contact_person'],
                    'email' => $data['email'],
                    'password' => $data['password'],
                    'role' => 'admin', // Use 'admin' role from allowed enum values
                    'company_id' => 1, // Master company ID
                    'is_active' => 1,  // Make sure user is active
                ]);

                // Prepare employee data with reseller_id
                $employeeData = [
                    'company_id' => 1,
                    'tenant_employee_id' => 0,
                    'username' => $data['employee_id'],
                    'first_name' => $data['contact_person'],
                    'work_email' => $data['email'],
                    'mobile_no' => $data['phone_number'],
                    'password' => $data['password'],
                    'is_active' => 1,
                    'created_at' => now(),
                    'updated_at' => now(),
                    'employee_id' => $data['employee_id'],
                    'reseller_id' => $reseller->id, // Add reseller_id to employee
                ];

                // Insert into employees table
                DB::connection('mysql')->table('employees')->insert($employeeData);

                return [
                    'reseller' => $reseller,
                    'user' => $user,
                    'employee' => (object)$employeeData,
                    'message' => 'Reseller registered successfully'
                ];

            } catch (Exception $e) {
                throw new Exception('Reseller registration failed: ' . $e->getMessage());
            }
        });
    }

    /** ✅ Create reseller (admin method) */
    public function createReseller(Request $request): array
    {
        return DB::transaction(function () use ($request) {
            // Prepare reseller data
            $data = [
                'name' => $request->name,
                'contact_person' => $request->contact_person ?? $request->name,
                'phone_number' => $request->phone_number ?? $request->phone,
                'email' => $request->email,
                'password' => Hash::make($request->password),
            ];

            // Handle logo upload
            if ($request->hasFile('reseller_logo')) {
                $data['reseller_logo'] = $request->file('reseller_logo')->store('resellers/logos', 'public');
            }

            // Generate sequential employee_id
            $lastReseller = Reseller::orderByDesc('id')->first();
            if ($lastReseller && $lastReseller->employee_id) {
                $number = (int) substr($lastReseller->employee_id, 2);
                $nextNumber = $number + 1;
            } else {
                $nextNumber = 1;
            }
            $data['employee_id'] = 'RE' . str_pad($nextNumber, 3, '0', STR_PAD_LEFT);

            // Create reseller
            $reseller = Reseller::create($data);

            // Create user account with company_id and proper role
            $user = User::create([
                'name' => $data['contact_person'],
                'email' => $data['email'],
                'password' => $data['password'],
                'role' => 'admin', // Use 'admin' role from allowed enum values
                'company_id' => 1,
                'is_active' => 1,
            ]);

            // Prepare employee data with reseller_id
            $employeeData = [
                'company_id' => 1,
                'tenant_employee_id' => 0,
                'username' => $data['employee_id'],
                'first_name' => $data['contact_person'],
                'work_email' => $data['email'],
                'mobile_no' => $data['phone_number'],
                'password' => $data['password'],
                'is_active' => 1,
                'created_at' => now(),
                'updated_at' => now(),
                'employee_id' => $data['employee_id'],
                'reseller_id' => $reseller->id, // Add reseller_id to employee
            ];

            // Insert into employees table
            DB::connection('mysql')->table('employees')->insert($employeeData);

            return [
                'reseller' => $reseller,
                'user' => $user,
                'employee' => $employeeData,
                'message' => 'Reseller created successfully'
            ];
        });
    }

    /** ✅ List all resellers with company count */
    public function listResellers(Request $request)
    {
        $query = Reseller::withCount('companies');

        // 🔍 Search filter
        if ($search = $request->get('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%$search%")
                  ->orWhere('contact_person', 'like', "%$search%")
                  ->orWhere('phone_number', 'like', "%$search%")
                  ->orWhere('email', 'like', "%$search%");
            });
        }

        $resellers = $query->orderByDesc('created_at')->get();

        return $resellers->map(function ($reseller) {
            return [
                'id' => $reseller->id,
                'name' => $reseller->name,
                'no_of_companies' => $reseller->companies_count ?? 0,
                'email' => $reseller->email,
                'phone_number' => $reseller->phone_number,
                'contact_person' => $reseller->contact_person,
                'reseller_logo' => $reseller->reseller_logo_url,
                'employee_id' => $reseller->employee_id,
                'created_at' => optional($reseller->created_at)->format('Y-m-d'),
            ];
        });
    }

    /** ✅ Show single reseller with companies count */
    public function showReseller($id)
    {
        $reseller = Reseller::withCount('companies')->findOrFail($id);
        return [
            'id' => $reseller->id,
            'name' => $reseller->name,
            'contact_person' => $reseller->contact_person,
            'email' => $reseller->email,
            'phone_number' => $reseller->phone_number,
            'company_count' => $reseller->companies_count ?? 0,
            'reseller_logo' => $reseller->reseller_logo_url,
            'employee_id' => $reseller->employee_id,
        ];
    }

    /** ✅ Update reseller */
    public function updateReseller(Request $request, $id): array
    {
        $reseller = Reseller::findOrFail($id);
        
        $data = [
            'name' => $request->name,
            'contact_person' => $request->contact_person,
            'phone_number' => $request->phone_number ?? $request->phone,
            'email' => $request->email,
        ];

        // Update password if provided
        if ($request->filled('password')) {
            $data['password'] = Hash::make($request->password);
        }

        // Handle logo upload
        if ($request->hasFile('reseller_logo')) {
            // Delete old logo if exists
            if ($reseller->reseller_logo) {
                Storage::disk('public')->delete($reseller->reseller_logo);
            }
            $data['reseller_logo'] = $request->file('reseller_logo')->store('resellers/logos', 'public');
        }

        $reseller->update($data);

        return [
            'reseller' => $reseller,
            'message' => 'Reseller updated successfully'
        ];
    }

    /** ✅ Delete reseller */
    public function deleteReseller($id)
    {
        $reseller = Reseller::findOrFail($id);

        // 🗑️ Delete logo if exists
        if ($reseller->reseller_logo && Storage::disk('public')->exists($reseller->reseller_logo)) {
            Storage::disk('public')->delete($reseller->reseller_logo);
        }

        $reseller->delete();
    }

    /** ✅ Dropdown/form data */
    public function getFormData()
    {
        $resellers = Reseller::withCount('companies')
            ->orderBy('name', 'asc')
            ->get(['id', 'name', 'email', 'employee_id']);

        $resellerCounts = $resellers->mapWithKeys(function ($reseller) {
            return [$reseller->id => $reseller->companies_count ?? 0];
        });

        return [
            'resellers' => $resellers,
            'reseller_counts' => $resellerCounts,
            'status_options' => ['active', 'inactive'],
        ];
    }
}