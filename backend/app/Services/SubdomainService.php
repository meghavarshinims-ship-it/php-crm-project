<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\File;
use Exception;

class SubdomainService
{
    protected string $cpanelUrl;
    protected string $cpanelUser;
    protected string $cpanelPassword;
    protected string $mainDomain;
    protected bool $isProduction;

    public function __construct()
    {
        $this->isProduction = $this->isProductionEnvironment();
        $this->mainDomain = config('app.domain', 'localhost');

        if ($this->isProduction) {
            $this->cpanelUrl = config('cpanel.url');
            $this->cpanelUser = config('cpanel.username');
            $this->cpanelPassword = config('cpanel.password');
        }
    }

    /**
     * Determine if we're in production environment (cPanel)
     */
    protected function isProductionEnvironment(): bool
    {
        return config('app.env') === 'production';
    }

    /**
     * Check if we're on shared hosting
     */
    protected function isSharedHosting(): bool
    {
        // Check for common shared hosting indicators
        return !empty(getenv('CPANEL_USER')) ||
               strpos(getcwd(), '/public_html/') !== false ||
               file_exists('/usr/local/cpanel');
    }

    public function createSubdomain(string $subdomain): array
    {
        if ($this->isProduction) {
            return $this->createSubdomainProduction($subdomain);
        } else {
            return $this->createSubdomainLocal($subdomain);
        }
    }

    /**
     * Create subdomain locally (development environment)
     */
    protected function createSubdomainLocal(string $subdomain): array
    {
        try {
            \Log::info("Creating local subdomain: {$subdomain}");



            //Add to hosts file (optional, requires admin privileges)
            if (config('cpanel.local.create_subdomain_files', true)) {
                $this->addToHostFileMac($subdomain);
            }

            $localDomain = config('cpanel.local.subdomain_domain', 'localhost');
            $subdomainUrl = "http://{$subdomain}.{$localDomain}";

            \Log::info("Local subdomain created successfully", [
                'subdomain' => $subdomain,
                'url' => $subdomainUrl
            ]);

            return [
                'subdomain' => $subdomain,
                'full_domain' => $subdomain . '.' . $localDomain,
                'document_root' => $this->getLocalSubdomainPath($subdomain),
                'url' => $subdomainUrl,
                'environment' => 'local',
                'method' => 'file_simulation'
            ];

        } catch (Exception $e) {
            throw new Exception("Failed to create local subdomain: " . $e->getMessage());
        }
    }

    /**
     * Create subdomain on production using cPanel API
     */
    protected function createSubdomainProduction(string $subdomain): array
    {
        try {
            \Log::info("Creating production subdomain via cPanel: {$subdomain}");

            // Create subdomain via cPanel API
            $response = Http::withBasicAuth($this->cpanelUser, $this->cpanelPassword)
                ->timeout(config('cpanel.timeout', 30))
                ->get($this->cpanelUrl . '/execute/SubDomain/addsubdomain', [
                    'domain' => $subdomain,
                    'rootdomain' => $this->mainDomain,
                    'dir' => config('cpanel.production.subdomain_document_root', 'public_html/')
                ]);

            if (!$response->successful()) {
                throw new Exception("Failed to create subdomain via cPanel: " . $response->body());
            }

            $result = $response->json();
            if (!$result['status']) {
                throw new Exception("cPanel subdomain creation failed: " . ($result['errors'][0] ?? 'Unknown error'));
            }

            // Setup subdomain files after creation if enabled
            if (config('cpanel.production.auto_setup_subdomain_files', true)) {
                $this->setupSubdomainFilesProduction($subdomain);
            }

            $subdomainUrl = "https://{$subdomain}.{$this->mainDomain}";

            \Log::info("Production subdomain created successfully", [
                'subdomain' => $subdomain,
                'url' => $subdomainUrl
            ]);

            return [
                'subdomain' => $subdomain,
                'full_domain' => $subdomain . '.' . $this->mainDomain,
                'document_root' => config('cpanel.production.subdomain_document_root_prefix', 'public_html/') . $subdomain,
                'url' => $subdomainUrl,
                'environment' => 'production',
                'method' => 'cpanel_api'
            ];

        } catch (Exception $e) {
            throw new Exception("Failed to create production subdomain: " . $e->getMessage());
        }
    }

    public function removeSubdomain(string $subdomain): void
    {
        if ($this->isProduction) {
            $this->removeSubdomainProduction($subdomain);
        } else {
            $this->removeSubdomainLocal($subdomain);
        }
    }

