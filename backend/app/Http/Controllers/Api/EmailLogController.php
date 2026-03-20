<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\EmailLogRequest;
use App\Http\Requests\UpdateEmailLogStatusRequest;
use App\Http\Resources\EmailLogResource;
use App\Models\Tenant\EmailLog;
use App\Models\Tenant\Contact;
use App\Models\Tenant\Integration;
use App\Models\Tenant\Employee;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use App\Models\Tenant\Notification;
use Illuminate\Support\Str;
use DB;
use App\Helpers\DynamicTranslator;

class EmailLogController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $emailLogs = EmailLog::applyFilters($request->all())
            ->where("contact_id", $request->contact_id)
            ->whereNull('parent_id')
            ->orderByRaw('COALESCE(sent_at, received_at, created_at) DESC')
            ->paginateData($limit);

        $emailLogs = (EmailLogResource::collection($emailLogs));

        return apiResponse(200, "Emails retrieved successfully", $emailLogs);
    }

    /**
     * Get inbox emails (status = 'received')
     */
    public function inbox(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        $lang = $request->get('lang', 'en');
        $request->merge([
            'translation' => true,
            'lang' => $lang,
        ]);
        $from_email_address = $request->has('from_email_address') ? $request->from_email_address : null;
        $provider = EmailLog::getProvider($request);
        $user = $request->user();
        $emailLogs = EmailLog::applyFilters($request->all())
            ->where('status', EmailLog::STATUS_RECEIVED)

            ->whereIn('id', function ($q) {
                $q->selectRaw('MAX(id)')
                    ->from('email_logs')
                    ->where('status', EmailLog::STATUS_RECEIVED)
                    ->groupBy('thread_id');
            })
            ->orderByDesc('id')
            ->cursorPaginate($limit);

        return EmailLogResource::collection($emailLogs);
    }

    /**
     * Get sent emails (status = 'SENT')
     */
    public function sent(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        $from_email_address = $request->has('from_email_address') ? $request->from_email_address : null;
        $provider = EmailLog::getProvider($request);

        $user = $request->user();

        $emailLogs = EmailLog::applyFilters($request->all())
            ->where('provider', $provider)
            ->where('status', EmailLog::STATUS_SENT)
            ->where("agent_id", $user->id)
            ->when($from_email_address, function ($query) use ($from_email_address) {
                $query->where("connected_email", $from_email_address);
            })
            // ->whereNull('parent_id')
            ->orderBy('sent_at', 'desc')
            ->paginateData($limit);

        $emailLogs = EmailLogResource::collection($emailLogs);

        return apiResponse(200, ucfirst($provider) . " sent emails retrieved successfully", $emailLogs);
    }

    /**
     * Get read emails (is_read = 1)
     */
    public function read(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        $from_email_address = $request->has('from_email_address') ? $request->from_email_address : null;
        $provider = EmailLog::getProvider($request);

        $user = $request->user();

        $emailLogs = EmailLog::applyFilters($request->all())
            ->where('provider', $provider)
            ->where('is_read', 1)
            ->where("agent_id", $user->id)
            ->when($from_email_address, function ($query) use ($from_email_address) {
                $query->where("connected_email", $from_email_address);
            })
            ->where('status', EmailLog::STATUS_RECEIVED)
            ->orderBy('created_at', 'desc')
            ->paginateData($limit);

        $emailLogs = EmailLogResource::collection($emailLogs);

        return apiResponse(200, ucfirst($provider) . " read emails retrieved successfully", $emailLogs);
    }

    /**
     * Get unread emails (is_read = 0)
     */
    public function unread(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        $from_email_address = $request->has('from_email_address') ? $request->from_email_address : null;
        $provider = EmailLog::getProvider($request);

        $user = $request->user();
        $from_email_address = $request->has('from_email_address') ? $request->from_email_address : null;
        $emailLogs = EmailLog::applyFilters($request->all())
            ->where('provider', $provider)
            ->where('is_read', 0)
            ->where("agent_id", $user->id)
            ->when($from_email_address, function ($query) use ($from_email_address) {
                $query->where("connected_email", $from_email_address);
            })
            ->where('status', EmailLog::STATUS_RECEIVED)
            ->orderBy('created_at', 'desc')
            ->paginateData($limit);

        $emailLogs = EmailLogResource::collection($emailLogs);

        return apiResponse(200, ucfirst($provider) . " unread emails retrieved successfully", $emailLogs);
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
    public function markAsRead(Request $request, EmailLog $emailLog)
    {
        $provider = EmailLog::getProvider($request);


        if (empty($emailLog->provider)) {
            return apiResponse(404, "Email not found for provider {$provider}");
        }

        $emailLog->update(['is_read' => 1]);

        $providerName = $provider === 'email' ? 'Inbox' : ucfirst($provider);
        return apiResponse(200, "{$providerName} email marked as read successfully");
    }

    public function markAsUnread(Request $request, EmailLog $emailLog)
    {
        $provider = EmailLog::getProvider($request);

        if (empty($emailLog->provider)) {
            return apiResponse(404, "Email not found for provider {$provider}");
        }

        $emailLog->update(['is_read' => 0]);

        $providerName = $provider === 'email' ? 'Inbox' : ucfirst($provider);
        return apiResponse(200, "{$providerName} email marked as unread successfully");
    }

    public function thread(Request $request, EmailLog $emailLog)
    {
        $lang = $request->input('lang', 'en');

        if ($lang !== 'en' && !$request->has('translation')) {
            $request->merge(['translation' => true]);
        }

        // 1. FIND THE ROOT EMAIL (Start of Thread)
        $rootEmail = null;
        if (!empty($emailLog->thread_id)) {
            $rootEmail = EmailLog::where('thread_id', $emailLog->thread_id)
                ->orderByRaw('COALESCE(sent_at, received_at, created_at) ASC')
                ->orderBy('id', 'asc')
                ->first();
        }

        if (!$rootEmail) {
            // Recursive fallback for strictly linked parents
            $current = $emailLog;
            $visited = [$current->id];
            while ($current->parent_id) {
                if (in_array($current->parent_id, $visited)) break;
                $parent = EmailLog::find($current->parent_id);
                if (!$parent) break;
                $current = $parent;
                $visited[] = $current->id;
            }
            $rootEmail = $current;
        }

        // 2. FETCH ALL RELATED MESSAGES
        $thread = $rootEmail ?: $emailLog;
        $allMessages = collect([]);

        if (!empty($thread->thread_id)) {
            // OPTION A: Trust Thread ID
            $allMessages = EmailLog::where('thread_id', $thread->thread_id)
                ->where('id', '!=', $thread->id)
                ->orderByRaw('COALESCE(sent_at, received_at, created_at) ASC')
                ->orderBy('id', 'asc')
                ->get();
        } else {
            // OPTION B: Recursively find replies (Strict Logic)
            $allMessages = $this->getFlatDescendants($thread);
        }

        // 3. FLATTEN & CLEAN
        foreach ($allMessages as $msg) {
            $msg->setRelation('replies', collect([]));
        }

        $thread->setRelation('replies', $allMessages);

        return apiResponse(200, "Email thread retrieved successfully", new EmailLogResource($thread));
    }

    /**
     * Recursively find all descendants and flatten them.
     */
    private function getFlatDescendants($emailLog)
    {
        $descendants = collect([]);
        // Ensure 'replies' relation is loaded
        if (!$emailLog->relationLoaded('replies')) {
            $emailLog->load('replies');
        }

        foreach ($emailLog->replies as $child) {
            $descendants->push($child);
            $descendants = $descendants->merge($this->getFlatDescendants($child));
        }

        return $descendants->sortBy(function ($log) {
            return $log->sent_at ?? $log->received_at ?? $log->created_at;
        });
    }

    /**
     * Store a newly created resource in storage (your existing method).
     */
    public function store(EmailLogRequest $request)
    {
        $toEmails = $request->to_email;
        $contactIds = $request->contact_id;

        // If not arrays, convert to arrays for consistent processing
        if (!is_array($toEmails)) {
            $toEmails = [$toEmails];
        }
        if (!is_array($contactIds)) {
            $contactIds = [$contactIds];
        }

        $results = [];
        $count = max(count($toEmails), count($contactIds));

        for ($i = 0; $i < $count; $i++) {
            $currentEmail = $toEmails[$i] ?? $toEmails[0];
            $currentContactId = $contactIds[$i] ?? $contactIds[0];

            // Validate that the contact exists in the database
            $contact = Contact::where('id', $currentContactId)->whereNull('deleted_at')->first();
            if (!$contact || $contact->dnd_mail) {

                Log::warning('Skipping email send: Contact not found or DND.', [
                    'contact_id' => $currentContactId,
                    'to_email' => $currentEmail,
                    'dnd_mail' => $contact?->dnd_mail ?? 'Contact not found'
                ]);
                continue;
            }

            // Create a mock request for each recipient to reuse existing logic
            $individualRequest = new EmailLogRequest();
            $individualRequest->merge($request->all());
            $individualRequest->merge([
                'to_email' => $currentEmail,
                'contact_id' => $currentContactId
            ]);
            $individualRequest->setUserResolver(fn() => $request->user());

            // ⚡ Forward uploaded files — $request->all() does NOT include files,
            // they live in $request->files separately. Without this, hasFile('attachments')
            // returns false and attachments are silently dropped.
            $individualRequest->files->add($request->allFiles());

            // create model first so we can reference relations when creating notification
            $emailLogModel = EmailLog::createFromRequest($individualRequest);

            // update contact last_contacted_at (preserve auditing behaviour)
            Contact::disableAuditing();
            $emailLogModel?->contact?->update([
                "last_contacted_at" => now()
            ]);
            Contact::enableAuditing();

            $results[] = new EmailLogResource($emailLogModel);
        }

        if (empty($results)) {
            return apiResponse(422, "No emails sent. Contacts either not found or have DND enabled.");
        }

        return apiResponse(200, count($results) > 1 ? "Emails sent successfully" : "Email sent successfully", count($results) > 1 ? $results : $results[0]);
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

        $emailLogs->map(function ($existingEmailLog) {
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

    public function getConnectedAccount(Request $request)
    {
        $lang = !empty($request->lang) ? $request->lang : auth()->user()->preferred_language;
        $lang = !empty($lang) ? $lang : 'en';

        try {
            $master_id = auth()->user()->id;
            $provider  = $request->provider ?? '';
            $limit     = $request->get('limit', 20);

            $integrationQuery = Integration::on('tenant')
                ->whereIn('account_identifier', ['email', 'imap_smtp'])
                ->where(function ($q) use ($master_id) {
                    $q->where('master_id', $master_id)
                        ->orWhere('master_id', 0);
                })
                ->when($provider, function ($query) use ($provider) {
                    $query->where('provider', 'like', $provider . '%');
                })
                // ✅ REQUIRED for cursor pagination
                ->orderBy('connection_order', 'asc')
                ->orderBy('id', 'asc');

            // ✅ Cursor pagination
            $integrations = $integrationQuery->cursorPaginate(
                $limit,
                ['*'],
                'cursor'
            );

            $employee = Employee::select(
                DB::raw("TRIM(CONCAT(first_name, ' ', COALESCE(last_name, ''))) AS full_name"),
                'profile_picture',
                'active_gmail'
            )
                ->where('id', $master_id)
                ->first();

            $email_account = [];

            foreach ($integrations as $value) {
                $active_email = '';

                if (empty($employee->active_gmail)) {
                    $connected_integration = Integration::on('tenant')
                        ->whereIn('account_identifier', ['email', 'imap_smtp'])
                        ->where(function ($q) use ($master_id) {
                            $q->where('master_id', $master_id)
                                ->orWhere('master_id', 0);
                        })
                        ->whereNotNull('connected_account')
                        ->orderBy('id', 'asc')
                        ->first();

                    $active_email = $connected_integration->connected_account ?? '';
                } else {
                    $active_email = $employee->active_gmail;
                }

                $config = json_decode($value->value, true);
                $displayName = $employee->full_name;

                if (!empty($value->email_name)) {
                    $displayName = $value->email_name;
                } elseif ($value->provider === 'imap_smtp' && !empty($config['mail_from_name'])) {
                    $displayName = $config['mail_from_name'];
                }

                $email_account[] = [
                    'id'                 => $value->id,
                    'name'               => DynamicTranslator::auto_translate($displayName, $lang),
                    'image'              => '',
                    'provider'           => $value->provider,
                    'connection_order'   => $value->connection_order,
                    'connected_at'       => $value->connected_at,
                    'connected_account'  => $value->connected_account,
                    'account_identifier' => $value->account_identifier,
                    'isActive'           => $value->connected_account == $active_email ? 1 : 0,
                ];
            }

            return response()->json([
                'code'    => 200,
                'message' => DynamicTranslator::auto_translate(
                    'Email Lists retrieved successfully',
                    $lang
                ),
                'data' => $email_account,
                'meta' => [
                    'per_page'    => $integrations->perPage(),
                    'next_cursor' => optional($integrations->nextCursor())->encode(),
                    'prev_cursor' => optional($integrations->previousCursor())->encode(),
                    'has_more'    => $integrations->hasMorePages(),
                ],
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'code'    => 500,
                'message' => 'Failed to retrieve email lists: ' . $e->getMessage(),
                'data'    => null,
            ]);
        }
    }


    public function disconnectSelectedAcc(Request $request)
    {
        try {
            $master_id = auth()->user()->id;
            $connected_account = $request->connected_account;
            $integration = Integration::on('tenant')
                //   ->where('account_identifier','email')
                ->where('master_id', $master_id)
                ->where('connected_account', $connected_account)
                ->orderBy('connection_order', 'asc')
                ->get();
            foreach ($integration as $key => $value) {
                $value->delete();
            }
            return response()->json([
                'code'    => 200,
                'message' => "Selected account signed out successfully",
                'data' => null
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'code'    => 500,
                'message' => "Failed to sign out selected account: " . $e->getMessage(),
                'data' => null
            ]);
        }
    }

    public function signOutAllAccount(Request $request)
    {
        try {
            $master_id = auth()->user()->id;
            $integration = Integration::on('tenant')
                ->where('account_identifier', 'email')
                ->where('master_id', $master_id)
                ->where(function ($q) {
                    $q->where('provider', 'gmail')
                        ->orWhere('provider', 'like', 'gmail-%');
                })
                ->orderBy('connection_order', 'asc')
                ->get();
            foreach ($integration as $key => $value) {
                $value->delete();
            }
            return response()->json([
                'code'    => 200,
                'message' => "All accounts signed out successfully",
                'data' => null
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'code'    => 500,
                'message' => "Failed to sign out all accounts: " . $e->getMessage(),
                'data' => null
            ]);
        }
    }
    public function activateEmail(Request $request)
    {
        try {
            $master_id = auth()->user()->id;
            $email_id = $request->email_id;
            $integration = Integration::where('connected_account', $email_id)->where('account_identifier', 'email')->where('master_id', $master_id)->first();
            if (!empty($integration)) {
                $set_active_email =  Employee::where('id', $master_id)
                    ->update([
                        'active_gmail' => $email_id
                    ]);
                return response()->json([
                    'code'    => 200,
                    'message' => "Email account activated successfully",
                    'data' => null
                ]);
            } else {
                return response()->json([
                    'code'    => 404,
                    'message' => "Email account not found",
                    'data' => null
                ]);
            }
        } catch (\Exception $e) {
            return response()->json([
                'code'    => 500,
                'message' => "Failed to activate email account: " . $e->getMessage(),
                'data' => null
            ]);
        }
    }
}
