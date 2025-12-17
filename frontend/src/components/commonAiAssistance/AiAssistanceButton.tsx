import React, { useState, useRef, useEffect } from "react";
import AiAssistancePopup from "./AiAssistancePopup";
import { fixGrammar } from "@/api/apiAssistance";
import { Button } from "../ui/button";
import { useConnectionStatusStore } from "@/stores/connectionStatus";
import { toast } from "sonner";

interface AiAssistanceButtonProps {
  label?: string;
  className?: string;
  body?: any;
  setBodyText: (val: string) => void;
  textRef: any; // ref to textarea/input or contentEditable div
  mode?: string
}

const AiAssistanceButton: React.FC<AiAssistanceButtonProps> = ({
  body = "",
  label = "AI Assistance",
  className = "",
  setBodyText,
  textRef,
  mode
}) => {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const openAIConnectionStatus = useConnectionStatusStore((state) => state.openAIConnectionStatus)
  const geminiConnectionStatus = useConnectionStatusStore((state) => state.geminiConnectionStatus)


  // 👉 store selection range
  const savedRange = useRef<Range | null>(null);

  const getSelectedText = () => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return "";

    const range = selection.getRangeAt(0);
    if (
      textRef.current &&
      textRef.current.contains(range.commonAncestorContainer)
    ) {
      savedRange.current = range.cloneRange(); // save selection
      return selection.toString();
    }
    return "";
  };

  const handleButtonClick = () => {
    const selected = getSelectedText();
    setText(selected || body); // if no selection → use full body
    setOpen(open => !open);
  };

  // ✅ Handles AI refinement — both "action" and "tone"
  const handleRefine = async (type: string, label: string) => {
    setLoading(true);
    let provider = "";
    if (openAIConnectionStatus) {
      provider = "OpenAI";
    } else if (geminiConnectionStatus) {
      provider = "Gemini";
    } else {
      return toast.error("No AI connection found", { duration: 3000 });
    }
    const payload: any = {
      provider: provider,
      text: text,
    };

    // ✅ Handle tone and action cleanly
    if (type === "Tone") {
      payload.action = "tone";      // Add this key
      payload.tone = label.toLowerCase(); // ensure lowercase
    } else {
      payload.action = label.toLowerCase(); // e.g. "improve" , "lengthen", "shorten" , "tone"
    }

    try {
      const res = await fixGrammar(payload);
      if (res?.result) {
        setText(res.result);
      }
    } catch (err) {
      console.log("err==>", err);
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    setText(body);
  }, [body]);

  return (
    <div className="relative inline-block">
      {/* Button */}
      <Button
        ref={buttonRef}
        onClick={(e) => {
          e.stopPropagation();
          handleButtonClick();
        }}
        className={`flex items-center gap-2 rounded-md border border-gray-200 bg-white px-2 py-2 shadow-sm hover:shadow-md hover:bg-accent transition ${className}`}
      >
        <svg width="19" height="18" viewBox="0 0 19 18" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M7.6897 6.44029L7.14623 4.89396C7.1356 4.86312 7.1159 4.83641 7.08984 4.81752C7.06378 4.79863 7.03264 4.78848 7.00072 4.78848C6.9688 4.78848 6.93766 4.79863 6.9116 4.81752C6.88554 4.83641 6.86584 4.86312 6.85521 4.89396L6.31174 6.44029C6.01354 7.288 5.53649 8.05788 4.9146 8.69505C4.29271 9.33222 3.54129 9.82099 2.7139 10.1265L1.20465 10.6833C1.17485 10.6945 1.14912 10.7148 1.13095 10.7415C1.11277 10.7682 1.10303 10.7999 1.10303 10.8324C1.10303 10.8649 1.11277 10.8967 1.13095 10.9233C1.14912 10.95 1.17485 10.9703 1.20465 10.9815L2.7139 11.5383C3.54129 11.8439 4.29271 12.3326 4.9146 12.9698C5.53649 13.607 6.01354 14.3768 6.31174 15.2245L6.85521 16.7709C6.86614 16.8014 6.88595 16.8278 6.91198 16.8464C6.938 16.865 6.96898 16.875 7.00072 16.875C7.03246 16.875 7.06344 16.865 7.08946 16.8464C7.11549 16.8278 7.1353 16.8014 7.14623 16.7709L7.6897 15.2245C7.9879 14.3768 8.46495 13.607 9.08684 12.9698C9.70873 12.3326 10.4601 11.8439 11.2875 11.5383L12.7968 10.9815C12.8266 10.9703 12.8523 10.95 12.8705 10.9233C12.8887 10.8967 12.8984 10.8649 12.8984 10.8324C12.8984 10.7999 12.8887 10.7682 12.8705 10.7415C12.8523 10.7148 12.8266 10.6945 12.7968 10.6833L11.2875 10.1265C10.4601 9.82099 9.70873 9.33222 9.08684 8.69505C8.46495 8.05788 7.9879 7.288 7.6897 6.44029Z" fill="url(#paint0_linear_1941_101639)" />
          <path d="M14.2153 1.96079L13.9399 1.17792C13.9344 1.16241 13.9243 1.14901 13.9111 1.13954C13.898 1.13008 13.8822 1.125 13.8661 1.125C13.85 1.125 13.8343 1.13008 13.8211 1.13954C13.8079 1.14901 13.7979 1.16241 13.7924 1.17792L13.5169 1.96079C13.3658 2.39 13.1241 2.7798 12.8092 3.10244C12.4943 3.42508 12.1139 3.67263 11.695 3.82748L10.9309 4.1097C10.9157 4.11535 10.9027 4.12563 10.8934 4.13915C10.8842 4.15267 10.8792 4.16878 10.8792 4.18528C10.8792 4.20179 10.8842 4.2179 10.8934 4.23142C10.9027 4.24494 10.9157 4.25522 10.9309 4.26087L11.695 4.54309C12.1139 4.69794 12.4943 4.94549 12.8092 5.26813C13.1241 5.59077 13.3658 5.98057 13.5169 6.40978L13.7924 7.19265C13.7979 7.20816 13.8079 7.22156 13.8211 7.23103C13.8343 7.24049 13.85 7.24557 13.8661 7.24557C13.8822 7.24557 13.898 7.24049 13.9111 7.23103C13.9243 7.22156 13.9344 7.20816 13.9399 7.19265L14.2153 6.40978C14.3665 5.98057 14.6081 5.59077 14.923 5.26813C15.2379 4.94549 15.6184 4.69794 16.0373 4.54309L16.8014 4.26087C16.8165 4.25522 16.8296 4.24494 16.8388 4.23142C16.8481 4.2179 16.853 4.20179 16.853 4.18528C16.853 4.16878 16.8481 4.15267 16.8388 4.13915C16.8296 4.12563 16.8165 4.11535 16.8014 4.1097L16.0373 3.82748C15.6184 3.67263 15.2379 3.42508 14.923 3.10244C14.6081 2.7798 14.3665 2.39 14.2153 1.96079Z" fill="url(#paint1_linear_1941_101639)" />
          <defs>
            <linearGradient id="paint0_linear_1941_101639" x1="8.97803" y1="1.125" x2="8.97803" y2="16.875" gradientUnits="userSpaceOnUse">
              <stop stop-color="#3B82F6" />
              <stop offset="1" stop-color="#8B5CF6" />
            </linearGradient>
            <linearGradient id="paint1_linear_1941_101639" x1="8.97803" y1="1.125" x2="8.97803" y2="16.875" gradientUnits="userSpaceOnUse">
              <stop stop-color="#3B82F6" />
              <stop offset="1" stop-color="#8B5CF6" />
            </linearGradient>
          </defs>
        </svg>

        <span className="text-sm font-medium text-gray-900">{label}</span>
      </Button>

      {/* Popup */}
      {open && (
        <AiAssistancePopup
          text={text}
          setText={setText}
          onClose={() => setOpen(false)}
          onRefine={handleRefine}
          loading={loading}
          onInsert={(val) => {
            const el = textRef.current;
            if (!el) return;

            //  Case 1: contentEditable div
            if (el.isContentEditable) {
              const selection = window.getSelection();

              if (savedRange.current && selection && savedRange.current.toString()) {
                //  Replace only the selected part
                const range = savedRange.current;
                selection.removeAllRanges();
                selection.addRange(range);

                range.deleteContents();
                const textNode = document.createTextNode(val);
                range.insertNode(textNode);

                // Move cursor after inserted text
                range.setStartAfter(textNode);
                range.setEndAfter(textNode);
                selection.removeAllRanges();
                selection.addRange(range);

                setBodyText(el.innerText.trim());
              } else {
                // ✅ No selection → replace full text
                el.innerText = val;
                setBodyText(val.trim());
              }
            }

            //  Case 2: textarea / input
            else if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
              const start = el.selectionStart;
              const end = el.selectionEnd;

              if (start !== null && end !== null && start !== end) {
                // ✅ Replace only selected text
                const newValue =
                  el.value.substring(0, start) + val + el.value.substring(end);
                el.value = newValue;
                setBodyText(newValue);

                // Place cursor after inserted text
                el.selectionStart = el.selectionEnd = start + val.length;
              } else {
                // ✅ No selection → replace full text
                el.value = val;
                setBodyText(val);
              }
            }

            //  Reset selection
            savedRange.current = null;
            setOpen(false);
          }}

          mode={mode}
        />
      )}
    </div>
  );
};

export default AiAssistanceButton;
