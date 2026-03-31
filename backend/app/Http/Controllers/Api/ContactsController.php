<?php

namespace App\Http\Controllers\Api;

use App\Http\Requests\ContactRequest;
use App\Http\Controllers\Controller;
use App\Constants\Role;
use App\Http\Requests\DeleteContactsRequest;
use App\Http\Requests\ProfilePictureRequest;
use App\Http\Requests\UpdateContactsStatusRequest;
use App\Http\Resources\ContactResource;
use App\Http\Resources\ContactEditResource;
use App\Models\Tenant\Contact;
use App\Models\Tenant\Task;
use App\Models\Tenant\Role as TenantRole;
use App\Models\Tenant\SystemCount;
use App\Models\Tenant\CalendarAppointment;
use Illuminate\Http\Request;
use App\Services\ContactService;
use App\Services\EmailSequenceService;
use App\Helpers\DynamicTranslator;

class ContactsController extends Controller
{
    protected ContactService $contactService;
    protected EmailSequenceService $emailSequenceService;

    public function __construct(
        ContactService $contactService,
        EmailSequenceService $emailSequenceService
    ) {
        $this->contactService = $contactService;
        $this->emailSequenceService = $emailSequenceService;
    }


    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {

        $user = $request->user();
        $data = $request->all();
        $data['view'] = 'list';

        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        $lang = $request->get('lang', 'en');

        $request->merge([
            'translation' => true,
            'lang' => $lang,
        ]);
        $roleSlug = $user?->role?->slug;
        $s_data = Contact::with(['tags'])->applyFilters($data)
            ->when($roleSlug == "general_user", function ($query) use ($user) {
                //$query->where("agent_id", $user->id);
            })
            ->where('record_status', 1)
            ->cursorPaginate($limit);

        $take = 4; // limit of how many previous pages we want
        $pages = [];
        $currentCursor = $request->cursor;
        $lastId = Contact::where('record_status', 1)
            ->orderBy('id', 'desc')
            ->value('id');

        while ($currentCursor && count($pages) < $take) {
            // Add cursor for this previous page
            if (optional($s_data->previousCursor())->encode() != $currentCursor) {
                $decoded = json_decode(base64_decode($currentCursor), true);
                $pages[((int)($lastId / $limit)) - (int)($decoded['id'] / $limit)] = $currentCursor;
            }

            // Load previous page using the cursor
            $prevPage = Contact::applyFilters($data)
                ->when($roleSlug == "general_user", function ($query) use ($user) {
                    //$query->where("agent_id", $user->id);
                })
                ->where('record_status', 1)
                ->cursorPaginate(
                    perPage: $limit,
                    columns: ['*'],
                    cursorName: 'cursor',
                    cursor: $currentCursor
                );

            // Navigate to previous pages iteratively

            $currentCursor = $prevPage->previousCursor()?->encode();
        }

        // Reverse the order → 1, 2 (ascending)
        //$pages = array_reverse($pages);
        return response()->json([
            'code'    => 200,
            'message' => "Contacts retrived successfully",
            'data' => collect($s_data->items())->map(function ($contact) {
                return new ContactResource($contact, 'list');
            }),
            'meta' => [
                'per_page' => $s_data->perPage(),
                'next_cursor' => optional($s_data->nextCursor())->encode(),
                'prev_cursor' => optional($s_data->previousCursor())->encode(),
                'paging' => $pages
            ],
            'links' => $this->buildCursorLinks($s_data, $request),
        ]);
    }
    public function listContacts(Request $request)
    {
        $user  = $request->user();
        $data  = $request->all();
        $limit = (int) $request->input('limit', config('crm.limit', 10));
        $lang  = $request->get('lang', 'en');
        $translate = $lang !== 'en';

        $request->merge([
            'view'        => 'contact_list',
            'translation' => $translate,
            'lang'        => $lang,
        ]);

        $roleSlug = $user?->role?->slug;

        // 🟢 Optimized Query Execution Strategy

        // 1. Prepare Base Query (Filters only, NO sorting/eager loading yet)
        // We clone this BASE query for counting to avoid overhead of sorts/joins/selects
        $baseQuery = Contact::query()
            ->with('followers')
            ->where('contacts.record_status', 1)
            ->when(
                !in_array($roleSlug, ['super_admin', 'administrator']),
                function ($q) use ($user) {
                    $q->where(function ($subQuery) use ($user) {
                        $subQuery->where('contacts.owner_id', $user->id)
                            ->orWhereHas('followers', function ($followerQuery) use ($user) {
                                $followerQuery->where('employees.id', $user->id);
                            });
                    });
                }
            )
            ->when(
                $request->has('has_email') && $request->has_email == 'true',
                fn($query) => $query->whereNotNull('email')->where('email', '!=', '')
            );

        // Apply Filters to Base Query
        $baseQuery->applyFilters($data);

        // 2. Prepare Data Query (Add Selects, Eager Loads, Sorting)
        $sortMap = [
            'first_name' => 'contacts.first_name',
            'last_name' => 'contacts.last_name',
            'email' => 'contacts.email',
            'phone' => 'contacts.phone_no',
            'created_at' => 'contacts.created_at',
            'last_contacted_at' => 'contacts.last_contacted_at',
            'id' => 'contacts.id',
        ];

        $dataQuery = clone $baseQuery;
        $dataQuery->select([
            'contacts.id',
            'contacts.first_name',
            'contacts.last_name',
            'contacts.email',
            'contacts.phone_no',
            'contacts.home_phone_no',
            'contacts.office_no',
            'contacts.status',
            'contacts.priority',
            'contacts.owner_id',
            'contacts.created_at',
            'contacts.updated_at',
            'contacts.last_contacted_at',
            'contacts.utm_source',
            'contacts.utm_medium',
            'contacts.utm_campaign',
            'contacts.utm_term',
            'contacts.utm_content',
            'contacts.created_by',
            'contacts.updated_by',
        ])
            ->with([
                'agent' => function ($query) {
                    $query->select('id', 'first_name', 'last_name', 'profile_picture')->withOnly([]);
                },
                'tags' => function ($query) {
                    $query->select('tags.id', 'tags.name')->wherePivot('deleted_at', null);
                },
                'media' => function ($query) {
                    $query->where('collection_name', 'profile')
                        ->select('id', 'model_id', 'model_type', 'file_name', 'disk', 'collection_name');
                }
            ])
            ->orderBy($sortMap[$request->get('order_by_field')] ?? 'contacts.created_at', $request->get('order_by', 'desc'));

        // 3. Execute Data Query
        if ($request->has('page')) {
            // Standard Pagination for random page access
            $contacts = $dataQuery->paginate($limit);
            $totalContacts = $contacts->total();
        } else {
            // Cursor Pagination for sequential navigation (Default/Performance)
            $contacts = $dataQuery->cursorPaginate($limit);

            // 4. Execute Count Strategy (Only needed for cursor pagination)
            // Define trigger keys
            $filterKeys = ['search', 'name', 'sell_through', 'lease_through', 'priorites', 'realtor', 'first_name', 'last_name', 'email', 'phone_no', 'tags'];
            $hasFilters = collect($data)->only($filterKeys)->filter()->isNotEmpty();
            $isRestrictedUser = ($roleSlug === 'general_user');

            $totalContacts = 0;

            if ($hasFilters || $isRestrictedUser) {
                // Smart Counting
                $isFirstPage = empty($request->cursor);

                if ($isFirstPage && !$contacts->hasMorePages()) {
                    // Optimization: If results fit on one page, just count the array
                    $totalContacts = $contacts->count();
                } else {
                    // Optimization: Use the BASE query (no eager loads/sorts) for pure counting
                    $totalContacts = $baseQuery->toBase()->count();
                }
            } else {
                // FAST PATH: Global cached count
                $totalContacts = SystemCount::where('type', 'contact')->value('count') ?? 0;
            }
        }

        // Transform response manually to avoid Resource overhead
        // Optimization: Use scalar values where possible to reduce memory usage in large collections
        $items = collect($contacts->items())->map(function ($contact) use ($translate, $lang) {
            $firstName = $contact->first_name;
            $lastName = $contact->last_name;

            if ($translate) {
                if ($firstName) {
                    $firstName = DynamicTranslator::auto_translate($firstName, $lang);
                }
                if ($lastName) {
                    $lastName = DynamicTranslator::auto_translate($lastName, $lang);
                }
            }

            return [
                "id" => $contact->id,
                "first_name" => $firstName,
                "last_name" => $lastName ?? '',
                "email" => $contact->email,
                "phone_no" => $this->formatPhone($contact->phone_no),
                "home_phone_no" => $contact->home_phone_no,
                "office_no" => $contact->office_no,
                "status" => $contact->status,
                "priority" => $contact->priority,
                "profile" => $contact->profile,
                // Convert timestamps to user/company timezone with optional translation
                "created_at" => $contact->created_at
                    ? convertTimestampForApi($contact->created_at, $translate, $lang)
                    : null,
                "last_contacted_at" => $contact->last_contacted_at
                    ? convertTimestampForApi($contact->last_contacted_at, $translate, $lang)
                    : null,
                "agent" => $contact->agent ? [
                    "id" => $contact->agent->id,
                    "first_name" => ($translate && $contact->agent->first_name) ? DynamicTranslator::auto_translate($contact->agent->first_name, $lang) : $contact->agent->first_name,
                    "last_name" => ($translate && $contact->agent->last_name) ? DynamicTranslator::auto_translate($contact->agent->last_name, $lang) : $contact->agent->last_name,
                    "profile_picture" => $contact->agent->profile_picture,
                ] : null,
                "utm_source" => $contact->utm_source,
                "utm_medium" => $contact->utm_medium,
                "utm_campaign" => $contact->utm_campaign,
                "utm_term" => $contact->utm_term,
                "utm_content" => $contact->utm_content,
                "tags" => $contact->tags->map(function ($tag) use ($translate, $lang) {
                    return [
                        "id" => $tag->id,
                        "name" => ($translate && $tag->name) ? DynamicTranslator::auto_translate($tag->name, $lang) : $tag->name
                    ];
                }),
            ];
        });

        return response()->json([
            'code'    => 200,
            'message' => 'Contacts retrieved successfully',
            'data'    => $items,
            'meta'    => [
                'per_page'    => $contacts->perPage(),
                'next_cursor' => method_exists($contacts, 'nextCursor') ? $contacts->nextCursor()?->encode() : null,
                'prev_cursor' => method_exists($contacts, 'previousCursor') ? $contacts->previousCursor()?->encode() : null,
                'has_more'    => method_exists($contacts, 'hasMorePages') ? $contacts->hasMorePages() : ($contacts->currentPage() < $contacts->lastPage()),
                'total_contacts' => (int) $totalContacts,
                'total' => (int) $totalContacts,
                'current_page' => method_exists($contacts, 'currentPage') ? $contacts->currentPage() : null,
                'last_page' => method_exists($contacts, 'lastPage') ? $contacts->lastPage() : null,
            ],
            'links'   => [
                'next' => $contacts->nextPageUrl(),
                'prev' => $contacts->previousPageUrl(),
            ],
        ], 200);
    }

