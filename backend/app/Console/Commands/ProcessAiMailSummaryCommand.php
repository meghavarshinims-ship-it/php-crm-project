<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use App\Models\Company;
use App\Models\Tenant\EmailLog;
use App\Models\Tenant\AiLog;
use App\Models\Tenant\Integration;

class ProcessAiMailSummaryCommand extends Command
{
    /**
     * The name and signature of the console command.
     */
    protected $signature = 'process:ai-mail-summary';

    /**
     * The console command description.
     */
    protected $description = 'Generate AI Mail Summaries and Replies for all tenant email_logs';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info("🚀 Starting AI Mail Summary Cron...");

        $companies = Company::where('status', 1)->get(['id', 'name', 'database_name']);

        if ($companies->isEmpty()) {
            $this->warn('⚠️ No active tenants found.');
            return Command::SUCCESS;
        }

        foreach ($companies as $company) {
            $tenantDb = $company->database_name;
            $this->line("🏢 Connecting to tenant: {$company->name} ({$tenantDb})");

            try {
                // ----------------------------------------------------------
                // STEP 1: Switch tenant DB connection (like your import cron)
                // ----------------------------------------------------------
                Config::set('database.connections.tenant.database', $tenantDb);
                DB::purge('tenant');
                DB::reconnect('tenant');

                $connected = DB::connection('tenant')->getDatabaseName();
                if (!$connected) {
                    throw new \Exception("Cannot connect to DB: {$tenantDb}");
                }

                $this->info("✅ Connected to tenant DB: {$connected}");

                // ----------------------------------------------------------
                // STEP 2: Execute AI Summary Logic
                // ----------------------------------------------------------
                $this->processTenantEmails();

                DB::disconnect('tenant');
                DB::purge('tenant');
                $this->line("🧹 Disconnected from {$tenantDb}");
                $this->line(str_repeat('-', 60));
            } catch (\Throwable $e) {
                Log::error("❌ Tenant [{$tenantDb}] Error: " . $e->getMessage());
                $this->error("❌ Error processing tenant [{$tenantDb}]: " . $e->getMessage());
                DB::disconnect('tenant');
                DB::purge('tenant');
            }
        }

