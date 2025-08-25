<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\EmailCampaign;
use App\Models\Tenant\EmailCampaignRecipient;
use App\Models\Tenant\Contact;
use App\Services\EmailService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use App\Http\Requests\EmailCampaignRequest;

class EmailCampaignController extends Controller
{
    protected EmailService $emailService;

    public function __construct(EmailService $emailService)
    {
        $this->emailService = $emailService;
    }

    public function index(Request $request): JsonResponse
    {
        $query = EmailCampaign::with(['template', 'createdBy'])
            ->withCount(['recipients']);

        if ($request->status) {
            $query->where('status', $request->status);
        }

        if ($request->type) {
            $query->where('type', $request->type);
        }

        $campaigns = $query->orderBy('created_at', 'desc')
            ->paginate($request->per_page ?? 15);

        return apiResponse(200, "Campaigns retrieved successfully", $campaigns);
    }

    public function store(EmailCampaignRequest $request): JsonResponse
    {
        DB::beginTransaction();
        try {
            $campaign = EmailCampaign::create([
                'name' => $request->name,
                'subject' => $request->subject,
                'description' => $request->description,
                'type' => $request->type,
                'template_id' => $request->template_id,
                'recipient_criteria' => $request->recipient_criteria,
                'scheduled_at' => $request->scheduled_at,
                'created_by' => Auth::id(),
            ]);

            $this->addRecipientsToCampaign($campaign, $request->recipient_criteria);

            DB::commit();

            return apiResponse(200, "Campaign created successfully", $campaign->load(['template', 'createdBy']));
        } catch (\Exception $e) {
            DB::rollBack();
            return apiResponse(500, $e->getMessage(), null, $e->getMessage());
        }
    }

    public function update(EmailCampaignRequest $request, EmailCampaign $emailCampaign): JsonResponse
    {
        if ($emailCampaign->status === 'sent') {
            return apiResponse(422, "Cannot update a sent campaign");
        }

        $emailCampaign->update($request->only([
            'name',
            'subject',
            'description',
            'template_id',
            'recipient_criteria',
            'scheduled_at'
        ]));

        if ($request->has('recipient_criteria')) {
            $emailCampaign->recipients()->delete();
            $this->addRecipientsToCampaign($emailCampaign, $request->recipient_criteria);
        }

        return apiResponse(200, "Campaign updated successfully", $emailCampaign->load(['template', 'createdBy']));
    }

    public function show(EmailCampaign $emailCampaign): JsonResponse
    {
        return apiResponse(200, "Campaign retrieved successfully", $emailCampaign->load(['template', 'createdBy', 'recipients.contact']));
    }

    public function destroy(EmailCampaign $emailCampaign): JsonResponse
    {
        if ($emailCampaign->status === 'sending') {
            return response()->json([
                'success' => false,
                'message' => 'Cannot delete a campaign that is currently sending'
            ], 422);
        }

        $emailCampaign->delete();

        return apiResponse(200, "Campaign deleted successfully");
    }

    public function send(EmailCampaign $emailCampaign): JsonResponse
    {
        if ($emailCampaign->status !== 'draft' && $emailCampaign->status !== 'scheduled') {
            return apiResponse(422, "Campaign cannot be sent in current status");
        }

        try {
            $this->emailService->sendCampaign($emailCampaign);

            return apiResponse(200, "Campaign sent successfully");
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to send campaign", null, $e->getMessage());
        }
    }

    private function addRecipientsToCampaign(EmailCampaign $campaign, ?array $criteria): void
    {
        $contactsQuery = Contact::query();

        if ($criteria) {
            // Apply filters based on criteria
            
            // Filter by direct contact IDs
            if (isset($criteria['contact_ids']) && is_array($criteria['contact_ids']) && count($criteria['contact_ids']) > 0) {
                $contactsQuery->whereIn('id', $criteria['contact_ids']);
            } else {
                // Apply other filters based on criteria
                if (isset($criteria['city_id'])) {
                    $contactsQuery->where('city_id', $criteria['city_id']);
                }
                if (isset($criteria['state_id'])) {
                    $contactsQuery->where('state_id', $criteria['state_id']);
                }
                if (isset($criteria['country_id'])) {
                    $contactsQuery->where('country_id', $criteria['country_id']);
                }
                if (isset($criteria['pipeline_id'])) {
                    $contactsQuery->where('pipeline_id', $criteria['pipeline_id']);
                }
            // Add more filters as needed
        }
        }

        $contacts = $contactsQuery->get();
        $recipients = [];

        foreach ($contacts as $contact) {
            $recipients[] = [
                'campaign_id' => $campaign->id,
                'contact_id' => $contact->id,
                'email' => $contact->email,
                'status' => 'pending',
                'created_at' => now(),
                'updated_at' => now(),
            ];
        }

        if (!empty($recipients)) {
            EmailCampaignRecipient::insert($recipients);
            $campaign->update(['total_recipients' => count($recipients)]);
        }
    }
}