    private function formatPhone($phone)
    {
        if (!$phone) {
            return null;
        }

        // Remove spaces and special characters if needed
        $cleanPhone = trim($phone);

        // If only country code (like "91" or very short length)
        if (strlen($cleanPhone) <= 4) {
            return null;
        }

        return $cleanPhone;
    }
    private function buildCursorLinks($data, $request)
    {
        return [
            'first' => null,
            'last'  => null,
            'prev'  => $data->previousCursor()
                ? $request->url() . '?' . http_build_query(['cursor' => $data->previousCursor()->encode()])
                : null,
            'next'  => $data->nextCursor()
                ? $request->url() . '?' . http_build_query(['cursor' => $data->nextCursor()->encode()])
                : null,
        ];
    }
    /**
     * Store a newly created resource in storage.
     */
    public function store(ContactRequest $request)
    {
        $contact = Contact::createFromRequest($request);
        $contact = new ContactResource($contact);
        // Contact Created email
        try {
            $this->emailSequenceService->triggerWelcomeEmails(
                'Contact Created',
                'Contact',
                $contact->id
            );
        } catch (\Exception $e) {
            // Log the exception or handle it as needed

        }

        // If tags exist, fire Add Contact Tag email
        try {
            if ($request->tags && count($request->tags)) {
                $this->emailSequenceService->triggerWelcomeEmails(
                    'Add Contact Tag',
                    'Contact',
                    $contact->id
                );
            }
        } catch (\Exception $e) {
            // Log the exception or handle it as needed

        }


        return apiResponse(200, "Contact saved successfully", $contact);
    }

