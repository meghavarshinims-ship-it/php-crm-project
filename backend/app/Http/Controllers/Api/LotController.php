<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Http\Controllers\Api\BusinessProfileController;
use App\Http\Requests\LotRequest;
use App\Http\Resources\LotResource;
use App\Models\Tenant\Lot;
use Illuminate\Http\Request;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
class LotController extends Controller
{
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        $request->merge([
            'translation' => true,
            'lang' => $request->get('lang', 'en'),
        ]);
        $lots = Lot::with(['community', 'homeDesign', 'buyer', 'salesAgent', 'constructionTracking', 'preConstructionSchedule', 'lotStatus'])
            ->applyFilters($request->all())
            ->paginateData($limit);
        $lots = LotResource::collection($lots);
        return apiResponse(200, "Lots retrieved successfully", $lots);
    }
    public function store(LotRequest $request)
    {
        // Expecting $request->lots to be an array of lot data
        $validatedLots = $request->validated();
        // If you're passing lots as an array, validate each item
        $lotsData = $validatedLots['lots'] ?? [$validatedLots]; // fallback for single
        $createdLots = [];
        foreach ($lotsData as $lotData) {
            // Create Lot
            $lot = Lot::create($lotData);
            // Handle related models for each lot
            if (isset($lotData['construction_tracking'])) {
                $lot->constructionTracking()->create($lotData['construction_tracking']);
            }
            if (isset($lotData['pre_construction_schedule'])) {
                $lot->preConstructionSchedule()->create($lotData['pre_construction_schedule']);
            }
            // Handle file uploads (optional)
            if (request()->hasFile("design_document")) {
                $lot->addMediaFromRequest("design_document")->toMediaCollection("design_document");
            }
            if (request()->hasFile("lot_image")) {
                $lot->addMediaFromRequest("lot_image")->toMediaCollection("lot_image");
            }
            // Push transformed LotResource to array
            $createdLots[] = new LotResource(
                $lot->load(['community', 'homeDesign', 'buyer', 'salesAgent', 'constructionTracking', 'preConstructionSchedule', 'lotStatus'])
            );
        }
        return apiResponse(200, "Lots saved successfully", $createdLots);
    }
    public function show(Lot $lot)
    {
        $lot = new LotResource($lot->load(['community', 'homeDesign', 'buyer', 'salesAgent', 'constructionTracking', 'preConstructionSchedule', 'lotStatus']));
        return apiResponse(200, "Lot retrieved successfully", $lot);
    }
    public function update(LotRequest $request, Lot $lot)
    {
        $lot->update($request->validated());
        // Update related records
        if ($request->has('construction_tracking')) {
            $lot->constructionTracking()->updateOrCreate(
                ['lot_id' => $lot->id],
                $request->construction_tracking
            );
        }
        if ($request->has('pre_construction_schedule')) {
            $lot->preConstructionSchedule()->updateOrCreate(
                ['lot_id' => $lot->id],
                $request->pre_construction_schedule
            );
        }
        $lot = new LotResource($lot->load(['community', 'homeDesign', 'buyer', 'salesAgent', 'constructionTracking', 'preConstructionSchedule', 'lotStatus']));
        return apiResponse(200, "Lot updated successfully", $lot);
    }
    public function destroy(Lot $lot)
    {
        $lot->delete();
        return apiResponse(200, "Lot deleted successfully");
    }
    public function qmiLots(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        $request->merge([
            'translation' => true,
            'lang' => $request->get('lang', 'ar'),
        ]);
        $categoryIds = $request->has('category_ids')
            ? explode(',', $request->category_ids)
            : [1, 5];
        $isOnline = $request->has('is_online')
            ? filter_var($request->is_online, FILTER_VALIDATE_BOOLEAN)
            : true;
        $lots = Lot::where('is_qmi', 1)
            ->where('lot_status_id', '!=', 4)
            ->when($request->has('community'), function ($query) use ($request) {
                $query->whereHas('community', function ($communityQuery) use ($request) {
                    $communityQuery->where('id', $request->community)
                        ->whereNull('deleted_at')
                        ->where('status_c', 1);
                });
            })
            ->when($request->has('home_design'), function ($query) use ($request) {
                $query->whereHas('homeDesign', function ($homeDesignQuery) use ($request) {
                    $homeDesignQuery->where('id', $request->home_design)
                        ->whereNull('deleted_at');

                });
            })
            ->when($request->has('lot_status'), function ($query) use ($request) {
                $query->where('lot_status_id', $request->lot_status);
            })
            ->with([
                'community' => function ($query) {
                    $query->whereNull('deleted_at')
                        ->where('status_c', 1);
                },
                'homeDesign' => function ($query) use ($categoryIds, $isOnline) {
                    $query->whereNull('deleted_at')

                        ->with(['homeDesignStory'])
                        ->withFilteredFiles($categoryIds, $isOnline);
                },
                'buyer',
                'salesAgent',
                'constructionTracking',
                'preConstructionSchedule',
                'lotStatus'
            ])
            ->whereHas('community', function ($query) {
                $query->whereNull('deleted_at')
                    ->where('status_c', 1);
            })
            ->whereHas('homeDesign', function ($query) {
                $query->whereNull('deleted_at')
                ; // Adjust the status field name if different
            })
            ->applyFilters($request->all())
            ->paginateData($limit);
        $lots = LotResource::collection($lots);
        return apiResponse(200, "Qmi Lots retrieved successfully", $lots);
    }
    public function generateQmiPdf(Request $request, $lotId)
    {
        try {
            // Get the lot with all relationships
            $categoryIds = $request->has('category_ids')
                ? explode(',', $request->category_ids)
                : [1, 5];
            $isOnline = $request->has('is_online')
                ? filter_var($request->is_online, FILTER_VALIDATE_BOOLEAN)
                : true;
            $lot = Lot::where('id', $lotId)
                ->where('is_qmi', 1)
                ->with([
                    'files',
                    'salesAgent',
                    'community.city',
                    'community.state',
                    'community.country',
                    'homeDesign.homeDesignStory',
                    'homeDesign' => function ($query) use ($categoryIds, $isOnline) {
                        $query->with(['homeDesignStory'])
                            ->withFilteredFiles($categoryIds, $isOnline);
                    },
                    'lotStatus'
                ])
                ->firstOrFail();
            if (!$lot->homeDesign) {
                throw new \Exception('Home design not found for this lot');
            }
            // Prepare data for PDF
            $pdfData = $this->preparePdfData($lot);
            // Generate PDF using the blade template
            $pdf = PDF::loadView('pdf.qmi', $pdfData);
            // Set PDF options for better rendering
            $pdf->setPaper('a4', 'portrait');
            $pdf->setOption('enable-local-file-access', true);
            $pdf->setOption('isRemoteEnabled', true);
            $pdf->setOption('isHtml5ParserEnabled', true);
            $pdf->setOption('dpi', 96);
            $pdf->setOption('defaultFont', 'Arial');
            $pdf->setOption('isPhpEnabled', true);
            $pdf->setOption('debugCss', false);
            $pdf->setOption('debugLayout', false);
            $pdf->setOption('margin-top', 0);
            $pdf->setOption('margin-right', 0);
            $pdf->setOption('margin-bottom', 0);
            $pdf->setOption('margin-left', 0);
            // Return PDF as download
            return $pdf->download("QMI-" . ($lot->community->name ?? 'Community') . "-{$lot->lot_number}.pdf");
        } catch (\Exception $e) {
            Log::error('QMI Gallery PDF Generation Failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'success' => false,
                'message' => 'Failed to generate PDF'
            ], 500);
        }
    }
    public function preparePdfData(Lot $lot)
    {
        $lot_images = $lot->files ?? collect();
        $files = $lot->homeDesign->files ?? collect();
        // Sort both collections by sort_order
        $lot_images = $lot->files ?? collect();
        $files = $lot->homeDesign->files ?? collect();
        // Filter only online files (is_online = 1) and sort by sort_order
        $lot_images = $lot_images
            ->where('custom_properties.is_online', '1')
            ->sortBy(fn($file) => $file->custom_properties['sort_order'] ?? 0);
        $files = $files
            ->where('custom_properties.is_online', '1')
            ->sortBy(fn($file) => $file->custom_properties['sort_order'] ?? 0);
        // Elevation image: try from $lot_images (category = 1), else fallback to $files
        $elevationImage = $lot_images->where('custom_properties.category', '1')->first()
            ?? $files->where('custom_properties.category', '1')->first();
        // Floor plan images: from $files only (category = 5, is_online = 1)
        $floorPlans = $files
            ->where('custom_properties.category', '5')
            ->where('custom_properties.is_online', '1')
            ->take(4)
            ->map(function ($file) {
                return [
                    'label' => $file->custom_properties['title'] ?? 'Floor Plan',
                    'imageUrl' => $this->getAbsoluteImagePath($file->original_url),
                    'sort_order' => $file->custom_properties['sort_order'] ?? 0,
                ];
            })
            ->values()
            ->toArray();
        // Function to format float values
        $formatFloatValue = function ($value) {
            if ($value === null || $value === '') {
                return '';
            }
            $floatValue = floatval($value);
            $truncated = floor($floatValue * 100) / 100;
            $str = (string) $truncated;
            if (strpos($str, '.') !== false && substr($str, -1) === '0') {
                $str = rtrim(rtrim($str, '0'), '.');
            }
            return $str;
        };
        // Format numeric values
        $formattedBedrooms = $formatFloatValue(
            ($lot->bedrooms != null && $lot->bedrooms != "" && $lot->bedrooms != "0.0") ? $lot->bedrooms :
            ($lot->homeDesign->number_of_bedrooms ?? 'N/A')
        );
        $formattedBathrooms = $formatFloatValue(
            ($lot->bathrooms != null && $lot->bathrooms != "" && $lot->bathrooms != "0.0") ? $lot->bathrooms :
            ($lot->homeDesign->number_of_bathrooms ?? 'N/A')
        );
        $formattedGarages = $formatFloatValue(
            ($lot->garage_capacity != null && $lot->garage_capacity != "" && $lot->garage_capacity != "0.0") ? $lot->garage_capacity :
            ($lot->homeDesign->garage_capacity ?? 'N/A')
        );
        $formattedLotSize = $formatFloatValue($lot->lot_size);
        $formattedPrice = $lot->base_price != null && $lot->base_price != '0' && $lot->base_price != '0.0' ? '$' . number_format(floatval($lot->base_price), 0) : 'N/A';
        // Use lot address first, fallback to community address - remove any question marks
        $address = str_replace('?', '', $lot->address ?? $lot->community->address ?? '');
        $city = str_replace('?', '', $lot->city->name ?? $lot->community->city->name ?? '');
        $state = str_replace('?', '', $lot->state->name ?? $lot->community->state->name ?? '');
        $zipCode = str_replace('?', '', $lot->zip_code ?? $lot->community->zip_code ?? '');
        $pdfData = [
            'title' => $lot->community->name ?? 'Community',
            'address' => $address,
            'city' => $city,
            'state' => $state,
            'zipCode' => $zipCode,
            'price' => $formattedPrice,
            'lotNumber' => $lot->lot_number ?? 'N/A',
            'totalSqFt' => $formattedLotSize,
            'bedrooms' => $formattedBedrooms,
            'bathrooms' => $formattedBathrooms,
            'style' => $lot->homeDesign->homeDesignStory->title ?? 'N/A',
            'garages' => $formattedGarages,
            'homeDesign' => $lot->homeDesign->name ?? 'N/A',
            'bedBath' => $formattedBedrooms . ' / ' . $formattedBathrooms,
            'status' => $lot->lotStatus->name ?? 'Available',
            'mainImage' => $elevationImage ? $this->getAbsoluteImagePath($elevationImage->original_url) : null,
            'floorPlans' => $floorPlans,
            'businessLogo' => $this->getBusinessLogo(),
            'description' => $lot->community->description ?? null,
            'planDescription' => $lot->marketing_description ?? null,
            'lotnumber' => $lot->lot_number ?? 'N/A',
            'businessname' => $this->getBusinessName()['company']['name'] ?? '',
            'agentName' => trim(
                ($this->getBusinessName()['employee']['first_name'] ?? '') . ' ' .
                ($this->getBusinessName()['employee']['last_name'] ?? '')
            ),
            'agentEmail' => $this->getBusinessName()['employee']['work_email'] ?? '',
            'agentPhone' => $this->getBusinessName()['employee']['mobile_no'] ?? '',
            'hospitals' => $lot->community->hospitals ?? '-',
            'nearest_supermarket' => $lot->community->nearest_supermarket ?? '-',
            'nearest_school' => $lot->community->nearest_school ?? '-',
            'community_amenities' => $lot->community->community_amenities ?? '-',
            'parks' => $lot->community->parks ?? '-',

        ];


        return $pdfData;
    }
    public function getAbsoluteImagePath($fileUrl)
    {
        // If it's a localhost HTTP URL, convert it to a local file path
        if (strpos($fileUrl, 'http://localhost') === 0) {
            // Extract the path from the URL
            $path = parse_url($fileUrl, PHP_URL_PATH);
            // Remove /crm/backend/public from the path to get the storage relative path
            $relativePath = str_replace('/crm/backend/public', '', $path);
            // Convert to absolute storage path
            if (strpos($relativePath, '/storage/') === 0) {
                $storagePath = str_replace('/storage/', '', $relativePath);
                $absolutePath = storage_path('app/public/' . $storagePath);
                // Check if file exists
                if (file_exists($absolutePath)) {
                    return $absolutePath;
                }
            }
        }
        // If it's already a full URL (not localhost), return as is
        if (filter_var($fileUrl, FILTER_VALIDATE_URL)) {
            return $fileUrl;
        }
        // If it's a relative path starting with /storage/, convert to absolute path
        if (strpos($fileUrl, '/storage/') === 0) {
            $relativePath = str_replace('/storage/', '', $fileUrl);
            $absolutePath = storage_path('app/public/' . $relativePath);
            // Check if file exists
            if (file_exists($absolutePath)) {
                return $absolutePath;
            }
        }
        // If it's already an absolute path, check if it exists
        if (file_exists($fileUrl)) {
            return $fileUrl;
        }
        return null;
    }
    public function getBusinessLogo()
    {
        try {
            $request = new \Illuminate\Http\Request();
            $businessProfileController = new BusinessProfileController();
            $response = $businessProfileController->getCompanyLogo($request);
            if ($response->getStatusCode() === 200) {
                $data = json_decode($response->getContent(), true);
                return $data['data']['logo'] ?? null;
            }
            return null;
        } catch (\Exception $e) {
            return null;
        }
    }
    public function getBusinessName()
    {
        try {
            $request = new \Illuminate\Http\Request();
            $businessProfileController = new BusinessProfileController();
            $response = $businessProfileController->getBusinessProfile($request);
            if ($response->getStatusCode() === 200) {
                $data = json_decode($response->getContent(), true);
                //log::info($data['data']);
                return $data['data'] ?? null;
            }
            return null;
        } catch (\Exception $e) {
            return null;
        }
    }
    /**
     * Clean email data to prevent encoding issues
     */
    public function cleanEmailData($data)
    {
        if (is_null($data)) {
            return '';
        }
        $data = (string) $data;
        $data = mb_convert_encoding($data, 'UTF-8', 'UTF-8');
        $data = iconv('UTF-8', 'UTF-8//IGNORE', $data);
        $data = preg_replace('/[\x00-\x09\x0B\x0C\x0E-\x1F\x7F]/', '', $data);
        return trim($data);
    }
    private function prepareMultipleLotsGalleryData($lots)
    {

        $formattedLots = [];
        foreach ($lots as $lot) {
            $lot_images = $lot->files ?? collect();
            $files = $lot->homeDesign->files ?? collect();
            // Filter only online files (is_online = 1) and sort by sort_order
            $lot_images = $lot_images
                ->where('custom_properties.is_online', '1')
                ->sortBy(fn($file) => $file->custom_properties['sort_order'] ?? 0);
            $files = $files
                ->where('custom_properties.is_online', '1')
                ->sortBy(fn($file) => $file->custom_properties['sort_order'] ?? 0);
            // Elevation image: try from $lot_images (category = 1), else fallback to $files
            $mainImageUrls = $lot_images->where('custom_properties.category', '1')->first()
                ?? $files->where('custom_properties.category', '1')->first();

            $mainImageUrl = $mainImageUrls ? $this->getAbsoluteImagePath($mainImageUrls->original_url) : null;
            if (!$mainImageUrl) {
                $mainImageUrl = $this->getBusinessLogo();
            }

            // Format numeric values
            $formatFloatValue = function ($value) {
                if ($value === null || $value === '' || $value === 'N/A') {
                    return 'N/A';
                }
                $floatValue = floatval($value);
                $truncated = floor($floatValue * 100) / 100;
                $str = (string) $truncated;
                if (strpos($str, '.') !== false && substr($str, -1) === '0') {
                    $str = rtrim(rtrim($str, '0'), '.');
                }
                return $str;
            };
            $formattedBedrooms = $formatFloatValue(
                ($lot->bedrooms != null && $lot->bedrooms != "" && $lot->bedrooms != "0.0") ? $lot->bedrooms :
                ($lot->homeDesign->number_of_bedrooms ?? 'N/A')
            );
            $formattedBathrooms = $formatFloatValue(
                ($lot->bathrooms != null && $lot->bathrooms != "" && $lot->bathrooms != "0.0") ? $lot->bathrooms :
                ($lot->homeDesign->number_of_bathrooms ?? 'N/A')
            );
            $formattedGarages = $formatFloatValue(
                ($lot->garage_capacity != null && $lot->garage_capacity != "" && $lot->garage_capacity != "0.0") ? $lot->garage_capacity :
                ($lot->homeDesign->garage_capacity ?? 'N/A')
            );
            $formattedLotSize = $formatFloatValue($lot->lot_size);
            $formattedPrice = $lot->base_price != null && $lot->base_price != '0' && $lot->base_price != '0.0' ? '$' . number_format(floatval($lot->base_price), 0) : 'N/A';
            // Build location
            $address = str_replace('?', '', $lot->address ?? $lot->community->address ?? '');
            $city = str_replace('?', '', $lot->city->name ?? $lot->community->city->name ?? '');
            $state = str_replace('?', '', $lot->state->name ?? $lot->community->state->name ?? '');
            $zipCode = str_replace('?', '', $lot->zip_code ?? $lot->community->zip_code ?? '');
            $formattedLots[] = [
                'community_name' => $lot->community->name ?? 'Community',
                'lot_number' => $lot->lot_number ?? 'N/A',
                'address' => $address,
                'city' => $city,
                'state' => $state,
                'zipCode' => $zipCode,
                'price' => $formattedPrice,
                'totalSqFt' => $formattedLotSize,
                'bedrooms' => $formattedBedrooms,
                'bathrooms' => $formattedBathrooms,
                'style' => $lot->homeDesign->homeDesignStory->title ?? 'N/A',
                'garages' => $formattedGarages,
                'homeDesign' => $lot->homeDesign->name ?? 'N/A',
                'status' => $lot->lotStatus->name ?? 'Available',
                'mainImage' => $mainImageUrl,
                'bedBath' => $formattedBedrooms . ' / ' . $formattedBathrooms,

            ];

        }
        return [
            'lots' => $formattedLots,
            'businessLogo' => $this->getBusinessLogo(),
            'businessname' => $this->getBusinessName()['company']['name'] ?? '',

            'agentName' => trim(
                ($this->getBusinessName()['employee']['first_name'] ?? '') . ' ' .
                ($this->getBusinessName()['employee']['last_name'] ?? '')
            ),
            'agentEmail' => $this->getBusinessName()['employee']['work_email'] ?? '',
            'agentPhone' => $this->getBusinessName()['employee']['mobile_no'] ?? '',
        ];
    }
    /**
     * Get filtered QMI lots - Only selected IDs
     */
    private function getFilteredQmiLots(Request $request)
    {
        $query = Lot::where('is_qmi', 1)
            ->where('lot_status_id', '!=', 4);
        // Only use selected IDs, ignore filters when IDs are provided
        if ($request->has('selected_ids') && !empty($request->selected_ids)) {
            $selectedIds = is_array($request->selected_ids) ? $request->selected_ids : explode(',', $request->selected_ids);
            $query->whereIn('id', $selectedIds);
        } else {
            // If no selected IDs, return empty (should not happen in normal flow)
            return collect();
        }
        return $query->with([
            'community',
            'homeDesign' => function ($query) {
                $query->with(['homeDesignStory', 'files']);
            },
            'lotStatus',
            'salesAgent'

        ])
            ->orderBy('community_id')
            ->orderBy('lot_number')
            ->get();
    }
    /**
     * Send combined QMI PDF email
     */
    public function sendCombinedQmiEmail(Request $request)
    {
        try {
            // Validate request
            $request->validate([
                'to_email' => 'required|string',
                'subject' => 'required|string|max:255',
                'message' => 'required|string',
                'combined_pdf' => 'required|file|mimes:pdf|max:10240', // 10MB max
            ]);
            // Parse email addresses
            $emails = $this->parseEmails($request->to_email);
            if (empty($emails)) {
                return apiResponse(400, "No valid email addresses provided");
            }
            // Get the uploaded PDF file
            $pdfFile = $request->file('combined_pdf');
            $pdfContent = file_get_contents($pdfFile->getRealPath());
            $fileName = $pdfFile->getClientOriginalName();
            $sentCount = 0;
            $fromName = trim(
                ($this->getBusinessName()['employee']['first_name'] ?? '') . ' ' .
                ($this->getBusinessName()['employee']['last_name'] ?? '')
            );
            foreach ($emails as $email) {
                Mail::send('emails.qmi.qmi-template', [
                    'description' => $request->message,
                    'fileName' => [$fileName],
                    'fromName' => $fromName,
                    'lotCount' => $request->has('qmi_lot_ids') ? count($request->qmi_lot_ids) : 0,
                    'logo' => $this->getBusinessLogo(),
                    'businessname' => $this->getBusinessName()['company']['name'] ?? '',
                ], function ($message) use ($request, $pdfContent, $fileName, $email, $fromName) {
                    $message->to(trim($email))
                        ->subject($request->subject)
                        ->bcc(['ramesh@skadits.com', 'vasanth@skadits.com'])
                        ->from(env('MAIL_FROM_ADDRESS'), $fromName)
                        ->attachData($pdfContent, $fileName, [
                            'mime' => 'application/pdf',
                        ]);
                });
                $sentCount++;
            }
            return apiResponse(200, "QMI PDF sent successfully.");
        } catch (\Exception $e) {
            Log::error('QMI email send failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return apiResponse(500, "Failed to send the QMI email");
        }
    }
    /**
     * Parse comma-separated emails into an array
     */
    private function parseEmails($emailString)
    {
        if (empty($emailString)) {
            return [];
        }
        // Split by comma and remove empty values
        $emails = array_map('trim', explode(',', $emailString));
        // Filter out empty strings and validate emails
        return array_filter($emails, function ($email) {
            return !empty($email) && filter_var($email, FILTER_VALIDATE_EMAIL);
        });
    }
    // In LotController.php
    /**
     * Generate individual lot PDF for email (used by email icon click)
     */
    public function generatePdfForEmail(Lot $lot)
    {
        try {
            $categoryIds = [1, 5];
            $isOnline = true;
            $lotWithRelations = Lot::where('id', $lot->id)
                ->where('is_qmi', 1)
                ->with([
                    'community.city',
                    'community.state',
                    'community.country',
                    'homeDesign.homeDesignStory',
                    'homeDesign' => function ($query) use ($categoryIds, $isOnline) {
                        $query->with(['homeDesignStory'])
                            ->withFilteredFiles($categoryIds, $isOnline);
                    },
                    'lotStatus'
                ])
                ->firstOrFail();
            if (!$lotWithRelations->homeDesign) {
                throw new \Exception('Home design not found for this lot');
            }
            // Prepare data for PDF
            $pdfData = $this->preparePdfData($lotWithRelations);
            // Generate PDF
            $pdf = PDF::loadView('pdf.qmi', $pdfData);
            // Set PDF options
            $pdf->setPaper('a4', 'portrait');
            $pdf->setOption('enable-local-file-access', true);
            $pdf->setOption('isRemoteEnabled', true);
            $pdf->setOption('isHtml5ParserEnabled', true);
            $pdf->setOption('dpi', 96);
            $pdf->setOption('defaultFont', 'Arial');
            return $pdf->output();
        } catch (\Exception $e) {
            throw new \Exception('PDF generation failed: ' . $e->getMessage());
        }
    }
    /**
     * Download QMI List as PDF with image gallery design (used by ExportDialog)
     */
    public function downloadQmiListPdf(Request $request)
    {
        try {
            $lots = $this->getFilteredQmiLots($request);
            if ($lots->isEmpty()) {
                return apiResponse(404, "No QMI lots found");
            }
            // Prepare data for the image gallery PDF
            $pdfData = $this->prepareMultipleLotsGalleryData($lots);
            /*  $htmlContent = view('pdf.qmi-list', $pdfData)->render();
             return $htmlContent; */
            $pdf = PDF::loadView('pdf.qmi-list', $pdfData);
            $pdf->setPaper('a4', 'portrait');
            $pdf->setOption('enable-local-file-access', true);
            $pdf->setOption('isRemoteEnabled', true);
            $pdf->setOption('isHtml5ParserEnabled', true);
            $pdf->setOption('dpi', 96);
            $pdf->setOption('defaultFont', 'Arial');
            $pdf->setOption('isPhpEnabled', true);
            $pdf->setOption('debugCss', false);
            $pdf->setOption('debugLayout', false);
            $pdf->setOption('margin-top', 0);
            $pdf->setOption('margin-right', 0);
            $pdf->setOption('margin-bottom', 0);
            $pdf->setOption('margin-left', 0);
            return $pdf->download("QMI-Brochure-Lots-" . $lots->count() . "-" . date('Y-m-d') . ".pdf");
        } catch (\Exception $e) {
            Log::error('QMI Gallery PDF Generation Faileds', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'success' => false,
                'message' => 'Failed to generate QMI PDF',
            ], 500);
        }
    }
    /**
     * Send QMI email - Handles both individual lots and combined PDF
     */
    public function sendQmiEmail(Request $request)
    {
        try {
            // Validate common fields
            $request->validate([
                'to_email' => 'required|string',
                'subject' => 'required|string|max:255',
                'message' => 'required|string',
                'email_type' => 'required|in:individual_lots,combined_pdf',
            ]);
            // Parse email addresses
            $emails = $this->parseEmails($request->to_email);
            if (empty($emails)) {
                return apiResponse(400, "No valid email addresses provided");
            }
            $emailType = $request->email_type;
            $sentCount = 0;
            // Handle combined PDF email
            if ($emailType === 'combined_pdf') {
                $request->validate([
                    'qmi_lot_ids' => 'required|array',
                    'qmi_lot_ids.*' => 'integer',
                ]);
                // Get the lots for the combined PDF
                $lots = Lot::whereIn('id', $request->qmi_lot_ids)
                    ->where('is_qmi', 1)
                    ->with([
                        'community',
                        'homeDesign' => function ($query) {
                            $query->with(['homeDesignStory', 'files']);
                        },
                        'lotStatus'
                    ])
                    ->orderBy('community_id')
                    ->orderBy('lot_number')
                    ->get();
                if ($lots->isEmpty()) {
                    return apiResponse(404, "No QMI lots found for the selected IDs");
                }
                // Generate the combined PDF using downloadQmiListPdf logic
                $pdfData = $this->prepareMultipleLotsGalleryData($lots);
                $pdf = PDF::loadView('pdf.qmi-list', $pdfData);
                $pdf->setPaper('a4', 'portrait');
                $pdf->setOption('enable-local-file-access', true);
                $pdf->setOption('isRemoteEnabled', true);
                $pdf->setOption('isHtml5ParserEnabled', true);
                $pdf->setOption('dpi', 96);
                $pdf->setOption('defaultFont', 'Arial');
                $pdfContent = $pdf->output();
                $fileName = "QMI-Brochure-Lots-" . $lots->count() . "-" . date('Y-m-d') . ".pdf";
                $fromName = trim(
                    ($this->getBusinessName()['employee']['first_name'] ?? '') . ' ' .
                    ($this->getBusinessName()['employee']['last_name'] ?? '')
                );
                foreach ($emails as $email) {
                    Mail::send('emails.qmi.qmi-template', [
                        'description' => $request->message,
                        'fileName' => [$fileName],
                        'lotCount' => $lots->count(),
                        'emailType' => 'combined_pdf',
                        'fromName' => $fromName,
                        'logo' => $this->getBusinessLogo(),
                        'businessname' => $this->getBusinessName()['company']['name'] ?? '',
                    ], function ($message) use ($request, $pdfContent, $fileName, $email, $fromName) {
                        $message->to(trim($email))
                            ->subject($request->subject)
                            ->from(env('MAIL_FROM_ADDRESS'), $fromName)
                            ->bcc(['ramesh@skadits.com', 'vasanth@skadits.com'])
                            ->attachData($pdfContent, $fileName, [
                                'mime' => 'application/pdf',
                            ]);
                    });
                    $sentCount++;
                }
                return apiResponse(200, "QMI PDF sent successfully.");
            }
            // Handle individual lots email (original functionality)
            if ($emailType === 'individual_lots') {
                // Get lot IDs - handles both single and multiple
                $lotIds = [];
                if ($request->has('qmi_lot_ids')) {
                    $lotIds = $request->qmi_lot_ids;
                } elseif ($request->has('qmi_lot_id')) {
                    $lotIds = [$request->qmi_lot_id];
                }
                if (empty($lotIds)) {
                    return apiResponse(400, "No QMI lots selected");
                }
                // Get all the lots
                $lots = Lot::whereIn('id', $lotIds)
                    ->where('is_qmi', 1)
                    ->get();
                if ($lots->isEmpty()) {
                    return apiResponse(404, "QMI lot(s) not found");
                }
                // Generate PDFs for all lots using generatePdfForEmail
                $pdfAttachments = [];
                $fileNames = [];
                foreach ($lots as $lot) {
                    $pdf = $this->generatePdfForEmail($lot);
                    if ($pdf) {
                        $pdfAttachments[] = [
                            'data' => $pdf,
                            'filename' => "QMI-" . ($lot->community->name ?? 'Community') . "-{$lot->lot_number}.pdf",
                            'mime' => 'application/pdf',
                        ];
                        $fileNames[] = "QMI-" . ($lot->community->name ?? 'Community') . "-{$lot->lot_number}.pdf";
                    }
                }
                $fromName = trim(
                    ($this->getBusinessName()['employee']['first_name'] ?? '') . ' ' .
                    ($this->getBusinessName()['employee']['last_name'] ?? '')
                );
                foreach ($emails as $email) {
                    Mail::send('emails.qmi.qmi-template', [
                        'description' => $request->message,
                        'fileName' => $fileNames,
                        'lotCount' => $lots->count(),
                        'emailType' => 'individual_lots',
                        'fromName' => $fromName,
                        'logo' => $this->getBusinessLogo(),
                        'businessname' => $this->getBusinessName()['company']['name'] ?? '',
                    ], function ($message) use ($request, $pdfAttachments, $email, $fromName) {
                        $message->to(trim($email))
                            ->subject($request->subject)
                            ->from(env('MAIL_FROM_ADDRESS'), $fromName)
                            ->bcc(['ramesh@skadits.com', 'vasanth@skadits.com']);
                        // Attach all PDFs
                        foreach ($pdfAttachments as $attachment) {
                            $message->attachData($attachment['data'], $attachment['filename'], [
                                'mime' => $attachment['mime'],
                            ]);
                        }
                    });
                    $sentCount++;
                }
                $lotText = $lots->count() === 1 ? 'lot' : 'lots';
                return apiResponse(200, "QMI PDF sent successfully.");
            }
        } catch (\Exception $e) {
            Log::error('QMI Email Failed', [
                'email_type' => $request->email_type ?? 'unknown',
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return apiResponse(500, "Failed to send email");
        }
    }
}
