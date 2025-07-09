<?php

namespace App\Helpers;

use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\App;
use Symfony\Component\HttpFoundation\Response;
use Exception;
use App\Constants\ApiResponseMessage;
use Illuminate\Http\Resources\Json\ResourceCollection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ApiResponse
{
    public static function send(
        callable $callback,
        ?string $successMessage = null,
        int $successStatus = Response::HTTP_OK
    ) {
        try {
            $result = $callback();

            $response = [
                'success' => true,
            ];

            if ($successMessage !== null) {
                $response['message'] = $successMessage;
            }

            if (!is_null($result)) {
                // 📝 Check if result is ResourceCollection with paginator
                if ($result instanceof ResourceCollection && $result->resource instanceof LengthAwarePaginator) {
                    $response['data'] = $result->collection;
                    $paginator = $result->resource;

                    $response['meta'] = [
                        'current_page' => $paginator->currentPage(),
                        'last_page' => $paginator->lastPage(),
                        'per_page' => $paginator->perPage(),
                        'total' => $paginator->total(),
                    ];

                    $response['links'] = [
                        'first' => $paginator->url(1),
                        'last' => $paginator->url($paginator->lastPage()),
                        'prev' => $paginator->previousPageUrl(),
                        'next' => $paginator->nextPageUrl(),
                    ];
                }
                // 📝 Check if result is a paginator
                elseif ($result instanceof LengthAwarePaginator) {
                    $response['data'] = $result->items();

                    $response['meta'] = [
                        'current_page' => $result->currentPage(),
                        'last_page' => $result->lastPage(),
                        'per_page' => $result->perPage(),
                        'total' => $result->total(),
                    ];

                    $response['links'] = [
                        'first' => $result->url(1),
                        'last' => $result->url($result->lastPage()),
                        'prev' => $result->previousPageUrl(),
                        'next' => $result->nextPageUrl(),
                    ];
                }
                // 📝 Default non-paginated data
                else {
                    $response['data'] = $result;
                }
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
