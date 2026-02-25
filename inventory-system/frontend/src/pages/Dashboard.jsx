import { useState, useEffect, useContext } from "react";
import axios from "../api/axios";
import { Pie, Bar } from "react-chartjs-2";
import { AuthContext } from "../context/AuthContext"; // Import AuthContext

import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend
);

// --- Updated KPI Card for Light Theme ---
const KpiCard = ({ title, value, colorClass }) => {
  return (
    <div className="bg-[rgb(255,248,222)] p-6 rounded-2xl shadow-md border border-[rgb(170,196,245)] hover:scale-[1.03] transition duration-300 relative overflow-hidden">
      {/* Accent strip at the top */}
      <div className={`absolute top-0 left-0 w-full h-1.5 ${colorClass}`}></div>
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">{title}</h3>
      <p className="text-2xl font-black mt-2 text-slate-800">{value}</p>
    </div>
  );
};

const Dashboard = () => {
  const { user } = useContext(AuthContext); // Get user role/market
  const [markets, setMarkets] = useState([]);
  const [stores, setStores] = useState([]);

  const [selectedMarket, setSelectedMarket] = useState("");
  const [selectedStore, setSelectedStore] = useState("");
  const [selectedDate, setSelectedDate] = useState("");

  const [summary, setSummary] = useState(null);
  const [weekly, setWeekly] = useState(null);
  const [sales30, setSales30] = useState([]);

  const [loading, setLoading] = useState(false);

  /* ================= INITIAL LOAD ================= */
  useEffect(() => {
    const initialize = async () => {
      await fetchMarkets();
      await fetchLatestDate();
    };
    initialize();
  }, []);

  /* ================= AUTO FETCH ON FILTER CHANGE ================= */
  useEffect(() => {
    if (selectedDate) {
      fetchDashboardData();
    }
  }, [selectedMarket, selectedStore, selectedDate]);

  // Fetch stores when market changes
  useEffect(() => {
    if (selectedMarket) {
      fetchStores(selectedMarket);
    }
  }, [selectedMarket]);

  /* ================= FETCH FUNCTIONS ================= */
  const fetchMarkets = async () => {
    try {
      const res = await axios.get("/markets");
      setMarkets(res.data);
      
      // [FIX]: Auto-select for Market Manager
      if (user?.role === "market_manager" && user?.market_id) {
        setSelectedMarket(user.market_id);
      }
    } catch (err) { console.error(err); }
  };

  const fetchStores = async (marketId) => {
    if (!marketId) {
      setStores([]);
      return;
    }
    const res = await axios.get(`/stores?market_id=${marketId}`);
    setStores(res.data);
  };

  const fetchLatestDate = async () => {
    const res = await axios.get("/dashboard/latest-date");
    setSelectedDate(res.data.latest_date);
  };

  const fetchDashboardData = async () => {
    setLoading(true);
    const params = {
      date: selectedDate,
      market_id: selectedMarket || undefined,
      store_id: selectedStore || undefined,
    };

    try {
      const [summaryRes, weeklyRes, salesRes] = await Promise.all([
        axios.get("/dashboard/inventory-summary", { params }),
        axios.get("/dashboard/weekly-trend", { params }),
        axios.get("/dashboard/30days-sales", { params }),
      ]);

      setSummary(summaryRes.data);
      setWeekly(weeklyRes.data);
      setSales30(salesRes.data);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  /* ================= CHART CONFIG (THEMED) ================= */
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: { color: "#334155", font: { weight: 'bold' } }, // Dark text
      },
    },
    scales: {
      x: {
        ticks: { color: "#64748b" },
        grid: { color: "rgba(0,0,0,0.05)" }, // Light grid
      },
      y: {
        ticks: { color: "#64748b" },
        grid: { color: "rgba(0,0,0,0.05)" },
      },
    },
  };

  const pieData = summary && {
    labels: ["In Stock", "In Transit"],
    datasets: [
      {
        data: [Number(summary.total_in_stock), Number(summary.total_in_transit)],
        backgroundColor: ["rgb(140, 169, 255)", "rgb(170, 196, 245)"], // Theme Blues
        borderWidth: 2,
        borderColor: "rgb(255, 242, 198)",
      },
    ],
  };

  const weeklyData = weekly && {
    labels: ["Week 1", "Week 2", "Week 3"],
    datasets: [
      {
        label: "Weekly Trend",
        data: [Number(weekly.w1), Number(weekly.w2), Number(weekly.w3)],
        backgroundColor: "rgb(140, 169, 255)",
        borderRadius: 10,
      },
    ],
  };

  const groupedData = {
    labels: sales30.map((item) => `S${item.store_id}`),
    datasets: [
      {
        label: "30 Days Sales",
        data: sales30.map((item) => Number(item.total_30_days)),
        backgroundColor: "rgb(170, 196, 245)",
        borderRadius: 8,
      },
    ],
  };

  const totalStock = summary ? Number(summary.total_in_stock) + Number(summary.total_in_transit) : 0;
  const total30Days = sales30.reduce((acc, curr) => acc + Number(curr.total_30_days || 0), 0);

  return (
    <div className="space-y-6 text-slate-800">
      
      {/* ================= FILTERS ================= */}
      <div className="bg-[rgb(255,242,198)] p-5 rounded-3xl shadow-md border border-[rgb(170,196,245)] flex flex-wrap gap-4">
        <select
          disabled={user?.role === "market_manager"}
          value={selectedMarket}
          onChange={(e) => {
            setSelectedMarket(e.target.value);
            fetchStores(e.target.value);
          }}
          className="bg-white/50 border border-[rgb(170,196,245)] p-2 rounded-xl text-slate-800 font-medium outline-none"
        >
          <option value="">All Markets</option>
          {markets.map((m) => (
            <option key={m.id} value={m.id}>{m.market_name}</option>
          ))}
        </select>

        <select
          disabled={!selectedMarket}
          value={selectedStore}
          onChange={(e) => setSelectedStore(e.target.value)}
          className="bg-white/50 border border-[rgb(170,196,245)] p-2 rounded-xl text-slate-800 font-medium outline-none"
        >
          <option value="">All Stores</option>
          {stores.map((s) => (
            <option key={s.id} value={s.id}>{s.store_name}</option>
          ))}
        </select>

        <input
          type="date"
          value={selectedDate || ""}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="bg-white/50 border border-[rgb(170,196,245)] p-2 rounded-xl text-slate-800 font-medium outline-none"
        />
      </div>

      {/* ================= KPI CARDS ================= */}
      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-6">
        <KpiCard title="Date" value={selectedDate ? new Date(selectedDate).toLocaleDateString("en-US", { month: "short", day: "2-digit" }) : "-"} colorClass="bg-blue-400" />
        <KpiCard title="Total Stock" value={loading ? "..." : totalStock} colorClass="bg-indigo-400" />
        <KpiCard title="Week 1" value={weekly ? weekly.w1 : "0"} colorClass="bg-cyan-400" />
        <KpiCard title="Week 2" value={weekly ? weekly.w2 : "0"} colorClass="bg-sky-400" />
        <KpiCard title="Week 3" value={weekly ? weekly.w3 : "0"} colorClass="bg-blue-300" />
        <KpiCard title="30 Days" value={loading ? "..." : total30Days} colorClass="bg-indigo-300" />
      </div>

      {/* ================= CHARTS ================= */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-[rgb(255,242,198)] p-6 rounded-2xl shadow-md border border-[rgb(170,196,245)] h-[350px]">
          <h2 className="text-sm font-bold uppercase mb-4 text-slate-600">Inventory Composition</h2>
          {summary && <Pie data={pieData} options={chartOptions} />}
        </div>

        <div className="bg-[rgb(255,242,198)] p-6 rounded-2xl shadow-md border border-[rgb(170,196,245)] h-[350px]">
          <h2 className="text-sm font-bold uppercase mb-4 text-slate-600">Weekly Sales</h2>
          {weekly && <Bar data={weeklyData} options={chartOptions} />}
        </div>
      </div>

      <div className="bg-[rgb(255,242,198)] p-6 rounded-2xl shadow-md border border-[rgb(170,196,245)] h-[400px]">
        <h2 className="text-sm font-bold uppercase mb-4 text-slate-600">30 Days Sales By Store</h2>
        {sales30.length > 0 && <Bar data={groupedData} options={chartOptions} />}
      </div>
    </div>
  );
};

export default Dashboard;