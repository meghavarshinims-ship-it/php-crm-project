const EmailTemplateCard = ({ template, onUseTemplate }: any) => {
    const {
        title = "Untitled Template",
        htmlCode = "<p>No content available</p>",
        footerTitle = "Template",
        buttonText = "Use Template",
    } = template || {};

    return (
        <div className="w-full bg-white border border-gray-200 rounded-t-none rounded-b-xl shadow-md overflow-hidden transition hover:shadow-lg">
            {/* HTML Preview */}
            <div className="border rounded-md bg-white mb-3 min-h-[260px] max-h-[260px] overflow-hidden">
                <div className="origin-top-left scale-[0.60]" 
                    style={{ width: "167%" }} 
                    dangerouslySetInnerHTML={{ __html: htmlCode }} 
                />
            </div>
            {/* <div
                className={`w-full min-h-[16rem] max-h-[256px] overflow-hidden p-4 block text-center bg-[#ddd] text-white`}
                dangerouslySetInnerHTML={{ __html: htmlCode }}
            /> */}

            {/* Footer */}
            <div className="flex flex-col sm:flex-row justify-between items-center gap-3 p-4 bg-white">
                <h3 className="text-sm lg:text-base font-semibold text-gray-800">
                    {footerTitle || title}
                </h3>
                <button
                    onClick={() => onUseTemplate?.(template)}
                    className="w-full sm:w-auto text-nowrap border border-gray-300 hover:bg-gray-100 text-gray-700 text-sm font-medium px-4 py-2 rounded-md transition"
                >
                    {buttonText}
                </button>
            </div>
        </div>
    );
};

export default EmailTemplateCard;
