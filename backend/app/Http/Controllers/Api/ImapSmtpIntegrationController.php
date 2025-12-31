<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\Tenant\Integration;
use App\Http\Requests\ImapSmtpIntegrationRequest;
use Symfony\Component\Mailer\Transport\Dsn;
use Symfony\Component\Mailer\Transport\Smtp\EsmtpTransport;

class ImapSmtpIntegrationController extends Controller
{
    /**
     * Validate IMAP connection.
     */
    private function validateImapConnection(array $config)
    {
        $encryption = $config['imap_encryption'] === 'ssl' ? '/ssl/novalidate-cert' : '/novalidate-cert';
        $mboxString = "{" . $config['imap_host'] . ":" . $config['imap_port'] . "/imap" . $encryption . "}INBOX";

        $mbox = @imap_open($mboxString, $config['imap_username'], $config['imap_password'], OP_HALFOPEN, 1);
        
        if (!$mbox) {
            $error = imap_last_error();
            // Clear errors to prevent them from leaking to subsequent calls
            imap_errors();
            imap_alerts();
            throw new \Exception("IMAP Connection Failed: " . $error);
        }

        imap_close($mbox);
        return true;
    }

    /**
     * Validate SMTP connection.
     */
    private function validateSmtpConnection(array $config)
    {
        try {
            $scheme = $config['mail_encryption'] === 'ssl' ? 'smtps' : 'smtp';
            $dsn = sprintf('%s://%s:%s@%s:%s', 
                $scheme,
                urlencode($config['mail_username']),
                urlencode($config['mail_password']),
                $config['mail_host'],
                $config['mail_port']
            );
            
            $transport = \Symfony\Component\Mailer\Transport::fromDsn($dsn);
            
            // For EsmtpTransport we can call start()
            if (method_exists($transport, 'start')) {
                $transport->start();
                $transport->stop();
            }
            
            return true;
        } catch (\Exception $e) {
            throw new \Exception("SMTP Connection Failed: " . $e->getMessage());
        }
    }
    /**
     * List custom IMAP/SMTP integrations.
     */
    public function index(Request $request)
    {
        $customSettings = Integration::where('provider', 'imap_smtp')
            ->where('key', 'config')
            ->get()
            ->map(function($item) {
                $config = json_decode($item->value, true);
                return array_merge($config, [
                    'id' => $item->id,
                    'provider' => $item->provider,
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

        try {
            $this->validateImapConnection($config);
            $this->validateSmtpConnection($config);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 422);
        }
        
        $integration = Integration::create([
            'provider' => 'imap_smtp',
            'key' => 'config',
            'master_id' => 0,
            'value' => json_encode($config),
            'connected_account' => $request->mail_from_address,
            'account_identifier' => 'imap_smtp',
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

        try {
            $this->validateImapConnection($config);
            $this->validateSmtpConnection($config);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 422);
        }

        // Ensure we preserve or update the status in the config blob
        $integration->value = json_encode($config);
        $integration->connected_account = $request->mail_from_address;
        $integration->account_identifier = 'imap_smtp';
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
