<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\EmailSequence;
use App\Http\Resources\EmailSequenceResource;
use App\Http\Requests\EmailSequenceRequest;
use App\Http\Requests\EmailSequenceStatusUpdateRequest;
use Illuminate\Http\Request;
use Carbon\Carbon;
use App\Services\EmailSequenceService;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use App\Helpers\DynamicTranslator;
use App\Models\Tenant\WhatsAppTemplate;
use App\Models\Tenant\Contact;
use App\Enums\SequenceTemplateTags as Tags;


class EmailSequenceController extends Controller
{
    protected EmailSequenceService $emailSequenceService;

    public function __construct(EmailSequenceService $emailSequenceService)
    {
        $this->emailSequenceService = $emailSequenceService;
    }
    public function index(Request $request)
    {
        $limit = $request->has('limit')
            ? (int) $request->limit
            : config('crm.limit', 10);
        $filters = $request->only(['name', 'status']);
        $sequences = EmailSequence::query()
            ->withTimezoneRelation()
            ->active()
            ->applyFilters($filters)
            ->paginateData($limit);
        return response()->json($sequences);
    }
    public function all(Request $request)
    {
        // dd('ww');
        $limit = $request->limit ?? config('crm.limit'); // default 10
        $lang = $request->get('lang', 'en');

        $request->merge([
            'translate' => true,
            'lang' => $lang,
        ]);

        $allowedSorts = ['name', 'trigger_event', 'trigger_model', 'created_at'];

        // Validate sort_by
        $sortBy = $request->sort_by;
        if (!in_array($sortBy, $allowedSorts)) {
            $sortBy = 'created_at'; // default sort column
        }

        // Validate sort_order
        $sortOrder = strtolower($request->sort_order) === 'asc' ? 'asc' : 'desc';
        $sequences = EmailSequence::withTrashed()
            ->with(['timezone', 'employee'])
            ->orderBy($sortBy, $sortOrder)
            ->paginate($limit);

        // $translatedData = collect($sequences->items())->map(function ($sequence) use ($lang) {

        //     // Translate sequence name
        //     $sequence->name = DynamicTranslator::auto_translate(
        //         $sequence->name,
        //         $lang
        //     );

        //     // OPTIONAL: translate trigger event / model if needed


        //     // ❌ DO NOT translate employee names (best practice)
        //     if ($sequence->employee) {
        //         $sequence->employee->username =
        //             DynamicTranslator::auto_translate($sequence->employee->username, $lang);
        //     }

        //     return $sequence;
        // });

        $data = [
            'data' => EmailSequenceResource::collection($sequences)->resolve(),
            'pagination' => [
                'current_page' => $sequences->currentPage(),
                'last_page'    => $sequences->lastPage(),
                'per_page'     => $sequences->perPage(),
                'total'        => $sequences->total(),
            ],
            'sorting' => [
                'sort_by' => $sortBy,
                'sort_order' => $sortOrder
            ]
        ];
        return $this->emailSequenceService->jsonResponse(
            $data,
            "Email sequences fetched successfully.",
            "No email sequences found."
        );
    }


