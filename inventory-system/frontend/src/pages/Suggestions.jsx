import { useState, useEffect, useContext } from "react";
import { Link } from "react-router-dom";
import axios from "../api/axios";
import * as XLSX from "xlsx";
import { AuthContext } from "../context/AuthContext";

// --- Professional Reusable DataGrid ---
const DataGrid = ({ columns, data, loading, page, totalPages, onPageChange, selectable = false, selectedKeys = new Set(), onSelectRow, onSelectAll }) => {
  return (
    /* Background adjusted to a deeper navy to let the new light-blue accents pop */
    <div className="bg-[#0f172a]/90 backdrop-blur-xl rounded-2xl shadow-2xl flex-1 flex flex-col min-h-0 border border-white/10">
      <div className="overflow-auto flex-1 custom-scrollbar">
        <table className="min-w-full text-left border-collapse">
          <thead className="sticky top-0 bg-[#8ca9ff] z-10 text-xs uppercase tracking-wider text-[#0f172a] shadow-lg">
            <tr>
              {selectable && (
                <th className="px-4 py-3 text-center border-b border-black/10">
                  <input 
                    type="checkbox" 
                    className="h-4 w-4 rounded border-gray-300 text-[#0f172a] bg-white/10"
                    checked={data.length > 0 && selectedKeys.size === data.length}
                    onChange={onSelectAll} 
                  />
                </th>
              )}
              {columns.map((col, idx) => (
                <th key={idx} className="px-3 py-3 whitespace-nowrap border-b border-black/10 font-bold">{col.header}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-sm text-gray-200">
            {loading ? (
              <tr><td colSpan="100%" className="text-center py-8">Loading Suggestions...</td></tr>
            ) : data.length === 0 ? (
              <tr><td colSpan="100%" className="text-center py-8">No matching records found.</td></tr>
            ) : (
              data.map((row) => {
                const rowKey = row.id;
                const isChecked = selectedKeys.has(rowKey);
                return (
                  <tr key={rowKey} className={`hover:bg-white/5 transition-colors ${isChecked ? 'bg-[#aac4f5]/20' : ''}`}>
                    {selectable && (
                      <td className="px-4 py-2 text-center">
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded border-gray-300 text-indigo-600 bg-white/10"
                          checked={isChecked}
                          onChange={() => onSelectRow(rowKey)}
                        />
                      </td>
                    )}
                    {columns.map((col, idx) => (
                      <td key={idx} className="px-3 py-2 whitespace-nowrap">
                        {col.render ? col.render(row, rowKey) : (row[col.accessor] !== null && row[col.accessor] !== undefined ? row[col.accessor] : "0")}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <div className="flex justify-between items-center p-4 border-t border-white/10">
        <button disabled={page === 1} onClick={() => onPageChange(page - 1)} className="px-4 py-2 bg-[#8ca9ff] text-[#0f172a] rounded disabled:opacity-50 transition shadow text-sm font-bold">Previous</button>
        <span className="text-sm font-medium text-gray-300">Page {page} of {totalPages || 1}</span>
        <button disabled={page >= (totalPages || 1)} onClick={() => onPageChange(page + 1)} className="px-4 py-2 bg-[#8ca9ff] text-[#0f172a] rounded disabled:opacity-50 transition shadow text-sm font-bold">Next</button>
      </div>
    </div>
  );
};

const Suggestions = () => {
  const { user } = useContext(AuthContext);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [edits, setEdits] = useState({});
  const [markets, setMarkets] = useState([]);
  const [stores, setStores] = useState([]);
  const [custOptions, setCustOptions] = useState([]);
  const [itemOptions, setItemOptions] = useState([]);
  const [descOptions, setDescOptions] = useState([]);

  const [selectedMarket, setSelectedMarket] = useState("");
  const [selectedStore, setSelectedStore] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [custno, setCustno] = useState("");
  const [item, setItem] = useState("");
  const [itmdesc, setItmdesc] = useState("");
  const [qtyFilter, setQtyFilter] = useState("ALL");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedKeys, setSelectedKeys] = useState(new Set());
  const [modal, setModal] = useState({ isOpen: false, items: [], approver: "" });

  const SHIPPING_OPTIONS = ["No order needed", "Overnight", "2-day shipping", "Ground"];

  useEffect(() => { fetchMarkets(); }, []);

  useEffect(() => { 
    if (selectedMarket) {
      fetchStores(selectedMarket);
      fetchFilters();
    }
  }, [selectedMarket]);

  useEffect(() => { 
    fetchData(); 
  }, [page, selectedMarket, selectedStore, selectedDate, custno, item, itmdesc, qtyFilter]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axios.post("/suggestions/get-data", {
        page, limit: 50, market_id: selectedMarket || null, store_id: selectedStore || null,
        date: selectedDate || null, custno: custno || null, item: item || null, itmdesc: itmdesc || null, qtyFilter
      });
      setData(res.data.data);
      setTotalPages(res.data.totalPages);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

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
      if (!id) return setStores([]); 
      const res = await axios.get(`/stores?market_id=${id}`); 
      setStores(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchFilters = async () => {
    try {
      const res = await axios.get("/inventory/filters", { 
        params: { market_id: selectedMarket || undefined, store_id: selectedStore || undefined } 
      });
      setCustOptions(res.data.custnos || []); 
      setItemOptions(res.data.items || []); 
      setDescOptions(res.data.itemdescs || []);
    } catch (err) { console.error(err); }
  };

  const handleEdit = (key, field, val) => setEdits(prev => ({ ...prev, [key]: { ...prev[key], [field]: val } }));
  const toggleRow = (id) => { const n = new Set(selectedKeys); n.has(id) ? n.delete(id) : n.add(id); setSelectedKeys(n); };
  const handleSelectAll = (e) => setSelectedKeys(e.target.checked ? new Set(data.map(r => r.id)) : new Set());

  const submitApproval = async () => {
    if (!modal.approver) return alert("Select Approver");
    try {
      await Promise.all(modal.items.map(row => {
        const edit = edits[row.id] || {};
        return axios.post("/suggestions/add-history", {
          suggestion_id: row.id, 
          approved_by: modal.approver,
          order_qty: parseFloat(edit.neededQty) || 0,
          shipping: edit.shipping || row.recommended_shipping || "No order needed",
          comments: edit.comment || ""
        });
      }));
      alert("Approved Successfully!"); setModal({ isOpen: false, items: [], approver: "" }); setSelectedKeys(new Set()); fetchData();
    } catch (err) { alert("Approval Failed"); }
  };

  const exportToExcel = async () => {
    if (data.length === 0) return alert("No data available to export.");
    try {
      const res = await axios.post("/suggestions/get-data", {
        page: 1, limit: 1000000, market_id: selectedMarket || null, store_id: selectedStore || null,
        date: selectedDate || null, custno: custno || null, item: item || null, itmdesc: itmdesc || null, qtyFilter
      });
      const allData = res.data.data;
      const exportPayload = allData.map(row => {
        const rowKey = row.id;
        const editProps = edits[rowKey] || {};
        const orderQty = parseFloat(editProps.neededQty) || 0;
        const itemCost = parseFloat(row.cost || 0);

        return {
          "Date": row.record_date ? new Date(row.record_date).toLocaleDateString() : "-",
          "Market ID": row.market_id || "-",
          "Market": row.market_name || "-",
          "Store": row.store_name || "-",
          "Cust No": row.cust_no || "-",
          "Company": row.company || "-",
          "Item": row.item || "-",
          "Item Desc": row.item_desc || "-",
          "Status": row.status || "-",
          "In Stock": parseInt(row.in_stock || 0, 10),
          "In Transit": parseInt(row.in_transit || 0, 10),
          "Total Stock": parseInt(row.total_stock || 0, 10),
          "Cost": itemCost,
          "Rec Qty": parseFloat(row.recommended_quantity || 0),
          "Req Qty": orderQty,
          "Total Cost": parseFloat((orderQty * itemCost).toFixed(2)),
          "Shipping": editProps.shipping || row.recommended_shipping || "No order needed",
          "Comments": editProps.comment || ""
        };
      });
      const worksheet = XLSX.utils.json_to_sheet(exportPayload);
      const workbook = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(workbook, worksheet, "Full_Recommendations");
      XLSX.writeFile(workbook, "suggestions_export.xlsx");
    } catch (err) { alert("Export Failed"); }
  };

  const columns = [
    { header: "Date", render: (r) => r.record_date ? new Date(r.record_date).toLocaleDateString() : "-" },
    { header: "Market ID", accessor: "market_id" },
    { header: "Market", accessor: "market_name" },
    { header: "Store", accessor: "store_name" },
    { header: "Cust No", accessor: "cust_no" },
    { header: "Company", accessor: "company" },
    { header: "Item", accessor: "item" },
    { header: "Item Desc", render: (r) => <div className="max-w-[150px] truncate" title={r.item_desc}>{r.item_desc || "-"}</div> },
    { header: "Status", accessor: "status" },
    { header: "In Stock", render: (r) => parseInt(r.in_stock || 0, 10) },
    { header: "In Transit", render: (r) => parseInt(r.in_transit || 0, 10) },
    { header: "Total Stock", render: (r) => parseInt(r.total_stock || 0, 10) },
    { header: "Cost", render: (r) => `$${parseFloat(r.cost || 0).toFixed(2)}` },
    /* Highlight recommended qty with the lighter blue */
    { header: "Rec Qty", render: (r) => <span className="font-semibold text-[#aac4f5]">{parseFloat(r.recommended_quantity || 0)}</span> },
    { header: "Req Qty", render: (r, id) => <input type="number" className="w-20 bg-white/10 border border-white/20 rounded px-2 py-1 text-sm focus:ring-1 focus:ring-[#8ca9ff]" value={edits[id]?.neededQty || ""} onChange={(e) => handleEdit(id, "neededQty", e.target.value)} placeholder="0" /> },
    { header: "Total Cost", render: (r, id) => <span className="font-semibold text-green-400">${((parseFloat(edits[id]?.neededQty) || 0) * (parseFloat(r.cost) || 0)).toFixed(2)}</span> },
    { header: "Shipping", render: (r, id) => <select className="w-36 bg-white/10 border border-white/20 rounded px-2 py-1 text-sm" value={edits[id]?.shipping || r.recommended_shipping || "No order needed"} onChange={(e) => handleEdit(id, "shipping", e.target.value)}>{SHIPPING_OPTIONS.map(o => <option key={o} value={o} className="text-black">{o}</option>)}</select> },
    { header: "Comments", render: (r, id) => <textarea className="w-48 bg-white/10 border border-white/20 rounded px-2 py-1 text-xs h-8 resize-none" value={edits[id]?.comment || ""} onChange={(e) => handleEdit(id, "comment", e.target.value)} /> },
    { header: "Action", render: (r) => <button onClick={() => setModal({ isOpen: true, items: [r], approver: "" })} className="bg-[#8ca9ff] text-[#0f172a] hover:bg-[#aac4f5] px-3 py-1 rounded text-xs font-bold transition">Approve</button> }
  ];

  return (
    <div className="flex flex-col h-full space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-white">Suggestions Panel</h1>
        <div className="flex gap-3">
          <Link to="/inventory" className="bg-white/10 px-4 py-2 rounded text-white hover:bg-white/20 transition">Back to Inventory</Link>
          <button onClick={exportToExcel} className="bg-green-600 hover:bg-green-700 px-4 py-2 rounded text-white font-bold shadow-lg transition">Export All Data</button>
        </div>
      </div>

      {/* Used the warm yellow (rgb(255, 248, 222)) for the filter bar to make it stand out */}
      <div className="bg-[#fff8de] p-4 rounded-2xl flex flex-wrap gap-3 items-end shadow-xl">
        <select 
          disabled={user?.role === "market_manager"} 
          value={selectedMarket} 
          onChange={(e) => { setPage(1); setSelectedMarket(e.target.value); setSelectedStore(""); }} 
          className="bg-white border border-gray-300 p-2 rounded text-black text-sm"
        >
          <option value="">All Markets</option>
          {markets.map(m => <option key={m.id} value={m.id}>{m.market_name}</option>)}
        </select>

        <select 
          value={selectedStore} 
          onChange={(e) => { setPage(1); setSelectedStore(e.target.value); }} 
          className="bg-white border border-gray-300 p-2 rounded text-black text-sm" 
          disabled={!selectedMarket}
        >
          <option value="">All Stores</option>
          {stores.map(s => <option key={s.id} value={s.id}>{s.store_name}</option>)}
        </select>

        <input type="date" value={selectedDate} onChange={(e) => { setPage(1); setSelectedDate(e.target.value); }} className="bg-white border border-gray-300 p-2 rounded text-black text-sm" />
        <select value={custno} onChange={(e) => { setPage(1); setCustno(e.target.value); }} className="bg-white border border-gray-300 p-2 rounded text-black text-sm"><option value="">All Customers</option>{custOptions.map((c, i) => <option key={i} value={c}>{c}</option>)}</select>
        <select value={item} onChange={(e) => { setPage(1); setItem(e.target.value); }} className="bg-white border border-gray-300 p-2 rounded text-black text-sm"><option value="">All Items</option>{itemOptions.map((i, idx) => <option key={idx} value={i}>{i}</option>)}</select>
        <select value={itmdesc} onChange={(e) => { setPage(1); setItmdesc(e.target.value); }} className="bg-white border border-gray-300 p-2 rounded text-black text-sm"><option value="">All Descriptions</option>{descOptions.map((d, i) => <option key={i} value={d}>{d}</option>)}</select>
        <select value={qtyFilter} onChange={(e) => { setPage(1); setQtyFilter(e.target.value); }} className="bg-white border border-gray-300 p-2 rounded text-black text-sm"><option value="ALL">All Quantities</option><option value="less_than_zero">Deficit (&lt; 0)</option><option value="equal_to_zero">No Req (0)</option><option value="more_than_zero">Excess (&gt; 0)</option></select>
      </div>

      <div className="flex justify-between items-center px-2">
        <div className="bg-red-500/20 border border-red-500/50 text-red-100 px-4 py-1.5 rounded-md text-sm font-medium">⚠️ Disclaimer: Shipping charges are not included</div>
        <button 
          onClick={() => setModal({ isOpen: true, items: data.filter(r => selectedKeys.has(r.id)), approver: "" })} 
          disabled={selectedKeys.size === 0} 
          className="bg-[#8ca9ff] text-[#0f172a] px-4 py-2 rounded disabled:opacity-50 font-bold transition shadow-md"
        >
          Approve Selected ({selectedKeys.size})
        </button>
      </div>

      <DataGrid columns={columns} data={data} loading={loading} page={page} totalPages={totalPages} onPageChange={setPage} selectable selectedKeys={selectedKeys} onSelectRow={toggleRow} onSelectAll={handleSelectAll} />

      {modal.isOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
          {/* Used the brighter yellow (rgb(255, 242, 198)) for the modal background */}
          <div className="bg-[#fff2c6] text-[#0f172a] p-6 rounded-2xl w-96 shadow-2xl">
            <h3 className="text-xl font-bold mb-4 border-b border-black/10 pb-2">Confirm Approval ({modal.items.length})</h3>
            <select className="w-full border border-black/20 p-2 rounded-lg mb-4 bg-white focus:ring-2 focus:ring-[#8ca9ff] outline-none" value={modal.approver} onChange={(e) => setModal({ ...modal, approver: e.target.value })}>
              <option value="">Select Approver</option>
              <option value="John Doe">John Doe</option>
              <option value="Jane Smith">Jane Smith</option>
            </select>
            <div className="flex justify-end gap-3">
              <button onClick={() => setModal({ isOpen: false, items: [], approver: "" })} className="px-4 py-2 bg-black/5 hover:bg-black/10 rounded-lg font-medium transition">Cancel</button>
              <button onClick={submitApproval} className="px-4 py-2 bg-[#8ca9ff] hover:bg-[#aac4f5] text-[#0f172a] rounded-lg shadow-md font-bold transition">Confirm</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Suggestions;