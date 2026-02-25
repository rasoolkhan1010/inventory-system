import { NavLink } from "react-router-dom";
import { useContext } from "react";
import { AuthContext } from "../../context/AuthContext";

const Sidebar = ({ isOpen, closeSidebar }) => {
  const { user } = useContext(AuthContext);

  // Themed colors based on your RGB palette
  const sidebarBg = "rgb(140, 169, 255)"; // Primary Blue
  const activeLinkBg = "rgb(170, 196, 245)"; // Soft Blue
  const borderColor = "rgba(0, 0, 0, 0.1)"; // Subtle dark border for light theme

  return (
    <div 
      className={`fixed md:relative z-30 h-full shadow-2xl border-r flex flex-col overflow-hidden whitespace-nowrap transition-all duration-300 ease-in-out flex-shrink-0 ${
        isOpen ? "w-64 translate-x-0" : "w-64 -translate-x-full md:w-0 md:translate-x-0"
      }`}
      style={{ backgroundColor: sidebarBg, borderColor: borderColor }}
    >
      <div className="w-64 flex flex-col h-full">
        
        {/* Header & Close Button */}
        <div className="p-5 flex justify-between items-center border-b h-16" style={{ borderColor: borderColor }}>
          <span className="text-xl font-bold tracking-wider text-slate-900">
            Inventory
          </span>
          
          <button 
            onClick={closeSidebar}
            className="p-1.5 hover:bg-red-500 rounded-lg transition-colors focus:outline-none text-slate-800 hover:text-white"
            title="Close Sidebar"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {[
            { name: "Dashboard", path: "/dashboard" },
            { name: "Inventory", path: "/inventory" },
            { name: "Suggestions", path: "/Suggestions" },
            { name: "History", path: "/History" }
          ].map((link) => (
            <NavLink
              key={link.name}
              to={link.path}
              className={({ isActive }) =>
                `block px-4 py-2.5 rounded-lg transition-all duration-200 ${
                  isActive 
                    ? "font-bold text-slate-900 shadow-md translate-x-1" 
                    : "text-slate-800 hover:bg-black/10 hover:text-slate-900"
                }`
              }
              style={({ isActive }) => isActive ? { backgroundColor: activeLinkBg } : {}}
            >
              {link.name}
            </NavLink>
          ))}

          {/* Admin Section */}
          {user?.role === "admin" && (
            <>
              <div 
                className="block px-4 py-2 text-xs font-black uppercase tracking-widest text-slate-900 mt-6 border-t pt-4"
                style={{ borderColor: borderColor }}
              >
                Admin Controls
              </div>
              {/* Add admin-only links here if needed */}
            </>
          )}
        </nav>
      </div>
    </div>
  );
};

export default Sidebar;