    /**
     * Display the specified resource.
     */
    public function show(Request $request, Contact $contact)
    {
        $lang = $request->get('lang', 'en');

        $request->merge([
            'translation' => true,
            'lang' => $lang,
        ]);
        $contact = new ContactResource($contact);

        return apiResponse(200, "Contact retrived successfully", $contact);
    }
    public function showForEdit(Request $request, Contact $contact)
    {
        $lang = $request->get('lang', 'en');

        // Explicit eager loading (ONLY what UI needs)
        $contact->load([
            'tags:id,name',
            'followers:id',
            'secondaryContact:id,contact_id,first_name,last_name,email,mobile_no,relationship',
            'realtorInfo:id,contact_id,first_name,last_name,email,phone_no,brokerage,comment',
            'homeRequirements:id',
            'source_details:id,name',
        ]);

        return apiResponse(
            200,
            'Contact details fetched successfully',
            new ContactEditResource($contact, $lang)
        );
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(ContactRequest $request, Contact $contact)
    {
        // 1️⃣ Capture existing tag IDs BEFORE update (to detect new additions)
        $oldTagIds = $contact->tags()->pluck('tags.id')->toArray();

        // 2️⃣ Trigger DND Mail if DND just switched ON
        if ($request->dnd_mail == 1 && $contact->dnd_mail == 0) {
            try {
                $this->emailSequenceService->triggerWelcomeEmails('Contact DND Mail', 'Contact', $contact->id);
            } catch (\Exception $e) {
            }
        }

        // 3️⃣ Perform the update
        $contact = $contact->updateFromRequest($request);
        $contact = new ContactResource($contact);

        // 4️⃣ Trigger Contact Updated sequence - ONLY if something actually changed
        if ($contact->was_updated_in_last_request) {
            try {
                $this->emailSequenceService->triggerWelcomeEmails('Contact Updated', 'Contact', $contact->id);
            } catch (\Exception $e) {
            }
        }


        // 5️⃣ Only fire 'Add Contact Tag' for tags that are GENUINELY NEW
        $newTagIds = is_array($request->tags) ? $request->tags : [];
        $addedTags = array_diff($newTagIds, $oldTagIds);

        if (!empty($addedTags)) {
            try {
                $this->emailSequenceService->triggerWelcomeEmails('Add Contact Tag', 'Contact', $contact->id);
            } catch (\Exception $e) {
            }
        }

        return apiResponse(200, "Contact updated successfully", $contact);
    }

    // public function update(ContactRequest $request, Contact $contact)
    // {
    //     // 1️⃣ Get OLD TAGS before update
    //     $oldTags = $contact->tags()->pluck('tag_id')->toArray();

    //     // 2️⃣ Update contact data
    //     $contact->updateFromRequest($request);

    //     // 3️⃣ Sync tags manually AFTER updateFromRequest
    //     if ($request->has('tags')) {
    //         $contact->tags()->sync($request->tags);
    //     }

    //     // 4️⃣ Detect NEW tag additions
    //     $newTags = $request->tags ?? [];
    //     $addedTags = array_diff($newTags, $oldTags);

    //     if (!empty($addedTags)) {
    //         $this->emailSequenceService->triggerWelcomeEmails(
    //             'Add Contact Tag',
    //             'Contact',
    //             $contact->id
    //         );
    //     }

    //     // 5️⃣ Detect tag removals
    //     $removedTags = array_diff($oldTags, $newTags);

    //     if (!empty($removedTags)) {
    //         $this->emailSequenceService->triggerWelcomeEmails(
    //             'Remove Contact Tag',
    //             'Contact',
    //             $contact->id
    //         );
    //     }

    //     // 6️⃣ Always trigger Contact Updated
    //     $this->emailSequenceService->triggerWelcomeEmails(
    //         'Contact Updated',
    //         'Contact',
    //         $contact->id
    //     );

    //     // Return response
    //     $contact = new ContactResource($contact);
    //     return apiResponse(200, "Contact updated successfully", $contact);
    // }


    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Contact $contact)
    {
        $contact->delete();

        // calendarAppointment::where('contact_id', $contact->id)->delete();

        return apiResponse(200, "Contact deleted successfully");
    }

