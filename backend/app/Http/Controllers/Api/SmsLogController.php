<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\EmailLogRequest;
use App\Http\Requests\UpdateEmailLogStatusRequest;
use App\Http\Resources\EmailLogResource;
use App\Http\Resources\MessageInboxResource;
use App\Models\Tenant\EmailLog;
use App\Models\Tenant\Contact;
use App\Models\Tenant\Integration;
use App\Models\Tenant\Employee;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use App\Models\Tenant\MessageLog;
use App\Http\Resources\MessageLogResource;

class SmsLogController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $smsLogs = MessageLog::applyFilters($request->all())
            ->where("contact_id", $request->contact_id)
            ->whereNull('parent_id') 
            ->paginateData($limit);

        $smsLogs = (MessageLogResource::collection($smsLogs));

        return apiResponse(200, "Messages retrieved successfully", $smsLogs);
    }
    

    /**
     * Get inbox emails (status = 'received')
     */
    public function inbox(Request $request)
    {
        $limit = (int) $request->input('limit', config('crm.limit'));
        $lang  = $request->get('lang', 'en');
    
        $request->merge([
            'translation' => true,
            'lang' => $lang,
            'view' => 'list',
        ]);
    
        $user = $request->user();
    
        // Base query for grouping
        $baseForGrouping = MessageLog::query()
            ->applyFilters($request->all())
            ->join('contacts', 'message_logs.loggable_id', '=', 'contacts.id')
            ->where('contacts.agent_id', $user->id)
            ->when($request->filled('contact_id'), function ($q) use ($request) {
                $q->where('message_logs.loggable_id', $request->contact_id);
            });
    
        // Latest message per (type + contact)
        $latestIdsSubQuery = (clone $baseForGrouping)
            ->groupBy('message_logs.type', 'message_logs.loggable_id')
            ->selectRaw('MAX(message_logs.id) as id');
    
        // Final inbox query
        $smsLogs = MessageLog::query()
            ->joinSub($latestIdsSubQuery, 'latest', function ($join) {
                $join->on('message_logs.id', '=', 'latest.id');
            })
            ->select([
                'message_logs.id',
                'message_logs.loggable_id',
                'message_logs.loggable_type',
                'message_logs.type',
                'message_logs.to',
                'message_logs.message',
                'message_logs.created_at',
            ])
            ->with([
                // ✅ ONLY what you need
                'loggable:id,first_name,last_name,phone_no',
            ])
            ->orderByDesc('message_logs.created_at')
            ->orderByDesc('message_logs.id')
            ->cursorPaginate($limit);
    
        return apiResponse(
            200,
            'All messages retrieved successfully',
            MessageInboxResource::collection($smsLogs)
        );
    }
    
    // public function inbox(Request $request)
    // {
    //     $limit = $request->has('limit') ? $request->limit : config('crm.limit');
    //     $lang = $request->get('lang', 'en');
    //     $request->merge([
    //             'translation' => true,
    //             'lang' => $lang,
    //     ]);
    //     $user = $request->user();

    //     // Build base filter (used for determining groups)
    //     $baseForGrouping = MessageLog::applyFilters($request->all())
    //         //->where('direction', 'incoming')
    //         ->join('contacts', 'message_logs.loggable_id', '=', 'contacts.id')
    //         ->where('contacts.agent_id', $user->id)
    //         ->when($request->has('contact_id'), function ($q) use ($request) {
    //             $q->where('message_logs.loggable_id', $request->contact_id);
    //         });

    //     // Get latest message_log id for each (type, contact) group
    //     $latestIds = (clone $baseForGrouping)
    //         ->groupBy('message_logs.type', 'message_logs.loggable_id')
    //         ->selectRaw('MAX(message_logs.id) as id')
    //         ->pluck('id')
    //         ->toArray();

    //     // Ensure we have at least one value to avoid invalid SQL IN ()
    //     if (empty($latestIds)) {
    //         $latestIds = [0];
    //     }

    //     // Fetch the latest records (one per type + contact) ordered by created_at desc and paginate
    //     $smsLogsQuery = MessageLog::whereIn('id', $latestIds)
    //         ->orderBy('created_at', 'desc');

    //     $smsLogs = $smsLogsQuery->paginateData($limit);

    //     $smsLogs = MessageLogResource::collection($smsLogs);

    //     return apiResponse(200, "All messages retrieved successfully", $smsLogs);
    // }

    /**
     * Get sent emails (status = 'SENT')
     */
    public function sent(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $user = $request->user();

        $smsLogs = MessageLog::applyFilters($request->all())
           
            ->where('direction', 'outgoing')
            ->join('contacts', 'message_logs.loggable_id', '=', 'contacts.id')
            ->where('contacts.agent_id', $user->id)
            ->when($request->has('contact_id'), function ($q) use ($request) {
                $q->where('message_logs.loggable_id', $request->contact_id);
            })
            ->select('message_logs.*')
            ->orderBy('created_at', 'desc')
            ->paginateData($limit);

        $smsLogs = MessageLogResource::collection($smsLogs);

        return apiResponse(200, "Sent messages retrieved successfully", $smsLogs);
    }

    /**
     * Get read emails (is_read = 1)
     */
    public function read(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $user = $request->user();

        $smsLogs = MessageLog::applyFilters($request->all())
           
            ->where('direction', 'incoming')
            ->where('is_read', 1)
            ->join('contacts', 'message_logs.loggable_id', '=', 'contacts.id')
            ->where('contacts.agent_id', $user->id)
            ->when($request->has('contact_id'), function ($q) use ($request) {
                $q->where('message_logs.loggable_id', $request->contact_id);
            })
            ->select('message_logs.*')
            ->orderBy('created_at', 'desc')
            ->paginateData($limit);

        $smsLogs = MessageLogResource::collection($smsLogs);

        return apiResponse(200, "Read messages retrieved successfully", $smsLogs);
    }

    /**
     * Get unread emails (is_read = 0)
     */
    public function unread(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $user = $request->user();

        $smsLogs = MessageLog::applyFilters($request->all())
           
            ->where('direction', 'incoming')
            ->where('is_read', 0)
            ->join('contacts', 'message_logs.loggable_id', '=', 'contacts.id')
            ->where('contacts.agent_id', $user->id)
            ->when($request->has('contact_id'), function ($q) use ($request) {
                $q->where('message_logs.loggable_id', $request->contact_id);
            })
            ->select('message_logs.*')
            ->orderBy('created_at', 'desc')
            ->paginateData($limit);

        $smsLogs = MessageLogResource::collection($smsLogs);

        return apiResponse(200, "Read messages retrieved successfully", $smsLogs);
    }
    /**
     * Compose and send email using Gmail token
     */
    public function compose(EmailLogRequest $request)
    {
        try {
            Log::info('Composing email via Gmail API', [
                'contact_id' => $request->contact_id,
                'subject' => $request->subject
            ]);

            // Get user and Gmail access token
            $user = $request->user();
            // dd(auth()->user(), $request->user());
            $accessToken = $this->getGmailAccessToken($user->id);

            if (!$accessToken) {
                return apiResponse(400, "Gmail integration not found. Please connect your Gmail account first.");
            }

            // Create email log entry first (without sending via regular mail)
            EmailLog::disableAuditing();
            $emailLog = EmailLog::create($request->getEmailLogPayload());
            EmailLog::enableAuditing();

            // Add attachments if any
            if ($request->hasFile('attachments') && is_array($request->attachments)) {
                foreach ($request->attachments as $key => $attachment) {
                    $emailLog->addMedia($attachment)
                        ->toMediaCollection('attachments');
                }
            }

            // Send email via Gmail API
            $success = $this->sendEmailViaGmail($emailLog, $accessToken);

            if ($success) {
                // Update status to sent
                EmailLog::disableAuditing();
                $emailLog->update([
                    'sent_at' => now(),
                    'status' => EmailLog::STATUS_SENT,
                    'provider' => 'gmail'
                ]);
                EmailLog::enableAuditing();

                // Update contact's updated_at
                $contact = Contact::find($request->contact_id);
                if ($contact) {
                    $contact->disableAuditing();
                    $contact->updateContactUpdatedAt();
                    $contact->enableAuditing();
                }

                // Create call log entry
                $this->createCallLogEntry($request->contact_id, 'email_sent');

                // Create audit log
                auditRelationChange($emailLog, 'created', "email", null, 'Email sent via Gmail', false);

                $emailLog = new EmailLogResource($emailLog);

                return apiResponse(200, "Email composed and sent successfully via Gmail", $emailLog);
            } else {
                // Update status to failed
                $emailLog->update(['status' => 'failed']);
                return apiResponse(500, "Failed to send email via Gmail API");
            }

        } catch (\Exception $e) {
            Log::error('Error composing email via Gmail', [
                'error' => $e->getMessage(),
                'contact_id' => $request->contact_id
            ]);

            return apiResponse(500, "Failed to send email: " . $e->getMessage());
        }
    }

    /**
     * Mark email as read
     */
    public function markAsRead(Request $request, MessageLog $smsLog)
    {
        $smsLog->update(['is_read' => 1]);
        
        return apiResponse(200, "Message marked as read successfully");
    }

    public function markAsUnread(Request $request, MessageLog $smsLog)
    {
        $smsLog->update(['is_read' => 0]);

        return apiResponse(200, "Message marked as unread successfully");
    }

    public function thread(Request $request, MessageLog $smsLog)
    { 
        $typeRaw = (string) ($request->type ?? '');
        $type = strtoupper($typeRaw);

        $allowed = ['SMS', 'WHATSAPP'];
        if ($type === '') {
            return apiResponse(422, "Missing required parameter: type. Allowed values: SMS, WHATSAPP");
        }
        if (!in_array($type, $allowed, true)) {
            return apiResponse(422, "Invalid type '{$typeRaw}'. Allowed values: SMS, WHATSAPP");
        }

        $thread = MessageLog::query()
            ->where(function ($q) use ($smsLog) {
                $q->where('loggable_id', $smsLog->loggable_id);
            })
            ->where('type',$request->type)
            ->orderBy('created_at', 'asc')
            ->get();
            
        $smsLogs = MessageLogResource::collection($thread);

        return apiResponse(200, "SMS thread retrieved successfully", $smsLogs);
    }

    /**
     * Store a newly created resource in storage (your existing method).
     */
    public function store(EmailLogRequest $request)
    {
        $emailLog = EmailLog::createFromRequest($request);

        $emailLog = new EmailLogResource($emailLog);

        Contact::disableAuditing();
            $emailLog?->contact?->update([
                "last_contacted_at" => now()
            ]);
        Contact::enableAuditing();

        return apiResponse(200, "Email sent successfully", $emailLog);
    }

    /**
     * Display the specified resource.
     */
    public function show(EmailLog $emailLog)
    {
        // Mark as read when viewing
        if (!$emailLog->is_read) {
            $emailLog->update(['is_read' => 1]);
        }

        $emailLog = new EmailLogResource($emailLog);

        return apiResponse(200, "Email Log retrieved successfully", $emailLog);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(UpdateEmailLogStatusRequest $request, EmailLog $emailLog)
    {
        $emailLog->updateFromRequest($request);

        $emailLog = new EmailLogResource($emailLog);

        return apiResponse(200, "Email updated successfully", $emailLog);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(EmailLog $emailLog)
    {
        $emailLogs = EmailLog::where("parent_id", $emailLog->id)->get();

        $emailLogs->map(function($existingEmailLog) {
            $existingEmailLog->delete();
        });

        $emailLog->delete();

        return apiResponse(200, "Email Deleted successfully");
    }

    /**
     * Get Gmail access token for user
     */
    private function getGmailAccessToken($userId)
    {
        $integration = Integration::on('tenant')
            ->where('provider', Integration::PROVIDER_GMAIL)
            ->where('key', 'access_token')
            ->where('master_id', $userId)
            ->first();

        return $integration ? $integration->value : null;
    }

    /**
     * Send email via Gmail API
     */
    private function sendEmailViaGmail(EmailLog $emailLog, $accessToken)
    {
        try {
            // Prepare Gmail message
            $message = $this->prepareGmailMessage($emailLog);

            // Send via Gmail API
            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $accessToken,
                'Content-Type' => 'application/json'
            ])->post('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', [
                'raw' => $this->base64UrlEncode($message)
            ]);

            if ($response->successful()) {
                $responseData = $response->json();
                
                // Update email log with Gmail message details
                $emailLog->update([
                    'message_id' => $responseData['id'],
                    'thread_id' => $responseData['threadId'] ?? null,
                ]);

                Log::info('Email sent successfully via Gmail API', [
                    'email_log_id' => $emailLog->id,
                    'message_id' => $responseData['id'],
                    'thread_id' => $responseData['threadId'] ?? null
                ]);

                return true;
            } else {
                Log::error('Gmail API error', [
                    'email_log_id' => $emailLog->id,
                    'status' => $response->status(),
                    'response' => $response->json()
                ]);
                return false;
            }

        } catch (\Exception $e) {
            Log::error('Failed to send email via Gmail API', [
                'email_log_id' => $emailLog->id,
                'error' => $e->getMessage()
            ]);
            return false;
        }
    }

    /**
     * Prepare Gmail message format
     */
    private function prepareGmailMessage(EmailLog $emailLog)
    {
        $contact = $emailLog->contact;
        $boundary = uniqid('boundary');

        // Get user email for From header
        $user = auth()->user();
        $employee = null;
        
        if (!empty($user->email)) {
            $employee = Employee::where('work_email', $user->email)->first();
        } else if (!empty($user->work_email)) {
            $employee = Employee::where('work_email', $user->work_email)->first();
        } else {
            $employee = Employee::first();
        }

        $fromEmail = $employee?->work_email ?: config('mail.from.address');

        // Prepare headers
        $headers = [
            "From: {$fromEmail}",
            "To: {$contact->email}",
            "Subject: {$emailLog->subject}",
            "MIME-Version: 1.0",
            "Content-Type: multipart/mixed; boundary=\"{$boundary}\""
        ];

        // Add CC if exists
        if (!empty($emailLog->cc)) {
            $ccEmails = is_array($emailLog->cc) ? implode(', ', $emailLog->cc) : $emailLog->cc;
            $headers[] = "Cc: {$ccEmails}";
        }

        // Add BCC if exists
        if (!empty($emailLog->bcc)) {
            $bccEmails = is_array($emailLog->bcc) ? implode(', ', $emailLog->bcc) : $emailLog->bcc;
            $headers[] = "Bcc: {$bccEmails}";
        }

        $message = implode("\r\n", $headers) . "\r\n\r\n";

        // Add HTML body part
        $message .= "--{$boundary}\r\n";
        $message .= "Content-Type: text/html; charset=UTF-8\r\n";
        $message .= "Content-Transfer-Encoding: quoted-printable\r\n\r\n";
        $message .= quoted_printable_encode($emailLog->body) . "\r\n\r\n";

        // Add attachments if any
        $attachments = $emailLog->getMedia('attachments');
        foreach ($attachments as $attachment) {
            $message .= "--{$boundary}\r\n";
            $message .= "Content-Type: {$attachment->mime_type}; name=\"{$attachment->file_name}\"\r\n";
            $message .= "Content-Disposition: attachment; filename=\"{$attachment->file_name}\"\r\n";
            $message .= "Content-Transfer-Encoding: base64\r\n\r\n";
            
            $fileContent = file_get_contents($attachment->getPath());
            $message .= chunk_split(base64_encode($fileContent)) . "\r\n";
        }

        $message .= "--{$boundary}--\r\n";

        return $message;
    }

    /**
     * Base64 URL encode for Gmail API
     */
    private function base64UrlEncode($data)
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }

    /**
     * Create call log entry for email activity
     */
    private function createCallLogEntry($contactId, $activity)
    {
        try {
            $contact = Contact::find($contactId);
            if ($contact) {
                // Create call log data
                $callLogData = [
                    'contact_id' => $contactId,
                    'activity_type' => $activity,
                    'notes' => 'Email sent via Gmail API',
                    'created_at' => now()
                ];

                // Here you can call your CallLog API or create CallLog record
                // Example: CallLog::create($callLogData);
                
                Log::info('Call log entry created for email activity', $callLogData);
            }
        } catch (\Exception $e) {
            Log::error('Failed to create call log entry', [
                'contact_id' => $contactId,
                'error' => $e->getMessage()
            ]);
        }
    }
    /**
     * Toggle favorite status for email
     */
    public function toggleFavorite(Request $request, EmailLog $emailLog)
    {
        try {
            $provider = EmailLog::getProvider($request);

            if ($emailLog->provider !== $provider) {
                return apiResponse(404, "Email not found for provider {$provider}");
            }

            // Toggle the favorite status
            $newFavoriteStatus = !$emailLog->is_favorite;
            
            $emailLog->update(['is_favorite' => $newFavoriteStatus]);

            $statusText = $newFavoriteStatus ? 'added to favorites' : 'removed from favorites';
            $providerName = $provider === 'email' ? 'Inbox' : ucfirst($provider);
            
            return apiResponse(200, "{$providerName} email {$statusText} successfully", [
                'is_favorite' => $newFavoriteStatus,
                'email_id' => $emailLog->id
            ]);

        } catch (\Exception $e) {
            Log::error('Error toggling favorite status', [
                'email_id' => $emailLog->id,
                'error' => $e->getMessage()
            ]);

            return apiResponse(500, "Failed to update favorite status: " . $e->getMessage());
        }
    }
}