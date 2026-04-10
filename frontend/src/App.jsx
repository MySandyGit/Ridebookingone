import { Routes, Route, Navigate } from 'react-router-dom'
import LoginSignup from './components/LoginSignup/Loginsignup.jsx'
import Home from './components/homepage/Home.jsx'

// Small helper — if user has a token stored we consider them logged in.
// A real app would also verify the token is still valid on the server,
// but for this project checking localStorage is enough.
function PrivateRoute({ children }) {
  const token = localStorage.getItem('token')
  return token ? children : <Navigate to="/" replace />
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginSignup />} />
      <Route
        path="/home"
        element={
          <PrivateRoute>
            <Home />
          </PrivateRoute>
        }
      />
      {/* Catch-all — send unknown paths back to login */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