    /**
     * Remove subdomain locally
     */
    protected function removeSubdomainLocal(string $subdomain): void
    {
        try {
            \Log::info("Removing local subdomain: {$subdomain}");

            // Remove local subdomain files
            $subdomainPath = $this->getLocalSubdomainPath($subdomain);

            if (File::exists($subdomainPath)) {
                File::deleteDirectory($subdomainPath);
                \Log::info("Local subdomain files removed: {$subdomain}");
            }

            // Remove from hosts file
            $this->removeFromHostsFile($subdomain);

        } catch (Exception $e) {
            logger()->error("Failed to remove local subdomain {$subdomain}: " . $e->getMessage());
        }
    }

    /**
     * Remove subdomain on production
     */
    protected function removeSubdomainProduction(string $subdomain): void
    {
        try {
            \Log::info("Removing production subdomain via cPanel: {$subdomain}");

            $response = Http::withBasicAuth($this->cpanelUser, $this->cpanelPassword)
                ->timeout(config('cpanel.timeout', 30))
                ->get($this->cpanelUrl . '/execute/SubDomain/delsubdomain', [
                    'domain' => $subdomain . '.' . $this->mainDomain
                ]);

            if (!$response->successful()) {
                logger()->error("Failed to delete subdomain via cPanel: " . $response->body());
                return;
            }

            $result = $response->json();
            if (!$result['status']) {
                logger()->error("cPanel subdomain deletion failed: " . ($result['errors'][0] ?? 'Unknown error'));
            } else {
                \Log::info("Production subdomain removed successfully: {$subdomain}");
            }

        } catch (Exception $e) {
            logger()->error("Failed to remove production subdomain {$subdomain}: " . $e->getMessage());
        }
    }

    public function subdomainExists(string $subdomain): bool
    {
        if ($this->isProduction) {
            return $this->subdomainExistsProduction($subdomain);
        } else {
            return $this->subdomainExistsLocal($subdomain);
        }
    }

    protected function subdomainExistsLocal(string $subdomain): bool
    {
        $subdomainPath = $this->getLocalSubdomainPath($subdomain);
        return File::exists($subdomainPath);
    }

    protected function subdomainExistsProduction(string $subdomain): bool
    {
        try {
            $subdomains = $this->listSubdomains();

            foreach ($subdomains as $sub) {
                if (isset($sub['domain']) && $sub['domain'] === $subdomain . '.' . $this->mainDomain) {
                    return true;
                }
            }

            return false;

        } catch (Exception $e) {
            logger()->error("Failed to check subdomain existence: " . $e->getMessage());
            return false;
        }
    }

    public function listSubdomains(): array
    {
        if ($this->isProduction) {
            return $this->listSubdomainsProduction();
        } else {
            return $this->listSubdomainsLocal();
        }
    }

    protected function listSubdomainsLocal(): array
    {
        try {
            $subdomainsPath = config('cpanel.local.subdomain_storage_path', storage_path('app/subdomains'));

            if (!File::exists($subdomainsPath)) {
                return [];
            }

            $directories = File::directories($subdomainsPath);
            $subdomains = [];

            foreach ($directories as $dir) {
                $subdomain = basename($dir);
                $localDomain = config('cpanel.local.subdomain_domain', 'localhost');
                $subdomains[] = [
                    'domain' => $subdomain . '.' . $localDomain,
                    'subdomain' => $subdomain,
                    'document_root' => $dir,
                    'environment' => 'local',
                    'url' => "http://{$subdomain}.{$localDomain}"
                ];
            }

            return $subdomains;

        } catch (Exception $e) {
            logger()->error("Failed to list local subdomains: " . $e->getMessage());
            return [];
        }
    }

    protected function listSubdomainsProduction(): array
    {
        try {
            $response = Http::withBasicAuth($this->cpanelUser, $this->cpanelPassword)
                ->timeout(config('cpanel.timeout', 30))
                ->get($this->cpanelUrl . '/execute/SubDomain/listsubdomains');

            if ($response->successful()) {
                $result = $response->json()['data'] ?? [];

                // Add environment info to each subdomain
                return array_map(function($subdomain) {
                    $subdomain['environment'] = 'production';
                    return $subdomain;
                }, $result);
            }

            return [];

        } catch (Exception $e) {
            logger()->error("Failed to list production subdomains: " . $e->getMessage());
            return [];
        }
    }

    /**
     * Create local subdomain files for development
     */
    protected function createLocalSubdomainFiles(string $subdomain): void
    {
        $subdomainPath = $this->getLocalSubdomainPath($subdomain);

        // Create directory structure for local testing
        if (!File::exists($subdomainPath)) {
            File::makeDirectory($subdomainPath, 0755, true);
        }

        // Create a simple index file for testing
        $indexContent = $this->generateLocalIndexFile($subdomain);
        File::put($subdomainPath . '/index.php', $indexContent);

        // Create .htaccess for Laravel routing (if needed)
        $htaccessContent = $this->generateLocalHtaccessFile();
        File::put($subdomainPath . '/.htaccess', $htaccessContent);

        \Log::info("Local subdomain files created", [
            'subdomain' => $subdomain,
            'path' => $subdomainPath
        ]);
    }

