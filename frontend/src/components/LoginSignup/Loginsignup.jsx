import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import personIcon from '../assets/person.png'
import emailIcon from '../assets/email.png'
import passwordIcon from '../assets/password.png'
import './Loginsignup.css'

const API = 'https://ridebookingone.onrender.com/api'

export default function LoginSignup() {
  const navigate = useNavigate()

  // Toggle between "Login" and "Sign Up" modes
  const [mode, setMode] = useState('login')

  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError('') // clear error when user starts typing again
  }

  async function handleSubmit() {
    setError('')

    // Basic client-side validation
    if (!form.email || !form.password) {
      setError('Email and password are required.')
      return
    }
    if (mode === 'signup' && !form.username) {
      setError('Username is required.')
      return
    }

    setLoading(true)
    try {
      const endpoint = mode === 'login' ? `${API}/login` : `${API}/register`
      const body =
        mode === 'login'
          ? { email: form.email, password: form.password }
          : { username: form.username, email: form.email, password: form.password }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data || 'Something went wrong. Please try again.')
        return
      }

      if (mode === 'login') {
        // Store the session token so PrivateRoute lets us through
        localStorage.setItem('token', data.data.token)
        localStorage.setItem('username', data.data.username)
        navigate('/home')
      } else {
        // After successful registration just switch to login
        setMode('login')
        setForm({ username: '', email: '', password: '' })
        setError('')
        alert('Account created! Please log in.')
      }
    } catch (err) {
      setError('Could not reach the server. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <h2>{mode === 'login' ? 'Welcome back' : 'Create account'}</h2>
          <div className="auth-underline" />
        </div>

        <div className="auth-inputs">
          {mode === 'signup' && (
            <div className="auth-input">
              <img src={personIcon} alt="" />
              <input
                type="text"
                name="username"
                placeholder="Username"
                value={form.username}
                onChange={handleChange}
              />
            </div>
          )}

          <div className="auth-input">
            <img src={emailIcon} alt="" />
            <input
              type="email"
              name="email"
              placeholder="Email address"
              value={form.email}
              onChange={handleChange}
            />
          </div>

          <div className="auth-input">
            <img src={passwordIcon} alt="" />
            <input
              type="password"
              name="password"
              placeholder="Password"
              value={form.password}
              onChange={handleChange}
            />
          </div>
        </div>

        {error && <p className="auth-error">{error}</p>}

        <button
          className="auth-btn"
          onClick={handleSubmit}
          disabled={loading}
        >
          {loading ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Sign up'}
        </button>

        <p className="auth-switch">
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <span
            onClick={() => {
              setMode(mode === 'login' ? 'signup' : 'login')
              setError('')
            }}
          >
            {mode === 'login' ? 'Sign up' : 'Log in'}
          </span>
        </p>
      </div>
    </div>
  )
}
