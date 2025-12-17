<?php

namespace App\Http\Controllers\Api;
use Illuminate\Support\Facades\Http;
use App\Http\Controllers\Controller;
use App\Models\Tenant\Company;
use App\Models\Tenant\Integration;
use Illuminate\Http\Request;
use Twilio\Rest\Client;
use App\Models\Country;
use App\Models\Tenant\PhoneNo;

use App\Models\State;
use App\Helpers\ApiResponse;
use App\Services\PhoneNoService;
use App\Helpers\DynamicTranslator;
use Illuminate\Support\Facades\Log;
class TwilioSetupController extends Controller
{
    protected PhoneNoService $phoneService;
    public function __construct(PhoneNoService $phoneService)
    {
        $this->phoneService = $phoneService;
    }

    public function getTwilioDetails(Request $request)
    {
        $integration = Integration::where("provider", Integration::PROVIDER_TWILIO)->first();
        $twilio_details = (isset($integration->value) && !empty($integration->value))?json_decode($integration->value):[];
        
        if(!empty($twilio_details) && (!empty(auth()->user()->phone_no))){
            $twilio_details->TWILIO_FROM = auth()->user()->phone_no;
            $integration->value = json_encode($twilio_details, JSON_UNESCAPED_SLASHES);
            $integration->save();
        }
        return response()->json([
            "code" => 200,
            "message" => "Twilio details fetched successfully",
            "data" => $integration,
        ]);
    }

    public function updateTwilioDetails(Request $request)
    {
        try{
            $request->validate([
                "TWILIO_SID"        => "required|string",
                "TWILIO_TOKEN"      => "required|string",
                "TWILIO_FROM"       => "required|string",
                "TWILIO_API_KEY"    => "required|string",
                "TWILIO_API_SECRET" => "required|string",
                "TWILIO_APP_SID"    => "required|string",
            ]);

            $data = $request->only([
                "TWILIO_SID",
                "TWILIO_TOKEN",
                "TWILIO_FROM",
                "TWILIO_API_KEY",
                "TWILIO_API_SECRET",
                "TWILIO_APP_SID",
            ]);
            // Update TwiML App
            $twilio = new Client($request->TWILIO_SID, $request->TWILIO_TOKEN);
            $twilio->applications($request->TWILIO_APP_SID)->update([
                "voiceUrl"              => "https://api.archescrm.com/api/webhooks/twilio/voice-response",
                "voiceMethod"           => "POST",

                "voiceFallbackUrl"      => "https://api.archescrm.com/api/webhooks/twilio/voice-response",
                "voiceFallbackMethod"   => "POST",

                "statusCallback"        => "https://api.archescrm.com/api/webhooks/twilio/status",
                "statusCallbackMethod"  => "POST",
            ]);
            Integration::updateOrCreate(
                [
                    "provider" => Integration::PROVIDER_TWILIO,
                    "key"      => "config",
                ],
                [
                    "value"        => json_encode($data), // stored as string
                    "connected_at" => now(),
                ]
            );

            $company = Company::first();
            $company->update(["twilio_number" => $request->TWILIO_FROM]);
            $twilioAcc = (object) [
                'TWILIO_SID'   => $request->TWILIO_SID,
                'TWILIO_TOKEN' => $request->TWILIO_TOKEN,
            ];
            try {
                $twilio = new Client($twilioAcc->TWILIO_SID, $twilioAcc->TWILIO_TOKEN);
                $number = $request->TWILIO_FROM;
                if (!str_starts_with($number, '+')) {
                    $number = '+'.$number; // quick fix if you know it’s a valid country code number
                }
            
                $data = ['phone_no'=>$request->TWILIO_FROM,'friendly_name'=>$request->TWILIO_FROM];
                $data['sms'] = 0;
                $data['mms'] = 0;
                $data['voice'] = 0;
                $lookup = $twilio->lookups->v1->phoneNumbers($number)->fetch(["type" => ["caller-name"]]);
                $countryCode = $lookup->countryCode; 
                $incomingNumbers = $twilio->incomingPhoneNumbers->read(['phoneNumber' => $number]);
                $countryName = \Locale::getDisplayRegion('-' . strtolower($countryCode), 'en'); 
                if (!empty($incomingNumbers)) {
                    $capabilities = $incomingNumbers[0]->capabilities;
                    if($capabilities->sms==true){
                        $data['sms'] = 1;
                    }
                    if($capabilities->sms==true){
                        $data['mms'] = 1;
                    }
                    if($capabilities->sms==true){
                        $data['voice'] = 1;
                    }
                }
                if(!empty($countryName)) {
                    $data['country_name'] = $countryName;
                    $data['country_code'] = $countryCode;
                }
                $phone_no_exist = PhoneNo::where('phone_no',$request->TWILIO_FROM)->exists();
                if($phone_no_exist==false)
                    PhoneNo::insert($data);
                $company->masterCompany->update(["twilio_number" => $request->TWILIO_FROM]);
                return response()->json([
                    "code" => 200,
                    "message" => "Twilio details updated successfully",
                ]);
            } catch (\Exception $e) {
                return response()->json([
                    "code" => 400,
                    "message" => "Incorrect details",
                ]);
            }
            } catch (\Twilio\Exceptions\RestException $e) {
            return response()->json([
                    "code"    => 400,
                    "message" => "This is not a valid twilio credential",
                ], 400);
            } catch (\Twilio\Exceptions\TwilioException $e) {
                    return response()->json([
                        "code"    => 400,
                        "message" => "This is not a valid twilio credential",
                    ], 400);
            } catch (\Exception $e) {
                return response()->json([
                    "code"    => 400,
                    "message" => "Unexpected Error: " . $e->getMessage(),
                ], 400);
            }
        
    }