    /**
     * Generate index.php content for local subdomain
     */
    protected function generateLocalIndexFile(string $subdomain): string
    {
        $localDomain = config('cpanel.local.subdomain_domain', 'localhost');
        $appName = config('app.name', 'Laravel App');

        return "<?php
/**
 * Local Subdomain: {$subdomain}
 * Generated: " . now()->toDateTimeString() . "
 */

echo '<!DOCTYPE html>
<html>
<head>
    <title>{$subdomain} - Local Development</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 40px; background: #f5f5f5; }
        .container { background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .header { color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px; }
        .info { background: #e8f4fd; padding: 15px; border-radius: 5px; margin: 20px 0; }
        .success { color: #27ae60; }
        .code { background: #2c3e50; color: #ecf0f1; padding: 15px; border-radius: 5px; font-family: monospace; }
    </style>
</head>
<body>
    <div class=\"container\">
        <h1 class=\"header\">🚀 Subdomain: {$subdomain}</h1>
        <div class=\"info\">
            <h3 class=\"success\">✅ Local Development Subdomain Active</h3>
            <p><strong>Subdomain:</strong> {$subdomain}</p>
            <p><strong>Full Domain:</strong> {$subdomain}.{$localDomain}</p>
            <p><strong>Environment:</strong> Local Development</p>
            <p><strong>Application:</strong> {$appName}</p>
            <p><strong>Timestamp:</strong> " . now()->toDateTimeString() . "</p>
        </div>

        <h3>Quick Start</h3>
        <p>This subdomain is working in local development mode. You can now:</p>
        <ul>
            <li>Configure your application to handle this subdomain</li>
            <li>Set up tenant-specific routing</li>
            <li>Test multi-tenant functionality</li>
        </ul>

        <div class=\"code\">
            // Example: Detect current subdomain in Laravel<br>
            \$subdomain = request()->getHost();<br>
            // {$subdomain}.{$localDomain}
        </div>
    </div>
</body>
</html>';
?>";
    }

    /**
     * Generate .htaccess content for local subdomain
     */
    protected function generateLocalHtaccessFile(): string
    {
        return "<IfModule mod_rewrite.c>
    <IfModule mod_negotiation.c>
        Options -MultiViews -Indexes
    </IfModule>

    RewriteEngine On

    # Handle Authorization Header
    RewriteCond %{HTTP:Authorization} .
    RewriteRule .* - [E=HTTP_AUTHORIZATION:%{HTTP:Authorization}]

    # Redirect Trailing Slashes If Not A Folder...
    RewriteCond %{REQUEST_FILENAME} !-d
    RewriteCond %{REQUEST_URI} (.+)/$
    RewriteRule ^ %1 [L,R=301]

    # Send Requests To Front Controller...
    RewriteCond %{REQUEST_FILENAME} !-d
    RewriteCond %{REQUEST_FILENAME} !-f
    RewriteRule ^ index.php [L]
</IfModule>";
    }

    /**
     * Get local subdomain path
     */
    protected function getLocalSubdomainPath(string $subdomain): string
    {
        return config('cpanel.local.subdomain_storage_path', storage_path('app/subdomains')) . '/' . $subdomain;
    }

    /**
     * Setup subdomain files on production
     */
    protected function setupSubdomainFilesProduction(string $subdomain): void
    {
        try {
            \Log::info("Setting up production subdomain files: {$subdomain}");

            // Copy main application files to subdomain directory via cPanel File Manager API
            $this->copyMainApplicationFiles($subdomain);

        } catch (Exception $e) {
            logger()->error("Failed to setup production subdomain files: " . $e->getMessage());
        }
    }

    protected function copyMainApplicationFiles(string $subdomain): void
    {
        $sourceDir = 'public_html';
        $targetDir = config('cpanel.production.subdomain_document_root_prefix', 'public_html/') . $subdomain;

        // Files to copy for Laravel application
        $filesToCopy = config('cpanel.production.files_to_copy', ['index.php', '.htaccess']);

        foreach ($filesToCopy as $file) {
            try {
                $response = Http::withBasicAuth($this->cpanelUser, $this->cpanelPassword)
                    ->timeout(config('cpanel.timeout', 30))
                    ->get($this->cpanelUrl . '/execute/Fileman/copy_files', [
                        'sourcefiles' => $sourceDir . '/' . $file,
                        'destfiles' => $targetDir . '/' . $file
                    ]);

                if (!$response->successful()) {
                    logger()->error("Failed to copy {$file} to subdomain via cPanel: " . $response->body());
                } else {
                    \Log::info("Copied {$file} to subdomain: {$subdomain}");
                }

            } catch (Exception $e) {
                logger()->error("Failed to copy {$file} to subdomain: " . $e->getMessage());
            }
        }
    }

    /**
     * Add subdomain to macOS hosts file (requires admin privileges)
     */
    protected function addToHostFileMac(string $subdomain): void
    {
        try {
            $ip = '127.0.0.1';
            $localDomain = config('cpanel.local.subdomain_domain', 'localhost');
            $entry = "{$ip}    {$subdomain}.{$localDomain}";

            // Check if entry already exists
            if ($this->hostsEntryExists($subdomain)) {
                \Log::info("Hosts entry already exists for: {$subdomain}");
                return;
            }

            // Method: Using proc_open (most reliable)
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
                    \Log::info("Successfully added hosts entry: {$entry}");
                } else {
                    \Log::warning("Failed to add hosts entry: {$error}");
                }
            }

        } catch (Exception $e) {
            \Log::warning("Could not add hosts entry (this is normal): " . $e->getMessage());
        }
    }

    /**
     * Check if hosts entry already exists
     */
    protected function hostsEntryExists(string $subdomain): bool
    {
        try {
            $localDomain = config('cpanel.local.subdomain_domain', 'localhost');
            $hostsContent = file_get_contents('/etc/hosts');
            return strpos($hostsContent, "{$subdomain}.{$localDomain}") !== false;
        } catch (Exception $e) {
            return false;
        }
    }

    /**
     * Remove subdomain from hosts file
     */
    protected function removeFromHostsFile(string $subdomain): void
    {
        try {
            $localDomain = config('cpanel.local.subdomain_domain', 'localhost');
            $pattern = "{$subdomain}.{$localDomain}";

            // Read current hosts file
            $hostsContent = file_get_contents('/etc/hosts');

            // Remove lines containing our subdomain
            $lines = explode("\n", $hostsContent);
            $filteredLines = array_filter($lines, function($line) use ($pattern) {
                return strpos($line, $pattern) === false;
            });

            // Write back to hosts file (requires admin privileges)
            $newContent = implode("\n", $filteredLines);
            file_put_contents('/etc/hosts', $newContent);

            \Log::info("Removed hosts entry for: {$subdomain}");

        } catch (Exception $e) {
            \Log::warning("Could not remove hosts entry (this is normal): " . $e->getMessage());
        }
    }

    /**
     * Legacy method for DNS integration (kept for compatibility)
     */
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

    /**
     * Get environment information for debugging
     */
    public function getEnvironmentInfo(): array
    {
        return [
            'environment' => $this->isProduction ? 'production' : 'local',
            'is_shared_hosting' => $this->isSharedHosting(),
            'cpanel_configured' => !empty($this->cpanelUrl),
            'main_domain' => $this->mainDomain,
            'app_env' => config('app.env'),
            'local_subdomain_domain' => config('cpanel.local.subdomain_domain', 'localhost'),
            'local_storage_path' => config('cpanel.local.subdomain_storage_path', storage_path('app/subdomains')),
            'cpanel_url' => $this->isProduction ? $this->cpanelUrl : 'Not configured (local environment)'
        ];
    }

    /**
     * Test subdomain functionality
     */
    public function testSubdomainFunctionality(): array
    {
        $testResults = [
            'environment' => $this->isProduction ? 'production' : 'local',
            'can_list_subdomains' => false,
            'can_create_files' => false,
            'cpanel_api_accessible' => false,
            'hosts_file_writable' => false
        ];

        // Test subdomain listing
        try {
            $subdomains = $this->listSubdomains();
            $testResults['can_list_subdomains'] = true;
            $testResults['existing_subdomains_count'] = count($subdomains);
        } catch (Exception $e) {
            $testResults['list_subdomains_error'] = $e->getMessage();
        }

        if ($this->isProduction) {
            // Test cPanel API accessibility
            try {
                $response = Http::withBasicAuth($this->cpanelUser, $this->cpanelPassword)
                    ->timeout(config('cpanel.timeout', 30))
                    ->get($this->cpanelUrl . '/execute/SubDomain/listsubdomains');
                $testResults['cpanel_api_accessible'] = $response->successful();
            } catch (Exception $e) {
                $testResults['cpanel_api_error'] = $e->getMessage();
            }
        } else {
            // Test local file creation
            $testPath = config('cpanel.local.subdomain_storage_path', storage_path('app/subdomains'));
            $testResults['can_create_files'] = File::isWritable(dirname($testPath));

            // Test hosts file writability (optional)
            $testResults['hosts_file_writable'] = is_writable('/etc/hosts');
        }

        return $testResults;
    }
}
