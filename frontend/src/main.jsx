import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import TrackPage from './TrackPage.jsx'
import AdminPage from './AdminPage.jsx'
import { CartProvider } from './CartContext.jsx'
import ReadyAlert from './ReadyAlert'
import { AuthProvider, useAuth } from './AuthContext.jsx'
import MyOrders from './MyOrders.jsx'

// One link for everyone: logged-in owner/staff see the dashboard here
function Home() {
  const { auth } = useAuth()
  const [login, setLogin] = useState(false)
  if (!auth && !login) return <App onStaffLogin={() => setLogin(true)} />
  return (
    <>
      <AdminPage />
      {!auth && (
        <button onClick={() => setLogin(false)} className="fixed left-4 top-4 text-amber-50">
          ← Back to menu
        </button>
      )}
    </>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <ReadyAlert />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/track" element={<TrackPage />} />
            <Route path="/my-orders" element={<MyOrders />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)