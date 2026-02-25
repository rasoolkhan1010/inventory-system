import { useState } from "react";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";

const MainLayout = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
  const closeSidebar = () => setIsSidebarOpen(false);

  return (
    // Background updated to your Lightest Cream: rgb(255, 248, 222)
    // Text color changed to a dark slate for readability on light background
    <div 
      className="h-screen flex overflow-hidden relative text-slate-800" 
      style={{ backgroundColor: 'rgb(255, 248, 222)' }}
    >

      {/* Mobile Backdrop Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/30 z-20 md:hidden backdrop-blur-sm transition-opacity duration-300"
          onClick={closeSidebar}
        />
      )}

      {/* Sidebar Component */}
      <Sidebar isOpen={isSidebarOpen} closeSidebar={closeSidebar} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden w-full transition-all duration-300">

        {/* Navbar */}
        <div className="flex-shrink-0 z-10">
          <Navbar toggleSidebar={toggleSidebar} />
        </div>

        {/* Page Content Area - Uses Warm Cream: rgb(255, 242, 198) */}
        <div 
          className="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6 relative"
          style={{ backgroundColor: 'rgb(255, 242, 198)' }}
        >
          {children}
        </div>

      </div>
    </div>
  );
};

export default MainLayout;