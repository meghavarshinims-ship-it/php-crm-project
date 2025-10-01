import { TextEditorToolbar } from "@/components/commonTextEditorToolbar/RichTextEditor";
import { useRef, useState } from "react";

const ComposeEmail = () => {
      const [setAttachedFileData] = useState<any[]>([])
      const textRef = useRef<HTMLDivElement>(null)
    
  return (
    <div className="max-w-4xl mx-auto mt-10 p-4 border rounded-lg shadow-sm bg-white">
      {/* To */}
      <div className="border-b p-3 bg-gray-50 text-sm text-gray-700 font-medium rounded-t-lg">
        New Message
      </div>
      <div className="px-4 py-3 border-b flex justify-between items-center">
        <input
          type="email"
          placeholder="To"
          defaultValue="Daniel_hamilton@aol.com"
          className="w-full outline-none text-sm text-gray-900 placeholder-gray-400"
        />
        <div className="text-xs text-gray-500 ml-4 whitespace-nowrap">Cc Bcc</div>
      </div>

      {/* Subject */}
      <div className="px-4 py-3 border-b">
        <input
          type="text"
          placeholder="Subject"
          className="w-full outline-none text-sm text-gray-900 placeholder-gray-400"
        />
      </div>

      {/* Body */}
      <div className="px-4 py-3 flex-grow min-h-[300px]">
        <textarea
          placeholder="Body Text"
          className="w-full min-h-[200px] outline-none resize-none text-sm text-gray-900 placeholder-gray-400"
        />
      </div>
       <TextEditorToolbar targetRef={textRef} setFile={setAttachedFileData}/>
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-t">
        <div className="flex space-x-3 text-gray-700 text-sm">
          <button>☰</button>
          <button className="font-bold">B</button>
          <button className="italic">I</button>
          <button className="underline">U</button>
          <button>S</button>
          <button>📎</button>
          <button>😊</button>
          <button>📷</button>
          <button>📎</button>
          <button>&lt;/&gt;</button>
          <button>❝❞</button>
        </div>

        <div className="flex items-center space-x-4">
          <button className="text-sm text-red-500 hover:text-red-700">🗑️</button>
          <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded text-sm">
            Send
          </button>
        </div>
      </div>
    </div>
  );
};

export default ComposeEmail;
