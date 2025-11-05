<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AppointmentRequest;
use App\Http\Resources\AppointmentResource;
use App\Models\Tenant\Appointment;
use Illuminate\Http\Request;
use App\Services\EmailSequenceService;

class AppointmentController extends Controller
{
    protected EmailSequenceService $emailSequenceService;

    public function __construct(EmailSequenceService $emailSequenceService) {        
        $this->emailSequenceService = $emailSequenceService;
    }
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $appointments = Appointment::applyFilters($request->all())
            ->where("contact_id", $request->contact_id)
            ->paginateData($limit);

        $appointments = AppointmentResource::collection($appointments);

        return apiResponse(200, "Appointments retrived successfully", $appointments);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(AppointmentRequest $request)
    {
        $appointment = Appointment::createFromRequest($request);

        $appointment = new AppointmentResource($appointment);
        $this->emailSequenceService->triggerWelcomeEmails('Appointment Created','Appointment',$appointment->id);      

        return apiResponse(200, "Appointment saved successfully", $appointment);
    }

    /**
     * Display the specified resource.
     */
    public function show(Appointment $appointment)
    {
        $appointment = new AppointmentResource($appointment);

        return apiResponse(200, "Appointment retrived successfully", $appointment);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(AppointmentRequest $request, Appointment $appointment)
    {
        $appointment->updateFromRequest($request);

        $appointment = new AppointmentResource($appointment);
        $this->emailSequenceService->triggerWelcomeEmails('Appointment Update','Appointment',$appointment->id);      

        return apiResponse(200, "Appointment updated successfully", $appointment);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Appointment $appointment)
    {
        $appointment->delete();

        return apiResponse(200, "Appointment deleted successfully");
    }
}
