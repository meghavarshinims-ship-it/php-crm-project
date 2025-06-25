<?php

namespace App\Helpers;

use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\App;
use Symfony\Component\HttpFoundation\Response;
use Exception;
use App\Constants\ApiResponseMessage;

class ApiResponse
{
    public static function send(
        callable $callback,
        ?string $successMessage = null,
        int $successStatus = Response::HTTP_OK
    ) {
        try {
            $result = $callback();
            $response = ['success' => true];
            if ($successMessage !== null) {
                $response['message'] = $successMessage;
            }
            if (!is_null($result)) {
                $response['data'] = $result;
            }
            return response()->json($response, $successStatus);
        } catch (Exception $e) {
            Log::error(
                'API Error in ' . request()->route()?->getActionName(),
                [
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString(),
                    'route' => request()->fullUrl(),
                    'method' => request()->method(),
                    'input' => request()->except(['password', 'password_confirmation']),
                    'user_id' => auth()->id(),
                ]
            );
            $errorResponse = [
                'success' => false,
                'message' => ApiResponseMessage::GENERAL_ERROR,
            ];
            if (!App::environment('production')) {
                $errorResponse['error'] = $e->getMessage();
            }
            return response()->json($errorResponse, Response::HTTP_INTERNAL_SERVER_ERROR);
        }
    }
}
