<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ContactRequest;
use App\Services\ContactService;
use Illuminate\Http\Request;
use App\Helpers\ApiResponse;
use App\Constants\ApiResponseMessage;

class ContactController extends Controller
{
    protected ContactService $contactService;

    public function __construct(ContactService $contactService)
    {
        $this->contactService = $contactService;
    }

    public function index(Request $request)
    {
        return ApiResponse::send(function () use ($request) {

            return $this->contactService->listContacts($request);
        });
    }

    public function store(ContactRequest $request)
    {
        return ApiResponse::send(function () use ($request) {

            $contact = $this->contactService->createContact($request);

            return $contact;
        }, ApiResponseMessage::CONTACT_CREATED, 201);
    }

    public function update(ContactRequest $request, $id)
    {
        return ApiResponse::send(function () use ($request, $id) {

            $contact = $this->contactService->updateContact($request, $id);

            return $contact;
        }, ApiResponseMessage::CONTACT_UPDATED);
    }

    public function destroy($id)
    {
        return ApiResponse::send(function () use ($id) {

            $this->contactService->deleteContact($id);

            return null;
        }, ApiResponseMessage::CONTACT_DELETED);
    }
}
