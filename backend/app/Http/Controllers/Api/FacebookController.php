<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Company as MasterCompany;
use App\Models\Tenant\Company;
use App\Models\Tenant\Contact;
use App\Models\Tenant\EmailLog;
use App\Models\Tenant\Employee;
use App\Models\Tenant\Integration;
use App\Services\FacebookLeadService;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class FacebookController extends Controller
{
    public function getAuthUrl(Request $request)
    {
        $user = $request->user();
        $company = Company::first();
        $tenantIdentifier = $company->masterCompany->identifier;

        $state = base64_encode(json_encode([
            'tenant_id'   => $tenantIdentifier,
            'employee_id' => $user->id,
        ]));

        $authUrl = 'https://www.facebook.com/v19.0/dialog/oauth?' . http_build_query([
            'client_id'     => config('services.facebook.client_id'),
            'redirect_uri'  => config('services.facebook.redirect_uri'),
            'state'         => $state,
            'scope'         => config('services.facebook.scope'),
            'auth_type'     => 'rerequest',
        ]);

        return response()->json(['url' => $authUrl]);
    }


public function callback(Request $request)
{
    $code  = $request->get('code');
    $state = json_decode(base64_decode($request->get('state')), true);
 
    if (!$code || !$state) {
        return response()->json(['message' => 'Missing code or state'], 400);
    }
 
    $tenantIdentifier = $state['tenant_id'] ?? null;
    $employeeId       = $state['employee_id'] ?? null;
 
    // 🔹 Switch to tenant database
    $company = MasterCompany::where('identifier', $tenantIdentifier)->first();
    if (!$company) {
        return response()->json(['message' => 'Tenant not found: ' . $tenantIdentifier], 404);
    }
 
    Config::set('database.connections.tenant.database', $company->database_name);
    DB::purge('tenant');
    DB::reconnect('tenant');
 
    // 🔹 Exchange code → access token
    $tokenResponse = Http::withoutVerifying()->asForm()->post('https://graph.facebook.com/v19.0/oauth/access_token', [
        'client_id'     => config('services.facebook.client_id'),
        'client_secret' => config('services.facebook.client_secret'),
        'redirect_uri'  => config('services.facebook.redirect_uri'),
        'code'          => $code,
    ])->json();
 
    if (isset($tokenResponse['error'])) {
        return response()->json([
            'message' => 'Facebook OAuth error: ' . ($tokenResponse['error']['message'] ?? 'Unknown error')
        ], 422);
    }
 
    $accessToken    = $tokenResponse['access_token'];
    $appSecretProof = hash_hmac('sha256', $accessToken, config('services.facebook.client_secret'));
 
    // 🔹 Get Facebook user basic details
    $userResponse = Http::withoutVerifying()->withToken($accessToken)->get('https://graph.facebook.com/v19.0/me', [
        'fields'          => 'id,name,email',
        'appsecret_proof' => $appSecretProof,
    ])->json();
 
    if (isset($userResponse['error'])) {
        return response()->json([
            'message' => 'Failed to fetch Facebook user: ' . ($userResponse['error']['message'] ?? 'Unknown error')
        ], 422);
    }
 
    // 🔹 Get pages the user manages (secure with appsecret_proof)
    $pagesResponse = Http::withoutVerifying()->withToken($accessToken)->get('https://graph.facebook.com/v19.0/me/accounts', [
        'fields'          => 'id,name,access_token,category,link,picture{url}',
        'appsecret_proof' => $appSecretProof,
    ])->json();
 
    if (isset($pagesResponse['error'])) {
        return response()->json([
            'message' => 'Failed to fetch user pages: ' . ($pagesResponse['error']['message'] ?? 'Unknown error')
        ], 422);
    }
 
    $pages     = $pagesResponse['data'] ?? [];
    $leadForms = [];
 
    // 🔹 Fetch leadgen forms for each page
    foreach ($pages as &$page) {
        $pageAccessToken = $page['access_token'];
        $pageSecretProof = hash_hmac('sha256', $pageAccessToken, config('services.facebook.client_secret'));
 
        $leadFormsResponse = Http::withoutVerifying()->withToken($pageAccessToken)->get(
            "https://graph.facebook.com/v19.0/{$page['id']}/leadgen_forms",
            [
                'fields'          => 'id,name',
                'appsecret_proof' => $pageSecretProof,
            ]
        )->json();
 
        if (!isset($leadFormsResponse['error'])) {
            $pageLeadForms = $leadFormsResponse['data'] ?? [];
            $leadForms     = array_merge($leadForms, $pageLeadForms);
 
            // Set up leadgen webhook if forms exist
            if (!empty($pageLeadForms)) {
                $this->setupLeadgenWebhook($page['id'], $pageAccessToken, $tenantIdentifier, $employeeId);
            }
        }
    }
 
    // 🔹 Save tenant-specific integration
    Integration::on('tenant')->updateOrCreate(
        [
            'provider'  => 'facebook',
            'key'       => 'config',
            'master_id' => $employeeId,
        ],
        [
            'value' => json_encode([
                'facebook_user_id' => $userResponse['id'],
                'facebook_email'   => $userResponse['email'] ?? null,
                'facebook_name'    => $userResponse['name'],
                'access_token'     => $accessToken,
                'expires_at'       => now()->addSeconds($tokenResponse['expires_in'] ?? 0),
                'pages'            => $pages,
                'lead_forms'       => $leadForms,
                'connected_at'     => now(),
            ]),
            'connected_at' => now(),
        ]
    );
 
    // 🔹 Setup page webhooks
    foreach ($pages as $page) {
        $this->setupPageWebhook($page['id'], $page['access_token'], $tenantIdentifier, $employeeId);
    }
 
    // 🔹 Redirect to frontend integration page
    $url = rtrim(config('app.frontend_url'), '/') . "/$tenantIdentifier/integrations";
    return redirect($url);
}
    /**
     * Set up webhook for Facebook page
     */
    private function setupPageWebhook($pageId, $pageAccessToken, $tenantIdentifier, $employeeId)
    {
        try {
            $webhookUrl = route('facebook.webhook');
            
            // Subscribe to page events including leadgen
            $response = Http::post("https://graph.facebook.com/v19.0/{$pageId}/subscribed_apps", [
                'access_token' => $pageAccessToken,
                'subscribed_fields' => 'messages,message_deliveries,message_reads,messaging_optins,messaging_postbacks,leadgen',
            ]);

            $result = $response->json();

            if (isset($result['error'])) {
                Log::error('Facebook webhook setup failed: ' . ($result['error']['message'] ?? 'Unknown error'));
            }

            return $result;

        } catch (\Exception $e) {
            Log::error('Facebook webhook setup exception: ' . $e->getMessage());
            return null;
        }
    }

    /**
     * Set up leadgen webhook specifically
     */
    private function setupLeadgenWebhook($pageId, $pageAccessToken, $tenantIdentifier, $employeeId)
    {
        try {
            $response = Http::post("https://graph.facebook.com/v19.0/{$pageId}/subscribed_apps", [
                'access_token' => $pageAccessToken,
                'subscribed_fields' => 'leadgen',
            ]);

            $result = $response->json();

            if (isset($result['error'])) {
                Log::error('Facebook leadgen webhook setup failed: ' . ($result['error']['message'] ?? 'Unknown error'));
            }

            return $result;

        } catch (\Exception $e) {
            Log::error('Facebook leadgen webhook setup exception: ' . $e->getMessage());
            return null;
        }
    }

    public function webhook(Request $request)
    {
        //Facebook webhook verification
        if ($request->has('hub_mode') && $request->get('hub_mode') === 'subscribe') {
            $verifyToken = config('services.facebook.verify_token');
            
            if ($request->get('hub_verify_token') === $verifyToken) {
                return response($request->get('hub_challenge'), 200);
            }
            
            return response('Verification token mismatch', 403);
        }

        //Process webhook events
        $entries = $request->input('entry', []);

        foreach ($entries as $entry) {
            $pageId = $entry['id'] ?? null;
            $changes = $entry['changes'] ?? [];
            $messaging = $entry['messaging'] ?? [];

            // Process messaging events
            foreach ($messaging as $event) {
                $this->processMessagingEvent($event, $pageId);
            }

            // Process leadgen events using the service
            foreach ($changes as $change) {
                if ($change['field'] === 'leadgen') {
                    $this->processLeadgenEvent($change, $pageId);
                }
            }
        }

        return response()->json(['message' => 'Webhook processed']);
    }
    /**
     * Process Facebook messaging events
     */
    private function processMessagingEvent($event, $pageId)
    {
        try {
            // Find integration by page ID
            $integration = Integration::on('tenant')
                ->where('provider', 'facebook')
                ->whereRaw('JSON_CONTAINS(JSON_EXTRACT(value, "$.pages"), ?)', [json_encode(['id' => $pageId])])
                ->first();

            if (!$integration) {
                return;
            }

            $config = json_decode($integration->value, true);
            $employeeId = $integration->master_id;

            // Handle different message types
            if (isset($event['message'])) {
                $this->handleMessage($event, $pageId, $employeeId, $config);
            } elseif (isset($event['postback'])) {
                $this->handlePostback($event, $pageId, $employeeId, $config);
            } elseif (isset($event['delivery'])) {
                $this->handleDelivery($event, $pageId, $employeeId, $config);
            } elseif (isset($event['read'])) {
                $this->handleRead($event, $pageId, $employeeId, $config);
            }

        } catch (\Exception $e) {
            Log::error('Facebook messaging event processing error: ' . $e->getMessage());
        }
    }

    /**
     * Handle incoming messages
     */
    private function handleMessage($event, $pageId, $employeeId, $config)
    {
        $senderId = $event['sender']['id'];
        $message = $event['message'];
        
        // Get sender profile info
        $senderProfile = $this->getFacebookUserProfile($senderId, $config['access_token']);

        // Find or create contact
        $contact = Contact::firstOrCreate(
            ['facebook_id' => $senderId],
            [
                'name' => $senderProfile['name'] ?? 'Facebook User',
                'email' => $senderProfile['email'] ?? null,
                'phone' => $senderProfile['phone'] ?? null,
            ]
        );

        // Create message log
        EmailLog::create([
            'agent_id'    => $employeeId,
            'contact_id'  => $contact->id,
            'to_email'    => $config['facebook_email'],
            'from_email'  => $senderProfile['email'] ?? $senderId,
            'subject'     => 'Facebook Message',
            'body'        => $message['text'] ?? '[Media Message]',
            'message_id'  => $message['mid'] ?? null,
            'thread_id'   => $senderId, // Use sender ID as thread ID
            'provider'    => 'facebook',
            'status'      => 'received',
            'received_at' => now(),
        ]);

        // Update contact last contacted
        $contact->update([
            "last_contacted_at" => now()
        ]);
    }

    /**
     * Handle postbacks
     */
    private function handlePostback($event, $pageId, $employeeId, $config)
    {
        // Handle postback events (button clicks, etc.)
        $senderId = $event['sender']['id'];
        $postback = $event['postback'];
        
        Log::info('Facebook postback received', [
            'sender_id' => $senderId,
            'payload' => $postback['payload'] ?? null,
            'title' => $postback['title'] ?? null,
        ]);
    }

    /**
     * Handle message deliveries
     */
    private function handleDelivery($event, $pageId, $employeeId, $config)
    {
        // Update message status to delivered
        $mids = $event['delivery']['mids'] ?? [];
        
        foreach ($mids as $mid) {
            EmailLog::where('message_id', $mid)
                ->where('provider', 'facebook')
                ->update(['status' => 'delivered']);
        }
    }

    /**
     * Handle message reads
     */
    private function handleRead($event, $pageId, $employeeId, $config)
    {
        // Update message status to read
        $watermark = $event['read']['watermark'] ?? null;
        
        // You can implement read receipt handling here
    }

    /**
     * Get Facebook user profile
     */
    private function getFacebookUserProfile($userId, $accessToken)
    {
        try {
            $response = Http::get("https://graph.facebook.com/v19.0/{$userId}", [
                'access_token' => $accessToken,
                'fields' => 'name,email,first_name,last_name,profile_pic'
            ]);

            return $response->json();
        } catch (\Exception $e) {
            Log::error('Failed to fetch Facebook user profile: ' . $e->getMessage());
            return [];
        }
    }

    /**
     * Send Facebook message
     */
    public function sendMessage(Request $request)
    {
        $user = $request->user();
        $recipientId = $request->input('recipient_id');
        $message = $request->input('message');

        $integration = Integration::on('tenant')
            ->where('provider', 'facebook')
            ->where('master_id', $user->id)
            ->first();

        if (!$integration) {
            return response()->json(['message' => 'Facebook integration not found'], 404);
        }

        $config = json_decode($integration->value, true);
        $pageAccessToken = $this->getPageAccessToken($config, $request->input('page_id'));

        if (!$pageAccessToken) {
            return response()->json(['message' => 'Page access token not found'], 400);
        }

        $response = Http::post("https://graph.facebook.com/v19.0/me/messages", [
            'access_token' => $pageAccessToken,
            'recipient' => ['id' => $recipientId],
            'message' => ['text' => $message],
        ]);

        $result = $response->json();

        if (isset($result['error'])) {
            return response()->json([
                'message' => 'Failed to send message: ' . ($result['error']['message'] ?? 'Unknown error')
            ], 422);
        }

        // Log the sent message
        $contact = Contact::where('facebook_id', $recipientId)->first();

        EmailLog::create([
            'agent_id'    => $user->id,
            'contact_id'  => $contact?->id,
            'to_email'    => $recipientId,
            'from_email'  => $config['facebook_email'],
            'subject'     => 'Facebook Message',
            'body'        => $message,
            'message_id'  => $result['message_id'] ?? null,
            'thread_id'   => $recipientId,
            'provider'    => 'facebook',
            'status'      => 'sent',
            'sent_at'     => now(),
        ]);

        return response()->json(['message' => 'Message sent successfully', 'data' => $result]);
    }
    /**
     * Process Facebook lead generation events
     */
    private function processLeadgenEvent($change, $pageId)
    {
        try {
            $leadId = $change['value']['leadgen_id'] ?? null;
            
            if (!$leadId) {
                return;
            }

            // Find integration by page ID
            $integration = Integration::on('tenant')
                ->where('provider', 'facebook')
                ->whereRaw('JSON_CONTAINS(JSON_EXTRACT(value, "$.pages"), ?)', [json_encode(['id' => $pageId])])
                ->first();

            if (!$integration) {
                Log::warning("No integration found for page: " . $pageId);
                return;
            }

            $config = json_decode($integration->value, true);
            $accessToken = $this->getPageAccessToken($config, $pageId);

            if (!$accessToken) {
                Log::warning("No access token found for page: " . $pageId);
                return;
            }

            // Use FacebookLeadService to process the lead
            $leadService = new FacebookLeadService($integration->master_id, $pageId);
            
            // Fetch lead details
            $leadDetails = $this->fetchLeadDetails($leadId, $accessToken);

            if ($leadDetails) {
                // Use the PUBLIC method to process the lead
                $leadService->processFacebookLead($leadDetails, $leadDetails['form_id'] ?? null);
            }

        } catch (\Exception $e) {
            Log::error('Facebook leadgen event processing error: ' . $e->getMessage());
        }
    }

    /**
     * Fetch detailed lead information from Facebook Graph API
     */
    private function fetchLeadDetails($leadId, $accessToken)
    {
        try {
            $response = Http::get("https://graph.facebook.com/v19.0/{$leadId}", [
                'access_token' => $accessToken,
                'fields' => 'id,created_time,form_id,field_data,page_id,ad_id,adset_id,campaign_id'
            ]);

            $leadData = $response->json();

            if (isset($leadData['error'])) {
                Log::error('Failed to fetch lead details: ' . ($leadData['error']['message'] ?? 'Unknown error'));
                return null;
            }

            return $leadData;

        } catch (\Exception $e) {
            Log::error('Facebook lead details fetch error: ' . $e->getMessage());
            return null;
        }
    }

    /**
     * Get Facebook leads via API (manual sync) - USING SERVICE
     */
    public function getLeads(Request $request)
    {
        $user = $request->user();
        $pageId = $request->input('page_id');
        $formId = $request->input('form_id');

        try {
            $leadService = new FacebookLeadService($user->id, $pageId);
            
            if ($formId) {
                // Fetch leads from specific form using the PUBLIC method
                $leads = $leadService->fetchLeadsFromForm($formId);
            } else {
                // Fetch all leads
                $leads = $leadService->fetchLeads();
            }

            return response()->json([
                'message' => 'Leads fetched successfully',
                'data' => [
                    'leads' => $leads,
                    'total' => count($leads),
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Facebook leads fetch error: ' . $e->getMessage());
            return response()->json(['message' => 'Failed to fetch leads: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Get available lead forms - USING SERVICE
     */
    public function getLeadForms(Request $request)
    {
        $user = $request->user();
        $pageId = $request->input('page_id');

        try {
            $leadService = new FacebookLeadService($user->id, $pageId);
            $forms = $leadService->getLeadForms($pageId);

            return response()->json([
                'message' => 'Lead forms fetched successfully',
                'data' => $forms
            ]);

        } catch (\Exception $e) {
            Log::error('Facebook lead forms fetch error: ' . $e->getMessage());
            return response()->json(['message' => 'Failed to fetch lead forms: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Get page access token from integration config
     */
    private function getPageAccessToken($config, $pageId = null)
    {
        $pages = $config['pages'] ?? [];
        
        if ($pageId) {
            foreach ($pages as $page) {
                if ($page['id'] === $pageId) {
                    return $page['access_token'];
                }
            }
        }
        
        // Return first page's token if no specific page requested
        return $pages[0]['access_token'] ?? $config['access_token'] ?? null;
    }

    public function getFacebookIntegration(Request $request)
    {
        $user = $request->user();

        $integration = Integration::where('provider', 'facebook')
            ->where('master_id', $user->id)
            ->first();

        return response()->json([
            "code"    => 200,
            "message" => "Facebook integration fetched successfully",
            "data"    => $integration,
            "user"    => $user,
        ]);
    }

    public function deleteFacebookIntegration(Request $request)
    {
        $user = $request->user();

        $integration = Integration::on('tenant')
            ->where('provider', 'facebook')
            ->where('master_id', $user->id)
            ->first();

        if (!$integration) {
            return response()->json([
                "code"    => 404,
                "message" => "Facebook integration not found",
            ], 404);
        }

        $config = json_decode($integration->value, true);
        $pages = $config['pages'] ?? [];

        try {
            // Remove webhooks from pages
            foreach ($pages as $page) {
                $this->removePageWebhook($page['id'], $page['access_token']);
            }
        } catch (\Throwable $e) {
            Log::warning("Failed to remove Facebook webhooks: " . $e->getMessage());
        }

        $integration->delete();

        return response()->json([
            "code"    => 200,
            "message" => "Facebook integration deleted successfully",
        ]);
    }

    /**
     * Remove webhook from Facebook page
     */
    private function removePageWebhook($pageId, $pageAccessToken)
    {
        try {
            $response = Http::delete("https://graph.facebook.com/v19.0/{$pageId}/subscribed_apps", [
                'access_token' => $pageAccessToken,
            ]);

            return $response->json();
        } catch (\Exception $e) {
            Log::error('Facebook webhook removal failed: ' . $e->getMessage());
            return null;
        }
    }

}