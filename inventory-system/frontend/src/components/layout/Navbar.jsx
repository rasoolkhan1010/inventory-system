import { useContext } from "react";
import { AuthContext } from "../../context/AuthContext";

const Navbar = ({ toggleSidebar }) => {
  const { user, logout } = useContext(AuthContext);

  // Themed colors based on your RGB palette
  const navbarBg = "rgb(170, 196, 245)"; // Soft Blue
  const buttonHover = "rgb(140, 169, 255)"; // Primary Blue
  const borderColor = "rgba(0, 0, 0, 0.1)"; // Subtle dark border

  return (
    <div 
      className="h-16 shadow-md flex items-center justify-between px-6 border-b"
      style={{ backgroundColor: navbarBg, borderColor: borderColor }}
    >
      
      <div className="flex items-center space-x-4">
        {/* Toggle Button */}
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-lg transition-colors focus:outline-none hover:shadow-inner"
          style={{ backgroundColor: 'rgba(255, 255, 255, 0.3)' }} // Light white overlay
          onMouseOver={(e) => e.currentTarget.style.backgroundColor = buttonHover}
          onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.3)'}
        >
          <svg className="w-5 h-5 text-slate-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <h1 className="text-lg font-bold tracking-tight text-slate-900">
          Welcome, {user?.name}
        </h1>
      </div>

      <button
        onClick={logout}
        className="bg-red-500 text-white px-5 py-1.5 rounded-lg hover:bg-red-600 transition-all shadow-md font-bold active:scale-95"
      >
        Logout
      </button>

    </div>
  );
};

export default Navbar;