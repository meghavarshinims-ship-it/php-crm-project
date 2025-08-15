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
        $tenant = request()->attributes->get('requestIdentifier');

        try {
            if ($type === MessageLog::TYPE_WHATSAPP) {
                $result = $this->client->messages->create("whatsapp:{$to}", [
                    'from' => "whatsapp:" . config('services.twilio.whatsapp_from'),
                    'body' => $message
                ]);
            } else {
                $result = $this->client->messages->create($to, [
                    'from' => config('services.twilio.from'),
                    'body' => $message
                ]);
            }

            return $model->messageLogs()->create([
                'type'      => $type,
                'to'        => $to,
                'message'   => $message,
                'status'    => true,
                'response'  => json_encode(['sid' => $result->sid]),
                'direction' => 'outgoing',
                'is_read'   => true,
            ]);
        } catch (\Exception $e) {
            return $model->messageLogs()->create([
                'type'      => $type,
                'to'        => $to,
                'message'   => $message,
                'status'    => false,
                'response'  => $e->getMessage(),
                'direction' => 'outgoing',
                'is_read'   => true,
            ]);
        }
    }
}

