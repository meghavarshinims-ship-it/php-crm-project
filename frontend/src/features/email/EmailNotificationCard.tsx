
const EmailCard = ({ email, selectedEmail, setSelectedEmail }: any) => {
  const getTextFromHtml = (html: string) => {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  return doc.body.textContent || "";
};
  return (
    <div
      key={email.id}
      onClick={() => setSelectedEmail(email)}
      className={`p-2 cursor-pointer border border-gray-200 rounded-lg opacity-100
        flex flex-col gap-1
        hover:bg-gray-50
        mb-[2px] last:mb-0
        ${selectedEmail?.id === email.id ? "bg-gray-100" : ""}
      `}
    >
      <div className="flex items-center ">
        {/* Arrow space */}
        <span className="w-[14px] h-[14px] relative top-[10px] mr-[7px] inline-block">
          {selectedEmail?.id === email.id && (
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M5 2L9 6.5L5 11"
                stroke="#A4A7AE"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </span>

        {/* Email header */}
        <div className="w-full">
          <div className="flex justify-between items-center">
            {/* Sender info */}
            <div className="flex items-center">
              <span className="w-[22px] h-[22px] rounded-full border-[0.75px] border-gray-500 overflow-hidden relative top-[7px] mr-[7px] inline-block">
                <img
                  src="https://cdn.dribbble.com/userupload/26760204/file/original-68fca258bc411b33b04302bf774aa3af.png?resize=752x564&vertical=center"
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              </span>

              <span className="font-semibold">{email.sender}</span>
              {email.starred && <span className="text-yellow-500 ml-1">★</span>}
            </div>

            {/* Time and button */}
            <div className="flex">
              <div className="text-xs text-gray-400 pr-[5px]">{email.time}</div>
              <span>
                <button
                  data-slot="tooltip-trigger"
                  className="inline-flex items-center justify-center p-0 m-0 text-secondary-foreground disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none outline-none focus-visible:ring-0 hover:bg-transparent border-0 shadow-none"
                  disabled
                  data-state="closed"
                >
                  {/* SVG icon */}
                </button>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Subject and body */}
      <div className="gap-2 items-center mt-1 px-[35px] overflow-hidden whitespace-nowrap">
        <h3 className="font-semibold text-gray-900 truncate ">{email.subject}</h3>
        {/* <p className="text-sm text-gray-600 truncate ">{email.body}</p> */}
         <ul className="list-none list-inside text-sm text-gray-600">
          {getTextFromHtml(email.body)
            .split("\n") // split by line breaks
            .map((line) => line.trim()) // trim spaces
            .filter((line) => line.length > 0) // ignore empty lines
            .map((line, idx) => (
              <li key={idx}>{line}</li>
            ))}
        </ul>
      </div>
    </div>
  );
};

export default EmailCard;
