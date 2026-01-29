<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\EmailMarketingSequence;
use App\Models\Tenant\EmailMarketingSequenceCode;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class EmailMarketingSequenceController extends Controller
{
    /**
     * Get all sequences for a specific email marketing campaign.
     * 
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function index(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email_marketing_id' => 'required|exists:email_marketing,id',
        ]);

        if ($validator->fails()) {
            return apiResponse(422, "Validation error", $validator->errors());
        }

        $sequences = EmailMarketingSequence::where('email_marketing_id', $request->email_marketing_id)
            ->with(['variationCodes.template', 'variationCodes.emailCampaign'])
            ->orderBy('step_number', 'asc')
            ->get();

        return apiResponse(200, "Sequences retrieved successfully", $sequences);
    }

    /**
     * Bulk Sync sequences and their variation codes.
     * 
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function bulkSync(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email_marketing_id' => 'required|exists:email_marketing,id',
            'sequences' => 'present|array',
            'sequences.*.id' => 'nullable|integer',
            'sequences.*.step_number' => 'required|integer',
            'sequences.*.wait_duration' => 'required|integer',
            'sequences.*.wait_unit' => 'required|string|in:days,hours,minutes',
            'sequences.*.variation_codes' => 'present|array',
            'sequences.*.variation_codes.*.id' => 'nullable|integer',
            'sequences.*.variation_codes.*.variation_code' => 'required|string',
            'sequences.*.variation_codes.*.variation_name' => 'nullable|string',
            'sequences.*.variation_codes.*.template_id' => 'nullable|exists:email_templates,id',
            'sequences.*.variation_codes.*.subject' => 'nullable|string',
            'sequences.*.variation_codes.*.email_campaign_id' => 'nullable|exists:email_campaigns,id',
        ]);

        if ($validator->fails()) {
            return apiResponse(422, "Validation error", $validator->errors());
        }

        $emailMarketingId = $request->email_marketing_id;
        $sequencesData = $request->sequences;
        $userId = auth()->id();

        DB::beginTransaction();

        try {
            $existingSequenceIds = EmailMarketingSequence::where('email_marketing_id', $emailMarketingId)
                ->pluck('id')
                ->toArray();

            $processedSequenceIds = [];

            foreach ($sequencesData as $seqData) {
                $sequence = EmailMarketingSequence::updateOrCreate(
                    [
                        'id' => $seqData['id'] ?? null,
                        'email_marketing_id' => $emailMarketingId
                    ],
                    [
                        'step_number' => $seqData['step_number'],
                        'wait_duration' => $seqData['wait_duration'],
                        'wait_unit' => $seqData['wait_unit'],
                        'created_by' => $userId,
                        'record_status' => 1
                    ]
                );

                $processedSequenceIds[] = $sequence->id;

                // Sync Variation Codes for this Step
                $existingCodeIds = EmailMarketingSequenceCode::where('email_marketing_sequence_id', $sequence->id)
                    ->pluck('id')
                    ->toArray();

                $processedCodeIds = [];

                foreach ($seqData['variation_codes'] as $codeData) {
                    $code = EmailMarketingSequenceCode::updateOrCreate(
                        [
                            'id' => $codeData['id'] ?? null,
                            'email_marketing_sequence_id' => $sequence->id
                        ],
                        [
                            'email_campaign_id' => $codeData['email_campaign_id'] ?? null,
                            'template_id' => $codeData['template_id'] ?? null,
                            'subject' => $codeData['subject'] ?? null,
                            'variation_name' => $codeData['variation_name'] ?? null,
                            'variation_code' => $codeData['variation_code'],
                            'created_by' => $userId,
                            'record_status' => 1
                        ]
                    );
                    $processedCodeIds[] = $code->id;
                }

                // Delete Variation Codes Not Present in Request
                $codesToDelete = array_diff($existingCodeIds, $processedCodeIds);
                if (!empty($codesToDelete)) {
                    EmailMarketingSequenceCode::whereIn('id', $codesToDelete)->delete();
                }
            }

            // Delete Sequences Not Present in Request
            $sequencesToDelete = array_diff($existingSequenceIds, $processedSequenceIds);
            if (!empty($sequencesToDelete)) {
                EmailMarketingSequence::whereIn('id', $sequencesToDelete)->delete();
            }

            DB::commit();

            $updatedSequences = EmailMarketingSequence::where('email_marketing_id', $emailMarketingId)
                ->with(['variationCodes.template', 'variationCodes.emailCampaign'])
                ->orderBy('step_number', 'asc')
                ->get();

            return apiResponse(200, "Sequences synced successfully", $updatedSequences);
        } catch (\Exception $e) {
            DB::rollBack();
            return apiResponse(500, "Sync failed: " . $e->getMessage());
        }
    }
}
