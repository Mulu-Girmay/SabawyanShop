export default function Table({ columns = [], rows = [], keyField = '_id', rowKey, onRowClick, empty }) {
  if (!rows || rows.length === 0) {
    return empty || (
      <div className="rounded-[12px] border border-[#DDD6C5] bg-white p-8 text-center text-sm text-[#4A4F5B]">
        No records found.
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto rounded-[12px] border border-[#DDD6C5] bg-white">
      <table className="w-full min-w-[600px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-[#DDD6C5] text-xs font-semibold text-[#4A4F5B]">
            {columns.map((col) => (
              <th key={col.key} className="whitespace-nowrap px-4 py-3 font-medium">
                {col.label || col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EDE5D4]">
          {rows.map((row, idx) => (
            <tr
              key={(rowKey ? rowKey(row) : row[keyField]) ?? idx}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={onRowClick ? 'cursor-pointer hover:bg-[#F6F1E7]' : undefined}
            >
              {columns.map((col) => (
                <td key={col.key} className="px-4 py-3 text-[#1C2230]">
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
