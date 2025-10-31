<?php

namespace App\Services;

use App\Models\Reseller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Hash;

class ResellerService
{
    /** ✅ List all resellers with company count */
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

    // 🧾 Format data for API list with new key names
    return $resellers->map(function ($reseller) {
        return [
            'id' => $reseller->id,
            'name' => $reseller->name,
            'no_of_companies' => $reseller->companies_count ?? 0,
            'email' => $reseller->email,
            'phone_number' => $reseller->phone_number,
            'contact_person' => $reseller->contact_person,
            'reseller_logo' => $reseller->reseller_logo_url,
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
        ];
    }

public function createReseller(Request $request): array
{
    return DB::transaction(function () use ($request) {

        // Prepare reseller data
        $data = $request->only([
            'name',
            'contact_person',
            'phone_number',
            'email',
        ]);

        $data['password'] = Hash::make($request->password);

        // Handle logo upload
        if ($request->hasFile('reseller_logo')) {
            $data['reseller_logo'] = $request->file('reseller_logo')->store('resellers/logos', 'public');
        }

        // Generate sequential employee_id like RE001, RE002, etc.
        $lastReseller = \App\Models\Reseller::orderByDesc('id')->first();
        if ($lastReseller && $lastReseller->employee_id) {
            $number = (int) substr($lastReseller->employee_id, 2); // Remove 'RE'
            $nextNumber = $number + 1;
        } else {
            $nextNumber = 1;
        }
        $data['employee_id'] = 'RE' . str_pad($nextNumber, 3, '0', STR_PAD_LEFT);

        // Create reseller in master DB
        $reseller = \App\Models\Reseller::create($data);

        // Prepare employee data
        $employeeData = [
            'company_id' => 1, // avoid foreign key error
            'tenant_employee_id' => 0,
            'username' => $data['name'],
            'first_name' => $data['name'],
            'work_email' => $data['email'],
            'mobile_no' => $data['phone_number'],
            'password' => $data['password'],
            'is_active' => 1,
            'created_at' => now(),
            'updated_at' => now(),
            'employee_id' => $data['employee_id'],
        ];

        // Insert into employees table
        DB::connection('mysql')->table('employees')->insert($employeeData);

        return [
            'success' => true,
            'message' => 'Reseller and Employee created successfully',
            'reseller' => $reseller,
        ];
    });
}



    /** ✅ Update reseller */
     public function updateReseller(Request $request, $id): array
    {
        $reseller = Reseller::findOrFail($id);
        
        $data = $request->only([
            'name', 
            'contact_person', 
            'phone_number', 
            'email', 
                ]);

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

    /** ✅ Dropdown/form data (for create/edit forms) */
    public function getFormData()
    {
        // Get all resellers with company counts
        $resellers = Reseller::withCount('companies')
            ->orderBy('name', 'asc')
            ->get(['id', 'name', 'email']);

        $resellerCounts = $resellers->mapWithKeys(function ($reseller) {
            return [$reseller->id => $reseller->companies_count ?? 0];
        });

        return [
            'resellers' => $resellers,
            'reseller_counts' => $resellerCounts,
            'status_options' => ['active', 'inactive'],
        ];
    }

    /** ✅ Get data for edit form */
    public function getEditData($id)
    {
        $reseller = Reseller::withCount('companies')->findOrFail($id);
        $formData = $this->getFormData();
        return array_merge(['reseller' => $reseller], $formData);
    }
}