    public function removeTwilioDetails()
    {
        $company = Company::first();

        $company->update(["twilio_number" => null]);

        $company->masterCompany->update(["twilio_number" => null]);

        $integration = Integration::where("provider", Integration::PROVIDER_TWILIO)
            ->where("key", "config")
            ->first();

        if ($integration) {
            $integration->delete();

            return response()->json([
                "code" => 200,
                "message" => "Twilio details removed successfully",
            ]);
        }

        return response()->json([
            "code" => 404,
            "message" => "Twilio details not found",
        ]);
    }

    public function pullAvailablePhone(Request $request)
    {
        $lang = !empty($request->lang)?$request->lang:auth()->user()->preferred_language;
        $lang = !empty($lang)?$lang:'en';
        try{
            $country_id = $request->get('country_id', 212);
            $get_region = $request->get('region', 0);
            $region = '';
            if(!empty($get_region)){
               $state = State::where('id',$get_region)->select('iso_code','name')->first();
               $region = $state->iso_code; 
            }
           
            $state_l = State::where('country_id',$country_id)->select('iso_code','name')->get();
            $state_list = [];
            foreach($state_l as $k=>$v){
                $state_list[$v->iso_code] = $v->name;
            }
            $countries = Country::select('iso_code')->where('id',$country_id)->orderBy('name')->first();
            $integration = Integration::where("provider", Integration::PROVIDER_TWILIO)->first();
            if(empty($integration)){
                return response()->json([
                    "code" => 404,
                    "message" => DynamicTranslator::auto_translate('Please connect Twilio',$lang),
                ]);
            }
            $twilio_acc_details = json_decode($integration->value);
            $page = $request->get('page', 1000);
            $pageSize = $request->get('limit', 100000);
            $country_name = $countries->iso_code;
            if(!empty($twilio_acc_details)){
                $twilio = new Client($twilio_acc_details->TWILIO_SID, $twilio_acc_details->TWILIO_TOKEN);
                $account = $twilio->api->v2010->accounts($twilio_acc_details->TWILIO_SID)->fetch();
                // $avail_Phone_no = $twilio->availablePhoneNumbers($country_name)
                // ->local
                // ->read([
                //     'smsEnabled' => true,
                // ], $pageSize, $page);
                $availableNumbers = [];
                // Helper function to safely fetch type
                $fetchType = function($type) use ($lang, $twilio, $country_name, $pageSize, $page, $region,$state_list) {
                    try {
                        $ph_type = $type=='Toll Free'?'tollFree':$type;
                        // $read_data = ['smsEnabled' => true];
                        // $numbers = $twilio->availablePhoneNumbers($country_name)
                        //             ->$ph_type
                        //             ->read($read_data, $pageSize, $page);
                        $read_data = [
                            'smsEnabled' => true  // optional filters
                        ];
                        if(!empty($region)){
                            $read_data['inRegion'] = $region;
                        }
                        $voice_data = [
                            'voiceEnabled' => true  // optional filters
                        ];
                        if(!empty($region)){
                            $voice_data['inRegion'] = $region;
                        }
                        $sms_enabled_numbers = $twilio->availablePhoneNumbers($country_name)
                        ->{$ph_type}  
                        ->read($read_data, $pageSize, $page);

                        $voiceNumbers = $twilio->availablePhoneNumbers($country_name)
                        ->local
                        ->read($voice_data, $pageSize, $page);
                        $allNumbers = array_merge($sms_enabled_numbers, $voiceNumbers);
                        $numbers = collect($allNumbers)
                        ->unique("phoneNumber")
                        ->values()
                        ->all();
                        // $translations = translateBatch($numbers,$lang);

                        $textsToTranslate = collect($allNumbers)
                            ->flatMap(function ($num) use ($type, $state_list) {
                                $texts = [$type];

                                if (!empty($num->locality)) {
                                    $texts[] = $num->locality;
                                }

                                if (!empty($num->region) && isset($state_list[$num->region])) {
                                    $texts[] = $state_list[$num->region];
                                }

                                return $texts;
                            })
                            ->filter()
                            ->unique()
                            ->values()
                            ->all();

                        $translations = translateBatch($textsToTranslate, $lang);
                        return array_map(function ($num) use ($type,$region,$state_list, $lang,$translations) {
                            $region_name = $num->region;
                            if(isset($state_list[$num->region])){
                                $region_name = $state_list[$num->region];
                            }
                            if(!empty($region)){
                                if(strtolower($num->region)==strtolower($region)){
                                    return (object) [
                                        'phoneNumber'   => $num->phoneNumber ?? null,
                                        'friendlyName'  => $num->friendlyName,
                                        'isoCountry'    => $num->isoCountry ?? null,
                                        'region'        => $num->region ?? 'All',
                                        'region_name'   => $translations[$region_name] ?? 'All',
                                        'locality'      => $num->locality ?? null,
                                        'type'          => $translations[$type] ?? $type,
                                        'capabilities'  => $num->capabilities ?? [],
                                        'postalCode'    => $num->postalCode ?? null,
                                        'addressRequirements'=> $num->addressRequirements ?? 'none'
                                    ];
                                }
                            }else{
                                    return (object) [
                                        'phoneNumber'   => $num->phoneNumber ?? null,
                                        'friendlyName'  => $num->friendlyName ?? null,
                                        'isoCountry'    => $num->isoCountry ?? null,
                                        'region'        => $num->region ?? 'All',
                                        'region_name'   => $translations[$region_name] ?? 'All',
                                        'locality'      => $num->locality ?? null,
                                        'type'          => $translations[$type],
                                        'capabilities'  => $num->capabilities ?? [],
                                        'postalCode'    => $num->postalCode ?? null,
                                        'addressRequirements'=> $num->addressRequirements ?? 'none'
                                    ];
                            }
                        }, $numbers);
                    } catch (\Exception $e) {
                        // Type not available for this country
                        return [];
                    }
                };

                $local = $fetchType('local');
                $mobile = $fetchType('mobile');
                $tollFree = [];
                if(empty($region)){
                    $tollFree = $fetchType('Toll Free');
                }
                $avail_Phone_no = array_merge($local, $mobile, $tollFree);
                
                $phone_number = [];
                $auth = base64_encode("$twilio_acc_details->TWILIO_SID:$twilio_acc_details->TWILIO_TOKEN");
                // Use Laravel HTTP client for Pricing API
                $response = Http::withHeaders([
                    'Authorization' => 'Basic ' . $auth,
                ])->get("https://pricing.twilio.com/v1/PhoneNumbers/Countries/{$country_name}");
                if ($response->successful()) {
                    $data = $response->json();
                    $phonePrices = $data['phone_number_prices'] ?? [];
                    $price_detail = [];
                    foreach($phonePrices as $k=>$v){
                        $price_detail[$v['number_type']] = array('base_price'=>$v['base_price'],'current_price'=>'$ '.$v['current_price']);
                    }
                    foreach ($avail_Phone_no as $num) {
                        if(!empty($region)){
                            if(!empty($num->region)){
                                if(strtolower($num->region)==strtolower($region)){
                                    $phone_number[]=array('friendlyName'=>$num->friendlyName,'phoneNumber'=>$num->phoneNumber,
                                    "locality"=>$num->locality,"region"=>$num->region,'region_name'  => $num->region_name,"postalCode"=>$num->postalCode,"isoCountry"=>$num->isoCountry,
                                    "voice"=>$num->capabilities->voice ? 'Yes' : 'No',"sms"=>$num->capabilities->sms ? 'Yes' : 'No',
                                    "mms"=>$num->capabilities->mms ? 'Yes' : 'No',"price"=>$price_detail['local']['current_price'],'type'=>$num->type,'addressRequirements'=>$num->addressRequirements);
                                }
                            }
                        }else{
                            $phone_number[]=array('friendlyName'=>$num->friendlyName,'phoneNumber'=>$num->phoneNumber,
                                "locality"=>$num->locality,"region"=>$num->region,'region_name'  => $num->region_name,"postalCode"=>$num->postalCode,"isoCountry"=>$num->isoCountry,
                                "voice"=>$num->capabilities->voice ? 'Yes' : 'No',"sms"=>$num->capabilities->sms ? 'Yes' : 'No',
                                "mms"=>$num->capabilities->mms ? 'Yes' : 'No',"price"=>$price_detail['local']['current_price'],'type'=>$num->type,'addressRequirements'=>$num->addressRequirements);
                        }
                    }
                    return response()->json([
                        "code" => 200,
                        "message" => "Available Phone Numbers",
                        "data"    => $phone_number
                    ]); 
                }else{
                return response()->json([
                    "code" => 404,
                    "message" => "Pricing information not found",
                ]);  
                }
            
            }else{
            return response()->json([
                    "code" => 404,
                    "message" => "Twilio details not found",
                ]); 
            }
        }catch(\Exception $e){
            return response()->json([
                "code" => 404,
                "message" => $e->getMessage().' '.$e->getLine(),
            ]);
        }
       
       
    }
    public function storeAdditionalNumber(Request $request)
    {
        try{
            $integration = Integration::where("provider", Integration::PROVIDER_TWILIO)->first();
            $twilio_acc_details = json_decode($integration->value);
            $available_phone_nos = isset($twilio_acc_details->available_no)?$twilio_acc_details->available_no:[];
            $phone_l = $available_phone_nos;
            if(is_object($available_phone_nos)){
                $phone_l = (array)$phone_l;
            }
            $phone_no = trim($request->params['phone_no']);

            if(!empty($twilio_acc_details)){
                $twilio = new Client($twilio_acc_details->TWILIO_SID, $twilio_acc_details->TWILIO_TOKEN);
                $lookup = $twilio->lookups->v1->phoneNumbers($phone_no)->fetch();
                $search = substr($phone_no, -10); 
                $numbers = $twilio->availablePhoneNumbers($lookup->countryCode)
                ->local
                ->read([
                    "contains" => $search
                ]);
                $countries = Country::select('id')->where('iso_code',$lookup->countryCode)->orderBy('name')->first();
                $country_id = $countries->id;
                $state_l = State::where('country_id',$country_id)->select('iso_code','name')->get();
                $state_list = [];
                foreach($state_l as $k=>$v){
                    $state_list[$v->iso_code] = $v->name;
                }
                $region = isset($numbers[0]->region)?$numbers[0]->region:0;
                $purchased_region = isset($state_list[$region]) ?$state_list[$region]: null;
                
                // $purchased = $twilio->incomingPhoneNumbers->create([
                //     'phoneNumber' => $phone_no,
                //     'smsUrl' => route('twilio.sms.handler'),
                //     'voiceUrl' => route('twilio.voice.handler'),
                // ]);
                $purchased = $twilio->incomingPhoneNumbers->create([
                    'phoneNumber' => $phone_no,
                    'smsUrl' => 'http://192.168.0.81/crm/backend/public/api/twilio/sms-handler',
                    'voiceUrl' => 'http://192.168.0.81/crm/backend/public/api/twilio/voice-handler',
                ]);
                $capabilities = (array) $purchased->capabilities;
                $data = ['phone_no'=>$phone_no,'friendly_name'=>$phone_no,'purchased_region'=>$purchased_region];
                $data['sms'] = 0;
                $data['mms'] = 0;
                $data['voice'] = 0;
                if($purchased->capabilities->sms==true){
                    $data['sms'] = 1;
                }
                if($purchased->capabilities->mms==true){
                    $data['mms'] = 1;
                }
                if($purchased->capabilities->voice==true){
                    $data['voice'] = 1;
                }
                
                $countryName = \Locale::getDisplayRegion('-' . strtolower($lookup->countryCode), 'en'); 
                if(!empty($countryName)) {
                    $data['country_name'] = $countryName;
                    $data['country_code'] = $lookup->countryCode;
                }
                PhoneNo::insert($data);
                if(count($phone_l)>0){
                  foreach($phone_l as $pk=>$pv){
                    if($pk=='sms'){
                        if(in_array($phone_no,$pv)==false){
                            if($purchased->capabilities->sms==true){
                                $available_no = (array) $twilio_acc_details->available_no;
                                $available_no['sms'][] = trim($phone_no);
                                $twilio_acc_details->available_no = $available_no;
                                
                            }
                        }
                    }
                    if($pk=='voice'){
                        if(in_array($phone_no,$pv)==false){
                            if($purchased->capabilities->voice==true){
                                $available_no = (array) $twilio_acc_details->available_no;
                                $available_no['voice'][] = trim($phone_no);
                                $twilio_acc_details->available_no =  $available_no;
                            }
                        }
                    }
                  }
                }else{
                    $twilio_acc_details->available_no = [];
                    if($purchased->capabilities->sms==true){
                        $twilio_acc_details->available_no['sms'][] =  trim($phone_no);
                     }
                     if($purchased->capabilities->voice==true){
                        $twilio_acc_details->available_no['voice'][] =  trim($phone_no);
                    }
                }
                Integration::where("provider", Integration::PROVIDER_TWILIO)->where('id',$integration->id)->update(['value'=>json_encode($twilio_acc_details)]);
                return response()->json([
                    "code" => 200,
                    "message" => "Phone no successfully added to your account",
                    "data"    => $purchased->toArray()
                ]); 
            }else{
            return response()->json([
                    "code" => 404,
                    "message" => "Twilio details not found",
                ]); 
            }
        }catch(\Exception $e){
            return response()->json([
                    "code" => 404,
                    "message" => $e->getMessage(),
                ]); 
         
        }catch (\Twilio\Exceptions\RestException $e) {
            dd($e->getMessage());
        }
        
    }
    public function getAllPhoneNo(Request $request)
    {
        $integration = Integration::where("provider", Integration::PROVIDER_TWILIO)->first();
        if(empty($integration)){
            return response()->json([
                "code" => 400,
                "message" => "Account not connect",
                "data"    => []
            ]); 
        }
        if(!empty($integration->value)){
            $twilio_acc_details = json_decode($integration->value);
            if(!empty($twilio_acc_details)){
                return ApiResponse::send(function () use ($request, $twilio_acc_details) {
                    return $this->phoneService->listPhoneNos($request, $twilio_acc_details);
                });
            }
             
        }else{
            return response()->json([
                    "code" => 400,
                    "message" => "Account not connect",
                    "data"    => []
                ]); 
        }

    }
    public function releaseBySid(Request $request){
        try{
            $phone_no = $request->phone_no;
            
            $integration = Integration::where("provider", Integration::PROVIDER_TWILIO)->first();
            $twilio_acc_details = json_decode($integration->value);
            $sms = $twilio_acc_details->available_no->sms;
            $voice = $twilio_acc_details->available_no->voice;
            $sms = array_map(function($num) {
                return str_replace([' ', '+'], '', $num);
            }, $sms);
            $voice = array_map(function($num) {
                return str_replace([' ', '+'], '', $num);
            }, $voice);

            if(!empty($twilio_acc_details)){
                $twilio = new Client($twilio_acc_details->TWILIO_SID, $twilio_acc_details->TWILIO_TOKEN);
                $matches = $twilio->incomingPhoneNumbers
                ->read(['phoneNumber' => $phone_no], 1);
                if ($matches) {
                    $sid = $matches[0]->sid;
                    $twilio->incomingPhoneNumbers($sid)->delete();
                    PhoneNo::where('phone_no',$phone_no)->update(['record_status'=>0]);
                    // if(in_array($phone_no,$sms)){
                    //     $key = array_search($phone_no, $sms);
                    //     unset($sms[$key]);
                    // }
                    // if(in_array($phone_no,$voice)){
                    //     $key = array_search($phone_no, $voice);
                    //     unset($voice[$key]);
                    // }
                    // $twilio_acc_details->available_no->sms = array_values($sms);
                    // $twilio_acc_details->available_no->voice = array_values($voice);
                    // Integration::where("provider", Integration::PROVIDER_TWILIO)->where('id',$integration->id)->update(['value'=>json_encode($twilio_acc_details)]);
                    
                    return response()->json([
                        "code" => 200,
                        "message" => "Phone no successfully deleted"
                    ]); 
                }else{
                    return response()->json([
                        "code" => 400,
                        "message" => "This no is not a valid Twilio number"
                    ]); 
                }
            }
            
        }catch(\Exception $e){
            return response()->json([
                "code" => 400,
                "message" => "Something went wrong"
            ]); 
        }
     }
}
