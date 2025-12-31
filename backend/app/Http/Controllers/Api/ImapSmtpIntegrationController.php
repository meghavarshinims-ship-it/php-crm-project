<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\Tenant\Integration;
use App\Http\Requests\ImapSmtpIntegrationRequest;

class ImapSmtpIntegrationController extends Controller
{
    /**
     * List custom IMAP/SMTP integrations.
     */
    public function index(Request $request)
    {
        $customSettings = Integration::where('provider', 'imap_smtp')
            ->where('key', 'config')
            ->where('master_id', Auth::id())
            ->get()
            ->map(function($item) {
                $config = json_decode($item->value, true);
                return array_merge($config, [
                    'id' => $item->id,
                    'provider' => 'custom',
                    'connected_account' => $item->connected_account,
                    'status' => $config['status'] ?? 'active',
                ]);
            });

        return response()->json([
            'success' => true,
            'message' => 'Custom IMAP/SMTP settings list fetched successfully',
            'data' => [
                'custom_integrations' => $customSettings
            ]
        ]);
    }

    /**
     * Save custom IMAP/SMTP integration.
     */
    public function store(ImapSmtpIntegrationRequest $request)
    {
        $config = $request->all();
        if (!isset($config['status'])) {
            $config['status'] = 'active';
        }
        
        $integration = Integration::create([
            'provider' => 'imap_smtp',
            'key' => 'config',
            'master_id' => Auth::id(),
            'value' => json_encode($config),
            'connected_account' => $request->mail_from_address,
            'connected_at' => now(),
            'last_sync_at' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Custom SMTP/IMAP settings saved successfully',
            'data' => array_merge($config, ['id' => $integration->id])
        ]);
    }

    /**
     * Update custom IMAP/SMTP integration.
     */
    public function update(ImapSmtpIntegrationRequest $request, $id)
    {
        $integration = Integration::where('id', $id)
            ->where('provider', 'imap_smtp')
            ->firstOrFail();

        $config = $request->all();
        // Ensure we preserve or update the status in the config blob
        $integration->value = json_encode($config);
        $integration->connected_account = $request->mail_from_address;
        $integration->last_sync_at = now();
        $integration->save();

        return response()->json([
            'success' => true,
            'message' => 'Custom SMTP/IMAP settings updated successfully',
            'data' => array_merge($config, ['id' => $integration->id])
        ]);
    }

    /**
     * Delete custom IMAP/SMTP integration.
     */
    public function destroy($id)
    {
        $integration = Integration::where('id', $id)
            ->where('provider', 'imap_smtp')
            ->firstOrFail();

        $integration->delete();

        return response()->json([
            'success' => true,
            'message' => 'Custom SMTP/IMAP settings deleted successfully'
        ]);
    }
}
