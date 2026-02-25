import { useState, useEffect, useContext } from "react";
import { Link } from "react-router-dom";
import axios from "../api/axios";
import * as XLSX from "xlsx";
import { AuthContext } from "../context/AuthContext";

// --- Themed DataGrid Component for History ---
const DataGrid = ({ columns, data, loading, page, totalPages, onPageChange }) => {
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
              {columns.map((col, idx) => (
                <th key={idx} className="px-3 py-3 whitespace-nowrap border-b border-blue-300 font-black text-slate-700">
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y text-slate-800" style={{ borderColor: 'rgba(170, 196, 245, 0.4)' }}>
            {loading ? (
              <tr><td colSpan="100%" className="text-center py-12 font-bold animate-pulse text-slate-500">Fetching Audit Log...</td></tr>
            ) : data.length === 0 ? (
              <tr><td colSpan="100%" className="text-center py-12 font-medium text-slate-500">No historical records found for these filters.</td></tr>
            ) : (
              data.map((row) => (
                <tr key={row.id} className="hover:bg-[rgb(255,248,222)] transition-colors duration-150">
                  {columns.map((col, idx) => (
                    <td key={idx} className="px-3 py-2.5 whitespace-nowrap text-xs font-medium border-r last:border-r-0 border-blue-100/20">
                      {col.render ? col.render(row) : (row[col.accessor] || "-")}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {/* Pagination Footer */}
      <div className="flex justify-between items-center p-4 border-t" style={{ backgroundColor: lightCream, borderColor: softBlue }}>
        <button
          disabled={page === 1}
          onClick={() => onPageChange(page - 1)}
          className="px-6 py-2 rounded-xl disabled:opacity-30 font-bold transition shadow-md active:scale-95 text-white"
          style={{ backgroundColor: primaryBlue }}
        >
          Previous
        </button>
        <span className="text-sm font-black text-slate-600 uppercase tracking-tighter">Page {page} of {totalPages || 1}</span>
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

const History = () => {
  const { user } = useContext(AuthContext);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  
  const [markets, setMarkets] = useState([]);
  const [stores, setStores] = useState([]);

  const [selectedMarket, setSelectedMarket] = useState("");
  const [selectedStore, setSelectedStore] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [filterItem, setFilterItem] = useState("");
  const [filterApprover, setFilterApprover] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => { fetchMarkets(); }, []);
  useEffect(() => { if (selectedMarket) fetchStores(selectedMarket); }, [selectedMarket]);
  useEffect(() => { fetchHistory(); }, [page, selectedMarket, selectedStore, selectedDate, filterItem, filterApprover]);

  const fetchMarkets = async () => {
    try {
      const res = await axios.get("/markets");
      setMarkets(res.data);
      if (user?.role === "market_manager" && user?.market_id) {
        setSelectedMarket(user.market_id);
      }
    } catch (err) { console.error(err); }
  };

  const fetchStores = async (id) => {
    try {
      const res = await axios.get(`/stores?market_id=${id}`);
      setStores(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await axios.post("/suggestions/get-history", {
        page,
        limit: 50,
        market_id: selectedMarket || null,
        store_id: selectedStore || null,
        date: selectedDate || null,
        item: filterItem || null,
        approved_by: filterApprover || null
      });
      setData(res.data.data);
      setTotalPages(res.data.totalPages);
    } catch (err) {
      console.error("History fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  const exportHistory = async () => {
    if (data.length === 0) return alert("No history to export.");
    try {
      const res = await axios.post("/suggestions/get-history", {
        page: 1, 
        limit: 100000, 
        market_id: selectedMarket || null,
        store_id: selectedStore || null
      });
      
      const exportData = res.data.data.map(row => ({
        "Approved At": new Date(row.approved_at).toLocaleString(),
        "Approver": row.approved_by,
        "Market": row.market_name,
        "Store": row.store_name,
        "Item": row.item,
        "Original Date": row.record_date ? new Date(row.record_date).toLocaleDateString() : "-",
        "Req Qty": row.order_qty,
        "Total Cost": parseFloat(row.total_cost || 0).toFixed(2),
        "Shipping": row.recommended_shipping,
        "Comments": row.comments
      }));

      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "AuditHistory");
      XLSX.writeFile(wb, "full_audit_history.xlsx");
    } catch (err) { alert("Export failed"); }
  };

  const columns = [
    { header: "Approved At", render: (r) => new Date(r.approved_at).toLocaleString() },
    { header: "Approver", accessor: "approved_by" },
    { header: "Market", accessor: "market_name" },
    { header: "Store", accessor: "store_name" },
    { header: "Orig. Date", render: (r) => r.record_date ? new Date(r.record_date).toLocaleDateString() : "-" },
    { header: "Item", accessor: "item" },
    { header: "Req Qty", accessor: "order_qty" },
    { header: "Total Cost", render: (r) => <span className="text-green-600 font-bold">${parseFloat(r.total_cost || 0).toFixed(2)}</span> },
    { header: "Shipping", accessor: "recommended_shipping" },
    { header: "Comments", render: (r) => <div className="max-w-[150px] truncate" title={r.comments}>{r.comments || "-"}</div> }
  ];

  return (
    <div className="flex flex-col h-full space-y-4 text-slate-800">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-black tracking-tight">Audit History</h1>
        <div className="flex gap-3">
          <Link 
            to="/suggestions" 
            className="px-4 py-2 rounded-xl text-sm font-bold shadow-sm transition hover:shadow-md"
            style={{ backgroundColor: 'rgb(170, 196, 245)' }}
          >
            Back to Suggestions
          </Link>
          <button 
            onClick={exportHistory} 
            className="bg-green-600 hover:bg-green-700 px-6 py-2 rounded-xl text-white font-bold shadow-md transition active:scale-95"
          >
            Export Audit
          </button>
        </div>
      </div>

      {/* --- Filter Bar --- */}
      <div 
        className="p-4 rounded-3xl shadow-md border flex flex-wrap gap-3 items-end"
        style={{ backgroundColor: 'rgb(255, 242, 198)', borderColor: 'rgb(170, 196, 245)' }}
      >
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-slate-500 ml-1">Market</label>
          <select 
            disabled={user?.role === "market_manager"} 
            value={selectedMarket} 
            onChange={(e) => { setPage(1); setSelectedMarket(e.target.value); setSelectedStore(""); }} 
            className="bg-white border border-[rgb(170,196,245)] p-2 rounded-xl text-sm outline-none font-medium"
          >
            <option value="">All Markets</option>
            {markets.map(m => <option key={m.id} value={m.id}>{m.market_name}</option>)}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-slate-500 ml-1">Store</label>
          <select 
            value={selectedStore} 
            onChange={(e) => { setPage(1); setSelectedStore(e.target.value); }} 
            className="bg-white border border-[rgb(170,196,245)] p-2 rounded-xl text-sm outline-none font-medium"
            disabled={!selectedMarket}
          >
            <option value="">All Stores</option>
            {stores.map(s => <option key={s.id} value={s.id}>{s.store_name}</option>)}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-slate-500 ml-1">Original Date</label>
          <input type="date" value={selectedDate} onChange={(e) => { setPage(1); setSelectedDate(e.target.value); }} className="bg-white border border-[rgb(170,196,245)] p-2 rounded-xl text-sm outline-none font-medium" />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-slate-500 ml-1">Item #</label>
          <input type="text" placeholder="Search..." value={filterItem} onChange={(e) => { setPage(1); setFilterItem(e.target.value); }} className="bg-white border border-[rgb(170,196,245)] p-2 rounded-xl text-sm outline-none font-medium" />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-slate-500 ml-1">Approver</label>
          <input type="text" placeholder="Search..." value={filterApprover} onChange={(e) => { setPage(1); setFilterApprover(e.target.value); }} className="bg-white border border-[rgb(170,196,245)] p-2 rounded-xl text-sm outline-none font-medium" />
        </div>
      </div>

      <DataGrid columns={columns} data={data} loading={loading} page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
};

export default History;