<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CalendarAppointmentRequest;
use App\Http\Resources\CalendarAppointmentResource;
use App\Models\Tenant\CalendarAppointment;
use App\Models\Tenant\Calendar;
use App\Models\Tenant\Contact;
use App\Mail\CalendarAppointmentScheduleMail;
use App\Mail\CalendarAppointmentForContactMail;
use Illuminate\Support\Facades\Http;
use Illuminate\Http\Request;
use Carbon\Carbon;
use Illuminate\Http\UploadedFile;
use App\Models\Company;
use App\Models\Tenant\Employee;
use App\Helpers\DynamicTranslator;
use App\Models\Tenant\Role;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use App\Services\EmailSequenceService;
use App\Models\Tenant\Integration;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Log;
use Google\Client as GoogleClient;


class CalendarAppointmentController extends Controller
{
    protected EmailSequenceService $emailSequenceService;

    public function __construct(EmailSequenceService $emailSequenceService)
    {
        $this->emailSequenceService = $emailSequenceService;
    }
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        try {

            $lang = $request->get('lang', 'en');
            $request->merge([
                    'translation' => true,
                    'lang' => $lang,
            ]);

            $role = null;
            if (!is_null(auth()->user()->role_id)) {
                $role = Role::on('tenant')->findOrFail(auth()->user()->role_id);
            }

            $limit = $request->has('limit') ? $request->limit : 1000000;
            $view = $request->get('view', ''); // Get view parameter

        // Fetch appointments based on role
        $query = CalendarAppointment::with(['calendar.timezone', 'teamMember', 'contact.city', 'contact.state', 'contacts', 'opportunity'])
            ->applyFilters($request->all())
            ->latest();

            if (!in_array($role->slug, ['administrator', 'super_admin'])) {
                $query->where('team_member', auth()->user()->id);
            }

            $appointments = $query->paginate($limit);

            // Apply view parameter correctly
            $appointments->getCollection()->transform(function ($item) use ($view) {
                return new CalendarAppointmentResource($item, $view);
            });

            return apiResponse(200, "Calendar appointments retrieved successfully", $appointments);
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to retrieve appointments: " . $e->getMessage());
        }
    }

    public function list(Request $request)
    {
        try {
            $lang = $request->get('lang', 'en');
            $request->merge([
                'translation' => true,
                'lang' => $lang,
            ]);

            $user = auth()->user();
            $roleSlug = $user->role->slug ?? null;

            $limit = $request->get('limit', 1000000);
            $view = 'list';

            // Select only necessary columns
            $query = CalendarAppointment::with(['calendar.timezone', 'teamMember', 'contact.city', 'contact.state', 'contacts', 'opportunity'])
            ->applyFilters($request->all())
            ->latest();

            if (!in_array($roleSlug, ['administrator', 'super_admin'])) {
                $query->where('team_member', $user->id);
            }

            // No need for eager loading relationships in list view as per Resource structure
            $appointments = $query->paginate($limit);

            $appointments->getCollection()->transform(function ($item) use ($view) {
                return new CalendarAppointmentResource($item, $view);
            });

            return apiResponse(200, "Calendar appointments list retrieved successfully", $appointments);
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to retrieve appointments list: " . $e->getMessage());
        }
    }

    /**
     * Book an appointment.
     */

    public function appointment_list(Request $request)
    {
        try {
            $user = auth()->user();
            $roleSlug = $user?->role?->slug;
            $lang = $request->get('lang', 'en');
            $translate = true;

            if($lang == 'en') {
                $translate = false;
            }
            $query = CalendarAppointment::query()
                ->select([
                    'id',
                    'calendar_id',
                    'appointment_title',
                    'start_time',
                    'end_time',
                    'additional_info',
                    'meeting_location',
                    'contact_id',
                    'team_member',
                    'user_timezone',
                ])
                ->with([
                    'contact:id,first_name,last_name,latitude,longitude,geo_status,address,profile',
                ]);

            if ($request->filled('contact')) {
                $query->where('contact_id', $request->contact);
            }

            if (!in_array($roleSlug, ['administrator', 'super_admin'])) {
                $query->where('team_member', $user->id);
            }

            $appointments = $query
                ->orderByDesc('start_time')
                ->get();

            $data = $appointments->map(function ($item) use ($translate, $lang) {

               $userTimezone = $item->user_timezone ?? 'UTC';


                return [
                    'id' => $item->id,
                    'calendar_id' => $item->calendar_id,
                    $translate && $item->appointment_title
                        ? DynamicTranslator::auto_translate($item->appointment_title, $lang)
                        : $item->appointment_title,
                     'start_time' => refactorDateTimezone($item->start_time, 'M d, Y h:i A', false, $userTimezone),
                     'end_time' => refactorDateTimezone($item->end_time, 'M d, Y h:i A', false, $userTimezone),

                    'additional_info' => $translate && $item->additional_info
                        ? DynamicTranslator::auto_translate($item->additional_info, $lang)
                        : $item->additional_info,
                    'meeting_location' => $translate && $item->meeting_location
                        ? DynamicTranslator::auto_translate($item->meeting_location, $lang)
                        : $item->meeting_location,
                    'contact' => $item->contact ? [
                        'first_name' => $translate && $item->contact->first_name
                            ? DynamicTranslator::auto_translate($item->contact->first_name, $lang)
                            : $item->contact->first_name,
                        'last_name' => $translate && $item->contact->last_name
                            ? DynamicTranslator::auto_translate($item->contact->last_name, $lang)
                            : $item->contact->last_name,
                        'profile'    => $item->contact->profile
                            ? url($item->contact->profile)
                            : null,
                        'latitude' => $item->contact->latitude,
                        'longitude' => $item->contact->longitude,
                        'geo_status' => $item->contact->geo_status,
                        'address' => $translate && $item->contact->address
                            ? DynamicTranslator::auto_translate($item->contact->address, $lang)
                            : $item->contact->address,
                    ] : null,
                ];
            });

            return apiResponse(
                200,
                'Calendar appointments retrieved successfully',
                $data
            );

        } catch (\Throwable $e) {
            return apiResponse(
                500,
                'Failed to retrieve appointments',
                ['error' => $e->getMessage()]
            );
        }
    }

    public function store(CalendarAppointmentRequest $request)
    {
        try {
            $validated = $request->validated();

            $calendarId = $validated['calendar_id'];
            $calendar = Calendar::with('timezone')->findOrFail($calendarId);
            $teamMemberId = $validated['team_member'] ?? $calendar->team_member_id;

            // User timezone from payload or headers (default UTC)
            $userTimezone = $validated['user_timezone'] ?? $validated['user_timezone'] ?? 'Asia/Kolkata';

            // Calendar timezone from DB or config
            $calendarTimezone = $calendar->timezone->name ?? config('app.timezone');

            // Parse incoming user timezone times
           $startTimeUTC = Carbon::parse($validated['start_time'], $userTimezone)
                ->setTimezone('UTC');

            $endTimeUTC = Carbon::parse($validated['end_time'], $userTimezone)
                ->setTimezone('UTC');

            // --- Handle Contact ---
            $contactId = $validated['contact_id'] ?? null;

            $company = getUserCompanyDetails();

            $contactEmail = $validated['email'] ?? null;
            if (!empty($validated['email']) && is_null($contactId)) {
                $contactId = Contact::where('email', $validated['email'])->value('id');

                if (!$contactId) {
                    $contact = Contact::create([
                        'first_name'    => $validated['first_name'] ?? null,
                        'last_name'     => $validated['last_name'] ?? null,
                        'full_name'    => trim($request->first_name . ' ' . $request->last_name),
                        'email'         => $validated['email'],
                        'phone'         => $validated['phone'] ?? null,
                        'status'        => null,
                        'home_phone_no' => $validated['phone'] ?? null,
                        'office_no'     => $company->id ?? null,
                    ]);

                    $contactId = $contact->id;
                }
            }

            // Get final contact details (use existing if any missing)
            $first_name = $validated['first_name'] ?? null;
            $last_name = $validated['last_name'] ?? null;
            $email = $validated['email'] ?? null;
            $phone_no = $validated['phone'] ?? null;
            $contactIdsToAttach = [];
            $finalGuestList = [];

            if (!is_null($contactId)) {
                $contact = Contact::find($contactId);
                if ($contact) {
                    $first_name = $first_name ?? $contact->first_name;
                    $last_name = $last_name ?? $contact->last_name;
                    $email = $email ?? $contact->email;
                    $phone_no = $phone_no ?? $contact->phone_no;
                    $contactEmail = $contact->email;
                    $finalGuestList[] = [
                        'contact_id' => $contact->id,
                        'email' => $contact->email,
                    ];

                    $contactIdsToAttach[] = $contact->id;
                }
            }

            // --- Conflict Check ---
            $exists = CalendarAppointment::where('calendar_id', $calendar->id)
                ->where('record_status', 1)
                ->where(function ($q) use ($startTimeUTC, $endTimeUTC) {
                    $q->where('start_time', '<', $endTimeUTC)
                        ->where('end_time', '>', $startTimeUTC);
                })
                ->exists();

            if ($exists) {
                return apiResponse(409, "Selected slot is already booked");
            }

            // Save appointment
            $appointment = CalendarAppointment::create([
                'calendar_id'       => $calendar->id,
                'first_name'        => $first_name,
                'last_name'         => $last_name,
                'email'             => $email,
                'phone'             => $phone_no,
                'appointment_title' => $validated['appointment_title'] ?? null,
                'team_member'       => $teamMemberId,
                'contact_id'        => $contactId,
                'status'            => $validated['status'] ?? 'confirmed',
                'start_time'        => $startTimeUTC,
                'end_time'          => $endTimeUTC,
                'additional_info'   => $validated['additional_info'] ?? null,
                'meeting_location'  => $validated['meeting_location'] ?? null,
                'meeting_url'       => $validated['meeting_url'] ?? null,
                'appointment_source' => $validated['appointment_source'] ?? null,
                'opportunity_id'    => $validated['opportunity_id'] ?? null,
                'reminder_enabled'  => $validated['reminder_enabled'] ?? true,
                'reminder_before_minutes' => $validated['reminder_before_minutes'] ?? 30,
                'user_timezone'     => $userTimezone,
                'reminder_type'     => $validated['reminder_type'] ?? null,
                'person_address'    => $validated['person_address'] ?? null,
                'guest_list'        => $finalGuestList ?? null,
                'appointment_color' => $validated['appointment_color'] ?? null,
                'google_event_id'   => $validated['google_event_id'] ?? null,
                'outlook_meeting_id'=> $validated['outlook_meeting_id'] ?? null,
            ]);
            if (!empty($contactIdsToAttach)) {
                $appointment->contacts()->sync($contactIdsToAttach);
            }

            // Create Google Calendar event if integration exists
            try {
                Log::info("Attempting to create Google Calendar event for Appointment ID: {$appointment->id}");
                $googleEventId = $this->createGoogleCalendarEvent($appointment);
                
                if ($googleEventId) {
                    Log::info("Google Event Created. ID: {$googleEventId}. Saving to DB...");
                    $appointment->google_event_id = $googleEventId;
                    $appointment->save();
                    Log::info("Appointment ID {$appointment->id} successfully updated with Google Event ID.");
                } else {
                    Log::info("Google Event Creation returned null/empty for Appointment ID: {$appointment->id}");
                }
            } catch (\Exception $googleException) {
                Log::error('Failed to create/save Google Calendar event', [
                    'appointment_id' => $appointment->id,
                    'error' => $googleException->getMessage(),
                    'trace' => $googleException->getTraceAsString()
                ]);
                // Continue even if Google Calendar event creation fails
            }
            
            // Sync to Default Calendar (Google/Outlook)
            $this->syncToDefaultCalendar($appointment);


            try {

                $employee = Employee::find($teamMemberId);
                $contact = Contact::find($contactId);

                Mail::to($contactEmail)->send(
                    new CalendarAppointmentForContactMail($company, $employee, $appointment, $contact, $userTimezone)
                );

                // Send to employee in CALENDAR timezone
                Mail::to($employee->work_email)->send(
                    new CalendarAppointmentScheduleMail($company, $employee, $appointment, $contact, $calendar)
                );
            } catch (\Exception $mailException) {
                return apiResponse(200, "Appointment booked but failed to send email: " . $mailException->getMessage(), new CalendarAppointmentResource($appointment));
            }

            return apiResponse(201, "Appointment booked successfully", new CalendarAppointmentResource($appointment));
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to book appointment: " . $e->getMessage());
        }
    }

    public function bookEventAppointment(CalendarAppointmentRequest $request)
    {
        try {
            Log::info("bookEventAppointment: Called with data", $request->all());
            $validated = $request->validated();

            $calendarId = $validated['calendar_id'];
            $calendar = Calendar::with('timezone')->findOrFail($calendarId);
            $teamMemberId = $validated['team_member'] ?? $calendar->team_member_id;

            // User timezone from payload or headers (default UTC)
            $userTimezone = $validated['user_timezone'] ?? $validated['user_timezone'] ?? 'Asia/Kolkata';

            // Calendar timezone from DB or config
            $calendarTimezone = $calendar->timezone->name ?? config('app.timezone');

            $startTimeUTC = Carbon::parse($validated['start_time'], $userTimezone)
                ->setTimezone('UTC');

            $endTimeUTC = Carbon::parse($validated['end_time'], $userTimezone)
                ->setTimezone('UTC');

            $company = getUserCompanyDetails();


            // --- Conflict Check ---
            // $exists = CalendarAppointment::where('calendar_id', $calendar->id)
            //     ->where('record_status', 1)
            //     ->where(function ($q) use ($startTimeUTC, $endTimeUTC) {
            //         $q->where('start_time', '<', $endTimeUTC)
            //         ->where('end_time', '>', $startTimeUTC);
            //     })
            //     ->exists();

            // if ($exists) {
            //     return apiResponse(409, "Selected slot is already booked");
            // }


            // --- Handle guest ---
            // sample guest_list ['vijay@gmail.com', 'john@gmail.com', 'rohan@gmail.com']
            $guestEmails = $validated['guest_list'] ?? [];
            $finalGuestList = [];
            $contactIdsToAttach = [];

            foreach ($guestEmails as $email) {
                $contact = Contact::where('email', $email)->first();

                if ($contact) {
                    $finalGuestList[] = [
                        'contact_id' => $contact->id,
                        'email' => $contact->email,
                    ];
                    $contactIdsToAttach[] = $contact->id;
                } else {
                    $finalGuestList[] = [
                        'contact_id' => null,
                        'email' => $email,
                    ];
                }
            }

            // Save appointment
            $appointment = CalendarAppointment::create([
                'calendar_id'       => $calendar->id,
                'first_name'        => $first_name ?? null,
                'last_name'         => $last_name ?? null,
                'email'             => $email,
                'phone'             => $phone_no ?? null,
                'appointment_title' => $validated['appointment_title'] ?? null,
                'team_member'       => $teamMemberId,
                'contact_id'        => $finalGuestList[0]['contact_id'] ?? null,
                'status'            => $validated['status'] ?? 'confirmed',
                'start_time'        => $startTimeUTC,
                'end_time'          => $endTimeUTC,
                'additional_info'   => $validated['additional_info'] ?? null,
                'meeting_location'  => $validated['meeting_location'] ?? null,
                'meeting_url'       => $validated['meeting_url'] ?? null,
                'appointment_source' => $validated['appointment_source'] ?? null,
                'opportunity_id'    => $validated['opportunity_id'] ?? null,
                'reminder_enabled'  => $validated['reminder_enabled'] ?? true,
                'reminder_before_minutes' => $validated['reminder_before_minutes'] ?? 30,
                'user_timezone'     => $userTimezone,
                'reminder_type'     => $validated['reminder_type'] ?? null,
                'person_address'    => $validated['person_address'] ?? null,
                'guest_list'        => $finalGuestList,
                'appointment_color' => $validated['appointment_color'] ?? null,
            ]);
            try {
                $this->emailSequenceService->triggerWelcomeEmails('Appointment Created', 'Appointment', $appointment->id);
            } catch (\Exception $e) {
                // Log error but continue
            }

            if (!empty($contactIdsToAttach)) {
                $appointment->contacts()->sync($contactIdsToAttach);
            }

            $meetingPlatform = strtolower($validated['meeting_platform'] ?? 'custom');

            if($meetingPlatform == 'google'){
                try {
                    Log::info("bookEventAppointment: Attempting to create Google Event (New) for Appointment ID: {$appointment->id}");
                    $googleEventId = $this->createGoogleCalendarEventNew($appointment);
                    
                    if ($googleEventId) {
                        Log::info("bookEventAppointment: Google Event Created. ID: " . ($googleEventId['id'] ?? 'N/A'));
                        
                        $appointment->google_event_id = $googleEventId['id'];

                        $appointment->meeting_url = $googleEventId['meet_link'];
                        $appointment->save();
                        Log::info("bookEventAppointment: Apppointment updated with Google ID.");
                    } else {
                         Log::info("bookEventAppointment: Google Event returned null.");
                    }
                } catch (\Exception $googleException) {
                    Log::error('Failed to create Google Calendar event (bookEvent)', [
                        'appointment_id' => $appointment->id,
                        'error' => $googleException->getMessage()
                    ]);
                    // Continue even if Google Calendar event creation fails
                }
            } elseif ($meetingPlatform == 'slack') {
                try {
                    $slackMeetData = $this->createSlackMeeting($appointment);
                    
                    if ($slackMeetData) {
                        $appointment->meeting_url = $slackMeetData['meet_link'];
                        // If we want to store event_id, we would need a column for it or use a generic one.
                        // For now, meeting_url is key.
                        $appointment->save();
                    }
                } catch (\Exception $slackException) {
                    Log::warning('Failed to create Slack meeting logic', [
                        'appointment_id' => $appointment->id,
                        'error' => $slackException->getMessage()
                    ]);
                }
            } elseif ($meetingPlatform == 'zoom') {
                try {
                    $zoomMeetData = $this->createZoomMeeting($appointment);
                    if ($zoomMeetData) {
                        $appointment->meeting_url = $zoomMeetData['join_url'];
                        $appointment->zoom_meeting_id = $zoomMeetData['meeting_id'];
                        $appointment->save();
                    }
                } catch (\Exception $zoomException) {

                    Log::warning('Failed to create Zoom meeting', [
                        'appointment_id' => $appointment->id,
                        'error' => $zoomException->getMessage()
                    ]);
                }
            } elseif ($meetingPlatform == 'teams') {
                 try {
                    $outlookMeetData = $this->createOutlookMeeting($appointment);
                    if ($outlookMeetData) {
                        $appointment->meeting_url = $outlookMeetData['meet_link'];
                        $appointment->outlook_meeting_id = $outlookMeetData['event_id'];
                        $appointment->save();
                    }
                } catch (\Exception $outlookException) {
                     Log::warning('Failed to create Outlook meeting', [
                        'appointment_id' => $appointment->id,
                        'error' => $outlookException->getMessage()
                    ]);
                }
            }

            
            // Sync to Default Calendar (Google/Outlook) if not already synced by above logic
            // providing the platform created above so we don't duplicate (e.g. if google created, don't re-add to google)
            $this->syncToDefaultCalendar($appointment, $meetingPlatform);


            try {
                $employee = Employee::find($teamMemberId);

                // Send to Guest List
                // Send to Guest List - ONLY IF NOT Google/Teams (they send their own invites)
                if (!in_array($meetingPlatform, ['google', 'teams'])) {
                    foreach ($finalGuestList as $guest) {
                        if ($guest['contact_id']) {
                            // Contact exists → fetch contact for name
                            $guestContact = Contact::find($guest['contact_id']);
                            Mail::to($guest['email'])->send(
                                new CalendarAppointmentForContactMail($company, $employee, $appointment, $guestContact, $userTimezone)
                            );
                        } else {
                            // Contact does not exist → send generic guest mail
                            Mail::to($guest['email'])->send(
                                new CalendarAppointmentForContactMail($company, $employee, $appointment, null, $userTimezone)
                            );
                        }
                    }
                }

                // Send to employee in CALENDAR timezone
                Mail::to($employee?->work_email)->send(
                    new CalendarAppointmentScheduleMail($company, $employee, $appointment, null, $calendar)
                );
            } catch (\Exception $mailException) {
                return apiResponse(200, "Appointment booked but failed to send email: " . $mailException->getMessage(), new CalendarAppointmentResource($appointment));
            }

            return apiResponse(201, "Appointment booked successfully", new CalendarAppointmentResource($appointment));
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to book appointment: " . $e->getMessage());
        }
    }

    public function getCalendarLinks(Request $request, $type, $id)
    {
        // Fetch appointment with calendar and team member
        $appointment = CalendarAppointment::with(['calendar.timezone', 'calendar.teamMember'])
            ->findOrFail($id);

        $calendarTz = $appointment->calendar->timezone->name ?? 'UTC';

        $start = Carbon::parse($appointment->start_time)->setTimezone($calendarTz);
        $end   = Carbon::parse($appointment->end_time)->setTimezone($calendarTz);

        $title = $appointment->title ?? 'Appointment with ' . ($appointment->calendar->teamMember->first_name ?? 'our team');
        $description = strip_tags($appointment->additional_info ?? '');
        $location =  $appointment->person_address ?? 'Online';

        // Google Calendar web URL
        $googleUrl = sprintf(
            'https://calendar.google.com/calendar/render?action=TEMPLATE&text=%s&dates=%s/%s&details=%s&location=%s&ctz=%s',
            urlencode($title),
            $start->format('Ymd\THis'),
            $end->format('Ymd\THis'),
            urlencode($description),
            urlencode($location),
            urlencode($calendarTz)
        );

        if ($type === 'google') {
            return redirect($googleUrl);
        }

        // ICS content for Outlook & Apple
        $icsContent = "BEGIN:VCALENDAR\r\n" .
            "VERSION:2.0\r\n" .
            "PRODID:-//YourApp//EN\r\n" .
            "BEGIN:VEVENT\r\n" .
            "UID:" . uniqid() . "@yourapp.com\r\n" .
            "SUMMARY:" . addslashes($title) . "\r\n" .
            "DESCRIPTION:" . addslashes($description) . "\r\n" .
            "LOCATION:" . addslashes($location) . "\r\n" .
            "DTSTART:" . $start->copy()->setTimezone('UTC')->format('Ymd\THis\Z') . "\r\n" .
            "DTEND:" . $end->copy()->setTimezone('UTC')->format('Ymd\THis\Z') . "\r\n" .
            "END:VEVENT\r\n" .
            "END:VCALENDAR\r\n";

        $fileName = 'appointment-' . $appointment->id . '.ics';

        return response($icsContent)
            ->header('Content-Type', 'text/calendar')
            ->header('Content-Disposition', "attachment; filename=\"{$fileName}\"");
    }



    public function update(CalendarAppointmentRequest $request, $id)
    {
        try {
            $validated = $request->validated();

            $appointment = CalendarAppointment::findOrFail($id);

            // Calendar & team member
            $calendarId = $validated['calendar_id'] ?? $appointment->calendar_id;
            $calendar = Calendar::with('timezone')->findOrFail($calendarId);
            $teamMemberId = $validated['team_member'] ?? $appointment->team_member;

            // Timezones
            $userTimezone = $validated['user_timezone'] ?? $appointment->user_timezone ?? 'UTC';
            $calendarTimezone = $calendar->timezone->name ?? config('app.timezone');

            // Parse and convert times
            $startTimeUser = Carbon::parse($validated['start_time'], $userTimezone);
            $endTimeUser = Carbon::parse($validated['end_time'], $userTimezone);

            $startTimeCal = $startTimeUser->clone()->setTimezone($calendarTimezone);
            $endTimeCal = $endTimeUser->clone()->setTimezone($calendarTimezone);

            $startTimeUTC = $startTimeCal->clone()->setTimezone('UTC');
            $endTimeUTC = $endTimeCal->clone()->setTimezone('UTC');

            // Handle contact
            $contactId = $validated['contact_id'] ?? $appointment->contact_id;
            $profileResponse = (new BusinessProfileController())->getBusinessProfile($request);
            $company = $profileResponse->getData(true)['data']['company'];
            $contactEmail = $validated['email'] ?? null;

            if (!empty($validated['email']) && is_null($contactId)) {
                $contactId = Contact::where('email', $validated['email'])->value('id');

                if (!$contactId) {
                    $contact = Contact::create([
                        'first_name'    => $validated['first_name'] ?? null,
                        'last_name'     => $validated['last_name'] ?? null,
                        'email'         => $validated['email'],
                        'phone'         => $validated['phone'] ?? null,
                        'status'        => 'PROTECT',
                        'home_phone_no' => $validated['phone'] ?? null,
                        'office_no'     => $company->id ?? null,
                    ]);

                    $contactId = $contact->id;
                }
            }

            // Fill missing contact data
            $first_name = $validated['first_name'] ?? null;
            $last_name = $validated['last_name'] ?? null;
            $email = $validated['email'] ?? null;
            $phone_no = $validated['phone'] ?? null;

            if (!is_null($contactId)) {
                $contact = Contact::find($contactId);
                if ($contact) {
                    $first_name = $first_name ?? $contact->first_name;
                    $last_name = $last_name ?? $contact->last_name;
                    $email = $email ?? $contact->email;
                    $phone_no = $phone_no ?? $contact->phone_no;
                    $contactEmail = $contact->email;
                }
            }

            // Conflict check (exclude this appointment)
            $exists = CalendarAppointment::where('calendar_id', $calendar->id)
                ->where('id', '!=', $appointment->id)
                ->where('record_status', 1)
                ->where(function ($q) use ($startTimeUTC, $endTimeUTC) {
                    $q->where('start_time', '<', $endTimeUTC)
                        ->where('end_time', '>', $startTimeUTC);
                })->exists();

            if ($exists) {
                return apiResponse(409, "Selected slot is already booked");
            }

            // Update appointment
            $appointment->update([
                'calendar_id'       => $calendar->id,
                'first_name'        => $first_name,
                'last_name'         => $last_name,
                'email'             => $email,
                'phone'             => $phone_no,
                'appointment_title' => $validated['appointment_title'] ?? $appointment->appointment_title,
                'team_member'       => $teamMemberId,
                'contact_id'        => $contactId,
                'status'            => $validated['status'] ?? $appointment->status,
                'start_time'        => $startTimeUTC,
                'end_time'          => $endTimeUTC,
                'additional_info'   => $validated['additional_info'] ?? $appointment->additional_info,
                'meeting_location'  => $validated['meeting_location'] ?? $appointment->meeting_location,
                'meeting_url'       => $validated['meeting_url'] ?? $appointment->meeting_url,
                'appointment_source' => $validated['appointment_source'] ?? $appointment->appointment_source,
                'opportunity_id'    => $validated['opportunity_id'] ?? $appointment->opportunity_id,
                'reminder_enabled'  => $validated['reminder_enabled'] ?? $appointment->reminder_enabled,
                'reminder_before_minutes' => $validated['reminder_before_minutes'] ?? $appointment->reminder_before_minutes,
                'user_timezone'     => $userTimezone,
                'reminder_type'     => $validated['reminder_type'] ?? $appointment->reminder_type,
                'person_address'    => $validated['person_address'] ?? $appointment->person_address,
                'appointment_color' => $validated['appointment_color'] ?? null,
                'google_event_id'   => $validated['google_event_id'] ?? $appointment->google_event_id,
                'outlook_meeting_id'=> $validated['outlook_meeting_id'] ?? $appointment->outlook_meeting_id,
            ]);

            // Refresh appointment to get updated data
            $appointment->refresh();

            // Update Google Calendar event if integration exists
            try {
                $platform = strtolower($validated['meeting_platform'] ?? '');
                $isGooglePrimary = in_array($platform, ['google', 'zoom', 'custom']);
                $this->updateGoogleCalendarEvent($appointment, $isGooglePrimary);
            } catch (\Exception $googleException) {
                Log::warning('Failed to update Google Calendar event', [
                    'appointment_id' => $appointment->id,
                    'error' => $googleException->getMessage()
                ]);
            }

            // Update Zoom Meeting if exists
            try {
                if ($appointment->zoom_meeting_id) {
                    $this->updateZoomMeeting($appointment);
                } elseif (($validated['meeting_platform'] ?? '') === 'zoom') {
                     // Convert to Zoom if platform changed
                     $zoomMeetData = $this->createZoomMeeting($appointment);
                     if ($zoomMeetData) {
                         $appointment->meeting_url = $zoomMeetData['join_url'];
                         $appointment->zoom_meeting_id = $zoomMeetData['meeting_id'];
                         $appointment->save();
                     }
                }
            } catch (\Exception $zoomException) {
                Log::warning('Failed to update Zoom meeting', [
                    'appointment_id' => $appointment->id,
                    'error' => $zoomException->getMessage()
                ]);
            }

            // Update Outlook Meeting if exists
            try {
                if ($appointment->outlook_meeting_id) {
                    $this->updateOutlookMeeting($appointment);
                } elseif (($validated['meeting_platform'] ?? '') === 'teams') {
                    // Convert to Outlook if platform changed
                    $outlookMeetData = $this->createOutlookMeeting($appointment);
                    if ($outlookMeetData) {
                        $appointment->meeting_url = $outlookMeetData['meet_link'];
                        $appointment->outlook_meeting_id = $outlookMeetData['event_id'];
                        $appointment->save();
                    }
                }
            } catch (\Exception $outlookException) {
                Log::warning('Failed to update Outlook meeting', [
                    'appointment_id' => $appointment->id,
                    'error' => $outlookException->getMessage()
                ]);
            }

            // Send updated mail (optional)
            try {
                $employee = Employee::find($teamMemberId);
                $contact = Contact::find($contactId);

                Mail::to($contactEmail)
                    ->cc([$employee?->work_email])
                    ->send(new CalendarAppointmentScheduleMail($company, $employee, $appointment, $contact, $calendar));
            } catch (\Exception $mailException) {
                return apiResponse(200, "Appointment updated but failed to send email: " . $mailException->getMessage(), new CalendarAppointmentResource($appointment));
            }

            return apiResponse(200, "Appointment updated successfully", new CalendarAppointmentResource($appointment));
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to update appointment: " . $e->getMessage());
        }
    }

    /**
     * Detach (Delete) External Meeting (Google/Zoom/Teams)
     * Used when switching platforms in Frontend
     */
    public function detachMeetingPlatform(Request $request, $id)
    {
        try {
            $appointment = CalendarAppointment::findOrFail($id);
            $platform = strtolower($request->input('platform', '')); // 'google', 'zoom', 'teams'

            if ($platform === 'google' && $appointment->google_event_id) {
                try {
                    $this->deleteGoogleCalendarEvent($appointment);
                } catch (\Exception $e) {
                    Log::error("Failed to delete Google Event: " . $e->getMessage());
                }
                $appointment->google_event_id = null;
                // Only clear URL if it looks like a Google Meet URL
                if (str_contains($appointment->meeting_url, 'meet.google.com')) {
                    $appointment->meeting_url = null;
                }
            } 
            elseif ($platform === 'zoom' && $appointment->zoom_meeting_id) {
                try {
                    $this->deleteZoomMeeting($appointment);
                } catch (\Exception $e) {
                    Log::error("Failed to delete Zoom Meeting: " . $e->getMessage());
                }
                $appointment->zoom_meeting_id = null;
                if (str_contains($appointment->meeting_url, 'zoom.us')) {
                    $appointment->meeting_url = null;
                }
            } 
            elseif ($platform === 'teams' && $appointment->outlook_meeting_id) {
                try {
                    $this->deleteOutlookMeeting($appointment);
                } catch (\Exception $e) {
                    Log::error("Failed to delete Outlook Meeting: " . $e->getMessage());
                }
                $appointment->outlook_meeting_id = null;
                if (str_contains($appointment->meeting_url, 'teams.microsoft.com')) {
                    $appointment->meeting_url = null;
                }
            }

            $appointment->save();

            return apiResponse(200, "Meeting detatched successfully", new CalendarAppointmentResource($appointment));

        } catch (\Exception $e) {
            return apiResponse(500, "Failed to detach meeting: " . $e->getMessage());
        }
    }

    public function updateEventAppointment(CalendarAppointmentRequest $request, $id)
    {
        try {
            $validated = $request->validated();

            $appointment = CalendarAppointment::findOrFail($id);

            $calendarId = $validated['calendar_id'] ?? $appointment->calendar_id;
            $calendar = Calendar::with('timezone')->findOrFail($calendarId);
            $teamMemberId = $validated['team_member'] ?? $appointment->team_member;

            // Timezone handling
            $userTimezone = $validated['user_timezone'] ?? $appointment->user_timezone ?? 'Asia/Kolkata';
            $calendarTimezone = $calendar->timezone->name ?? config('app.timezone');

            // Convert user timezone → calendar timezone → UTC
            $startTimeUser = Carbon::parse($validated['start_time'], $userTimezone);
            $endTimeUser = Carbon::parse($validated['end_time'], $userTimezone);

            $startTimeCal = $startTimeUser->clone()->setTimezone($calendarTimezone);
            $endTimeCal = $endTimeUser->clone()->setTimezone($calendarTimezone);

            $startTimeUTC = $startTimeCal->clone()->setTimezone('UTC');
            $endTimeUTC = $endTimeCal->clone()->setTimezone('UTC');



            $company = getUserCompanyDetails();

            // --- Handle Guest List ---
            $guestEmails = $validated['guest_list'] ?? [];
            $finalGuestList = [];
            $contactIdsToSync = [];

            foreach ($guestEmails as $email) {
                $contact = Contact::where('email', $email)->first();

                if ($contact) {
                    $finalGuestList[] = [
                        'contact_id' => $contact->id,
                        'email' => $contact->email,
                    ];
                    $contactIdsToSync[] = $contact->id;
                } else {
                    $finalGuestList[] = [
                        'contact_id' => null,
                        'email' => $email,
                    ];
                }
            }

            // Update appointment
            $appointment->update([
                'calendar_id'       => $calendar->id,
                'appointment_title' => $validated['appointment_title'] ?? $appointment->appointment_title,
                'team_member'       => $teamMemberId,
                'status'            => $validated['status'] ?? $appointment->status,
                'start_time'        => $startTimeUTC,
                'end_time'          => $endTimeUTC,
                'additional_info'   => $validated['additional_info'] ?? $appointment->additional_info,
                'meeting_location'  => $validated['meeting_location'] ?? $appointment->meeting_location,
                'meeting_url'       => $validated['meeting_url'] ?? $appointment->meeting_url,
                'appointment_source' => $validated['appointment_source'] ?? $appointment->appointment_source,
                'opportunity_id'    => $validated['opportunity_id'] ?? $appointment->opportunity_id,
                'reminder_enabled'  => $validated['reminder_enabled'] ?? $appointment->reminder_enabled,
                'reminder_before_minutes' => $validated['reminder_before_minutes'] ?? $appointment->reminder_before_minutes,
                'user_timezone'     => $userTimezone,
                'reminder_type'     => $validated['reminder_type'] ?? $appointment->reminder_type,
                'person_address'    => $validated['person_address'] ?? $appointment->person_address,
                'guest_list'        => $finalGuestList,
                'appointment_color' => $validated['appointment_color'] ?? null,
            ]);

            // Refresh appointment to get updated data
            $appointment->refresh();

            // Update Google Calendar event if integration exists
            if($appointment->google_event_id !== null){
                try {
                    $platform = strtolower($validated['meeting_platform'] ?? '');
                    // Treat as Primary (send invites) if Google OR Zoom/Custom.
                    // Only suppress if Teams (since Teams handles it).
                    $isGooglePrimary = in_array($platform, ['google', 'zoom', 'custom']);
                    
                    $this->updateGoogleCalendarEvent($appointment, $isGooglePrimary);
                } catch (\Exception $googleException) {
                    Log::warning('Failed to update Google Calendar event', [
                        'appointment_id' => $appointment->id,
                        'error' => $googleException->getMessage()
                    ]);
                    // Continue even if Google Calendar event update fails
                }
            } elseif($appointment->google_event_id === null && $validated['meeting_platform'] == 'google'){
                
                try {
                    $googleEventId = $this->createGoogleCalendarEventNew($appointment);
                    
                    if ($googleEventId) {
                        
                        $appointment->google_event_id = $googleEventId['id'];

                        $appointment->meeting_url = $googleEventId['meet_link'];
                        $appointment->save();
                        
                    }
                } catch (\Exception $googleException) {
                    Log::warning('Failed to create Google Calendar event', [
                        'appointment_id' => $appointment->id,
                        'error' => $googleException->getMessage()
                    ]);
                    // Continue even if Google Calendar event creation fails
                }
            }

            // Handle Zoom meeting updates
            $meetingPlatform = strtolower($validated['meeting_platform'] ?? '');
            
            if ($meetingPlatform == 'zoom') {
                if ($appointment->zoom_meeting_id) {
                    // Update existing Zoom meeting
                    try {
                        $test = $this->updateZoomMeeting($appointment);
                        // dd($test);
                    } catch (\Exception $zoomException) {
                        Log::warning('Failed to update Zoom meeting', [
                            'appointment_id' => $appointment->id,
                            'error' => $zoomException->getMessage()
                        ]);
                    }
                } else {
                    // Create new Zoom meeting
                    try {
                        $zoomMeetData = $this->createZoomMeeting($appointment);
                        // dd($zoomMeetData);
                        if ($zoomMeetData) {
                            $appointment->meeting_url = $zoomMeetData['join_url'];
                            $appointment->zoom_meeting_id = $zoomMeetData['meeting_id'];
                            $appointment->save();
                        }
                    } catch (\Exception $zoomException) {
                        dd($zoomException,'error');
                        Log::warning('Failed to create Zoom meeting', [
                            'appointment_id' => $appointment->id,
                            'error' => $zoomException->getMessage()
                        ]);
                    }
                }
            }

            if ($meetingPlatform == 'teams') {
                if ($appointment->outlook_meeting_id) {
                    // Update existing Zoom meeting
                    try {
                        $test = $this->updateOutlookMeeting($appointment);
                        // dd($test);
                    } catch (\Exception $outlookException) {
                        Log::warning('Failed to update Outlook meeting', [
                            'appointment_id' => $appointment->id,
                            'error' => $outlookException->getMessage()
                        ]);
                    }
                } else {
                    // Create new Outlook meeting
                    try {
                        $outlookMeetData = $this->createOutlookMeeting($appointment);
                        
                        if ($outlookMeetData) {
                            $appointment->meeting_url = $outlookMeetData['meet_link'];
                            $appointment->outlook_meeting_id = $outlookMeetData['event_id'];
                            $appointment->save();
                        }
                    } catch (\Exception $outlookException) {
                        dd($outlookException,'error');
                        Log::warning('Failed to create Outlook meeting', [
                            'appointment_id' => $appointment->id,
                            'error' => $outlookException->getMessage()
                        ]);
                    }
                }
            }

           

            // Sync only contacts that exist
            $appointment->contacts()->sync($contactIdsToSync);
            try {
                $this->emailSequenceService->triggerWelcomeEmails('Appointment Update', 'Appointment', $id);
            } catch (\Exception $e) {
                // Log error but continue
            }
            // --- Send emails ---
            // try {
            //     $employee = Employee::find($teamMemberId);

            //     foreach ($finalGuestList as $guest) {
            //         if ($guest['contact_id']) {
            //             $guestContact = Contact::find($guest['contact_id']);
            //             Mail::to($guest['email'])->send(
            //                 new CalendarAppointmentForContactMail($company, $employee, $appointment, $guestContact, $userTimezone)
            //             );
            //         } else {
            //             Mail::to($guest['email'])->send(
            //                 new CalendarAppointmentForContactMail($company, $employee, $appointment, null, $userTimezone)
            //             );
            //         }
            //     }

            //     Mail::to($employee?->work_email)->send(
            //         new CalendarAppointmentScheduleMail($company, $employee, $appointment, null, $calendar)
            //     );
            // } catch (\Exception $mailException) {
            //     return apiResponse(200, "Appointment updated but mail failed: " . $mailException->getMessage());
            // }

            return apiResponse(200, "Appointment updated successfully", new CalendarAppointmentResource($appointment));
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to update appointment: " . $e->getMessage());
        }
    }



    public function destroy($id)
    {
        try {
            $appointment = CalendarAppointment::findOrFail($id);
            
            // Delete Google Calendar event if integration exists
            try {
                $this->deleteGoogleCalendarEvent($appointment);
            } catch (\Exception $googleException) {
                Log::warning('Failed to delete Google Calendar event', [
                    'appointment_id' => $appointment->id,
                    'error' => $googleException->getMessage()
                ]);
            }

            // Delete Zoom Meeting if exists
            try {
                $this->deleteZoomMeeting($appointment);
            } catch (\Exception $zoomException) {
                Log::warning('Failed to delete Zoom meeting', [
                    'appointment_id' => $appointment->id,
                    'error' => $zoomException->getMessage()
                ]);
            }

            // Delete Outlook/Teams Meeting if exists
            try {
                $this->deleteOutlookMeeting($appointment);
            } catch (\Exception $outlookException) {
                Log::warning('Failed to delete Outlook meeting', [
                    'appointment_id' => $appointment->id,
                    'error' => $outlookException->getMessage()
                ]);
            }
            
            $appointment->delete(); // This is soft-delete. For hard delete, use forceDelete:
            // $appointment->forceDelete();

            return apiResponse(200, "Appointment deleted successfully");
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to delete appointment: " . $e->getMessage());
        }
    }

    /**
     * Show a single appointment.
     */
    public function show(CalendarAppointment $appointment)
    {
        try {
            return apiResponse(200, "Appointment retrieved successfully", new CalendarAppointmentResource($appointment));
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to retrieve appointment: " . $e->getMessage());
        }
    }

    public function showDetail(Request $request,$id)
    {
        try {
            $appointment = CalendarAppointment::select([
                'id',
                'calendar_id',
                'guest_list',
                'appointment_color',
                'start_time',
                'end_time',
                'additional_info',
                'meeting_url',
                'person_address',
                'reminder_enabled',
                'reminder_before_minutes',
                'user_timezone',
                'reminder_type',
                'appointment_source',
                'meeting_location',
                'appointment_title',
            ])->findOrFail($id);

            return apiResponse(200, "Appointment retrieved successfully", new CalendarAppointmentResource($appointment, 'detail'));

        } catch (\Exception $e) {
            return apiResponse(500, "Failed to retrieve appointment: " . $e->getMessage());
        }
    }

    /**
     * Check available slots for a given calendar & date.
     */
    // public function availability(Request $request, $calendarId)
    // {
    //     try {
    //         $request->validate(['date' => 'required|date']);

    //         $calendar = Calendar::with('timezone')->findOrFail($calendarId);
    //         $timezone = $calendar->timezone->name ?? config('app.timezone');
    //         $date = $request->date;

    //         $meetingDuration = $this->timeToMinutes($calendar->meeting_duration);

    //         // Use weekly availability from calendar, fallback to default hours
    //         $weeklyAvailability = $calendar->weekly_availability ?? [
    //             'Mon' => [['start_time' => '09:00', 'end_time' => '17:00']],
    //             'Tue' => [['start_time' => '09:00', 'end_time' => '17:00']],
    //             'Wed' => [['start_time' => '09:00', 'end_time' => '17:00']],
    //             'Thu' => [['start_time' => '09:00', 'end_time' => '17:00']],
    //             'Fri' => [['start_time' => '09:00', 'end_time' => '17:00']],
    //         ];

    //         $dayName = Carbon::parse($date)->format('D');
    //         $workingHours = $weeklyAvailability[$dayName] ?? [['start_time' => '09:00', 'end_time' => '17:00']];

    //         $slots = [];

    //         foreach ($workingHours as $range) {
    //             $start = Carbon::parse("{$date} {$range['start_time']}", $timezone);
    //             $end   = Carbon::parse("{$date} {$range['end_time']}", $timezone);

    //             while ($start->copy()->addMinutes($meetingDuration) <= $end) {
    //                 $slotEnd = $start->copy()->addMinutes($meetingDuration);

    //                 // Check if slot overlaps with existing appointments
    //                 $isBooked = CalendarAppointment::where('calendar_id', $calendar->id)
    //                     ->where('record_status', 1)
    //                     ->where(function($q) use ($start, $slotEnd) {
    //                         $q->where(function ($q2) use ($start, $slotEnd) {
    //                             $q2->whereBetween('start_time', [$start, $slotEnd])
    //                                ->orWhereBetween('end_time', [$start, $slotEnd]);
    //                         })
    //                         ->orWhere(function($q3) use ($start, $slotEnd) {
    //                             $q3->where('start_time', '<', $start)
    //                                ->where('end_time', '>', $slotEnd);
    //                         });
    //                     })->exists();

    //                 if (!$isBooked) {
    //                     $slots[] = [
    //                         'start_time' => $start->format('Y-m-d H:i'),
    //                         'end_time'   => $slotEnd->format('Y-m-d H:i'),
    //                     ];
    //                 }

    //                 // Move to next slot (slot interval)
    //                 $slotInterval = $this->timeToMinutes($calendar->slot_interval ?? '00:15:00');
    //                 $start->addMinutes($slotInterval);
    //             }
    //         }

    //         return apiResponse(200, "Available slots retrieved", $slots);

    //     } catch (\Exception $e) {
    //         return apiResponse(500, "Failed to retrieve availability: " . $e->getMessage());
    //     }
    // }

    public function availability(Request $request, $calendarId)
    {
        try {
            $request->validate(['date' => 'required|date']);

            // Detect user timezone
            $userTimezone = $request->header('X-Timezone');
            if (!$userTimezone) {
                $ip = $request->ip();
                try {
                    $response = Http::get("https://ipapi.co/{$ip}/json/");
                    $userTimezone = ($response->ok() && isset($response['timezone'])) ? $response['timezone'] : 'UTC';
                } catch (\Exception $e) {
                    $userTimezone = 'UTC';
                }
            }

            $requestDate = $request->query('date');
            $debug = $request->query('debug', true);

            // Fetch calendar
            $calendar = Calendar::with('timezone')->findOrFail($calendarId);
            $calendarTimezone = optional($calendar->timezone)->name ?? config('app.timezone');
            $weeklyAvailability = $calendar->weekly_availability ?? [];

            $slots = [];
            $debugLog = [];

            // Loop -1,0,+1 days for cross-day slots
            foreach ([-1, 0, 1] as $dayOffset) {
                $carbonDate = Carbon::parse($requestDate, $calendarTimezone)->addDays($dayOffset);
                $dayNameCal = $carbonDate->format('D');
                $dayAvailability = $weeklyAvailability[$dayNameCal] ?? [];

                foreach ($dayAvailability as $range) {
                    $meetingDuration = $this->timeToMinutes($calendar->meeting_duration);
                    $slotInterval = $this->timeToMinutes($calendar->slot_interval ?: '30 minutes');

                    $result = $this->generateSlots(
                        $calendar->id,
                        $carbonDate->toDateString(),
                        $calendarTimezone,
                        $range['start_time'],
                        $range['end_time'],
                        $userTimezone,
                        $meetingDuration,
                        $slotInterval,
                        $requestDate,
                        $debug
                    );

                    $slots = array_merge($slots, $result['slots']);
                    $debugLog = array_merge($debugLog, $result['debug_log']);
                }
            }

            return apiResponse(
                200,
                empty($slots) ? 'No available slots for the selected date' : 'Availability fetched successfully',
                [
                    'calendar' => [
                        'id' => $calendar->id,
                        'name' => $calendar->name,
                        'description' => $calendar->description,
                        'meeting_duration' => $this->formatDuration($calendar->meeting_duration),
                        'slot_interval' => $this->formatDuration($calendar->slot_interval ?: '30 minutes'),
                        'timezone_id' => $calendar->timezone_id,
                        'timezone' => $calendarTimezone,
                        'weekly_availability' => $calendar->weekly_availability,
                    ],
                    'date' => $requestDate,
                    'slots' => $slots,
                    'user_timezone' => $userTimezone,
                ]
            );
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to retrieve availability: " . $e->getMessage());
        }
    }

    /**
     * Generates available slots for a given date, respecting calendar and user timezones.
     */
    protected function generateSlots(
        int $calendarId,
        string $date,
        string $calendarTimezone,
        string $rangeStart,
        string $rangeEnd,
        string $userTimezone,
        int $meetingDuration,
        int $slotInterval,
        string $requestedDate,
        bool $debug = false
    ) {
        $slots = [];
        $debugLog = [];

        $start = Carbon::parse("{$date} {$rangeStart}", $calendarTimezone);
        $end = Carbon::parse("{$date} {$rangeEnd}", $calendarTimezone);

        while ($start->copy()->addMinutes($meetingDuration) <= $end) {
            $slotEnd = $start->copy()->addMinutes($meetingDuration);

            $isBooked = CalendarAppointment::where('calendar_id', $calendarId)
                ->where('record_status', 1)
                ->where(function ($q) use ($start, $slotEnd) {
                    $q->where(function ($q2) use ($start, $slotEnd) {
                        $q2->whereBetween('start_time', [$start, $slotEnd])
                            ->orWhereBetween('end_time', [$start, $slotEnd]);
                    })
                        ->orWhere(function ($q3) use ($start, $slotEnd) {
                            $q3->where('start_time', '<', $start)
                                ->where('end_time', '>', $slotEnd);
                        });
                })->exists();

            $slotUserStart = $start->copy()->setTimezone($userTimezone);
            $slotUserEnd = $slotEnd->copy()->setTimezone($userTimezone);

            $overlaps = ($slotUserStart->toDateString() === $requestedDate);

            if ($debug) {
                $debugLog[] = [
                    'slotStartCal' => $start->toDateTimeString(),
                    'slotEndCal' => $slotEnd->toDateTimeString(),
                    'slotUserStart' => $slotUserStart->toDateTimeString(),
                    'slotUserEnd' => $slotUserEnd->toDateTimeString(),
                    'overlapsRequestedDate' => $overlaps,
                    'isBooked' => $isBooked,
                ];
            }

            if (!$isBooked && $overlaps) {
                $slots[] = [
                    'start_time' => $slotUserStart->format('Y-m-d h:i A'),
                    'end_time' => $slotUserEnd->format('Y-m-d h:i A'),
                    'calendar_timezone_time' => [
                        'start' => $start->format('Y-m-d h:i A'),
                        'end' => $slotEnd->format('Y-m-d h:i A'),
                        'timezone' => $calendarTimezone,
                    ],
                    'user_timezone_time' => [
                        'start' => $slotUserStart->format('Y-m-d h:i A'),
                        'end' => $slotUserEnd->format('Y-m-d h:i A'),
                        'timezone' => $userTimezone,
                    ],
                ];
            }

            $start->addMinutes($slotInterval);
        }

        return ['slots' => $slots, 'debug_log' => $debugLog];
    }

    /**
     * Convert duration like "HH:MM:SS" or numeric to minutes.
     */
    private function timeToMinutes($duration)
    {
        try {
            if (is_numeric($duration)) return (int)$duration;

            // Handle HH:MM:SS or HH:MM
            $parts = explode(':', $duration);
            if (count($parts) === 3) {
                return ((int)$parts[0] * 60) + (int)$parts[1];
            } elseif (count($parts) === 2) {
                return ((int)$parts[0] * 60) + (int)$parts[1];
            }

            return 30; // fallback
        } catch (\Exception $e) {
            return 30;
        }
    }
    private function formatDuration($time)
    {
        $minutes = $this->timeToMinutes($time);

        if ($minutes < 60) {
            return $minutes . ' minutes';
        }

        $hours = floor($minutes / 60);
        $remaining = $minutes % 60;

        return $remaining > 0
            ? "{$hours}h {$remaining}m"
            : "{$hours} hours";
    }
    /**
     * Cancel an appointment
     */
    public function cancel(Request $request, $id)
    {
        try {
            $appointment = CalendarAppointment::findOrFail($id);

            $appointment->status = 'cancelled';
            $appointment->save();

            return apiResponse(200, "Appointment cancelled successfully", new CalendarAppointmentResource($appointment));
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to cancel appointment: " . $e->getMessage());
        }
    }

    /**
     * Reschedule an appointment
     */
    public function reschedule(Request $request, $id)
    {
        try {
            $appointment = CalendarAppointment::findOrFail($id);

            $request->validate([
                'start_time' => 'required|date',
                'end_time'   => 'required|date|after:start_time',
            ]);

            $startTime = Carbon::parse($request->start_time);
            $endTime   = Carbon::parse($request->end_time);

            $exists = CalendarAppointment::where('calendar_id', $appointment->calendar_id)
                ->where('id', '!=', $appointment->id)
                ->where('record_status', 1)
                ->where(function ($q) use ($startTime, $endTime) {
                    $q->where('start_time', '<', $endTime)
                        ->where('end_time', '>', $startTime);
                })
                ->exists();

            if ($exists) {
                return apiResponse(409, "Selected slot is already booked");
            }

            $appointment->start_time = $startTime;
            $appointment->end_time   = $endTime;
            $appointment->status     = 'rescheduled';
            $appointment->save();

            return apiResponse(200, "Appointment rescheduled successfully", new CalendarAppointmentResource($appointment));
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to reschedule appointment: " . $e->getMessage());
        }
    }

    /**
     * Convert duration like "HH:MM:SS" or numeric to minutes.
     */

    /**
     * Get Google Calendar client with authenticated token
     */
    private function getGoogleCalendarClient()
    {
        $userId = auth()->id();
        $integration = Integration::getDefault('google_calendar', $userId);

        if (!$integration) {
            return null;
        }

        try {
            $data = json_decode(Crypt::decryptString($integration->value), true);
            $client = new GoogleClient();
            $client->setClientId(config('services.google_calendar.client_id'));
            $client->setClientSecret(config('services.google_calendar.client_secret'));
            $client->setRedirectUri(config('services.google_calendar.redirect_uri'));
            $client->setAccessType('offline');
            $client->setScopes([
                'https://www.googleapis.com/auth/calendar.events',
                'https://www.googleapis.com/auth/userinfo.email'
            ]);
            $client->setAccessToken($data);

            // Refresh if expired
            if ($client->isAccessTokenExpired()) {
                $refreshToken = $data['refresh_token'] ?? null;
                if ($refreshToken) {
                    $newToken = $client->fetchAccessTokenWithRefreshToken($refreshToken);
                    
                    if (isset($newToken['error'])) {
                        Log::error('Google Calendar token refresh failed', ['error' => $newToken['error']]);
                        
                        // Mark integration as error to prompt reconnect
                        $integration->status = 'error';
                        $integration->save();

                        return null;
                    }

                    // Update DB with new token
                    $data['access_token'] = $newToken['access_token'];
                    $data['expires_in'] = $newToken['expires_in'];
                    $data['created'] = time();
                    $integration->value = Crypt::encryptString(json_encode($data));
                    $integration->save();
                } else {
                    Log::error('Google Calendar token expired and no refresh token available');
                    return null;
                }
            }

            return $client;
        } catch (\Exception $e) {
            Log::error('Failed to get Google Calendar client', ['error' => $e->getMessage()]);
            return null;
        }
    }

    /**
     * Create Google Calendar event for appointment
     */
    private function createGoogleCalendarEvent(CalendarAppointment $appointment)
    {
        $client = $this->getGoogleCalendarClient();
        if (!$client) {
            return null;
        }

        try {
            $service = new \Google\Service\Calendar($client);
            
            // Prepare attendees from guest list
            $attendees = [];
            if ($appointment->guest_list && is_array($appointment->guest_list)) {
                foreach ($appointment->guest_list as $guest) {
                    if (isset($guest['email'])) {
                        $attendees[] = ['email' => $guest['email']];
                    }
                }
            }
            
            // Add contact email if available
            if ($appointment->email && !in_array($appointment->email, array_column($attendees, 'email'))) {
                $attendees[] = ['email' => $appointment->email];
            }

            $calendar = $appointment->calendar;
            $timezone = $calendar->timezone->name ?? config('app.timezone');
            
            $eventData = [
                'summary' => $appointment->appointment_title ?? 'Appointment',
                'description' => $appointment->additional_info ?? '',
                'start' => [
                    'dateTime' => Carbon::parse($appointment->start_time)->setTimezone($timezone)->toIso8601String(),
                    'timeZone' => $timezone
                ],
                'end' => [
                    'dateTime' => Carbon::parse($appointment->end_time)->setTimezone($timezone)->toIso8601String(),
                    'timeZone' => $timezone
                ],
                'conferenceData' => [
                    'createRequest' => [
                        'requestId' => uniqid(),
                        'conferenceSolutionKey' => ['type' => 'hangoutsMeet']
                    ]
                ]
            ];
            
            // Add location if available
            if ($appointment->meeting_location) {
                $eventData['location'] = $appointment->meeting_location;
            } elseif ($appointment->person_address) {
                $eventData['location'] = $appointment->person_address;
            }
            
            // Add attendees if provided
            if (!empty($attendees)) {
                $eventData['attendees'] = $attendees;
            }
            
            $event = new \Google\Service\Calendar\Event($eventData);
            $calendarId = 'primary';
            $event = $service->events->insert($calendarId, $event, ['conferenceDataVersion' => 1]);

            return $event->id;
        } catch (\Exception $e) {
            Log::error('Failed to create Google Calendar event', [
                'appointment_id' => $appointment->id,
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }
    private function createGoogleCalendarEventNew(CalendarAppointment $appointment)
    {
        $client = $this->getGoogleCalendarClient();
        if (!$client) {
            return null;
        }

        try {
            $service = new \Google\Service\Calendar($client);
            
            // Prepare attendees from guest list
            $attendees = [];
            if ($appointment->guest_list && is_array($appointment->guest_list)) {
                foreach ($appointment->guest_list as $guest) {
                    if (isset($guest['email'])) {
                        $attendees[] = ['email' => $guest['email']];
                    }
                }
            }
            
            // Add contact email if available
            if ($appointment->email && !in_array($appointment->email, array_column($attendees, 'email'))) {
                $attendees[] = ['email' => $appointment->email];
            }

            $calendar = $appointment->calendar;
            $timezone = $calendar->timezone->name ?? config('app.timezone');
            
            $eventData = [
                'summary' => $appointment->appointment_title ?? 'Appointment',
                'description' => $appointment->additional_info ?? '',
                'start' => [
                    'dateTime' => Carbon::parse($appointment->start_time)->setTimezone($timezone)->toIso8601String(),
                    'timeZone' => $timezone
                ],
                'end' => [
                    'dateTime' => Carbon::parse($appointment->end_time)->setTimezone($timezone)->toIso8601String(),
                    'timeZone' => $timezone
                ],
                'conferenceData' => [
                    'createRequest' => [
                        'requestId' => uniqid(),
                        'conferenceSolutionKey' => ['type' => 'hangoutsMeet']
                    ]
                ]
            ];
            
            // Add location if available
            if ($appointment->meeting_location) {
                $eventData['location'] = $appointment->meeting_location;
            } elseif ($appointment->person_address) {
                $eventData['location'] = $appointment->person_address;
            }
            
            // Add attendees if provided
            if (!empty($attendees)) {
                $eventData['attendees'] = $attendees;
            }
            
            $event = new \Google\Service\Calendar\Event($eventData);
            $calendarId = 'primary';
            $event = $service->events->insert($calendarId, $event, ['conferenceDataVersion' => 1, 'sendUpdates' => 'all']);

            return ['id' => $event->id, 'meet_link' => $event->conferenceData->entryPoints[0]->uri];
        } catch (\Exception $e) {
            Log::error('Failed to create Google Calendar event', [
                'appointment_id' => $appointment->id,
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }

    /**
     * Update Google Calendar event for appointment
     */
    // private function updateGoogleCalendarEvent(CalendarAppointment $appointment)
    // {
    //     if (!$appointment->google_event_id) {
    //         // If no event ID, try to create one
    //         $eventId = $this->createGoogleCalendarEvent($appointment);
    //         if ($eventId) {
    //             $appointment->google_event_id = $eventId;
    //             $appointment->save();
    //         }
    //         return;
    //     }

    //     $client = $this->getGoogleCalendarClient();
    //     if (!$client) {
    //         return;
    //     }

    //     try {
    //         $service = new \Google\Service\Calendar($client);
            
    //         // Get existing event
    //         $calendarId = 'primary';
    //         $event = $service->events->get($calendarId, $appointment->google_event_id);
    //         dd($calendarId, $appointment->google_event_id, $event);
    //         // Prepare attendees from guest list
    //         $attendees = [];
    //         if ($appointment->guest_list && is_array($appointment->guest_list)) {
    //             foreach ($appointment->guest_list as $guest) {
    //                 if (isset($guest['email'])) {
    //                     $attendees[] = ['email' => $guest['email']];
    //                 }
    //             }
    //         }
            
    //         // Add contact email if available
    //         if ($appointment->email && !in_array($appointment->email, array_column($attendees, 'email'))) {
    //             $attendees[] = ['email' => $appointment->email];
    //         }

    //         $calendar = $appointment->calendar;
    //         $timezone = $calendar->timezone->name ?? config('app.timezone');
            
    //         // Update event data
    //         $event->setSummary($appointment->appointment_title ?? 'Appointment');
    //         $event->setDescription($appointment->additional_info ?? '');
            
    //         $start = new \Google\Service\Calendar\EventDateTime();
    //         $start->setDateTime(Carbon::parse($appointment->start_time)->setTimezone($timezone)->toIso8601String());
    //         $start->setTimeZone($timezone);
    //         $event->setStart($start);
            
    //         $end = new \Google\Service\Calendar\EventDateTime();
    //         $end->setDateTime(Carbon::parse($appointment->end_time)->setTimezone($timezone)->toIso8601String());
    //         $end->setTimeZone($timezone);
    //         $event->setEnd($end);
            
    //         // Update location
    //         if ($appointment->meeting_location) {
    //             $event->setLocation($appointment->meeting_location);
    //         } elseif ($appointment->person_address) {
    //             $event->setLocation($appointment->person_address);
    //         }
            
    //         // Update attendees
    //         if (!empty($attendees)) {
    //             $eventAttendees = [];
    //             foreach ($attendees as $attendee) {
    //                 $eventAttendees[] = new \Google\Service\Calendar\EventAttendee($attendee);
    //             }
    //             $event->setAttendees($eventAttendees);
    //         }
            
    //         // Update the event
    //         $service->events->update($calendarId, $appointment->google_event_id, $event);
    //     } catch (\Exception $e) {
    //         Log::error('Failed to update Google Calendar event', [
    //             'appointment_id' => $appointment->id,
    //             'event_id' => $appointment->google_event_id,
    //             'error' => $e->getMessage()
    //         ]);
            
    //         // If event not found, try to create a new one
    //         if (strpos($e->getMessage(), 'Not Found') !== false) {
    //             $eventId = $this->createGoogleCalendarEvent($appointment);
    //             if ($eventId) {
    //                 $appointment->google_event_id = $eventId;
    //                 $appointment->save();
    //             }
    //         }
    //     }
    // }
    private function updateGoogleCalendarEvent(CalendarAppointment $appointment, $isPrimary = true)
{
    if (!$appointment->google_event_id) {
        $eventId = $this->createGoogleCalendarEvent($appointment);
        if ($eventId) {
            $appointment->google_event_id = $eventId;
            $appointment->save();
        }
        return;
    }

    $client = $this->getGoogleCalendarClient();
    if (!$client) {
        return;
    }

    try {
        $service = new \Google\Service\Calendar($client);
        $calendarId = 'primary';

        // 1️⃣ Get existing event
        $event = $service->events->get(
            $calendarId,
            $appointment->google_event_id
        );

        // 2️⃣ Attendees
        $attendees = [];
        
        if ($isPrimary) {
            $emails = [];

            if (is_array($appointment->guest_list)) {
                foreach ($appointment->guest_list as $guest) {
                    if (!empty($guest['email'])) {
                        $emails[$guest['email']] = true;
                    }
                }
            }

            if ($appointment->email) {
                $emails[$appointment->email] = true;
            }

            foreach (array_keys($emails) as $email) {
                $attendees[] = new \Google\Service\Calendar\EventAttendee([
                    'email' => $email
                ]);
            }
        }

        // 3️⃣ Timezone
        $timezone = optional($appointment->calendar->timezone)->name
            ?? config('app.timezone');

        $start = new \Google\Service\Calendar\EventDateTime([
            'dateTime' => \Carbon\Carbon::parse($appointment->start_time)
                ->setTimezone($timezone)
                ->toIso8601String(),
            'timeZone' => $timezone,
        ]);

        $end = new \Google\Service\Calendar\EventDateTime([
            'dateTime' => \Carbon\Carbon::parse($appointment->end_time)
                ->setTimezone($timezone)
                ->toIso8601String(),
            'timeZone' => $timezone,
        ]);

        // 4️⃣ Update fields ONLY
        $event->setSummary($appointment->appointment_title ?? 'Appointment');
        $event->setDescription($appointment->additional_info ?? '');
        $event->setStart($start);
        $event->setEnd($end);
        $event->setAttendees($attendees);

        if ($appointment->meeting_location) {
            $event->setLocation($appointment->meeting_location);
        } elseif ($appointment->person_address) {
            $event->setLocation($appointment->person_address);
        }

        /**
         * 🚫 DO NOT TOUCH conferenceData
         * This preserves the SAME Google Meet link
         */

        // 5️⃣ PATCH update (safe)
        // 5️⃣ PATCH update (safe)
        $service->events->patch(
            $calendarId,
            $appointment->google_event_id,
            $event,
            ['sendUpdates' => $isPrimary ? 'all' : 'none']
        );

    } catch (\Google\Service\Exception $e) {

        if ($e->getCode() === 404) {
            $eventId = $this->addEventToGoogleCalendar($appointment, $isPrimary);
            if ($eventId) {
                $appointment->google_event_id = $eventId;
                $appointment->save();
            }
        }

        \Log::error('Google Calendar update failed', [
            'appointment_id' => $appointment->id,
            'event_id' => $appointment->google_event_id,
            'error' => $e->getMessage(),
        ]);
    }
}


    /**
     * Delete Google Calendar event for appointment
     */
    private function deleteGoogleCalendarEvent(CalendarAppointment $appointment)
    {
        if (!$appointment->google_event_id) {
            return;
        }

        $client = $this->getGoogleCalendarClient();
        if (!$client) {
            return;
        }

        try {
            $service = new \Google\Service\Calendar($client);
            $calendarId = 'primary';
            $service->events->delete($calendarId, $appointment->google_event_id);
        } catch (\Exception $e) {
            Log::error('Failed to delete Google Calendar event', [
                'appointment_id' => $appointment->id,
                'event_id' => $appointment->google_event_id,
                'error' => $e->getMessage()
            ]);
            // Continue even if deletion fails (event might already be deleted)
        }
    }
    private function createSlackMeeting(CalendarAppointment $appointment)
    {
        $integration = Integration::where('provider', 'slack')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->first();

        if (!$integration) {
            return null;
        }

        try {
            $data = json_decode(Crypt::decryptString($integration->value), true);
            $accessToken = $data['access_token'];
            $slackUserId = $data['slack_id'] ?? null;
            
            // Prepare Block Kit Payload for the Meeting
            $startTime = Carbon::parse($appointment->start_time)->format('Y-m-d H:i');
            $endTime = Carbon::parse($appointment->end_time)->format('H:i');
            $summary = $appointment->appointment_title ?? 'New Meeting';
            $description = $appointment->additional_info ?? 'No description provided';
            
            $blocks = [
                [
                    "type" => "header",
                    "text" => [
                        "type" => "plain_text",
                        "text" => "📅 New Meeting Scheduled",
                        "emoji" => true
                    ]
                ],
                [
                    "type" => "section",
                    "fields" => [
                        [
                            "type" => "mrkdwn",
                            "text" => "*Summary:*\n$summary"
                        ],
                        [
                            "type" => "mrkdwn",
                            "text" => "*Time:*\n$startTime - $endTime"
                        ]
                    ]
                ],
                [
                    "type" => "section",
                    "text" => [
                        "type" => "mrkdwn",
                        "text" => "*Description:*\n$description"
                    ]
                ],
                [
                    "type" => "actions",
                    "elements" => [
                        [
                            "type" => "button",
                            "text" => [
                                "type" => "plain_text",
                                "text" => "Join / View Details",
                                "emoji" => true
                            ],
                            "url" => config('app.frontend_url') . "/dashboard", 
                            "style" => "primary"
                        ]
                    ]
                ]
            ];

            // Post to the user (as a DM to themselves, or their primary channel context)
            $channelToPost = $slackUserId; 

            $response = Http::withToken($accessToken)->post('https://slack.com/api/chat.postMessage', [
                'channel' => $channelToPost,
                'text' => "New Meeting: $summary", // Fallback text
                'blocks' => json_encode($blocks),
                'as_user' => true
            ]);
            
            $postData = $response->json();

            if (!$response->successful() || !($postData['ok'] ?? false)) {
                 throw new \Exception('Slack API Error: ' . ($postData['error'] ?? 'Unknown error'));
            }

            $ts = $postData['ts'];
            $channelId = $postData['channel'];
            
            // Get Permalink
            $permalinkResponse = Http::withToken($accessToken)->get('https://slack.com/api/chat.getPermalink', [
                'channel' => $channelId,
                'message_ts' => $ts
            ]);
            
            $permalink = $permalinkResponse->json()['permalink'] ?? "https://slack.com/archives/$channelId/p" . str_replace('.', '', $ts);

            return [
                'meet_link' => $permalink,
                'event_id'  => $channelId . '_' . $ts
            ];

        } catch (\Exception $e) {
            Log::error('Create Slack Meeting Failed: ' . $e->getMessage());
            return null;
        }
    }

    /**
     * Create Zoom Meeting for Appointment
     */
    private function createZoomMeeting(CalendarAppointment $appointment)
    {
        // Get default Zoom account
        $integration = Integration::where('provider', 'zoom')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->where('is_default', true)
            ->first();

        if (!$integration) {
            // Fallback to first account if no default
            $integration = Integration::where('provider', 'zoom')
                ->where('master_id', auth()->id())
                ->where('key', 'credentials')
                ->first();
        }

        if (!$integration) {
            return null;
        }

        try {
            $data = json_decode(Crypt::decryptString($integration->value), true);
            $accessToken = $this->refreshZoomTokenIfNeeded($integration, $data);

            // Calculate duration in minutes
            $startTime = Carbon::parse($appointment->start_time);
            $endTime = Carbon::parse($appointment->end_time);
            $duration = $startTime->diffInMinutes($endTime);

            $calendar = $appointment->calendar;
            $timezone = $appointment->user_timezone ?? config('app.timezone');

            /**
             * Create Zoom Meeting
             */
            // Convert UTC DB time to the Target Timezone (Calendar's Timezone)
            // This ensures we send "15:30" if the timezone is "Asia/Kolkata", not "10:00" (UTC).
            $zoomStartTime = $startTime->copy()->setTimezone($timezone);

            $meetingPayload = [
                'topic' => $appointment->appointment_title ?? 'Meeting',
                'type' => 2, // Scheduled meeting
                'start_time' => $zoomStartTime->format('Y-m-d\TH:i:s'), 
                'duration' => $duration,
                'timezone' => $timezone, 
                'agenda' => $appointment->additional_info ?? '',
                'settings' => [
                    'host_video' => true,
                    'participant_video' => true,
                    'join_before_host' => false,
                    'mute_upon_entry' => true,
                    'watermark' => false,
                    'audio' => 'both',
                    'auto_recording' => 'none',
                    'registrants_email_notification' => true,
                    'meeting_invitees' => collect($appointment->guest_list ?? [])->map(function ($guest) {
                        // The guest_list is stored as an array of structured arrays: [['contact_id' => 1, 'email' => 'a@b.com'], ...]
                        // So $guest is an array, we need $guest['email'].
                        return ['email' => $guest['email'] ?? $guest]; 
                    })->toArray(),
                ],
            ];

            Log::info('Zoom Create Meeting Payload', ['payload' => $meetingPayload]);

            $meetingResponse = Http::withToken($accessToken)
                ->post('https://api.zoom.us/v2/users/me/meetings', $meetingPayload);

            Log::info('Zoom Create Meeting Response', ['status' => $meetingResponse->status(), 'body' => $meetingResponse->json()]);

            if ($meetingResponse->failed()) {
                Log::error('Zoom Create Meeting Error', ['body' => $meetingResponse->body()]);
                return null;
            }

            $meeting = $meetingResponse->json();

            return [
                'join_url'   => $meeting['join_url'],
                'meeting_id' => $meeting['id'],
                'password'   => $meeting['password'] ?? null,
                'start_url'  => $meeting['start_url'],
            ];

        } catch (\Exception $e) {
            Log::error('Create Zoom Meeting Failed: ' . $e->getMessage());
            return null;
        }
    }

    /**
     * Update Zoom Meeting for Appointment
     */
    private function updateZoomMeeting(CalendarAppointment $appointment)
    {
        if (!$appointment->zoom_meeting_id) {
            return;
        }

        // Get default Zoom account
        $integration = Integration::where('provider', 'zoom')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->where('is_default', true)
            ->first();

        if (!$integration) {
            $integration = Integration::where('provider', 'zoom')
                ->where('master_id', auth()->id())
                ->where('key', 'credentials')
                ->first();
        }

        if (!$integration) {
            return;
        }

        try {
            $data = json_decode(Crypt::decryptString($integration->value), true);
            $accessToken = $this->refreshZoomTokenIfNeeded($integration, $data);

            // Calculate duration in minutes
            $startTime = Carbon::parse($appointment->start_time);
            $endTime = Carbon::parse($appointment->end_time);
            $duration = $startTime->diffInMinutes($endTime);

            $calendar = $appointment->calendar;
            $timezone = $appointment->user_timezone ?? config('app.timezone');

            // Convert UTC DB time to the Target Timezone
            $zoomStartTime = $startTime->copy()->setTimezone($timezone);

            $updatePayload = [
                'topic' => $appointment->appointment_title ?? 'Meeting',
                'start_time' => $zoomStartTime->format('Y-m-d\TH:i:s'),
                'duration' => $duration,
                'timezone' => $timezone,
                'agenda' => $appointment->additional_info ?? '',
                 'settings' => [
                     'meeting_invitees' => collect($appointment->guest_list ?? [])->map(function ($guest) {
                        return ['email' => $guest['email'] ?? $guest];
                    })->toArray(),
                ]
            ];

            Log::info('Zoom Update Meeting Payload', ['meeting_id' => $appointment->zoom_meeting_id, 'payload' => $updatePayload]);

            $updateResponse = Http::withToken($accessToken)
                ->patch("https://api.zoom.us/v2/meetings/{$appointment->zoom_meeting_id}", $updatePayload);
            
            Log::info('Zoom Update Meeting Response', ['status' => $updateResponse->status(), 'body' => $updateResponse->body()]);

            if ($updateResponse->failed()) {
                Log::error('Zoom Update Meeting Error', [
                    'meeting_id' => $appointment->zoom_meeting_id,
                    'body' => $updateResponse->body()
                ]);
            }

        } catch (\Exception $e) {
            Log::error('Update Zoom Meeting Failed: ' . $e->getMessage());
        }
    }

    /**
     * Helper: Refresh Zoom token if needed
     */
    private function refreshZoomTokenIfNeeded($integration, &$data)
    {
        $accessToken  = $data['access_token'];
        $refreshToken = $data['refresh_token'] ?? null;
        $created      = $data['created'];
        $expiresIn    = $data['expires_in'];

        if (time() >= ($created + $expiresIn - 60)) {
            if (!$refreshToken) {
                throw new \Exception('Token expired and no refresh token available');
            }

            $clientId = config('services.zoom.client_id');
            $clientSecret = config('services.zoom.client_secret');

            $refreshResponse = Http::asForm()
                ->withBasicAuth($clientId, $clientSecret)
                ->post('https://zoom.us/oauth/token', [
                    'grant_type' => 'refresh_token',
                    'refresh_token' => $refreshToken,
                ]);

            if ($refreshResponse->failed()) {
                throw new \Exception('Token refresh failed');
            }

            $newToken = $refreshResponse->json();
            $data['access_token'] = $newToken['access_token'];
            $data['expires_in']   = $newToken['expires_in'];
            $data['created']      = time();
            $data['refresh_token'] = $newToken['refresh_token'] ?? $refreshToken;

            $integration->update([
                'value' => Crypt::encryptString(json_encode($data))
            ]);

            $accessToken = $data['access_token'];
        }

        return $accessToken;
    }

    /**
     * Delete Zoom Meeting
     */
    private function deleteZoomMeeting(CalendarAppointment $appointment)
    {
        if (!$appointment->zoom_meeting_id) {
            return;
        }

        // Get default Zoom account
        $integration = Integration::where('provider', 'zoom')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->where('is_default', true)
            ->first();

        if (!$integration) {
            // Fallback
            $integration = Integration::where('provider', 'zoom')
                ->where('master_id', auth()->id())
                ->where('key', 'credentials')
                ->first();
        }

        if (!$integration) {
            return;
        }

        try {
            $data = json_decode(Crypt::decryptString($integration->value), true);
            $accessToken = $this->refreshZoomTokenIfNeeded($integration, $data);

            $response = Http::withToken($accessToken)
                ->delete("https://api.zoom.us/v2/meetings/{$appointment->zoom_meeting_id}");

            if ($response->failed()) {
                 Log::error('Zoom Delete Meeting Error', [
                    'meeting_id' => $appointment->zoom_meeting_id,
                    'body' => $response->body()
                ]);
            }

        } catch (\Exception $e) {
            Log::error('Delete Zoom Meeting Failed: ' . $e->getMessage());
        }
    }

    /**
     * Create Outlook Meeting (Microsoft Teams)
     */
    private function createOutlookMeeting(CalendarAppointment $appointment)
    {
         // Get default Outlook account
        $integration = Integration::where('provider', 'outlook_calendar')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->where('is_default', true)
            ->first();

        if (!$integration) {
            $integration = Integration::where('provider', 'outlook_calendar')
                ->where('master_id', auth()->id())
                ->where('key', 'credentials')
                ->first();
        }

        if (!$integration) {
            return null;
        }

        try {
            $data = json_decode(Crypt::decryptString($integration->value), true);
            
            // Refresh Token Logic
            $accessToken  = $data['access_token'];
            $refreshToken = $data['refresh_token'] ?? null;
            $created      = $data['created'];
            $expiresIn    = $data['expires_in'];
            
            // Should check token expiration (mimic check in ZoomController)
             if (time() >= ($created + $expiresIn - 60)) {
                 if (!$refreshToken) {
                      Log::error('Outlook Token expired and no refresh token');
                      return null;
                 }
                 
                 $refreshResponse = Http::asForm()->post(config('services.outlook_calendar.authority') . '/oauth2/v2.0/token', [
                    'client_id'     => config('services.outlook_calendar.client_id'),
                    'client_secret' => config('services.outlook_calendar.client_secret'),
                    'scope'         => config('services.outlook_calendar.scope'),
                    'refresh_token' => $refreshToken,
                    'grant_type'    => 'refresh_token',
                ]);
                
                 if ($refreshResponse->failed()) {
                     Log::error('Outlook Token refresh failed');
                     return null;
                 }
                 
                 $newToken = $refreshResponse->json();
                 $data['access_token'] = $newToken['access_token'];
                 $data['expires_in']   = $newToken['expires_in'];
                 $data['created']      = time();
                 if(isset($newToken['refresh_token'])) {
                     $data['refresh_token'] = $newToken['refresh_token'];
                 }
                 
                 $integration->update(['value' => Crypt::encryptString(json_encode($data))]);
                 $accessToken = $data['access_token'];
            }
            
            // Construct Attendees
            $attendees = [];
            if ($appointment->guest_list && is_array($appointment->guest_list)) { 
                foreach ($appointment->guest_list as $guest) {
                     $email = is_array($guest) ? ($guest['email'] ?? null) : $guest;
                     if ($email) {
                         $attendees[] = ['emailAddress' => ['address' => $email], 'type' => 'required'];
                     }
                }
            }
            $timezone = $appointment->user_timezone ?? config('app.timezone');

            // Determine reminder settings
            $isReminderOn = $appointment->reminder_enabled ? true : false;
            $reminderMinutes = $appointment->reminder_enabled ? ($appointment->reminder_before_minutes ?? 15) : 0;
            
            $payload = [
                'subject' => $appointment->appointment_title ?? 'Meeting',
                'start' => [
                    'dateTime' => Carbon::parse($appointment->start_time)->toIso8601String(),
                    'timeZone' => $timezone,
                ],
                'end' => [
                    'dateTime' => Carbon::parse($appointment->end_time)->toIso8601String(),
                    'timeZone' => $timezone,
                ],
                'isOnlineMeeting' => true,
                'onlineMeetingProvider' => 'teamsForBusiness',
                'isReminderOn' => $isReminderOn,
                'reminderMinutesBeforeStart' => $reminderMinutes,
            ];
            
            if ($appointment->additional_info) {
                 $payload['body'] = [
                     'contentType' => 'HTML',
                     'content' => $appointment->additional_info
                 ];
            }
             if (!empty($attendees)) {
                 $payload['attendees'] = $attendees;
             }
            
            $eventResponse = Http::withToken($accessToken)->post(
                'https://graph.microsoft.com/v1.0/me/events', 
                $payload
            );
            
            if ($eventResponse->failed()) {
                Log::error('Outlook Create Event Error', ['body' => $eventResponse->body()]);
                return null;
            }
            
        $event = $eventResponse->json();
        
        Log::info('Outlook Event Created', ['event_data' => $event]);
        
        $joinUrl = $event['onlineMeeting']['joinUrl'] ?? null;
        $joinMeetingId = $event['onlineMeeting']['joinMeetingIdSettings']['joinMeetingId'] ?? null;
        $passcode = $event['onlineMeeting']['joinMeetingIdSettings']['passcode'] ?? null;

        // If ID/Passcode not in Event response, try to fetch the OnlineMeeting details using the Join URL
        if (!$joinMeetingId && $joinUrl) {
            try {
                $meetingResponse = Http::withToken($accessToken)->get(
                    'https://graph.microsoft.com/v1.0/me/onlineMeetings',
                    ['$filter' => "JoinWebUrl eq '" . $joinUrl . "'"]
                );

                if ($meetingResponse->successful()) {
                    $meetingData = $meetingResponse->json();
                    if (!empty($meetingData['value'][0])) {
                        $onlineMeeting = $meetingData['value'][0];
                        $joinMeetingId = $onlineMeeting['joinMeetingIdSettings']['joinMeetingId'] ?? null;
                        $passcode = $onlineMeeting['joinMeetingIdSettings']['passcode'] ?? null;
                        Log::info('Fetched OnlineMeeting Details', ['id' => $joinMeetingId, 'passcode' => $passcode]);
                    }
                }
            } catch (\Exception $ex) {
                Log::warning('Failed to fetch OnlineMeeting details', ['error' => $ex->getMessage()]);
            }
        }

        $shortLink = null;

        // 1. Try Native Short Link (e.g. teams.microsoft.com/meet/ID?p=PASSCODE)
        if ($joinMeetingId && $passcode) {
            $shortLink = "https://teams.microsoft.com/meet/{$joinMeetingId}?p={$passcode}";
        } 
        // 2. Fallback to Bitly or Original Long URL
        elseif ($joinUrl) {
            $shortLink = $joinUrl;
        }

        return [
            'meet_link' => $shortLink,
            'event_id'  => $event['id'],
        ];

        } catch (\Exception $e) {
            Log::error('Create Outlook Meeting Failed: ' . $e->getMessage());
            return null;
        }
    }
    
    /**
     * Update Outlook Meeting
     */
    private function updateOutlookMeeting(CalendarAppointment $appointment)
    {
        if (!$appointment->outlook_meeting_id) {
            return;
        }
        
         // Get default Outlook account
        $integration = Integration::where('provider', 'outlook_calendar')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->where('is_default', true)
            ->first();

        if (!$integration) $integration = Integration::where('provider', 'outlook_calendar')->where('master_id', auth()->id())->where('key', 'credentials')->first();
        if (!$integration) return;

        try {
            $data = json_decode(Crypt::decryptString($integration->value), true);
            $accessToken  = $data['access_token'];
            
             // Refresh Token Logic
             if (time() >= ($data['created'] + $data['expires_in'] - 60)) {
                 $refreshToken = $data['refresh_token'] ?? null;
                 if ($refreshToken) {
                       $refreshResponse = Http::asForm()->post(config('services.outlook_calendar.authority') . '/oauth2/v2.0/token', [
                        'client_id'     => config('services.outlook_calendar.client_id'),
                        'client_secret' => config('services.outlook_calendar.client_secret'),
                        'scope'         => config('services.outlook_calendar.scope'),
                        'refresh_token' => $refreshToken,
                        'grant_type'    => 'refresh_token',
                    ]);
                    if ($refreshResponse->successful()) {
                         $newToken = $refreshResponse->json();
                         $data['access_token'] = $newToken['access_token'];
                         $data['expires_in']   = $newToken['expires_in'];
                         $data['created']      = time();
                         if(isset($newToken['refresh_token'])) $data['refresh_token'] = $newToken['refresh_token'];
                         $integration->update(['value' => Crypt::encryptString(json_encode($data))]);
                         $accessToken = $data['access_token'];
                    }
                 }
            }
            
            $payload = [
                'subject' => $appointment->appointment_title,
                'start' => [
                    'dateTime' => Carbon::parse($appointment->start_time)->toIso8601String(),
                    'timeZone' => 'UTC',
                ],
                'end' => [
                    'dateTime' => Carbon::parse($appointment->end_time)->toIso8601String(),
                    'timeZone' => 'UTC',
                ],
            ];
            
            if ($appointment->additional_info) {
                 $payload['body'] = [
                     'contentType' => 'HTML',
                     'content' => $appointment->additional_info
                 ];
            }

            $response = Http::withToken($accessToken)->patch(
                "https://graph.microsoft.com/v1.0/me/events/{$appointment->outlook_meeting_id}", 
                $payload
            );
            
            if ($response->failed()) {
                Log::error('Outlook Update Meeting Error', ['body' => $response->body()]);
            }
            
        } catch (\Exception $e) {
            Log::error('Update Outlook Meeting Failed: ' . $e->getMessage());
        }
    }

    /**
     * Delete Outlook Meeting
     */
    private function deleteOutlookMeeting(CalendarAppointment $appointment)
    {
        if (!$appointment->outlook_meeting_id) {
            return;
        }

        $integration = Integration::where('provider', 'outlook_calendar')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->where('is_default', true)
            ->first();

        if (!$integration) {
            $integration = Integration::where('provider', 'outlook_calendar')
                ->where('master_id', auth()->id())
                ->where('key', 'credentials')
                ->first();
        }

        if (!$integration) return;

        try {
            $data = json_decode(Crypt::decryptString($integration->value), true);
            $accessToken = $this->refreshTokenIfNeeded($integration, $data);

            $response = Http::withToken($accessToken)->delete(
                "https://graph.microsoft.com/v1.0/me/events/{$appointment->outlook_meeting_id}"
            );

            if ($response->failed()) {
                Log::error('Outlook Delete Meeting Error', ['body' => $response->body()]);
            }

        } catch (\Exception $e) {
            Log::error('Delete Outlook Meeting Failed: ' . $e->getMessage());
        }
    }
    /**
     * Helper: Refresh token if needed
     */
    private function refreshTokenIfNeeded($integration, &$data)
    {
        $accessToken  = $data['access_token'];
        $refreshToken = $data['refresh_token'] ?? null;
        $created      = $data['created'];
        $expiresIn    = $data['expires_in'];

        if (time() >= ($created + $expiresIn - 60)) {
            if (!$refreshToken) {
                // Return current access token if no refresh token, but it might fail
                return $accessToken; 
            }

            $refreshResponse = Http::asForm()->post(config('services.outlook_calendar.authority') . '/oauth2/v2.0/token', [
                'client_id'     => config('services.outlook_calendar.client_id'),
                'client_secret' => config('services.outlook_calendar.client_secret'),
                'scope'         => config('services.outlook_calendar.scope'),
                'refresh_token' => $refreshToken,
                'grant_type'    => 'refresh_token',
            ]);

            if ($refreshResponse->successful()) {
                $newToken = $refreshResponse->json();
                $data['access_token'] = $newToken['access_token'];
                $data['expires_in']   = $newToken['expires_in'];
                $data['created']      = time();
                if(isset($newToken['refresh_token'])) {
                    $data['refresh_token'] = $newToken['refresh_token'];
                }

                $integration->update([
                    'value' => Crypt::encryptString(json_encode($data))
                ]);

                $accessToken = $data['access_token'];
            } else {
                 Log::error('Outlook Token refresh failed in helper', ['body' => $refreshResponse->body()]);
            }
        }

        return $accessToken;
    }

    /**
     * Add simple event to Outlook Calendar (No Teams Link)
     */
    private function addEventToOutlookCalendar(CalendarAppointment $appointment, $withAttendees = true)
    {
        $integration = Integration::getDefault('outlook_calendar', auth()->id());
        if (!$integration) {
             // Fallback
             $integration = Integration::where('provider', 'outlook_calendar')
                ->where('master_id', auth()->id())
                ->where('key', 'credentials')
                ->first();
        }

        if (!$integration) return null;

        try {
            $data = json_decode(Crypt::decryptString($integration->value), true);
            $accessToken = $this->refreshTokenIfNeeded($integration, $data);

            $timezone = $appointment->user_timezone ?? config('app.timezone');
            
            // Basic Event Payload (No OnlineMeeting)
            $payload = [
                'subject' => $appointment->appointment_title ?? 'Meeting',
                'start' => [
                    'dateTime' => Carbon::parse($appointment->start_time)->toIso8601String(),
                    'timeZone' => $timezone,
                ],
                'end' => [
                    'dateTime' => Carbon::parse($appointment->end_time)->toIso8601String(),
                    'timeZone' => $timezone,
                ],
                'location' => [
                    'displayName' => $appointment->meeting_location ?? 'Online'
                ]
            ];
            
            // Add description/body
            $bodyContent = $appointment->additional_info ?? '';
            if ($appointment->meeting_url) {
                $bodyContent .= "<br/><br/>Join Meeting: <a href='{$appointment->meeting_url}'>{$appointment->meeting_url}</a>";
            }
            
            if ($bodyContent) {
                $payload['body'] = [
                    'contentType' => 'HTML',
                    'content' => $bodyContent
                ];
            }
            
            // Attendees
            if ($withAttendees) {
                $attendees = [];
                if ($appointment->guest_list && is_array($appointment->guest_list)) { 
                    foreach ($appointment->guest_list as $guest) {
                         $email = is_array($guest) ? ($guest['email'] ?? null) : $guest;
                         if ($email) {
                             $attendees[] = ['emailAddress' => ['address' => $email], 'type' => 'required'];
                         }
                    }
                }
                if (!empty($attendees)) {
                     $payload['attendees'] = $attendees;
                }
            }

            $response = Http::withToken($accessToken)->post(
                'https://graph.microsoft.com/v1.0/me/events', 
                $payload
            );

            if ($response->successful()) {
                return $response->json()['id'];
            }
            
            Log::error('Failed to add event to Outlook', ['body' => $response->body()]);
            return null;

        } catch (\Exception $e) {
            Log::error('Add Outlook Event Failed: ' . $e->getMessage());
            return null;
        }
    }

    /**
     * Add simple event to Google Calendar (No Meet Link)
     */
    private function addEventToGoogleCalendar(CalendarAppointment $appointment, $withAttendees = true)
    {
        $client = $this->getGoogleCalendarClient();
        if (!$client) return null;

        try {
            $service = new \Google\Service\Calendar($client);
            $calendar = $appointment->calendar;
            $timezone = $calendar->timezone->name ?? config('app.timezone');

            $eventData = [
                'summary' => $appointment->appointment_title ?? 'Meeting',
                'description' => ($appointment->additional_info ?? '') . "\n\nMeeting Link: " . ($appointment->meeting_url ?? ''),
                'start' => [
                    'dateTime' => Carbon::parse($appointment->start_time)->setTimezone($timezone)->toIso8601String(),
                    'timeZone' => $timezone
                ],
                'end' => [
                    'dateTime' => Carbon::parse($appointment->end_time)->setTimezone($timezone)->toIso8601String(),
                    'timeZone' => $timezone
                ],
                'location' => $appointment->meeting_location ?? $appointment->meeting_url ?? 'Online',
            ];

             // Attendees
            if ($withAttendees) {
                $attendees = [];
                if ($appointment->guest_list && is_array($appointment->guest_list)) { 
                    foreach ($appointment->guest_list as $guest) {
                         $email = is_array($guest) ? ($guest['email'] ?? null) : $guest;
                         if ($email) {
                             $attendees[] = ['email' => $email];
                         }
                    }
                }
                if (!empty($attendees)) {
                     $eventData['attendees'] = $attendees;
                }
            }

            $event = new \Google\Service\Calendar\Event($eventData);
            
            // If we are just syncing (no attendees), we might NOT want to send updates. 
            // If we ARE adding attendees, we DO want to send updates.
            $optParams =  $withAttendees ? ['sendUpdates' => 'all'] : ['sendUpdates' => 'none'];

            $createdEvent = $service->events->insert('primary', $event, $optParams);
            
            return $createdEvent->id;

        } catch (\Exception $e) {
            Log::error('Add Google Event Failed: ' . $e->getMessage());
            return null;
        }
    }
    
    /**
     * Sync appointment to Default Calendar (if different from meeting provider)
     */
    private function syncToDefaultCalendar(CalendarAppointment $appointment, $excludeProvider = null)
    {
        $userId = auth()->id();
        
        // If the meeting was created ON google, excludeProvider will be 'google'.
        // If default is google, we do nothing.
        
        // If platform is Zoom or Custom, we use the Calendar integration to send invites.
        // If platform is Teams, Teams sends invites, so Calendar sync should be silent.
        $shouldInvite = ($excludeProvider === 'zoom' || $excludeProvider === 'custom');

        $googleDefault = Integration::getDefault('google_calendar', $userId);
        
        // If Google is default
        if ($googleDefault) {
            // Only sync if we didn't just create it on Google
            if ($excludeProvider !== 'google') {
                // Check if already synced (prevent duplicates if logic changes)
                if (!$appointment->google_event_id) {
                    Log::info("syncToDefaultCalendar: Attempting to sync Appointment {$appointment->id} to Google Default.");
                    // Invite guests if Zoom/Custom, otherwise (Teams) silent sync
                    $googleId = $this->addEventToGoogleCalendar($appointment, $shouldInvite);
                    if ($googleId) {
                        Log::info("syncToDefaultCalendar: Google Event created: {$googleId}. Saving...");
                        $appointment->google_event_id = $googleId;
                        $appointment->save();
                        Log::info("syncToDefaultCalendar: Saved Google ID.");
                    } else {
                        Log::info("syncToDefaultCalendar: Failed to create Google Event (returned null).");
                    }
                } else {
                     Log::info("syncToDefaultCalendar: Appointment {$appointment->id} already has google_event_id: {$appointment->google_event_id}. Skipping.");
                }
            }
            return; // Prefer sync to one default calendar
        }
        
        $outlookDefault = Integration::getDefault('outlook_calendar', $userId);
        // If Outlook is default AND we didn't just create it on Teams
        if ($outlookDefault && $excludeProvider !== 'teams') {
            if (!$appointment->outlook_meeting_id) {
                // Invite guests if Zoom/Custom, otherwise (Google?) silent sync
                 $outlookId = $this->addEventToOutlookCalendar($appointment, $shouldInvite);
                if ($outlookId) {
                     $appointment->outlook_meeting_id = $outlookId;
                     $appointment->save();
                 }
            }
        }
    }

    /**
     * Shorten a given URL
     */
    public function getShortLink($longUrl)
    {
        $response = Http::withToken(env('BITLY_AUTH_TOKEN'))
            ->post('https://api-ssl.bitly.com/v4/shorten', [
                "long_url" => $longUrl,
                "domain" => "bit.ly",
            ]);

        if ($response->failed()) {
            Log::error('Bitly Shorten URL Failed', ['response' => $response->json()]);
            return $longUrl; // Return original URL on failure
        }

        return $response->json()['link'];
    }
}