    /**
     * Store a new sequence.
     */
    public function store(EmailSequenceRequest $request)
    {
        $validated = $request->validated();
        if (isset($validated['record_status'])) {
            $validated['record_status'] = $validated['record_status'];
        } else {
            $validated['record_status'] = 0;
        }
        $validated['created_by'] = auth()->id() ?? null;
        $validated['created_ip'] = $request->ip();
        $validated['created_at'] = Carbon::now('UTC');

        $sequence = EmailSequence::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Email sequence created successfully.',
            'data' => new EmailSequenceResource($sequence)
        ], 201);
    }

    /**
     * Show a specific sequence (with soft-deleted support).
     */
    public function show($id, $type = 'full')
    {
        $sequence = EmailSequence::showType($type)->findOrFail($id);
        // dd($sequence->sequencesstep);
        $responseData = [
            'type' => strtolower($type),
            'data' => new EmailSequenceResource($sequence),
            'success' => true,
        ];
        if (strtolower($type) === 'sequencestep') {
            $responseData['data'] = $this->emailSequenceService->formatSequenceSteps($sequence);
        } elseif (strtolower($type) === 'sequencetabel') {
            $responseData['data'] = $this->emailSequenceService->formatSequencetable($responseData);
        }
        return $this->emailSequenceService->jsonResponse($responseData, 'Email sequence retrieved successfully.', 'No email sequence data found.');
    }

    public function update(EmailSequenceRequest $request, $id)
    {
        $sequence = EmailSequence::findOrFail($id);

        $validated = $request->validated();
        $validated['updated_by'] = auth()->id() ?? null;
        $validated['updated_ip'] = $request->ip();
        $validated['updated_at'] = Carbon::now('UTC');

        $sequence->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Email sequence updated successfully.',
            'data' => new EmailSequenceResource($sequence)
        ]);
    }

    /**
     * Update status-related fields (partial update).
     */
    public function updateStatus(EmailSequenceStatusUpdateRequest $request, $id)
    {
        $sequence = EmailSequence::findOrFail($id);
        $validated = $request->validated();
        $validated['updated_by'] = auth()->id() ?? null;
        $validated['updated_ip'] = $request->ip();
        $validated['updated_at'] = Carbon::now('UTC');
        $recalcFields = [
            'specific_time',
            'start_time',
            'end_time',
            'include_sunday',
            'include_monday',
            'include_tuesday',
            'include_wednesday',
            'include_thursday',
            'include_friday',
            'include_saturday',
        ];
        $shouldRecalculate = false;
        foreach ($recalcFields as $field) {
            if (array_key_exists($field, $validated) && $sequence->{$field} != $validated[$field]) {
                $shouldRecalculate = true;
                break;
            }
        }
        $sequence->update($validated);
        if ($shouldRecalculate) {
            $this->emailSequenceService->recalculate($sequence->id);
        }
        return response()->json([
            'success' => true,
            'message' => 'Email sequence status updated successfully.'
                . ($shouldRecalculate ? ' Recalculation triggered.' : ' No recalculation needed.'),
            'data' => new EmailSequenceResource($sequence)
        ]);
    }


    /**
     * Soft delete a sequence.
     */
    public function destroy(Request $request, $id)
    {
        $sequence = EmailSequence::findOrFail($id);

        $sequence->update([
            'deleted_by' => auth()->id() ?? null,
            'deleted_ip' => $request->ip(),
            'record_status' => 0,
            //'deleted_at' => Carbon::now('UTC'),
        ]);

        $sequence->delete();

        return response()->json([
            'success' => true,
            'message' => 'Email sequence soft deleted successfully.'
        ]);
    }

    /**
     * Restore a soft-deleted sequence.
     */
    public function restore($id)
    {
        $sequence = EmailSequence::withTrashed()->findOrFail($id);

        $sequence->update([
            'record_status' => 1,
            'deleted_by' => null,
            'deleted_ip' => null,
        ]);

        // This will set deleted_at = null
        $sequence->restore();

        return response()->json([
            'success' => true,
            'message' => 'Email sequence restored successfully.'
        ]);
    }

    /**
     * Permanently delete a sequence.
     */
    public function forceDelete($id)
    {
        $sequence = EmailSequence::withTrashed()->findOrFail($id);
        $sequence->forceDelete();

        return response()->json([
            'success' => true,
            'message' => 'Email sequence permanently deleted.'
        ]);
    }
    public function togglePublish($id, Request $request)
    {
        $action = $request->input('publish_at');

        if (!is_bool($action)) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid value for publish_at. Must be boolean.',
                'data' => null
            ], 422);
        }
        try {
            // dd($action);
            $sequence = EmailSequence::findOrFail($id);
            $sequence->update([
                'publish_at' => ($action == true) ? 1 : 0,
                'updated_at' => now('UTC'),
            ]);
            $status = $action ? 'activated' : 'deactivated';

            return response()->json([
                'success' => true,
                'message' => "Email sequence {$status} successfully.",
                'data' => new EmailSequenceResource($sequence)
            ]);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => "Email sequence with ID {$id} not found.",
                'data' => null
            ], 404);
        }
    }
    public function getSequenceModel(Request $request)
    {
        $lang = $request->input('lang');
        return $this->emailSequenceService->jsonResponse([
            'data' => ['key' => ['Contacts', 'Opportunities', 'Appointments'], 'data' => $this->emailSequenceService->SequenceModel($lang)],
        ], 'Sequence models retrieved successfully.', 'No sequence models found.');
    }
    public function getSequenceModellist(Request $request, $model)
    {
        $lang = $request->input('lang', 'en');
        return $this->emailSequenceService->jsonResponse([
            'data' => $this->emailSequenceService->SequenceModellist($model, $lang),
        ], 'Sequence triggers retrieved successfully.', 'No sequence triggers found.');
    }

    public function getStepTypes()
    {
        $types = [];
        if (\App\Models\Tenant\Integration::whereIn('account_identifier', ['email'])->exists()) {
            $types[] = [
                'label' => 'Send Email',
                'value' => 'Send Email'
            ];
        }

        // Check if Twilio (SMS) is connected in Integrations table
        // Twilio is stored as a single JSON blob, not separate key rows
        $twilioIntegration = \App\Models\Tenant\Integration::where('provider', \App\Models\Tenant\Integration::PROVIDER_TWILIO)->first();
        $twilioDetails = (!empty($twilioIntegration->value)) ? json_decode($twilioIntegration->value) : null;
        if (!empty($twilioDetails)) {
            $types[] = [
                'label' => 'Send SMS',
                'value' => 'Send SMS'
            ];
        }

        // Check if WhatsApp is connected in Integrations table
        if (\App\Models\Tenant\Integration::isWhatsAppConnected()) {
            $types[] = [
                'label' => 'Send Whatsapp',
                'value' => 'Send Whatsapp'
            ];
        }

        return $this->emailSequenceService->jsonResponse(
            ['data' => $types],
            'Step types retrieved successfully.',
            'No step types found.'
        );
    }


    public function getTemplateTags()
    {
        return $this->emailSequenceService->jsonResponse(
            [
                'data' => [
                    'grouped' => Tags::groupedForApi(),
                    'flat'    => Tags::flatList(),
                ]
            ],
            'Template tags retrieved successfully.',
            'No template tags found.'
        );
    }

    public function whatapp($template_id)
    {
        return $this->emailSequenceService->jsonResponse([
            'data' => $this->emailSequenceService->whatappmessagesent(18064994, $template_id, null, null),
        ], 'Sequence triggers retrieved successfully.', 'No sequence triggers found.');
    }

    public function checkcontactsequence(Request $request)
    {
        if (!$request->has('Contact_id') || !$request->has('sent_type')) {
            return $this->emailSequenceService->jsonResponse(
                ['data' => ['select' => [], 'rejec' => []]],
                'Contact_id and sent_type are required payload fields.',
                'Validation failed: payload both is required.'
            );
        }

        $contactIds = $request->input('Contact_id', []);
        $sentType = $request->input('sent_type');

        if (empty($contactIds)) {
            return $this->emailSequenceService->jsonResponse(
                ['data' => ['select' => [], 'rejec' => []]],
                'No contacts provided in Contact_id.',
                'Contact identification required.'
            );
        }

        $contacts = Contact::whereIn('id', $contactIds)->get();
        $selected = [];
        $rejected = [];

        foreach ($contacts as $contact) {
            $isValid = false;
            $reason = '';

            if ($sentType === 'Send Email') {
                if (!empty($contact->email)) {
                    $isValid = true;
                } else {
                    $reason = 'Missing email address';
                }
            } elseif (in_array($sentType, ['Send SMS', 'Send Whatsapp'])) {
                if (!empty($contact->phone_no)) {
                    $isValid = true;
                } else {
                    $reason = 'Missing phone number';
                }
            } else {
                $isValid = true;
            }

            if ($isValid) {
                $selected[] = $contact->id;
            } else {
                $rejected[] = [
                    'id' => $contact->id,
                    'name' => trim(($contact->first_name ?? '') . ' ' . ($contact->last_name ?? '')),
                    'reason' => $reason
                ];
            }
        }

        // Add non-existent IDs to rejected
        $existingIds = $contacts->pluck('id')->toArray();
        $missingIds = array_diff($contactIds, $existingIds);

        return $this->emailSequenceService->jsonResponse(
            [
                'data' => [
                    'select' => $selected,
                    'rejecd' => $rejected,
                    'missing' => $missingIds
                ]
            ],
            'Contact validation completed.',
            'No contacts found to validate.'
        );
    }
}
