import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./routes/ProtectedRoute";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Inventory from "./pages/Inventory";
import Suggestions from "./pages/Suggestions"
import History from "./pages/History"
import MainLayout from "./components/layout/MainLayout";


function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Login />} />

        <Route
  path="/dashboard"
  element={
    <ProtectedRoute>
      <MainLayout>
        <Dashboard />
      </MainLayout>
    </ProtectedRoute>
  }
/>

<Route
  path="/inventory"
  element={
    <ProtectedRoute>
      <MainLayout>
        <Inventory />
      </MainLayout>
    </ProtectedRoute>
  }
/>
<Route
  path="/Suggestions"
  element={
    <ProtectedRoute>
      <MainLayout>
        <Suggestions />
      </MainLayout>
    </ProtectedRoute>
  }
/>
<Route
  path="/History"
  element={
    <ProtectedRoute>
      <MainLayout>
        <History />
      </MainLayout>
    </ProtectedRoute>
  }
/>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;