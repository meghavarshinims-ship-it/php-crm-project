<?php

namespace App\Services;

use Exception;

class SubdomainService
{
    public function createSubdomain(string $subdomain): bool
    {
        // This is a placeholder implementation
        // In production, you would integrate with your DNS provider's API
        // For example: Cloudflare, Route53, etc.

        try {
            if (app()->environment('local')) {
                // Example for a simple file-based approach (not recommended for production)
                $this->addToHostFileMac($subdomain);
            }

            // Or integrate with your DNS provider
            // $this->createDNSRecord($subdomain);

            return true;
        } catch (Exception $e) {
            throw new Exception("Failed to create subdomain: " . $e->getMessage());
        }
    }

    public function removeSubdomain(string $subdomain): void
    {
        try {
            // Cleanup subdomain
            $this->removeFromHostsFile($subdomain);
        } catch (Exception $e) {
            logger()->error("Failed to remove subdomain {$subdomain}: " . $e->getMessage());
        }
    }

    protected function addToHostsFileProduction(string $subdomain): void
    {
        // This is for development only
        // In production, use proper DNS management
        $domain = config('app.domain', 'localhost');
        $entry = "127.0.0.1 {$subdomain}.{$domain}\n";

        // This would require proper file permissions
        // file_put_contents('/etc/hosts', $entry, FILE_APPEND | LOCK_EX);



    }
    protected function addToHostFileMac(string $subdomain): void
    {
        $ip = '127.0.0.1';
        $domain = config('app.domain', 'localhost');
        $entry = "{$ip}    {$subdomain}.{$domain}";

        // Method 1: Using proc_open (most reliable)
        $command = sprintf(
            '/bin/echo %s | /usr/bin/tee -a /etc/hosts',
            escapeshellarg($entry)
        );

        $descriptorspec = [
            0 => ['pipe', 'r'],  // stdin
            1 => ['pipe', 'w'],  // stdout
            2 => ['pipe', 'w']   // stderr
        ];

        $process = proc_open($command, $descriptorspec, $pipes);

        if (is_resource($process)) {
            // Close stdin
            fclose($pipes[0]);

            // Read output
            $output = stream_get_contents($pipes[1]);
            $error = stream_get_contents($pipes[2]);

            fclose($pipes[1]);
            fclose($pipes[2]);

            $returnCode = proc_close($process);

            if ($returnCode === 0) {
                //echo "Successfully added: {$entry}\n";

            } else {
                //echo "Error: {$error}\n";

            }
        }


    }

    protected function removeFromHostsFile(string $subdomain): void
    {
        // Cleanup implementation
    }

    protected function createDNSRecord(string $subdomain): void
    {
        // Integrate with your DNS provider's API
        // Example for Cloudflare:
        /*
        $client = new \GuzzleHttp\Client();
        $response = $client->post('https://api.cloudflare.com/client/v4/zones/{zone_id}/dns_records', [
            'headers' => [
                'Authorization' => 'Bearer ' . config('services.cloudflare.token'),
                'Content-Type' => 'application/json'
            ],
            'json' => [
                'type' => 'CNAME',
                'name' => $subdomain,
                'content' => config('app.domain'),
                'ttl' => 1
            ]
        ]);
        */
    }
}
