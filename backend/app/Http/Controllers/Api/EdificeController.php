<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CreateEdificeAccountRequest;
use App\Services\EdificeService;

class EdificeController extends Controller
{
    protected EdificeService $edificeService;

    public function __construct(EdificeService $edificeService)
    {
        $this->edificeService = $edificeService;
    }

    /**
     * Create Edifice account
     */
    public function createAccount(CreateEdificeAccountRequest $request)
    {
        try {
            $result = $this->edificeService->createAccount($request->validated());

            if ($result['success']) {
                return apiResponse(201, $result['message'], $result['data']);
            } else {
                return apiResponse(400, $result['message'], $result['data'] ?? ['error' => $result['error'] ?? null]);
            }

        } catch (\Exception $e) {
            return apiResponse(500, 'Internal server error', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Get Edifice account status
     */
    public function getStatus()
    {
        try {
            $status = $this->edificeService->getAccountStatus();

            return apiResponse(200, $status['message'], [
                'exists' => $status['exists'],
                'status' => $status['status'],
                'data' => $status['data'] ?? null
            ]);

        } catch (\Exception $e) {
            return apiResponse(500, 'Internal server error', [
                'error' => $e->getMessage()
            ]);
        }
    }
}