    public function deleteContacts(DeleteContactsRequest $request)
    {
        CalendarAppointment::whereIn('contact_id', $request->ids)->delete();

        Contact::whereIn("id", $request->ids)->get()->each->delete();

        Task::whereIn('contact_id', $request->ids)->delete();

        return apiResponse(200, "Contacts deleted successfully");
    }

    public function updateContactsStatus(UpdateContactsStatusRequest $request)
    {
        $contacts = Contact::whereIn("id", $request->ids)->get();

        $contacts->map(function ($contact) use ($request) {
            $contact->update([
                "status" => $request->status
            ]);

            $contact->updateContactUpdatedAt();
        });

        return apiResponse(200, "Status updated successfully");
    }

    public function updateProfilePicture(ProfilePictureRequest $request, Contact $contact)
    {
        $contact->clearMediaCollection("profile");

        if ($request->type == "Update") {
            $contact->addMediaFromRequest('profile_picture')
                ->toMediaCollection("profile");

            auditRelationChange($contact, 'updated', 'profile_picture', null, 'Profile picture updated', false);
        } else {
            auditRelationChange($contact, 'removed', 'profile_picture', 'Old profile picture removed', null, false);
        }

        $contact->updateContactUpdatedAt();

        $contact = new ContactResource($contact);

        return apiResponse(200, "Profile picture updated successfully", $contact);
    }
    /**
     * Get contact emails for dropdown (compose email)
     */
    public function getContactEmailsForDropdown(Request $request)
    {

        $contacts = $this->contactService->getContactEmailsForDropdown($request);

        return [
            'contacts' => $contacts,
            'search_query' => $request->get('search', ''),
            'current_page' => $request->get('page', 1),
            'limit' => $request->get('limit', 20)
        ];
    }
    public function getContactsForEmailCampaign(Request $request)
    {
        $perPage = (int) ($request->per_page ?? 100);

        $query = Contact::where('record_status', 1);

        if ($request->filled('daycount')) {
            $daycount = (int) $request->daycount;
            $query->where('created_at', '>=', now()->subDays($daycount)->startOfDay());
        }

        if ($request->filled('tag_ids')) {
            $tagIds = is_array($request->tag_ids) ? $request->tag_ids : explode(',', $request->tag_ids);
            $query->whereHas('tags', function ($q) use ($tagIds) {
                $q->whereIn('tag_id', $tagIds);
            });
        }

        $totalCount = (clone $query)->count();
        $contacts = $query->orderBy('id', 'asc')->cursorPaginate($perPage);

        // Setting the view to 'contact_list' for a lightweight response
        $request->merge(['view' => 'contact_list']);

        $data = [
            'contacts' => ContactResource::collection($contacts),
            'meta' => [
                'total' => $totalCount,
                'last_page' => ceil($totalCount / $perPage),
                'next_cursor' => $contacts->nextCursor() ? $contacts->nextCursor()->encode() : null,
                'prev_cursor' => $contacts->previousCursor() ? $contacts->previousCursor()->encode() : null,
            ],
            'links' => [
                'next' => $contacts->nextPageUrl(),
                'prev' => $contacts->previousPageUrl(),
            ]
        ];

        return apiResponse(200, "Contacts for campaign retrieved successfully", $data);
    }
    public function getByPipelineStage(Request $request)
    {
        $pipelineId = $request->query('pipeline_id');
        $stageId = $request->query('stage_id');

        if (!$pipelineId || !$stageId) {
            return apiResponse(400, "Pipeline ID and Stage ID are required");
        }

        $contacts = Contact::whereHas('opportunities', function ($query) use ($pipelineId, $stageId) {
            $query->where('pipline_id', $pipelineId)
                ->where('opportunity_stage_id', $stageId);
        })
            ->where('contacts.record_status', 1)
            ->get(['contacts.id', 'contacts.email', 'contacts.phone_no']);

        return apiResponse(200, "Contacts retrieved successfully", $contacts);
    }
}
