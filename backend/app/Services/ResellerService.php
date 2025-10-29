<?php

namespace App\Services;

use App\Models\Reseller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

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
            'Reseller Name' => $reseller->name,
            'No of Companies' => $reseller->companies_count ?? 0,
            'Email' => $reseller->email,
            'Mobile Number' => $reseller->phone_number,
            'status' => $reseller->status ?? 'active',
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
            'status' => $reseller->status ?? 'active',
            'company_count' => $reseller->companies_count ?? 0,
            'reseller_logo' => $reseller->reseller_logo_url,
        ];
    }

    /** ✅ Create reseller */
    public function createReseller($request)
    {
        $data = $request->validated();

        // 🖼️ Store logo if uploaded
        if ($request->hasFile('reseller_logo')) {
            $data['reseller_logo'] = $request->file('reseller_logo')->store('resellers', 'public');
        }

        return Reseller::create($data);
    }

    /** ✅ Update reseller */
    public function updateReseller($request, $id)
    {
        $reseller = Reseller::findOrFail($id);
        $data = $request->validated();

        // 🖼️ Handle logo update
        if ($request->hasFile('reseller_logo')) {
            if ($reseller->reseller_logo && Storage::disk('public')->exists($reseller->reseller_logo)) {
                Storage::disk('public')->delete($reseller->reseller_logo);
            }
            $data['reseller_logo'] = $request->file('reseller_logo')->store('resellers', 'public');
        }

        $reseller->update($data);

        return $reseller;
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
