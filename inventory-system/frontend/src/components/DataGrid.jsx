const DataGrid = ({
  columns,
  data,
  loading,
  page,
  totalPages,
  onPageChange,
  selectable = false,
  selectedKeys = new Set(),
  onSelectRow,
  onSelectAll
}) => {
  // Theme Variables based on your palette
  const warmCream = "rgb(255, 242, 198)";
  const lightCream = "rgb(255, 248, 222)";
  const softBlue = "rgb(170, 196, 245)";
  const primaryBlue = "rgb(140, 169, 255)";

  return (
    <div 
      className="rounded-2xl shadow-xl flex-1 flex flex-col min-h-0 border overflow-hidden"
      style={{ backgroundColor: warmCream, borderColor: softBlue }}
    >
      <div className="overflow-auto flex-1 custom-scrollbar">
        <table className="min-w-full text-left border-collapse">
          <thead className="sticky top-0 z-10 text-xs uppercase tracking-widest shadow-sm" style={{ backgroundColor: softBlue }}>
            <tr>
              {selectable && (
                <th className="px-4 py-3 text-center border-b border-blue-300">
                  <input 
                    type="checkbox" 
                    className="h-4 w-4 rounded border-gray-300 text-slate-700 focus:ring-blue-400"
                    onChange={onSelectAll} 
                    checked={data.length > 0 && selectedKeys.size === data.length}
                  />
                </th>
              )}
              {columns.map((col, idx) => (
                <th 
                  key={idx} 
                  className="px-3 py-3 whitespace-nowrap border-b border-blue-300 font-black text-slate-700"
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y text-slate-800" style={{ borderColor: 'rgba(170, 196, 245, 0.4)' }}>
            {loading ? (
              <tr>
                <td colSpan="100%" className="text-center py-12 font-bold animate-pulse text-slate-500">
                  Loading Records...
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan="100%" className="text-center py-12 font-medium text-slate-500">
                  No records found.
                </td>
              </tr>
            ) : (
              data.map((row) => {
                const isSelected = selectedKeys.has(row.id);
                return (
                  <tr 
                    key={row.id} 
                    className={`transition-colors duration-150 ${isSelected ? 'bg-blue-100/50' : 'hover:bg-[rgb(255,248,222)]'}`}
                  >
                    {selectable && (
                      <td className="px-4 py-2 text-center">
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded border-gray-300 text-blue-500 focus:ring-blue-400"
                          checked={isSelected}
                          onChange={() => onSelectRow(row.id)}
                        />
                      </td>
                    )}

                    {columns.map((col, idx) => (
                      <td key={idx} className="px-3 py-2.5 whitespace-nowrap text-xs font-medium border-r last:border-r-0 border-blue-100/20">
                        {col.render
                          ? col.render(row, row.id)
                          : (row[col.accessor] ?? "0")}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div 
        className="flex justify-between items-center p-4 border-t"
        style={{ backgroundColor: lightCream, borderColor: softBlue }}
      >
        <button
          disabled={page === 1}
          onClick={() => onPageChange(page - 1)}
          className="px-6 py-2 rounded-xl disabled:opacity-30 font-bold transition shadow-md active:scale-95 text-white"
          style={{ backgroundColor: primaryBlue }}
        >
          Previous
        </button>

        <span className="text-sm font-black text-slate-600 uppercase tracking-tighter">
          Page {page} of {totalPages || 1}
        </span>

        <button
          disabled={page >= (totalPages || 1)}
          onClick={() => onPageChange(page + 1)}
          className="px-6 py-2 rounded-xl disabled:opacity-30 font-bold transition shadow-md active:scale-95 text-white"
          style={{ backgroundColor: primaryBlue }}
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default DataGrid;