<?php

namespace App\Http\Controllers;

use App\Models\Company;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class UnsubscribeController extends Controller
{
    public function unsubscribe($token)
    {
        $company = Company::where('unsubscribe_token', $token)->first();

        if (!$company) {
            return view('emails.unsubscribe-error', ['message' => 'Invalid or expired token.']);
        }

        $company->unsubscribe();
        Log::info("Company {$company->id} unsubscribed via public link.");

        return view('emails.unsubscribe-success');
    }

    public function preferences($token)
    {
        $company = Company::where('unsubscribe_token', $token)->first();

        if (!$company) {
            return view('emails.unsubscribe-error', ['message' => 'Invalid or expired token.']);
        }

        return view('emails.preferences', [
            'company' => $company,
            'token' => $token,
            'preferences' => $company->email_preferences ?? ['marketing' => true, 'system' => true, 'billing' => true]
        ]);
    }

    public function updatePreferences(Request $request, $token)
    {
        $company = Company::where('unsubscribe_token', $token)->first();

        if (!$company) {
            return back()->with('error', 'Invalid token.');
        }

        // Checkboxes only send value if checked. Defaults to false (unchecked) if missing.
        $preferences = [
            'marketing' => $request->boolean('marketing'),
            'system' => $request->boolean('system'),
            'billing' => $request->boolean('billing'),
        ];

        $company->email_preferences = $preferences;
        
        // If they update preferences, we assuming they are opting back in (removing global unsubscribe)
        // unless they unchecked everything, but usually saving preferences implies engagement.
        // Let's clear the global unsubscribe timestamp to allow these new preferences to take effect.
        $company->email_unsubscribed_at = null;
        
        $company->save();

        return back()->with('success', 'Preferences updated successfully.');
    }
}
