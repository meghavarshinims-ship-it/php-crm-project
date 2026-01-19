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
            
            // Provide user-friendly error messages
            $userMessage = "IMAP Connection Failed: ";
            
            if (stripos($error, 'login') !== false || stripos($error, 'authentication') !== false || stripos($error, 'password') !== false) {
                $userMessage .= "Invalid username or password. Please check your IMAP credentials.";
            } elseif (stripos($error, 'too many') !== false) {
                $userMessage .= "Too many failed login attempts. Please wait 15-30 minutes and try again.";
            } elseif (stripos($error, 'connection') !== false || stripos($error, 'connect') !== false) {
                $userMessage .= "Cannot connect to IMAP server. Please check the host and port settings.";
            } elseif (stripos($error, 'certificate') !== false || stripos($error, 'ssl') !== false || stripos($error, 'tls') !== false) {
                $userMessage .= "SSL/TLS certificate error. Please verify your encryption settings.";
            } else {
                $userMessage .= $error;
            }
            
            throw new \Exception($userMessage);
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
            $error = $e->getMessage();
            $userMessage = "SMTP Connection Failed: ";
            
            if (stripos($error, 'authentication') !== false || stripos($error, 'login') !== false || stripos($error, 'password') !== false || stripos($error, '535') !== false) {
                $userMessage .= "Invalid username or password. Please check your SMTP credentials.";
            } elseif (stripos($error, 'connection') !== false || stripos($error, 'connect') !== false || stripos($error, 'refused') !== false) {
                $userMessage .= "Cannot connect to SMTP server. Please check the host and port settings.";
            } elseif (stripos($error, 'certificate') !== false || stripos($error, 'ssl') !== false || stripos($error, 'tls') !== false) {
                $userMessage .= "SSL/TLS certificate error. Please verify your encryption settings.";
            } elseif (stripos($error, 'timeout') !== false) {
                $userMessage .= "Connection timeout. Please check your network or try again later.";
            } else {
                $userMessage .= $error;
            }
            
            throw new \Exception($userMessage);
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

        $email = $config['mail_from_address'];
        $alreadyConnected = Integration::on('tenant')
            ->where('connected_account', $email)
            ->exists();

        if ($alreadyConnected) {
            return response()->json([
                'success' => false,
                'message' => 'This email address is already connected. Please use a different email address.'
            ], 422);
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
            'connected_account' => $email,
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
        $email = $config['mail_from_address'];

        // Check if this email is already connected (excluding current integration)
        $alreadyConnected = Integration::on('tenant')
            ->where('connected_account', $email)
            ->where('id', '!=', $id)
            ->exists();

        if ($alreadyConnected) {
            return response()->json([
                'success' => false,
                'message' => 'This email address is already connected. Please use a different email address.'
            ], 422);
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
     * Test SMTP/IMAP connection by sending a test email.
     */
    public function testConnection(Request $request)
    {
        // If ID is provided, fetch from database
        if ($request->filled('id')) {
            $integration = Integration::where('id', $request->id)
                ->where('provider', 'imap_smtp')
                ->firstOrFail();
            
            $config = json_decode($integration->value, true);
        } else {
            // Otherwise use the provided config (for testing before save)
            $config = $request->all();
        }

        try {
            // Validate IMAP connection
            $this->validateImapConnection($config);
            
            // Validate SMTP connection
            $this->validateSmtpConnection($config);

            // Send test email
            $testEmail = $config['mail_from_address'];
            $senderName = $config['mail_from_name'];

            // Temporarily configure mail settings
            config([
                'mail.mailers.smtp.transport' => 'smtp',
                'mail.mailers.smtp.host' => $config['mail_host'],
                'mail.mailers.smtp.port' => $config['mail_port'],
                'mail.mailers.smtp.encryption' => $config['mail_encryption'] === 'tls' ? 'tls' : ($config['mail_encryption'] === 'ssl' ? 'ssl' : null),
                'mail.mailers.smtp.username' => $config['mail_username'],
                'mail.mailers.smtp.password' => $config['mail_password'],
                'mail.from.address' => $config['mail_from_address'],
                'mail.from.name' => $senderName,
            ]);

            // Send test email
            \Mail::raw('This is a test email from your SMTP/IMAP configuration. If you received this, your settings are working correctly!', function ($message) use ($testEmail, $senderName) {
                $message->to($testEmail)
                    ->subject('Test Email - SMTP/IMAP Configuration');
            });

            return response()->json([
                'success' => true,
                'message' => 'Test email sent successfully! Please check your inbox at ' . $testEmail
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Test failed: ' . $e->getMessage()
            ], 422);
        }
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