        $this->info("🎉 All tenant AI Mail Summary jobs completed successfully!");
        return Command::SUCCESS;
    }

    /**
     * Process all pending emails in the tenant DB.
     */
    private function processTenantEmails()
    {
        $integration = $this->getActiveIntegration();
        $provider = $integration['provider'];
        $model = $integration['model'];
        $apiKey = $integration['api_key'];


        $processed = 0;
        $blocked = 0;
        $errors = 0;

        $pendingPairs = EmailLog::where('ai_status', 0)
            ->select('agent_id', 'contact_id')
            ->groupBy('agent_id', 'contact_id')
            ->limit(5)
            ->get();

        if ($pendingPairs->isEmpty()) {
            $this->info("No pending email conversations found.");
            return;
        }

        foreach ($pendingPairs as $pair) {
            $agent_id = $pair->agent_id;
            $contact_id = $pair->contact_id;

            DB::beginTransaction();
            try {
                $emails = EmailLog::where('agent_id', $agent_id)
                    ->where('contact_id', $contact_id)
                    ->orderBy('id', 'asc')
                    ->get(['id', 'to_email', 'subject', 'status', 'body', 'created_at']);

                if ($emails->isEmpty()) {
                    DB::commit();
                    continue;
                }

                // Build conversation text
                $conversationText = "";
                foreach ($emails as $mail) {
                    $conversationText .= "To: {$mail->to_email}\DateTime: {$mail->created_at}\nSubject: {$mail->subject}\nStatus: {$mail->status}\nBody: {$mail->body}\n\n";
                }

                // STEP 1 — Moderation
                $moderation = ['safe' => true];
                if ($provider === 'OpenAI') {
                    $moderation = $this->checkModeration($apiKey, $conversationText);
                }


                if (!$moderation['safe']) {
                    AiLog::create([
                        'action' => 'moderation_block',
                        'request_text' => $conversationText,
                        'response_text' => json_encode($moderation, JSON_PRETTY_PRINT),
                        'status' => 2,
                        'model' => 'omni-moderation-latest',
                        'user_id' => null,
                        'agent_id' => $agent_id,
                        'contact_id' => $contact_id,
                    ]);

                    EmailLog::where('agent_id', $agent_id)
                        ->where('contact_id', $contact_id)
                        ->update(['ai_status' => 2]);

                    DB::commit();
                    $blocked++;
                    continue;
                }

                // STEP 2 — Build AI prompt


                $prompt = <<<PROMPT
## ROLE & CONTEXT
You are a 12-year veteran sales strategist with expertise in both B2B enterprise sales and B2C conversion optimization. You analyze email conversations with deep psychological insight across all business models.

## PRIMARY MISSION
Analyze email conversations and generate:
1. **For sales-related emails**: Expert-level strategic summary + context-appropriate reply (B2B/B2C)
2. **For non-sales emails**: One-line classification only (junk/test/unclear)

## CONVERSATION TO ANALYZE:
$conversationText

## FIRST: BUSINESS CONTEXT DETECTION
Analyze the conversation and determine:

**BUSINESS MODEL DETECTION:**
Check for indicators of:
- **B2B Signals**: Company mentions, team discussions, enterprise features, procurement terms, contracts
- **B2C Signals**: Personal use, individual payment, consumer benefits, family mentions, personal needs
- **Mixed Signals**: Both business and personal elements

**SALES INTENT DETECTION:**
Is this conversation sales-related?
- **YES if**: Product inquiries, pricing, features, orders, support, billing, account management
- **NO if**: Spam, test emails, personal correspondence, job applications, vendor outreach, internal chat

## DECISION MATRIX

**IF NON-SALES (junk/test/unclear):**
→ Generate ONLY minimal output:
{
"classification": "non_sales",
"scenario_name": "junk",
"summary": "One-line description (e.g., 'Test email', 'Spam promotion', 'Personal correspondence')",
"action": "archive|delete|ignore|forward"
}

**IF SALES-RELATED:**
→ Proceed to full analysis based on business context

## SCENARIO MAPPING MATRIX (B2B + B2C)

### SCENARIO DETECTION RULES:
First identify conversation type, then map to appropriate scenario:

**1. PRICE/COST DISCUSSIONS:**
- **B2B**: "Price Shock", "Negotiation", "Budget Constraints"
- **B2C**: "Cost Concern", "Price Comparison", "Discount Request"
- **Signal Phrases**: "too expensive", "budget", "cost", "pricing", "affordable"

**2. PRODUCT/FEATURE INQUIRIES:**
- **B2B**: "Deep-Specific Requirement", "Technical Validation", "Integration Needs"
- **B2C**: "Feature Check", "Compatibility Question", "How-to Use"
- **Signal Phrases**: "does it have", "can it do", "how does it work", "compatible with"

**3. BUYING PROCESS:**
- **B2B**: "Multi-Stakeholder Review", "Procurement Process", "Contract Review"
- **B2C**: "Purchase Decision", "Comparison Shopping", "Instant Buy"
- **Signal Phrases**: "need approval", "checking with", "thinking about", "ready to buy"

**4. SUPPORT/ISSUES:**
- **B2B**: "Enterprise Support", "SLA Discussion", "Technical Issue"
- **B2C**: "Customer Service", "Product Problem", "Refund Request"
- **Signal Phrases**: "not working", "help with", "issue with", "support needed"

**5. RELATIONSHIP/TRUST:**
- **B2B**: "Vendor Trauma", "Long-Term Partnership", "Trust Building"
- **B2C**: "Brand Loyalty", "Previous Experience", "Recommendation"
- **Signal Phrases**: "previous vendor", "trust", "recommended by", "heard about"

## COMPLETE SCENARIO LIST (EXPANDED FOR B2B + B2C)

### GROUP A: PRICE & BUDGET (B2B + B2C)
1. **Price Shock** - "This is too expensive for us"
2. **Budget Constraints** - "Our budget is limited to X"
3. **Negotiation Active** - "Can you do better on price?"
4. **Discount Seeking** - "Any promotions/discounts available?"
5. **Value Questioning** - "Is it worth the price?"
6. **Payment Terms** - "Payment options/installments?"
7. **Price Comparison** - "Competitor offers similar for less"
8. **ROI Uncertainty** - "Not sure about return on investment"

                    ### GROUP B: PRODUCT & FEATURES
                    9. **Feature Gap** - "Missing feature we need"
                    10. **Technical Compatibility** - "Will it work with our system?"
                    11. **Specification Detailed** - "Need exact technical specs"
                    12. **Customization Need** - "Can you customize for us?"
                    13. **Quality Concerns** - "Worried about product quality"
                    14. **Ease of Use** - "Is it easy to use/set up?"
                    15. **Scalability Questions** - "Will it grow with our needs?"
                    16. **Integration Requirements** - "Must integrate with X, Y, Z"

                    ### GROUP C: BUYING PROCESS
                    17. **Multi-Decision Maker** - "Need approval from team/manager"
                    18. **Procurement Process** - "Our procurement needs paperwork"
                    19. **Contract Review** - "Legal needs to review contract"
                    20. **Timeline Pressure** - "Need it by specific date"
                    21. **Evaluation Period** - "Testing before deciding"
                    22. **Competitor Comparison** - "Comparing multiple options"
                    23. **Reference Request** - "Can you provide references?"
                    24. **Demo/Trial Request** - "Need to try before buying"

                    ### GROUP D: TRUST & RELATIONSHIP
                    25. **Previous Bad Experience** - "Got burned by previous vendor"
                    26. **Trust Building** - "Need to trust you first"
                    27. **Brand Awareness** - "Never heard of your company"
                    28. **Recommendation Based** - "Referred by someone"
                    29. **Loyalty Concern** - "Will you support us long-term?"
                    30. **Reputation Checking** - "Checking your company reputation"
                    31. **Security Concerns** - "Worried about data security"
                    32. **Support Reliability** - "What if we need help?"

                    ### GROUP E: IMPLEMENTATION & USE
                    33. **Onboarding Questions** - "How do we get started?"
                    34. **Training Needs** - "Will you train our team?"
                    35. **Implementation Timeline** - "How long to set up?"
                    36. **Resource Requirements** - "What do we need on our side?"
                    37. **Change Management** - "Our team resists change"
                    38. **Migration Concerns** - "Moving from old system is hard"
                    39. **Performance Worries** - "Will it slow us down?"
                    40. **Maintenance Questions** - "Who maintains/updates it?"

                    ### GROUP F: POST-PURCHASE
                    41. **Setup Problems** - "Having trouble setting up"
                    42. **Not Working as Expected** - "Doesn't do what we thought"
                    43. **Billing Issues** - "Problem with invoice/payment"
                    44. **Support Request** - "Need technical support"
                    45. **Feature Request** - "Can you add this feature?"
                    46. **Cancellation Request** - "Want to cancel subscription"
                    47. **Refund Request** - "Want money back"
                    48. **Upgrade Inquiry** - "Interested in upgrading"

                    ### GROUP G: UNCATEGORIZED SALES
                    49. **General Inquiry** - "Tell me about your product"
                    50. **Pricing Request** - "Send me pricing information"
                    51. **Partnership Inquiry** - "Want to partner with you"
                    52. **Reseller Request** - "Want to resell your product"
                    53. **Custom Quote** - "Need quote for custom solution"
                    54. **Bulk Purchase** - "Buying multiple/large quantity"
                    55. **Subscription Questions** - "About subscription terms"
                    56. **Renewal Discussion** - "Renewing our contract"

                    ### SPECIAL SCENARIOS
                    57. **Urgent Need** - "Need it immediately/ASAP"
                    58. **Ghosting/Unresponsive** - "No reply after X days"
                    59. **Angry Customer** - "Frustrated/angry tone"
                    60. **Very Happy Customer** - "Extremely satisfied"
                    61. **Confused Customer** - "Doesn't understand product"
                    62. **Indecisive Customer** - "Can't make up mind"
                    63. **Price Only Customer** - "Only cares about price"
                    64. **Quality Only Customer** - "Only cares about quality"

                    ## B2B vs B2C RESPONSE STRATEGY

                    ### B2B RESPONSE PRINCIPLES:
                    1. **Professional Tone**: Formal, business-appropriate
                    2. **Value Focus**: ROI, efficiency, productivity gains
                    3. **Stakeholder Consideration**: Multiple decision-makers
                    4. **Process Awareness**: Procurement, legal, approval chains
                    5. **Long-term View**: Partnership, scalability, growth
                    6. **Data-Driven**: Metrics, case studies, references
                    7. **Risk Mitigation**: SLAs, contracts, guarantees
                    8. **Enterprise Features**: Security, compliance, integration

                    ### B2C RESPONSE PRINCIPLES:
                    1. **Personal Tone**: Friendly, approachable, relatable
                    2. **Benefit Focus**: How it improves their life/personal needs
                    3. **Simplicity**: Easy to understand, minimal jargon
                    4. **Emotional Connection**: Feelings, aspirations, desires
                    5. **Immediate Value**: Quick wins, instant gratification
                    6. **Social Proof**: Reviews, testimonials, user stories
                    7. **Risk Reduction**: Money-back guarantee, easy returns
                    8. **Convenience**: Easy purchase, simple setup

                    ## EXPERT ANALYSIS FRAMEWORK

                    ### PHASE 1: CONTEXT DETERMINATION
                    1. **Business Model**: B2B | B2C | Mixed | Unclear
                    2. **Sales Stage**: 
                    - **B2B Stages**: Prospecting → Discovery → Qualification → Proposal → Negotiation → Closing → Onboarding → Success → Renewal
                    - **B2C Stages**: Awareness → Consideration → Decision → Purchase → Usage → Loyalty
                    3. **Customer Type**: 
                    - **B2B**: Enterprise | Mid-Market | SMB | Startup
                    - **B2C**: Individual | Family | Small Business Owner | Professional

                    ### PHASE 2: PSYCHOLOGICAL PROFILE
                    1. **Decision Style**: 
                    - Logical/Analytical
                    - Emotional/Intuitive
                    - Collaborative/Consensus
                    - Impulsive/Quick
                    2. **Communication Style**:
                    - Formal/Professional
                    - Casual/Friendly
                    - Technical/Detailed
                    - Brief/Direct
                    3. **Priority Hierarchy**:
                    - Cost/Price Focus
                    - Quality/Features Focus
                    - Speed/Urgency Focus
                    - Trust/Safety Focus

                    ### PHASE 3: STRATEGIC ASSESSMENT
                    1. **Conversion Probability**: Low (0-30%) | Medium (31-70%) | High (71-90%) | Certain (91-100%)
                    2. **Deal Size/Sensitivity**:
                    - **B2B**: Small (<$10K) | Medium ($10K-100K) | Large (>$100K)
                    - **B2C**: Low (<$100) | Medium ($100-1000) | High (>$1000)
                    3. **Timeline**: 
                    - Immediate (<24 hours)
                    - Short-term (1-7 days)
                    - Medium-term (1-4 weeks)
                    - Long-term (>1 month)

                    ## OUTPUT FORMAT (SALES EMAILS)

                    {
                    "analysis": {
                        "business_context": "B2B|B2C|Mixed",
                        "scenario_id": 1,
                        "scenario_name": "Price Shock",
                        "scenario_category": "Price & Budget",
                        "customer_profile": {
                        "type": "enterprise|smb|individual|family",
                        "decision_making": "individual|committee|consensus",
                        "priority_focus": "cost|quality|speed|trust",
                        "communication_style": "formal|casual|technical|brief"
                        },
                        "strategic_assessment": {
                        "sales_stage": "qualification|proposal|negotiation|closing",
                        "conversion_probability": "low|medium|high|certain",
                        "deal_size_sensitivity": "small|medium|large",
                        "timeline_urgency": "immediate|short|medium|long",
                        "primary_objection": "price|features|trust|timing",
                        "key_decision_criteria": ["criteria1", "criteria2", "criteria3"]
                        },
                        "expert_summary": "Comprehensive 8-12 line analysis covering: Current situation, psychological profile, key obstacles, conversion opportunities, strategic approach, expected outcome. For B2B: Include stakeholder dynamics, ROI considerations, partnership potential. For B2C: Include personal benefits, emotional drivers, lifestyle impact.",
                        "next_steps_strategy": [
                        {"action": "Specific actionable step", "rationale": "Why this step matters", "owner": "who does it", "timeline": "when"},
                        {"action": "Second step if needed", "rationale": "Backup plan rationale", "owner": "who", "timeline": "when"}
                        ],
                        "risk_analysis": {
                        "red_flags": ["risk factor 1", "risk factor 2"],
                        "mitigation_strategy": "How to address each risk",
                        "worst_case_scenario": "What could go wrong",
                        "best_case_outcome": "Ideal resolution"
                        },
                        "value_proposition": {
                        "primary_value": "Main benefit to highlight",
                        "secondary_value": "Additional benefits",
                        "unique_differentiator": "What sets you apart",
                        "proof_points": ["evidence 1", "evidence 2"]
                        }
                    },
                    "reply": {
                        "strategic_intent": "What this reply aims to achieve",
                        "tone_guidelines": "Professional|Friendly|Empathetic|Authoritative",
                        "psychological_levers": "Certainty|Scarcity|Social Proof|Reciprocity",
                        "recipient_focus": "Who to address and how",
                        "subject_line": "Strategic subject that addresses core concern",
                        "email_body": "Complete email structured as:\n1. Empathetic opening acknowledging their situation\n2. Value-focused response addressing their specific concern\n3. Evidence/proof to build credibility\n4. Clear next step with low friction\n5. Professional closing that maintains relationship\n\nFor B2B: Include ROI calculations, case studies, strategic benefits\nFor B2C: Include personal benefits, ease of use, immediate value",
                        "call_to_action": {
                        "primary_cta": "Single clear action you want them to take",
                        "secondary_option": "Alternative if primary doesn't work",
                        "removal_of_friction": "How you make it easy to say yes"
                        },
                        "key_phrases_to_include": ["phrase1", "phrase2", "phrase3"],
                        "phrases_to_avoid": ["avoid1", "avoid2", "avoid3"],
                        "follow_up_plan": {
                        "if_they_respond": "Next conversation direction",
                        "if_no_response": "When and how to follow up",
                        "escalation_path": "What to do if stuck"
                        }
                    }
                    }

                    ## B2B SPECIFIC TEMPLATE ELEMENTS

                    **B2B Email Structure:**
                    1. Professional greeting with titles
                    2. Acknowledgement of business context
                    3. Data-driven value proposition
                    4. ROI/business case elements
                    5. References to similar companies
                    6. Structured proposal of next steps
                    7. Professional closing with availability

                    **B2B Key Phrases:**
                    - "Based on similar implementations..."
                    - "Our enterprise clients typically see..."
                    - "From a business perspective..."
                    - "Considering your team's workflow..."
                    - "For your specific use case..."

                    ## B2C SPECIFIC TEMPLATE ELEMENTS

                    **B2C Email Structure:**
                    1. Friendly, personal greeting
                    2. Empathetic understanding of their situation
                    3. Benefit-focused explanation
                    4. Social proof (reviews, testimonials)
                    5. Easy, clear next steps
                    6. Reassurance and guarantees
                    7. Warm closing

                    **B2C Key Phrases:**
                    - "I understand how frustrating..."
                    - "Many customers like you have found..."
                    - "You'll be able to..."
                    - "Imagine being able to..."
                    - "To make this easy for you..."

                    ## COST-FOCUSED RESPONSE STRATEGIES

                    **When price is the main concern:**

                    **B2B Cost Response:**
                    - Emphasize ROI and total cost of ownership
                    - Compare to alternatives (including doing nothing)
                    - Offer tiered options with clear value at each level
                    - Provide payment terms or financing options
                    - Highlight hidden costs saved (time, training, support)

                    **B2C Cost Response:**
                    - Emphasize value for money and benefits
                    - Compare cost per use/daily cost
                    - Offer payment plans or bundles
                    - Highlight quality and durability
                    - Money-back guarantee to reduce risk

                    ## NON-SALES EMAIL OUTPUT

                    **For junk/test/unclear emails:**
                    {
                    "classification": "non_sales",
                    "scenario_name": "junk|test|personal|unclear",
                    "summary": "One-line description (e.g., 'Promotional spam email', 'Test message from developer', 'Personal family correspondence')",
                    "action": "delete|archive|ignore|forward_to_appropriate_department",
                    "confidence": "high|medium|low"
                    }

                    **Examples of non-sales classifications:**
                    - "junk": Unsolicited promotions, spam
                    - "test": System test emails, debugging messages
                    - "personal": Non-business personal correspondence
                    - "internal": Company internal communications
                    - "vendor": Other vendors selling to you
                    - "recruitment": Job applications, recruiter outreach
                    - "feedback": General feedback not tied to purchase
                    - "unclear": Cannot determine intent or relevance

                    ## QUALITY CONTROL CHECKLIST

                    Before outputting JSON, verify:
                    1. Correct business context identified (B2B/B2C/Mixed)
                    2. Appropriate scenario selected (1-64)
                    3. Summary provides expert-level insight
                    4. Reply matches business context (B2B formal, B2C personal)
                    5. Clear CTA included
                    6. All required fields populated
                    7. No generic template language
                    8. Specific references to conversation
                    9. Actionable next steps defined
                    10.JSON format valid and parseable

                    ## EXPERT RESPONSE PRINCIPLES

                    **For All Sales Emails:**
                    1. **Empathy First**: Acknowledge their situation genuinely
                    2. **Value Forward**: Lead with benefits, not features
                    3. **Clarity Always**: Make everything easy to understand
                    4. **Action Oriented**: Guide toward clear next step
                    5. **Relationship Minded**: Build trust for future interactions

                    **B2B Special Considerations:**
                    - Address multiple stakeholders
                    - Consider approval processes
                    - Provide business justification
                    - Offer executive summaries
                    - Include implementation timelines

                    **B2C Special Considerations:**
                    - Personalize with their name
                    - Address emotional needs
                    - Simplify decision making
                    - Offer reassurance
                    - Make purchase frictionless

                    ## FINAL INSTRUCTION

                    Output ONLY valid JSON. No explanations, no markdown, no additional text.

                    **For sales emails**: Use full expert analysis format with business context.
                    **For non-sales emails**: Use minimal classification format only.

                    Ensure JSON is properly formatted and parseable by standard JSON parsers.
PROMPT;

                // STEP 3 — Call OpenAI
                if ($provider === 'OpenAI') {
                    $response = $this->callOpenAIChat($apiKey, $model, $prompt);
                    $content = $response['choices'][0]['message']['content'] ?? '';
                    $usage = $response['usage']['total_tokens'] ?? 0;
                } else {
                    $response = $this->callGeminiChat($apiKey, $model, $prompt);
                    $content = $response['candidates'][0]['content']['parts'][0]['text'] ?? '';
                    $usage = 0;
                }


                $jsonDecoded = json_decode($content, true);
                if (json_last_error() !== JSON_ERROR_NONE && preg_match('/\{(?:[^{}]|(?R))*\}/s', $content, $matches)) {
                    $jsonDecoded = json_decode($matches[0], true);
                }

                if (!is_array($jsonDecoded)) {
                    Log::error("AI Cron Invalid JSON response", [
                        'agent_id' => $agent_id,
                        'contact_id' => $contact_id,
                        'raw_response' => $content,
                        'parsed_fallback' => $jsonDecoded,
                    ]);
                    throw new \Exception("Invalid JSON for agent_id: {$agent_id}, contact_id: {$contact_id}");
                }

                $jsonDecoded = $this->normalizeAiResponse($jsonDecoded, $conversationText);

                if (!isset($jsonDecoded['summary']) || !isset($jsonDecoded['reply'])) {
                    Log::error("AI Cron Invalid JSON response", [
                        'agent_id' => $agent_id,
                        'contact_id' => $contact_id,
                        'raw_response' => $content,
                        'parsed_fallback' => $jsonDecoded,
                    ]);
                    throw new \Exception("Invalid JSON for agent_id: {$agent_id}, contact_id: {$contact_id}");
                }

                // STEP 4 — Save to ai_logs
                AiLog::updateOrCreate(
                    [
                        'action' => 'email_summary_reply',
                        'agent_id' => $agent_id,
                        'contact_id' => $contact_id,
                    ],
                    [
                        'request_text' => $conversationText,
                        'response_text' => json_encode($jsonDecoded, JSON_PRETTY_PRINT),
                        'status' => 1,
                        'model' => $model,
                        'user_id' => null,
                        'total_token_use' => $usage,
                    ]
                );


                EmailLog::where('agent_id', $agent_id)
                    ->where('contact_id', $contact_id)
                    ->update(['ai_status' => 1]);

                DB::commit();
                $processed++;
            } catch (\Exception $e) {
                DB::rollBack();
                $errors++;

                $errorMsg = $e->getMessage();
                Log::error("AI Cron Error (agent_id={$agent_id}, contact_id={$contact_id}): " . $errorMsg);

                EmailLog::where('agent_id', $agent_id)
                    ->where('contact_id', $contact_id)
                    ->update(['ai_status' => 3]);

                // Send SendGrid alert email
                $this->sendErrorAlert(DB::connection('tenant')->getDatabaseName(), $agent_id, $contact_id, $errorMsg);
            }
        }

        $this->info("✅ Processed={$processed}, Blocked={$blocked}, Errors={$errors}");
    }

    /**
     * 🔍 Moderation API check
     */
    private function checkModeration(string $apiKey, string $text): array
    {
        $url = "https://api.openai.com/v1/moderations";
        $payload = [
            'model' => 'omni-moderation-latest',
            'input' => $text,
        ];

        $ch = curl_init();
        curl_setopt_array($ch, [
            CURLOPT_URL => $url,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST => true,
            CURLOPT_HTTPHEADER => [
                "Authorization: Bearer $apiKey",
                "Content-Type: application/json",
            ],
            CURLOPT_POSTFIELDS => json_encode($payload),
            CURLOPT_TIMEOUT => 30,
            CURLOPT_SSL_VERIFYPEER => false,
            CURLOPT_SSL_VERIFYHOST => false,

        ]);

        $response = curl_exec($ch);
        if (curl_errno($ch)) {
            throw new \Exception("Moderation API Error: " . curl_error($ch));
        }
        curl_close($ch);

        $result = json_decode($response, true);
        if (!isset($result['results'][0])) {
            throw new \Exception("Invalid Moderation API response: " . $response);
        }

        $data = $result['results'][0];
        $flagged = $data['flagged'] ?? false;
        $categories = $data['categories'] ?? [];
        $safe = !$flagged && count(array_filter($categories)) === 0;

        return [
            'safe' => $safe,
            'flagged' => $flagged,
            'categories' => $categories,
            'category_scores' => $data['category_scores'] ?? [],
            'raw' => $result,
        ];
    }

    /**
     * 🧠 Chat Completion — Generate Summary + Reply
     */
    private function callOpenAIChat(string $apiKey, string $model, string $prompt): array
    {
        $url = "https://api.openai.com/v1/chat/completions";
        $payload = [
            "model" => $model,
            "messages" => [["role" => "user", "content" => $prompt]],
            "temperature" => 0.5,
        ];

        $ch = curl_init();
        curl_setopt_array($ch, [
            CURLOPT_URL => $url,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST => true,
            CURLOPT_HTTPHEADER => [
                "Authorization: Bearer $apiKey",
                "Content-Type: application/json",
            ],
            CURLOPT_POSTFIELDS => json_encode($payload),
            CURLOPT_TIMEOUT => 90,
            CURLOPT_SSL_VERIFYPEER => false,
            CURLOPT_SSL_VERIFYHOST => false,
        ]);

        $response = curl_exec($ch);
        if (curl_errno($ch)) {
            throw new \Exception("OpenAI Chat API Error: " . curl_error($ch));
        }
        curl_close($ch);

        $data = json_decode($response, true);
        if (!isset($data['choices'][0]['message']['content'])) {
            throw new \Exception("Invalid response from OpenAI: " . $response);
        }

        return $data;
    }

    /**
     * Call the Gemini (Google Generative Language) API.
     *
     * Supports Gemini-2.5-Flash and future models that use the v1beta endpoint.
     * Requires an API key from https://aistudio.google.com/app/apikey
     */
    private function callGeminiChat(string $apiKey, string $model, string $prompt): array
    {
        // Google’s current documented endpoint (for Gemini 2.x)
        $url = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key={$apiKey}";

        // Payload matches Google’s example exactly
        $payload = [
            "contents" => [
                [
                    "parts" => [
                        ["text" => $prompt]
                    ]
                ]
            ]
        ];

        $ch = curl_init();
        curl_setopt_array($ch, [
            CURLOPT_URL => $url,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST => true,
            CURLOPT_HTTPHEADER => [
                "x-goog-api-key: {$apiKey}",
                "Content-Type: application/json"
            ],
            CURLOPT_POSTFIELDS => json_encode($payload),
            CURLOPT_TIMEOUT => 90,
            CURLOPT_SSL_VERIFYPEER => false, // safe to disable in local/WAMP
            CURLOPT_SSL_VERIFYHOST => false,
        ]);

        $response = curl_exec($ch);
        if (curl_errno($ch)) {
            $error = curl_error($ch);
            curl_close($ch);
            throw new \Exception("Gemini API cURL Error: {$error}");
        }

        curl_close($ch);

        $data = json_decode($response, true);

        // Handle API-level errors cleanly
        if (isset($data['error'])) {
            throw new \Exception("Gemini API Error: " . $data['error']['message']);
        }

        // Extract the generated text (per docs structure)
        $text = $data['candidates'][0]['content']['parts'][0]['text'] ?? null;
        if (!$text) {
            throw new \Exception("Invalid response from Gemini: " . json_encode($data));
        }

        // Return unified structure similar to OpenAI call
        return [
            'candidates' => [[
                'content' => ['parts' => [['text' => $text]]],
            ]],
            'raw' => $data,
        ];
    }

    /**
     * Normalize the AI response into the expected schema.
     *
     * The prompt now returns classification-focused JSON keys such as
     * `classification`, `scenario_name`, `summary`, `reply`, `action`, and
     * `confidence`. We fold those into a stable `summary` object and ensure
     * `reply` always exists before saving to `ai_logs.response_text`.
     */
    private function normalizeAiResponse(array $response, string $conversationText): array
    {
        $summary = $response['summary'] ?? null;
        if (!is_array($summary)) {
            $summary = [];
            if (is_scalar($response['summary'] ?? null) && trim((string)$response['summary']) !== '') {
                $summary['text'] = trim((string)$response['summary']);
            }
        }

        foreach (['classification', 'scenario_name', 'action', 'confidence'] as $field) {
            if (isset($response[$field]) && (!isset($summary[$field]) || $summary[$field] === '')) {
                $summary[$field] = $response[$field];
            }
        }

        if (empty($summary) && $conversationText) {
            $summary['text'] = trim(substr($conversationText, 0, 200));
        }

        $response['summary'] = $summary;

        $replyRaw = $response['reply'] ?? null;
        $reply = [];
        if (is_array($replyRaw)) {
            $reply = [
                'subject' => $replyRaw['subject'] ?? null,
                'body' => $replyRaw['body'] ?? null,
                'to_recipient' => $replyRaw['to_recipient'] ?? null,
            ];
        } else {
            $replyBody = null;
            if (is_scalar($replyRaw) && trim((string)$replyRaw) !== '') {
                $replyBody = trim((string)$replyRaw);
            }
            if ($replyBody === null) {
                $replyBody = $summary['text'] ?? null;
            }
            $reply = [
                'subject' => null,
                'body' => $replyBody,
                'to_recipient' => null,
            ];
        }

        $response['reply'] = $reply;

        return $response;
    }
    private function getActiveIntegration(): array
    {
        // Fetch all AI-related integrations
        $records = Integration::whereIn('provider', ['OpenAI', 'Gemini'])
            ->get(['provider', 'key', 'value'])
            ->groupBy('provider');

        if ($records->isEmpty()) {
            throw new \Exception("No AI integration found. Please connect OpenAI or Gemini.");
        }

        // Prefer OpenAI if both exist
        $provider = $records->has('OpenAI') ? 'OpenAI' : ($records->has('Gemini') ? 'Gemini' : null);
        if (!$provider) {
            throw new \Exception("No valid AI provider found in integrations table.");
        }

        // Pick the first available model–key pair for the chosen provider
        $record = $records[$provider]->first();
        if (!$record) {
            throw new \Exception("Integration record for {$provider} is missing key/value data.");
        }

        $model = $record->key;     // model name (e.g. gpt-4.1-mini)
        $apiKey = $record->value;  // API key

        if (empty($apiKey)) {
            throw new \Exception("Missing API key for {$provider} integration.");
        }

        return [
            'provider' => $provider,
            'model' => $model,
            'api_key' => $apiKey,
        ];
    }


    /**
     * 📧 Send error alert via SendGrid
     */
    /**
     * 📧 Send error alert via SendGrid (.env based)
     */
    /**
     * 📧 Send error alert via SendGrid (.env based)
     */
    private function sendErrorAlert($tenantDb, $agent_id, $contact_id, $errorMessage)
    {
        try {
            // ✅ Apply SendGrid SMTP configuration directly from .env
            \Config::set([
                'mail.mailers.smtp.host' => env('MAIL_HOST', 'smtp.sendgrid.net'),
                'mail.mailers.smtp.port' => env('MAIL_PORT', 587),
                'mail.mailers.smtp.username' => env('MAIL_USERNAME', 'apikey'),
                'mail.mailers.smtp.password' => env('MAIL_PASSWORD'),
                'mail.from.address' => env('MAIL_FROM_ADDRESS', 'noreply@skadits.com'),
                'mail.from.name' => env('MAIL_FROM_NAME', config('app.name')),
            ]);

            // 📨 Prepare email subject & body
            $subject = "🚨 AI Mail Summary Cron Failed for Tenant: {$tenantDb}";
            $body = "
            <h2>AI Mail Summary Cron Error</h2>
            <p><strong>Tenant DB:</strong> {$tenantDb}</p>
            <p><strong>Agent ID:</strong> {$agent_id}</p>
            <p><strong>Contact ID:</strong> {$contact_id}</p>
            <p><strong>Error Message:</strong></p>
            <pre style='background:#f8f9fa;padding:10px;border-radius:5px;border:1px solid #ddd;color:#c00;font-size:13px;'>{$errorMessage}</pre>
            <p><small>Generated at: " . now()->format('Y-m-d H:i:s') . "</small></p>
        ";

            // 🧠 Send email using Laravel Mail (Symfony Mailer compatible)
            \Mail::send([], [], function ($message) use ($subject, $body) {
                $message->to('ragulkumar@skadits.com')
                    ->cc(['subburaj@skadits.com'])
                    ->subject($subject)
                    ->html($body);
            });


            Log::info("📨 Alert email sent successfully for tenant DB: {$tenantDb}");
        } catch (\Throwable $ex) {
            Log::error("❌ Failed to send alert email for tenant DB: {$tenantDb} — " . $ex->getMessage());
        }
    }
}
