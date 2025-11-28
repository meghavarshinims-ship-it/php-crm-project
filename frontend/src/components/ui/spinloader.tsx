const SpinnerRow = ({ colSpan }: { colSpan: number }) => (
  <tr>
    <td colSpan={colSpan} className="py-12 text-center">
      <div className="flex justify-center items-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-blue-600" />
      </div>
    </td>
  </tr>
);

export default SpinnerRow