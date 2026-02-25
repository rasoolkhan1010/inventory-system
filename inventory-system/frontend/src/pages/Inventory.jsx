import { useState, useEffect, useContext } from "react";
import axios from "../api/axios";
import * as XLSX from "xlsx";
import { Link } from "react-router-dom";
import { AuthContext } from "../context/AuthContext"; // Import AuthContext for role logic

const Inventory = () => {
  const { user } = useContext(AuthContext); // Access user role and market_id
  const [data, setData] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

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
  const [quantityFilter, setQuantityFilter] = useState("");

  const limit = 500;

  /* ================= INITIAL LOAD ================= */
  useEffect(() => {
    fetchMarkets();
  }, []);

  useEffect(() => {
    if (selectedMarket) {
      fetchStores(selectedMarket);
      fetchFilters();
    }
  }, [selectedMarket, selectedStore]);

  useEffect(() => {
    fetchInventory();
  }, [page, selectedMarket, selectedStore, selectedDate, custno, item, itmdesc, quantityFilter]);

  /* ================= FETCH FUNCTIONS ================= */
  const fetchMarkets = async () => {
    try {
      const res = await axios.get("/markets");
      setMarkets(res.data);
      
      // [FIX]: Auto-select for Market Manager
      if (user?.role === "market_manager" && user?.market_id) {
        setSelectedMarket(user.market_id);
      }
    } catch (err) { console.error("Failed to fetch markets", err); }
  };

  const fetchStores = async (marketId) => {
    if (!marketId) { setStores([]); return; }
    try {
      const res = await axios.get(`/stores?market_id=${marketId}`);
      setStores(res.data);
    } catch (err) { console.error("Failed to fetch stores", err); }
  };

  const fetchFilters = async () => {
    try {
      const res = await axios.get("/inventory/filters", {
        params: { market_id: selectedMarket || undefined, store_id: selectedStore || undefined },
      });
      setCustOptions(res.data.custnos || []);
      setItemOptions(res.data.items || []);
      setDescOptions(res.data.itemdescs || []);
    } catch (err) { console.error("Failed to fetch filters", err); }
  };

  const fetchInventory = async () => {
    setLoading(true);
    setError(null);
    const params = {
      page,
      limit,
      market_id: selectedMarket || undefined,
      store_id: selectedStore || undefined,
      date: selectedDate || undefined,
      cust_no: custno || undefined,
      item: item || undefined,
      item_desc: itmdesc || undefined,
      quantity_filter: quantityFilter || undefined,
    };

    try {
      const res = await axios.get("/inventory", { params });
      setData(res.data.data || []);
      setTotalPages(res.data.totalPages || 1);
      setTotalRecords(res.data.total || 0);
    } catch (err) {
      setError("Failed to load inventory data.");
    } finally { setLoading(false); }
  };

  /* ================= EXPORT LOGIC ================= */
  const handleExport = async () => {
    if (totalRecords === 0) return alert("No data to export.");
    try {
      const params = {
        page: 1, limit: 100000,
        market_id: selectedMarket || undefined,
        store_id: selectedStore || undefined,
        date: selectedDate || undefined,
        cust_no: custno || undefined,
        item: item || undefined,
        item_desc: itmdesc || undefined,
        quantity_filter: quantityFilter || undefined,
      };
      const res = await axios.get("/inventory", { params });
      const worksheet = XLSX.utils.json_to_sheet(res.data.data.map(row => {
        const cleanRow = { ...row };
        Object.keys(cleanRow).forEach(k => cleanRow[k] = cleanRow[k] ?? 0);
        return cleanRow;
      }));
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "InventoryData");
      XLSX.writeFile(workbook, "inventory_export.xlsx");
    } catch (err) { alert("Export failed"); }
  };

  return (
    <div className="flex flex-col h-full space-y-4 text-slate-800">
      
      {/* ================= HEADER ================= */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-black tracking-tight">Master Inventory</h1>
        <button 
          onClick={handleExport} 
          className="bg-red-500 hover:bg-red-600 text-white px-6 py-2 rounded-xl transition shadow-md font-bold active:scale-95"
        >
          Export to Excel
        </button>
      </div>

      {/* ================= FILTER BAR (Warm Cream) ================= */}
      <div className="bg-[rgb(255,242,198)] p-5 rounded-3xl shadow-md border border-[rgb(170,196,245)] flex flex-wrap gap-3 items-end">
        
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-slate-500 ml-1">Market</label>
          <select 
            disabled={user?.role === "market_manager"}
            value={selectedMarket} 
            onChange={(e) => { setPage(1); setSelectedMarket(e.target.value); setSelectedStore(""); }} 
            className="bg-white/60 border border-[rgb(170,196,245)] p-2 rounded-xl text-sm outline-none font-medium"
          >
            <option value="">All Markets</option>
            {markets.map(m => <option key={m.id} value={m.id}>{m.market_name}</option>)}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-slate-500 ml-1">Store</label>
          <select 
            disabled={!selectedMarket}
            value={selectedStore} 
            onChange={(e) => { setPage(1); setSelectedStore(e.target.value); }} 
            className="bg-white/60 border border-[rgb(170,196,245)] p-2 rounded-xl text-sm outline-none font-medium"
          >
            <option value="">All Stores</option>
            {stores.map(s => <option key={s.id} value={s.id}>{s.store_name}</option>)}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-slate-500 ml-1">Date</label>
          <input type="date" value={selectedDate} onChange={(e) => { setPage(1); setSelectedDate(e.target.value); }} className="bg-white/60 border border-[rgb(170,196,245)] p-2 rounded-xl text-sm outline-none font-medium" />
        </div>

        {/* ... Customer, Item, Description dropdowns follow same style ... */}
        <select value={custno} onChange={(e) => { setPage(1); setCustno(e.target.value); }} className="bg-white/60 border border-[rgb(170,196,245)] p-2 rounded-xl text-sm outline-none font-medium"><option value="">All Customers</option>{custOptions.map((c, i) => <option key={i} value={c}>{c}</option>)}</select>
        <select value={item} onChange={(e) => { setPage(1); setItem(e.target.value); }} className="bg-white/60 border border-[rgb(170,196,245)] p-2 rounded-xl text-sm outline-none font-medium"><option value="">All Items</option>{itemOptions.map((i, idx) => <option key={idx} value={i}>{i}</option>)}</select>
        <select value={itmdesc} onChange={(e) => { setPage(1); setItmdesc(e.target.value); }} className="bg-white/60 border border-[rgb(170,196,245)] p-2 rounded-xl text-sm outline-none font-medium"><option value="">All Descriptions</option>{descOptions.map((d, i) => <option key={i} value={d}>{d}</option>)}</select>

        <select value={quantityFilter} onChange={(e) => { setPage(1); setQuantityFilter(e.target.value); }} className="bg-white/60 border border-[rgb(170,196,245)] p-2 rounded-xl text-sm outline-none font-medium">
          <option value="">All Quantities</option>
          <option value="less_than_zero">Deficit (&lt; 0)</option>
          <option value="equal_to_zero">No Requirement (0)</option>
          <option value="more_than_zero">Excess (&gt; 0)</option>
        </select>
      </div>

      {/* ================= DATA STATS ================= */}
      <div className="flex justify-end">
        <div className="text-xs font-bold bg-[rgb(170,196,245)] text-slate-700 px-4 py-2 rounded-lg shadow-sm">
          Total Records: {totalRecords} | Current Page: {page}
        </div>
      </div>

      {/* ================= TABLE AREA ================= */}
      <div className="bg-[rgb(255,242,198)] rounded-2xl shadow-xl flex-1 flex flex-col min-h-0 border border-[rgb(170,196,245)] overflow-hidden">
        <div className="overflow-auto flex-1 custom-scrollbar">
          <table className="min-w-full text-left border-collapse">
            <thead className="sticky top-0 bg-[rgb(170,196,245)] z-10 shadow-sm">
              <tr>
                {data.length > 0 && Object.keys(data[0]).map((col) => (
                  <th key={col} className="px-4 py-3 text-xs font-black uppercase tracking-widest border-b border-[rgb(140,169,255)] whitespace-nowrap text-slate-700">
                    {col.replace(/_/g, ' ')}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[rgb(170,196,245)]/40">
              {loading ? (
                <tr><td colSpan="100%" className="text-center py-20 font-bold text-slate-500 animate-pulse">Fetching Inventory Data...</td></tr>
              ) : data.length === 0 ? (
                <tr><td colSpan="100%" className="text-center py-20 font-bold text-slate-500">No records matching your filters.</td></tr>
              ) : (
                data.map((row, index) => (
                  <tr key={index} className="hover:bg-[rgb(255,248,222)] transition-colors">
                    {Object.values(row).map((val, i) => (
                      <td key={i} className="px-4 py-2.5 text-xs font-medium whitespace-nowrap max-w-[200px] truncate text-slate-800" title={val ?? ""}>
                        {val ?? "0"}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ================= PAGINATION ================= */}
      <div className="flex justify-between items-center bg-[rgb(255,248,222)] p-4 rounded-2xl border border-[rgb(170,196,245)] shadow-inner">
        <button 
          disabled={page === 1} 
          onClick={() => setPage(p => Math.max(p - 1, 1))} 
          className="px-6 py-2 bg-[rgb(140,169,255)] text-white rounded-xl disabled:opacity-30 font-bold transition hover:shadow-md"
        >
          Previous
        </button>
        <span className="text-sm font-black text-slate-600">Page {page} of {totalPages}</span>
        <button 
          disabled={page >= totalPages} 
          onClick={() => setPage(p => p + 1)} 
          className="px-6 py-2 bg-[rgb(140,169,255)] text-white rounded-xl disabled:opacity-30 font-bold transition hover:shadow-md"
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default Inventory;