<?php

namespace App\Services;

use App\Models\Tenant\PhoneNo;
use Illuminate\Http\Request;
use Twilio\Rest\Client; // Make sure you have this imported
use Illuminate\Support\Facades\Log;

class PhoneNoService
{
    public function listPhoneNos(Request $request, $twilio_acc_details)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit', 10);
        $search = isset($request->term)?$request->term:'';
        // ✅ Fetch all phone numbers from Twilio
        $twilioAcc = (object) [
            'TWILIO_SID'   => $twilio_acc_details->TWILIO_SID,
            'TWILIO_TOKEN' => $twilio_acc_details->TWILIO_TOKEN,
        ];

        try {
            $twilio = new Client($twilioAcc->TWILIO_SID, $twilioAcc->TWILIO_TOKEN);
            $twilioNumbers = $twilio->incomingPhoneNumbers->read([], 1000);
            
            // Extract all Twilio phone numbers into a simple array
            $twilioPhoneNumbers = collect($twilioNumbers)
                ->pluck('phoneNumber')
                ->map(fn($num) => preg_replace('/\s+/', '', $num)) // remove spaces
                ->toArray();
         } catch (\Exception $e) {
            Log::error('Error fetching Twilio numbers: ' . $e->getMessage());
            $twilioPhoneNumbers = []; // fallback to empty
        }
        // ✅ Now fetch only numbers in our DB that also exist in Twilio
        $query = PhoneNo::select('friendly_name', 'sms', 'mms', 'voice', 'phone_no', 'country_code')
            ->where('record_status', 1)
            ->whereIn('phone_no', $twilioPhoneNumbers)
            ->when(!empty($search), function ($q) use ($search) {
                $q->where(function ($subQuery) use ($search) {
                    $subQuery->where('friendly_name', 'like', "%{$search}%")
                             ->orWhere('phone_no', 'like', "%{$search}%");
                });
            })
            ->orderBy('id', 'desc');

        return $query->paginate($limit);
    }
}
