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
use App\Http\Requests\SendQmiEmailRequest;
use App\Mail\QmiEmail;
use Illuminate\Support\Facades\Mail;

use App\Jobs\SendQmiEmailJob;

class LotController extends Controller
{
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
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
        $categoryIds = $request->has('category_ids')
            ? explode(',', $request->category_ids)
            : [6, 7];
        $isOnline = $request->has('is_online')
            ? filter_var($request->is_online, FILTER_VALIDATE_BOOLEAN)
            : true;
        $lots = Lot::where('is_qmi', 1)
            ->where('lot_status_id', '!=', 4)
            ->when($request->has('community'), function ($query) use ($request) {
                $query->where('community_id', $request->community);
            })
            ->when($request->has('home_design'), function ($query) use ($request) {
                $query->where('home_design_id', $request->home_design);
            })
            ->when($request->has('lot_status'), function ($query) use ($request) {
                $query->where('lot_status_id', $request->lot_status);
            })
            ->with([
                'community',
                'homeDesign' => function ($query) use ($categoryIds, $isOnline) {
                    $query->with(['homeDesignStory'])
                        ->withFilteredFiles($categoryIds, $isOnline);
                },
                'buyer',
                'salesAgent',
                'constructionTracking',
                'preConstructionSchedule',
                'lotStatus'
            ])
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
                : [6, 7];
            $isOnline = $request->has('is_online')
                ? filter_var($request->is_online, FILTER_VALIDATE_BOOLEAN)
                : true;

            $lot = Lot::where('id', $lotId)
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
            return $pdf->download("QMI-{$lot->lot_number}.pdf");

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to generate PDF: ' . $e->getMessage()
            ], 500);
        }
    }

    public function preparePdfData(Lot $lot)
    {
        $files = $lot->homeDesign->files ?? collect();

        // Extract elevation image (category 6)
        $elevationImage = $files->where('custom_properties.category', '6')->first();

        // Extract floor plan images (category 7)
        $floorPlans = $files->where('custom_properties.category', '7')
            ->take(4) // Only allow max 4 floor plans
            ->map(function ($file) {
                return [
                    'label' => $file->custom_properties['title'] ?? 'Floor Plan',
                    'imageUrl' => $this->getAbsoluteImagePath($file->original_url)
                ];
            })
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
        $formattedBedrooms = $formatFloatValue($lot->bedrooms);
        $formattedBathrooms = $formatFloatValue($lot->bathrooms);
        $formattedGarages = $formatFloatValue($lot->garage_capacity);
        $formattedLotSize = $formatFloatValue($lot->lot_size);
        $formattedPrice = $lot->total_price ? '$' . number_format(floatval($lot->total_price), 0) : 'N/A';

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
            'planDescription' => $lot->homeDesign->plan_description ?? null,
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





    public function sendQmiEmail(SendQmiEmailRequest $request)
    {
        try {
            // Get the lot
            $lot = Lot::where('id', $request->qmi_lot_id)
                ->where('is_qmi', 1)
                ->first();

            if (!$lot) {
                return apiResponse(404, "QMI lot not found");
            }

            // Generate PDF
            $pdf = $this->generatePdfForEmail($lot);

            // Send email with PDF attachment
            Mail::send('emails.qmi.qmi-template', [
                'description' => $request->message,
                'fileName' => "QMI-{$lot->lot_number}.pdf",
            ], function ($message) use ($request, $pdf, $lot) {
                $message->to($request->to_email)
                    ->subject($request->subject)
                    ->bcc(['ramesh@skadits.com', 'vasanth@skadits.com']);

                // Attach PDF
                if ($pdf) {
                    $message->attachData($pdf, "QMI-{$lot->lot_number}.pdf", [
                        'mime' => 'application/pdf',
                    ]);
                }
            });

            return apiResponse(200, "Email sent successfully to {$request->to_email}");

        } catch (\Exception $e) {
            return apiResponse(500, "Failed to send email: " . $e->getMessage());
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
    public function generatePdfForEmail(Lot $lot)
    {
        try {
            $categoryIds = [6, 7];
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
}
