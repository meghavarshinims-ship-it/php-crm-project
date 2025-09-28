import React from "react";

const PrivacyPolicy: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto p-6 bg-white shadow-md rounded-lg my-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Privacy Policy</h1>

      <section className="mb-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-2">1. Information We Collect</h2>
        <ul className="list-disc list-inside text-gray-700 space-y-1">
          <li><strong>Personal Information:</strong> such as your name, email address, phone number, company details, or payment information when you register, subscribe, or contact us.</li>
          <li><strong>Non-Personal Information:</strong> such as your IP address, browser type, operating system, and browsing behavior on our Site.</li>
          <li><strong>Cookies and Tracking Technologies:</strong> to improve user experience, analyze traffic, and deliver personalized content.</li>
        </ul>
      </section>

      <section className="mb-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-2">2. How We Use Your Information</h2>
        <ul className="list-disc list-inside text-gray-700 space-y-1">
          <li>Provide, operate, and improve our services.</li>
          <li>Personalize user experience and respond to support requests.</li>
          <li>Process payments and manage subscriptions (if applicable).</li>
          <li>Send updates, marketing, and promotional communications (you may opt out anytime).</li>
          <li>Comply with legal obligations and prevent fraudulent activities.</li>
        </ul>
      </section>

      <section className="mb-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-2">3. Sharing of Information</h2>
        <p className="text-gray-700 mb-2">We do not sell your personal information. However, we may share information with:</p>
        <ul className="list-disc list-inside text-gray-700 space-y-1">
          <li><strong>Service Providers:</strong> trusted vendors (e.g., hosting, payment processors, analytics) who help us run our services.</li>
          <li><strong>Legal Compliance:</strong> if required by law, regulation, or government request.</li>
          <li><strong>Business Transfers:</strong> in the event of a merger, acquisition, or sale of assets.</li>
        </ul>
      </section>

      <section className="mb-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-2">4. Data Retention</h2>
        <p className="text-gray-700">
          We retain your information only for as long as necessary to fulfill the purposes outlined in this policy, unless a longer retention period is required by law.
        </p>
      </section>

      <section className="mb-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-2">5. Data Security</h2>
        <p className="text-gray-700">
          We use reasonable technical, administrative, and physical safeguards to protect your information. However, no method of transmission over the internet is 100% secure, and we cannot guarantee absolute security.
        </p>
      </section>

      <section className="mb-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-2">6. Your Privacy Rights</h2>
        <ul className="list-disc list-inside text-gray-700 space-y-1">
          <li>Accessing or requesting a copy of your personal data.</li>
          <li>Requesting corrections, updates, or deletion of your data.</li>
          <li>Opting out of marketing communications.</li>
          <li>Withdrawing consent for processing (if previously given).</li>
        </ul>
        <p className="text-gray-700 mt-2">
          To exercise these rights, please contact us at <a href="mailto:info@skadits.com" className="text-blue-600 underline">info@skadits.com</a>.
        </p>
      </section>

      <section className="mb-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-2">7. Third-Party Links</h2>
        <p className="text-gray-700">
          Our Site may contain links to third-party websites. We are not responsible for the privacy practices of these external sites.
        </p>
      </section>

      <section className="mb-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-2">8. WhatsApp Business API Data</h2>
        <ul className="list-disc list-inside text-gray-700 space-y-1">
          <li><strong>Message Data:</strong> When you send or receive messages via WhatsApp through our platform, message content and recipient phone numbers are processed only for the purpose of delivering those messages.</li>
          <li><strong>Storage:</strong> We do not permanently store WhatsApp message content on our servers, except as required for delivery, troubleshooting, or when explicitly configured by you (e.g., conversation logs in your CRM).</li>
          <li><strong>Use of Data:</strong> We do not use your WhatsApp message data for advertising or analytics purposes. It is only used to provide the messaging service.</li>
          <li><strong>Third-Party Providers:</strong> WhatsApp message delivery relies on Meta Platforms, Inc. infrastructure. Their handling of data is governed by WhatsApp’s Privacy Policy.</li>
          <li><strong>User Consent:</strong> By using our WhatsApp messaging services, you confirm that you have obtained the necessary consent from your customers to send them WhatsApp communications.</li>
        </ul>
      </section>
    </div>
  );
};

export default PrivacyPolicy;
