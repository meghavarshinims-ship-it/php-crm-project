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

            // Check if homeDesign exists
            if (!$lot->homeDesign) {
                throw new \Exception('Home design not found for this lot');
            }


            // Prepare data for PDF
            $pdfData = $this->preparePdfData($lot);

            Log::warning($lot);
            // Generate PDF using the blade template
            $pdf = PDF::loadView('pdf.qmi', $pdfData);

            // Set PDF options for better rendering
            $pdf->setPaper('a4', 'portrait');
            $pdf->setOption('enable-local-file-access', true);
            $pdf->setOption('isRemoteEnabled', true);
            $pdf->setOption('isHtml5ParserEnabled', true);

            // Return PDF as download
            return $pdf->download("QMI-{$lot->lot_number}.pdf");

        } catch (\Exception $e) {
            Log::error('PDF Generation Error: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Failed to generate PDF: ' . $e->getMessage()
            ], 500);
        }
    }

    private function preparePdfData(Lot $lot)
    {
        // Check if homeDesign and files exist and are loaded
        $files = $lot->homeDesign->files ?? collect();

        Log::warning('Total files found: ' . $files->count());

        // Log all files for debugging
        foreach ($files as $index => $file) {
            Log::warning("File {$index}:");
            Log::warning("  - ID: " . $file->id);
            Log::warning("  - Category: " . ($file->custom_properties['category'] ?? 'N/A'));
            Log::warning("  - Title: " . ($file->custom_properties['title'] ?? 'N/A'));
            Log::warning("  - Original URL: " . $file->original_url);
            Log::warning("  - File exists: " . (file_exists($this->getAbsoluteImagePath($file->original_url)) ? 'Yes' : 'No'));
        }

        // Extract elevation image (category 6)
        $elevationImage = $files->where('custom_properties.category', '6')->first();

        // Extract floor plan images (category 7)
        $floorPlans = $files->where('custom_properties.category', '7')
            ->map(function ($file) {
                $absolutePath = $this->getAbsoluteImagePath($file->original_url);
                Log::warning("Processing floor plan: " . ($file->custom_properties['title'] ?? 'N/A'));
                Log::warning("  - Original URL: " . $file->original_url);
                Log::warning("  - Absolute Path: " . $absolutePath);
                Log::warning("  - File exists: " . (file_exists($absolutePath) ? 'Yes' : 'No'));

                return [
                    'label' => $file->custom_properties['title'] ?? 'Floor Plan',
                    'imageUrl' => $absolutePath
                ];
            })
            ->toArray();

        Log::warning('Elevation image found: ' . ($elevationImage ? 'Yes' : 'No'));
        if ($elevationImage) {
            $elevationPath = $this->getAbsoluteImagePath($elevationImage->original_url);
            Log::warning("Elevation image path: " . $elevationPath);
            Log::warning("Elevation image exists: " . (file_exists($elevationPath) ? 'Yes' : 'No'));
        }
        Log::warning('Floor plans found: ' . count($floorPlans));

        $pdfData = [
            'title' => $lot->community->name ?? 'Community',
            'address' => $lot->community->address ?? '',
            'city' => $lot->community->city->name ?? '',
            'state' => $lot->community->state->name ?? '',
            'country' => $lot->community->country->name ?? '',
            'zipCode' => $lot->community->zip_code ?? '',
            'price' => $lot->total_price ? '$' . number_format($lot->total_price, 2) : 'N/A',
            'lotNumber' => $lot->lot_number ?? 'N/A',
            'totalSqFt' => $lot->lot_size ? number_format($lot->lot_size, 2) : 'N/A',
            'finishedSqFt' => $lot->lot_size ? number_format($lot->lot_size, 2) : 'N/A',
            'style' => $lot->homeDesign->name ?? 'N/A',
            'garages' => $lot->garage_capacity ?? 'N/A',
            'homeDesign' => $lot->homeDesign->name ?? 'N/A',
            'bedBath' => ($lot->bedrooms ? number_format($lot->bedrooms, 1) : 'N/A') . ' / ' .
                ($lot->bathrooms ? number_format($lot->bathrooms, 1) : 'N/A'),
            'status' => $lot->lotStatus->name ?? 'Available',
            'mls' => $lot->lot_number ?? 'N/A',
            'mainImage' => $elevationImage ? $this->getAbsoluteImagePath($elevationImage->original_url) : null,
            'floorPlans' => $floorPlans,
            'businessLogo' => $this->getBusinessLogo(),
        ];

        // Log final PDF data for debugging
        Log::warning('Final PDF Data:');
        Log::warning('Main Image: ' . ($pdfData['mainImage'] ?? 'NULL'));
        Log::warning('Floor Plans count: ' . count($pdfData['floorPlans']));
        foreach ($pdfData['floorPlans'] as $index => $plan) {
            Log::warning("Floor Plan {$index}: " . $plan['label'] . ' - ' . $plan['imageUrl']);
        }

        return $pdfData;
    }

    private function getAbsoluteImagePath($fileUrl)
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
                    Log::warning("Converted URL to local path: " . $absolutePath);
                    return $absolutePath;
                } else {
                    Log::warning("Local file not found: " . $absolutePath);
                }
            }
        }

        // If it's already a full URL (not localhost), return as is
        if (filter_var($fileUrl, FILTER_VALIDATE_URL)) {
            Log::warning("Using HTTP URL: " . $fileUrl);
            return $fileUrl;
        }

        // If it's a relative path starting with /storage/, convert to absolute path
        if (strpos($fileUrl, '/storage/') === 0) {
            $relativePath = str_replace('/storage/', '', $fileUrl);
            $absolutePath = storage_path('app/public/' . $relativePath);

            // Check if file exists
            if (file_exists($absolutePath)) {
                return $absolutePath;
            } else {
                Log::warning("Image file not found: " . $absolutePath);
                return null;
            }
        }

        // If it's already an absolute path, check if it exists
        if (file_exists($fileUrl)) {
            return $fileUrl;
        }

        Log::warning("Could not resolve image path: " . $fileUrl);
        return null;
    }



    private function getBusinessLogo()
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
            Log::warning('Failed to get company logo: ' . $e->getMessage());
            return null;
        }
    }
}
