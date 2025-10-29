<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ResellerRequest;
use App\Services\ResellerService;
use Illuminate\Http\Request;
use App\Helpers\ApiResponse;
use App\Constants\ApiResponseMessage;

class ResellerController extends Controller
{
    protected ResellerService $resellerService;

    public function __construct(ResellerService $resellerService)
    {
        $this->resellerService = $resellerService;
    }

    /** ✅ List all resellers */
    public function index(Request $request)
    {
        return ApiResponse::send(fn() => $this->resellerService->listResellers($request));
    }

    /** ✅ Store new reseller */
    public function store(ResellerRequest $request)
    {
        return ApiResponse::send(
            fn() => $this->resellerService->createReseller($request),
ApiResponseMessage::RESELLER_CREATED,
            201
        );
    }

    /** ✅ Show reseller */
    public function show($id)
    {
        return ApiResponse::send(fn() => $this->resellerService->showReseller($id));
    }

    /** ✅ Update reseller */
    public function update(ResellerRequest $request, $id)
    {
        return ApiResponse::send(
            fn() => $this->resellerService->updateReseller($request, $id),
            ApiResponseMessage::RESELLER_UPDATED,

        );
    }

    /** ✅ Delete reseller */
    public function destroy($id)
    {
        return ApiResponse::send(function () use ($id) {
            $this->resellerService->deleteReseller($id);
            return null;
        }, ApiResponseMessage::RESELLER_DELETED);

    }

    /** ✅ Dropdown/form data */
    public function add()
    {
        return ApiResponse::send(fn() => $this->resellerService->getFormData());
    }

    /** ✅ Edit form data */
    public function edit($id)
    {
        return ApiResponse::send(fn() => $this->resellerService->showReseller($id));
    }
}
