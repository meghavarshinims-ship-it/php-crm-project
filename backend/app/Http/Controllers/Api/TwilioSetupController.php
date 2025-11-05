<?php

namespace App\Http\Controllers\Api;
use Illuminate\Support\Facades\Http;
use App\Http\Controllers\Controller;
use App\Models\Tenant\Company;
use App\Models\Tenant\Integration;
use Illuminate\Http\Request;
use Twilio\Rest\Client;
use App\Models\Country;
use Illuminate\Support\Facades\Log;
class TwilioSetupController extends Controller
{
    public function getTwilioDetails(Request $request)
    {
        $integration = Integration::where("provider", Integration::PROVIDER_TWILIO)->first();

        return response()->json([
            "code" => 200,
            "message" => "Twilio details fetched successfully",
            "data" => $integration,
        ]);
    }

    public function updateTwilioDetails(Request $request)
    {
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

        $company->masterCompany->update(["twilio_number" => $request->TWILIO_FROM]);

        return response()->json([
            "code" => 200,
            "message" => "Twilio details updated successfully",
        ]);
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
        try{
             $country_id = $request->get('country_id', 212);
            $countries = Country::select('iso_code')->where('id',$country_id)->orderBy('name')->first();
            $integration = Integration::where("provider", Integration::PROVIDER_TWILIO)->first();
            if(empty($integration)){
                return response()->json([
                    "code" => 404,
                    "message" => "Please connect Twilio",
                ]);
            }
            $twilio_acc_details = json_decode($integration->value);
            $page = $request->get('page', 0);
            $pageSize = $request->get('limit', 10);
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
                $fetchType = function($type) use ($twilio, $country_name, $pageSize, $page) {
                    try {
                        $ph_type = $type=='Toll Free'?'tollFree':$type;
                        $numbers = $twilio->availablePhoneNumbers($country_name)
                                    ->$ph_type
                                    ->read(['smsEnabled' => true], $pageSize, $page);
                         return array_map(function ($num) use ($type) {
                            return (object) [
                                'phoneNumber'   => $num->phoneNumber ?? null,
                                'friendlyName'  => $num->friendlyName ?? null,
                                'isoCountry'    => $num->isoCountry ?? null,
                                'region'        => $num->region ?? null,
                                'locality'      => $num->locality ?? null,
                                'type'          => $type,
                                'capabilities'  => $num->capabilities ?? [],
                                'postalCode'    => $num->postalCode ?? null,
                                'addressRequirements'=> $num->addressRequirements ?? 'none'
                            ];
                        }, $numbers);
                    } catch (\Exception $e) {
                        // Type not available for this country
                        return [];
                    }
                };

                $local = $fetchType('local');
                $mobile = $fetchType('mobile');
                $tollFree = $fetchType('Toll Free');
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
                        $phone_number[]=array('friendlyName'=>$num->friendlyName,'phoneNumber'=>$num->phoneNumber,
                        "locality"=>$num->locality,"region"=>$num->region,"postalCode"=>$num->postalCode,"isoCountry"=>$num->isoCountry,
                        "voice"=>$num->capabilities->voice ? 'Yes' : 'No',"sms"=>$num->capabilities->sms ? 'Yes' : 'No',
                        "mms"=>$num->capabilities->mms ? 'Yes' : 'No',"price"=>$price_detail['local']['current_price'],'type'=>$num->type,'addressRequirements'=>$num->addressRequirements);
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
                "message" => $e->getMessage(),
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
                $purchased = $twilio->incomingPhoneNumbers->create([
                    'phoneNumber' => $phone_no,
                    'smsUrl' => route('twilio.sms.handler'),
                    'voiceUrl' => route('twilio.voice.handler'),
                ]);
                // $purchased = $twilio->incomingPhoneNumbers->create([
                //     'phoneNumber' => $phone_no,
                //     'smsUrl' => 'http://192.168.0.81/crm/backend/public/api/twilio/sms-handler',
                //     'voiceUrl' => 'http://192.168.0.81/crm/backend/public/api/twilio/voice-handler',
                // ]);
                $capabilities = (array) $purchased->capabilities;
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
        if(!empty($integration->value)){
            $twilio_acc_details = json_decode($integration->value);
            if(!empty($twilio_acc_details)){
                $available_twilio_nos = [];
                $mobile_l = [];
                $all_phone_nos = [];
                $twilio = new Client($twilio_acc_details->TWILIO_SID, $twilio_acc_details->TWILIO_TOKEN);
                $numbers = $twilio->incomingPhoneNumbers->read([], 1000); // increase limit if needed
                $available_numbers_in = [];
                $phoneList = [];
                foreach ($numbers as $num) {
                    if (!empty($num->sid) && !empty($num->phoneNumber)) {
                        $available_numbers_in[] = $num->phoneNumber;
                        $phone_no=preg_replace('/\s+/', '', $num->phoneNumber);
                        $friendlyPhone = ltrim($num->phoneNumber,'+'); 
                        $capabilities = (array) $num->capabilities;
                        
                        $sms = $num->capabilities->sms ?? false;
                        $mms = $num->capabilities->mms ?? false;
                        $voice = $num->capabilities->voice ?? false;
                        $fax = $num->capabilities->fax ?? false;
                        $phoneList[$friendlyPhone] = [
                            "sid"          => $num->sid,
                            "phoneNumber"  => $friendlyPhone,
                            "friendlyName" => $num->friendlyName,
                            "sms" => $sms,
                            "mms" => $mms,
                            "voice" => $voice,
                            "dateCreated"  => $num->dateCreated ? $num->dateCreated->format('Y-m-d H:i:s') : null,
                        ];
                    }
                }
                
                if(isset($twilio_acc_details->available_no)){
                    $twilio_phones = $twilio_acc_details->available_no;
                // dd($available_numbers_in,$twilio_phones);
                    foreach($twilio_phones as $k=>$v){
                        foreach($v as $vk=>$vv){
                            $vv=preg_replace('/\s+/', '', $vv);
                            $friendlyPhone = ltrim($vv,'+');
                        // dd($friendlyPhone,$phoneList);
                            if(in_array($vv,$available_numbers_in)){
                                
                                $lookup = $twilio->lookups->v1->phoneNumbers($vv)->fetch();
                                $countryName = \Locale::getDisplayRegion('-' . strtolower($lookup->countryCode), 'en'); 
                                
                                if((in_array($vv,$all_phone_nos)==false)&&(in_array(trim('+'.$k),$available_numbers_in))){
                                    $mobile_l[$vv] = array('enabled_apps'=>[$k],'flagUrl'=>'https://flagcdn.com/w40/'.strtolower($lookup->countryCode).'.png',
                                    'country'=>$countryName,'friendlyName'=>$phoneList[$friendlyPhone]['friendlyName'],'sms'=>$phoneList[$friendlyPhone]['sms'],
                                    'mms'=>$phoneList[$friendlyPhone]['mms'],'voice'=>$phoneList[$friendlyPhone]['voice']);
                                }
                                else{
                                    $mobile_l[$vv]['enabled_apps'][] = $k;
                                    $mobile_l[$vv]['flagUrl'] = 'https://flagcdn.com/w40/'.strtolower($lookup->countryCode).'.png';
                                    $mobile_l[$vv]['country'] = $countryName;
                                    $mobile_l[$vv]['friendlyName'] = $phoneList[$friendlyPhone]['friendlyName'];
                                    $mobile_l[$vv]['sms'] = $phoneList[$friendlyPhone]['sms'];
                                    $mobile_l[$vv]['mms'] = $phoneList[$friendlyPhone]['mms'];
                                    $mobile_l[$vv]['voice'] = $phoneList[$friendlyPhone]['voice'];
                                }
                                $all_phone_nos[]=$vv;
                            }
                        }
                    }
                }else{
                    
                    if(in_array($twilio_acc_details->TWILIO_FROM,$available_numbers_in)){
                        $lookup = $twilio->lookups->v1->phoneNumbers($twilio_acc_details->TWILIO_FROM)->fetch();
                        $countryName = \Locale::getDisplayRegion('-' . strtolower($lookup->countryCode), 'en'); 
                        
                        if((in_array($available_numbers_in,$all_phone_nos)==false)&&(in_array(trim('+'.$twilio_acc_details->TWILIO_FROM),$available_numbers_in))){
                            $mobile_l[$available_numbers_in] = array('enabled_apps'=>[$available_numbers_in],'flagUrl'=>'https://flagcdn.com/w40/'.strtolower($lookup->countryCode).'.png',
                            'country'=>$countryName,'friendlyName'=>$phoneList[$friendlyPhone]['friendlyName'],'sms'=>$phoneList[$friendlyPhone]['sms'],
                            'mms'=>$phoneList[$friendlyPhone]['mms'],'voice'=>$phoneList[$friendlyPhone]['voice']);
                        }
                        else{
                        
                            $mobile_l[$twilio_acc_details->TWILIO_FROM]['enabled_apps'][] = $twilio_acc_details->TWILIO_FROM;
                            $mobile_l[$twilio_acc_details->TWILIO_FROM]['flagUrl'] = 'https://flagcdn.com/w40/'.strtolower($lookup->countryCode).'.png';
                            $mobile_l[$twilio_acc_details->TWILIO_FROM]['country'] = $countryName;
                            $mobile_l[$twilio_acc_details->TWILIO_FROM]['friendlyName'] = $phoneList[$friendlyPhone]['friendlyName'];
                            $mobile_l[$twilio_acc_details->TWILIO_FROM]['sms'] = $phoneList[$friendlyPhone]['sms'];
                            $mobile_l[$twilio_acc_details->TWILIO_FROM]['mms'] = $phoneList[$friendlyPhone]['mms'];
                            $mobile_l[$twilio_acc_details->TWILIO_FROM]['voice'] = $phoneList[$friendlyPhone]['voice'];
                        }
                        $all_phone_nos[]=$twilio_acc_details->TWILIO_FROM;
                    }
                    
                }
                if(count($mobile_l)==0){
                    $available_no = $twilio_acc_details->TWILIO_FROM;
                    $friendlyPhone = ltrim($available_no,'+'); 
                    $lookup = $twilio->lookups->v1->phoneNumbers($available_no)->fetch();
                    $countryName = \Locale::getDisplayRegion('-' . strtolower($lookup->countryCode), 'en'); 
                    if(!empty($countryName)){
                        $mobile_l[$available_no] = array('enabled_apps'=>[$available_no],'flagUrl'=>'https://flagcdn.com/w40/'.strtolower($lookup->countryCode).'.png',
                            'country'=>$countryName,'friendlyName'=>$phoneList[$friendlyPhone]['friendlyName'],'sms'=>$phoneList[$friendlyPhone]['sms'],
                            'mms'=>$phoneList[$friendlyPhone]['mms'],'voice'=>$phoneList[$friendlyPhone]['voice']);
                    }
                }
                return response()->json([
                    "code" => 200,
                    "message" => "Phone no successfully retrieved from your account",
                    "data"    => $mobile_l
                ]); 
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
                    if(in_array($phone_no,$sms)){
                        $key = array_search($phone_no, $sms);
                        unset($sms[$key]);
                    }
                    if(in_array($phone_no,$voice)){
                        $key = array_search($phone_no, $voice);
                        unset($voice[$key]);
                    }
                    $twilio_acc_details->available_no->sms = array_values($sms);
                    $twilio_acc_details->available_no->voice = array_values($voice);
                    Integration::where("provider", Integration::PROVIDER_TWILIO)->where('id',$integration->id)->update(['value'=>json_encode($twilio_acc_details)]);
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
