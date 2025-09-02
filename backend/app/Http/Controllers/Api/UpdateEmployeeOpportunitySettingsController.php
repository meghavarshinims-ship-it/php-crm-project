<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateEmployeeOpportunitySettingsRequest;
use Illuminate\Http\Request;

class UpdateEmployeeOpportunitySettingsController extends Controller
{
    /**
     * Handle the incoming request.
     */
    public function __invoke(UpdateEmployeeOpportunitySettingsRequest $request)
    {
        $employee = $request->user();

        $employee->update([
            "opportunity_listing_settings" => ['listing' => $request->listing],
        ]);

        return apiResponse(200, "Employee settings updated successfully", $employee);
    }
}
