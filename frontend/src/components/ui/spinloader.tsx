const SpinnerRow = ({ colSpan }: { colSpan: number }) => (
  <tr>
    <td colSpan={colSpan} className="py-12 text-center">
       <div className="flex justify-center items-center h-[300px]">
                        <div className="w-8 h-8 border-4 border-[#4F46E5] border-t-transparent rounded-full animate-spin"></div>
                      </div>
    </td>
  </tr>
);

export default SpinnerRow;
