import React, { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EmailCard from "./EmailNotificationCard";
import ComposeEmail from "./ComposeEmail";

type Email = {
  id: number;
  sender: string;
  senderEmail: string;
  recipientName: string;
  subject: string;
  body: string;
  time: string;
  attachments?: { name: string; size: string }[];
  senderAvatar: string;
  starred?: boolean;
  is_read: boolean;
};

interface Props {
  emails: Email[];
  selectedEmail: Email | null;
  setSelectedEmail: (email: Email | null) => void;
  setShowCompose: (show: boolean) => void; // 👈 add this
}
export default function EmailStatustab({
  emails,
  selectedEmail,
  setSelectedEmail,
  setShowCompose, // 👈 add this
}: Props) {
  const unreadEmails = emails.filter((email) => !email.is_read);

  return (
    <div className="relative w-full">
      {/* 📌 Tabs Layout */}
      <Tabs
        defaultValue="all"
        className="w-full"
        onValueChange={() => setSelectedEmail(null)} // clear selected email when switching tabs
      >
        <TabsList className="border-b border-gray-200 bg-[#F9F9FF] grid grid-cols-3 w-full">
          <TabsTrigger
            value="all"
            className="w-full text-center px-4 py-2 font-medium text-gray-700 bg-white border-0 rounded-none
              data-[state=active]:text-blue-600 
              data-[state=active]:border-b-[3px] 
              data-[state=active]:border-blue-600 
              data-[state=active]:bg-[#F9F9FF]"
          >
            All
          </TabsTrigger>

          <TabsTrigger
            value="unread"
            className="w-full text-center px-4 py-2 font-medium text-gray-700 bg-white border-0 rounded-none
              data-[state=active]:text-blue-600 
              data-[state=active]:border-b-[3px] 
              data-[state=active]:border-blue-600 
              data-[state=active]:bg-[#F9F9FF]"
          >
            Unread
          </TabsTrigger>

          {/* 📝 Compose button (not a tab anymore) */}
          <button
            type="button"
            onClick={() => setShowCompose(true)}
            className="w-full mt-0 bg-[var(--crm-btn-color)] text-white py-2 rounded-none hover:bg-[var(--crm-btnHover-color)] flex items-center justify-center font-medium"
          >
            <img
              alt="AddIcon"
              src="/images/Employee/AddIcon.svg"
              className="w-5 h-5 mr-2"
            />
            Compose
          </button>
        </TabsList>

        {/* All Emails */}
        <TabsContent value="all">
          <div
            className="overflow-y-auto"
            style={{ maxHeight: "calc(100vh - 280px)" }}
          >
            {emails.map((email) => (
              <EmailCard
                key={email.id}
                email={email}
                selectedEmail={selectedEmail}
                setSelectedEmail={setSelectedEmail}
              />
            ))}
          </div>
        </TabsContent>

        {/* Unread Emails */}
        <TabsContent value="unread">
          <div
            className="overflow-y-auto"
            style={{ maxHeight: "calc(100vh - 280px)" }}
          >
            {unreadEmails.length > 0 ? (
              unreadEmails.map((email) => (
                <EmailCard
                  key={email.id}
                  email={email}
                  selectedEmail={selectedEmail}
                  setSelectedEmail={setSelectedEmail}
                />
              ))
            ) : (
              <div className="text-gray-400 text-center py-6">
                No unread emails.
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
