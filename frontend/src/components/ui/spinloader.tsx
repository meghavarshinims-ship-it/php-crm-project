const SpinnerRow = ({ colSpan }: { colSpan: number }) => (
  <tr>
    <td colSpan={colSpan} className="py-12 text-center">
      <div className="flex justify-center items-center">
        <div
          className="
            h-10 w-10
            animate-spin
            rounded-full
            border-[6px]
            border-blue-600
            border-l-blue-200
          "
        />
      </div>
    </td>
  </tr>
);

export default SpinnerRow;
