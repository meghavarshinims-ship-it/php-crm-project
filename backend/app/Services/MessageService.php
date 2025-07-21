<?php

// app/Services/MessageService.php

namespace App\Services;

use Twilio\Rest\Client;
use App\Models\Tenant\MessageLog;

class MessageService
{
    protected $client;

    public function __construct()
    {
        $this->client = new Client(config('services.twilio.sid'), config('services.twilio.token'));
    }

    public function send($model, $type, $to, $message)
    {
        // ✅ If local environment, don't send real messages, just log as success
        if (app()->environment('local')) {
            return $model->messageLogs()->create([
                'type' => $type,
                'to' => $to,
                'message' => $message,
                'status' => true,
                'response' => 'Local environment - message not sent',
            ]);
        }

        try {
            if ($type === MessageLog::TYPE_WHATSAPP) {
                $result = $this->client->messages->create("whatsapp:{$to}", [
                    'from' => config('services.twilio.from'),
                    'body' => $message
                ]);
            } else {
                $result = $this->client->messages->create($to, [
                    'from' => config('services.twilio.from'),
                    'body' => $message
                ]);
            }

            return $model->messageLogs()->create([
                'type' => $type,
                'to' => $to,
                'message' => $message,
                'status' => true,
                'response' => json_encode(['sid' => $result->sid]),
            ]);
        } catch (\Exception $e) {
            return $model->messageLogs()->create([
                'type' => $type,
                'to' => $to,
                'message' => $message,
                'status' => false,
                'response' => $e->getMessage(),
            ]);
        }
    }
}

